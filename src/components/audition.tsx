import { ArrowLeft, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Stop } from '@/lib/sarvam'
import { COPY, type Lang, TONGUES } from '@/lib/story'
import { receive } from '@/lib/stream'
import type { Proof, Reading, Step } from '@/lib/versus'
import { Button } from './ui/button'

const called = (id: string) => id[0].toUpperCase() + id.slice(1, id.indexOf('_'))
const percent = (share: number) => Math.round(share * 100)

/** Speakers read the visitor's line in the same crowd, and the clearest one has to prove it in new crowds. `saved` plays an audition kept earlier. */
export function Audition({ lang, text, code, saved, onWake, onPlay, onBack }: { lang: Lang; text: string; code: string; saved?: Step[]; onWake: () => void; onPlay: (clip: string) => void; onBack: () => void }) {
  const t = COPY[lang]
  const [readings, setReadings] = useState<Reading[]>([])
  const [proof, setProof] = useState<Proof | null>(null)
  const [stop, setStop] = useState<Stop | null>(null)

  useEffect(() => {
    const left = new AbortController()
    const run = async () => {
      setReadings([])
      for await (const step of saved ?? receive<Step>('/api/audition', JSON.stringify({ text, code }), left.signal)) {
        if (left.signal.aborted) return
        if ('reading' in step) setReadings((all) => [...all, step.reading])
        else if ('proof' in step) setProof(step.proof)
        else setStop(step.stop)
      }
    }
    void run()
    return () => left.abort()
  }, [text, code, saved])

  /** Bulbul's speaker names look like "suchitra_kn_narration". */
  const label = (id: string) => {
    const [, tongue = '', style = ''] = id.split('_')
    const tongueName = TONGUES[tongue]?.[lang] ?? (tongue === 'or' ? TONGUES.od?.[lang] : undefined) ?? tongue
    const styleKey = `style_${style}` as keyof typeof t
    const styleName = typeof t[styleKey] === 'string' ? t[styleKey] : style
    return t.speaker(called(id), styleName, tongueName)
  }
  const first = readings[0]?.speaker ?? ''
  // Some people recorded more than one style, and then the name alone says too little.
  const brief = proof && first && called(proof.best) === called(first) ? label : called
  const better = proof && proof.after > proof.before
  const pick = proof && (better ? proof.best : first)
  const result = proof && first && (proof.best === first ? t.clearest(called(first), percent(proof.before))
    : (better ? t.clearer : t.unproven)(brief(proof.best), percent(proof.after), brief(first), percent(proof.before)))

  return (
    <>
      <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{result ?? t.auditioning}</h1>
      {proof && (better || proof.best === first) && <p className="max-w-[44ch] text-lead">{t.twice(percent(proof.twice))}</p>}
      {stop && <p role="alert" className="text-lead">{t[stop === 'unclear' || stop === 'busy' ? `test_${stop}` as const : stop]}</p>}
      <ol aria-label={t.readings} className="flex w-full max-w-[34rem] flex-col gap-4">
        {readings.map((r) => (
          <li key={r.speaker} className="flex items-center gap-4">
            <div className="flex min-w-0 grow flex-col gap-2">
              <p className="flex justify-between gap-4"><span className={r.speaker === pick ? 'font-semibold' : undefined}>{label(r.speaker)}</span><span className="tabular-nums">{percent(r.kept)}%</span></p>
              <span aria-hidden className="h-2 rounded-lg bg-muted"><span className={`block h-full rounded-lg ${r.speaker === pick ? 'bg-foreground' : 'bg-muted-foreground'}`} style={{ width: `${percent(r.kept)}%` }} /></span>
            </div>
            <Button variant="ghost" aria-label={`${t.hear}: ${label(r.speaker)}`} onClick={() => { onWake(); onPlay(r.clip) }}><Play /></Button>
          </li>
        ))}
        {!proof && !stop && <li aria-hidden className="h-8 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />}
      </ol>
      {proof && <p className="max-w-[44ch] text-muted-foreground">{t.proof}</p>}
      <Button variant={proof || stop ? 'default' : 'outline'} onClick={onBack}><ArrowLeft />{t.backTest}</Button>
    </>
  )
}
