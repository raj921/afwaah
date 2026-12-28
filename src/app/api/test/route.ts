import { makeLimits, perDay, refuse, typed, visitor } from '@/lib/limits'
import { versus } from '@/lib/versus'

export const maxDuration = 60
const mayRun = makeLimits(perDay())

/** Takes one typed line and a language, and answers with how each voice did in the crowd. */
export async function POST(request: Request) {
  const ask = await typed(request)
  if (Array.isArray(ask)) return refuse(...ask)
  if (!mayRun(visitor(request), Date.now())) return refuse('busy', 429)
  return Response.json(await versus(ask.text, ask.code, request.signal, ask.pace), { headers: { 'cache-control': 'no-store' } })
}
