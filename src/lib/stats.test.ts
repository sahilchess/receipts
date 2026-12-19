import { describe, expect, it } from 'vitest'
import { emojisIn } from './emoji'
import { computeRecap, formatMinutes } from './stats'
import type { Chat, Message } from './types'

const msg = (author: string, time: Date, text = 'hello there friend', extra: Partial<Message> = {}): Message => ({
  authorId: author,
  author,
  time,
  text,
  media: false,
  reactions: 0,
  ...extra,
})

const chat = (messages: Message[]): Chat => ({ title: 't', platform: 'demo', messages, hasReactions: true })

describe('emojisIn', () => {
  it('folds skin tones and ignores ©', () => {
    expect(emojisIn('nice 👍🏽👍 © ❤️')).toEqual(['👍', '👍', '❤'])
  })
})

describe('computeRecap', () => {
  it('only counts the selected year', () => {
    const r = computeRecap(
      chat([msg('a', new Date(2025, 5, 1)), msg('a', new Date(2026, 5, 1)), msg('b', new Date(2026, 5, 2))]),
      2026,
    )
    expect(r.totalMessages).toBe(2)
    expect(r.years).toEqual([2026, 2025])
  })

  it('finds the longest streak and silence', () => {
    const r = computeRecap(
      chat([
        msg('a', new Date(2026, 0, 1, 12)),
        msg('b', new Date(2026, 0, 2, 12)),
        msg('a', new Date(2026, 0, 3, 12)),
        msg('b', new Date(2026, 0, 10, 12)),
      ]),
      2026,
    )
    expect(r.longestStreak.days).toBe(3)
    expect(r.longestSilence?.days).toBe(7)
  })

  it('leaves people names out of top words', () => {
    const r = computeRecap(
      chat([msg('Maya', new Date(2026, 0, 1), 'maya pizza pizza'), msg('Theo', new Date(2026, 0, 1, 1), 'pizza maya')]),
      2026,
    )
    expect(r.topWords[0]).toEqual({ value: 'pizza', count: 3 })
    expect(r.topWords.some((w) => w.value === 'maya')).toBe(false)
  })

  it('gives the yapper award to whoever sent the most', () => {
    const base = new Date(2026, 2, 1).getTime()
    const messages = [
      ...Array.from({ length: 30 }, (_, i) => msg('loud', new Date(base + i * 60_000))),
      msg('quiet', new Date(base + 31 * 60_000)),
    ]
    const r = computeRecap(chat(messages), 2026)
    expect(r.awards.find((a) => a.key === 'yapper')?.winner).toBe('loud')
  })
})

describe('formatMinutes', () => {
  it('formats reply times', () => {
    expect(formatMinutes(0.5)).toBe('under a minute')
    expect(formatMinutes(12.4)).toBe('12 min')
    expect(formatMinutes(90)).toBe('1.5 hr')
  })
})
