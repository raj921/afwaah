import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Path, Shape, SphereGeometry, SplineCurve, TorusGeometry, Vector2 } from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Lacquer colours. Red is missing on purpose: red only ever means "the rumour has reached here". */
export const LAC = {
  haldi: '#eba51f',
  leaf: '#2c8a5c',
  peacock: '#17789b',
  plum: '#74429a',
  indigo: '#303c8c',
  white: '#f3e6cb',
  wood: '#dcae78',
  groove: '#a8713f',
  black: '#2a2029',
  clay: '#b87a3e',
  bulb: '#ffc56b',
}
export const RUMOUR = '#d8241a'
const BARE = new Set([LAC.wood, LAC.groove, LAC.clay])

export type At = [x: number, y: number, z: number]
export type Profile = [radius: number, height: number][]

/** Every hard corner on a lathe profile becomes a small bevel, because real tools and real varnish never leave a perfect edge. */
export function soften(profile: Profile, by = 0.022): Profile {
  return profile.flatMap((p, i): Profile => {
    const a = profile[i - 1]
    const b = profile[i + 1]
    if (!a || !b) return [p]
    const [inX, inY] = [p[0] - a[0], p[1] - a[1]]
    const [outX, outY] = [b[0] - p[0], b[1] - p[1]]
    const [li, lo] = [Math.hypot(inX, inY), Math.hypot(outX, outY)]
    if (!li || !lo || (inX * outX + inY * outY) / (li * lo) > 0.9) return [p]
    const [ki, ko] = [Math.min(by, li / 3) / li, Math.min(by, lo / 3) / lo]
    return [[p[0] - inX * ki, p[1] - inY * ki], [p[0] + outX * ko, p[1] + outY * ko]]
  })
}

/** One flowing curve through the same points, for heads, hair and treetops. */
export const curved = (profile: Profile, points = 26): Profile =>
  new SplineCurve(profile.map(([r, y]) => new Vector2(r, y))).getPoints(points).map((p) => [Math.max(0, p.x), p.y])

/** Collects turned and painted parts, then merges them so a whole set is one draw call. */
export class Bench {
  private parts: BufferGeometry[] = []
  private cut = 0

  add(geo: BufferGeometry, color: string, [x, y, z]: At = [0, 0, 0], turn: At = [0, 0, 0]) {
    const g = geo.deleteAttribute('uv')
    // Shared corners are shaded once instead of six times, so everything on the bench is indexed.
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z)
    const c = new Color(color)
    const n = g.attributes.position.count
    const bare = BARE.has(color) ? 1 : 0
    const seed = (this.cut = (this.cut + 0.618) % 1)
    g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3))
    g.setAttribute('wood', new Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => (i % 2 ? seed : bare)), 2))
    this.parts.push(g)
    return this
  }
  /** Boxes stand on y, like blocks on a table. */
  block(w: number, h: number, d: number, color: string, [x, y, z]: At, turn?: At) {
    return this.add(new RoundedBoxGeometry(w, h, d, 3, Math.min(0.05, h / 3, w / 3, d / 3)), color, [x, y + h / 2, z], turn)
  }
  pane(w: number, h: number, color: string, at: At) {
    return this.add(new BoxGeometry(w, h, 0.04), color, at)
  }
  rod(r: number, h: number, color: string, [x, y, z]: At, top = r) {
    return this.add(new CylinderGeometry(top, r, h, r < 0.06 ? 8 : 18), color, [x, y + h / 2, z])
  }
  wheel(r: number, w: number, color: string, at: At) {
    return this.turnedAlongX([[0, -w / 2], [r * 0.9, -w / 2], [r, -w / 4], [r, w / 4], [r * 0.9, w / 2], [0, w / 2]], color, at)
  }
  turnedAlongX(profile: Profile, color: string, at: At, segments = 28) {
    return this.add(new LatheGeometry(soften(profile).map(([a, b]) => new Vector2(a, b)), segments), color, at, [0, 0, -Math.PI / 2])
  }
  ball(r: number, color: string, at: At, squash = 1, deep = 1) {
    return this.add(new SphereGeometry(r, r < 0.1 ? 12 : 20, r < 0.1 ? 8 : 14).scale(1, squash, deep), color, at)
  }
  cone(r: number, h: number, color: string, [x, y, z]: At) {
    return this.add(new ConeGeometry(r, h, 24), color, [x, y + h / 2, z])
  }
  ring(r: number, tube: number, color: string, at: At, turn: At = [Math.PI / 2, 0, 0], arc = Math.PI * 2) {
    return this.add(new TorusGeometry(r, tube, 8, 28, arc), color, at, turn)
  }
  /** A profile turned on the lathe: [radius, height] pairs from the bottom up. */
  turned(profile: Profile, color: string, at?: At, segments = 36) {
    return this.add(new LatheGeometry(soften(profile).map(([r, y]) => new Vector2(r, y)), segments), color, at)
  }
  /** A flat shape sawn from a board and rounded over, standing on y and facing z. */
  sawn(outline: Shape, deep: number, color: string, [x, y, z]: At, turn?: At) {
    return this.add(new ExtrudeGeometry(outline, { depth: deep, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -deep / 2), color, [x, y, z], turn)
  }
  /** A wall with a pointed Indian arch cut through it. */
  arch(w: number, h: number, deep: number, open: { w: number; h: number }, color: string, at: At) {
    const s = new Shape([new Vector2(-w / 2, 0), new Vector2(w / 2, 0), new Vector2(w / 2, h), new Vector2(-w / 2, h)])
    const [a, spring] = [open.w / 2, open.h * 0.55]
    const hole = new Path()
    hole.moveTo(-a, 0.02)
    hole.lineTo(-a, spring)
    hole.bezierCurveTo(-a, open.h * 0.86, -a * 0.4, open.h * 0.86, 0, open.h)
    hole.bezierCurveTo(a * 0.4, open.h * 0.86, a, open.h * 0.86, a, spring)
    hole.lineTo(a, 0.02)
    s.holes.push(hole)
    return this.sawn(s, deep, color, at)
  }
  /** Places something built on its own bench, keeping its colours. */
  piece(made: Bench, [x, y, z]: At, yaw = 0) {
    this.parts.push(made.finish().rotateY(yaw).translate(x, y, z))
    return this
  }
  finish(place?: { x: number; z: number }) {
    const g = mergeGeometries(this.parts)
    this.parts.forEach((p) => p.dispose())
    return place ? g.translate(place.x, 0, place.z) : g
  }
}
