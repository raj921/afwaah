// Speaks a Tamil bus line eight times with each voice, with the time said once and then twice, and counts how often Saaras still gets the bus number and the time in a loud crowd.
// npm run bus (uses a small amount of Sarvam credits)
import { writeFileSync } from 'node:fs'
import { crowd, seeded } from '../src/lib/noise'
import { hear, speak } from '../src/lib/sarvam'

const LINES = { once: '47 எண் பேருந்து காலை 8:35 மணிக்கு வரும்.', twice: '47 எண் பேருந்து காலை 8:35 மணிக்கு வரும். காலை 8:35 மணிக்கு.' }
const SPEAKER = 'aravind_ta_suspense'
const SEEDS = [101, 202, 303, 404]
const TAKES = 8
const DB = 8
const LATEST = process.env.LATEST_VOICE_MODEL
if (!LATEST) throw new Error('Set LATEST_VOICE_MODEL in .env first.')

const signal = AbortSignal.timeout(110_000)
const blob = (wav: Buffer) => new Blob([new Uint8Array(wav)], { type: 'audio/wav' })
// Saaras writes the time as 8:35, 08:35 or "8 மணி 35".
const right = (heard: string) => ({ bus: /(^|[^\d:])47(?![\d:])/.test(heard), time: /(^|[^\d:])0?8(:| மணி )35(?!\d)/.test(heard) })

async function voice(model: string, id: string, said: keyof typeof LINES) {
  const takes: { clean: string; heard: string[] }[] = []
  for (let n = 0; n < TAKES; n += 2) {
    takes.push(...await Promise.all([0, 1].map(async () => {
      const wav = Buffer.from(await speak(LINES[said], 'ta-IN', model, SPEAKER, signal), 'base64')
      const [clean, ...heard] = await Promise.all([wav, ...SEEDS.map((s) => crowd(wav, DB, seeded(s)))].map((w) => hear(blob(w), 'ta-IN', signal)))
      return { clean, heard }
    })))
  }
  const all = takes.flatMap((t) => t.heard).map(right)
  const quiet = takes.map((t) => right(t.clean))
  return { model: id, said, listens: all.length, bus: all.filter((r) => r.bus).length, time: all.filter((r) => r.time).length, both: all.filter((r) => r.bus && r.time).length, quietBoth: quiet.filter((r) => r.bus && r.time).length, takes }
}
const runs = (await Promise.all([['bulbul:v4-flash', 'bulbul:v4-flash'], [LATEST, 'latest']].map(async ([model, id]) => [await voice(model, id, 'once'), await voice(model, id, 'twice')]))).flat()
for (const r of runs) console.log(`${r.model}, time said ${r.said}: number ${r.bus}, time ${r.time}, both ${r.both} of ${r.listens}; with no crowd ${r.quietBoth} of ${TAKES}`)
writeFileSync('stress/bus.json', `${JSON.stringify({ lines: LINES, speaker: SPEAKER, crowdDb: DB, seeds: SEEDS, date: new Date().toISOString().slice(0, 10), runs }, null, 2)}\n`)
