import { CapsuleGeometry, Group, type Material, Mesh, Shape } from 'three/webgpu'
import { Bench, curved, LAC } from './lathe'
import { clamp01, Spring } from './spring'

/** The six tellers: turned bodies, a head that swivels on a dowel, two pegged arms, and one object that says who they are. */
type Look = { upper: string; lower: string; band: string; skin?: string; head: (b: Bench) => Bench; body?: (b: Bench) => Bench; right?: (b: Bench) => Bench }
const NECK = 1.16
const SHOULDER = 1.02

const hair = (b: Bench) => b.turned(curved([[0.35, 0.51], [0.368, 0.55], [0.345, 0.64], [0.27, 0.74], [0.15, 0.805], [0, 0.825]]), LAC.black, [0, 0, -0.012], 48)
const moustache = (b: Bench) => b.ball(0.075, LAC.black, [-0.062, 0.265, 0.335], 0.42, 0.5).ball(0.075, LAC.black, [0.062, 0.265, 0.335], 0.42, 0.5)

const LOOKS: Look[] = [
  // Palace cook: apron and a tall pleated cap.
  {
    upper: LAC.white, lower: LAC.indigo, band: LAC.haldi,
    head: (b) => {
      hair(b).turned([[0.33, 0.62], [0.35, 0.64], [0.34, 0.86], [0.36, 0.9]], LAC.white)
      for (let i = 0; i < 9; i++) b.ball(0.17, LAC.white, [Math.cos((i / 9) * 6.283) * 0.24, 0.98, Math.sin((i / 9) * 6.283) * 0.24], 0.9)
      return b.ball(0.24, LAC.white, [0, 1.06, 0], 0.7)
    },
    body: (b) => b.sawn(bib(), 0.03, LAC.white, [0, 0.16, 0.405]),
    right: (b) => b.rod(0.022, 0.5, LAC.groove, [0, -0.62, 0.08]).ball(0.075, LAC.groove, [0, -0.66, 0.08], 1.2, 0.5),
  },
  // Chai stall regular: moustache, scarf, a glass of chai.
  {
    upper: LAC.haldi, lower: LAC.white, band: LAC.leaf, skin: LAC.wood,
    head: (b) => moustache(hair(b)),
    body: (b) => b.ring(0.27, 0.06, LAC.leaf, [0, 1.12, 0.02], [Math.PI / 2 - 0.12, 0, 0]).block(0.11, 0.42, 0.04, LAC.leaf, [0.13, 0.72, 0.36], [-0.12, 0, 0.08]),
    right: (b) => b.turned([[0, 0], [0.06, 0], [0.082, 0.19], [0.066, 0.19], [0.05, 0.03]], LAC.white, [0, -0.6, 0.12]).rod(0.062, 0.12, LAC.groove, [0, -0.58, 0.12], 0.068),
  },
  // Auto driver: khaki, a peaked cap, a towel on the shoulder.
  {
    upper: '#b98a4b', lower: '#8a6334', band: LAC.black, skin: LAC.groove,
    head: (b) => moustache(b).turned([[0.37, 0.5], [0.38, 0.54], [0.37, 0.62], [0.43, 0.74], [0.3, 0.8], [0, 0.82]], '#b98a4b').turned([[0.372, 0.52], [0.385, 0.53], [0.385, 0.6], [0.372, 0.61]], LAC.black).ball(0.27, LAC.black, [0, 0.53, 0.3], 0.12, 0.8),
    body: (b) => b.block(0.2, 0.04, 0.62, LAC.white, [0.24, 1.09, 0], [0, 0, -0.35]).ball(0.024, LAC.haldi, [0, 0.95, 0.35]).ball(0.024, LAC.haldi, [0, 0.82, 0.375]),
  },
  // Colony auntie: a sari with its fold and border, a bun with flowers, a bindi.
  {
    upper: LAC.plum, lower: LAC.plum, band: LAC.haldi,
    head: (b) => hair(b).ball(0.2, LAC.black, [0, 0.5, -0.36]).ring(0.17, 0.04, LAC.white, [0, 0.5, -0.4], [0, 0, 0]).ball(0.03, LAC.plum, [0, 0.5, 0.345]).ball(0.032, LAC.haldi, [-0.35, 0.28, 0.06]).ball(0.032, LAC.haldi, [0.35, 0.28, 0.06]),
    body: (b) => b.ring(0.385, 0.05, LAC.haldi, [0, 0.82, 0], [Math.PI / 2, 0.5, 0]).ring(0.395, 0.028, LAC.white, [0, 0.74, 0], [Math.PI / 2, 0.5, 0]).turned([[0.44, 0.24], [0.445, 0.26], [0.43, 0.3]], LAC.white),
  },
  // Radio jockey: big headphones, a hand microphone.
  {
    upper: LAC.leaf, lower: LAC.black, band: LAC.white,
    head: (b) => hair(b).ring(0.41, 0.045, LAC.peacock, [0, 0.44, 0], [0, 0, 0], Math.PI).wheel(0.15, 0.13, LAC.peacock, [-0.38, 0.38, 0]).wheel(0.15, 0.13, LAC.peacock, [0.38, 0.38, 0]).wheel(0.1, 0.18, LAC.haldi, [-0.38, 0.38, 0]).wheel(0.1, 0.18, LAC.haldi, [0.38, 0.38, 0]),
    body: (b) => b.sawn(bolt(), 0.03, LAC.haldi, [0, 0.62, 0.375]),
    right: (b) => b.rod(0.035, 0.28, LAC.black, [0, -0.5, 0.1], 0.045).ball(0.085, LAC.haldi, [0, -0.19, 0.1]),
  },
  // News anchor: suit, tie, side parting.
  {
    upper: LAC.indigo, lower: LAC.indigo, band: LAC.black,
    head: (b) => hair(b).ball(0.2, LAC.black, [0.12, 0.7, 0.17], 0.55),
    body: (b) => b.sawn(lapel(), 0.03, LAC.white, [0, 0.74, 0.355]).block(0.085, 0.3, 0.04, LAC.haldi, [0, 0.76, 0.385]),
  },
]

