import type { Chat, Message } from '../types'

// Instagram and Facebook Messenger "Download your information" JSON.
interface MetaMessage {
  sender_name: string
  timestamp_ms: number
  content?: string
  photos?: unknown[]
  videos?: unknown[]
  audio_files?: unknown[]
  gifs?: unknown[]
  sticker?: unknown
  share?: unknown
  reactions?: unknown[]
  is_unsent?: boolean
}

interface MetaThread {
  title?: string
  participants?: { name: string }[]
  messages: MetaMessage[]
}

const NOISE = [
  /^liked a message$/i,
  /^reacted .+ to your message\s*$/i,
  /^.+ sent an attachment\.$/i,
  /^you sent an attachment\.$/i,
]

/**
 * Meta's exports write UTF-8 bytes as if they were Latin-1 characters ("ðŸ˜‚" instead of 😂).
 * Turn each character back into a byte and decode properly.
 */
export function fixMetaEncoding(s: string): string {
  for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) > 255) return s
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)))
  } catch {
    return s
  }
}

export function looksLikeInstagram(data: unknown): data is MetaThread {
  const d = data as Record<string, unknown>
  if (!d || !Array.isArray(d.messages)) return false
  const first = (d.messages as Record<string, unknown>[])[0]
  return !!first && 'sender_name' in first && 'timestamp_ms' in first
}

/** Instagram splits long threads into message_1.json, message_2.json, ... so these get merged. */
export function parseInstagram(parts: MetaThread[]): Chat {
  const messages: Message[] = []
  for (const part of parts) {
    for (const m of part.messages) {
      if (m.is_unsent) continue
      const text = fixMetaEncoding(m.content ?? '').trim()
      if (NOISE.some((r) => r.test(text))) continue
      const author = fixMetaEncoding(m.sender_name)
      const media = Boolean(m.photos || m.videos || m.audio_files || m.gifs || m.sticker)
      messages.push({
        authorId: author,
        author,
        time: new Date(m.timestamp_ms),
        text: media ? '' : text,
        media,
        reactions: m.reactions?.length ?? 0,
      })
    }
  }
  messages.sort((a, b) => a.time.getTime() - b.time.getTime())

  const first = parts[0]
  const title = first.title
    ? fixMetaEncoding(first.title)
    : (first.participants ?? []).map((p) => fixMetaEncoding(p.name).split(' ')[0]).join(', ')

  return { title: title || 'the group chat', platform: 'instagram', messages, hasReactions: true }
}
