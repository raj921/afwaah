import { makeLimits, refused, visitor } from '@/lib/limits'
import { type Stop, versus } from '@/lib/loop'
import { TONGUES } from '@/lib/story'

export const maxDuration = 60

const mayRun = makeLimits(Number(process.env.RUMOURS_PER_DAY) || 60)
const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const refuse = (stop: Stop, status: number) => answer({ stop }, status)

/** Takes one typed line and a language, and answers with how two voices did in the crowd. */
export async function POST(request: Request) {
  const no = refused(request, 2_000)
  if (no) return refuse(...no)
  const body = await request.json().catch(() => null)
  const [text, code] = [body?.text, body?.code]
  if (typeof text !== 'string' || text.trim().length < 5 || text.length > 100 || typeof code !== 'string' || !Object.hasOwn(TONGUES, code)) return refuse('unclear', 400)
  if (!mayRun(visitor(request), Date.now())) return refuse('busy', 429)
  return answer(await versus(text.trim(), code, request.signal))
}