const poly = (...p: [number, number][]) => {
  const s = new Shape()
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  return s
}
const bib = () => poly([-0.19, 0], [0.19, 0], [0.17, 0.5], [0.11, 0.78], [-0.11, 0.78], [-0.17, 0.5])
const bolt = () => poly([0.02, 0], [0.13, 0.2], [0.05, 0.2], [0.09, 0.38], [-0.1, 0.14], [-0.01, 0.14])
const lapel = () => poly([0, 0], [0.13, 0.32], [-0.13, 0.32])

function bodyOf(l: Look) {
  const b = new Bench()
    .turned([[0, 0], [0.43, 0], [0.46, 0.04], [0.46, 0.09], [0.43, 0.13]], l.band)
    .turned([[0.43, 0.13], [0.415, 0.36], [0.385, 0.6]], l.lower)
    .turned([[0.385, 0.6], [0.4, 0.62], [0.4, 0.67], [0.38, 0.69]], l.band)
    .turned(curved([[0.38, 0.69], [0.372, 0.86], [0.335, 1.01], [0.25, 1.11], [0.12, 1.165], [0, 1.17]]), l.upper, undefined, 48)
    .rod(0.095, 0.16, l.skin ?? LAC.wood, [0, 1.12, 0])
  return (l.body?.(b) ?? b).finish()
}
const headOf = (l: Look) =>
  l.head(
    new Bench()
      .turned(curved([[0, 0.02], [0.14, 0.04], [0.27, 0.12], [0.345, 0.26], [0.36, 0.4], [0.335, 0.55], [0.26, 0.67], [0.14, 0.75], [0, 0.77]], 34), l.skin ?? LAC.wood, undefined, 48)
      .ball(0.045, l.skin ?? LAC.wood, [0, 0.335, 0.365], 1.1)
      .ball(0.06, l.skin ?? LAC.wood, [-0.355, 0.36, 0], 1.3, 0.7).ball(0.06, l.skin ?? LAC.wood, [0.355, 0.36, 0], 1.3, 0.7)
      .ring(0.085, 0.014, LAC.black, [0, 0.245, 0.322], [0.25, 0, Math.PI], Math.PI)
      .add(brow(), LAC.black, [-0.125, 0.487, 0.335], [0, 0, 0.12]).add(brow(), LAC.black, [0.125, 0.487, 0.335], [0, 0, -0.12]),
  ).finish()
const brow = () => new CapsuleGeometry(0.016, 0.09, 4, 10).rotateZ(Math.PI / 2)
const armOf = (l: Look, side: -1 | 1) => {
  const b = new Bench().turned([[0, -0.44], [0.075, -0.44], [0.085, -0.4], [0.1, -0.12], [0.085, 0], [0.045, 0.06], [0, 0.07]], l.upper).ball(0.078, l.skin ?? LAC.wood, [0, -0.5, 0.01], 1.05)
  return (side > 0 ? (l.right?.(b) ?? b) : b).finish()
}

type Pose = { yaw: number; lean: number; tilt: number; nod: number; look: number; cock: number; lx: number; lz: number; rx: number; rz: number }
const REST: Pose = { yaw: 0, lean: 0, tilt: 0, nod: 0, look: 0, cock: 0, lx: 0, lz: -0.2, rx: 0, rz: 0.2 }
/** Arms while speaking. x swings forward and up, z swings out. */
const GESTURE: Partial<Pose>[] = [
  { lx: -2.25, lz: 0.5, rx: -0.3, lean: 0.14, cock: 0.12 }, // a hand cupped to the mouth
  { rx: -1.7, rz: 0.1, lx: -0.6, lz: -0.5, tilt: -0.05 }, // raises the glass
  { lx: -2.5, lz: -0.45, rx: -2.5, rz: 0.45, lean: 0.06 }, // both hands up
  { lx: -1.75, lz: 0.62, rx: -1.75, rz: -0.62, cock: 0.2 }, // hands to the cheeks
  { rx: -1.95, rz: -0.38, lx: -1.2, lz: -0.9, tilt: 0.08 }, // microphone up, free arm out
  { lx: -0.95, lz: 0.1, rx: -1.5, rz: 0.15, lean: 0.12 }, // leans over the desk, points
]

