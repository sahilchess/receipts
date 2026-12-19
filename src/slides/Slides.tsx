import { useEffect, useState } from 'react'
import { favoriteEmoji, type Award, type Recap } from '../lib/stats'
import { hourLabel, longDate, MONTHS, n, platformName, shortDate, yearLabel } from '../lib/format'

function useCountUp(target: number, ms = 1100) {
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [value, setValue] = useState(reduced ? target : 0)
  useEffect(() => {
    if (reduced) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, ms, reduced])
  return value
}

function Count({ to }: { to: number }) {
  return <>{n(useCountUp(to))}</>
}

const yearPhrase = (r: Recap) => (r.year === null ? 'all time' : `in ${r.year}`)

export function Cover({ r }: { r: Recap }) {
  return (
    <div className="s-cover">
      <p className="s-kicker">receipts for</p>
      <h1 className="s-giant-title">{r.title}</h1>
      <p className="s-big-italic">{yearLabel(r.year)}, itemized.</p>
      <p className="s-meta">
        {r.people.length} people · {platformName[r.platform]}
      </p>
      <p className="s-hint">tap to continue</p>
    </div>
  )
}

export function Total({ r }: { r: Recap }) {
  const perDay = r.totalMessages / Math.max(1, r.spanDays)
  const pages = Math.round(r.totalWords / 275)
  return (
    <div className="s-stack">
      <p className="s-kicker">the chat sent</p>
      <p className="s-number">
        <Count to={r.totalMessages} />
      </p>
      <p className="s-big-italic">messages {yearPhrase(r)}.</p>
      <dl className="s-facts">
        <div>
          <dt>per day</dt>
          <dd>{perDay < 10 ? perDay.toFixed(1) : n(Math.round(perDay))}</dd>
        </div>
        <div>
          <dt>words</dt>
          <dd>{n(r.totalWords)}</dd>
        </div>
        <div>
          <dt>that’s about</dt>
          <dd>{n(pages)} book pages</dd>
        </div>
      </dl>
    </div>
  )
}

export function Leaderboard({ r }: { r: Recap }) {
  const shown = r.people.slice(0, 7)
  const max = shown[0]?.messages ?? 1
  return (
    <div className="s-stack">
      <p className="s-kicker">who carried the chat</p>
      <ol className="s-board">
        {shown.map((p, i) => (
          <li key={p.id} style={{ animationDelay: `${120 + i * 70}ms` }}>
            <span className="s-rank">{i + 1}</span>
            <span className="s-name">{p.name}</span>
            <span className="s-bar">
              <span style={{ width: `${(p.messages / max) * 100}%` }} />
            </span>
            <span className="s-count">{n(p.messages)}</span>
          </li>
        ))}
      </ol>
      {r.people.length > shown.length && <p className="s-meta">+ {r.people.length - shown.length} more</p>}
    </div>
  )
}

export function Clock({ r }: { r: Recap }) {
  const max = Math.max(...r.hours, 1)
  const late = r.hours.slice(0, 5).reduce((a, b) => a + b, 0)
  const latePct = Math.round((late / Math.max(1, r.totalMessages)) * 100)
  return (
    <div className="s-stack">
      <p className="s-kicker">peak hour</p>
      <p className="s-number">{hourLabel(r.peakHour)}</p>
      <div className="s-chart s-chart-24" aria-label="messages by hour">
        {r.hours.map((c, h) => (
          <span key={h} className={h === r.peakHour ? 'is-peak' : ''} style={{ height: `${(c / max) * 100}%` }} />
        ))}
      </div>
      <div className="s-axis">
        <span>12am</span>
        <span>6am</span>
        <span>noon</span>
        <span>6pm</span>
      </div>
      <p className="s-body">
        {latePct >= 5
          ? `${latePct}% of everything was sent between midnight and 5am. Go to sleep.`
          : 'A chat that mostly sleeps at night. Respect.'}
      </p>
    </div>
  )
}

