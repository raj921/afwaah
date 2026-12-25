import { cameraPosition, cos, cross, float, mix, normalize, sin, smoothstep, transformNormalToView, uniform, uv, varying, vec3 } from 'three/tsl'
import { BufferGeometry, Color, CylinderGeometry, Group, type Material, Mesh, MeshStandardNodeMaterial, QuadraticBezierCurve3, Vector3 } from 'three/webgpu'
import { LAST } from '@/lib/story'
import { Bench, LAC, RUMOUR } from './lathe'
import { PERCH, STAGE, VIEW } from './places'
import { ease, Spring } from './spring'

/** The shoulder on the far side of the frame, so the parrot never covers a face. */
const shoulder = (k: number) => new Vector3(STAGE[k].x + Math.cos(VIEW[k]) * 0.6, 1.24, STAGE[k].z - Math.sin(VIEW[k]) * 0.6)
const arc = (from: Vector3, to: Vector3) => {
  const far = from.distanceTo(to)
  const top = from.clone().lerp(to, 0.5).setY(Math.max(from.y, to.y) + 1.7 + far * 0.24)
  // A line that would cut through the banyan bends round the front of it, where the camera can see it.
  top.z += Math.max(0, 5.5 - Math.hypot(top.x, top.z)) * 1.7
  return new QuadraticBezierCurve3(from, top, to)
}
/** Leg k ends at teller k. Leg 0 starts from the parrot's perch in the banyan. */
export const LEGS = STAGE.map((_, k) => arc(k ? shoulder(k - 1) : new Vector3(...PERCH), shoulder(k)))
const shade = (k: number) => new Color(LAC.white).lerp(new Color(RUMOUR), k / LAST)

/** Woollen yarn between two tellers, drawn from one curve in the shader so it can grow and sag without new geometry. */
function yarn(k: number, clear: { value: number }) {
  const { v0, v1, v2 } = LEGS[k]
  const reach = uniform(0)
  const high = uniform(v1.y)
  const [a, c] = [vec3(v0.x, v0.y - 0.2, v0.z), vec3(v2.x, v2.y - 0.2, v2.z)]
  const b = vec3(v1.x, high, v1.z)
  const t = float(1).sub(uv().y).mul(reach)
  const at = mix(mix(a, b, t), mix(b, c, t), t)
  const along = normalize(mix(b.sub(a), c.sub(b), t))
  const side = normalize(cross(along, vec3(0, 1, 0)))
  const up = cross(side, along)
  const round = uv().x.mul(Math.PI * 2)
  const out = side.mul(cos(round)).add(up.mul(sin(round)))
  const m = new MeshStandardNodeMaterial({ roughness: 1 })
  const ply = sin(t.mul(v0.distanceTo(v2) * 26).add(round.mul(2)))
  const nearest = uniform(0).onRenderUpdate(() => clear.value)
  const kept = smoothstep(nearest, nearest.add(0.5), cameraPosition.sub(at).length())
  m.positionNode = at.add(out.mul(ply.mul(0.007).add(0.042)).mul(kept))
  m.normalNode = varying(transformNormalToView(out)).normalize()
  const wool = shade(k)
  const dyed = vec3(wool.r, wool.g, wool.b).mul(smoothstep(-1, 0.6, ply).mul(0.45).add(0.55))
  m.colorNode = dyed.mul(0.6)
  // The yarn is the plot, so it carries some light of its own and stays readable on the side the lamp misses.
  m.emissiveNode = dyed.mul(0.4)
  const mesh = new Mesh(new CylinderGeometry(1, 1, 1, 10, 220, true) as BufferGeometry, m)
  mesh.castShadow = true
  mesh.frustumCulled = false
  mesh.visible = false
  return { mesh, reach, high, sag: new Spring(v1.y, 26, 4.2), rest: v1.y - 1.1, top: v1.y }
}

