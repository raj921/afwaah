// Pure rules of how a rumour crosses the toy country. No three.js or React here, so it is testable without a browser.
export type Spot = { x: number; z: number }

export const RADIUS = 16.5
export const RING = 9.8
/** The six places in the order the rumour visits them. Tall sets stand at the back so they hide nobody. */
export const STATIONS: (Spot & { clear: number; reach: number; speed: number })[] = [
  { deg: -90, clear: 4, reach: 5.2, speed: 2.4 }, // palace: a whisper
  { deg: 22, clear: 2.4, reach: 4.6, speed: 2.4 }, // chai stall
  { deg: 88, clear: 3, reach: 5.6, speed: 2.4 }, // auto stand
  { deg: -150, clear: 4, reach: 6, speed: 2.4 }, // colony
  { deg: 156, clear: 2.4, reach: 10, speed: 4 }, // radio: a district
  { deg: -32, clear: 3.2, reach: Infinity, speed: 8 }, // newsroom: everyone
].map(({ deg, ...s }) => ({ x: RING * Math.cos((deg * Math.PI) / 180), z: RING * Math.sin((deg * Math.PI) / 180), ...s }))

export const NEVER = 1e6
export const PEOPLE = 900

/**
 * One teller speaks at time `at`. Each person hears it from whichever teller gets to them first:
 * arrival(i) = min(arrival(i), at + distance(i, teller) / speed), for everyone within reach.
 * Reach and speed are design choices for the story, not measurements of real rumours.
 */
export function spread(arrival: Float32Array, people: Spot[], from: Spot, at: number, { speed, reach }: { speed: number; reach: number }) {
  people.forEach((p, i) => {
    const far = Math.hypot(p.x - from.x, p.z - from.z)
    if (far <= reach) arrival[i] = Math.min(arrival[i], at + far / speed)
  })
}

/** Small seeded generator (mulberry32), so the country looks the same on every visit. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const GAP = 0.46
const PLAZA = 2.6
/** Half the width of the ring road, which stays open so the eye can follow it from place to place. */
export const ROAD = 0.62
/** Straight lanes from the banyan to each place. */
export const LANES: [Spot, Spot][] = STATIONS.map((s) => [{ x: 0, z: 0 }, s])

/** Scatter people so they gather near places and round the banyan, never overlapping and never inside a building. */
export function populate(count: number, blocked: (Spot & { r: number })[] = [], seed = 7): Spot[] {
  const rnd = seeded(seed)
  const people: Spot[] = []
  const taken = new Map<string, Spot[]>()
  const cell = (v: number) => Math.floor(v / GAP)
  const isFree = (s: Spot) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (taken.get(`${cell(s.x) + i},${cell(s.z) + j}`)?.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < GAP)) return false
    return true
  }
  for (let tries = 0; people.length < count && tries < count * 60; tries++) {
    const r = Math.sqrt(rnd()) * (RADIUS - 0.8)
    const a = rnd() * Math.PI * 2
    const s = { x: r * Math.cos(a), z: r * Math.sin(a) }
    const onRoad = Math.abs(r - RING) < ROAD
    if (r < PLAZA || onRoad || STATIONS.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < p.clear) || blocked.some((b) => Math.hypot(b.x - s.x, b.z - s.z) < b.r)) continue
    const near = Math.min(...STATIONS.map((p) => Math.hypot(p.x - s.x, p.z - s.z) - p.clear))
    const pull = 0.06 + Math.exp(-((near / 1.1) ** 2)) + 0.5 * Math.exp(-((r - PLAZA) ** 2) / 0.8)
    if (rnd() > pull || !isFree(s)) continue
    people.push(s)
    const key = `${cell(s.x)},${cell(s.z)}`
    taken.set(key, [...(taken.get(key) ?? []), s])
  }
  return people
}

/** The angle each person must turn to face their nearest neighbour, because gossip needs two. */
export function facing(people: Spot[]): number[] {
  return people.map((p, i) => {
    let best = Infinity
    let yaw = 0
    people.forEach((q, j) => {
      const far = (q.x - p.x) ** 2 + (q.z - p.z) ** 2
      if (j === i || far >= best) return
      best = far
      yaw = Math.atan2(q.x - p.x, q.z - p.z)
    })
    return yaw
  })
}
