import { barcodeBars } from '../lib/barcode'

export function Barcode({ seed }: { seed: string }) {
  const bars = barcodeBars(seed)
  const offsets = bars.map((_, i) => bars.slice(0, i).reduce((a, b) => a + b, 0))
  const width = bars.reduce((a, b) => a + b, 0)
  return (
    <svg className="r-barcode" viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((w, i) => (i % 2 === 0 ? <rect key={i} x={offsets[i]} y={0} width={w} height={40} /> : null))}
    </svg>
  )
}
