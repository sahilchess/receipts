import type { Chat, Message } from '../types'

interface GroupMeMessage {
  created_at: number
  name?: string
  text?: string | null
  sender_id?: string
  user_id?: string
  sender_type?: string
  system?: boolean
  favorited_by?: string[]
  attachments?: { type: string }[]
}

export function looksLikeGroupMe(data: unknown): data is GroupMeMessage[] {
  if (!Array.isArray(data) || data.length === 0) return false
  const first = data[0] as Record<string, unknown>
  return typeof first?.created_at === 'number' && 'name' in first && ('favorited_by' in first || 'sender_type' in first)
}

export function parseGroupMe(data: GroupMeMessage[], title?: string): Chat {
  // People change their GroupMe nickname all the time, so group by id and keep the latest name.
  const sorted = [...data].sort((a, b) => a.created_at - b.created_at)
  const latestName = new Map<string, string>()
  for (const m of sorted) {
    const id = m.sender_id ?? m.user_id ?? m.name ?? '?'
    if (m.name) latestName.set(id, m.name)
  }

  const messages: Message[] = []
  for (const m of sorted) {
    if (m.system || (m.sender_type && m.sender_type !== 'user')) continue
    const id = m.sender_id ?? m.user_id ?? m.name ?? '?'
    const media = (m.attachments ?? []).some((a) => ['image', 'video', 'linked_image', 'file'].includes(a.type))
    messages.push({
      authorId: id,
      author: latestName.get(id) ?? m.name ?? 'Someone',
      time: new Date(m.created_at * 1000),
      text: (m.text ?? '').trim(),
      media,
      reactions: m.favorited_by?.length ?? 0,
    })
  }

  return { title: title || 'the group chat', platform: 'groupme', messages, hasReactions: true }
}
