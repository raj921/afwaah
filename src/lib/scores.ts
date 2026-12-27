import { survived } from './broke'

/** One voice's line at one noise level, as `npm run stress` saves it. `under` is null with no crowd at all. */
export type Row = { model: string; code: string; kind: string; line: string; under: number | null; heard: string }

/** Saaras may write "laptop" in Hindi letters or "8:35" in words. That is spelling, not noise, so noisy listens are compared with what it wrote when there was no crowd. */
const marks = (all: Row[], r: Row) => {
  if (r.under === null) return survived(r.line, r.heard)
  const clean = all.find((c) => c.under === null && c.model === r.model && c.code === r.code && c.kind === r.kind && c.line === r.line)
  return clean ? survived(clean.heard, r.heard) : []
}

/** The percentage of words that got through in the rows `pick` chooses, or null when it chooses none. */
export function share(all: Row[], pick: (r: Row) => boolean) {
  const found = all.filter(pick).flatMap((r) => marks(all, r))
  return found.length ? Math.round((100 * found.filter((m) => m.kept).length) / found.length) : null
}

/** How many decibels louder than the voice the crowd is, in the hardest saved test and in the one visitors run. */
export const HARDEST = 8
export const MODELS = ['bulbul:v3', 'bulbul:v4-flash', 'latest'] as const
/** What visitors call each voice. The page translates the last one. */
export const NAMES: Record<string, string> = { 'bulbul:v3': 'Bulbul v3', 'bulbul:v4-flash': 'Bulbul v4 Flash', latest: "Sarvam's latest TTS model" }
/** One row for each language, then one for all of them together, where `code` is null. */
export type Scores = { code: string | null; kept: (number | null)[] }[]
export const scores = (all: Row[]): Scores =>
  [...new Set(all.map((r) => r.code)), null].map((code) => ({ code, kept: MODELS.map((model) => share(all, (r) => r.model === model && r.under === HARDEST && (!code || r.code === code))) }))
