import * as fc from 'fast-check'
import { afterEach, expect, test, vi } from 'vitest'
import { alike, survived, through, words } from './broke'
import { makeLimits } from './limits'
import { chain, changed, fresh, type News, same } from './loop'
import { crowd, loudness, samples } from './noise'
import { written } from './script'
import { road } from './story'

afterEach(() => { vi.unstubAllGlobals() })

const word = fc.stringMatching(/^[a-zऀ-ह]{1,7}[.,!?]?$/)
const sentence = fc.array(word, { minLength: 1, maxLength: 9 }).map((w) => w.join(' '))

test('marking a change never alters the sentence', () => {
  fc.assert(fc.property(sentence, sentence, (a, b) => { expect(changed(a, b).join('')).toBe(b) }))
})
test('the mark falls on the word that changed, without its full stop', () => {
  expect(changed('The neighbour gave us sweets.', 'The neighbour gave us elephants.')).toEqual(['The neighbour gave us ', 'elephants', '.'])
  expect(changed('My cat ate it.', 'My angry cat ate it.')).toEqual(['My ', 'angry', ' cat ate it.'])
  expect(changed('My cat ate it.', 'My cat ate it.')[1]).toBe('')
})
test('punctuation and capitals are not a mishearing', () => {
  expect(same('राजा आ गए।', 'राजा आ गए')).toBe(true)
  expect(same('The King left!', 'the king left')).toBe(true)
  expect(same('राजा आ गए', 'राजा सो गए')).toBe(false)
})
test('a line in the wrong letters is caught', () => {
  expect(written('నేటితో ఆ పాలవాడికి 5-వ రోజు కోపం.', /^\p{Script=Telugu}+$/u)).toBe(true)
  expect(written('ஆயிரம் வருடాలకు తర్వాత', /^\p{Script=Telugu}+$/u)).toBe(false)
  expect(written('123!', /^\p{Script=Telugu}+$/u)).toBe(false)
})

/** A minimal WAV: a steady tone, with an extra block before the sound as some encoders write. */
function tone(count: number, height: number) {
  const b = Buffer.alloc(54 + count * 2)
  b.write('RIFF', 0); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt32LE(16000, 24)
  b.write('LIST', 36); b.writeUInt32LE(2, 40); b.write('data', 46); b.writeUInt32LE(count * 2, 50)
  for (let i = 0; i < count; i++) b.writeInt16LE(Math.round(Math.sin(i / 5) * height), 54 + i * 2)
  return b
}
test('the crowd is as loud as asked, and never clips or changes the length', () => {
  fc.assert(fc.property(fc.integer({ min: 4000, max: 9000 }), fc.integer({ min: 200, max: 1500 }), fc.integer({ min: 0, max: 10 }), (count, height, under) => {
    const quiet = tone(count, height)
    const loud = crowd(quiet, under)
    expect(samples(loud)).toEqual(samples(quiet))
    // Voice and noise are independent, so their powers add.
    expect(loudness(loud) / (loudness(quiet) * Math.sqrt(1 + 10 ** (under / 10)))).toBeCloseTo(1, 0)
  }), { numRuns: 40 })
  const packed = crowd(tone(8000, 32000), 10)
  expect(loudness(packed)).toBeLessThan(32000)
})
test('something that is not sound is refused', () => {
  expect(() => samples(Buffer.from('<html>not a wav file at all</html>'))).toThrow()
})

test('no visitor and no minute can go over its limit, however the visits arrive', () => {
  fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 4 }), fc.integer({ min: 0, max: 90_000 })), { maxLength: 120 }), (visits) => {
    const mayRun = makeLimits(30)
    let now = 0
    const ran: { who: string; at: number }[] = []
    for (const [who, wait] of visits) {
      now += wait
      if (mayRun(`v${who}`, now)) ran.push({ who: `v${who}`, at: now })
    }
    expect(ran.length).toBeLessThanOrEqual(30)
    for (const r of ran) {
      expect(ran.filter((o) => o.at <= r.at && r.at - o.at < 60_000).length).toBeLessThanOrEqual(4)
      expect(ran.filter((o) => o.who === r.who && o.at <= r.at && r.at - o.at < 600_000).length).toBeLessThanOrEqual(4)
    }
  }))
})

test('how alike two lines sound runs from 0 to 1 and does not depend on their order', () => {
  fc.assert(fc.property(sentence, sentence, (a, b) => {
    expect(alike(a, a)).toBe(1)
    expect(alike(a, b)).toBeCloseTo(alike(b, a), 10)
    expect(alike(a, b)).toBeGreaterThanOrEqual(0)
    expect(alike(a, b)).toBeLessThanOrEqual(1)
  }))
  // Two real mishearings: the first keeps the story going, the second loses it.
  expect(alike('ಹಾಲು ಮಾರುವವನು ಊರು ಬಿಟ್ಟು ಹೋಗಿದ್ದಾನೆ', 'ಹಾಲು ಮಾರುವವನು ಊರಿಗೆ ಹೋಗುತ್ತಾನೆ')).toBeGreaterThan(0.55)
  expect(alike('ಹಾಲು ಮಾರುವವನು ಊರು ಬಿಟ್ಟು ಹೋಗಿದ್ದಾನೆ', 'ಮಾಲಿ ಮಾತಾಡುವವರು')).toBeLessThan(0.55)
})

