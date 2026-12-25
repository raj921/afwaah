import { Shape, Vector2 } from 'three/webgpu'
import { RADIUS, RING, ROAD, seeded, STATIONS, type Spot } from '@/lib/rumour'
import { type At, Bench, curved, LAC, type Profile } from './lathe'

type Build = { solid: Bench; glow: Bench; bulbs: At[] }
const start = (): Build => ({ solid: new Bench(), glow: new Bench(), bulbs: [] })
const onion = (r: number): Profile => [[r * 0.78, 0], [r * 0.94, r * 0.14], [r * 1.04, r * 0.42], [r * 1.0, r * 0.76], [r * 0.8, r * 1.1], [r * 0.45, r * 1.42], [r * 0.18, r * 1.68], [r * 0.07, r * 1.95], [0, r * 2.2]]

function dome(b: Build, r: number, color: string, at: At) {
  const [x, y, z] = at
  b.solid.turned([[r * 0.98, -0.12], [r * 1.08, -0.08], [r * 1.08, 0], [r * 0.9, 0.05]], LAC.haldi, at).turned(curved(onion(r), 40), color, at, 48)
  for (let i = 0; i < 14; i++) b.solid.ball(r * 0.13, LAC.white, [x + Math.cos((i / 14) * 6.283) * r * 0.93, y + 0.05, z + Math.sin((i / 14) * 6.283) * r * 0.93], 1.3)
  b.solid.turned([[0.02, 0], [0.07, 0.05], [0.02, 0.12], [0.05, 0.17], [0, 0.34]], LAC.haldi, [x, y + r * 2.12, z], 16)
}

/** A small pavilion on pillars, the kind that stands on every Indian palace roof. */
function chhatri(b: Build, r: number, color: string, [x, y, z]: At) {
  b.solid.turned([[0, 0], [r, 0], [r, 0.08], [0, 0.08]], LAC.haldi, [x, y, z])
  for (let i = 0; i < 6; i++) b.solid.rod(r * 0.09, r * 1.1, LAC.white, [x + Math.cos((i / 6) * 6.283) * r * 0.78, y + 0.08, z + Math.sin((i / 6) * 6.283) * r * 0.78])
  b.solid.turned([[0, 0], [r * 1.22, 0], [r * 1.22, 0.05], [r * 0.8, 0.12], [0, 0.12]], LAC.white, [x, y + 0.08 + r * 1.1, z])
  dome(b, r * 0.72, color, [x, y + 0.2 + r * 1.1, z])
}

function palace() {
  const b = start()
  for (const [i, [w, d]] of [[7.4, 4.6], [6.9, 4.1], [6.4, 3.6]].entries()) b.solid.block(w, 0.14, d, i % 2 ? LAC.white : LAC.wood, [0, i * 0.14, 0.2])
  b.solid.block(5.2, 2.7, 2, LAC.white, [0, 0.42, -0.35])
  for (let i = -2; i <= 2; i++) {
    const mid = i === 0
    const [w, h, z] = mid ? [1.5, 2.5, 1.0] : [0.92, 2.05, 0.82]
    const x = Math.sign(i) * (Math.abs(i) * 0.95 + 0.28)
    b.solid.arch(w, h, 0.22, { w: w * 0.62, h: h * 0.74 }, mid ? LAC.haldi : LAC.white, [x, 0.42, z])
    b.glow.pane(w * 0.6, h * 0.7, LAC.bulb, [x, 0.42 + h * 0.36, z - 0.24])
    if (!mid) {
      b.solid.arch(0.66, 0.72, 0.14, { w: 0.36, h: 0.56 }, LAC.leaf, [x, 2.42, 0.72])
      b.glow.pane(0.36, 0.5, LAC.bulb, [x, 2.7, 0.66])
    }
  }
  b.solid.block(5.6, 0.1, 2.7, LAC.haldi, [0, 3.12, -0.2]).block(5.3, 0.26, 2.4, LAC.white, [0, 3.22, -0.25])
  for (let i = -8; i <= 8; i++) b.solid.sawn(merlon(), 0.1, LAC.white, [i * 0.31, 3.46, 0.92])
  b.solid.turned([[0, 0], [1.16, 0], [1.16, 0.5], [0, 0.5]], LAC.white, [0, 3.45, -0.35])
  dome(b, 1.16, LAC.leaf, [0, 4.06, -0.35])
  for (const x of [-2.95, 2.95]) {
    b.solid.turned([[0, 0], [0.86, 0], [0.86, 0.2], [0.74, 0.28], [0.7, 1.5], [0.8, 1.56], [0.8, 1.68], [0.68, 1.74], [0.64, 3.5], [0.82, 3.62], [0.82, 3.74], [0, 3.76]], LAC.white, [x, 0.42, 0.3], 40)
    b.solid.ring(0.75, 0.05, LAC.leaf, [x, 0.92, 0.3]).ring(0.7, 0.05, LAC.haldi, [x, 2.42, 0.3])
    chhatri(b, 0.72, LAC.haldi, [x, 4.18, 0.3])
    for (const y of [1.5, 2.9]) b.glow.add(new Bench().pane(0.24, 0.5, LAC.bulb, [0, 0, 0]).finish(), LAC.bulb, [x, y, 0.3 + (y > 2 ? 0.67 : 0.73)])
  }
  for (const x of [-1.62, 1.62]) chhatri(b, 0.4, LAC.leaf, [x, 3.48, 0.1])
  b.bulbs.push([0, 1.5, 1.9], [-2.95, 5.1, 0.3], [2.95, 5.1, 0.3])
  return b
}
const merlon = () => {
  const s = new Shape()
  s.moveTo(-0.11, 0)
  s.lineTo(0.11, 0)
  s.lineTo(0.11, 0.14)
  s.bezierCurveTo(0.11, 0.24, 0.03, 0.24, 0, 0.34)
  s.bezierCurveTo(-0.03, 0.24, -0.11, 0.24, -0.11, 0.14)
  return s
}

