// Runs beside the page's code. It hands over the microphone as 16-bit sound at 16 kHz, 30 ms at a time.
registerProcessor('microphone', class extends AudioWorkletProcessor {
  step = sampleRate / 16000
  at = 0
  last = 0
  chunk = new Int16Array(480)
  size = 0
  process([[input]]) {
    if (!input) return true
    for (; this.at < input.length; this.at += this.step) {
      const i = Math.floor(this.at)
      const before = i ? input[i - 1] : this.last
      this.chunk[this.size++] = Math.max(-1, Math.min(1, before + (input[i] - before) * (this.at - i))) * 32767
      if (this.size === this.chunk.length) {
        this.port.postMessage(this.chunk)
        this.size = 0
      }
    }
    this.at -= input.length
    this.last = input.at(-1)
    return true
  }
})
