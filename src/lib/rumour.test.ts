import * as fc from 'fast-check'
import { describe, expect, test } from 'vitest'
import { facing, NEVER, PEOPLE, populate, RADIUS, spread, STATIONS } from './rumour'
import { STORY } from './story'

const spot = fc.record({ x: fc.double({ min: -21, max: 21, noNaN: true }), z: fc.double({ min: -21, max: 21, noNaN: true }) })
const tellers = fc.array(fc.record({ from: spot, at: fc.double({ min: 0, max: 60, noNaN: true }) }), { minLength: 1, maxLength: 6 })
const crowd = fc.array(spot, { minLength: 1, maxLength: 40 })
const TV = { speed: 3, reach: Infinity }
const run = (people: { x: number; z: number }[], ts: { from: { x: number; z: number }; at: number }[], voice = TV) => {
  const a = new Float32Array(people.length).fill(NEVER)
  ts.forEach((t) => spread(a, people, t.from, t.at, voice))
  return a
}

describe('spread', () => {
  test('nobody hears it before the first teller speaks', () =>
    fc.assert(fc.property(crowd, tellers, (p, ts) => run(p, ts).every((a) => a >= Math.min(...ts.map((t) => t.at)) - 1e-3))))
  test('order of tellers does not matter', () =>
    fc.assert(fc.property(crowd, tellers, (p, ts) => { expect(run(p, ts)).toEqual(run(p, [...ts].reverse())) })))
  test('another teller never makes news slower', () =>
    fc.assert(fc.property(crowd, tellers, (p, ts) => {
      const fewer = run(p, ts.slice(0, -1))
      return run(p, ts).every((a, i) => a <= fewer[i])
    })))
  test('neighbours hear within distance / speed of each other', () =>
    fc.assert(fc.property(spot, spot, tellers, (a, b, ts) => {
      const [x, y] = run([a, b], ts)
      return Math.abs(x - y) <= Math.hypot(a.x - b.x, a.z - b.z) / TV.speed + 1e-3
    })))
  test('a small voice never carries past its reach', () =>
    fc.assert(fc.property(crowd, spot, fc.double({ min: 0, max: 30, noNaN: true }), (p, from, reach) =>
      run(p, [{ from, at: 0 }], { speed: 3, reach }).every((a, i) => (a < NEVER) === Math.hypot(p[i].x - from.x, p[i].z - from.z) <= reach))))
})

test('belief builds: every teller adds people, and only the last one reaches everybody', () => {
  const people = populate(PEOPLE)
  const a = new Float32Array(PEOPLE).fill(NEVER)
  const heard = STATIONS.map((s) => {
    spread(a, people, s, 0, s)
    return a.filter((t) => t < NEVER).length
  })
  heard.slice(1).forEach((n, i) => expect(n).toBeGreaterThan(heard[i] * 1.1))
  expect(heard[4]).toBeLessThan(PEOPLE * 0.8)
  expect(heard[5]).toBe(PEOPLE)
})

test('people stand on the disc, apart from each other and outside buildings', () => {
  const people = populate(PEOPLE)
  expect(people).toHaveLength(PEOPLE)
  for (const [i, p] of people.entries()) {
    expect(Math.hypot(p.x, p.z)).toBeLessThan(RADIUS)
    expect(STATIONS.every((s) => Math.hypot(s.x - p.x, s.z - p.z) >= s.clear)).toBe(true)
    expect(people.slice(i + 1).every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= 0.399)).toBe(true)
  }
})

test('the headline is true: each teller changes exactly one word', () => {
  const words = STORY.map((s) => s.gloss.en.join('').replace(/[.!]/g, '').split(' '))
  expect(STATIONS).toHaveLength(STORY.length)
  for (let i = 1; i < words.length; i++) {
    expect(words[i]).toHaveLength(words[i - 1].length)
    expect(words[i].filter((w, j) => w !== words[i - 1][j])).toHaveLength(1)
  }
})

test('everyone faces a neighbour, and nobody stands closer than that neighbour', () => {
  fc.assert(fc.property(fc.uniqueArray(spot, { minLength: 2, maxLength: 30, selector: (s) => `${s.x},${s.z}` }), (p) => {
    facing(p).forEach((yaw, i) => {
      const far = p.map((q, j) => (j === i ? Infinity : Math.hypot(q.x - p[i].x, q.z - p[i].z)))
      const near = Math.min(...far)
      const seen = p.some((q, j) => j !== i && far[j] <= near * 1.0001 + 1e-9 && Math.hypot(Math.sin(yaw) * far[j] - (q.x - p[i].x), Math.cos(yaw) * far[j] - (q.z - p[i].z)) < 1e-6 * (1 + far[j]))
      expect(seen).toBe(true)
    })
  }))
})