function chai() {
  const b = start()
  b.solid.block(2.8, 0.86, 0.9, LAC.peacock, [0, 0.06, 0]).block(3.05, 0.09, 1.12, LAC.wood, [0, 0.92, 0]).block(2.9, 0.06, 1, LAC.groove, [0, 0, 0])
  for (let i = 0; i < 5; i++) b.solid.block(0.46, 0.62, 0.05, i % 2 ? LAC.haldi : LAC.white, [(i - 2) * 0.54, 0.18, 0.46])
  b.solid.block(2.8, 2.1, 0.1, LAC.leaf, [0, 0, -0.95]).block(2.5, 0.07, 0.34, LAC.wood, [0, 1.35, -0.76]).block(2.5, 0.07, 0.34, LAC.wood, [0, 1.8, -0.76])
  for (let i = 0; i < 8; i++) b.solid.turned([[0, 0], [0.09, 0], [0.1, 0.05], [0.1, 0.2], [0.05, 0.25], [0.06, 0.29], [0, 0.29]], [LAC.haldi, LAC.white, LAC.plum, LAC.groove][i % 4], [(i - 3.5) * 0.3, i % 2 ? 1.42 : 1.87, -0.74], 18)
  for (const [x, z] of [[-1.42, 0.82], [1.42, 0.82], [-1.42, -0.95], [1.42, -0.95]]) b.solid.rod(0.05, 2.35, LAC.groove, [x, 0, z])
  for (let i = 0; i < 9; i++) {
    const color = i % 2 ? LAC.white : LAC.leaf
    b.solid.block(0.35, 0.06, 2.3, color, [(i - 4) * 0.35, 2.32, 0.05], [0.18, 0, 0])
    b.solid.ball(0.175, color, [(i - 4) * 0.35, 2.12, 1.18], 0.9, 0.18)
  }
  b.solid.turned([[0, 0], [0.24, 0], [0.31, 0.08], [0.3, 0.24], [0.2, 0.36], [0.1, 0.39], [0.11, 0.43], [0, 0.45]], LAC.haldi, [-0.8, 1.06, 0.05]).ball(0.045, LAC.black, [-0.8, 1.54, 0.05])
  b.solid.add(new Bench().rod(0.035, 0.3, LAC.haldi, [0, 0, 0], 0.024).finish(), LAC.haldi, [-0.52, 1.24, 0.05], [0, 0, -0.9]).ring(0.2, 0.024, LAC.black, [-0.8, 1.42, 0.05], [0, 0, 0], Math.PI)
  b.solid.rod(0.3, 0.06, LAC.black, [-0.8, 1.0, 0.05])
  for (let i = 0; i < 5; i++) b.solid.turned([[0, 0], [0.045, 0], [0.062, 0.15], [0, 0.15]], i === 2 ? LAC.white : LAC.groove, [0.05 + i * 0.2, 1.01, 0.22 - (i % 2) * 0.16], 16)
  b.solid.turned([[0, 0], [0.13, 0], [0.15, 0.06], [0.15, 0.36], [0.12, 0.4], [0.13, 0.44], [0, 0.44]], LAC.white, [1.22, 1.01, -0.1], 24)
  b.solid.block(1.4, 0.07, 0.36, LAC.wood, [2.3, 0.36, 0.7])
  for (const x of [1.76, 2.84]) b.solid.block(0.08, 0.36, 0.3, LAC.groove, [x, 0, 0.7])
  for (const x of [-0.75, 0, 0.75]) {
    b.solid.rod(0.008, 0.36, LAC.black, [x, 1.95, 0.75])
    b.glow.ball(0.085, LAC.bulb, [x, 1.88, 0.75], 1.15)
    b.bulbs.push([x, 1.88, 0.75])
  }
  return b
}