export function BusiestDay({ r }: { r: Recap }) {
  const max = Math.max(...r.months, 1)
  const typical = r.totalMessages / Math.max(1, r.activeDays)
  const times = r.busiestDay.count / Math.max(1, typical)
  return (
    <div className="s-stack">
      <p className="s-kicker">the busiest day</p>
      <p className="s-number">{shortDate(r.busiestDay.value)}</p>
      <p className="s-big-italic">{n(r.busiestDay.count)} messages.</p>
      <p className="s-body">
        {longDate(r.busiestDay.value)}. That’s {times >= 2 ? `${Math.round(times)}×` : 'more than'} a normal day.
        Something happened.
      </p>
      {r.year !== null && (
        <>
          <div className="s-chart s-chart-12" aria-label="messages by month">
            {r.months.map((c, m) => (
              <span
                key={m}
                className={m === r.busiestDay.value.getMonth() ? 'is-peak' : ''}
                style={{ height: `${(c / max) * 100}%` }}
              />
            ))}
          </div>
          <div className="s-axis s-axis-12">
            {MONTHS.map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function Awards({ awards, part, parts }: { awards: Award[]; part: number; parts: number }) {
  return (
    <div className="s-stack">
      <p className="s-kicker">the awards{parts > 1 ? ` · ${part}/${parts}` : ''}</p>
      <ul className="s-awards">
        {awards.map((a, i) => (
          <li key={a.key} style={{ animationDelay: `${100 + i * 110}ms` }}>
            <span className="s-award-title">{a.title}</span>
            <span className="s-award-winner">{a.winner}</span>
            <span className="s-award-detail">{a.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Emojis({ r }: { r: Recap }) {
  const [first, ...rest] = r.topEmojis
  const fans = r.people
    .filter((p) => p.emojis >= 3)
    .slice(0, 4)
    .map((p) => ({ name: p.name, emoji: favoriteEmoji(p) }))
  return (
    <div className="s-stack">
      <p className="s-kicker">emoji of the year</p>
      <p className="s-emoji-hero">{first.value}</p>
      <p className="s-big-italic">used {n(first.count)} times.</p>
      {rest.length > 0 && (
        <ol className="s-emoji-row">
          {rest.slice(0, 5).map((e) => (
            <li key={e.value}>
              <span>{e.value}</span>
              <small>{n(e.count)}</small>
            </li>
          ))}
        </ol>
      )}
      {fans.length > 1 && (
        <p className="s-body">
          {fans.map((f, i) => (
            <span key={f.name}>
              {i > 0 && ' · '}
              {f.name} {f.emoji}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}

export function Words({ r }: { r: Recap }) {
  return (
    <div className="s-stack">
      <p className="s-kicker">what the chat was about</p>
      <ol className="s-words">
        {r.topWords.map((w, i) => (
          <li key={w.value} style={{ fontSize: `${Math.max(1.1, 3.2 - i * 0.24)}rem`, animationDelay: `${80 + i * 60}ms` }}>
            {w.value}
            <small>{n(w.count)}</small>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function Duo({ r }: { r: Recap }) {
  const d = r.duo!
  return (
    <div className="s-stack s-center">
      <p className="s-kicker">the duo</p>
      <p className="s-duo">
        {d.a}
        <em>&amp;</em>
        {d.b}
      </p>
      <p className="s-body">
        Answered each other within ten minutes <strong>{n(d.count)}</strong> times. Get a room (you already have one,
        it’s this chat).
      </p>
    </div>
  )
}

export function Streak({ r }: { r: Recap }) {
  const s = r.longestStreak
  const q = r.longestSilence
  return (
    <div className="s-stack">
      <p className="s-kicker">longest streak</p>
      <p className="s-number">{s.days}</p>
      <p className="s-big-italic">days in a row without going quiet.</p>
      <p className="s-body">
        {shortDate(s.start)} → {shortDate(s.end)}
      </p>
      {q && (
        <div className="s-aside">
          <p className="s-kicker">longest silence</p>
          <p className="s-body">
            <strong>{q.days} days</strong>, from {shortDate(q.start)} to {shortDate(q.end)}. Everyone okay?
          </p>
        </div>
      )}
    </div>
  )
}

export function Quote({ r }: { r: Recap }) {
  const q = r.mostReacted ?? r.firstMessage
  if (!q) return null
  const reacted = 'count' in q
  const text = q.text.length > 220 ? q.text.slice(0, 217) + '…' : q.text
  return (
    <div className="s-stack">
      <p className="s-kicker">{reacted ? 'most reacted message' : `first message ${yearPhrase(r)}`}</p>
      <blockquote className="s-quote">“{text}”</blockquote>
      <p className="s-body">
        — {q.author}, {shortDate(q.time)}
        {reacted && ` · ${n((q as { count: number }).count)} reactions`}
      </p>
    </div>
  )
}
