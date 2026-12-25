import { readFileSync } from 'node:fs'
import { Color } from 'three'
import { describe, expect, test } from 'vitest'
import { LAC, RUMOUR } from '../components/world/lathe'

// globals.css is the single source of truth for page colours; this reads it as the browser would.
const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8')
const block = (sel: string) => css.slice(css.indexOf(`${sel} {`), css.indexOf('}', css.indexOf(`${sel} {`)))
const vars = (sel: string) => Object.fromEntries([...block(sel).matchAll(/--([\w-]+):\s*(#\w{6});/g)].map((m) => [m[1], m[2]]))
const themes = { morning: vars(':root'), night: vars('.dark') }

// WCAG 2.x relative luminance and contrast ratio.
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe.each(Object.entries(themes))('%s', (_, t) => {
  test.each(['foreground', 'muted-foreground', 'rumour'].flatMap((fg) => ['background', 'muted'].map((bg) => [fg, bg])))('text %s on %s passes 4.5:1', (fg, bg) => {
    expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5)
  })
  test.each(['primary', 'primary-hover'])('button text on %s passes 4.5:1', (bg) => {
    expect(ratio(t['primary-foreground'], t[bg])).toBeGreaterThanOrEqual(4.5)
  })
  test.each(['edge', 'ring'])('%s passes 3:1', (mark) => {
    expect(ratio(t[mark], t.background)).toBeGreaterThanOrEqual(3)
  })
})

test('red belongs to the rumour alone', () => {
  const hue = (c: string) => new Color(c).getHSL({ h: 0, s: 0, l: 0 })
  const isRed = (c: string) => hue(c).s > 0.3 && (hue(c).h < 0.05 || hue(c).h > 0.92)
  expect(isRed(RUMOUR)).toBe(true)
  expect(Object.entries(LAC).filter(([, c]) => isRed(c))).toEqual([])
})
