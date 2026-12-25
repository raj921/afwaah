import * as fc from 'fast-check'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { TONGUES } from './story'
import { audition, cast, type Step, twice, versus } from './versus'

const signal = new AbortController().signal
const LINE = 'ஆட்டோ வந்தது இன்று காலை'
const PREVIEW = 'secret-preview'

const wav = Buffer.alloc(44 + 3200)
wav.write('RIFF', 0); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt32LE(16000, 24); wav.write('data', 36); wav.writeUInt32LE(3200, 40)
// A flat sound: only a crowd can make its samples differ.
for (let i = 0; i < 1600; i++) wav.writeInt16LE(900, 44 + i * 2)

/** Stands in for Sarvam. Each speaker's recording holds its place in the cast, so the listener knows whose it is. `clear` says how many of the 4 words survive. */
function fake(clear: (voice: string) => number, refuse: (body: { model: string; speaker: string }) => boolean = () => false) {
  const spoken: { model: string; speaker: string }[] = []
  vi.stubGlobal('fetch', async (url: string, init: { body: string | FormData }) => {
    if (init.body instanceof FormData) {
      const sound = Buffer.from(await (init.body.get('file') as Blob).arrayBuffer())
      // The rate field is never touched by the crowd, so it can carry the speaker's number.
      const voice = cast('ta')[sound.readUInt32LE(24) - 16000]
      const quiet = Array.from({ length: 1600 }, (_, i) => sound.readInt16LE(44 + i * 2)).every((v) => v === 900)
      return Response.json({ transcript: LINE.split(' ').slice(0, quiet ? 4 : clear(voice)).join(' ') })
    }
    const body = JSON.parse(init.body)
    if (url.endsWith('systemone')) return Response.json({ answers: { real: { noul: 0 }, group: { noul: 0 }, harm: { noul: 0 }, name: { noul: 0 } } })
    spoken.push(body)
    if (refuse(body)) return new Response(`no such model ${body.model}`, { status: 400 })
    const said = Buffer.from(wav)
    said.writeUInt32LE(16000 + cast('ta').indexOf(body.speaker), 24)
    return Response.json({ audios: [said.toString('base64')] })
  })
  return spoken
}
const all = async () => {
  const steps: Step[] = []
  for await (const step of audition(LINE, 'ta', signal)) steps.push(step)
  return steps
}
beforeEach(() => { vi.stubEnv('LATEST_VOICE_MODEL', PREVIEW) })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

test('every language has a cast without repeats, starting with the speaker the voice test uses', () => {
  for (const code of Object.keys(TONGUES)) {
    expect(cast(code).length).toBeGreaterThan(1)
    expect(new Set(cast(code)).size).toBe(cast(code).length)
    // The page names each speaker's home language from its id.
    for (const id of cast(code)) expect(Object.keys(TONGUES)).toContain(id.split('_')[1])
  }
})
test('saying a line twice never scores below hearing it once', () => {
  const listens = fc.integer({ min: 1, max: 9 }).chain((n) => fc.array(fc.array(fc.boolean(), { minLength: n, maxLength: n }), { minLength: 2, maxLength: 4 }))
  fc.assert(fc.property(listens, (heard) => {
    const once = heard.flat().filter(Boolean).length / heard.flat().length
    expect(twice(heard)).toBeGreaterThanOrEqual(once - 1e-9)
    expect(twice(heard)).toBeLessThanOrEqual(1)
  }))
})
test('the clearest speaker wins, and is measured against the first one in new crowds', async () => {
  const [first, , , , winner] = cast('ta')
  fake((voice) => (voice === winner ? 4 : voice === first ? 1 : 2))
  expect((await all()).at(-1)).toEqual({ proof: { best: winner, before: 0.25, after: 1, twice: 1 } })
})
test('a tie keeps the first speaker, so nobody switches for nothing', async () => {
  fake(() => 2)
  expect((await all()).at(-1)).toEqual({ proof: { best: cast('ta')[0], before: 0.5, after: 0.5, twice: 0.5 } })
})
test('one speaker who cannot read does not end the audition', async () => {
  const lost = cast('ta')[2]
  fake(() => 4, (b) => b.speaker === lost)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const steps = await all()
  expect(steps.filter((s) => 'reading' in s)).toHaveLength(cast('ta').length - 1)
  expect(steps.at(-1)).toHaveProperty('proof')
})
test('without preview access, v4 Flash auditions instead and the voice test compares the public voices', async () => {
  const spoken = fake(() => 4, (b) => b.model === PREVIEW)
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect((await all()).at(-1)).toHaveProperty('proof')
  expect(new Set(spoken.slice(1).map((b) => b.model))).toEqual(new Set(['bulbul:v4-flash']))
  const r = await versus(LINE, 'ta', signal)
  expect('goes' in r && r.goes.map((g) => g.model)).toEqual(['bulbul:v3', 'bulbul:v4-flash'])
  // The preview model's name is private.
  expect(log).toHaveBeenCalled()
  expect(JSON.stringify(log.mock.calls)).not.toContain(PREVIEW)
})
test('with preview access, its private name never leaves the server', async () => {
  fake(() => 4)
  expect(JSON.stringify([await all(), await versus(LINE, 'ta', signal)])).not.toContain(PREVIEW)
})
