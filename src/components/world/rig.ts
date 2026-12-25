import { type PerspectiveCamera, Vector3 } from 'three/webgpu'
import { RADIUS } from '@/lib/rumour'
import { STAGE, VIEW } from './places'
import { ease, Spring } from './spring'

type Shot = { x: number; y: number; z: number; away: number; tilt: number; turn: number }

/**
 * The camera moves on critically damped springs, so every move starts gently and lands without a jolt. Three kinds of
 * shot: the whole country, following the parrot, and close on one teller with a slow push in.
 */
export function makeRig(camera: PerspectiveCamera, el: HTMLElement) {
  const soft = (k: number) => new Spring(0, k * k, 2 * k)
  const s = { x: soft(3), y: soft(4), z: soft(3), away: soft(2.1), tilt: soft(1.9), turn: soft(1.8) }
  const look = new Vector3()
  let dragged = 0
  let held: number | null = null
  let since = 0
  let last = NaN
  let first = true

  const down = (e: PointerEvent) => { held = e.clientX }
  const move = (e: PointerEvent) => {
    if (held === null) return
    dragged -= (e.clientX - held) * 0.005
    held = e.clientX
  }
  const up = () => { held = null }
  el.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)

  return {
    /** Distance to whatever the shot is about, for the lens to focus on. */
    focus: 40,
    near: 0,
    update(dt: number, clock: number, focus: number | null, bird: Vector3, flown: number, still: boolean, wide: boolean, aspect: number) {
      if (focus !== last) {
        dragged = 0
        since = 0
        last = focus as number
      }
      since += dt
      const half = Math.tan((camera.fov * Math.PI) / 360)
      const fit = (RADIUS + 1.6) / (half * (wide ? Math.min(aspect * 0.57, 1.05) : aspect * 0.98))
      const goal: Shot = { x: 0, y: wide ? 0.6 : 0, z: 0, away: fit, tilt: 0.52, turn: still ? 0 : Math.sin(clock * 0.11) * 0.16 }
      if (focus !== null) {
        const to = STAGE[focus]
        const air = flown < 1 ? Math.sin(Math.PI * ease(flown)) : 0
        const push = still ? 0 : Math.min(since, 7) * 0.16
        const k = flown < 1 ? ease(flown) * 0.55 + 0.15 : 1
        Object.assign(goal, {
          x: bird.x + (to.x - bird.x) * k, y: 1.35 + (bird.y - 1.35) * (1 - k), z: bird.z + (to.z - bird.z) * k,
          away: (wide ? 10.8 : 12.5) - push + air * 10, tilt: 0.17 + air * 0.26, turn: VIEW[focus] + (still ? 0 : Math.sin(clock * 0.23) * 0.05),
        })
      }
      goal.turn += dragged
      for (const key of Object.keys(goal) as (keyof Shot)[]) {
        if (still || (first && key !== 'away' && key !== 'tilt')) s[key].jump(goal[key])
        // The first sight of the country is a slow crane shot, from down among the crowd to the whole table.
        else if (first) s[key].jump(key === 'away' ? goal.away * 0.42 : 0.24)
        else s[key].to(goal[key], dt)
      }
      first = false
      look.set(s.x.value, s.y.value, s.z.value)
      const { value: away } = s.away
      camera.position.set(
        look.x + Math.sin(s.turn.value) * Math.cos(s.tilt.value) * away,
        look.y + Math.sin(s.tilt.value) * away,
        look.z + Math.cos(s.turn.value) * Math.cos(s.tilt.value) * away,
      )
      camera.lookAt(look)
      this.focus = away
      this.near = Math.min(1, Math.max(0, (fit - away) / (fit - 12)))
    },
    dispose() {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    },
  }
}