const autoSide = () => {
  const s = new Shape()
  s.moveTo(-0.92, 0.2)
  s.lineTo(0.42, 0.2)
  s.bezierCurveTo(0.7, 0.2, 0.98, 0.24, 1.02, 0.42)
  s.bezierCurveTo(1.04, 0.62, 0.86, 0.72, 0.7, 0.78)
  s.lineTo(0.56, 0.8)
  s.lineTo(0.3, 0.46)
  s.lineTo(-0.2, 0.46)
  s.lineTo(-0.26, 0.76)
  s.lineTo(-0.9, 0.8)
  s.bezierCurveTo(-1.0, 0.6, -1.0, 0.36, -0.92, 0.2)
  return s
}
const autoHood = () => {
  const s = new Shape()
  s.moveTo(-0.92, 0.8)
  s.bezierCurveTo(-1.0, 1.1, -0.98, 1.5, -0.72, 1.56)
  s.bezierCurveTo(-0.2, 1.64, 0.2, 1.6, 0.5, 1.5)
  s.lineTo(0.48, 1.42)
  s.bezierCurveTo(0.1, 1.5, -0.4, 1.5, -0.66, 1.44)
  s.bezierCurveTo(-0.84, 1.36, -0.84, 1.04, -0.8, 0.8)
  return s
}
const plate = () => new Shape([new Vector2(-0.24, 0), new Vector2(0.24, 0), new Vector2(0.24, 0.14), new Vector2(-0.24, 0.14)])
/** An auto-rickshaw, sawn from side profiles and rounded over like a real wooden toy. */
function rickshaw(b: Build, x: number, z: number, yaw: number) {
  const side = [0, -Math.PI / 2, 0] as At
  const g = new Bench()
    .sawn(autoSide(), 0.98, LAC.leaf, [0, 0, 0], side).sawn(autoHood(), 1.02, LAC.haldi, [0, 0, 0], side)
    .block(0.86, 0.3, 0.34, LAC.black, [0, 0.46, -0.52]).block(0.86, 0.36, 0.12, LAC.black, [0, 0.72, -0.7]).block(0.5, 0.22, 0.24, LAC.black, [0, 0.46, 0.08])
    .turned([[0, 0], [0.11, 0.0], [0.13, 0.05], [0.1, 0.09]], LAC.white, [0, 0, 0], 20)
    .block(1.0, 0.07, 0.08, LAC.haldi, [0, 0.3, 1.0])
    .add(new Bench().rod(0.03, 0.62, LAC.black, [0, -0.31, 0]).finish(), LAC.black, [0, 0.9, 0.5], [0, 0, Math.PI / 2])
  for (const s of [-0.47, 0.47]) g.add(new Bench().rod(0.03, 0.78, LAC.black, [0, 0, 0]).finish(), LAC.black, [s, 0.76, 0.66], [-0.26, 0, 0])
  for (const [wx, wz] of [[-0.44, -0.6], [0.44, -0.6], [0, 0.74]]) g.wheel(0.23, 0.14, LAC.black, [wx, 0.23, wz]).wheel(0.12, 0.17, LAC.white, [wx, 0.23, wz])
  g.sawn(plate(), 0.02, LAC.white, [0, 0.3, -0.97])
  b.solid.piece(g, [x, 0, z], yaw)
  b.glow.piece(new Bench().ball(0.1, LAC.bulb, [0, 0.6, 0.98], 1, 0.6), [x, 0, z], yaw)
  b.bulbs.push([x + Math.sin(yaw) * 1.1, 0.6, z + Math.cos(yaw) * 1.1])
}

