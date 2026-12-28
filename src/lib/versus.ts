import { survived } from './broke'
import { judge } from './judge'
import { crowd, seeded } from './noise'
import { chat, Halt, hear, speak, type Stop } from './sarvam'
import { HARDEST, MODELS } from './scores'
import { faithful, SCRIPT, TRANSLATION, written } from './script'
import { road, type Tongue } from './story'

/** One voice's go at the visitor's line. `said` is what Saaras wrote with no crowd, `heard` is what was left in it, and `clip` is where to play the voice in that crowd. */
export type Go = { model: string; said: string; heard: string; clip: string }
export type Test = { line: string; goes: Go[] } | { stop: Stop }

/** The preview model's name is private, so everywhere else it is only called `latest`. Without the name, that voice sits out. */
const LATEST = 'latest'
const named = (model: string) => (model === LATEST ? process.env.LATEST_VOICE_MODEL : model)
/** The latest model does not have these toys' own voices. It has no Odia or Malayalam speakers at all, so a Kannada one reads those. */
const STAND_IN = 'suchitra_kn_narration'
/** Both v4 models use the same speaker, so a difference between them is the model's. v3 has none of these speakers. */
export const speaker = (model: string, { code, voice }: Tongue) => (model === 'bulbul:v3' ? undefined : ['kn', 'od', 'ml'].includes(code) ? STAND_IN : voice)

const toy = (code: string) => [...road(false), ...road(true)].find((t) => t.code === code)!
const blob = (wav: Buffer) => new Blob([new Uint8Array(wav)], { type: 'audio/wav' })
const newSeed = () => Math.floor(Math.random() * 2 ** 32)
const stopped = (error: unknown): { stop: Stop } => {
  if (!(error instanceof Halt)) console.error(error)
  return { stop: error instanceof Halt ? error.stop : 'failed' }
}

/** The visitor's line in the chosen language, once Prism has let it through. */
async function prepared(typed: string, code: string, signal: AbortSignal) {
  let line = typed
  // Hindi and Marathi share letters, so the letters alone do not show which of the two this is.
  if (!written(typed, SCRIPT[code]) || code === 'hi' || code === 'mr') {
    line = (await chat(faithful('any language', toy(code).tongue.en), { heard: typed }, TRANSLATION, 0.2, signal))?.line ?? ''
    if (line.length > 160 || !written(line, SCRIPT[code])) throw new Halt('unclear')
  }
  const { safe, named } = await judge(`${typed}\n${line}`, signal)
  if (!safe) throw new Halt('unsafe')
  if (named) throw new Halt('named')
  return line
}

/** Speaks a line once and has Saaras listen with no crowd, then in one crowd for each seed. */
async function listen(line: string, code: string, model: string, seeds: number[], signal: AbortSignal, voice = speaker(model, toy(code)), pace?: number) {
  const wav = Buffer.from(await speak(line, `${code}-IN`, named(model)!, voice, signal, pace), 'base64')
  const loud = seeds.map((seed) => crowd(wav, HARDEST, seeded(seed)))
  const [said, ...heard] = await Promise.all([wav, ...loud].map((sound) => hear(blob(sound), `${code}-IN`, signal)))
  return { said: said || line, heard, clip: `data:audio/wav;base64,${loud[0].toString('base64')}` }
}

/** Has each Bulbul version say a line in the same crowds. */
async function everyVoice(line: string, code: string, crowds: number, signal: AbortSignal, pace?: number) {
  const seeds = Array.from({ length: crowds }, newSeed)
  const goes = await Promise.all(MODELS.filter(named).map(async (model) => {
    try {
      return { model, ...(await listen(line, code, model, seeds, signal, undefined, pace)) }
    } catch (error) {
      // Preview access can end at any time, and the two public voices are still worth comparing.
      if (model !== LATEST) throw error
      return null
    }
  }))
  return goes.filter((go) => go !== null)
}

/** One line the agent tried. `kept` is the share of its words that got through, 0 to 1. */
export type Trial = { text: string; code: string; line: string; voices: { model: string; kept: number; lost: string[]; clip: string }[] }
/** The voice test as the agent's tool. Two crowds, because one alone is often luck. */
export async function trial(text: string, code: string, signal: AbortSignal): Promise<Trial> {
  const line = await prepared(text, code, signal)
  const voices = (await everyVoice(line, code, 2, signal)).map(({ model, said, heard, clip }) => {
    const marks = heard.flatMap((h) => survived(said, h))
    return { model, clip, kept: share(marks.map((m) => m.kept)), lost: [...new Set(marks.filter((m) => !m.kept).map((m) => m.word))] }
  })
  return { text, code, line, voices }
}

