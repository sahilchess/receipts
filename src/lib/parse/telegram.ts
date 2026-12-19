import type { Chat, Message } from '../types'

type TextPart = string | { type: string; text: string }

interface TelegramMessage {
  type: string
  date: string
  date_unixtime?: string
  from?: string | null
  from_id?: string
  text?: string | TextPart[]
  media_type?: string
  photo?: string
  file?: string
  reactions?: { count: number }[]
}

interface TelegramChat {
  name?: string
  type?: string
  messages: TelegramMessage[]
}

export function looksLikeTelegram(data: unknown): boolean {
  const d = data as Record<string, unknown>
  if (!d || typeof d !== 'object') return false
  if (Array.isArray(d.messages)) {
    const first = (d.messages as Record<string, unknown>[])[0]
    return !first || ('date' in first && 'type' in first)
  }
  const chats = d.chats as { list?: unknown[] } | undefined
  return Array.isArray(chats?.list)
}

export function parseTelegram(data: unknown): Chat[] {
  const d = data as { chats?: { list: TelegramChat[] } } & TelegramChat
  const list = d.chats?.list ?? [d]
  return list
    .filter((c) => Array.isArray(c.messages) && c.type !== 'saved_messages')
    .map(parseOne)
}

function flatten(text: TelegramMessage['text']): string {
  if (!text) return ''
  if (typeof text === 'string') return text
  return text.map((p) => (typeof p === 'string' ? p : p.text)).join('')
}

function parseOne(chat: TelegramChat): Chat {
  const messages: Message[] = []
  let hasReactions = false

  for (const m of chat.messages) {
    if (m.type !== 'message' || !m.from) continue
    const reactions = (m.reactions ?? []).reduce((sum, r) => sum + (r.count ?? 0), 0)
    if (m.reactions) hasReactions = true
    messages.push({
      authorId: m.from_id ?? m.from,
      author: m.from,
      time: m.date_unixtime ? new Date(+m.date_unixtime * 1000) : new Date(m.date),
      text: flatten(m.text).trim(),
      media: Boolean(m.media_type || m.photo || m.file),
      reactions,
    })
  }

  return { title: chat.name || 'the group chat', platform: 'telegram', messages, hasReactions }
}