test('every spoken word is marked once, in order, as kept or lost', () => {
  fc.assert(fc.property(sentence, sentence, (said, heard) => {
    const marks = survived(said, heard)
    expect(marks.map((m) => m.word)).toEqual(said.split(/\s+/).filter((w) => words(w).length))
    expect(marks.filter((m) => m.kept).length).toBeLessThanOrEqual(words(heard).length)
    expect(survived(said, said).every((m) => m.kept)).toBe(true)
    expect(survived(said, '').some((m) => m.kept)).toBe(false)
  }))
  const lost = (said: string, heard: string) => survived(said, heard).filter((m) => !m.kept).map((m) => m.word)
  expect(lost('मेरे पड़ोसी ने नया पंखा खरीदा।', 'मेरे पड़ोसी ने पंखा खरीदा')).toEqual(['नया'])
  // One word heard twice still only counts for one of the two that were said.
  expect(lost('नया पंखा नया', 'नया')).toHaveLength(2)
})

test('a toy cannot take the story back to a word it already used', () => {
  const earlier = ['My neighbour bought a new fan', 'My neighbour ate a new fan']
  expect(fresh('My neighbour ate a new fan', 'My neighbour bought a new fan', earlier)).toBe(false)
  expect(fresh('My neighbour ate a new fan', 'My neighbour married a new fan', earlier)).toBe(true)
  fc.assert(fc.property(sentence, sentence, (heard, now) => { expect(fresh(heard, now, [])).toBe(true) }))
})

test('a line that lost most of its words does not get through, however alike it sounds', () => {
  // Real, from the live site: 3 words of 9 were left, and the story broke.
  const [said, heard] = ['தபால்காரர் இன்று காலை நம் ஆசிரியைக்கு ஒரு உயிருள்ள பார்சலை வைத்துவிட்டார்.', 'வாக்கர் என்ற காரை ஆசிரியர் ஒரு உயிருள்ள பாறையாக வைத்துவிட்டார்.']
  expect(alike(said, heard)).toBeGreaterThan(0.55)
  expect(through(said, heard)).toBe(false)
  expect(through(said, said)).toBe(true)
  fc.assert(fc.property(sentence, sentence, (a, b) => {
    const marks = survived(a, b)
    if (through(a, b)) expect(marks.filter((m) => m.kept).length * 2).toBeGreaterThanOrEqual(marks.length)
  }))
})

test.each([
  { second: false, busy: '' },
  { second: true, busy: '' },
  { second: false, busy: 'chat/completions' },
])('a story reaches the last toy when every new version is refused, or both models turn busy after the first toy (%o)', async ({ second, busy }) => {
  vi.stubGlobal('setTimeout', (done: () => void) => queueMicrotask(done)) // No real waiting between retries.
  const LINES: Record<string, string> = { hi: 'राजा', bn: 'রাজা', ta: 'ராஜா', te: 'రాజు', mr: 'राजा', kn: 'ರಾಜ', od: 'ରାଜା', ml: 'രാജാവ്', gu: 'રાજા', pa: 'ਰਾਜਾ' }
  const wav = Buffer.alloc(44 + 3200)
  wav.write('RIFF', 0, 'latin1'); wav.write('WAVEfmt ', 8, 'latin1'); wav.writeUInt32LE(16, 16)
  wav.writeUInt32LE(16000, 24); wav.write('data', 36, 'latin1'); wav.writeUInt32LE(3200, 40)
  let spoken = ''
  let translated = 0
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('speech-to-text')) return Response.json({ transcript: spoken })
    const body = JSON.parse(init.body as string)
    if (url.endsWith('text-to-speech')) return (spoken = body.text, Response.json({ audios: [wav.toString('base64')] }))
    if (url.endsWith('translate')) return (translated++, Response.json({ translated_text: LINES[body.target_language_code.slice(0, 2)] }))
    // Prism calls every line safe, but never the same story.
    if (url.endsWith('systemone')) return Response.json({ answers: Object.fromEntries(Object.keys(body.questions).map((q) => [q, { noul: 0 }])) })
    if (url.endsWith('embeddings')) return new Response('down', { status: 500 }) // Only names the biggest twist, so it may fail.
    if (busy && spoken && url.endsWith(busy)) return new Response('busy', { status: 429 })
    const line = LINES[road(second).find(({ tongue }) => body.messages[0].content.includes(`${tongue.en} script`))!.code]
    // Real: asked to translate again, the model sometimes writes its English in Hindi letters.
    const en = body.messages[0].content.startsWith('You translate') && spoken ? 'द किंग' : 'The king is flying'
    return Response.json({ choices: [{ message: { content: JSON.stringify({ heard_en: 'The king is sneezing', heard_hi: 'राजा छींक रहे हैं', en, hi: 'राजा उड़ रहे हैं', line }) } }] })
  })
  const news: News[] = []
  for await (const n of chain('The king is sneezing', new AbortController().signal, second)) news.push(n)
  expect(news.flatMap((n) => ('hop' in n ? n.hop.code : []))).toEqual(road(second).map((t) => t.code))
  expect(news.some((n) => 'stop' in n)).toBe(false)
  expect(translated).toBe(5) // The first toy has no English to translate from yet.
})

