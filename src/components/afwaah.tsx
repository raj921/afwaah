'use client'
import { ArrowLeft, AudioLines, Camera, Clapperboard, Keyboard, Mic as MicIcon, Moon, Phone, Play, Send, SkipForward, Sun, Volume2, VolumeX } from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { survived, through } from '@/lib/broke'
import type { Hop, Told } from '@/lib/loop'
import type { Stop } from '@/lib/sarvam'
import { PEOPLE } from '@/lib/rumour'
import { COPY, FLIGHT, HEADLINE, type Lang, LAST, LISTEN, SPEAK, spoken, STORY, TONGUES } from '@/lib/story'
import type { Scores } from '@/lib/scores'
import { makeVoice } from '@/lib/voice'
import { record, shrink, spread } from '@/lib/whisper'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Call } from './call'
import { Marks } from './marks'
import { type AuditionRow, type BusRow, type PaceRow, VoiceTest } from './voice-test'
import { type Mic, Whispering } from './whispering'

const World = dynamic(() => import('./world/scene'), {
  ssr: false,
  loading: () => null,
})

const watchTheme = (cb: () => void) => {
  const o = new MutationObserver(cb)
  o.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => o.disconnect()
}
const useDark = () => useSyncExternalStore(watchTheme, () => document.documentElement.classList.contains('dark'), () => true)

const CALM = '(prefers-reduced-motion: reduce)'
const watchCalm = (cb: () => void) => {
  const q = matchMedia(CALM)
  q.addEventListener('change', cb)
  return () => q.removeEventListener('change', cb)
}
const useCalm = () => useSyncExternalStore(watchCalm, () => matchMedia(CALM).matches, () => false)

function flipTheme() {
  const dark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch {} // Private windows may refuse storage; the switch still works for this visit.
}

/** The line itself swells as the rumour grows: Anek's weight and width axes do the talking. */
const swell = (i: number) => ({ fontWeight: 300 + (i / LAST) * 500, fontStretch: `${78 + (i / LAST) * 47}%` })

type Turn = Omit<Hop, 'audio'> & { clip: string }
const SAMPLE: Turn[] = STORY.map(({ code, line, gloss }) => ({ code, tries: [], line, gloss, misheard: null, seconds: 0, moved: 0, clip: `/voices/${code}.mp3` }))
/** Why there is no story: the server's reasons, and the two only the browser knows. */
type Problem = Stop | 'nomic' | 'nophoto'
type Phase = 'home' | 'voice' | 'text' | 'waiting' | 'playing' | 'ended' | 'call' | 'test' | 'demo'

