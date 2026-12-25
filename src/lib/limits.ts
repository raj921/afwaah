const MINUTE = 60_000
/** A run is about 14 calls to Sarvam-105B (measured over 14 stories), and the account allows 60 a minute. */
const RULES = { visitor: { runs: 4, per: 10 * MINUTE }, minute: { runs: 4, per: MINUTE }, day: { per: 24 * 60 * MINUTE } }

/**
 * Says whether one more run may start, and counts it if so.
 * shortcut: counts live in this server's memory, so several servers each keep their own; move them to a shared store if the site gets busy. Sarvam's prepaid balance is the hard stop.
 */
export function makeLimits(perDay: number) {
  let runs: { who: string; at: number }[] = []
  return (who: string, now: number) => {
    runs = runs.filter((r) => now - r.at < RULES.day.per)
    const since = (per: number, only?: string) => runs.filter((r) => now - r.at < per && (!only || r.who === only)).length
    if (runs.length >= perDay || since(RULES.minute.per) >= RULES.minute.runs || since(RULES.visitor.per, who) >= RULES.visitor.runs) return false
    runs.push({ who, at: now })
    return true
  }
}
