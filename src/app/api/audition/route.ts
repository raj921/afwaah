import { makeLimits, perDay, refuse, typed, visitor } from '@/lib/limits'
import { send } from '@/lib/stream'
import { audition } from '@/lib/versus'

export const maxDuration = 60
const mayRun = makeLimits(perDay(), 3)

/** Takes one typed line and a language, and streams back each speaker's audition as soon as it is over. */
export async function POST(request: Request) {
  const ask = await typed(request)
  if (Array.isArray(ask)) return refuse(...ask)
  if (!mayRun(visitor(request), Date.now())) return refuse('busy', 429)
  return send((signal) => audition(ask.text, ask.code, signal), request)
}
