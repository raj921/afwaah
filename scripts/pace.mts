// Records the Tamil pace test clips and results used on /test.
// npm run pace (uses a small amount of Sarvam credits)
import { mkdirSync, writeFileSync } from 'node:fs'
import { survived } from '../src/lib/broke'
import { crowd, samples, seeded } from '../src/lib/noise'
import { hear, speak } from '../src/lib/sarvam'

const LINE = '47 எண் பேருந்து காலை 8:35 மணிக்கு வரும்.'
const CODE = 'ta'
const DB = 8
const SEEDS = [101, 202, 303, 404]
const OUT = 'public/voices/pace'
const LATEST = process.env.LATEST_VOICE_MODEL

const CASES: { id: string; model: 'bulbul:v4-flash' | 'latest'; speaker: string; pace: number }[] = [
  { id: 'flash-100', model: 'bulbul:v4-flash', speaker: 'aravind_ta_suspense', pace: 1 },
  { id: 'flash-075', model: 'bulbul:v4-flash', speaker: 'aravind_ta_suspense', pace: 0.75 },
  { id: 'latest-100', model: 'latest', speaker: 'aravind_ta_suspense', pace: 1 },
  { id: 'latest-075', model: 'latest', speaker: 'aravind_ta_suspense', pace: 0.75 },
  { id: 'latest-065', model: 'latest', speaker: 'aravind_ta_suspense', pace: 0.65 },
  { id: 'ashok-100', model: 'latest', speaker: 'ashok_hi_character', pace: 1 },
]

const blob = (wav: Buffer) => new Blob([new Uint8Array(wav)], { type: 'audio/wav' })
const signal = AbortSignal.timeout(60_000)

mkdirSync(OUT, { recursive: true })
const runs = []
for (const c of CASES) {
  const realModel = c.model === 'latest' ? LATEST : c.model
  if (!realModel) throw new Error('Set LATEST_VOICE_MODEL in .env to run the latest model cases.')
  const wav = Buffer.from(await speak(LINE, `${CODE}-IN`, realModel, c.speaker, signal, c.pace), 'base64')
  const { count, rate } = samples(wav)
  const loud = SEEDS.map((s) => crowd(wav, DB, seeded(s)))
  const [clean, ...heard] = await Promise.all([wav, ...loud].map((s) => hear(blob(s), `${CODE}-IN`, signal)))
  const marks = heard.flatMap((h) => survived(clean || LINE, h))
  const kept = marks.filter((m) => m.kept).length
  const clip = `/voices/pace/${c.id}.wav`
  writeFileSync(`${OUT}/${c.id}.wav`, loud[0])
  const row = {
    id: c.id,
    model: c.model,
    speaker: c.speaker,
    pace: c.pace,
    seconds: Number((count / rate).toFixed(2)),
    kept,
    total: marks.length,
    pct: marks.length ? Math.round((100 * kept) / marks.length) : 0,
    clean,
    heard,
    clip,
  }
  runs.push(row)
  console.log(`${c.id}: ${row.seconds}s ${kept}/${marks.length} (${row.pct}%) -> ${heard[0]}`)
}
writeFileSync('stress/pace.json', `${JSON.stringify({ line: LINE, language: `${CODE}-IN`, crowdDb: DB, seeds: SEEDS, date: new Date().toISOString().slice(0, 10), runs }, null, 2)}\n`)
