import type { Stop } from './sarvam'
import { TONGUES } from './story'

const MINUTE = 60_000
/** A run is about 14 calls to Sarvam-105B (measured over 14 stories), and the account allows 60 a minute. */
const RULES = { visitor: { runs: 4, per: 10 * MINUTE }, minute: { runs: 4, per: MINUTE }, day: { per: 24 * 60 * MINUTE } }

/**
 * Says whether one more run may start, and counts it if so.
 * shortcut: counts live in this server's memory, so several servers each keep their own; move them to a shared store if the site gets busy. Sarvam's prepaid balance is the hard stop.
 */
export function makeLimits(perDay: number, perMinute = RULES.minute.runs) {
  let runs: { who: string; at: number }[] = []
  return (who: string, now: number) => {
    runs = runs.filter((r) => now - r.at < RULES.day.per)
    const since = (per: number, only?: string) => runs.filter((r) => now - r.at < per && (!only || r.who === only)).length
    if (runs.length >= perDay || since(RULES.minute.per) >= perMinute || since(RULES.visitor.per, who) >= RULES.visitor.runs) return false
    runs.push({ who, at: now })
    return true
  }
}

/** Why a request may not use the live models at all, or null when it may. */
export function closed(request: Request): [Stop, number] | null {
  // The switch to turn everything live off without a new release: remove the key, or set LIVE_RUMOUR=off.
  if (!process.env.SARVAM_API_KEY || process.env.LIVE_RUMOUR === 'off') return ['busy', 503]
  // Browsers set this header themselves, so another site cannot spend our credit through its visitors.
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return ['failed', 403]
  return null
}
/** The same, for a request that brings something with it. `largest` is in bytes. */
export function refused(request: Request, largest: number): [Stop, number] | null {
  const no = closed(request)
  if (no) return no
  const raw = request.headers.get('content-length')
  if (raw === null) return null
  const size = Number(raw)
  return Number.isNaN(size) || size < 0 || size > largest ? ['unclear', 413] : null
}
export const visitor = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'

/** Reads what a visitor typed and a language from a request, or says why not. `languages` holds the codes it may be. */
export async function typed(request: Request, languages: object = TONGUES): Promise<{ text: string; code: string; pace?: number } | [Stop, number]> {
  const no = refused(request, 2_000)
  if (no) return no
  const body = await request.json().catch(() => null)
  const [text, code, pace] = [body?.text, body?.code, body?.pace]
  if (typeof text !== 'string' || text.trim().length < 5 || text.length > 100 || typeof code !== 'string' || !Object.hasOwn(languages, code)) return ['unclear', 400]
  const safePace = pace === 0.75 || pace === 1 ? pace : undefined
  return { text: text.trim(), code, ...(safePace === undefined ? {} : { pace: safePace }) }
}
export const refuse = (stop: Stop, status: number) => Response.json({ stop }, { status, headers: { 'cache-control': 'no-store' } })
/** One server's daily cap for each of the live features. */
export const perDay = () => Number(process.env.RUMOURS_PER_DAY) || 60
