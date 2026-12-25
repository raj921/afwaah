/** What Saaras made of a line when the crowd was `under` decibels louder than the voice. 0 or less is quieter than the voice. */
export type Listen = { under: number; text: string }

export const words = (s: string) => s.normalize('NFC').replace(/[\p{P}\p{S}]/gu, '').split(/\s+/).filter(Boolean)

/** How much of the sound two lines share, 0 to 1, from their pairs of neighbouring letters. */
export function alike(a: string, b: string) {
  const pairs = (s: string) => [...words(s).join(' ')].map((c, i, all) => c + (all[i + 1] ?? ''))
  const [x, y] = [pairs(a), pairs(b)]
  const left = [...y]
  const shared = x.filter((p) => left.includes(p) && left.splice(left.indexOf(p), 1)).length
  return x.length + y.length ? (2 * shared) / (x.length + y.length) : 1
}

/** Enough of the line survived for the next toy to go on with it: it sounds alike, and at least half its words are still there. Sound alone let a line through that had kept 3 words of 9. */
export const through = (said: string, heard: string) => {
  const marks = survived(said, heard)
  return words(heard).length > 1 && alike(heard, said) >= 0.55 && marks.filter((m) => m.kept).length * 2 >= marks.length
}

/** Saaras may spell a word it heard correctly in another accepted way, so a near match counts as kept. */
const kept = (a: string, b: string) => a === b || alike(a, b) >= 0.7

/** Marks each word that was said as kept or lost, matching the two lines in order (longest common subsequence). */
export function survived(said: string, heard: string): { word: string; kept: boolean }[] {
  const a = said.split(/\s+/).filter((w) => words(w).length)
  const [x, y] = [a.map((w) => words(w).join('').toLowerCase()), words(heard).map((w) => w.toLowerCase())]
  const best = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0))
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--) best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], kept(x[i], y[j]) ? 1 + best[i + 1][j + 1] : 0)
  let j = 0
  return a.map((word, i) => {
    while (j < y.length && best[i][j] === best[i][j + 1]) j++
    const hit = j < y.length && kept(x[i], y[j]) && best[i][j] === 1 + best[i + 1][j + 1]
    if (hit) j++
    return { word, kept: hit }
  })
}
