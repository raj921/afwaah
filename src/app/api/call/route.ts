import { closed, makeLimits, perDay, refuse, visitor } from '@/lib/limits'
import { Halt, line } from '@/lib/sarvam'

/** A call lasts up to two minutes at ₹3.50 a minute, so it has a lower daily cap than the rest. */
const mayRing = makeLimits(Math.min(perDay(), 30))

/** Gives the page the address of one phone call, which works once. The key that opens it stays here. */
export async function POST(request: Request) {
  const no = closed(request)
  if (no) return refuse(...no)
  if (!process.env.VOICE_AGENT_KEY || !process.env.VOICE_AGENT || !mayRing(visitor(request), Date.now())) return refuse('busy', 429)
  try {
    return Response.json({ url: await line(request.signal) }, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    if (!(error instanceof Halt)) console.error(error)
    return refuse(error instanceof Halt ? error.stop : 'failed', 502)
  }
}
