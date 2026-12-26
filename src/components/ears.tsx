import { ArrowLeft, Ear, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { compare, EARS, type Repeated } from '@/lib/ears'
import type { Stop } from '@/lib/sarvam'
import { COPY, type Lang, spoken, TONGUES } from '@/lib/story'
import { record } from '@/lib/whisper'
import { Button } from './ui/button'
import { Marks } from './marks'
import { type Mic, Whispering } from './whispering'

const CODES = Object.keys(EARS)
type Phase = 'start' | 'ready' | 'hearing' | 'saying' | 'checking' | 'done'

/** The visitor hears three lines once each in the crowd, repeats them, and is compared with Saaras on the same recordings. */
export function Ears({ lang, onListen, onPlay, onBack }: { lang: Lang; onListen: (clip: string) => Promise<boolean>; onPlay: (clip: string) => void; onBack: () => void }) {
  const t = COPY[lang]
  const [code, setCode] = useState('hi')
  const [phase, setPhase] = useState<Phase>('start')
  const [mic, setMic] = useState<Mic | null>(null)
  const [said, setSaid] = useState<Blob[]>([])
  const [wrote, setWrote] = useState<string[]>([])
  const [stop, setStop] = useState<Stop | 'nomic' | 'nosound' | null>(null)
  const run = useRef(new AbortController())
  useEffect(() => {
    const mine = (run.current = new AbortController())
    return () => mine.abort()
  }, [])
  useEffect(() => () => { void mic?.stop() }, [mic])
  const clips = EARS[code]

  /** Every failure ends the round here, with its reason. */
  const quit = (why: typeof stop) => {
    setMic(null)
    setSaid([])
    setStop(why)
    setPhase('start')
  }
  const open = async () => {
    const { signal } = run.current
    try {
      const opened = await record()
      if (!signal.aborted) return opened
      void opened.stop()
    } catch (error) {
      console.warn('No microphone, so there is no round.', error)
      if (!signal.aborted) quit('nomic')
    }
    return null
  }
  /** The browser asks about the microphone now, so its question cannot make the visitor forget a line later. */
  const begin = async () => {
    setStop(null)
    const opened = await open()
    if (!opened) return
    void opened.stop()
    setSaid([])
    setPhase('ready')
  }
  const listen = async () => {
    const { signal } = run.current
    setPhase('hearing')
    const played = await onListen(clips[said.length].clip)
    if (signal.aborted) return
    if (!played) return quit('nosound')
    const opened = await open()
    if (!opened) return
    setMic(opened)
    setPhase('saying')
  }
  const answer = async (recording: Promise<Blob>) => {
    const { signal } = run.current
    setPhase('checking')
    const all = [...said, await recording]
    if (signal.aborted) return
    setMic(null)
    setSaid(all)
    if (all.length < clips.length) return setPhase('ready')
    const form = new FormData()
    form.set('code', code)
    all.forEach((blob) => form.append('file', blob, 'line'))
    const news: Repeated = await fetch('/api/ears', { method: 'POST', body: form, signal }).then((r) => r.json()).catch(() => ({ stop: 'failed' }))
    if (signal.aborted) return
    if ('stop' in news) return quit(news.stop)
    setWrote(news.heard)
    setPhase('done')
  }

  if (phase === 'saying' && mic) return <Whispering mic={mic} title={t.earsSay} hint={t.earsSayHint} done={t.earsSaid} lang={lang} onSend={() => void answer(mic.stop())} onCancel={() => quit(null)} />
  if (phase === 'checking' || phase === 'hearing') {
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{phase === 'hearing' ? t.earsHearing : t.earsChecking}</h1>
        {phase === 'checking' && <span className="h-8 w-2/3 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />}
      </>
    )
  }
  if (phase === 'ready') {
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{t.earsLine(said.length + 1, clips.length)}</h1>
        <p className="max-w-[44ch] text-lead text-muted-foreground">{t.earsOnce}</p>
        <div className="flex flex-wrap gap-2">
          <Button autoFocus onClick={() => void listen()}><Ear />{t.earsListen}</Button>
          <Button variant="outline" onClick={() => quit(null)}>{t.cancel}</Button>
        </div>
      </>
    )
  }
  if (phase === 'done') {
    const result = compare(clips, wrote)
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{result.you > result.saaras ? t.earsWon : result.you < result.saaras ? t.earsLost : t.earsTie}</h1>
        <p className="text-lead tabular-nums">{t.earsScore(result.you, result.saaras, result.all)}</p>
        <ol className="flex w-full max-w-[34rem] flex-col gap-6">
          {result.lines.map((l) => (
            <li key={l.clip} className="flex flex-col items-start gap-2">
              <p className="text-muted-foreground">{t.you}</p>
              <p lang={spoken(code)} className="text-line"><Marks marks={l.you} /></p>
              {l.you.some((m) => !m.kept) && <p className="text-muted-foreground">{t.earsWrote}: <span lang={spoken(code)}>{l.wrote || t.nothing}</span></p>}
              <p className="text-muted-foreground">Saaras</p>
              <p lang={spoken(code)} className="text-line"><Marks marks={l.saaras} /></p>
              <Button variant="outline" onClick={() => onPlay(l.clip)}><Play />{t.hear}</Button>
            </li>
          ))}
        </ol>
        <p className="max-w-[44ch] text-muted-foreground">{t.earsFair}</p>
        <div className="flex flex-wrap gap-2">
          {/* The visitor knows these three lines now, so the next round is in another language. */}
          <Button onClick={() => { setCode(CODES[(CODES.indexOf(code) + 1) % CODES.length]); quit(null) }}><RotateCcw />{t.earsNext}</Button>
          <Button variant="outline" onClick={onBack}><ArrowLeft />{t.backTest}</Button>
        </div>
      </>
    )
  }
  return (
    <>
      <h1 className="text-title font-bold text-balance lang-hi:leading-tight">{t.earsTitle}</h1>
      <p className="max-w-[44ch] text-lead text-muted-foreground">{t.earsLede}</p>
      <form className="flex w-full max-w-[34rem] flex-col items-start gap-4" onSubmit={(e) => { e.preventDefault(); void begin() }}>
        {stop && <p role="alert" className="text-lead">{stop === 'nomic' ? t.ears_nomic : stop === 'nosound' ? t.ears_nosound : stop === 'busy' ? t.test_busy : t.failed}</p>}
        <label className="flex flex-col gap-2">{t.earsTongue}
          <select value={code} onChange={(e) => setCode(e.target.value)} className="h-14 w-full cursor-pointer rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none focus-visible:ring-3 focus-visible:ring-ring">
            {CODES.map((c) => <option key={c} value={c}>{TONGUES[c][lang]}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit"><Ear />{t.earsStart}</Button>
          <Button variant="outline" onClick={onBack}><ArrowLeft />{t.backTest}</Button>
        </div>
      </form>
      <p className="max-w-[44ch] text-muted-foreground">{t.earsPrivacy}</p>
    </>
  )
}
