import { ArrowLeft, Phone, PhoneOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { caption, ring, type Said, type Story } from '@/lib/call'
import type { Stop } from '@/lib/sarvam'
import { COPY, type Lang } from '@/lib/story'
import type { Voice } from '@/lib/voice'
import { Button } from './ui/button'

/** The visitor rings the news anchor, who believes the rumour, and tries to put it right. */
export function Call({ lang, rumour, truth, voice, onBack }: { lang: Lang; rumour: string; truth: string; voice: Voice; onBack: () => void }) {
  const t = COPY[lang]
  const [stage, setStage] = useState<'before' | 'ringing' | 'live' | 'over'>('before')
  const [stop, setStop] = useState<Stop | 'nomic' | null>(null)
  const [said, setSaid] = useState<Said[]>([])
  const run = useRef<AbortController | null>(null)
  useEffect(() => () => run.current?.abort(), [])

  const start = async () => {
    voice.wake()
    const mine = (run.current = new AbortController())
    const story: Story = { rumour, truth, hello: t.hello(rumour), language: lang === 'hi' ? 'Hindi' : 'English' }
    setStop(null)
    setSaid([{ role: 'bot', text: story.hello }])
    setStage('ringing')
    const why = await ring(story, voice, mine.signal, (next) => setSaid((all) => caption(all, next)), () => setStage('live'))
    setStop(why)
    setStage(why ? 'before' : 'over')
  }

  if (stage === 'before') {
    return (
      <>
        <h1 className="text-title font-bold text-balance lang-hi:leading-tight">{t.callTitle}</h1>
        {stop && <p role="alert" className="max-w-[44ch] text-lead">{stop === 'busy' ? t.call_busy : stop === 'nomic' ? t.call_nomic : t.failed}</p>}
        <p className="max-w-[44ch] text-lead text-muted-foreground">{t.callLede}</p>
        <p className="text-line">“{rumour}”</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={start}><Phone />{t.callStart}</Button>
          <Button variant="outline" onClick={onBack}><ArrowLeft />{t.back}</Button>
        </div>
        <p className="max-w-[44ch] text-muted-foreground">{t.callPrivacy}</p>
      </>
    )
  }
  return (
    <>
      <h1 role="status" className="text-title font-bold text-balance lang-hi:leading-tight">{stage === 'ringing' ? t.ringing : stage === 'live' ? t.onAir : t.hungUp}</h1>
      {stage !== 'ringing' && (
        <ol aria-live="polite" className="flex w-full max-w-[34rem] flex-col gap-4">
          {/* While the call runs only the newest words show, so nobody has to scroll. */}
          {(stage === 'live' ? said.slice(-2) : said).map((s, i) => (
            <li key={i} className={s.role === 'bot' ? 'text-lead' : 'text-lead text-muted-foreground'}><strong className="font-semibold">{s.role === 'bot' ? t.anchor : t.you}:</strong> {s.text}</li>
          ))}
        </ol>
      )}
      {stage !== 'ringing' && !said.some((s) => s.role === 'user') && <p className="max-w-[44ch] text-lead text-muted-foreground">{stage === 'live' ? t.callTurn : t.callQuiet}</p>}
      <div className="flex flex-wrap gap-2">
        {stage === 'over' ? (
          <>
            <Button onClick={start}><Phone />{t.callAgain}</Button>
            <Button variant="outline" onClick={onBack}><ArrowLeft />{t.back}</Button>
          </>
        ) : <Button onClick={() => run.current?.abort()}><PhoneOff />{t.hangUp}</Button>}
      </div>
    </>
  )
}
