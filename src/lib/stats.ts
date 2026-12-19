import { emojisIn } from './emoji'
import type { Chat, Message, Platform } from './types'
import { STOPWORDS, tokenize } from './words'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** A new conversation starts after this much silence. */
const CONVERSATION_GAP = 4 * HOUR
/** Texting again after this long with no reply counts as a double text. */
const DOUBLE_TEXT_GAP = 30 * MINUTE
/** People need this many messages before ratio-based awards apply to them. */
const MIN_MESSAGES = 20

const LAUGH = /\b(l+o+l+|lmf?a+o+|(?:ha){2,}h?|(?:he){2,}|rofl|i'?m dead|dying)\b|😂|🤣|💀|😭/iu

export interface Person {
  id: string
  name: string
  messages: number
  words: number
  media: number
  emojis: number
  laughs: number
  night: number
  morning: number
  starters: number
  doubleTexts: number
  oneWord: number
  reactions: number
  replyMinutes: number[]
  emojiCounts: Map<string, number>
}

export interface Award {
  key: string
  title: string
  winner: string
  detail: string
}

export interface Counted<T> {
  value: T
  count: number
}

export interface Recap {
  title: string
  platform: Platform
  year: number | null
  years: number[]
  totalMessages: number
  totalWords: number
  totalMedia: number
  activeDays: number
  spanDays: number
  people: Person[]
  hours: number[]
  weekdays: number[]
  months: number[]
  busiestDay: Counted<Date>
  peakHour: number
  topEmojis: Counted<string>[]
  topWords: Counted<string>[]
  longestStreak: { days: number; start: Date; end: Date }
  longestSilence: { days: number; start: Date; end: Date } | null
  duo: { a: string; b: string; count: number } | null
  mostReacted: { author: string; text: string; count: number; time: Date } | null
  firstMessage: { author: string; text: string; time: Date } | null
  awards: Award[]
  hasReactions: boolean
}

export function availableYears(chat: Chat): number[] {
  const years = new Set(chat.messages.map((m) => m.time.getFullYear()))
  return [...years].sort((a, b) => b - a)
}

export function defaultYear(chat: Chat): number | null {
  const years = availableYears(chat)
  if (!years.length) return null
  const now = new Date().getFullYear()
  return years.includes(now) ? now : years[0]
}

const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY)
const fromDayNumber = (n: number) => {
  const d = new Date(n * DAY)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

function top<T>(counts: Map<T, number>, n: number): Counted<T>[] {
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([value, count]) => ({ value, count }))
}

