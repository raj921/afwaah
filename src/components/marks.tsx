import type { survived } from '@/lib/broke'

/** A line with the words the crowd took crossed out. */
export function Marks({ marks }: { marks: ReturnType<typeof survived> }) {
  return marks.map((m, n) => <span key={n}>{m.kept ? m.word : <del className="text-rumour">{m.word}</del>} </span>)
}
