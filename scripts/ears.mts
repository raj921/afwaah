// Makes the clips for "Test your ears": one voice in one saved crowd, with what Saaras made of the same recording.
// Run: npm run ears   Every request costs credits.
import { mkdir, writeFile } from 'node:fs/promises'
import type { Clip } from '../src/lib/ears'
import { crowd, samples, seeded } from '../src/lib/noise'
import { hear, speak } from '../src/lib/sarvam'
import { STORY } from '../src/lib/story'
import { speaker } from '../src/lib/versus'
import LINES from './lines.json'

/** Decibels the crowd is louder than the voice, the same for every line. At 8, as in the voice test, Saaras caught every Hindi word, so nobody could beat it. At 12 it caught 1 Tamil word of 19. */
const UNDER = 10
const MODEL = 'bulbul:v4-flash'
/** No times or numbers: Saaras may write one as "8:35" or in words, and that is spelling, not hearing. */
const KINDS = ['plain', 'mixed', 'excited'] as const
const folder = 'public/voices/ears'
await mkdir(folder, { recursive: true })
const signal = AbortSignal.timeout(100_000)
const blob = (wav: Buffer) => new Blob([new Uint8Array(wav)], { type: 'audio/wav' })
const made = await Promise.all(STORY.map(async (toy) => {
  const clips: Clip[] = []
  for (const [n, kind] of KINDS.entries()) {
    const code = toy.code as keyof typeof LINES
    const wav = Buffer.from(await speak(LINES[code][kind], `${code}-IN`, MODEL, speaker(MODEL, toy), signal), 'base64')
    const loud = crowd(wav, UNDER, seeded(n + 1))
    const [said, heard] = await Promise.all([wav, loud].map((sound) => hear(blob(sound), `${code}-IN`, signal)))
    const clip = `/voices/ears/${code}-${kind}.wav`
    await writeFile(`public${clip}`, loud)
    const { count, rate } = samples(loud)
    console.log(code, kind, `${(count / rate).toFixed(1)}s`, '\n  line ', LINES[code][kind], '\n  said ', said, '\n  heard', heard)
    clips.push({ clip, said, heard })
  }
  return [toy.code, clips]
}))
await writeFile('src/lib/ears.json', `${JSON.stringify(Object.fromEntries(made), null, 1)}\n`)
