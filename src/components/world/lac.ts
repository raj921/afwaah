import { attribute, float, fract, fwidth, length, mix, mx_noise_float, positionGeometry, positionWorld, smoothstep, vec3 } from 'three/tsl'
import { Color, MeshPhysicalNodeMaterial, type Node } from 'three/webgpu'
import { LANES, RADIUS, RING, ROAD, STATIONS } from '@/lib/rumour'

type V3 = Node<'vec3'>
type F = Node<'float'>
export const paint = (hex: string) => {
  const c = new Color(hex)
  return vec3(c.r, c.g, c.b)
}
/** Fine lines vanish as they get smaller than a pixel, instead of crawling when the camera moves. */
const fine = (coord: F, value: F) => value.mul(float(1).sub(smoothstep(0.3, 1.1, fwidth(coord))))

/** Solid timber, fibres running along y: yearly rings, thin fibres and pores. 0 is a dark line, 1 is pale wood. */
export function grain(p: V3, rings = 6) {
  const drift = mx_noise_float(p.mul(vec3(0.7, 0.13, 0.7))).mul(0.42)
  const r = length(p.xz).add(drift).mul(rings)
  const at = fract(r)
  const year = fine(r, float(1).sub(smoothstep(0, 0.7, at)).mul(smoothstep(0, 0.12, at)))
  const thin = p.mul(vec3(30, 0.9, 30))
  const fibre = fine(thin.x, mx_noise_float(thin)).mul(0.5)
  return float(1).sub(year.mul(0.55)).sub(fibre.mul(0.45)).sub(mx_noise_float(p.mul(0.5)).mul(0.14)).clamp(0, 1)
}

/**
 * Lac over turned wood, as in Channapatna: a hard glossy coat the timber still shows through. `wood` carries, for each
 * part, whether it is left bare (x) and where in the log it was cut (y), so no two parts share the same grain.
 */
export function lacquer() {
  const m = new MeshPhysicalNodeMaterial()
  const wood = attribute<'vec2'>('wood', 'vec2')
  const p = positionGeometry.add(vec3(wood.y.mul(7.3), wood.y.mul(3.1), wood.y.mul(5.7)))
  const g = grain(p)
  const base = attribute<'vec3'>('color', 'vec3')
  const wear = mx_noise_float(p.mul(2.3)).mul(0.08)
  m.colorNode = mix(base.mul(g.mul(0.2).add(0.8)), base.mul(mix(vec3(0.52, 0.36, 0.25), vec3(1), g)), wood.x)
  m.roughnessNode = mix(float(0.36), float(0.62), wood.x).add(wear)
  m.clearcoatNode = mix(float(0.9), float(0.12), wood.x)
  m.clearcoatRoughnessNode = float(0.16).add(wear)
  return m
}

/** The disc itself: maple boards, painted lawns, an inlaid ring road, lanes, and the fine circles a chisel leaves. */
export function ground() {
  const m = new MeshPhysicalNodeMaterial()
  const p = positionGeometry
  const r = length(p.xz)
  const board = p.z.div(2.6).floor()
  const g = grain(vec3(p.z.sub(board.mul(2.6)).sub(1.3).mul(0.8), p.x.add(board.mul(11.7)), board.mul(0.9).add(1.6)), 5)
  const seam = fine(p.z.mul(4), smoothstep(0.03, 0.0, fract(p.z.div(2.6)).sub(0.5).abs().sub(0.5).abs())).mul(0.5)
  const edge = mx_noise_float(p.mul(1.1)).mul(0.22)
  const soft = (d: F) => smoothstep(0.07, -0.07, d)

  const toLane = LANES.map(([a, b]) => {
    const ax = b.x - a.x
    const az = b.z - a.z
    const t = p.x.sub(a.x).mul(ax).add(p.z.sub(a.z).mul(az)).div(ax * ax + az * az).clamp(0, 1)
    return length(vec3(p.x.sub(t.mul(ax).add(a.x)), 0, p.z.sub(t.mul(az).add(a.z)))).sub(0.42)
  }).reduce((a, b) => a.min(b))
  const toPlaza = STATIONS.map((s) => length(vec3(p.x.sub(s.x), 0, p.z.sub(s.z))).sub(s.clear + 0.5)).reduce((a, b) => a.min(b))
  const road = soft(r.sub(RING).abs().sub(ROAD).min(toLane).min(r.sub(3)))
  const lawn = soft(r.sub(RADIUS - 1.1).max(toPlaza.negate().add(edge)).max(r.sub(RING).abs().sub(ROAD + 0.3).negate()).max(toLane.negate().add(0.3)).max(r.sub(3.3).negate()))
  const stripe = fine(r.mul(2.2), smoothstep(0.42, 0.5, fract(r.mul(2.2)).sub(0.5).abs()))

  const maple = paint('#d8ad78').mul(mix(vec3(0.6, 0.44, 0.32), vec3(1), g))
  const green = mix(paint('#4d8a4b'), paint('#6b9e4f'), mx_noise_float(p.mul(0.35)).mul(0.5).add(0.5)).mul(g.mul(0.3).add(0.7))
  const rosewood = paint('#7a4a33').mul(g.mul(0.45).add(0.55))
  m.colorNode = mix(mix(maple, green, lawn), rosewood, road).mul(float(1).sub(seam)).mul(float(1).sub(stripe.mul(0.16)))
  m.roughnessNode = mix(float(0.58), float(0.52), lawn.max(road)).add(mx_noise_float(p.mul(1.7)).mul(0.08))
  m.specularIntensity = 0.5
  m.clearcoat = 0.14
  m.clearcoatRoughness = 0.4
  return m
}

/** The workbench under the country. */
export function bench(night: F) {
  const m = new MeshPhysicalNodeMaterial()
  const p = positionWorld
  const wide = 9
  const plank = p.z.div(wide).floor()
  const across = p.z.sub(plank.mul(wide)).sub(wide / 2)
  const g = grain(vec3(across.mul(0.3), p.x.mul(0.22).add(plank.mul(13.1)), plank.mul(1.7).sin().add(1.7)), 5)
  const gap = smoothstep(0.1, 0.02, across.abs().sub(wide / 2).abs())
  const walnut = mix(paint('#2a1c14'), paint('#7d5638'), g)
  const ash = mix(paint('#a98a68'), paint('#e6d3b5'), g)
  m.colorNode = mix(ash, walnut, night).mul(float(1).sub(gap.mul(0.75))).mul(mx_noise_float(p.mul(0.05).add(plank)).mul(0.25).add(1))
  m.roughnessNode = float(0.5).add(mx_noise_float(p.mul(0.35)).mul(0.14)).sub(g.mul(0.08))
  m.clearcoat = 0.12
  m.clearcoatRoughness = 0.5
  return m
}