function median(values: number[]) {
  const s = [...values].sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

const bump = <K>(map: Map<K, number>, key: K, by = 1) => map.set(key, (map.get(key) ?? 0) + by)

export function computeRecap(chat: Chat, year: number | null): Recap {
  const msgs: Message[] = chat.messages
    .filter((m) => year === null || m.time.getFullYear() === year)
    .sort((a, b) => a.time.getTime() - b.time.getTime())

  const people = new Map<string, Person>()
  const personFor = (m: Message) => {
    let p = people.get(m.authorId)
    if (!p) {
      p = {
        id: m.authorId,
        name: m.author,
        messages: 0,
        words: 0,
        media: 0,
        emojis: 0,
        laughs: 0,
        night: 0,
        morning: 0,
        starters: 0,
        doubleTexts: 0,
        oneWord: 0,
        reactions: 0,
        replyMinutes: [],
        emojiCounts: new Map(),
      }
      people.set(m.authorId, p)
    }
    return p
  }

  const hours = new Array<number>(24).fill(0)
  const weekdays = new Array<number>(7).fill(0)
  const months = new Array<number>(12).fill(0)
  const days = new Map<number, number>()
  const emojiTotals = new Map<string, number>()
  const wordTotals = new Map<string, number>()
  const pairs = new Map<string, number>()
  let totalWords = 0
  let totalMedia = 0
  let silence = { gap: 0, start: 0, end: 0 }
  let mostReacted: Recap['mostReacted'] = null

  let prev: Message | undefined
  for (const m of msgs) {
    const p = personFor(m)
    const t = m.time.getTime()
    const h = m.time.getHours()
    const gap = prev ? t - prev.time.getTime() : Infinity

    p.messages++
    hours[h]++
    weekdays[m.time.getDay()]++
    months[m.time.getMonth()]++
    bump(days, dayNumber(m.time))
    if (h < 5) p.night++
    else if (h < 9) p.morning++

    if (gap >= CONVERSATION_GAP) p.starters++
    if (prev && gap !== Infinity && gap > silence.gap) silence = { gap, start: prev.time.getTime(), end: t }

    if (prev && prev.authorId === m.authorId && gap >= DOUBLE_TEXT_GAP && gap < CONVERSATION_GAP * 3) {
      p.doubleTexts++
    }
    if (prev && prev.authorId !== m.authorId && gap < 12 * HOUR) {
      p.replyMinutes.push(gap / MINUTE)
      if (gap < 10 * MINUTE) bump(pairs, [prev.authorId, m.authorId].sort().join('\u0000'))
    }

    if (m.media) {
      p.media++
      totalMedia++
    }
    if (m.reactions) {
      p.reactions += m.reactions
      if (m.text && (!mostReacted || m.reactions > mostReacted.count)) {
        mostReacted = { author: m.author, text: m.text, count: m.reactions, time: m.time }
      }
    }

    if (m.text) {
      const tokens = tokenize(m.text)
      p.words += tokens.length
      totalWords += tokens.length
      if (tokens.length === 1) p.oneWord++
      for (const w of tokens) {
        if (w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w)) bump(wordTotals, w)
      }
      const emojis = emojisIn(m.text)
      p.emojis += emojis.length
      for (const e of emojis) {
        bump(emojiTotals, e)
        bump(p.emojiCounts, e)
      }
      if (LAUGH.test(m.text)) p.laughs++
    }

    prev = m
  }

  const ranked = [...people.values()].sort((a, b) => b.messages - a.messages)

  // People's own names are always "top words" in a group chat. Leave them out.
  for (const p of ranked) for (const part of tokenize(p.name)) wordTotals.delete(part)

  const dayList = [...days.keys()].sort((a, b) => a - b)
  let streak = { days: 0, start: 0, end: 0 }
  for (let i = 0, runStart = 0; i < dayList.length; i++) {
    if (i > 0 && dayList[i] !== dayList[i - 1] + 1) runStart = i
    const len = i - runStart + 1
    if (len > streak.days) streak = { days: len, start: dayList[runStart], end: dayList[i] }
  }

  const busiest = top(days, 1)[0]
  const pair = top(pairs, 1)[0]
  const nameOf = (id: string) => people.get(id)?.name ?? id
  const first = msgs.find((m) => m.text)

  const recap: Recap = {
    title: chat.title,
    platform: chat.platform,
    year,
    years: availableYears(chat),
    totalMessages: msgs.length,
    totalWords,
    totalMedia,
    activeDays: days.size,
    spanDays: msgs.length ? dayNumber(msgs[msgs.length - 1].time) - dayNumber(msgs[0].time) + 1 : 0,
    people: ranked,
    hours,
    weekdays,
    months,
    busiestDay: busiest ? { value: fromDayNumber(busiest.value), count: busiest.count } : { value: new Date(), count: 0 },
    peakHour: hours.indexOf(Math.max(...hours)),
    topEmojis: top(emojiTotals, 8),
    topWords: top(wordTotals, 10),
    longestStreak: { days: streak.days, start: fromDayNumber(streak.start), end: fromDayNumber(streak.end) },
    longestSilence:
      silence.gap >= 2 * DAY
        ? { days: Math.floor(silence.gap / DAY), start: new Date(silence.start), end: new Date(silence.end) }
        : null,
    duo:
      ranked.length >= 3 && pair && pair.count >= 10
        ? { a: nameOf(pair.value.split('\u0000')[0]), b: nameOf(pair.value.split('\u0000')[1]), count: pair.count }
        : null,
    mostReacted: mostReacted && mostReacted.count >= 2 ? mostReacted : null,
    firstMessage: first ? { author: first.author, text: first.text, time: first.time } : null,
    awards: [],
    hasReactions: chat.hasReactions,
  }
  recap.awards = pickAwards(recap)
  return recap
}

