import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Recap } from '../lib/stats'
import { shareReceipt } from '../lib/share'
import { buildSlides } from '../slides/build'
import { Receipt } from './Receipt'

interface Props {
  recap: Recap
  onExit: () => void
  onYear: (year: number | null) => void
  startAtEnd?: boolean
}

export function Story({ recap, onExit, onYear, startAtEnd }: Props) {
  const slides = useMemo(() => buildSlides(recap), [recap])
  const last = slides.length
  const [index, setIndex] = useState(startAtEnd ? last : 0)
  const [saving, setSaving] = useState(false)

  const go = useCallback((delta: number) => setIndex((i) => Math.max(0, Math.min(last, i + delta))), [last])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onExit])

  const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (index === last) return
    const rect = e.currentTarget.getBoundingClientRect()
    go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1)
  }

  const save = async () => {
    setSaving(true)
    try {
      await shareReceipt(recap)
    } finally {
      setSaving(false)
    }
  }

  const onReceipt = index === last
  const theme = onReceipt ? 'ink' : slides[index].theme

  return (
    <div className="stage">
      <div className={`story theme-${theme}`}>
        <div className="progress" aria-hidden="true">
          {[...slides, null].map((_, i) => (
            <span key={i} className={i < index ? 'done' : i === index ? 'now' : ''} />
          ))}
        </div>
        <button className="close" onClick={onExit} aria-label="Close">
          ×
        </button>

        <div className="slide" onClick={onTap} key={onReceipt ? 'receipt' : slides[index].key}>
          {onReceipt ? (
            <div className="s-final">
              <Receipt recap={recap} />
            </div>
          ) : (
            slides[index].content
          )}
        </div>

        {onReceipt ? (
          <div className="final-bar">
            <button className="btn btn-light" onClick={save} disabled={saving}>
              {saving ? 'Printing…' : 'Save image'}
            </button>
            {recap.years.length > 1 && (
              <label className="year-pick">
                <span className="sr-only">Year</span>
                <select
                  value={recap.year === null ? 'all' : String(recap.year)}
                  onChange={(e) => onYear(e.target.value === 'all' ? null : Number(e.target.value))}
                >
                  {recap.years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                  <option value="all">all time</option>
                </select>
              </label>
            )}
            <button className="btn btn-ghost" onClick={() => setIndex(0)}>
              Replay
            </button>
          </div>
        ) : (
          <div className="nav-hint" aria-hidden="true">
            <span>{index + 1}</span> / {last + 1}
          </div>
        )}
      </div>
    </div>
  )
}
