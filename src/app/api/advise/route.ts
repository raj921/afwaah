import { makeLimits, perDay, refuse, typed, visitor } from '@/lib/limits'
import { COPY, type Lang } from '@/lib/story'
import { send } from '@/lib/stream'
import { advise } from '@/lib/tester'

export const maxDuration = 60
// About 40 calls to Saaras each, and the account allows 150 a minute.
const mayRun = makeLimits(perDay(), 3)

/** Takes a sentence about an app and the page's language, and streams back what the agent tries and what it advises. */
export async function POST(request: Request) {
  const ask = await typed(request, COPY)
  if (Array.isArray(ask)) return refuse(...ask)
  if (!mayRun(visitor(request), Date.now())) return refuse('busy', 429)
  return send((signal) => advise(ask.text, ask.code as Lang, signal), request)
}
