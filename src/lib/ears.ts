import { survived } from './broke'
import CLIPS from './ears.json'
import type { Stop } from './sarvam'

/** One line in the crowd. `said` is what Saaras wrote with no crowd, and `heard` is what it wrote from this very recording. */
export type Clip = { clip: string; said: string; heard: string }
/** The same clips for everybody, so one visitor's score can be held against another's and against Saaras. */
export const EARS: Record<string, Clip[]> = CLIPS
/** What Saaras wrote down when the visitor repeated each clip, in the same order. */
export type Repeated = { heard: string[] } | { stop: Stop }

/** The visitor's words and Saaras's, both held against the line as it sounded with no crowd. */
export function compare(clips: Clip[], repeated: string[]) {
  const lines = clips.map((c, i) => ({ ...c, wrote: repeated[i], you: survived(c.said, repeated[i]), saaras: survived(c.said, c.heard) }))
  const kept = (who: 'you' | 'saaras') => lines.reduce((sum, l) => sum + l[who].filter((m) => m.kept).length, 0)
  return { lines, you: kept('you'), saaras: kept('saaras'), all: lines.reduce((sum, l) => sum + l.you.length, 0) }
}
