import { unzip } from 'fflate'
import type { Chat } from '../types'
import { looksLikeGroupMe, parseGroupMe } from './groupme'
import { looksLikeInstagram, parseInstagram } from './instagram'
import { looksLikeTelegram, parseTelegram } from './telegram'
import { looksLikeWhatsApp, parseWhatsApp } from './whatsapp'

interface Entry {
  path: string
  /** Name to use for the chat title (the zip's name for files that came out of a zip). */
  sourceName: string
  text: string
}

const WANTED_IN_ZIP = /(\.txt|\/message\.json|\/conversation\.json|message_\d+\.json|result\.json)$/i
const MAX_ENTRY_BYTES = 300 * 1024 * 1024

export class ImportError extends Error {}

function unzipAsync(data: Uint8Array): Promise<Record<string, Uint8Array>> {
  return new Promise((resolve, reject) =>
    unzip(
      data,
      { filter: (f) => WANTED_IN_ZIP.test('/' + f.name) && f.originalSize < MAX_ENTRY_BYTES },
      (err, out) => (err ? reject(err) : resolve(out)),
    ),
  )
}

async function readEntries(files: File[]): Promise<Entry[]> {
  const entries: Entry[] = []
  const decoder = new TextDecoder()

  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      let contents: Record<string, Uint8Array>
      try {
        contents = await unzipAsync(new Uint8Array(await file.arrayBuffer()))
      } catch {
        throw new ImportError(`Couldn't open ${file.name}. Is it a complete zip file?`)
      }
      for (const [path, bytes] of Object.entries(contents)) {
        if (path.startsWith('__MACOSX/')) continue
        entries.push({ path, sourceName: file.name, text: decoder.decode(bytes) })
      }
    } else {
      entries.push({ path: file.name, sourceName: file.name, text: await file.text() })
    }
  }
  return entries
}

const dirOf = (path: string) => path.slice(0, path.lastIndexOf('/') + 1)

export async function importFiles(files: File[]): Promise<Chat[]> {
  const entries = await readEntries(files)
  const chats: Chat[] = []

  const json = new Map<string, unknown>()
  for (const e of entries) {
    if (!/\.json$/i.test(e.path)) continue
    try {
      json.set(e.path, JSON.parse(e.text))
    } catch {
      // Not every json file in an export matters. Ignore ones that don't parse.
    }
  }

  // WhatsApp
  for (const e of entries) {
    if (/\.txt$/i.test(e.path) && looksLikeWhatsApp(e.text)) {
      const name = /_chat\.txt$/i.test(e.path) ? e.sourceName : e.path
      chats.push(parseWhatsApp(e.text, name))
    }
  }

  // Instagram / Messenger: one folder per thread, split into message_1.json, message_2.json...
  const threads = new Map<string, unknown[]>()
  for (const [path, data] of json) {
    if (!looksLikeInstagram(data)) continue
    const key = dirOf(path) || path
    threads.set(key, [...(threads.get(key) ?? []), data])
  }
  for (const parts of threads.values()) chats.push(parseInstagram(parts as Parameters<typeof parseInstagram>[0]))

  for (const [path, data] of json) {
    // GroupMe: conversations/<id>/message.json with conversation.json next to it.
    if (looksLikeGroupMe(data)) {
      const convo = json.get(dirOf(path) + 'conversation.json') as
        | { name?: string; other_user?: { name?: string } }
        | undefined
      chats.push(parseGroupMe(data, convo?.name ?? convo?.other_user?.name))
    } else if (!looksLikeInstagram(data) && looksLikeTelegram(data)) {
      chats.push(...parseTelegram(data))
    }
  }

  const usable = chats.filter((c) => c.messages.length > 0)
  if (!usable.length) {
    throw new ImportError(
      "That doesn't look like a chat export we can read. Try a WhatsApp .txt/.zip, an Instagram or GroupMe data export, or a Telegram result.json.",
    )
  }
  return usable.sort((a, b) => b.messages.length - a.messages.length)
}