function autos() {
  const b = start()
  rickshaw(b, -2, -0.1, 0.35)
  rickshaw(b, 0, -0.7, 0)
  rickshaw(b, 2, -0.1, -0.35)
  b.solid.rod(0.05, 2.3, LAC.groove, [-1.05, 0, -1.6]).rod(0.05, 2.3, LAC.groove, [1.05, 0, -1.6]).block(2.7, 0.5, 0.08, LAC.haldi, [0, 2.1, -1.6]).block(2.5, 0.34, 0.1, LAC.black, [0, 2.18, -1.59])
  for (let i = -4; i <= 4; i++) b.solid.ball(0.07, LAC.haldi, [i * 0.26, 2.35, -1.52], 1, 0.4)
  return b
}

function flat(b: Build, x: number, z: number, w: number, floors: number, color: string, rnd: () => number) {
  const fh = 1.02
  const h = floors * fh + 0.3
  b.solid.block(w, h, 1.6, color, [x, 0, z]).block(w + 0.14, 0.12, 1.74, LAC.white, [x, h, z]).block(w + 0.14, 0.14, 1.74, LAC.groove, [x, 0, z])
  for (const [dx, dz, ww, dd] of [[0, 0.8, w + 0.1, 0.06], [0, -0.8, w + 0.1, 0.06], [w / 2 + 0.02, 0, 0.06, 1.6], [-w / 2 - 0.02, 0, 0.06, 1.6]]) b.solid.block(ww, 0.24, dd, LAC.white, [x + dx, h + 0.12, z + dz])
  b.solid.turned([[0, 0], [0.26, 0], [0.28, 0.06], [0.28, 0.36], [0.2, 0.46], [0.1, 0.48], [0.1, 0.53], [0, 0.53]], LAC.black, [x - w * 0.2, h + 0.2, z - 0.2], 24)
  b.solid.rod(0.02, 0.9, LAC.black, [x + w * 0.3, h + 0.1, z - 0.4])
  for (let i = 0; i < 3; i++) b.solid.block(0.4 - i * 0.1, 0.02, 0.02, LAC.black, [x + w * 0.3, h + 0.6 + i * 0.14, z - 0.4])
  for (let f = 0; f < floors; f++)
    for (const s of [-1, 1]) {
      const [wx, wy] = [x + s * w * 0.24, 0.42 + f * fh]
      const lit = rnd() < 0.66
      b.solid.block(w * 0.34, 0.66, 0.06, LAC.white, [wx, wy, z + 0.8])
      ;(lit ? b.glow : b.solid).pane(w * 0.25, 0.52, lit ? LAC.bulb : LAC.black, [wx, wy + 0.33, z + 0.825])
      b.solid.block(w * 0.4, 0.05, 0.2, LAC.groove, [wx, wy + 0.7, z + 0.88])
      if (f && rnd() < 0.7) {
        b.solid.block(w * 0.42, 0.06, 0.34, LAC.white, [wx, wy - 0.08, z + 0.95]).block(w * 0.42, 0.04, 0.04, LAC.groove, [wx, wy + 0.2, z + 1.1])
        for (let i = 0; i < 6; i++) b.solid.rod(0.012, 0.22, LAC.groove, [wx + (i - 2.5) * w * 0.075, wy - 0.02, z + 1.1])
        if (rnd() < 0.5) b.solid.block(0.16, 0.24, 0.02, [LAC.haldi, LAC.leaf, LAC.plum, LAC.peacock][Math.floor(rnd() * 4)], [wx - 0.1, wy - 0.04, z + 1.14])
      }
    }
}

function colony() {
  const b = start()
  const rnd = seeded(3)
  flat(b, -2.35, -0.4, 1.6, 4, LAC.peacock, rnd)
  flat(b, -0.65, -0.9, 1.6, 5, LAC.white, rnd)
  flat(b, 1.05, -0.5, 1.6, 3, LAC.haldi, rnd)
  flat(b, 2.65, -0.2, 1.4, 4, LAC.plum, rnd)
  b.bulbs.push([-0.65, 2.4, 0.6], [1.05, 1.6, 0.8], [-2.35, 3.4, 0.9])
  return b
}

