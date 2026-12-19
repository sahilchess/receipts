export const n = (x: number) => x.toLocaleString('en-US')

export function hourLabel(h: number) {
  if (h === 0) return '12am'
  if (h === 12) return 'noon'
  return h < 12 ? `${h}am` : `${h - 12}pm`
}

export const shortDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const longDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
export const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

export const platformName = {
  whatsapp: 'WhatsApp',
  groupme: 'GroupMe',
  telegram: 'Telegram',
  instagram: 'Instagram',
  demo: 'sample chat',
} as const

export const yearLabel = (year: number | null) => (year === null ? 'all time' : String(year))

/** Squeeze a long name so it fits on a receipt line. */
export function fit(s: string, max: number) {
  const chars = [...s]
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : s
}
