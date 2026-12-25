'use client'
import { useEffect, useRef, useState } from 'react'
import { createWorld, type Cue } from './stage'

export type WorldProps = Cue & { label: string; voice: () => number; onHeard: (n: number) => void; onFail: () => void }

/** Owns the canvas. Everything inside it is plain three.js in stage.ts, so React never re-renders a frame. */
export default function World({ label, voice, onHeard, onFail, step, focus, playing, calling, listening, headline, dark, calm }: WorldProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [world, setWorld] = useState<Awaited<ReturnType<typeof createWorld>> | null>(null)

  useEffect(() => {
    let gone = false
    let made: Awaited<ReturnType<typeof createWorld>> | undefined
    createWorld(canvas.current!, voice, onHeard).then((w) => {
      if (gone) return w.dispose()
      made = w
      setWorld(w)
    }, (error) => {
      console.error(error)
      if (!gone) onFail()
    })
    return () => {
      gone = true
      made?.dispose()
    }
  }, [voice, onHeard, onFail])

  useEffect(() => {
    if (!world) return
    world.cue({ step, focus, playing, calling, listening, headline, dark, calm })
    world.start()
  }, [world, step, focus, playing, calling, listening, headline, dark, calm])

  return <canvas ref={canvas} role="img" aria-label={label} className="relative block size-full touch-pan-y opacity-0 transition-opacity duration-700 ease-out data-ready:opacity-100" data-ready={world ? '' : undefined} />
}
