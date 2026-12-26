import { Send } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { COPY, type Lang } from '@/lib/story'
import { LONGEST, type record } from '@/lib/whisper'
import { Button } from './ui/button'

export type Mic = Awaited<ReturnType<typeof record>>

/** Records the visitor, showing how loud they are and how long they have left. */
export function Whispering({ mic, title, hint, done, lang, onSend, onCancel }: { mic: Mic; title: string; hint: string; done: string; lang: Lang; onSend: () => void; onCancel: () => void }) {
  const t = COPY[lang]
  const bar = useRef<HTMLSpanElement>(null)
  const [left, setLeft] = useState(LONGEST)
  useEffect(() => {
    let frame = requestAnimationFrame(function draw() {
      bar.current?.style.setProperty('scale', `${0.02 + mic.level() * 0.98} 1`)
      frame = requestAnimationFrame(draw)
    })
    const clock = setInterval(() => setLeft((n) => n - 1), 1000)
    return () => {
      cancelAnimationFrame(frame)
      clearInterval(clock)
    }
  }, [mic])
  // Time is up: pass on whatever was said.
  const send = useEffectEvent(onSend)
  useEffect(() => { if (left === 0) send() }, [left])
  return (
    <>
      <h1 role="status" className="text-title font-bold text-balance">{title}</h1>
      <p className="max-w-[44ch] text-lead text-muted-foreground">{hint}</p>
      <div aria-hidden className="flex w-full max-w-[34rem] items-center gap-4">
        <span className="h-4 flex-1 overflow-hidden rounded-full bg-muted"><span ref={bar} className="block h-full origin-left rounded-full bg-foreground" /></span>
        <span className="w-6 text-right text-line tabular-nums">{Math.max(0, left)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button autoFocus onClick={onSend}><Send />{done}</Button>
        <Button variant="outline" onClick={onCancel}>{t.cancel}</Button>
      </div>
    </>
  )
}
