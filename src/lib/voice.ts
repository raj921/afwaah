/** Plays Sarvam's clips and reports how loud the voice is right now, so the toys can move with it. */
export function makeVoice() {
  let audio: { ctx: AudioContext; gain: GainNode; meter: AnalyserNode } | null = null
  let now: AudioBufferSourceNode | null = null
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
    async say(url: string) {
      hush()
      const mine = turn
      if (!audio) return
      try {
        // decodeAudioData empties the buffer it is given, so it gets a copy.
        const sound = await audio.ctx.decodeAudioData((await load(url)).slice(0))
        if (mine !== turn) return
        now = audio.ctx.createBufferSource()
        now.buffer = sound
        now.connect(audio.meter)
        now.start()
      } catch (error) {
        clips.delete(url)
        console.warn('A voice clip did not play; the story carries on in text.', error)
      }
    },
    hush,
    mute(on: boolean) {
      quiet = on
      if (audio) audio.gain.gain.value = on ? 0 : 1
      return on
    },
    /** 0 is silence, 1 is as loud as speech gets. Measured before the mute, so the toys still move with the sound off. */
    level() {
      if (!audio || !now) return 0
      audio.meter.getByteTimeDomainData(wave)
      return Math.min(1, Math.sqrt(wave.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / wave.length) * 5)
    },
  }
}
