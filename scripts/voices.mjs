// Speaks the six lines with Sarvam Bulbul, then has Sarvam Saaras listen back, so a wrong clip is caught before it ships.
// Run: npm run voices
import { writeFile } from 'node:fs/promises'
import { STORY } from '../src/lib/story.ts'

const key = process.env.SARVAM_API_KEY
if (!key) throw new Error('Add SARVAM_API_KEY to .env first.')
const call = async (path, init) => {
  const r = await fetch(`https://api.sarvam.ai/${path}`, { ...init, headers: { 'api-subscription-key': key, ...init.headers }, signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`${path} answered ${r.status}: ${(await r.text()).slice(0, 300)}`)
  return r.json()
}

const heard = await Promise.all(STORY.map(async ({ code, voice, line }) => {
  const { audios } = await call('text-to-speech', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: line, language_code: `${code}-IN`, model: 'bulbul:v4-flash', speaker: voice, output_audio_codec: 'mp3' }),
  })
  const mp3 = Buffer.from(audios[0], 'base64')
  await writeFile(new URL(`../public/voices/${code}.mp3`, import.meta.url), mp3)
  const form = new FormData()
  form.set('file', new Blob([mp3], { type: 'audio/mpeg' }), `${code}.mp3`)
  form.set('model', 'saaras:v4')
  form.set('language_code', `${code}-IN`)
  const { transcript } = await call('speech-to-text', { method: 'POST', body: form })
  return { code, voice, wrote: line, heard: transcript }
}))
console.table(heard)
