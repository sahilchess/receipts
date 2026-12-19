import { barcodeBars } from './barcode'
import { fit, n, platformName, shortDate, yearLabel } from './format'
import type { Recap } from './stats'

const W = 1080
const H = 1920
const PAPER = '#f4f0e6'
const INK = '#141414'
const MUTED = '#7a7366'
const BG = '#e8452c'
const MONO = '"IBM Plex Mono", ui-monospace, monospace'
const SERIF = '"Instrument Serif", Georgia, serif'

type Row =
  | { kind: 'center'; text: string; family: string; size: number; weight?: number; color?: string }
  | { kind: 'line'; label: string; value: string; bold?: boolean }
  | { kind: 'rule'; double?: boolean }
  | { kind: 'barcode' }
  | { kind: 'gap'; size: number }

function rowsFor(r: Recap): Row[] {
  const rows: Row[] = [
    { kind: 'center', text: 'receipts', family: SERIF, size: 64 },
    { kind: 'gap', size: 6 },
    { kind: 'center', text: fit(r.title, 30), family: MONO, weight: 600, size: 30 },
    {
      kind: 'center',
      text: `${yearLabel(r.year)} · ${r.people.length} members · ${platformName[r.platform]}`,
      family: MONO,
      size: 22,
      color: MUTED,
    },
    { kind: 'rule' },
    { kind: 'line', label: 'MESSAGES', value: n(r.totalMessages) },
    { kind: 'line', label: 'WORDS', value: n(r.totalWords) },
    { kind: 'line', label: 'PHOTOS & VIDEOS', value: n(r.totalMedia) },
    { kind: 'line', label: 'ACTIVE DAYS', value: `${n(r.activeDays)}/${n(r.spanDays)}` },
    { kind: 'rule' },
  ]
  for (const p of r.people.slice(0, 6)) rows.push({ kind: 'line', label: fit(p.name, 22), value: n(p.messages) })
  if (r.people.length > 6) rows.push({ kind: 'line', label: `+ ${r.people.length - 6} MORE`, value: '' })
  if (r.awards.length) {
    rows.push({ kind: 'rule' })
    for (const a of r.awards.slice(0, 6)) rows.push({ kind: 'line', label: a.title.toUpperCase(), value: fit(a.winner, 14) })
  }
  rows.push({ kind: 'rule' })
  if (r.topEmojis.length) rows.push({ kind: 'line', label: 'TOP EMOJI', value: r.topEmojis.slice(0, 4).map((e) => e.value).join(' ') })
  if (r.topWords[0]) rows.push({ kind: 'line', label: 'MOST SAID', value: `"${fit(r.topWords[0].value, 16)}"` })
  if (r.busiestDay.count) rows.push({ kind: 'line', label: 'BUSIEST DAY', value: shortDate(r.busiestDay.value) })
  rows.push(
    { kind: 'line', label: 'LONGEST STREAK', value: `${r.longestStreak.days} days` },
    { kind: 'rule', double: true },
    { kind: 'line', label: 'TOTAL YAP', value: n(r.totalMessages), bold: true },
    { kind: 'gap', size: 24 },
    { kind: 'barcode' },
    { kind: 'gap', size: 18 },
    { kind: 'center', text: 'THANK YOU FOR YAPPING', family: MONO, weight: 500, size: 22 },
  )
  return rows
}

function rowHeight(row: Row) {
  switch (row.kind) {
    case 'center':
      return row.size * 1.35
    case 'line':
      return 40
    case 'rule':
      return 36
    case 'barcode':
      return 90
    case 'gap':
      return row.size
  }
}

function zigzag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  // Make the teeth divide the width evenly so both edges line up.
  const tooth = w / Math.round(w / 18)
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let i = 0; i < Math.round(w / tooth); i++) {
    ctx.lineTo(x + i * tooth + tooth / 2, y - tooth / 2)
    ctx.lineTo(x + (i + 1) * tooth, y)
  }
  ctx.lineTo(x + w, y + h)
  for (let i = Math.round(w / tooth); i > 0; i--) {
    ctx.lineTo(x + i * tooth - tooth / 2, y + h + tooth / 2)
    ctx.lineTo(x + (i - 1) * tooth, y + h)
  }
  ctx.closePath()
}