function radio() {
  const b = start()
  b.solid.block(2.8, 0.12, 2, LAC.groove, [0, 0, 0]).block(2.6, 1.6, 1.8, LAC.plum, [0, 0.12, 0]).block(2.85, 0.12, 2.05, LAC.white, [0, 1.72, 0])
  b.solid.arch(0.74, 1.34, 0.08, { w: 0.5, h: 1.14 }, LAC.haldi, [-0.8, 0.12, 0.92]).block(0.46, 1.1, 0.04, LAC.groove, [-0.8, 0.14, 0.89])
  b.solid.block(1.3, 0.86, 0.06, LAC.white, [0.45, 0.6, 0.9])
  b.glow.pane(1.12, 0.7, LAC.bulb, [0.45, 1.03, 0.93])
  b.solid.block(0.04, 0.72, 0.05, LAC.white, [0.45, 0.67, 0.95]).block(1.12, 0.04, 0.05, LAC.white, [0.45, 1.02, 0.95])
  const [cx, base, top] = [0.55, 1.84, 7]
  const wide = (y: number) => 0.46 * (1 - (y - base) / (top - base)) + 0.06
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const run = 0.4 / (top - base)
    b.solid.add(new Bench().rod(0.04, top - base, LAC.white, [0, 0, 0], 0.024).finish(), LAC.white, [cx + sx * 0.46, base, sz * 0.46], [-sz * run, 0, sx * run])
  }
  for (let i = 0; i < 9; i++) {
    const y = base + 0.1 + i * 0.56
    const w = wide(y)
    for (const s of [-1, 1]) {
      const color = i % 2 ? LAC.haldi : LAC.white
      b.solid.block(w * 2, 0.045, 0.045, color, [cx, y, s * w]).block(0.045, 0.045, w * 2, color, [cx + s * w, y, 0])
      b.solid.add(new Bench().rod(0.016, Math.hypot(w * 2, 0.56) * 0.96, LAC.white, [0, 0, 0]).finish(), LAC.white, [cx - s * w * 0.95, y, s * w], [0, 0, -s * Math.atan2(w * 1.85, 0.56)])
    }
  }
  b.solid.turned([[0, 0], [0.12, 0], [0.12, 0.08], [0.03, 0.12], [0.025, 0.6], [0, 0.6]], LAC.haldi, [cx, top, 0], 18)
  b.glow.ball(0.13, LAC.bulb, [cx, top + 0.7, 0])
  b.bulbs.push([cx, top + 0.7, 0], [0.45, 1, 1.3])
  return b
}

function news() {
  const b = start()
  b.solid.block(4.5, 0.12, 2.3, LAC.groove, [0, 0, -0.5]).block(4.2, 3.5, 2, LAC.peacock, [0, 0.12, -0.5]).block(4.45, 0.13, 2.25, LAC.white, [0, 3.62, -0.5])
  for (const x of [-1.95, 1.95]) b.solid.turned([[0, 0], [0.16, 0], [0.16, 0.1], [0.12, 0.14], [0.11, 3.2], [0.16, 3.28], [0.16, 3.5], [0, 3.5]], LAC.white, [x, 0.12, 0.6], 22)
  b.solid.block(3.36, 2.04, 0.16, LAC.black, [0, 1.18, 0.52]).block(3.56, 0.1, 0.22, LAC.haldi, [0, 3.24, 0.54]).block(3.56, 0.1, 0.22, LAC.haldi, [0, 1.06, 0.54])
  b.solid.rod(0.07, 0.7, LAC.white, [1.2, 3.74, -0.5]).add(new Bench().turned([[0, 0], [0.3, 0.05], [0.6, 0.2], [0.78, 0.4], [0.8, 0.4], [0.62, 0.17], [0.3, 0], [0, -0.06]], LAC.white).rod(0.018, 0.5, LAC.black, [0, 0, 0]).ball(0.05, LAC.haldi, [0, 0.52, 0]).finish(), LAC.white, [1.2, 4.45, -0.5], [0.7, 0, -0.35])
  b.solid.rod(0.04, 1.9, LAC.white, [-1.4, 3.7, -0.5], 0.02)
  b.glow.ball(0.08, LAC.bulb, [-1.4, 5.66, -0.5])
  b.solid.block(1.9, 0.62, 0.5, LAC.white, [0, 0, 2.62]).block(2.04, 0.08, 0.62, LAC.groove, [0, 0.62, 2.62]).block(1.5, 0.3, 0.03, LAC.peacock, [0, 0.16, 2.88])
  b.solid.rod(0.012, 0.22, LAC.black, [-0.4, 0.7, 2.7]).ball(0.04, LAC.black, [-0.4, 0.95, 2.72])
  b.bulbs.push([-1.4, 5.66, -0.5])
  return b
}

