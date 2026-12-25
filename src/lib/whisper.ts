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

/** The longest side of a photo we send. Headlines stay readable, and the upload stays small on a phone. */
const WIDEST = 1280
/** Redraws a photo smaller. Drawing it again also leaves behind where and when it was taken. */
export async function shrink(photo: File): Promise<Blob> {
  const picture = await createImageBitmap(photo)
  const scale = Math.min(1, WIDEST / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const pen = canvas.getContext('2d')!
  // A see-through picture would turn black as a JPEG.
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return new Promise((done, fail) => canvas.toBlob((small) => (small ? done(small) : fail(new Error('The photo could not be redrawn.'))), 'image/jpeg', 0.8))
}

/** Sends one line, spoken, typed or photographed, and hands back each toy's turn as it arrives. */
export async function* spread(whisper: Blob | string, signal: AbortSignal, second: boolean): AsyncGenerator<News> {
  const lost: News = { stop: 'failed' }
  try {
    const form = new FormData()
    if (typeof whisper === 'string') form.set('text', whisper)
    else form.set('file', whisper, 'line')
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