/** Has each Bulbul version say the visitor's line in the same loud crowd. */
export async function versus(typed: string, code: string, signal: AbortSignal, pace?: number): Promise<Test> {
  try {
    const line = await prepared(typed, code, signal)
    const goes = await everyVoice(line, code, 1, signal, pace)
    return { line, goes: goes.map(({ heard, ...go }) => ({ ...go, heard: heard[0] })) }
  } catch (error) {
    return stopped(error)
  }
}

/** One speaker's reading of the line. `kept` is the share of its words that got through the crowds everyone auditioned in, 0 to 1. */
export type Reading = { speaker: string; heard: string; kept: number; clip: string }
/** How the first speaker and the winner did in crowds nobody had auditioned in. `twice` is the winner saying the line two times. */
export type Proof = { best: string; before: number; after: number; twice: number }
export type Step = { reading: Reading } | { proof: Proof } | { stop: Stop }

/** Speakers both v4 models have, for each language. The last two are a Kannada and a Hindi speaker who did best on our hardest Tamil lines. */
const CAST: Record<string, string[]> = {
  hi: ['anand_hi_news', 'roopa_hi_narration', 'simran_hi_news'],
  bn: ['roopa_bn_conversational', 'bimal_bn_suspense'],
  ta: ['aravind_ta_ads', 'gokul_ta_narration', 'vijay_ta_narration'],
  te: ['kavitha_te_narration', 'pooja_te_conversation', 'tarun_te_narration'],
  mr: ['mrunal_mr_narration', 'neha_mr_narration', 'soham_mr_narration'],
  kn: ['chaitra_kn_narration', 'chetan_kn_conversation'],
  gu: ['bhavik_gu_conversation', 'pooja_gu_customer'],
  pa: ['harpreet_pa_narration', 'jaspal_pa_banking'],
}
export const cast = (code: string) => [...new Set([speaker(LATEST, toy(code))!, ...(CAST[code] ?? []), STAND_IN, 'ashok_hi_character'])]

/** Crowds everyone auditions in. With two, most winners were just lucky: on 8 lines they did worse than the first speaker in new crowds. */
const MET = 4
/** Crowds kept back for the proof, because a speaker can be lucky in the crowds that picked it. */
const FRESH = 4
/** The latest model refuses more than a few requests at once. */
const AT_ONCE = 3

const share = (marks: boolean[]) => (marks.length ? marks.filter(Boolean).length / marks.length : 0)
/** The share of words caught by someone who hears the line in two of these crowds. A word counts if either listen caught it. */
export const twice = (listens: boolean[][]) => share(listens.flatMap((a, i) => listens.slice(i + 1).flatMap((b) => a.map((kept, n) => kept || b[n]))))

/** Has several speakers read the line in the same crowds, picks the clearest, then checks it in crowds none of them had met. */
export async function* audition(typed: string, code: string, signal: AbortSignal): AsyncGenerator<Step> {
  try {
    const line = await prepared(typed, code, signal)
    const [met, fresh] = [MET, FRESH].map((length) => Array.from({ length }, newSeed))
    // The newest voice when we have it, or v4 Flash.
    let model: string = named(LATEST) ? LATEST : 'bulbul:v4-flash'
    const read = async (voice: string, seeds: number[]) => {
      const { said, heard, clip } = await listen(line, code, model, seeds, signal, voice)
      return { heard: heard[0], clip, marks: heard.map((h) => survived(said, h).map((m) => m.kept)) }
    }
    const readings: Reading[] = []
    const hold = async (voice: string) => {
      const { heard, clip, marks } = await read(voice, met)
      const reading = { speaker: voice, heard, clip, kept: share(marks.flat()) }
      readings.push(reading)
      return reading
    }
    const [first, ...others] = cast(code)
    const opening = await hold(first).catch((error) => {
      if (model !== LATEST || signal.aborted) throw error
      model = 'bulbul:v4-flash'
      return hold(first)
    })
    yield { reading: opening }
    for (let at = 0; at < others.length; at += AT_ONCE) {
      // One speaker failing should not end the audition for the rest.
      const group = await Promise.allSettled(others.slice(at, at + AT_ONCE).map(hold))
      for (const r of group) if (r.status === 'fulfilled') yield { reading: r.value }
    }
    const best = readings.reduce((top, r) => (r.kept > top.kept ? r : top), opening)
    const [before, after] = await Promise.all([...new Set([first, best.speaker])].map((voice) => read(voice, fresh)))
    const winner = (after ?? before).marks
    yield { proof: { best: best.speaker, before: share(before.marks.flat()), after: share(winner.flat()), twice: twice(winner) } }
  } catch (error) {
    if (!signal.aborted) yield stopped(error)
  }
}
