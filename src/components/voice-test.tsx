import { Play, RotateCcw, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { survived } from '@/lib/broke'
import type { Go, Stop, Test } from '@/lib/loop'
import type { Scores } from '@/lib/scores'
import { COPY, type Lang, spoken, TONGUES } from '@/lib/story'
import { Button } from './ui/button'

const NAMES: Record<string, string> = { 'bulbul:v3': 'Bulbul v3', 'bulbul:v4-flash': 'Bulbul v4 Flash' }

/** A line with the words the crowd took crossed out. */
export function Marks({ marks }: { marks: ReturnType<typeof survived> }) {
  return marks.map((m, n) => <span key={n}>{m.kept ? m.word : <del className="text-rumour">{m.word}</del>} </span>)
}

/** Anyone can put two Bulbul versions in the same crowd, with their own line, and hear and see what is left. */
export function VoiceTest({ lang, scores, onWake, onPlay }: { lang: Lang; scores: Scores; onWake: () => void; onPlay: (clip: string) => void }) {
  const t = COPY[lang]
  const [line, setLine] = useState<string | null>(null)
  const [code, setCode] = useState('hi')
  const [busy, setBusy] = useState(false)
  const [stop, setStop] = useState<Stop | null>(null)
  const [found, setFound] = useState<{ code: string; goes: Go[] } | null>(null)
  const run = useRef<AbortController | null>(null)
  useEffect(() => () => run.current?.abort(), [])
  // Until the visitor types, the example follows the page's language.
  const text = line ?? t.testLine

  const ask = async () => {
    onWake()
    const mine = (run.current = new AbortController())
    setBusy(true)
    setStop(null)
    const news: Test = await fetch('/api/test', { method: 'POST', body: JSON.stringify({ text, code }), signal: mine.signal })
      .then((r) => r.json()).catch(() => ({ stop: 'failed' }))
    if (mine.signal.aborted) return
    setBusy(false)
    if ('stop' in news) setStop(news.stop)
    else setFound({ code, goes: news.goes })
  }

  if (busy) {
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{t.testing}</h1>
        <span className="h-8 w-2/3 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <span className="h-8 w-1/2 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </>
    )
  }
  if (found) {
    const goes = found.goes.map((go) => {
      const marks = survived(go.said, go.heard)
      return { ...go, marks, kept: marks.filter((m) => m.kept).length }
    })
    const [old, now] = goes.map((g) => g.kept / g.marks.length)
    return (
      <>
        <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{old === now ? t.tie : t.winner(NAMES[goes[now > old ? 1 : 0].model])}</h1>
        <ol className="flex w-full max-w-[34rem] flex-col gap-6">
          {goes.map((g) => (
            <li key={g.model} className="flex flex-col items-start gap-2">
              <p><strong className="font-semibold">{NAMES[g.model]}</strong> <span className="text-muted-foreground">{t.kept(g.kept, g.marks.length)}</span></p>
              <p lang={spoken(found.code)} className="text-line"><Marks marks={g.marks} /></p>
              {g.kept < g.marks.length && <p className="text-muted-foreground">{t.heardAs}: <span lang={spoken(found.code)}>{g.heard || t.nothing}</span></p>}
              <Button variant="outline" aria-label={`${t.hear}: ${NAMES[g.model]}`} onClick={() => { onWake(); onPlay(`data:audio/wav;base64,${g.clip}`) }}><Play />{t.hear}</Button>
            </li>
          ))}
        </ol>
        <p className="max-w-[44ch] text-muted-foreground">{t.fair}</p>
        <Button onClick={() => setFound(null)}><RotateCcw />{t.retest}</Button>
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
          <label className="flex flex-col gap-2">{t.testTongue}
            <select value={code} onChange={(e) => setCode(e.target.value)} className="h-14 w-full cursor-pointer rounded-lg border-2 border-edge bg-background px-4 text-lead outline-none focus-visible:ring-3 focus-visible:ring-ring">
              {Object.entries(TONGUES).map(([c, name]) => <option key={c} value={c}>{name[lang]}</option>)}
            </select>
          </label>
        <Button type="submit"><Send />{t.runTest}</Button>
      </form>
      <table className="w-full max-w-[34rem] text-left tabular-nums">
        <caption className="pb-2 text-left text-muted-foreground">{t.table}</caption>
        <thead>
          <tr className="border-b-2 border-edge align-bottom">
            <td />
            {[...Object.values(NAMES), t.latest].map((name) => <th key={name} scope="col" className="py-2 pl-4 text-right font-semibold">{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {scores.map((row) => (
            <tr key={row.code} className={row.code ? undefined : 'border-t-2 border-edge font-semibold'}>
              <th scope="row" className="py-2 font-semibold whitespace-nowrap">{row.code ? TONGUES[row.code][lang] : t.all}</th>
              {row.kept.map((n, i) => <td key={i} className="py-2 pl-4 text-right">{n}%</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="max-w-[44ch] text-muted-foreground">{t.fair} {t.small}</p>
    </>
  )
}