export async function renderReceiptImage(r: Recap): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`64px ${SERIF}`),
    document.fonts.load(`26px ${MONO}`),
    document.fonts.load(`600 26px ${MONO}`),
    document.fonts.load(`500 26px ${MONO}`),
    document.fonts.load(`italic 44px ${SERIF}`),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)

  const rows = rowsFor(r)
  const pad = 56
  const contentH = rows.reduce((s, row) => s + rowHeight(row), 0)
  const maxH = H - 300
  const scale = Math.min(1, maxH / (contentH + pad * 2))
  const paperW = 800
  const paperH = (contentH + pad * 2) * scale
  const x = (W - paperW) / 2
  const y = (H - paperH) / 2 - 30

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 16
  ctx.fillStyle = PAPER
  zigzag(ctx, x, y, paperW, paperH)
  ctx.fill()
  ctx.restore()

  const left = x + pad
  const right = x + paperW - pad
  let cy = y + pad * scale
  ctx.textBaseline = 'middle'

  for (const row of rows) {
    const h = rowHeight(row) * scale
    const mid = cy + h / 2
    ctx.fillStyle = INK
    if (row.kind === 'center') {
      ctx.font = `${row.weight ?? 400} ${row.size * scale}px ${row.family}`
      ctx.fillStyle = row.color ?? INK
      ctx.textAlign = 'center'
      ctx.fillText(row.text, W / 2, mid)
    } else if (row.kind === 'line') {
      const size = 26 * scale
      ctx.font = `${row.bold ? 600 : 400} ${row.bold ? size * 1.15 : size}px ${MONO}`
      ctx.textAlign = 'left'
      ctx.fillText(row.label, left, mid)
      ctx.textAlign = 'right'
      ctx.fillText(row.value, right, mid)
      const labelW = ctx.measureText(row.label).width
      const valueW = ctx.measureText(row.value).width
      const dotW = ctx.measureText('.').width
      const gap = right - valueW - (left + labelW) - dotW * 2
      if (gap > 0 && !row.bold) {
        ctx.fillStyle = MUTED
        ctx.textAlign = 'left'
        ctx.fillText('.'.repeat(Math.floor(gap / dotW)), left + labelW + dotW, mid)
      }
    } else if (row.kind === 'rule') {
      ctx.strokeStyle = INK
      ctx.lineWidth = 2
      ctx.setLineDash([8, 7])
      ctx.beginPath()
      ctx.moveTo(left, mid - (row.double ? 4 : 0))
      ctx.lineTo(right, mid - (row.double ? 4 : 0))
      if (row.double) {
        ctx.moveTo(left, mid + 4)
        ctx.lineTo(right, mid + 4)
      }
      ctx.stroke()
      ctx.setLineDash([])
    } else if (row.kind === 'barcode') {
      const bars = barcodeBars(r.title + r.totalMessages)
      const total = bars.reduce((a, b) => a + b, 0)
      const unit = (right - left) / total
      let bx = left
      bars.forEach((w, i) => {
        if (i % 2 === 0) ctx.fillRect(bx, cy, w * unit, h)
        bx += w * unit
      })
    }
    cy += h
  }

  ctx.fillStyle = PAPER
  ctx.textAlign = 'center'
  ctx.font = `italic 44px ${SERIF}`
  ctx.fillText('get your group chat’s receipts', W / 2, H - 110)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'),
  )
}

export async function shareReceipt(r: Recap) {
  const blob = await renderReceiptImage(r)
  const name = `receipts-${r.title.replace(/[^\w-]+/g, '-').toLowerCase()}-${yearLabel(r.year).replace(' ', '-')}.png`
  const file = new File([blob], name, { type: 'image/png' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'receipts' })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
