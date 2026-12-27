import { ArrowLeft, Play, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Stop } from '@/lib/sarvam'
import { NAMES } from '@/lib/scores'
import { COPY, type Lang, spoken, TONGUES } from '@/lib/story'
import { receive } from '@/lib/stream'
import type { Finding } from '@/lib/tester'
import type { Trial } from '@/lib/versus'
import { Button } from './ui/button'

const percent = (share: number) => Math.round(share * 100)

/** The visitor describes their app, and Sarvam's Cowork agent writes the lines, tests them and says what it learned. */
export function Advice({ lang, onWake, onPlay, onBack }: { lang: Lang; onWake: () => void; onPlay: (clip: string) => void; onBack: () => void }) {
  const t = COPY[lang]
  const [app, setApp] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [trials, setTrials] = useState<Trial[]>([])
  const [advice, setAdvice] = useState('')
  const [stop, setStop] = useState<Stop | null>(null)
  const run = useRef<AbortController | null>(null)
  useEffect(() => () => run.current?.abort(), [])
  const text = app ?? t.appExample

  const ask = async () => {
    onWake()
    const mine = (run.current = new AbortController())
    setBusy(true)
    setStop(null)
    setTrials([])
    setAdvice('')
    for await (const found of receive<Finding>('/api/advise', JSON.stringify({ text, code: lang }), mine.signal)) {
      if (mine.signal.aborted) return
      if ('trial' in found) setTrials((all) => [...all, found.trial])
      else if ('advice' in found) setAdvice(found.advice)
      else setStop(found.stop)
    }
    if (!mine.signal.aborted) setBusy(false)
  }

  const name = (model: string) => (model === 'latest' ? t.latest : NAMES[model])
  // Adding up what each voice kept is ours to do, not the agent's.
  const models = [...new Set(trials.flatMap((l) => l.voices.map((v) => v.model)))]
  const totals = models.map((model) => {
    const kept = trials.flatMap((l) => l.voices.filter((v) => v.model === model).map((v) => v.kept))
    return { model, kept: kept.reduce((sum, n) => sum + n, 0) / kept.length }
  })
  const best = totals.length ? totals.reduce((top, v) => (v.kept > top.kept ? v : top)) : null
  const stopText = (why: Stop) => (why === 'unclear' ? t.app_unclear : why === 'busy' ? t.test_busy : why === 'unsafe' || why === 'named' ? t[why] : t.failed)

  if (!busy && !trials.length) {
    return (
      <>
        <h1 className="text-title font-bold text-balance lang-hi:leading-tight">{t.appTitle}</h1>
        <p className="max-w-[44ch] text-lead text-muted-foreground">{t.appLede}</p>
        <form className="flex w-full max-w-[34rem] flex-col items-start gap-4" onSubmit={(e) => { e.preventDefault(); void ask() }}>
          {stop && <p role="alert" className="text-lead">{stopText(stop)}</p>}
          <label className="flex w-full flex-col gap-2">{t.appField}
            <input required minLength={5} maxLength={100} autoComplete="off" value={text} onChange={(e) => setApp(e.target.value)} className="h-14 w-full rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none focus-visible:ring-3 focus-visible:ring-ring" />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit"><Send />{t.appRun}</Button>
            <Button variant="outline" onClick={onBack}><ArrowLeft />{t.backTest}</Button>
          </div>
        </form>
      </>
    )
  }
  return (
    <>
      <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{busy || !best ? t.appBusy : t.appBest(name(best.model), percent(best.kept))}</h1>
      <p className="text-lead text-muted-foreground">{text}</p>
      {advice && <p className="max-w-[44ch] text-lead">{advice}</p>}
      {stop && <p role="alert" className="text-lead">{stopText(stop)}</p>}
      <ol className="flex w-full max-w-[34rem] flex-col gap-6">
        {trials.map((l, i) => (
          <li key={`${l.text}-${i}`} className="flex flex-col gap-2">
            <p lang={spoken(l.code)} className="text-line">{l.line}</p>
            <p className="text-muted-foreground">{l.text} ({TONGUES[l.code][lang]})</p>
            <ul>
              {l.voices.map((v) => (
                <li key={v.model} className="flex items-center justify-between gap-4">
                  <span>{name(v.model)}</span>
                  <span className="flex items-center gap-2 tabular-nums">{percent(v.kept)}%<Button variant="ghost" aria-label={`${t.hear}: ${name(v.model)}, ${l.text}`} onClick={() => { onWake(); onPlay(v.clip) }}><Play /></Button></span>
                </li>
              ))}
            </ul>
          </li>
        ))}
        {busy && !trials.length && <li aria-hidden className="h-8 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />}
      </ol>
      {!busy && <p className="max-w-[44ch] text-muted-foreground">{t.appSmall}</p>}
      <Button variant={busy ? 'outline' : 'default'} onClick={onBack}><ArrowLeft />{t.backTest}</Button>
    </>
  )
}
