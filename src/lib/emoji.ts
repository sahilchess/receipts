const HAS_EMOJI = /\p{Extended_Pictographic}/u
const SKIN_AND_VARIATION = /[\u{1F3FB}-\u{1F3FF}]|\uFE0F/gu
const NOT_REALLY_EMOJI = new Set(['©', '®', '™', '‼', '⁉', '↔', '↕'])

let segmenter: Intl.Segmenter | undefined

/** Returns every emoji in a string, with skin tones folded together so 👍🏽 and 👍 count as one. */
export function emojisIn(text: string): string[] {
  if (!HAS_EMOJI.test(text)) return []
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  const found: string[] = []
  for (const { segment } of segmenter.segment(text)) {
    if (!HAS_EMOJI.test(segment)) continue
    const e = segment.replace(SKIN_AND_VARIATION, '')
    if (e && !NOT_REALLY_EMOJI.has(e)) found.push(e)
  }
  return found
}