export type Act = 'idle' | 'listen' | 'speak'

export class Teller {
  readonly root = new Group()
  private lean = new Group()
  private head = new Group()
  private arms = [new Group(), new Group()] as const
  private eyes: Mesh
  private mouth: Mesh
  private springs = Object.fromEntries(Object.entries(REST).map(([k, v]) => [k, new Spring(v, k === 'yaw' ? 60 : 110, k === 'yaw' ? 11 : 12)])) as Record<keyof Pose, Spring>
  private bounce = new Spring(1, 260, 13)
  private act: Act = 'idle'

  constructor(private i: number, material: Material, at: { x: number; z: number }) {
    const l = LOOKS[i]
    const solid = (g: Mesh['geometry']) => {
      const m = new Mesh(g, material)
      m.castShadow = m.receiveShadow = true
      return m
    }
    this.root.position.set(at.x, 0, at.z)
    this.head.position.y = NECK
    this.eyes = solid(new Bench().ball(0.05, LAC.black, [-0.125, 0, 0], 1.25, 0.5).ball(0.05, LAC.black, [0.125, 0, 0], 1.25, 0.5).ball(0.014, LAC.white, [-0.11, 0.025, 0.024]).ball(0.014, LAC.white, [0.14, 0.025, 0.024]).finish())
    this.eyes.position.set(0, 0.4, 0.338)
    this.mouth = solid(new Bench().ball(0.075, LAC.black, [0, 0, 0], 0.8, 0.4).finish())
    this.mouth.position.set(0, 0.195, 0.312)
    this.head.add(solid(headOf(l)), this.eyes, this.mouth)
    this.arms.forEach((a, k) => {
      a.position.set(k ? 0.36 : -0.36, SHOULDER - 0.04, 0)
      a.add(solid(armOf(l, k ? 1 : -1)))
      this.lean.add(a)
    })
    this.lean.add(solid(bodyOf(l)), this.head)
    this.root.add(this.lean)
    this.root.scale.setScalar(1.12)
  }

  /** `toward` is the yaw to face, `level` how loud the voice is right now (0 to 1). */
  update(dt: number, clock: number, act: Act, toward: number, level: number, still: boolean) {
    if (act !== this.act) {
      // A sharp little squash whenever something happens to them, so the change reads before the pose does.
      if (!still && act !== 'idle') this.bounce.velocity -= 4.2
      this.act = act
    }
    const slow = Math.sin(clock * 0.7 + this.i * 2.1)
    const glance = Math.sin(clock * 0.31 + this.i * 1.7)
    const goal: Pose = { ...REST, look: Math.sign(glance) * clamp01(Math.abs(glance) * 3 - 1.6) * 0.5, nod: slow * 0.03, lean: slow * 0.012, yaw: toward * 0.5 }
    if (act === 'listen') Object.assign(goal, { yaw: toward, cock: -0.24, look: -0.25, nod: 0.08, rx: -1.9, rz: 0.75, lean: 0.05 })
    if (act === 'speak') {
      const beat = Math.sin(clock * 5.2) * level
      Object.assign(goal, GESTURE[this.i], { yaw: toward + Math.sin(clock * 1.3) * 0.12, nod: -level * 0.22 + beat * 0.08, look: Math.sin(clock * 1.9) * 0.22 })
      goal.lx += beat * 0.28
      goal.rx -= beat * 0.28
      goal.lean += level * 0.06
      if (this.i === 2) goal.tilt = Math.sin(clock * 23) * 0.02 * level // the frightened one trembles
    }
    const s = this.springs
    const v = Object.fromEntries((Object.keys(goal) as (keyof Pose)[]).map((k) => [k, still ? s[k].jump(goal[k]) : s[k].to(goal[k], dt)])) as Pose
    const squash = still ? 1 : this.bounce.to(1 + (act === 'speak' ? level * 0.05 : 0), dt)
    this.root.rotation.y = v.yaw
    this.lean.rotation.set(v.lean, 0, v.tilt)
    this.lean.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))
    this.head.rotation.set(v.nod, v.look, v.cock)
    this.arms[0].rotation.set(v.lx, 0, v.lz)
    this.arms[1].rotation.set(v.rx, 0, v.rz)
    const blink = still ? 1 : 1 - Math.max(0, 1 - Math.abs(((clock + this.i * 1.37) % (3.1 + this.i * 0.4)) - 0.09) / 0.09) * 0.92
    this.eyes.scale.y = blink * (act === 'listen' ? 1.18 : 1)
    this.mouth.scale.set(0.8, Math.max(0.01, act === 'speak' ? level * 1.3 : 0), 1)
  }
}
