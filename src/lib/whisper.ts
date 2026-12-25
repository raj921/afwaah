import type { News, Stop } from './loop'

/** Seconds the visitor may speak. */
export const LONGEST = 6

/** Records from the microphone. `level` is how loud the visitor is right now, 0 to 1, so they can see it is working. */
export async function record() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const recorder = new MediaRecorder(stream)
  const parts: Blob[] = []
  recorder.ondataavailable = (e) => parts.push(e.data)
  const ended = new Promise<Blob>((done) => { recorder.onstop = () => done(new Blob(parts, { type: recorder.mimeType })) })
  const ctx = new AudioContext()
  const meter = ctx.createAnalyser()
  meter.fftSize = 512
  ctx.createMediaStreamSource(stream).connect(meter)
  const wave = new Uint8Array(meter.fftSize)
  recorder.start()
  return {
    level() {
      meter.getByteTimeDomainData(wave)
      return Math.min(1, Math.sqrt(wave.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / wave.length) * 3)
    },
    /** Stops, lets go of the microphone, and gives back the recording. */
    stop() {
      if (recorder.state !== 'inactive') recorder.stop()
      stream.getTracks().forEach((t) => t.stop())
      void ctx.close().catch(() => {})
      return ended
    },
  }
}

/** Sends one whisper and hands back each toy's turn as it arrives. */
export async function* spread(whisper: Blob | string, signal: AbortSignal, second: boolean): AsyncGenerator<News> {
  const lost: News = { stop: 'failed' }
  try {
    const form = new FormData()
    if (typeof whisper === 'string') form.set('text', whisper)
    else form.set('voice', whisper, 'whisper')
    if (second) form.set('road', 'second')
    const r = await fetch('/api/rumour', { method: 'POST', body: form, signal })
    if (!r.ok || !r.body) {
      yield { stop: ((await r.json().catch(() => lost)) as { stop: Stop }).stop }
      return
    }
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
    let rest = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return
      const lines = (rest + value).split('\n')
      rest = lines.pop()!
      for (const line of lines) yield JSON.parse(line)
    }
  } catch {
    if (!signal.aborted) yield lost
  }
}