/** The parrot repeats what it hears. It carries the rumour from shoulder to shoulder, trailing the yarn behind it. */
export function makeParrot(material: Material, /** Yarn nearer the lens than this thins to nothing, so it never crosses a face. */ clear: { value: number }) {
  const group = new Group()
  const wings = [-1, 1].map((s) => {
    const g = new Group()
    const w = new Mesh(new Bench().ball(0.17, LAC.leaf, [s * 0.15, 0, -0.03], 0.16, 1.05).ball(0.13, LAC.peacock, [s * 0.27, 0, -0.1], 0.14, 1.2).ball(0.09, LAC.haldi, [s * 0.35, 0, -0.17], 0.14, 1.3).finish(), material)
    w.castShadow = true
    g.position.set(s * 0.11, 0.24, 0)
    g.add(w)
    group.add(g)
    return g
  })
  const body = new Mesh(
    new Bench()
      .ball(0.15, LAC.leaf, [0, 0.2, 0], 1.25, 1.1).ball(0.105, LAC.white, [0, 0.17, 0.07], 1.2)
      .ball(0.055, LAC.haldi, [0, 0.42, 0.145], 1.15, 1.3).ball(0.03, LAC.black, [0, 0.385, 0.15])
      .ball(0.13, LAC.leaf, [0, 0.42, 0.03]).ball(0.024, LAC.black, [-0.085, 0.45, 0.115]).ball(0.024, LAC.black, [0.085, 0.45, 0.115])
      .ring(0.112, 0.018, LAC.plum, [0, 0.335, 0.015])
      .add(new Bench().ball(0.075, LAC.peacock, [0, 0, 0], 0.28, 3.4).finish(), LAC.peacock, [0, 0.03, -0.27], [0.45, 0, 0])
      .add(new Bench().ball(0.05, LAC.haldi, [0, 0, 0], 0.28, 3.4).finish(), LAC.haldi, [0, 0, -0.36], [0.4, 0, 0])
      .finish(),
    material,
  )
  body.castShadow = true
  group.add(body)
  group.scale.setScalar(1.12)

  const threads = STAGE.map((_, k) => (k ? yarn(k, clear) : null))
  const place = new Group().add(group, ...threads.flatMap((y) => y?.mesh ?? []))
  const flap = new Spring(0, 200, 20)
  const bank = new Spring(0, 40, 9)
  const heading = new Spring(0, 70, 13)
  const [here, next] = [new Vector3(), new Vector3()]

  return {
    place,
    at: here,
    /** `flown` is how far along leg `step` the parrot is, 0 to 1; `whisper` leans it to the listener's ear. */
    update(dt: number, clock: number, step: number, flown: number, whisper: boolean, still: boolean) {
      const leg = LEGS[Math.max(0, step)]
      const p = step < 0 ? 0 : ease(flown)
      leg.getPoint(p, here)
      leg.getPoint(Math.min(1, p + 0.02), next)
      const flying = step >= 0 && flown > 0 && flown < 1
      const want = flying ? Math.atan2(next.x - here.x, next.z - here.z) : step < 0 ? Math.sin(clock * 0.5) * 0.5 : VIEW[step] + (whisper ? -1.2 : Math.sin(clock * 0.5) * 0.4)
      const near = heading.value + Math.atan2(Math.sin(want - heading.value), Math.cos(want - heading.value))
      const turn = still ? heading.jump(want) : heading.to(near, dt)
      const climb = flying ? Math.atan2(next.y - here.y, Math.hypot(next.x - here.x, next.z - here.z)) : 0
      const beat = flying ? Math.sin(clock * (24 - p * 6)) : 0
      group.position.copy(here).y += flying ? beat * -0.05 : whisper && !still ? Math.abs(Math.sin(clock * 9)) * 0.04 : 0
      group.rotation.set(-climb * 0.55 + (whisper ? 0.35 : 0), turn, still ? 0 : bank.to(flying ? -heading.velocity * 0.18 : 0, dt), 'YXZ')
      const open = still ? 0 : flap.to(flying ? 1 : 0, dt)
      wings.forEach((w, k) => {
        const s = k ? 1 : -1
        w.rotation.set(0, (1 - open) * s * 1.25, open * s * (0.25 + beat * 0.85) - (1 - open) * s * 1.1)
      })
      threads.forEach((y, k) => {
        if (!y) return
        y.mesh.visible = k <= step && (k < step || p > 0.01)
        y.reach.value = k < step ? 1 : p
        y.high.value = !y.mesh.visible ? y.sag.jump(y.top) : k < step || p >= 1 ? (still ? y.sag.jump(y.rest) : y.sag.to(y.rest, dt)) : y.sag.jump(y.top)
      })
    },
  }
}