const BUILD = [palace, chai, autos, colony, radio, news]
export const SCREEN = { w: 3.16, h: 1.84, x: STATIONS[5].x, y: 2.2, z: STATIONS[5].z + 0.62 }
/** Where the parrot waits, high in the banyan. */
export const PERCH: At = [0.3, 5.02, 0.9]
/** How far the table turns for each teller, so the banyan and the tall sets never stand in the way. */
export const VIEW = [0.86, 0.42, 0.2, 0.66, -0.36, -0.42]
/** Where each teller stands: a step in front of their place, facing us. */
export const STAGE: Spot[] = STATIONS.map((s, i) => ({ x: s.x + [0, 0.35, 0, 0, 0.1, 0][i], z: s.z + [2.9, 1.5, 1.7, 2.3, 1.75, 2.05][i] }))

const TREES: ((b: Bench, h: number, at: At) => void)[] = [
  // Tiers turned from one stick, the classic toy fir.
  (b, h, [x, , z]) => {
    b.turned([[0, 0], [0.16, 0], [0.16, 0.05], [0.07, 0.09], [0.06, h * 0.4]], LAC.groove, [x, 0, z], 16)
    b.turned([[0, h * 0.28], [0.44, h * 0.28], [0.46, h * 0.33], [0.24, h * 0.58], [0.36, h * 0.58], [0.37, h * 0.62], [0.17, h * 0.84], [0.25, h * 0.84], [0.25, h * 0.88], [0, h * 1.25]], LAC.leaf, [x, 0, z], 28)
  },
  // A round crown on a post.
  (b, h, [x, , z]) => {
    b.turned([[0, 0], [0.18, 0], [0.18, 0.05], [0.07, 0.1], [0.055, h * 0.6]], LAC.groove, [x, 0, z], 16)
    b.turned(curved([[0, h * 0.42], [0.22, h * 0.46], [0.42, h * 0.62], [0.45, h * 0.8], [0.36, h * 1.0], [0.17, h * 1.12], [0, h * 1.15]], 18), '#4e8f3e', [x, 0, z], 28)
  },
  // A coconut palm.
  (b, h, [x, , z]) => {
    const top = h * 1.5
    b.turned([[0, 0], [0.12, 0], [0.09, 0.12], [0.06, top * 0.5], [0.05, top]], LAC.groove, [x, 0, z], 14)
    for (let i = 0; i < 9; i++) b.add(new Bench().ball(0.36, LAC.leaf, [0, 0, 0.32], 0.09, 1.1).finish().scale(0.32, 1, 1).rotateX(0.38 + (i % 3) * 0.18), i % 2 ? LAC.leaf : '#4e8f3e', [x, top, z], [0, (i / 9) * 6.283, 0])
    for (let i = 0; i < 3; i++) b.ball(0.055, LAC.groove, [x + Math.cos(i * 2.1) * 0.08, top - 0.05, z + Math.sin(i * 2.1) * 0.08])
  },
]

function house(b: Build, x: number, z: number, yaw: number, color: string, rnd: () => number) {
  const [w, d, h] = [0.95 + rnd() * 0.4, 0.8 + rnd() * 0.2, 0.7 + rnd() * 0.35]
  const roof = new Shape()
  roof.moveTo(-d / 2 - 0.14, 0)
  roof.lineTo(d / 2 + 0.14, 0)
  roof.lineTo(0, 0.46)
  b.solid.piece(new Bench()
    .block(w + 0.12, 0.08, d + 0.12, LAC.groove, [0, 0, 0]).block(w, h, d, color, [0, 0.06, 0])
    .sawn(roof, w + 0.16, LAC.clay, [0, h + 0.06, 0], [0, Math.PI / 2, 0]).block(0.16, 0.34, 0.16, LAC.white, [w * 0.28, h + 0.22, -0.1])
    .block(0.26, 0.44, 0.04, LAC.groove, [-w * 0.22, 0.08, d / 2]).block(0.32, 0.32, 0.04, LAC.white, [w * 0.22, 0.24, d / 2]), [x, 0, z], yaw)
  b.glow.piece(new Bench().pane(0.23, 0.23, LAC.bulb, [w * 0.22, 0.4, d / 2 + 0.015]), [x, 0, z], yaw)
}

/** The strip between a teller and the camera stays open, so nothing ever stands in front of the person speaking. */
export const onStage = (x: number, z: number, long: number, wide: number) =>
  STAGE.some((s, i) => {
    const [dx, dz] = [Math.sin(VIEW[i]), Math.cos(VIEW[i])]
    const out = (x - s.x) * dx + (z - s.z) * dz
    return out > -0.6 && out < long && Math.abs((x - s.x) * dz - (z - s.z) * dx) < wide + out * 0.1
  })

