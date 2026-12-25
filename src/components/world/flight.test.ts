import { expect, test } from 'vitest'
import { LEGS } from './flight'

test('the parrot never flies through the banyan', () => {
  // The crown is about 2.8 wide and sits between 2.2 and 5.2. Leg 0 is left out: it starts from a perch in that tree.
  const inTree = LEGS.slice(1).flatMap((leg, i) => leg.getPoints(80).filter((p) => Math.hypot(p.x, (p.y - 3.7) * 1.3, p.z) < 3.1).map((p) => ({ leg: i + 1, at: p.toArray().map((n) => +n.toFixed(1)) })))
  expect(inTree).toEqual([])
})
