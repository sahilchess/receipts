import { describe, expect, it } from 'vitest'
import { fixMetaEncoding, parseInstagram } from './instagram'
import { parseGroupMe } from './groupme'
import { parseTelegram } from './telegram'
import { looksLikeWhatsApp, parseWhatsApp } from './whatsapp'

describe('whatsapp', () => {
  it('reads iOS exports with seconds and AM/PM', () => {
    const text = [
      '[12/19/26, 9:41:03\u202fPM] Maya: hi',
      '[12/19/26, 9:42:10\u202fPM] Theo: hey',
      'second line',
      '\u200e[12/19/26, 9:43:00\u202fPM] Maya: \u200eimage omitted',
      '[12/19/26, 9:44:00\u202fPM] The Council: Messages and calls are end-to-end encrypted.',
      '\u200e[12/19/26, 9:45:00\u202fPM] The Council: \u200eMaya added Sam',
    ].join('\n')
    expect(looksLikeWhatsApp(text)).toBe(true)
    const chat = parseWhatsApp(text, 'WhatsApp Chat - The Council.zip')
    expect(chat.title).toBe('The Council')
    expect(chat.messages).toHaveLength(3)
    expect(chat.messages[0].time).toEqual(new Date(2026, 11, 19, 21, 41, 3))
    expect(chat.messages[1].text).toBe('hey\nsecond line')
    expect(chat.messages[2].media).toBe(true)
  })

  it('reads day-first Android exports and skips system lines', () => {
    const text = [
      '19/12/2026, 21:41 - Messages and calls are end-to-end encrypted.',
      '19/12/2026, 21:41 - Priya: <Media omitted>',
      '20/12/2026, 08:05 - Sam: morning',
      '20/12/2026, 08:06 - Sam: This message was deleted',
    ].join('\n')
    const chat = parseWhatsApp(text, 'WhatsApp Chat with Priya.txt')
    expect(chat.title).toBe('Priya')
    expect(chat.messages).toHaveLength(2)
    expect(chat.messages[1].time).toEqual(new Date(2026, 11, 20, 8, 5))
  })

  it('handles 12 AM and 12 PM', () => {
    const text = '1/2/26, 12:05 AM - A: x\n1/2/26, 12:05 PM - B: y'
    const [a, b] = parseWhatsApp(text, 'x.txt').messages
    expect(a.time.getHours()).toBe(0)
    expect(b.time.getHours()).toBe(12)
  })
})

describe('groupme', () => {
  it('groups by sender id and uses the latest nickname', () => {
    const chat = parseGroupMe(
      [
        { created_at: 100, name: 'old name', sender_id: '1', sender_type: 'user', text: 'a', favorited_by: ['2'] },
        { created_at: 200, name: 'GroupMe', sender_id: 'system', sender_type: 'system', text: 'x changed the topic' },
        { created_at: 300, name: 'new name', sender_id: '1', sender_type: 'user', text: null, attachments: [{ type: 'image' }] },
      ],
      'Lunch Table',
    )
    expect(chat.messages).toHaveLength(2)
    expect(chat.messages.every((m) => m.author === 'new name')).toBe(true)
    expect(chat.messages[0].reactions).toBe(1)
    expect(chat.messages[1].media).toBe(true)
  })
})

describe('telegram', () => {
  it('flattens rich text and ignores service messages', () => {
    const [chat] = parseTelegram({
      name: 'Robotics',
      type: 'private_supergroup',
      messages: [
        { type: 'service', date: '2026-01-01T00:00:00', actor: 'A' },
        { type: 'message', date: '2026-01-01T10:00:00', from: 'A', from_id: 'user1', text: ['hi ', { type: 'bold', text: 'there' }] },
      ],
    })
    expect(chat.title).toBe('Robotics')
    expect(chat.messages).toHaveLength(1)
    expect(chat.messages[0].text).toBe('hi there')
  })
})

describe('instagram', () => {
  it('repairs the mangled emoji encoding', () => {
    const mangled = String.fromCharCode(...new TextEncoder().encode('lol 😂'))
    expect(fixMetaEncoding(mangled)).toBe('lol 😂')
  })

  it('merges split thread files and drops reaction notices', () => {
    const chat = parseInstagram([
      {
        title: 'the council',
        messages: [
          { sender_name: 'Maya', timestamp_ms: 2000, content: 'second' },
          { sender_name: 'Theo', timestamp_ms: 1500, content: 'Liked a message' },
        ],
      },
      { messages: [{ sender_name: 'Theo', timestamp_ms: 1000, content: 'first', reactions: [{}, {}] }] },
    ])
    expect(chat.messages.map((m) => m.text)).toEqual(['first', 'second'])
    expect(chat.messages[0].reactions).toBe(2)
  })
})
