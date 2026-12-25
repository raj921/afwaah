/** Sends each item as a line of JSON as soon as it is ready. Leaving the page stops `make`, so nothing is spent on an answer nobody is waiting for. */
export function send<T>(make: (signal: AbortSignal) => AsyncGenerator<T>, request: Request) {
  const left = new AbortController()
  const items = make(AbortSignal.any([request.signal, left.signal]))
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async pull(controller) {
      const { value, done } = await items.next()
      if (done) controller.close()
      else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`))
    },
    cancel: () => left.abort(),
  })
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
}

/** Splits a stream of text into its lines, wherever the network happened to cut it. */
export async function* lines(body: ReadableStream<Uint8Array<ArrayBuffer>>) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let rest = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    const whole = (rest + value).split('\n')
    rest = whole.pop()!
    yield* whole
  }
  if (rest) yield rest
}

/** Reads what `send` sent, or the one `stop` a refused request gets instead. */
export async function* receive<T>(url: string, body: BodyInit, signal: AbortSignal): AsyncGenerator<T | { stop: 'failed' }> {
  try {
    const r = await fetch(url, { method: 'POST', body, signal })
    if (!r.ok || !r.body) {
      yield await r.json().catch(() => ({ stop: 'failed' }))
      return
    }
    for await (const line of lines(r.body)) yield JSON.parse(line)
  } catch {
    if (!signal.aborted) yield { stop: 'failed' }
  }
}
