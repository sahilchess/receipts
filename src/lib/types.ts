export type Platform = 'whatsapp' | 'groupme' | 'telegram' | 'instagram' | 'demo'

export interface Message {
  /** Stable id for the sender (falls back to their display name). */
  authorId: string
  author: string
  time: Date
  text: string
  /** Photo, video, sticker, voice note, etc. */
  media: boolean
  /** Number of reactions/likes the message received, if the platform exports them. */
  reactions: number
}

export interface Chat {
  title: string
  platform: Platform
  messages: Message[]
  /** True when the export includes reaction counts. */
  hasReactions: boolean
}
