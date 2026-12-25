// Dubs a recording or video with Sarvam's Dubbing API, the one behind Content Studio, and saves the new voice and its subtitles.
// npm run dub -- narration.wav hi-IN out
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const [media, language, folder, register = 'common-indic'] = process.argv.slice(2)
if (!folder) throw new Error('Say which file, which language and where to save: npm run dub -- narration.wav hi-IN out')
const WANTED = ['audio_vocals', 'srt']
const key = { 'api-subscription-key': process.env.SARVAM_API_KEY! }

async function jobs(path: string, body?: object) {
  const r = await fetch(`https://api.sarvam.ai/dubbing/jobs${path}`, { method: body ? 'POST' : 'GET', headers: { ...key, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })
  if (!r.ok) throw new Error(`Dubbing answered ${r.status}: ${(await r.text()).slice(0, 300)}`)
  return (await r.json()).data
}
async function until<T>(ready: () => Promise<T | undefined | false>): Promise<T> {
  for (let asked = 0; asked < 90; asked++) {
    const found = await ready()
    if (found) return found
    await new Promise((done) => setTimeout(done, 10_000))
  }
  throw new Error('Not finished after 15 minutes. The job is still in Content Studio.')
}

const { job_id, upload_url } = await jobs('', { src_lang: 'en-IN', target_langs: [language], export_options: WANTED, voice_cloning: true, num_speakers: 1, register, disable_watermark: true, job_name: basename(media) })
console.log(`job ${job_id}`)
// The address is signed, so the key must not go with it.
const sent = await fetch(upload_url, { method: 'PUT', headers: { 'content-type': media.endsWith('.mp4') ? 'video/mp4' : 'audio/wav', 'x-ms-blob-type': 'BlockBlob' }, body: readFileSync(media) })
if (!sent.ok) throw new Error(`The upload answered ${sent.status}`)
await jobs(`/${job_id}/start`, {})

let last = ''
await until(async () => {
  const { status, current_step_label, error_message } = await jobs(`/${job_id}/live-status`)
  if (current_step_label !== last) console.log(status, (last = current_step_label))
  if (status === 'failed') throw new Error(error_message ?? 'The dub failed.')
  return status === 'completed' || status === 'partial_failure'
})
// A finished dub may still be writing its files.
const files = await until(async () => {
  const { exports } = await jobs(`/${job_id}/export-status?limit=100`)
  return exports.filter((e: { status: string }) => e.status === 'completed').length >= WANTED.length && exports
})
mkdirSync(folder, { recursive: true })
for (const { export_type, download_url } of files) {
  const file = `${folder}/${language}.${export_type === 'srt' ? 'srt' : 'wav'}`
  writeFileSync(file, Buffer.from(await (await fetch(download_url)).arrayBuffer()))
  console.log(file)
}
