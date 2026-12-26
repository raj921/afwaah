import { EARS, type Repeated } from '@/lib/ears'
import { makeLimits, perDay, refuse, refused, visitor } from '@/lib/limits'
import { Halt, hear } from '@/lib/sarvam'

export const maxDuration = 60

/** Three recordings of up to six seconds are well under this. */
const LARGEST = 3_000_000
const mayRun = makeLimits(perDay())

/** Takes the visitor's recordings of one round, one for each clip in that language, and answers with what Saaras wrote down. */
export async function POST(request: Request) {
  const no = refused(request, LARGEST)
  if (no) return refuse(...no)

  const form = await request.formData().catch(() => null)
  const code = form?.get('code')
  const files = (form?.getAll('file') ?? []).filter((f) => f instanceof File && f.type.startsWith('audio/') && f.size > 0) as File[]
  if (typeof code !== 'string' || !Object.hasOwn(EARS, code) || files.length !== EARS[code].length) return refuse('unclear', 400)

  if (!mayRun(visitor(request), Date.now())) return refuse('busy', 429)

  try {
    const answer: Repeated = { heard: await Promise.all(files.map((f) => hear(f, `${code}-IN`, request.signal))) }
    return Response.json(answer, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    if (!(error instanceof Halt)) console.error(error)
    return refuse(error instanceof Halt ? error.stop : 'failed', 502)
  }
}
