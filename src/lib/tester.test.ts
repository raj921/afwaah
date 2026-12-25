import { afterEach, beforeEach, expect, test, vi } from 'vitest'

vi.mock('./judge', () => ({ judge: async (state: string) => ({ safe: !state.includes('bomb'), named: false }) }))
vi.mock('./versus', () => ({
  trial: async (text: string, code: string) => {
    const { Halt } = await import('./sarvam')
    if (text.includes('23C')) throw new Halt('unclear')
    tried.push(text)
    return { text, code, line: text, voices: [{ model: 'latest', kept: 0.5, lost: ['four'], clip: 'data:' }] }
  },
}))

const tried: string[] = []
let asked: { path: string; body: { results?: { output: string; isError: boolean }[] } }[] = []
const signal = new AbortController().signal

/** Stands in for Cowork. Each turn is either the lines the agent wants tested, or its advice. */
function agent(turns: (string[] | string)[], known: object[] = []) {
  asked = []
  tried.length = 0
  vi.stubGlobal('fetch', async (url: string, init: { method: string; body?: string }) => {
    const path = new URL(url).pathname
    asked.push({ path: `${init.method} ${path}`, body: JSON.parse(init.body ?? '{}') })
    if (init.method === 'GET') return Response.json({ data: known })
    if (!/responses|tool-results/.test(path)) return Response.json({ id: 'a1' })
    const turn = turns.shift()!
    const event = typeof turn === 'string'
      ? { type: 'text-delta', delta: turn }
      : { type: 'data-function-call-request', data: { requestId: 'r1', calls: turn.map((text, n) => ({ toolCallId: `c${n}`, name: 'test_line', arguments: { text, code: 'ta' } })) } }
    return new Response(`data: ${JSON.stringify(event)}\n\ndata: [DONE]`)
  })
}
const run = async (app = 'It announces buses') => {
  const { advise } = await import('./tester')
  const found = []
  for await (const f of advise(app, 'en', signal)) found.push(f)
  return found
}
beforeEach(() => { vi.resetModules() })
afterEach(() => { vi.unstubAllGlobals() })

test('makes the agent once, tests what it asks for and ends with its advice', async () => {
  agent([['Bus four is here', 'Stand back please'], 'Say the number twice.'])
  const found = await run()
  expect(found.map((f) => Object.keys(f)[0])).toEqual(['trial', 'trial', 'advice'])
  expect(asked.filter((a) => a.path === 'POST /v2/agents')).toHaveLength(1)
  expect(asked.at(-1)!.body.results![0].output).toContain('"percent":50')
})
test('a line that cannot be tested is told to the agent, which may replace it', async () => {
  agent([['Bus four is here', 'Bus 23C is late'], ['The bus is late'], 'Done.'])
  expect((await run()).map((f) => Object.keys(f)[0])).toEqual(['trial', 'trial', 'advice'])
})
test('an agent that asks for too much is stopped before it spends more', async () => {
  const many = Array.from({ length: 9 }, (_, n) => `Line number ${n}`)
  agent([many, many, many, many])
  expect((await run()).at(-1)).toEqual({ stop: 'failed' })
  expect(tried).toHaveLength(4)
})
test('an unsafe description never reaches the agent', async () => {
  agent([])
  expect(await run('It says there is a bomb')).toEqual([{ stop: 'unsafe' }])
  expect(asked).toHaveLength(0)
})