/** Trees, houses and lamps fill what the people leave. `blocked` tells the crowd where not to stand. */
function furnish(b: Build) {
  const rnd = seeded(21)
  const blocked: (Spot & { r: number })[] = []
  const clear = (x: number, z: number, r: number) =>
    Math.abs(Math.hypot(x, z) - RING) > ROAD + r && Math.hypot(x, z) > 3.2 + r && Math.hypot(x, z) < RADIUS - 0.5 - r && !onStage(x, z, 13, 1.3 + r) &&
    STATIONS.every((s) => Math.hypot(s.x - x, s.z - z) > s.clear + r && Math.abs(x * s.z - z * s.x) / RING > 0.5 + r - (x * s.x + z * s.z < 0 ? 9 : 0)) &&
    blocked.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r)
  for (let i = 0, homes = 0; i < 900 && homes < 17; i++) {
    const [a, d] = [rnd() * 6.283, 4.6 + rnd() * 10.6]
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
    if (!clear(x, z, 0.85)) continue
    house(b, x, z, (rnd() - 0.5) * 0.9, [LAC.white, LAC.haldi, LAC.peacock, LAC.white, LAC.plum][homes++ % 5], rnd)
    blocked.push({ x, z, r: 0.95 })
  }
  for (let i = 0, trees = 0; i < 1600 && trees < 58; i++) {
    const [a, d] = [rnd() * 6.283, Math.sqrt(rnd()) * RADIUS]
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
    if (!clear(x, z, 0.42)) continue
    TREES[Math.floor(rnd() * 3)](b.solid, 1.1 + rnd() * 0.75, [x, 0, z])
    blocked.push({ x, z, r: 0.5 })
    trees++
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.1
    const r = RING + (i % 2 ? 1 : -1) * (ROAD + 0.16)
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)]
    if (STATIONS.some((s) => Math.hypot(s.x - x, s.z - z) < s.clear * 0.8) || onStage(x, z, 13, 1)) continue
    b.solid.turned([[0, 0], [0.1, 0], [0.1, 0.05], [0.035, 0.1], [0.026, 1.3], [0.06, 1.34], [0.06, 1.37], [0, 1.38]], LAC.black, [x, 0, z], 16)
    b.solid.turned([[0.03, 1.56], [0.15, 1.52], [0.13, 1.57], [0.03, 1.65], [0, 1.68]], LAC.black, [x, 0, z], 18)
    b.glow.ball(0.085, LAC.bulb, [x, 1.46, z], 1.1)
    b.bulbs.push([x, 1.46, z])
    blocked.push({ x, z, r: 0.3 })
  }
  // People leave the speaker some room too.
  STAGE.forEach((s, i) => {
    for (let k = 0; k < 7; k++) blocked.push({ x: s.x + Math.sin(VIEW[i]) * k * 0.6, z: s.z + Math.cos(VIEW[i]) * k * 0.6, r: 1.15 })
  })
  return blocked
}

/** The banyan at the centre: a buttressed trunk, hanging roots and a crown of many turned balls. */
function banyan(b: Bench) {
  b.turned([[0, 0], [2.2, 0], [2.2, 0.12], [2.05, 0.16], [2.05, 0.3], [1.9, 0.34], [0, 0.34]], LAC.white, undefined, 56)
  b.turned([[0.95, 0.32], [0.6, 0.46], [0.42, 0.8], [0.36, 1.6], [0.44, 2.4], [0.7, 2.9]], LAC.groove, undefined, 26)
  const rnd = seeded(5)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3
    b.add(new Bench().rod(0.17, 1.9, LAC.groove, [0, 0, 0], 0.09).finish(), LAC.groove, [Math.cos(a) * 0.25, 1.9, Math.sin(a) * 0.25], [Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95])
    for (let k = 0; k < 3; k++) {
      const [q, d] = [a + (rnd() - 0.5) * 0.7, 1.1 + rnd() * 0.6]
      b.rod(0.028, 2.5, LAC.groove, [Math.cos(q) * d, 0.3, Math.sin(q) * d], 0.02)
    }
  }
  for (let i = 0; i < 46; i++) {
    const [q, up] = [i * 2.399, 1 - (i / 45) * 1.25]
    const ring = Math.sqrt(Math.max(0, 1 - up * up))
    const r = 0.52 + rnd() * 0.3
    b.ball(r, ['#2c7a4c', LAC.leaf, '#4e8f3e'][i % 3], [Math.cos(q) * ring * 1.95, 3.55 + up * 1.05, Math.sin(q) * ring * 1.95], 0.86)
  }
}

