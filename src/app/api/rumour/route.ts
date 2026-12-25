import { makeLimits, perDay, refuse, refused, visitor } from '@/lib/limits'
import { chain } from '@/lib/loop'
import { send } from '@/lib/stream'

export const maxDuration = 60

/** Six seconds of recorded speech, or a photo the page has already made smaller, is well under this. */
const LARGEST = 1_000_000
const mayRun = makeLimits(perDay())

/** Takes one line, as a recording, a photo or text, and streams back each toy's turn as a line of JSON. */
export async function POST(request: Request) {
  const no = refused(request, LARGEST)
  if (no) return refuse(...no)

  const form = await request.formData().catch(() => null)
  const [file, text] = [form?.get('file'), form?.get('text')]
  const sent = file instanceof File && (file.type.startsWith('audio/') || file.type === 'image/jpeg') && file.size > 0
  if (!sent && !(typeof text === 'string' && text.trim())) return refuse('unclear', 400)

  if (!mayRun(visitor(request), Date.now())) return refuse('busy', 429)

  return send((signal) => chain(sent ? file : (text as string).trim(), signal, form?.get('road') === 'second'), request)
}
