import { attribute, cos, exp, float, max, mix, positionGeometry, select, sin, smoothstep, transformNormalToView, normalGeometry, uniform, vec3, varying } from 'three/tsl'
import { BufferGeometry, Color, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, Mesh, MeshPhysicalNodeMaterial, SphereGeometry, Vector2 } from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { facing, NEVER, seeded, spread, type Spot, STATIONS } from '@/lib/rumour'
import { paint } from './lac'
import { LAC, type Profile, RUMOUR, soften } from './lathe'
import { STAGE } from './places'

const SHIRTS = [LAC.haldi, LAC.leaf, LAC.peacock, LAC.plum, LAC.white, LAC.indigo]
const SKINS = ['#dcae78', '#c08a55', '#9a6538', '#e6c294']
const TALL = 0.62

/** What each part of a peg doll is: painted lac, skin, or a fixed colour such as hair. */
const PART = { fixed: 0, body: 1, skin: 2 }

function doll(kind: number) {
  const parts: BufferGeometry[] = []
  const put = (g: BufferGeometry, part: number, color = '#ffffff') => {
    const flat = g.deleteAttribute('uv')
    const c = new Color(color)
    const n = flat.attributes.position.count
    flat.setAttribute('part', new Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => [c.r, c.g, c.b, part][i % 4]), 4))
    parts.push(flat)
  }
  const turn = (p: Profile, segments = 12) => new LatheGeometry(soften(p, 0.008).map(([r, y]) => new Vector2(r, y)), segments)
  put(turn([[0, 0], [0.118, 0], [0.126, 0.018], [0.118, 0.04], [0.104, 0.05], [0.098, 0.2], [0.094, 0.3], [0.07, 0.355], [0.03, 0.375]]), PART.body)
  put(new SphereGeometry(0.108, 14, 8).scale(1, 1.04, 1).translate(0, 0.462, 0), PART.skin)
  for (const x of [-0.036, 0.036]) put(new SphereGeometry(0.0125, 5, 3).translate(x, 0.468, 0.1), PART.fixed, LAC.black)
  const cap = (from: number) => new SphereGeometry(0.115, 14, 5, 0, Math.PI * 2, 0, from).translate(0, 0.468, -0.008)
  if (kind === 0) put(cap(1.25), PART.fixed, LAC.black)
  if (kind === 1) {
    put(cap(1.35), PART.fixed, LAC.black)
    put(new SphereGeometry(0.05, 9, 6).translate(0, 0.5, -0.125), PART.fixed, LAC.black)
  }
  if (kind === 2) {
    put(turn([[0.112, 0.505], [0.13, 0.52], [0.128, 0.56], [0.085, 0.605], [0, 0.615]]), PART.body)
    put(new SphereGeometry(0.03, 8, 5).translate(0, 0.565, 0.11), PART.body)
  }
  return mergeGeometries(parts)
}

/**
 * The crowd. Each person stores only where they stand and the moment the rumour reaches them; the graphics card works
 * out the rest from one clock. When it arrives the doll crouches, leaps and spins as if back on the lathe, and red lac
 * climbs its body the way a lac stick paints turning wood. Then it leans to a neighbour and passes it on.
 */
