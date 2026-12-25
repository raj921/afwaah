// Runs the page's own audition on eight test lines and saves what each winner gained in crowds that did not pick it.
// Run: npm run auditions   Every request costs credits.
import { writeFile } from 'node:fs/promises'
import { audition, type Proof } from '../src/lib/versus'
import LINES from './lines.json'

const jobs = (['ta', 'te', 'mr', 'kn'] as const).flatMap((code) => (['plain', 'numbers'] as const).map((kind) => ({ code, kind, line: LINES[code][kind] })))
const done: ({ code: string; kind: string; line: string; first: string } & Proof)[] = []
// One at a time: an audition is about 40 calls to Saaras, which allows 150 a minute.
for (const job of jobs) {
  const began = Date.now()
  let first = ''
  for await (const step of audition(job.line, job.code, AbortSignal.timeout(90_000))) {
    if ('reading' in step) first ||= step.reading.speaker
    else if ('proof' in step) done.push({ ...job, first, ...step.proof })
    else throw new Error(`${job.code} ${job.kind}: ${step.stop}`)
  }
  await new Promise((rest) => setTimeout(rest, 18_000 - (Date.now() - began)))
}
const mean = (of: (d: (typeof done)[number]) => number) => `${Math.round((100 * done.reduce((sum, d) => sum + of(d), 0)) / done.length)}%`
console.table(done, ['code', 'kind', 'first', 'best', 'before', 'after', 'twice'])
console.log(`${done.length} lines. First speaker ${mean((d) => d.before)}, winner ${mean((d) => d.after)}, winner said twice ${mean((d) => d.twice)}`)
await writeFile('stress/auditions.json', JSON.stringify(done, null, 1))