/** The country's edge: a stack of lacquered rings, each turned with a bead, on a foot. */
const RIM: [string, number, number][] = [[LAC.haldi, 0.36, 0.26], [LAC.white, 0.1, 0.14], [LAC.leaf, 0.36, 0.2], [LAC.white, 0.1, 0.04], [LAC.peacock, 0.42, 0.1], [LAC.wood, 0.34, -0.5]]
export const FLOOR = -0.42 - RIM.reduce((n, [, h]) => n + h, 0)
export function disc() {
  return new Bench().turned([[0, -0.4], [RADIUS - 0.02, -0.4], [RADIUS, -0.36], [RADIUS, -0.08], [RADIUS - 0.09, 0], [0, 0]], LAC.wood, undefined, 200).finish()
}
function rim(b: Bench) {
  let top = -0.42
  for (const [color, h, out] of RIM) {
    const r = RADIUS + out
    b.turned([[r - 1, top - h], [r - 0.07, top - h], [r, top - h * 0.72], [r, top - h * 0.28], [r - 0.07, top], [r - 1, top]], color, undefined, 200)
    top -= h
  }
}

/** What a toy maker leaves on the bench: lac sticks, unpainted dolls, a pot of dye, curls of shaved wood. */
export function clutter() {
  const b = new Bench()
  const sticks = [LAC.haldi, LAC.leaf, LAC.peacock, LAC.plum, LAC.haldi, LAC.indigo]
  sticks.forEach((c, i) => b.piece(new Bench().turnedAlongX([[0, -2.4], [0.3, -2.4], [0.34, -2.2], [0.34, 2.2], [0.3, 2.4], [0, 2.4]], c, [0, 0.34, 0]), [23.5 + (i % 3) * 1.1, 0, -9 + i * 1.5], 0.5 + Math.sin(i * 9) * 0.35))
  const bare = (x: number, z: number, s: number, fallen = false) => {
    const d = new Bench().turned([[0, 0], [0.4, 0], [0.42, 0.06], [0.36, 0.9], [0.24, 1.12], [0.1, 1.18], [0, 1.18]], LAC.wood).ball(0.36, LAC.wood, [0, 1.48, 0]).finish().scale(s, s, s)
    b.add(fallen ? d.rotateX(Math.PI / 2).translate(0, 0.4 * s, 0) : d, LAC.wood, [x, 0, z], [0, x, 0])
  }
  bare(-21, -14, 3.4)
  bare(-24.5, -11, 2.8)
  bare(24, 9, 3, true)
  bare(-17, -20, 3)
  b.turned([[0, 0], [2, 0], [2.2, 0.2], [2.2, 2.6], [2, 2.8], [1.8, 2.8], [1.8, 2.3], [0, 2.3]], LAC.white, [20, 0, -21]).rod(1.78, 0.06, LAC.indigo, [20, 2.36, -21])
  b.turned([[0, 0], [1.5, 0], [1.7, 0.2], [1.7, 1.9], [1.5, 2.1], [1.35, 2.1], [1.35, 1.7], [0, 1.7]], LAC.wood, [25, 0, -19]).rod(1.33, 0.06, LAC.haldi, [25, 1.74, -19])
  const rnd = seeded(9)
  for (let i = 0; i < 26; i++) {
    const a = -0.9 + rnd() * 1.9
    const d = 19.5 + rnd() * 9
    const [r, turns] = [0.3 + rnd() * 0.4, 3 + rnd() * 2.5]
    const curl = new Bench().ring(r, 0.07, LAC.wood, [0, 0, 0], [0, 0, 0], Math.min(turns, 5.6)).finish().scale(1, 1, 3.4)
    b.add(curl, LAC.wood, [Math.cos(a) * d, r * 0.9, Math.sin(a) * d], [rnd() * 0.6, rnd() * 6, 0])
  }
  return b.finish()
}

export function buildCountry() {
  const land = start()
  rim(land.solid)
  banyan(land.solid)
  const blocked = furnish(land)
  const sets = BUILD.map((make, i) => {
    const b = make()
    const { x, z } = STATIONS[i]
    return { solid: b.solid.finish({ x, z }), glow: b.glow.finish({ x, z }), bulbs: b.bulbs.map(([a, y, c]): At => [a + x, y, c + z]) }
  })
  return {
    blocked,
    solids: [land.solid.finish(), ...sets.map((s) => s.solid)],
    glows: [land.glow.finish(), ...sets.map((s) => s.glow)],
    bulbs: [...land.bulbs, ...sets.flatMap((s) => s.bulbs)],
  }
}
