import type { ReactNode } from 'react'
import type { Recap } from '../lib/stats'
import { Awards, BusiestDay, Clock, Cover, Duo, Emojis, Leaderboard, Quote, Streak, Total, Words } from './Slides'

export type Theme = 'red' | 'blue' | 'paper' | 'ink' | 'yellow' | 'pink' | 'green'

export interface SlideDef {
  key: string
  theme: Theme
  content: ReactNode
}

export function buildSlides(r: Recap): SlideDef[] {
  const slides: SlideDef[] = [
    { key: 'cover', theme: 'red', content: <Cover r={r} /> },
    { key: 'total', theme: 'blue', content: <Total r={r} /> },
  ]
  if (r.people.length > 1) slides.push({ key: 'board', theme: 'paper', content: <Leaderboard r={r} /> })
  slides.push({ key: 'clock', theme: 'ink', content: <Clock r={r} /> })
  if (r.busiestDay.count > 0) slides.push({ key: 'day', theme: 'yellow', content: <BusiestDay r={r} /> })

  // Spread awards evenly so the last slide isn't a lonely single award.
  const parts = Math.ceil(r.awards.length / 5)
  for (let i = 0; i < parts; i++) {
    const from = Math.round((i * r.awards.length) / parts)
    const to = Math.round(((i + 1) * r.awards.length) / parts)
    slides.push({
      key: `awards-${i}`,
      theme: i % 2 ? 'pink' : 'paper',
      content: <Awards awards={r.awards.slice(from, to)} part={i + 1} parts={parts} />,
    })
  }

  if (r.topEmojis.length) slides.push({ key: 'emoji', theme: 'pink', content: <Emojis r={r} /> })
  if (r.topWords.length >= 3) slides.push({ key: 'words', theme: 'green', content: <Words r={r} /> })
  if (r.duo) slides.push({ key: 'duo', theme: 'blue', content: <Duo r={r} /> })
  if (r.longestStreak.days >= 2) slides.push({ key: 'streak', theme: 'red', content: <Streak r={r} /> })
  if (r.mostReacted || r.firstMessage) slides.push({ key: 'quote', theme: 'paper', content: <Quote r={r} /> })
  return slides
}
