/** Where the samples start and how many there are, in a 16-bit mono WAV file. */
export function samples(wav: Buffer) {
  for (let at = 12; at + 8 <= wav.length; ) {
    const [id, size] = [wav.toString('latin1', at, at + 4), wav.readUInt32LE(at + 4)]
    // Streamed files may claim more data than they hold.
    if (id === 'data') return { at: at + 8, count: Math.min(size, wav.length - at - 8) >> 1, rate: wav.readUInt32LE(24) }
    at += 8 + size + (size % 2)
  }
  throw new Error('That is not a WAV file with sound in it.')
}

export const loudness = (wav: Buffer) => {
  const { at, count } = samples(wav)
  let sum = 0
  for (let i = 0; i < count; i++) sum += wav.readInt16LE(at + i * 2) ** 2
  return Math.sqrt(sum / Math.max(1, count))
}

/**
 * Puts a voice in a crowd. `under` is how many decibels the voice sits below the noise. The noise is pink, like many
 * people talking at once, and swells a few times a second, at about the pace of speech, so some words survive and some do not.
 */
export function crowd(wav: Buffer, under: number, random = Math.random) {
  const { at, count, rate } = samples(wav)
  const noise = new Float64Array(count)
  let [a, b, c, power] = [0, 0, 0, 0]
  const phase = random() * 7
  for (let i = 0; i < count; i++) {
    const white = random() * 2 - 1
    a = 0.99765 * a + white * 0.099046
    b = 0.963 * b + white * 0.2965164
    c = 0.57 * c + white * 1.0526913
    noise[i] = (a + b + c + white * 0.1848) * (1 + 0.6 * Math.sin((i / rate) * Math.PI * 7.4 + phase))
    power += noise[i] ** 2
  }
  const voice = loudness(wav)
  const gain = (voice * 10 ** (under / 20)) / Math.sqrt(power / Math.max(1, count) || 1)
  // Quiet enough to hold the loudest peak: clipping would add a harshness no crowd has.
  let peak = 1
  for (let i = 0; i < count; i++) peak = Math.max(peak, Math.abs(wav.readInt16LE(at + i * 2) + noise[i] * gain))
  const fit = Math.min(1, 32000 / peak)
  const out = Buffer.from(wav)
  for (let i = 0; i < count; i++) out.writeInt16LE(Math.round((wav.readInt16LE(at + i * 2) + noise[i] * gain) * fit), at + i * 2)
  return out
}

/** The same random numbers for the same seed, so two voices can face the same crowd. */
export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