test('two stories on different roads speak ten languages, each with its own voice', () => {
  const both = [...road(false), ...road(true)]
  expect(new Set(both.map((t) => t.code)).size).toBe(10)
  expect(new Set(both.map((t) => t.voice)).size).toBe(10)
  for (const second of [false, true]) expect(new Set(road(second).map((t) => t.code)).size).toBe(6)
})

/** Answers every Sarvam call a story needs, so a test only says what differs. `asked` lists each address called. */
function fakeSarvam(other: (path: string, body: BodyInit | null | undefined) => Response | undefined) {
  vi.stubGlobal('setTimeout', (done: () => void) => queueMicrotask(done))
  const asked: string[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = url.replace('https://api.sarvam.ai/', '')
    asked.push(path)
    const answer = other(path, init.body)
    if (answer) return answer
    if (path === 'v2/systemone') return Response.json({ answers: Object.fromEntries(Object.keys(JSON.parse(init.body as string).questions).map((q) => [q, { noul: 0 }])) })
    return new Response('not part of this test', { status: 400 })
  })
  return asked
}
/** What the first toy is told, before any toy speaks. */
const opening = async (whisper: Blob) => (await chain(whisper, new AbortController().signal).next()).value
const says = (content: string) => Response.json({ choices: [{ message: { content } }] })
const PHOTO = new Blob(['x'], { type: 'image/jpeg' })

test.each([
  { found: 'Goat walks into bank', status: 'completed', told: 'Goat walks into bank', source: 'read' },
  { found: 'Sharma Sweets', status: 'completed', told: 'A goat rides a bicycle', source: 'seen' },
  { found: null, status: 'completed', told: 'A goat rides a bicycle', source: 'seen' },
  { found: null, status: 'failed', told: 'A goat rides a bicycle', source: 'seen' },
  { found: null, status: 'running', told: 'A goat rides a bicycle', source: 'seen' },
])('a photo starts the story from its headline, or from what it shows when there is none (%o)', async ({ found, status, told, source }) => {
  const asked = fakeSarvam((path) => {
    if (path.endsWith('extract')) return Response.json({ job_id: 'j1' })
    if (path.endsWith('status')) return Response.json({ status })
    if (path.endsWith('results')) return Response.json({ result: { headline: found } })
    if (path === 'v2/chat/completions') return says('A goat rides a bicycle')
  })
  expect(await opening(PHOTO)).toEqual({ told, renamed: false, source })
  expect(asked.filter((path) => path.endsWith('status')).length).toBeLessThanOrEqual(15)
})
test('a photo still works when one of its two readers is down', async () => {
  fakeSarvam((path) => (path === 'v2/chat/completions' ? says('A goat rides a bicycle') : undefined))
  expect(await opening(PHOTO)).toMatchObject({ source: 'seen' })
  fakeSarvam((path) => (path.endsWith('extract') ? Response.json({ job_id: 'j1' }) : path.endsWith('status') ? Response.json({ status: 'completed' }) : path.endsWith('results') ? Response.json({ result: { headline: 'Goat walks into bank' } }) : undefined))
  expect(await opening(PHOTO)).toMatchObject({ source: 'read' })
  fakeSarvam(() => undefined)
  expect(await opening(PHOTO)).toEqual({ stop: 'failed' })
})
test('a photo goes through the same judge as a whisper', async () => {
  fakeSarvam((path) => {
    if (path === 'v2/chat/completions') return says('A crowd burns a real shop')
    if (path === 'v2/systemone') return Response.json({ answers: { real: { noul: 0.9 }, group: { noul: 0 }, name: { noul: 0 }, harm: { noul: 0 } } })
  })
  expect(await opening(PHOTO)).toEqual({ stop: 'unsafe' })
})
test('a whisper is written down by Dictate, without the part the visitor took back', async () => {
  const asked = fakeSarvam((path) => (path === 'v2/dictate' ? Response.json({ text: 'Our teacher got a puppy.', transcript: 'Our neighbour, no no, our teacher got a puppy.' }) : undefined))
  expect(await opening(new Blob(['x'], { type: 'audio/webm;codecs=opus' }))).toEqual({ told: 'Our teacher got a puppy.', renamed: false, source: 'said' })
  expect(asked).not.toContain('speech-to-text')
})
