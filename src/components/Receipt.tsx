import { useState } from 'react'
import type { Recap } from '../lib/stats'
import { n, platformName, shortDate, yearLabel } from '../lib/format'
import { Barcode } from './Barcode'

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="r-line">
      <span className="r-label">{label}</span>
      <span className="r-dots" />
      <span className="r-value">{value}</span>
    </div>
  )
}

export function Receipt({ recap, className = '' }: { recap: Recap; className?: string }) {
  const people = recap.people.slice(0, 8)
  const rest = recap.people.length - people.length
  const [printed] = useState(() =>
    new Date().toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
    }),
  )

  return (
    <div className={`receipt ${className}`}>
      <div className="r-head">
        <div className="r-brand">receipts</div>
        <div className="r-title">{recap.title}</div>
        <div className="r-sub">
          {yearLabel(recap.year)} · {recap.people.length} members · {platformName[recap.platform]}
        </div>
      </div>

      <hr />
      <Line label="messages" value={n(recap.totalMessages)} />
      <Line label="words" value={n(recap.totalWords)} />
      <Line label="photos & videos" value={n(recap.totalMedia)} />
      <Line label="active days" value={`${n(recap.activeDays)}/${n(recap.spanDays)}`} />

      <hr />
      <div className="r-cols">
        <span>item</span>
        <span>qty</span>
      </div>
      {people.map((p) => (
        <Line key={p.id} label={p.name} value={n(p.messages)} />
      ))}
      {rest > 0 && <Line label={`+ ${rest} more`} value={n(recap.people.slice(8).reduce((s, p) => s + p.messages, 0))} />}

      {recap.awards.length > 0 && (
        <>
          <hr />
          {recap.awards.slice(0, 7).map((a) => (
            <Line key={a.key} label={a.title} value={a.winner} />
          ))}
        </>
      )}

      <hr />
      {recap.topEmojis.length > 0 && (
        <Line label="top emoji" value={recap.topEmojis.slice(0, 4).map((e) => e.value).join(' ')} />
      )}
      {recap.topWords[0] && <Line label="most said" value={`"${recap.topWords[0].value}"`} />}
      {recap.busiestDay.count > 0 && <Line label="busiest day" value={shortDate(recap.busiestDay.value)} />}
      <Line label="longest streak" value={`${recap.longestStreak.days} days`} />

      <hr className="double" />
      <div className="r-total">
        <span>total yap</span>
        <span>{n(recap.totalMessages)}</span>
      </div>

      <Barcode seed={recap.title + recap.totalMessages} />
      <div className="r-foot">
        <div>thank you for yapping</div>
        <div className="r-muted">{printed}</div>
      </div>
    </div>
  )
}
