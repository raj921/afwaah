import type { Stop } from './sarvam'
import type { Voice } from './voice'

const RATE = 16_000
/** What Sarvam's agent calls the two people on the line. */
export type Said = { role: 'bot' | 'user'; text: string }
export type Story = { rumour: string; truth: string; hello: string; language: string }

/**
 * Adds the newest words to a call's captions. When a visitor carries on after a pause, Sarvam sends the whole sentence again,
 * so the unfinished half goes, along with the answer it cut off.
 */
export function caption(all: Said[], next: Said): Said[] {
  const before = all.findLastIndex((s) => s.role === next.role)
  const half = next.role === 'user' && before >= 0 && next.text.startsWith(all[before].text.replace(/[\s.,?!।]+$/, ''))
  return [...(half ? all.slice(0, before) : all), next]
}

const toBase64 = (pcm: Int16Array<ArrayBuffer>) => btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)))
const fromBase64 = (text: string) => new Int16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer)

/**
 * Rings the news anchor and stays on the line until someone hangs up. Says why when there was no call.
 * Sarvam's own browser kit brings a second copy of Node and an audio package with a known security hole, so this talks to the line directly.
 */
export async function ring(story: Story, voice: Voice, signal: AbortSignal, onSaid: (said: Said) => void, onOpen: () => void): Promise<Stop | 'nomic' | null> {
  const mic = await navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch(() => null)
  if (!mic) return 'nomic'
  const ctx = new AudioContext()
  try {
    await ctx.audioWorklet.addModule('/microphone.js')
    // The line is asked for last, because an unused one still counts as a call in progress.
    signal.throwIfAborted()
    const { url, stop } = await (await fetch('/api/call', { method: 'POST', signal })).json()
    if (!url) return stop ?? 'failed'
    const ears = new AudioWorkletNode(ctx, 'microphone')
    ctx.createMediaStreamSource(mic).connect(ears)
    return await new Promise((done) => {
      const line = new WebSocket(url)
      let open = false
      const send = (type: string, rest: object = {}) => {
        if (line.readyState === WebSocket.OPEN) line.send(JSON.stringify({ type, origin: 'client', timestamp: Date.now() / 1000, ...rest }))
      }
      line.onopen = () => {
        send('client.action.interaction_start', { agent_variables: { rumour: story.rumour, truth: story.truth }, initial_language_name: story.language, initial_bot_message: story.hello })
        ears.port.onmessage = ({ data }) => send('client.media.audio_chunk', { audio_base64: toBase64(data), format: 'audio/wav', sample_rate: RATE })
      }
      line.onmessage = ({ data }) => {
        let news
        try {
          news = JSON.parse(data)
        } catch {
          return
        }
        if (news.type === 'server.system.ping') send('client.system.pong')
        // Its label says 8 kHz, but the sound comes at the rate we asked for.
        else if (news.type === 'server.media.audio_chunk' && news.audio_base64) voice.follow(fromBase64(news.audio_base64), RATE)
        else if (news.type === 'server.event.user_interrupt') voice.hush()
        else if (news.type === 'server.event.transcription' && news.content?.trim()) onSaid({ role: news.role, text: news.content.trim() })
        else if (news.type === 'server.action.interaction_end') line.close()
        else if (news.type === 'server.action.interaction_connected') {
          open = true
          onOpen()
        }
      }
      line.onclose = () => done(open || signal.aborted ? null : 'failed')
      signal.addEventListener('abort', () => { voice.hush(); line.close() })
      if (signal.aborted) line.close()
    })
  } catch (error) {
    if (signal.aborted) return null
    console.warn('The call did not go through.', error)
    return 'failed'
  } finally {
    mic.getTracks().forEach((t) => t.stop())
    void ctx.close()
  }
}
