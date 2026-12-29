import { readFileSync, statSync } from 'node:fs'
import { expect, test } from 'vitest'
import { COPY } from '@/lib/story'

const LENGTH = 151
const seconds = (t: string) => t.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)

test.each(Object.keys(COPY))('the demo in %s has a video, a poster, and captions that run in order', (lang) => {
  const file = (end: string) => `public/demo/${lang}.${end}`
  expect(statSync(file('mp4')).size).toBeGreaterThan(1e6)
  expect(statSync(file('jpg')).size).toBeGreaterThan(1e4)
  const times = [...readFileSync(file('vtt'), 'utf8').matchAll(/^(\S+) --> (\S+)$/gm)].flatMap(([, from, to]) => [seconds(from), seconds(to)])
  expect(times.length).toBeGreaterThan(20)
  expect(times).toEqual(times.toSorted((a, b) => a - b))
  expect(times.at(-1)).toBeLessThanOrEqual(LENGTH)
})
