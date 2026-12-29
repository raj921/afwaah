import { beforeEach, expect, test, vi } from 'vitest'
import { receive, send } from '@/lib/stream'

const LINE = { text: 'The auto came', code: 'ta' }
const post = (body: string, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api', { method: 'POST', body, headers: { 'sec-fetch-site': 'same-origin', 'content-length': String(body.length), ...headers } })

const asked = vi.fn(async () => new Response('no', { status: 400 }))
beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('SARVAM_API_KEY', 'test')
  vi.stubEnv('LIVE_RUMOUR', '')
  vi.stubGlobal('fetch', asked.mockClear())
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

test.each([['test', 'ta'], ['audition', 'ta'], ['advise', 'en']])('/api/%s spends nothing on a request it should refuse', async (name, code) => {
  const { POST } = await import(`./${name}/route.ts`)
  const good = JSON.stringify({ ...LINE, code })
  const refusals: [Request, number][] = [
    [post(good, { 'sec-fetch-site': 'cross-site' }), 403],
    [post(good, { 'content-length': '999999' }), 413],
    [post('not json'), 400],
    [post(JSON.stringify({ ...LINE, code: 'constructor' })), 400],
    [post(JSON.stringify({ ...LINE, code, text: 'x'.repeat(101) })), 400],
    [post(JSON.stringify({ ...LINE, code, text: ['The auto came'] })), 400],
  ]
  for (const [request, status] of refusals) expect((await POST(request)).status).toBe(status)
  vi.stubEnv('LIVE_RUMOUR', 'off')
  expect((await POST(post(good))).status).toBe(503)
  expect(asked).not.toHaveBeenCalled()
})
test.each([['test', 4, 'ta'], ['audition', 3, 'ta'], ['advise', 3, 'en']])('/api/%s runs %i times in a minute, then asks visitors to wait', async (name, runs, code) => {
  const { POST } = await import(`./${name}/route.ts`)
  const statuses: number[] = []
  for (let i = 0; i <= runs; i++) {
    const r: Response = await POST(post(JSON.stringify({ ...LINE, code })))
    statuses.push(r.status)
    await r.text()
  }
  expect(statuses).toEqual([...Array<number>(runs).fill(200), 429])
})
test('what is streamed arrives whole and in order, in any script', async () => {
  const items = [{ line: 'ராஜா\nசிரிக்கிறார்' }, { line: 'राजा' }, { n: 3 }]
  async function* make() { yield* items }
  vi.stubGlobal('fetch', async () => send(make, new Request('http://localhost')))
  const got: unknown[] = []
  for await (const item of receive('/x', '', new AbortController().signal)) got.push(item)
  expect(got).toEqual(items)
})

test('/api/call gives out a line without its key, and only to our own page', async () => {
  vi.stubEnv('VOICE_AGENT_KEY', 'secret')
  vi.stubEnv('VOICE_AGENT', 'orgs/o/workspaces/w/apps/a')
  const opened = vi.fn(async () => Response.json({ url: 'wss://line.test/token/t' }))
  vi.stubGlobal('fetch', opened)
  const { POST } = await import('./call/route')
  expect((await POST(post('', { 'sec-fetch-site': 'cross-site' }))).status).toBe(403)
  expect(opened).not.toHaveBeenCalled()
  const answer = await (await POST(post(''))).text()
  expect(answer).toContain('wss://line.test/token/t?')
  expect(answer).not.toContain('secret')
  vi.stubGlobal('fetch', async () => new Response('all channels in use', { status: 429 }))
  expect(await (await POST(post(''))).json()).toEqual({ stop: 'busy' })
  vi.stubEnv('VOICE_AGENT_KEY', '')
  expect((await POST(post(''))).status).toBe(429)
})

test('/api/ears takes one recording for each clip, and pays for nothing else', async () => {
  const heard = vi.fn(async () => Response.json({ transcript: ' सुना ' }))
  vi.stubGlobal('fetch', heard)
  const { POST } = await import('./ears/route')
  const round = (code: string, types: string[], headers: Record<string, string> = {}) => {
    const form = new FormData()
    form.set('code', code)
    for (const type of types) form.append('file', new Blob(['sound'], { type }), 'line')
    return new Request('http://localhost/api', { method: 'POST', body: form, headers: { 'sec-fetch-site': 'same-origin', 'content-length': '900', ...headers } })
  }
  const three = Array<string>(3).fill('audio/webm;codecs=opus')
  expect((await POST(round('hi', three, { 'sec-fetch-site': 'cross-site' }))).status).toBe(403)
  expect((await POST(round('hi', three, { 'content-length': '9999999' }))).status).toBe(413)
  for (const [code, types] of [['hi', three.slice(1)], ['hi', [...three, 'audio/webm']], ['hi', ['audio/webm', 'audio/webm', 'image/png']], ['constructor', three], ['gu', three]] as const) expect((await POST(round(code, [...types]))).status).toBe(400)
  expect(heard).not.toHaveBeenCalled()
  expect(await (await POST(round('hi', three))).json()).toEqual({ heard: ['सुना', 'सुना', 'सुना'] })
  expect(heard).toHaveBeenCalledTimes(3)
})

test('/api/rumour checks input, allows chunked requests, and streams valid text', async () => {
  const { POST } = await import('./rumour/route')
  const sendForm = (form: FormData, headers: Record<string, string> = {}) =>
    new Request('http://localhost/api', { method: 'POST', body: form, headers: { 'sec-fetch-site': 'same-origin', ...headers } })

  const badType = new FormData()
  badType.set('file', new Blob(['nope'], { type: 'text/plain' }), 'note.txt')
  expect((await POST(sendForm(badType))).status).toBe(400)
  expect((await POST(sendForm(new FormData()))).status).toBe(400)

  const big = new FormData()
  big.set('text', 'The milkman came late')
  expect((await POST(sendForm(big, { 'content-length': '2000000' }))).status).toBe(413)
  expect((await POST(sendForm(big, { 'content-length': 'abc' }))).status).toBe(413)
  expect(asked).not.toHaveBeenCalled()

  // No content-length header (chunked upload) should not be rejected with 413.
  const ok = await POST(sendForm(big))
  expect(ok.status).toBe(200)
  expect(ok.headers.get('content-type')).toContain('application/x-ndjson')
  await ok.text()
})

test('scores matches clean baseline by code and kind, and tolerates a missing clean row', async () => {
  const { share } = await import('@/lib/scores')
  const rows = [
    { model: 'bulbul:v4-flash', code: 'hi', kind: 'plain', line: 'a b', under: null, heard: 'a b' },
    { model: 'bulbul:v4-flash', code: 'ta', kind: 'plain', line: 'a b', under: 8, heard: 'a b' },
  ]
  expect(share(rows, (r) => r.under === 8)).toBeNull()
})

test('typed keeps only supported voice-test pace values', async () => {
  const { typed } = await import('@/lib/limits')
  const ask = (pace: unknown) => typed(post(JSON.stringify({ ...LINE, pace })))
  expect(await ask(0.75)).toEqual({ ...LINE, pace: 0.75 })
  expect(await ask(1)).toEqual({ ...LINE, pace: 1 })
  expect(await ask(0.1)).toEqual(LINE)
  expect(await ask('0.75')).toEqual(LINE)
  expect(await ask(undefined)).toEqual(LINE)
})