export function makeCrowd(people: Spot[], still: { value: number }) {
  const time = uniform(0)
  const move = uniform(1).onRenderUpdate(() => 1 - still.value)
  const spot = attribute<'vec4'>('spot', 'vec4')
  const shirt = attribute<'vec4'>('shirt', 'vec4')
  const skin = attribute<'vec3'>('skin', 'vec3')
  const part = attribute<'vec4'>('part', 'vec4')
  const since = max(time.sub(attribute<'float'>('arrival', 'float')), 0)
  const heard = since.greaterThan(0)
  const phase = shirt.w

  const p = positionGeometry
  const rise = since.sub(0.09).div(0.5).clamp(0, 1).mul(Math.PI).sin()
  const crouch = smoothstep(0, 0.05, since).mul(float(1).sub(smoothstep(0.07, 0.15, since))).mul(0.24)
  const landed = since.sub(0.59)
  const wobble = select(landed.greaterThan(0), exp(landed.mul(-6.5)).mul(cos(landed.mul(23))).mul(0.17), 0)
  const tall = float(1).add(float(0).sub(crouch).add(rise.mul(0.1)).sub(wobble).mul(move))
  const wide = float(1).div(tall.sqrt())
  const lean = smoothstep(0.35, 1, sin(time.mul(0.6).add(phase.mul(40)))).mul(select(heard, 0.24, 0.1)).mul(smoothstep(0.9, 1.6, since).max(select(heard, 0, 1))).add(sin(time.mul(6).add(phase.mul(9))).mul(select(heard, 0.02, 0.008))).mul(move)
  const sway = sin(time.mul(0.9).add(phase.mul(23))).mul(0.025).mul(move)
  const spin = float(1).sub(float(1).sub(since.div(0.95).clamp(0, 1)).pow(3)).mul(Math.PI * 4).mul(move)
  const yaw = spot.z.add(spin)

  /** Leans forward and sideways about the feet, then turns to face the right way. */
  const pose = (v: typeof p) => {
    const y1 = v.y.mul(cos(lean)).sub(v.z.mul(sin(lean)))
    const z1 = v.y.mul(sin(lean)).add(v.z.mul(cos(lean)))
    const x2 = v.x.mul(cos(sway)).sub(y1.mul(sin(sway)))
    const y2 = v.x.mul(sin(sway)).add(y1.mul(cos(sway)))
    return vec3(x2.mul(cos(yaw)).add(z1.mul(sin(yaw))), y2, z1.mul(cos(yaw)).sub(x2.mul(sin(yaw))))
  }

  const material = new MeshPhysicalNodeMaterial()
  const placed = pose(p.mul(vec3(wide, tall, wide)) as typeof p).mul(spot.w)
  material.positionNode = placed.add(vec3(spot.x, rise.mul(0.42).mul(move), spot.y))
  material.normalNode = varying(transformNormalToView(pose(normalGeometry as typeof p))).normalize()

  const level = p.y.div(TALL)
  const climbed = select(heard, since.div(0.85).mul(1.2).sub(level).div(0.07).clamp(0, 1), 0)
  const band = smoothstep(0.012, 0.004, p.y.sub(0.2).abs().sub(phase.mul(0.05))).mul(select(phase.greaterThan(0.45), 1, 0))
  const cloth = mix(shirt.xyz, mix(paint(LAC.white), paint(LAC.haldi), phase), band.mul(0.85))
  const isBody = part.w.greaterThan(0.5).and(part.w.lessThan(1.5))
  const body = mix(cloth, paint(RUMOUR), climbed)
  material.colorNode = select(isBody, body, select(part.w.greaterThan(1.5), skin, part.xyz))
  material.roughnessNode = select(isBody, 0.34, 0.5)
  material.clearcoatNode = select(isBody, 0.9, 0.35)
  material.clearcoatRoughness = 0.18

  const rnd = seeded(11)
  const arrival = new Float32Array(people.length).fill(NEVER)
  const yaws = facing(people)
  const looks = people.map((s, i) => ({ s, i, kind: i % 3, size: 1.3 + rnd() * 0.35, shirt: new Color(SHIRTS[Math.floor(rnd() * SHIRTS.length)]), phase: rnd(), skin: new Color(SKINS[Math.floor(rnd() * SKINS.length)]) }))
  const group = new Group()
  const kinds = [0, 1, 2].map((kind) => {
    const mine = looks.filter((l) => l.kind === kind)
    const g = new InstancedBufferGeometry()
    const shape = doll(kind)
    Object.entries(shape.attributes).forEach(([name, a]) => g.setAttribute(name, a))
    g.setIndex(shape.index)
    g.instanceCount = mine.length
    const own = new InstancedBufferAttribute(new Float32Array(mine.length).fill(NEVER), 1)
    g.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(mine.flatMap((l) => [l.s.x, l.s.z, yaws[l.i], l.size])), 4))
    g.setAttribute('shirt', new InstancedBufferAttribute(new Float32Array(mine.flatMap((l) => [...l.shirt.toArray(), l.phase])), 4))
    g.setAttribute('skin', new InstancedBufferAttribute(new Float32Array(mine.flatMap((l) => l.skin.toArray())), 3))
    g.setAttribute('arrival', own)
    const mesh = new Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
    return { own, ids: mine.map((l) => l.i) }
  })
  const publish = () => kinds.forEach(({ own, ids }) => {
    ids.forEach((id, k) => { own.array[k] = arrival[id] })
    own.needsUpdate = true
  })

  return {
    group,
    time,
    tell(teller: number, at: number) {
      spread(arrival, people, STAGE[teller], at, STATIONS[teller])
      publish()
    },
    forget() {
      arrival.fill(NEVER)
      publish()
    },
    heard: () => arrival.reduce((n, a) => n + (a <= time.value ? 1 : 0), 0),
  }
}
