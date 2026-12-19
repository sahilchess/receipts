/** Bar widths derived from a string, so the same chat always gets the same barcode. */
export function barcodeBars(seed: string, count = 52): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  const bars: number[] = []
  for (let i = 0; i < count; i++) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995)
    bars.push(1 + ((h >>> 0) % 3))
  }
  return bars
}
