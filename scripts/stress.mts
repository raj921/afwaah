// Speaks the same lines with each voice model, buries them in the same crowd, and counts the words Saaras can still make out.
// Run: npm run stress -- bulbul:v3 bulbul:v4-flash [--kinds plain,mixed]   Every request costs credits.
// `latest` is the preview model. Its name is private, so it comes from LATEST_VOICE_MODEL in .env and is never printed or saved.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { survived } from '../src/lib/broke'
import { hear, speak } from '../src/lib/loop'
import { crowd } from '../src/lib/noise'
import { STORY } from '../src/lib/story'
import LINES from './lines.json'

const args = process.argv.slice(2)
const at = args.indexOf('--kinds')
const kinds = at < 0 ? null : args.splice(at, 2)[1].split(',')
if (!args.length) throw new Error('Name at least one voice model, for example bulbul:v4-flash.')

const latest = process.env.LATEST_VOICE_MODEL
if (args.includes('latest') && !latest) throw new Error('Set LATEST_VOICE_MODEL in .env first.')

/** Decibels the crowd is louder than the voice. Null is no crowd at all, which shows mistakes that are not the noise's fault. */
const LEVELS = [null, 0, 4, 8]
/** The same random numbers for every model, so both voices face the same crowd. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const jobs = args.flatMap((model) => STORY.flatMap(({ code, voice }) =>
  Object.entries(LINES[code as keyof typeof LINES]).filter(([kind]) => !kinds || kinds.includes(kind)).map(([kind, line]) => ({ model, code, kind, line, // The Kannada toy's voice is missing from the latest model, so both v4 models use one they share.
    speaker: model === 'bulbul:v3' ? undefined : code === 'kn' ? 'suchitra_kn_narration' : voice })),
))
type Row = { model: string; code: string; kind: string; line: string; under: number | null; heard: string }
/** Finished lines are kept between runs, so a rerun only pays for what is missing. Delete the file to start again. */
const results: Row[] = JSON.parse(await readFile('stress/results.json', 'utf8').catch(() => '[]'))
const todo = jobs.filter((j) => !results.some((r) => r.model === j.model && r.kind === j.kind && r.line === j.line))
let failed = 0
/** Saaras allows 150 requests a minute so listens start a little further apart than that. */
let slot = 0
const turn = () => {
  slot = Math.max(slot + 420, Date.now())
  return new Promise((done) => setTimeout(done, slot - Date.now()))
}
const work = async () => {
  for (let job = todo.shift(); job; job = todo.shift()) {
    const { model, code, kind, line, speaker } = job
    try {
      const signal = AbortSignal.timeout(90_000)
      const wav = Buffer.from(await speak(line, `${code}-IN`, model === 'latest' ? latest! : model, speaker, signal), 'base64')
      const row: Row[] = []
      for (const [n, under] of LEVELS.entries()) {
        await turn()
        const sound = under === null ? wav : crowd(wav, under, seeded(n + 1))
        const heard = await hear(new Blob([new Uint8Array(sound)], { type: 'audio/wav' }), `${code}-IN`, signal)
        row.push({ model, code, kind, line, under, heard })
      }
      // Only whole lines count, so a line that failed halfway cannot tilt one noise level.
      results.push(...row)
    } catch (error) {
      failed++
      console.error(`${model} ${code} ${kind}:`, error)
    }
  }
}
await Promise.all(Array.from({ length: 6 }, work))

/** Saaras may write "laptop" in Hindi letters or "8:35" in words. That is spelling, not noise, so noisy listens are compared with what it wrote when there was no crowd. */
const marks = (r: Row) => survived(r.under === null ? r.line : results.find((c) => c.under === null && c.model === r.model && c.line === r.line)!.heard, r.heard)
const share = (rows: Row[]) => {
  const all = rows.flatMap(marks)
  return all.length ? `${Math.round((100 * all.filter((m) => m.kept).length) / all.length)}%` : '-'
}
const table = (key: 'code' | 'kind') => Object.fromEntries([...new Set(results.map((r) => r[key]))].flatMap((v) => args.map((model) => [`${v} ${model}`, Object.fromEntries(LEVELS.map((l) => [l === null ? 'no crowd' : `+${l} dB`, share(results.filter((r) => r[key] === v && r.model === model && r.under === l))]))])))
console.log('Words Saaras still made out')
console.table(Object.fromEntries(args.map((model) => [model, Object.fromEntries(LEVELS.map((l) => [l === null ? 'no crowd' : `+${l} dB`, share(results.filter((r) => r.model === model && r.under === l))]))])))
console.table(table('code'))
console.table(table('kind'))
await mkdir('stress', { recursive: true })
await writeFile('stress/results.json', JSON.stringify(results, null, 1))
if (failed) console.error(`${failed} lines failed and are not counted.`)
