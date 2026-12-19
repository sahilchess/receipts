import type { Chat, Message } from './types'

// A made-up friend group so people can see what they'd get before exporting anything.

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Who = 'maya' | 'jordan' | 'priya' | 'theo' | 'sam' | 'alex'

const NAMES: Record<Who, string> = {
  maya: 'Maya',
  jordan: 'Jordan',
  priya: 'Priya',
  theo: 'Theo',
  sam: 'Sam',
  alex: 'Alex',
}

const LINES: Record<Who, string[]> = {
  maya: [
    'LMAOOO 😂😂',
    "i'm literally crying 😭😭",
    'no bc this is so real 💀',
    'WAIT',
    'okayyy pizza friday?? 🍕',
    'the concert is in 3 weeks i cannot wait 🎉',
    'who stole my chem notes 😤',
    "i'm dead 💀💀",
    'stop 😭',
    'not the bus breaking down AGAIN 😂',
    'ok but the ferris wheel pic 😍',
    'pizza pizza pizza 🍕',
    "it's giving main character ✨",
    'yall are insane 😂',
    'HAHAHA',
  ],
  jordan: [
    "ok so i've been thinking and honestly we should do the concert first and then get pizza after because otherwise we'll be starving by ten",
    "can't sleep. does anyone else think the chem final is way harder than it needs to be or is that just me",
    'counterpoint: the bus is late because the route literally makes no sense, i drew it out once and it loops twice',
    "i'm still up if anyone wants to talk about the concert setlist, i have opinions",
    'not to be dramatic but that ferris wheel was the best part of the whole summer and i will not be taking questions',
    "lowkey proud of us for finishing the robotics project, that was a lot of late nights",
    'whoever recommended that show, i finished the whole season tonight and now i have nothing to live for',
    'ok real question, are we doing secret santa this year or did we decide that was too chaotic',
  ],
  priya: [
    'good morning!! who is at the bus stop',
    'reminder: chem quiz today 📚',
    'study session at the library after school?',
    "who's coming saturday? need a headcount",
    'concert tickets are on sale NOW',
    'i made a doc for the group project, link in a sec',
    'happy friday everyone ☀️',
    'did anyone do the chem homework',
    'pizza place or the taco place, vote',
    'robotics meeting moved to 4',
  ],
  theo: ['ok', 'bet', 'real', 'fr', 'same', 'true', 'nah', 'omw', 'lol', 'yeah', 'wya', 'down', 'facts', 'maybe', 'k'],
  sam: [
    'photo dump incoming 📸',
    'look at this',
    'need a ride to the concert',
    'practice ran late sorry',
    'who has the chem notes',
    'bus is late again',
    "i'll bring snacks",
    'ngl that was fun',
  ],
  alex: ['hi guys', 'sorry just saw this', "i'm in", 'lol same', 'wait what happened'],
}

const DOUBLE_TEXTS = ['hello??', 'anyone??', 'guys', 'ok nvm', '???']

const WEIGHTS: Record<Who, number> = { maya: 0.3, jordan: 0.17, priya: 0.15, theo: 0.17, sam: 0.17, alex: 0.04 }
const NIGHT_WEIGHTS: Record<Who, number> = { maya: 0.3, jordan: 0.5, priya: 0, theo: 0.1, sam: 0.1, alex: 0 }

function pickWeighted(r: () => number, weights: Record<Who, number>): Who {
  const entries = Object.entries(weights) as [Who, number][]
  const total = entries.reduce((s, [, w]) => s + w, 0)
  let x = r() * total
  for (const [who, w] of entries) {
    x -= w
    if (x <= 0) return who
  }
  return entries[0][0]
}

export function demoChat(): Chat {
  const r = rng(2026)
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const messages: Message[] = []
  const year = new Date().getFullYear()
  const end = new Date()

  const push = (who: Who, time: Date, text: string, media = false) => {
    const funny = /💀|😂|LMAO|HAHA|dramatic|nothing to live/.test(text)
    const reactions = r() < (funny ? 0.6 : 0.08) ? 1 + Math.floor(r() * (funny ? 7 : 3)) : 0
    messages.push({ authorId: who, author: NAMES[who], time, text: media ? '' : text, media, reactions })
  }

  const burst = (start: Date, length: number, night: boolean) => {
    let t = start.getTime()
    let last: Who | undefined
    for (let i = 0; i < length; i++) {
      let who = pickWeighted(r, night ? NIGHT_WEIGHTS : WEIGHTS)
      if (who === last && r() < 0.5) who = pickWeighted(r, night ? NIGHT_WEIGHTS : WEIGHTS)
      const media = who === 'sam' ? r() < 0.3 : r() < 0.03
      push(who, new Date(t), pick(LINES[who]), media)
      if (who === 'sam' && r() < 0.06) {
        t += (35 + r() * 60) * 60_000
        push('sam', new Date(t), pick(DOUBLE_TEXTS))
      }
      last = who
      t += (0.2 + r() * r() * 9) * 60_000
    }
  }

  for (const y of [year - 1, year]) {
    for (let d = new Date(y, 0, 1); d < end && d.getFullYear() === y; d.setDate(d.getDate() + 1)) {
      const month = d.getMonth()
      // A quiet week when everyone was away in August.
      if (y === year && month === 7 && d.getDate() >= 4 && d.getDate() <= 12) continue
      const summer = month >= 5 && month <= 7
      const bursts = y < year ? (r() < 0.3 ? 1 : 0) : Math.floor(r() * (summer ? 5 : 4))

      for (let b = 0; b < bursts; b++) {
        const roll = r()
        const day = new Date(d)
        if (roll < 0.15) {
          day.setHours(6, Math.floor(r() * 150))
          push('priya', new Date(day), pick(LINES.priya))
          day.setMinutes(day.getMinutes() + 3)
          burst(day, 2 + Math.floor(r() * 6), false)
        } else if (roll < 0.3) {
          day.setHours(0, Math.floor(r() * 220))
          burst(day, 3 + Math.floor(r() * 10), true)
        } else {
          day.setHours(15 + Math.floor(r() * 7), Math.floor(r() * 60))
          burst(day, 3 + Math.floor(r() * 22), false)
        }
      }
    }
  }

  // Concert day: the chat lost its mind.
  const concert = new Date(year, 9, 18, 17)
  if (concert < end) {
    for (let h = 0; h < 8; h++) burst(new Date(concert.getTime() + h * 3_600_000), 30, h > 6)
  }

  messages.sort((a, b) => a.time.getTime() - b.time.getTime())
  return { title: 'the council', platform: 'demo', messages, hasReactions: true }
}
