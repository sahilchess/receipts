import type { Chat, Message } from '../types'

// WhatsApp exports differ by phone and locale:
//   iOS      [19/12/2026, 21:41:03] Maya: hi
//   iOS (US) [12/19/26, 9:41:03 PM] Maya: hi
//   Android  12/19/26, 9:41 PM - Maya: hi
//   Android  19.12.26, 21:41 - Maya: hi
const DATE = String.raw`(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?`
const IOS_LINE = new RegExp(`^\\[${DATE}\\]\\s(.*)$`)
const ANDROID_LINE = new RegExp(`^${DATE}\\s[-–]\\s(.*)$`)

const MEDIA = [
  /^<media omitted>$/i,
  /^<attachment: .+>$/i,
  /^(image|video|audio|sticker|gif|document|contact card) omitted$/i,
  /\.(jpe?g|png|webp|mp4|opus|pdf|vcf)\s*\(file attached\)$/i,
]
const SKIP = [
  /end-to-end encrypted/i,
  /^missed (voice|video|group voice|group video) call/i,
  /^this message was deleted\.?$/i,
  /^you deleted this message\.?$/i,
  /^null$/,
  /^waiting for this message/i,
]
const EDITED = /\s*<this message was edited>$/i

interface RawLine {
  a: number
  b: number
  c: number
  aLen: number
  hour: number
  minute: number
  second: number
  ampm: string | undefined
  rest: string
}

function clean(line: string) {
  return line.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/[\u202f\u00a0]/g, ' ')
}

function matchLine(line: string): RawLine | null {
  const m = IOS_LINE.exec(line) ?? ANDROID_LINE.exec(line)
  if (!m) return null
  return {
    a: +m[1],
    b: +m[2],
    c: +m[3],
    aLen: m[1].length,
    hour: +m[4],
    minute: +m[5],
    second: m[6] ? +m[6] : 0,
    ampm: m[7],
    rest: m[8],
  }
}

type Order = 'ymd' | 'dmy' | 'mdy'

/** Work out whether dates are day-first or month-first by looking for values over 12. */
function detectOrder(lines: RawLine[]): Order {
  if (lines.some((l) => l.aLen === 4)) return 'ymd'
  if (lines.some((l) => l.a > 12)) return 'dmy'
  if (lines.some((l) => l.b > 12)) return 'mdy'
  const lang = typeof navigator === 'undefined' ? 'en-US' : navigator.language
  return lang === 'en-US' ? 'mdy' : 'dmy'
}

function toDate(l: RawLine, order: Order): Date {
  let year: number, month: number, day: number
  if (order === 'ymd') [year, month, day] = [l.a, l.b, l.c]
  else if (order === 'dmy') [day, month, year] = [l.a, l.b, l.c]
  else [month, day, year] = [l.a, l.b, l.c]
  if (year < 100) year += 2000

  let hour = l.hour
  if (l.ampm) {
    const pm = l.ampm.toLowerCase().startsWith('p')
    if (hour === 12) hour = pm ? 12 : 0
    else if (pm) hour += 12
  }
  return new Date(year, month - 1, day, hour, l.minute, l.second)
}

export function looksLikeWhatsApp(text: string): boolean {
  const head = text.slice(0, 4000).split(/\r?\n/).slice(0, 30)
  return head.filter((l) => matchLine(clean(l))).length >= 2
}

export function parseWhatsApp(text: string, fileName: string): Chat {
  const entries: { raw: RawLine; body: string[]; original: string }[] = []

  for (const original of text.split(/\r?\n/)) {
    const line = clean(original)
    const raw = matchLine(line)
    if (raw) entries.push({ raw, body: [raw.rest], original })
    else if (entries.length) entries[entries.length - 1].body.push(line)
  }

  const order = detectOrder(entries.map((e) => e.raw))
  const title = titleFromFileName(fileName)
  const messages: Message[] = []

  for (const { raw, body, original } of entries) {
    const first = body[0]
    const sep = first.indexOf(': ')
    // Lines without "Name: " are system notices (someone joined, changed the icon, etc).
    if (sep <= 0) continue
    const author = first.slice(0, sep).trim()
    const text = [first.slice(sep + 2), ...body.slice(1)].join('\n').replace(EDITED, '').trim()
    if (SKIP.some((r) => r.test(text))) continue

    const media = MEDIA.some((r) => r.test(text))
    // iPhone exports post group notices ("Maya added Theo") under the group's own name, marked with
    // an invisible left-to-right mark. In a 1:1 chat the title is the other person, so check both.
    if (author === title && !media && original.includes(': \u200e')) continue
    messages.push({
      authorId: author,
      author,
      time: toDate(raw, order),
      text: media ? '' : text,
      media,
      reactions: 0,
    })
  }

  return {
    title,
    platform: 'whatsapp',
    messages,
    hasReactions: false,
  }
}

function titleFromFileName(name: string) {
  const base = name.split('/').pop() ?? name
  const m = /WhatsApp Chat (?:with|-)\s*(.+?)\.(txt|zip)$/i.exec(base)
  if (m) return m[1].trim()
  return 'the group chat'
}
