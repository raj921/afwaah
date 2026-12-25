// House design rules, checked on every class string.
const TYPE = /^-?!?text-(xs|sm|base|lg|\d?xl|\[\d.*\])$/
const SPACE = /^!?-?(p[xytrblse]?|m[xytrblse]?|gap(-[xy])?|space-[xy]|top|right|bottom|left|start|end)-(\d+\.\d+|[3579]|1[13579]|\[\d+px\])$/
const ACCENT = /primary/
const MOTION = /^(transition|transition-all|animate-(spin|ping|bounce))$/

const messages = {
  type: '"{{cls}}" is off the type scale. Use text-body (16), text-lead (20), text-line (25), text-title (39) or text-hero (61).',
  space: '"{{cls}}" is off the 8 px grid. Use even steps (2 = 8 px, 4, 6, 8 …) or 1, the 4 px half-step for tight inner gaps.',
  motion: '"{{cls}}" animates more than the house allows. Name the property (transition-colors) with duration-150 ease-out, and use a skeleton (animate-pulse) instead of a spinner.',
  accent: '"{{cls}}" paints marigold on something that is not an action. Use <Button> for the one primary action.',
}

const rule = {
  meta: { type: 'problem', messages, schema: [] },
  create(ctx) {
    const inUi = ctx.filename.includes('/components/ui/')
    const check = (node, text) => {
      for (const cls of text.split(/\s+/)) {
        const util = cls.split(':').at(-1)
        const id = TYPE.test(util) ? 'type' : SPACE.test(util) ? 'space' : MOTION.test(util) ? 'motion' : !inUi && /^(bg|text|border|ring|fill)-/.test(util) && ACCENT.test(util) ? 'accent' : null
        if (id) ctx.report({ node, messageId: id, data: { cls } })
      }
    }
    return {
      Literal: (n) => typeof n.value === 'string' && check(n, n.value),
      TemplateElement: (n) => check(n, n.value.raw),
    }
  },
}

const house = { rules: { 'design-scale': rule } }
export default house