export function Afwaah({ start = 'home', scores, auditions, pace, bus }: { start?: Phase; scores: Scores; auditions?: AuditionRow[]; pace?: PaceRow[]; bus?: BusRow[] }) {
  const [lang, setLang] = useState<Lang>('en')
  const [phase, setPhase] = useState<Phase>(start)
  const [turns, setTurns] = useState(SAMPLE)
  const [step, setStep] = useState(-1)
  /** The last step whose time is up. The next one waits until Sarvam has sent it. */
  const [over, setOver] = useState(-1)
  /** Every turn of this story has arrived. */
  const [done, setDone] = useState(true)
  const [told, setTold] = useState<Told | null>(null)
  const [stop, setStop] = useState<Problem | null>(null)
  const [mic, setMic] = useState<Mic | null>(null)
  /** The visitor's photo, as an address the page can show. */
  const [photo, setPhoto] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  /** Kept here so a refused line is still in the box to edit. */
  const [line, setLine] = useState('')
  const run = useRef<AbortController | null>(null)
  /** Each new story takes the other road, so two stories speak all ten languages. */
  const second = useRef(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [broke, setBroke] = useState(false)
  const [heard, setHeard] = useState(0)
  const [broken, setBroken] = useState(false)
  const [muted, setMuted] = useState(false)
  const [voice] = useState(makeVoice)
  const world = useRef<HTMLDivElement>(null)
  const dark = useDark()
  const calm = useCalm()
  const t = COPY[lang]
  const playing = phase === 'playing'
  const turn = turns[step]

  if (playing && over === step) {
    if (step + 1 < turns.length) setStep(step + 1)
    else if (done) setPhase('ended')
  }

  useEffect(() => {
    if (!playing) return
    const speak = setTimeout(() => voice.say(turn.clip), (FLIGHT + LISTEN) * 1000)
    const next = setTimeout(() => setOver(step), (FLIGHT + LISTEN + Math.max(SPEAK, turn.seconds + 0.8)) * 1000)
    return () => {
      clearTimeout(speak)
      clearTimeout(next)
      voice.hush()
    }
  }, [playing, step, turn, voice])
  // Leaving the page lets go of the microphone and stops the server's work.
  useEffect(() => () => { void mic?.stop() }, [mic])
  useEffect(() => () => run.current?.abort(), [])
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => {
    const syncTitle = (to: Phase) => {
      document.title = to === 'test' ? t.titleTest : to === 'demo' ? t.titleDemo : t.titleHome
    }
    syncTitle(phase)
    const onPop = () => {
      const next: Phase = location.pathname === '/test' ? 'test' : location.pathname === '/demo' ? 'demo' : 'home'
      setPhase(next)
      syncTitle(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [phase, t.titleHome, t.titleTest, t.titleDemo])
  const fail = useCallback(() => setBroken(true), [])

  /** Clears the stage. Whatever was still on its way for the last story is dropped. */
  const clear = (to: Phase, story: Turn[] = []) => {
    voice.wake()
    run.current?.abort()
    const mine = (run.current = new AbortController())
    setMic(null)
    setPhoto(null)
    setTurns(story)
    setDone(story.length > 0)
    setTold(null)
    setStop(null)
    setPicked(null)
    setBroke(false)
    setOver(-1)
    setStep(to === 'playing' ? 0 : -1)
    setPhase(to)
    return mine.signal
  }
  /** The voice test and the demo have their own addresses, so they can be shared. */
  const turnTo = (to: 'home' | 'test' | 'demo') => {
    voice.hush()
    clear(to)
    history.replaceState(null, '', to === 'home' ? '/' : `/${to}`)
    document.title = to === 'test' ? t.titleTest : to === 'demo' ? t.titleDemo : t.titleHome
  }
  /** For the ear test, which makes no sense with the sound off. Says whether the clip played to its end. */
  const listenOnce = (clip: string) => {
    voice.wake()
    setMuted(voice.mute(false))
    return voice.say(clip)
  }
  const listen = async () => {
    const signal = clear('home')
    try {
      const opened = await record()
      if (signal.aborted) return void opened.stop()
      setMic(opened)
      setPhase('voice')
    } catch (error) {
      console.warn('No microphone, so the visitor types instead.', error)
      if (signal.aborted) return
      setStop('nomic')
      setPhase('text')
    }
  }
  const tell = async (whisper: Promise<Blob> | Blob | string) => {
    const signal = clear('waiting')
    let input: Blob | string
    try {
      input = await whisper
    } catch (error) {
      console.warn('Could not read the recording.', error)
      if (!signal.aborted) {
        setStop('failed')
        setPhase(typeof whisper === 'string' ? 'text' : 'home')
      }
      return
    }
    if (signal.aborted) return
    let count = 0
    let end: Stop | null = null
    for await (const news of spread(input, signal, second.current)) {
      if (signal.aborted) return
      if ('told' in news) setTold(news)
      else if ('stop' in news) end = news.stop
      else {
        const { audio, ...hop } = news.hop
        setTurns((all) => [...all, { ...hop, clip: `data:audio/wav;base64,${audio}` }])
        if (!count++) {
          setStep(0)
          setPhase('playing')
        }
      }
    }
    if (signal.aborted) return
    // A stream that ends early without saying why was cut off on the way.
    if (count < STORY.length) setStop(end ?? 'failed')
    if (count) second.current = !second.current
    if (!count) setPhase(typeof whisper === 'string' ? 'text' : 'home')
    setDone(true)
  }
  const show = async (picked: File) => {
    const before = run.current
    try {
      const small = await shrink(picked)
      // The visitor started something else while the photo was opening.
      if (run.current !== before) return
      void tell(small)
      setPhoto(URL.createObjectURL(small))
    } catch (error) {
      console.warn('The photo could not be opened.', error)
      clear('home')
      setStop('nophoto')
    }
  }
  const skip = () => {
    setStep(turns.length - 1)
    setPhase('ended')
  }
  // On a phone the list sits below the country, so bring the country back into view.
  const pick = (i: number | null) => {
    setPicked(i)
    world.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
  }
  const aside = phase === 'test' || phase === 'demo'
  const listening = phase === 'voice' || phase === 'waiting'
  const shown = playing ? step : listening ? 0 : phase === 'call' ? LAST : picked
  const live = turns !== SAMPLE
  /** The toy that moved the story furthest. The sample was not measured, so it has none. */
  const twist = turns.reduce<Turn | null>((most, turn) => (turn.moved > (most?.moved ?? 0) ? turn : most), null)
  /** The sample was not played through the crowd, so it has nothing to show. */
  const tested = phase === 'ended' && turns.some((turn) => turn.tries.length)

  return (
    <div lang={lang} className="relative flex min-h-svh flex-col">
      <header className="relative z-10 flex h-20 items-center justify-between px-6 lg:px-12">
        <button type="button" onClick={() => turnTo('home')} className="cursor-pointer text-line font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring">{lang === 'hi' ? 'अफ़वाह' : 'Afwaah'}</button>
        <div className="flex gap-1 rounded-full bg-background p-1 max-sm:-mr-4 max-sm:gap-0 max-sm:*:px-2">
          <Button variant="ghost" onClick={() => turnTo(phase === 'test' ? 'home' : 'test')}>{phase === 'test' ? t.story : t.test}</Button>
          <Button variant="ghost" lang={lang === 'en' ? 'hi' : 'en'} onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>
            {lang === 'en' ? 'हिन्दी' : 'English'}
          </Button>
          <Button variant="ghost" aria-label={t.sound} aria-pressed={!muted} onClick={() => setMuted(voice.mute(!muted))}>
            {muted ? <VolumeX /> : <Volume2 />}
          </Button>
          <Button variant="ghost" aria-label={t.theme} onClick={flipTheme}>
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      {/* Cleared after each pick, so the same photo can be chosen twice. */}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const [picked] = e.target.files ?? []; e.target.value = ''; if (picked) void show(picked) }} />

      <main className="flex flex-1 flex-col lg:justify-center lg:px-12 lg:pb-20">
        <div ref={world} className={cn('world group relative shrink-0 cursor-grab transition-opacity duration-150 ease-out active:cursor-grabbing lg:absolute lg:inset-0 lg:h-auto', aside ? 'h-[24svh]' : 'h-[52svh]', (broke || aside) && 'lg:opacity-30')}>
          {!broken && <div className="absolute inset-x-[8%] top-1/3 h-1/3 animate-pulse rounded-[50%] bg-muted group-has-data-ready:hidden motion-reduce:animate-none lg:right-[4%] lg:left-[40%]" />}
          {broken ? (
            <p className="absolute inset-0 grid place-items-center p-12 text-center text-muted-foreground lg:left-1/2">{t.broken}</p>
          ) : (
            <World step={step} focus={shown} playing={playing} calling={phase === 'call'} listening={listening} headline={live ? (turns[LAST]?.line ?? '') : HEADLINE} dark={dark} calm={calm} label={t.world} voice={voice.level} onHeard={setHeard} onFail={fail} />
          )}
        </div>

        <section className={cn('relative z-10 flex flex-col items-start gap-6 px-6 pb-12 lg:pointer-events-none lg:p-0 lg:*:pointer-events-auto', phase === 'demo' ? 'lg:w-[62%]' : 'lg:w-[38%]')}>
          {phase === 'test' ? (
            <VoiceTest lang={lang} scores={scores} auditions={auditions} pace={pace} bus={bus} onWake={voice.wake} onPlay={voice.say} onListen={listenOnce} />
          ) : phase === 'demo' ? (
            <>
              <h1 className="text-title font-bold text-balance lang-hi:leading-tight">{t.demoTitle}</h1>
              {/* The narrator speaks the page's language. A new key makes the browser load the other video. */}
              <video key={lang} controls playsInline preload="metadata" muted={muted} poster={`/demo/${lang}.jpg`} src={`/demo/${lang}.mp4`} aria-label={t.demo} className="aspect-video w-full rounded-lg bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring">
                <track default kind="captions" src={`/demo/${lang}.vtt`} srcLang={lang} label={lang === 'hi' ? 'हिन्दी' : 'English'} />
              </video>
              <p className="max-w-[60ch] text-muted-foreground">{t.demoNote}</p>
              <Button variant="outline" onClick={() => turnTo('home')}><ArrowLeft />{t.back}</Button>
            </>
          ) : playing ? (
            <>
              <Telling step={step} turn={turn} lang={lang} heard={heard} told={told} />
              {done && <Button variant="outline" onClick={skip}><SkipForward />{t.skip}</Button>}
            </>
          ) : phase === 'voice' && mic ? (
            <Whispering mic={mic} title={t.whispering} hint={t.hint} done={t.send} lang={lang} onSend={() => tell(mic.stop())} onCancel={() => clear('home')} />
          ) : phase === 'text' ? (
            <Typing lang={lang} stop={stop} line={line} onLine={setLine} onSend={tell} onCancel={() => clear('home')} />
          ) : phase === 'waiting' ? (
            <>
              <h1 className="text-title font-bold text-balance">{photo ? t.looking : t.leaning}</h1>
              {photo && <Image src={photo} alt={t.yours} width={320} height={240} unoptimized className="h-40 w-auto max-w-full rounded-lg object-contain" />}
              {told ? <Yours told={told} lang={lang} /> : <span className="h-8 w-2/3 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />}
              <Button variant="outline" onClick={() => clear('home')}>{t.cancel}</Button>
            </>
          ) : phase === 'call' ? (
            <Call lang={lang} rumour={turns[LAST].gloss[lang].join('')} truth={told?.told ?? STORY[0].gloss[lang].join('')} voice={voice} onBack={() => setPhase('ended')} />
          ) : broke ? (
            <>
              <Broke turns={turns} lang={lang} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={listen}><MicIcon />{t.another}</Button>
                <Button variant="outline" onClick={() => turnTo('test')}><AudioLines />{t.test}</Button>
                <Button variant="outline" onClick={() => setBroke(false)}><ArrowLeft />{t.back}</Button>
              </div>
            </>
          ) : (
            <>
              <h1 className={cn('text-title font-bold text-balance lang-hi:leading-tight', phase === 'home' && 'max-w-[14ch] xl:text-hero')}>{t.title}</h1>
              {phase === 'ended' ? (
                <>
                  {stop && <p role="status" className="text-lead">{t.quiet}</p>}
                  {told && <Yours told={told} lang={lang} />}
                  {twist && <p className="text-lead"><span className="text-muted-foreground">{t.twist}:</span> {STORY[turns.indexOf(twist)].who[lang]}</p>}
                  <Chain turns={turns} lang={lang} picked={picked} onPick={pick} />
                </>
              ) : stop ? <p role="alert" className="max-w-[44ch] text-lead">{t[stop]}</p> : <p className="max-w-[44ch] text-lead text-muted-foreground">{t.lede}</p>}
              <div className="flex flex-wrap gap-2">
                <Button onClick={listen}><MicIcon />{phase === 'ended' ? t.another : t.whisper}</Button>
                {phase === 'ended' && turns.length === STORY.length && <Button variant="outline" onClick={() => setPhase('call')}><Phone />{t.call}</Button>}
                {tested && <Button variant="outline" onClick={() => setBroke(true)}><AudioLines />{t.broke}</Button>}
                <Button variant="outline" onClick={() => file.current?.click()}><Camera />{t.photo}</Button>
                <Button variant="outline" onClick={() => clear('text')}><Keyboard />{t.type}</Button>
                <Button variant="ghost" onClick={() => clear('playing', SAMPLE)}><Play />{t.play}</Button>
                {phase === 'home' && <Button variant="ghost" onClick={() => turnTo('demo')}><Clapperboard />{t.demo}</Button>}
              </div>
              {phase === 'home' && <p className="max-w-[44ch] text-muted-foreground">{t.privacy} {t.note}</p>}
            </>
          )}
        </section>
      </main>
    </div>
  )
}

function Typing({ lang, stop, line, onLine, onSend, onCancel }: { lang: Lang; stop: Problem | null; line: string; onLine: (line: string) => void; onSend: (line: string) => void; onCancel: () => void }) {
  const t = COPY[lang]
  return (
    <form className="flex w-full max-w-[34rem] flex-col items-start gap-6" onSubmit={(e) => { e.preventDefault(); const clean = line.trim(); if (clean.length >= 5) onSend(clean) }}>
      <label htmlFor="line" className="text-title font-bold text-balance">{t.field}</label>
      {stop && <p role="alert" className="text-lead">{t[stop]}</p>}
      <input id="line" autoFocus required minLength={5} maxLength={100} autoComplete="off" value={line} onChange={(e) => onLine(e.target.value)} placeholder={t.example} className="h-14 w-full rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring" />
      <div className="flex flex-wrap gap-2">
        <Button type="submit"><Send />{t.send}</Button>
        <Button variant="outline" onClick={onCancel}>{t.cancel}</Button>
      </div>
    </form>
  )
}

function Yours({ told, lang }: { told: Told; lang: Lang }) {
  const t = COPY[lang]
  return (
    <p className="max-w-[44ch] text-lead"><span className="text-muted-foreground">{told.renamed ? t.renamed : t[told.source]}</span> “{told.told}”</p>
  )
}

/** The sample opens with the true line, so its first word is not red. In a live story even the first toy changes something. */
function Gloss({ turn, lang }: { turn: Turn; lang: Lang }) {
  const [before, word, after] = turn.gloss[lang]
  return <>{before}<strong className={turn === SAMPLE[0] ? 'font-bold' : 'font-bold text-rumour'}>{word}</strong>{after}</>
}

function Misheard({ turn, lang }: { turn: Turn; lang: Lang }) {
  return turn.misheard && <span className="text-muted-foreground">{COPY[lang].misheard} “{turn.misheard[lang]}”</span>
}

function Telling({ step, turn, lang, heard, told }: { step: number; turn: Turn; lang: Lang; heard: number; told: Told | null }) {
  const s = STORY[step]
  return (
    <>
      <div aria-live="polite" className="flex flex-col gap-4">
        <p className="text-lead"><strong className="font-bold">{s.who[lang]}</strong> <span className="text-muted-foreground">({TONGUES[turn.code][lang]}) {s.why[lang]}</span></p>
        {step === 0 && told && <Yours told={told} lang={lang} />}
        <Misheard turn={turn} lang={lang} />
        <p lang={spoken(turn.code)} className={cn('text-title leading-tight', turn.line.length < 24 && 'xl:text-hero xl:leading-tight')} style={swell(step)}>{turn.line}</p>
        <p className="text-line"><Gloss turn={turn} lang={lang} /></p>
      </div>
      <p className="text-lead text-muted-foreground tabular-nums">
        {lang === 'hi' ? `${PEOPLE.toLocaleString('en-IN')} में से ${heard.toLocaleString('en-IN')} ` : `${heard.toLocaleString('en-IN')} of ${PEOPLE.toLocaleString('en-IN')} `}
        {COPY[lang].heard}
      </p>
    </>
  )
}

function Chain({ turns, lang, picked, onPick }: { turns: Turn[]; lang: Lang; picked: number | null; onPick: (i: number | null) => void }) {
  // Visitors' lines are longer than ours, so they get the whole width.
  const sample = turns === SAMPLE
  return (
    <div className="flex w-full flex-col gap-2">
      <p className="text-muted-foreground">{COPY[lang].pick}</p>
      <ol className="flex flex-col">
        {turns.map((turn, i) => (
          <li key={STORY[i].code}>
            <button
              type="button"
              aria-pressed={picked === i}
              onClick={() => onPick(picked === i ? null : i)}
              className={cn('grid min-h-12 w-full max-w-[34rem] cursor-pointer grid-cols-1 items-baseline gap-x-4 rounded-lg px-4 py-2 text-left outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring aria-pressed:bg-muted', sample && 'sm:grid-cols-[2fr_3fr]')}
            >
              <span className={sample ? 'text-lead' : undefined}><Gloss turn={turn} lang={lang} /></span>
              <span className="text-muted-foreground"><strong className="font-semibold text-foreground">{STORY[i].who[lang]}</strong> ({TONGUES[turn.code][lang]}) {STORY[i].why[lang]}</span>
              {picked === i && <span className="col-span-full"><Misheard turn={turn} lang={lang} /></span>}
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** What the crowd did to each voice, all compared at the same first noise level. Turn i + 1 holds what was heard of turn i. */
function Broke({ turns, lang }: { turns: Turn[]; lang: Lang }) {
  const t = COPY[lang]
  const rows = turns.slice(1).flatMap(({ tries }, i) => {
    if (!tries.length) return []
    const { line, code } = turns[i]
    const marks = survived(line, tries[0].text)
    return [{ line, tongue: TONGUES[code][lang], code, tries, marks, lost: marks.filter((m) => !m.kept).length }]
  })
  const lost = rows.reduce((n, r) => n + r.lost, 0)
  const share = (r: (typeof rows)[number]) => r.lost / r.marks.length
  const [first, second] = rows.toSorted((a, b) => share(b) - share(a))
  return (
    <>
      <h1 className="text-title font-bold text-balance lang-hi:leading-tight">{t.lost(lost, rows.reduce((n, r) => n + r.marks.length, 0))}</h1>
      {/* A tie has no single worst language. */}
      {first.lost > 0 && (!second || share(first) > share(second)) && <p className="text-lead">{t.worst(first.tongue)}</p>}
      <p className="max-w-[44ch] text-muted-foreground">{t.how}</p>
      <ol className="flex w-full max-w-[34rem] flex-col gap-4">
        {rows.map((r) => {
          const last = r.tries.at(-1)!
          return (
            <li key={r.code} className="flex flex-col gap-1">
              <p className="font-semibold">{r.tongue}</p>
              <p lang={spoken(r.code)} className="text-lead">
                <Marks marks={r.marks} />
              </p>
              {r.lost > 0 && <p className="text-muted-foreground">{t.heardAs}: <span lang={spoken(r.code)}>{r.tries[0].text || t.nothing}</span></p>}
              {!through(r.line, last.text) ? <p className="text-muted-foreground">{t.drowned}</p> : r.tries.length > 1 && <p className="text-muted-foreground">{t.eased(last.under)}</p>}
            </li>
          )
        })}
      </ol>
    </>
  )
}
