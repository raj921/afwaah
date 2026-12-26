import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { compare, EARS } from './ears'
import { samples } from './noise'
import { LONGEST } from './whisper'

const every = Object.entries(EARS)
test.each(every)('%s has three clips a visitor has time to repeat', (_, clips) => {
  expect(clips).toHaveLength(3)
  for (const { clip } of clips) {
    const { count, rate } = samples(readFileSync(`public${clip}`))
    expect(count / rate).toBeLessThan(LONGEST)
  }
})
test.each(every)('%s: perfect ears catch every word, silence catches none, and nobody can catch more than were said', (_, clips) => {
  const perfect = compare(clips, clips.map((c) => c.said))
  expect(perfect.you).toBe(perfect.all)
  expect(perfect.saaras).toBeLessThanOrEqual(perfect.all)
  expect(compare(clips, ['', '', '']).you).toBe(0)
  expect(compare(clips, clips.map((c) => `${c.said} ${c.said}`)).you).toBe(perfect.all)
})
test.each(every)('%s: repeating exactly what Saaras heard is a tie', (_, clips) => {
  const { you, saaras } = compare(clips, clips.map((c) => c.heard))
  expect(you).toBe(saaras)
})
