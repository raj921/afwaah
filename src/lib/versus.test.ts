import * as fc from 'fast-check'
import { afterEach, expect, test as check, vi } from 'vitest'
import results from '../../stress/results.json'
import { samples, seeded } from './noise'
import { type Row, scores, share } from './scores'
import { versus } from './versus'

afterEach(() => { vi.unstubAllGlobals() })

check('the scores on the page are the ones published on 25 December', () => {
  const rows = results as Row[]
  expect(scores(rows).at(-1)).toEqual({ code: null, kept: [66, 89, 89] })
  expect(scores(rows)).toHaveLength(7)
  expect(share(rows, () => false)).toBeNull()
})
check('the same seed always gives the same crowd, from 0 up to 1', () => {
  fc.assert(fc.property(fc.nat(2 ** 32 - 1), (seed) => {
    const [a, b] = [seeded(seed), seeded(seed)]
    for (let i = 0; i < 50; i++) {
      const n = a()
      expect(n).toBe(b())
      expect(n >= 0 && n < 1).toBe(true)
    }
  }))
})

const wav = Buffer.alloc(44 + 3200)
wav.write('RIFF', 0); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt32LE(16000, 24); wav.write('data', 36); wav.writeUInt32LE(3200, 40)
for (let i = 0; i < 1600; i++) wav.writeInt16LE(Math.round(Math.sin(i / 5) * 900), 44 + i * 2)
/** Stands in for Sarvam. `harm` is what Prism answers; `line` is the translation. */
function fake({ harm = 0, name = 0, line = 'ஆட்டோ வந்தது' } = {}) {
  const asked: { path: string; body: unknown }[] = []
  const say = (path: string) => path === 'text-to-speech' ? { audios: [wav.toString('base64')] }
    : path === 'speech-to-text' ? { transcript: 'ஆட்டோ வந்தது' }
    : path === 'v2/systemone' ? { answers: { real: { noul: 0 }, group: { noul: 0 }, harm: { noul: harm }, name: { noul: name } } }
    : { choices: [{ message: { content: JSON.stringify({ en: 'The auto came', hi: 'ऑटो आया', line }) } }] }
  vi.stubGlobal('fetch', async (url: string, init: { body: unknown }) => {
    const path = url.replace('https://api.sarvam.ai/', '')
    asked.push({ path, body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body })
    return Response.json(say(path))
  })
  return asked
}
const signal = new AbortController().signal

check('both voices say the same line, and each is heard with and without the crowd', async () => {
  const asked = fake()
  const r = await versus('The auto came', 'ta', signal)
  if ('stop' in r) throw new Error(r.stop)
  expect(r.goes.map((g) => g.model)).toEqual(['bulbul:v3', 'bulbul:v4-flash'])
  expect(asked.filter((a) => a.path === 'text-to-speech').map((a) => (a.body as { text: string }).text)).toEqual([r.line, r.line])
  expect(asked.filter((a) => a.path === 'speech-to-text')).toHaveLength(4)
  // Same voice sound, same seed: any difference between the clips would be an unfair crowd.
  expect(r.goes[0].clip).toBe(r.goes[1].clip)
  expect(samples(Buffer.from(r.goes[0].clip.split(',')[1], 'base64')).count).toBe(1600)
})
check('a line already in the right letters is spoken exactly as typed', async () => {
  const asked = fake()
  expect(await versus('ஆட்டோ வந்தது!', 'ta', signal)).toMatchObject({ line: 'ஆட்டோ வந்தது!' })
  expect(asked.some((a) => a.path.endsWith('chat/completions'))).toBe(false)
})
check.each([
  [{ harm: 0.9 }, 'unsafe'],
  [{ name: 0.9 }, 'named'],
  [{ line: 'the auto came' }, 'unclear'],
])('no voice speaks a line that is refused: %o', async (answers, stop) => {
  const asked = fake(answers)
  expect(await versus('The auto came', 'ta', signal)).toEqual({ stop })
  expect(asked.some((a) => a.path === 'text-to-speech')).toBe(false)
})
