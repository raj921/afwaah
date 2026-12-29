import { AudioLines, Bot, Ear, Play, RotateCcw, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { survived } from '@/lib/broke'
import type { Stop } from '@/lib/sarvam'
import { MODELS, NAMES, type Scores } from '@/lib/scores'
import { COPY, type Lang, spoken, TONGUES } from '@/lib/story'
import type { Go, Step, Test } from '@/lib/versus'
import { Advice } from './advice'
import { Audition } from './audition'
import { Ears } from './ears'
import { Marks } from './marks'
import { Button } from './ui/button'

/** One real test, kept by `npm run sample`, for when the live one is off. */
const SAVED = '/voices/test/sample.json'
type Found = { text: string; code: string; goes: Go[]; steps?: Step[] }
export type AuditionRow = { code: string; kind: string; line: string; first: string; best: string; before: number; after: number; twice: number }
export type BusRow = { said: string; listens: number; bus: number; time: number; both: number }
export type PaceRow = { id: string; model: string; speaker: string; pace: number; seconds: number; kept: number; total: number; pct: number; clip: string }

const pct = (share: number) => Math.round(share * 100)
const avg = (rows: AuditionRow[], pick: (r: AuditionRow) => number) => pct(rows.reduce((sum, r) => sum + pick(r), 0) / rows.length)
const total = (rows: BusRow[], said: string, key: 'bus' | 'time' | 'both') => rows.filter((r) => r.said === said).reduce((sum, r) => sum + r[key], 0)
const speakerName = (id: string) => id[0].toUpperCase() + id.slice(1, id.indexOf('_'))

/** Anyone can put the Bulbul versions in the same crowd, with their own line, and hear and see what is left. */
export function VoiceTest({ lang, scores, auditions, pace, bus, onWake, onPlay, onListen }: { lang: Lang; scores: Scores; auditions?: AuditionRow[]; pace?: PaceRow[]; bus?: BusRow[]; onWake: () => void; onPlay: (clip: string) => void; onListen: (clip: string) => Promise<boolean> }) {
  const t = COPY[lang]
  const [line, setLine] = useState<string | null>(null)
  const [code, setCode] = useState('hi')
  const [speed, setSpeed] = useState<1 | 0.75>(1)
  const [busy, setBusy] = useState(false)
  const [stop, setStop] = useState<Stop | null>(null)
  const [found, setFound] = useState<Found | null>(null)
  const [auditioning, setAuditioning] = useState(false)
  const [advising, setAdvising] = useState(false)
  const [ears, setEars] = useState(false)
  const run = useRef<AbortController | null>(null)
  useEffect(() => () => run.current?.abort(), [])
  // Until the visitor types, the example follows the page's language.
  const text = line ?? t.testLine
  const name = (model: string) => (model === 'latest' ? t.latest : NAMES[model])

  const show = async (load: (signal: AbortSignal) => Promise<Found | { stop: Stop }>) => {
    onWake()
    const mine = (run.current = new AbortController())
    setBusy(true)
    setStop(null)
    const news = await load(mine.signal).catch((): { stop: Stop } => ({ stop: 'failed' }))
    if (mine.signal.aborted) return
    setBusy(false)
    if ('stop' in news) setStop(news.stop)
    else setFound(news)
  }
  const ask = () => show(async (signal) => {
    const news: Test = await (await fetch('/api/test', { method: 'POST', body: JSON.stringify({ text, code, pace: speed }), signal })).json()
    return 'stop' in news ? news : { text, code, goes: news.goes }
  })
  const replay = () => show(async (signal) => (await fetch(SAVED, { signal })).json())

  if (busy) {
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{t.testing}</h1>
        <span className="h-8 w-2/3 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <span className="h-8 w-1/2 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </>
    )
  }
  if (advising) return <Advice lang={lang} onWake={onWake} onPlay={onPlay} onBack={() => setAdvising(false)} />
  if (ears) return <Ears lang={lang} onListen={onListen} onPlay={onPlay} onBack={() => setEars(false)} />
  if (found && auditioning) return <Audition lang={lang} text={found.text} code={found.code} saved={found.steps} onWake={onWake} onPlay={onPlay} onBack={() => setAuditioning(false)} />
  if (found) {
    const goes = found.goes.map((go) => {
      const marks = survived(go.said, go.heard)
      const kept = marks.filter((m) => m.kept).length
      return { ...go, marks, kept, share: marks.length ? kept / marks.length : 0 }
    })
    const most = Math.max(...goes.map((g) => g.share))
    const winners = goes.filter((g) => g.share === most).map((g) => name(g.model))
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{winners.length === goes.length ? t.tie : t.winner(new Intl.ListFormat(lang).format(winners))}</h1>
        <p className="text-lead text-muted-foreground">{found.text}</p>
        <ol className="flex w-full max-w-[34rem] flex-col gap-6">
          {goes.map((g) => (
            <li key={g.model} className="flex flex-col items-start gap-2">
              <p><strong className="font-semibold">{name(g.model)}</strong> <span className="text-muted-foreground">{t.kept(g.kept, g.marks.length)}</span></p>
              <p lang={spoken(found.code)} className="text-line"><Marks marks={g.marks} /></p>
              {g.kept < g.marks.length && <p className="text-muted-foreground">{t.heardAs}: <span lang={spoken(found.code)}>{g.heard || t.nothing}</span></p>}
              <Button variant="outline" aria-label={`${t.hear}: ${name(g.model)}`} onClick={() => { onWake(); onPlay(g.clip) }}><Play />{t.hear}</Button>
            </li>
          ))}
        </ol>
        <p className="max-w-[44ch] text-muted-foreground">{t.fair}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setAuditioning(true)}><AudioLines />{t.audition}</Button>
          <Button variant="outline" onClick={() => setFound(null)}><RotateCcw />{t.retest}</Button>
        </div>
      </>
    )
  }
  return (
    <>
      <h1 className="text-title font-bold text-balance lang-hi:leading-tight">{t.testTitle}</h1>
      <p className="max-w-[44ch] text-lead text-muted-foreground">{t.testLede}</p>
      <form className="flex w-full max-w-[34rem] flex-col items-start gap-4" onSubmit={(e) => { e.preventDefault(); void ask() }}>
        {stop && <p role="alert" className="text-lead">{t[stop === 'unclear' || stop === 'busy' ? `test_${stop}` as const : stop]}</p>}
          <label className="flex w-full flex-col gap-2">{t.testField}
            <input required minLength={5} maxLength={100} autoComplete="off" value={text} onChange={(e) => setLine(e.target.value)} className="h-14 w-full rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none focus-visible:ring-3 focus-visible:ring-ring" />
          </label>
          <div className="flex flex-wrap gap-4">
            <label className="flex flex-col gap-2">{t.testTongue}
              <select value={code} onChange={(e) => setCode(e.target.value)} className="h-14 w-full cursor-pointer rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none focus-visible:ring-3 focus-visible:ring-ring">
                {Object.entries(TONGUES).map(([c, name]) => <option key={c} value={c}>{name[lang]}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-2">{t.paceField}
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value) === 0.75 ? 0.75 : 1)} className="h-14 w-full cursor-pointer rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none focus-visible:ring-3 focus-visible:ring-ring">
                <option value={1}>{t.paceNormal}</option>
                <option value={0.75}>{t.paceSlow}</option>
              </select>
            </label>
          </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit"><Send />{t.runTest}</Button>
          <Button variant="outline" onClick={() => void replay()}><Play />{t.saved}</Button>
        </div>
        <p className="max-w-[44ch] text-muted-foreground">{t.savedNote}</p>
      </form>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setEars(true)}><Ear />{t.earsOpen}</Button>
        <Button variant="outline" onClick={() => setAdvising(true)}><Bot />{t.appOpen}</Button>
      </div>
      {bus && (
        <section className="flex w-full max-w-[34rem] flex-col gap-2">
          <h2 className="text-line font-semibold">{t.busTitle}</h2>
          <p className="max-w-[44ch]">{t.busLede}</p>
          <table className="w-full text-left tabular-nums">
            <caption className="pb-2 text-left text-muted-foreground">{t.busTable}</caption>
            <thead>
              <tr className="border-b-2 border-edge align-bottom">
                <td />
                <th scope="col" className="py-2 pl-4 text-right font-semibold">{t.busOnce}</th>
                <th scope="col" className="py-2 pl-4 text-right font-semibold">{t.busTwice}</th>
              </tr>
            </thead>
            <tbody>
              {([['bus', t.busNumber], ['time', t.busTime], ['both', t.busBoth]] as const).map(([key, label]) => (
                <tr key={key} className={key === 'both' ? 'border-t-2 border-edge font-semibold' : undefined}>
                  <th scope="row" className="py-2 font-semibold">{label}</th>
                  {['once', 'twice'].map((said) => <td key={said} className="py-2 pl-4 text-right">{total(bus, said, key)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="max-w-[44ch] text-muted-foreground">{t.busNote}</p>
        </section>
      )}
      <table className="w-full max-w-[34rem] text-left tabular-nums">
        <caption className="pb-2 text-left text-muted-foreground">{t.table}</caption>
        <thead>
          <tr className="border-b-2 border-edge align-bottom">
            <td />
            {MODELS.map((model) => <th key={model} scope="col" className="py-2 pl-4 text-right font-semibold">{name(model)}</th>)}
          </tr>
        </thead>
        <tbody>
          {scores.map((row) => (
            <tr key={row.code} className={row.code ? undefined : 'border-t-2 border-edge font-semibold'}>
              <th scope="row" className="py-2 font-semibold whitespace-nowrap">{row.code ? TONGUES[row.code][lang] : t.all}</th>
              {row.kept.map((n, i) => <td key={i} className="py-2 pl-4 text-right">{n === null ? '—' : `${n}%`}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="max-w-[44ch] text-muted-foreground">{t.fair} {t.small} {t.caveat}</p>
      {auditions && auditions.length > 0 && (
        <>
          <table className="w-full max-w-[34rem] text-left tabular-nums">
            <caption className="pb-2 text-left text-muted-foreground">{t.auditionTable}</caption>
            <thead>
              <tr className="border-b-2 border-edge align-bottom">
                <td />
                <th scope="col" className="py-2 pl-4 text-right font-semibold">{t.auditionFirst}</th>
                <th scope="col" className="py-2 pl-4 text-right font-semibold">{t.auditionWinner}</th>
                <th scope="col" className="py-2 pl-4 text-right font-semibold">{t.auditionTwice}</th>
              </tr>
            </thead>
            <tbody>
              {auditions.map((r) => (
                <tr key={`${r.code}-${r.kind}`}>
                  <th scope="row" className="py-2 font-semibold whitespace-nowrap">{TONGUES[r.code]?.[lang] ?? r.code} <span className="font-normal text-muted-foreground">({t[r.kind === 'numbers' ? 'kind_numbers' : 'kind_plain']})</span></th>
                  <td className="py-2 pl-4 text-right">{pct(r.before)}%</td>
                  <td className={r.after < r.before ? 'py-2 pl-4 text-right text-rumour' : 'py-2 pl-4 text-right'}>{pct(r.after)}%</td>
                  <td className="py-2 pl-4 text-right">{pct(r.twice)}%</td>
                </tr>
              ))}
              <tr className="border-t-2 border-edge font-semibold">
                <th scope="row" className="py-2 font-semibold whitespace-nowrap">{t.auditionAll}</th>
                <td className="py-2 pl-4 text-right">{avg(auditions, (r) => r.before)}%</td>
                <td className="py-2 pl-4 text-right">{avg(auditions, (r) => r.after)}%</td>
                <td className="py-2 pl-4 text-right">{avg(auditions, (r) => r.twice)}%</td>
              </tr>
            </tbody>
          </table>
          <p className="max-w-[44ch] text-muted-foreground">{t.auditionNote}</p>
        </>
      )}
      {pace && pace.length > 0 && (
        <>
          <table className="w-full max-w-[34rem] text-left tabular-nums">
            <caption className="pb-2 text-left text-muted-foreground">{t.paceTable}</caption>
            <thead>
              <tr className="border-b-2 border-edge align-bottom">
                <th scope="col" className="py-2 font-semibold">{t.paceSpeaker}</th>
                <th scope="col" className="py-2 pl-2 text-right font-semibold">{t.paceSpeed}</th>
                <th scope="col" className="py-2 pl-2 text-right font-semibold">{t.paceScore}</th>
                <td />
              </tr>
            </thead>
            <tbody>
              {pace.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="py-2 font-semibold">{speakerName(r.speaker)} <span className="font-normal text-muted-foreground">({r.model === 'latest' ? t.latest : 'v4 Flash'})</span></th>
                  <td className="py-2 pl-2 text-right whitespace-nowrap">{r.pace}x</td>
                  <td className={r.pct <= 36 ? 'py-2 pl-2 text-right text-rumour whitespace-nowrap' : 'py-2 pl-2 text-right whitespace-nowrap'}>{r.pct}%</td>
                  <td className="py-1 pl-2 text-right"><Button variant="ghost" aria-label={`${t.hear}: ${speakerName(r.speaker)} ${r.pace}x`} onClick={() => { onWake(); onPlay(r.clip) }}><Play /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="max-w-[44ch] text-muted-foreground">{t.paceNote}</p>
        </>
      )}
    </>
  )
}
