/** Plays Sarvam's clips and reports how loud the voice is right now, so the toys can move with it. */
export function makeVoice() {
  let audio: { ctx: AudioContext; gain: GainNode; meter: AnalyserNode } | null = null
  let now: AudioBufferSourceNode | null = null
  /** Pieces of a phone call that are waiting to play, and when the last of them ends. */
  const queue = new Set<AudioBufferSourceNode>()
  let end = 0
  let turn = 0
  let quiet = false
  const wave = new Uint8Array(512)
  const clips = new Map<string, Promise<ArrayBuffer>>()
  const load = (url: string) => {
    if (!clips.has(url)) clips.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`the clip answered ${r.status}`)))))
    return clips.get(url)!
  }
  const hush = () => {
    turn++
    now?.stop()
    now = null
    queue.forEach((piece) => piece.stop())
    queue.clear()
    end = 0
  }

  return {
    /** Browsers only allow sound after a click, so call this from one. */
    wake() {
      if (!audio) {
        const ctx = new AudioContext()
        const [gain, meter] = [ctx.createGain(), ctx.createAnalyser()]
        meter.fftSize = 512
        gain.gain.value = quiet ? 0 : 1
        meter.connect(gain).connect(ctx.destination)
        audio = { ctx, gain, meter }
      }
      void audio.ctx.resume()
    },
    /** Resolves when the clip is over: true if it played to its end, false if it could not play or was cut off. */
    async say(url: string): Promise<boolean> {
      hush()
      const mine = turn
      if (!audio) return false
      try {
        // decodeAudioData empties the buffer it is given, so it gets a copy.
        const sound = await audio.ctx.decodeAudioData((await load(url)).slice(0))
        if (mine !== turn) return false
        const clip = (now = audio.ctx.createBufferSource())
        clip.buffer = sound
        clip.connect(audio.meter)
        clip.start()
        await new Promise((over) => { clip.onended = over })
        return mine === turn
      } catch (error) {
        clips.delete(url)
        console.warn('A voice clip did not play; the story carries on in text.', error)
        return false
      }
    },
    /** Plays the next piece of a phone call straight after the one before it. */
    follow(pcm: Int16Array, rate: number) {
      if (!audio) return
      const sound = audio.ctx.createBuffer(1, pcm.length, rate)
      sound.copyToChannel(Float32Array.from(pcm, (v) => v / 32768), 0)
      const piece = audio.ctx.createBufferSource()
      piece.buffer = sound
      piece.connect(audio.meter)
      piece.onended = () => queue.delete(piece)
      queue.add(piece)
      end = Math.max(end, audio.ctx.currentTime)
      piece.start(end)
      end += sound.duration
    },
    hush,
    mute(on: boolean) {
      quiet = on
      if (audio) audio.gain.gain.value = on ? 0 : 1
      return on
    },
    /** 0 is silence, 1 is as loud as speech gets. Measured before the mute, so the toys still move with the sound off. */
    level() {
      if (!audio || !(now || queue.size)) return 0
      audio.meter.getByteTimeDomainData(wave)
      return Math.min(1, Math.sqrt(wave.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / wave.length) * 5)
    },
  }
}
export type Voice = ReturnType<typeof makeVoice>