export function favoriteEmoji(p: Person): string | undefined {
  return top(p.emojiCounts, 1)[0]?.value
}

export function formatMinutes(min: number): string {
  if (min < 1) return 'under a minute'
  if (min < 60) return `${Math.round(min)} min`
  const h = min / 60
  return `${h < 10 ? h.toFixed(1) : Math.round(h)} hr`
}

const pct = (n: number) => `${Math.round(n * 100)}%`
const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`

function best(people: Person[], score: (p: Person) => number, eligible: (p: Person) => boolean = () => true) {
  let winner: Person | undefined
  let high = -Infinity
  for (const p of people) {
    if (!eligible(p)) continue
    const s = score(p)
    if (s > high) {
      high = s
      winner = p
    }
  }
  return winner ? { p: winner, score: high } : undefined
}

function pickAwards(r: Recap): Award[] {
  const awards: Award[] = []
  const people = r.people
  if (people.length < 2) return awards
  const regular = (p: Person) => p.messages >= MIN_MESSAGES
  const add = (key: string, title: string, p: Person, detail: string) =>
    awards.push({ key, title, winner: p.name, detail })

  const yapper = people[0]
  add('yapper', 'The Yapper', yapper, `${plural(yapper.messages, 'message')}, ${pct(yapper.messages / r.totalMessages)} of the chat`)

  if (people.length >= 3) {
    const ghost = people[people.length - 1]
    add('ghost', 'The Ghost', ghost, `only ${plural(ghost.messages, 'message')} all ${r.year ? 'year' : 'time'}`)
  }

  const owl = best(people, (p) => p.night)
  if (owl && owl.score >= 5) add('owl', 'Night Owl', owl.p, `${plural(owl.score, 'message')} between midnight and 5am`)

  const bird = best(people, (p) => p.morning)
  if (bird && bird.score >= 5 && bird.p !== owl?.p) add('bird', 'Early Bird', bird.p, `${plural(bird.score, 'message')} before 9am`)

  const starter = best(people, (p) => p.starters)
  if (starter && starter.score >= 3) add('starter', 'Conversation Starter', starter.p, `kicked off ${plural(starter.score, 'conversation')}`)

  const novelist = best(people, (p) => p.words / p.messages, regular)
  if (novelist && novelist.score >= 5) add('novelist', 'The Novelist', novelist.p, `${novelist.score.toFixed(1)} words per text on average`)

  const terse = best(people, (p) => p.oneWord / p.messages, regular)
  if (terse && terse.score >= 0.25 && terse.p !== novelist?.p) add('terse', 'One-Word Wonder', terse.p, `${pct(terse.score)} of their texts were one word`)

  const laugh = best(people, (p) => p.laughs)
  if (laugh && laugh.score >= 5) add('laugh', 'Laugh Track', laugh.p, `laughed ${plural(laugh.score, 'time')}`)

  const dbl = best(people, (p) => p.doubleTexts)
  if (dbl && dbl.score >= 3) add('double', 'Double Texter', dbl.p, `texted again with no reply ${plural(dbl.score, 'time')}`)

  const emoji = best(people, (p) => p.emojis / p.messages, regular)
  if (emoji && emoji.score >= 0.1) {
    const fav = favoriteEmoji(emoji.p)
    add('emoji', 'Emoji Machine', emoji.p, `${plural(emoji.p.emojis, 'emoji')}${fav ? `, mostly ${fav}` : ''}`)
  }

  const media = best(people, (p) => p.media)
  if (media && media.score >= 5) add('media', 'Paparazzi', media.p, `sent ${media.score.toLocaleString()} photos, videos & stickers`)

  const fast = best(people, (p) => -median(p.replyMinutes), (p) => p.replyMinutes.length >= MIN_MESSAGES)
  if (fast) add('fast', 'Speed Demon', fast.p, `replies in ${formatMinutes(-fast.score)}, typically`)

  if (r.hasReactions) {
    const fave = best(people, (p) => p.reactions)
    if (fave && fave.score >= 5) add('fave', 'Crowd Favorite', fave.p, `${plural(fave.score, 'reaction')} received`)
  }

  return awards
}
