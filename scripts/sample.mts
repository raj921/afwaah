// Saves one real voice test and audition, so the page can still play them with no key and after preview access ends.
// Run: npm run sample   Every request costs credits.
import { mkdir, writeFile } from 'node:fs/promises'
import { audition, type Step, versus } from '../src/lib/versus'

/** `text` is what the line means, for visitors who do not read Tamil. */
const [line, code, text] = ['47 எண் பேருந்து காலை 8:35 மணிக்கு வரும்.', 'ta', 'Bus number 47 will come at 8:35 in the morning.']
const signal = AbortSignal.timeout(100_000)
const folder = 'public/voices/test'
await mkdir(folder, { recursive: true })
const save = async (clip: string, name: string) => {
  await writeFile(`${folder}/${name}.wav`, Buffer.from(clip.split(',')[1], 'base64'))
  return `/voices/test/${name}.wav`
}
const test = await versus(line, code, signal)
if ('stop' in test) throw new Error(test.stop)
for (const go of test.goes) go.clip = await save(go.clip, go.model.replace(/\W/g, '-'))
const steps: Step[] = []
for await (const step of audition(line, code, signal)) {
  if ('stop' in step) throw new Error(step.stop)
  if ('reading' in step) step.reading.clip = await save(step.reading.clip, step.reading.speaker)
  steps.push(step)
}
await writeFile(`${folder}/sample.json`, JSON.stringify({ text, code, goes: test.goes, steps }, null, 1))
const percent = (n: number) => `${Math.round(n * 100)}%`
for (const s of steps) console.log('reading' in s ? `${s.reading.speaker} ${percent(s.reading.kept)}` : 'proof' in s ? `${s.proof.best}: ${percent(s.proof.before)} before, ${percent(s.proof.after)} after, ${percent(s.proof.twice)} said twice` : s)
