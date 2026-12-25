import { makeLimits } from '@/lib/limits'
import { chain, type Stop } from '@/lib/loop'

export const maxDuration = 60

/** Six seconds of recorded speech, or a photo the page has already made smaller, is well under this. */
const LARGEST = 1_000_000
const mayRun = makeLimits(Number(process.env.RUMOURS_PER_DAY) || 60)
const refuse = (stop: Stop, status: number) => Response.json({ stop }, { status })

/** Takes one line, as a recording, a photo or text, and streams back each toy's turn as a line of JSON. */
export async function POST(request: Request) {
  // The switch to turn the live loop off without a new release: remove the key, or set LIVE_RUMOUR=off.
  if (!process.env.SARVAM_API_KEY || process.env.LIVE_RUMOUR === 'off') return refuse('busy', 503)
  // Browsers set this header themselves, so another site cannot spend our credit through its visitors.
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return refuse('failed', 403)
  const size = Number(request.headers.get('content-length'))
  if (!size || size > LARGEST) return refuse('unclear', 413)

  const form = await request.formData().catch(() => null)
  const [file, text] = [form?.get('file'), form?.get('text')]
  const sent = file instanceof File && (file.type.startsWith('audio/') || file.type === 'image/jpeg') && file.size > 0
  if (!sent && !(typeof text === 'string' && text.trim())) return refuse('unclear', 400)

  const who = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  if (!mayRun(who, Date.now())) return refuse('busy', 429)

  // Leaving the page stops the chain, so nothing is spent on a story nobody is watching.
  const left = new AbortController()
  const news = chain(sent ? file : (text as string).trim(), AbortSignal.any([request.signal, left.signal]), form?.get('road') === 'second')
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async pull(controller) {
      const { value, done } = await news.next()
      if (done) controller.close()
      else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`))
    },
    cancel: () => left.abort(),
  })
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
}
