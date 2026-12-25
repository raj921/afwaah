# Afwaah

Whisper one harmless line. Six toys pass it on through a noisy crowd, each in a different Indian language, and each changes a word. By the end, a whole toy country believes something else.

![The toy country at night](docs/night.jpg)

**Track:** Beta Testers, Sarvam Year-End Hackathon.

## State

Live: [afwaah.vercel.app](https://afwaah.vercel.app)

You can whisper or type your own line, and the whole chain runs live on Sarvam. There is also a sample story that needs no key: its six lines were written by hand, spoken by Bulbul, and checked with Saaras.

In one test, "Our neighbour got a puppy" ended as "Our neighbour is kissing a purple lion".

After a live story, **What broke?** shows which words the crowd swallowed in each language, and what Saaras heard instead.

The first version was built between 22 and 24 December, before the hackathon opened, and committed here on 25 December. Work continues through the build week.

## Ten languages

Every story uses six languages, one per toy. Four of the toys speak two, so each new story takes the other road, and two stories cover all ten.

| Toy | First road | Second road |
|---|---|---|
| Palace cook | Hindi | Hindi |
| Chai stall regular | Bengali | Odia |
| Auto driver | Tamil | Malayalam |
| Colony auntie | Telugu | Gujarati |
| Radio jockey | Marathi | Punjabi |
| News anchor | Kannada | Kannada |

You can whisper your own line in any language Saaras understands. The buttons and text are in English and Hindi.

## Run it

```bash
npm install
npm run dev
```

To whisper your own line, put `SARVAM_API_KEY` in `.env`. Without it, the sample still works. The key stays on the server.

- `LIVE_RUMOUR=off` turns the live part off.
- `RUMOURS_PER_DAY` caps how many live stories a server will run in a day (60 if not set).

Checks: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

The sample recordings are in `public/voices`. `npm run voices` makes them again.

`npm run stress -- bulbul:v3 bulbul:v4-flash` speaks 24 test lines with each voice model, buries them in the same crowd, and counts the words Saaras can still make out. Add `--kinds plain` for a small run. It uses credits. Add `latest` to include Sarvam's latest TTS model, with its name in `LATEST_VOICE_MODEL` in `.env`. Finished lines are kept in `stress/results.json`, so a rerun only pays for what is missing.

## What the voices survive

Words Saaras still understood, out of what it heard with no crowd. 24 lines in 6 languages, tested on 25 December 2026:

| Voice | Crowd as loud as the voice | 4 dB louder | 8 dB louder |
|---|---|---|---|
| Bulbul v3 | 94% | 88% | 66% |
| Bulbul v4 Flash | 96% | 95% | 89% |
| Sarvam's latest TTS model | 97% | 94% | 89% |

- The latest model is no clearer than v4 Flash in noise. Tamil was its hardest language: 58% at the loudest level.
- v3 spoke with a different speaker, so part of its gap may be the speaker and not the model.
- Each language has only four lines, written by the author and not yet checked by native speakers. Every transcript is in `stress/results.json`.

## The live loop

1. **Saaras** (`saaras:v4`) turns the whisper into text, in whichever language it was spoken.
2. **Prism** (`sarvam-prism`) judges it. Lines about real people, communities or anything that could cause harm are refused, and a person's name is swapped for a job.
3. For each toy, **Sarvam-105B** (`sarvam-105b`) bends what the toy heard to suit its character, in its own language. Prism judges that too: is it safe, does it make sense, is it still about the same character, and does the voice say what the subtitle says? A toy cannot go back to a word the story already used, and the first toys must stay believable. If no new version passes, or Sarvam-105B is too busy to answer, **Sarvam Translate** (`sarvam-translate:v1`) passes the line on unchanged in the toy's language, so the story still reaches the last toy.
4. **Bulbul** (`bulbul:v4-flash`) speaks the line.
5. The recording is mixed with crowd noise, 4 to 8 decibels louder than the voice, and Saaras listens for the next toy. If too little survives, the noise drops. The slips marked "misheard" on screen are Saaras's own, not scripted.

A toy's turn takes about 1 to 3 seconds to make and 7 to play, so the story starts after about 2 seconds and then stays ahead.

Visitors' recordings and lines are not saved by this site. Each visitor gets 4 stories in 10 minutes. Counts are kept in each server's memory, so with several servers the limits are looser.

## How it works

- `src/lib/loop.ts`: the live loop. `src/lib/noise.ts`: the crowd. `src/lib/broke.ts`: which words were lost. `src/lib/limits.ts`: who may run it, and how often.
- `src/app/api/rumour/route.ts`: checks the request and streams each toy's turn as soon as it is ready.
- `src/lib/whisper.ts`: records in the browser and reads that stream.
- `src/lib/rumour.ts`: who hears the rumour and when. `arrival(person) = min over tellers of (time told + distance / speed)`, within each teller's reach.
- `src/lib/story.ts`: the toys, their languages and voices, the sample story, and all interface text in English and Hindi.
- `src/lib/voice.ts`: plays the recordings and measures their loudness, which moves the speaker's mouth and arms.
- `src/components/world`: the toy country, in plain three.js on its WebGPU renderer, with WebGL2 as the fallback.
  - `lathe.ts`, `places.ts`, `people.ts`: every shape, turned or sawn in code. No model or texture files.
  - `lac.ts`: wood grain, lacquer and the bench, written as shaders.
  - `crowd.ts`: 900 dolls. Each stores only where it stands and when it hears; the graphics card does the rest.
  - `flight.ts`, `rig.ts`: the parrot, the yarn it trails, and the camera that follows it.
  - `stage.ts`: light, contact shadows, lens blur, and the picture size that adapts to keep the motion smooth.

The country is fictional. Reach and speed are choices made for the story, not measurements or a prediction.

## Design sources

- Look: lathe-turned, lacquered wooden toys from Channapatna, Karnataka. Every model here is made in code; no toy maker's design or photo is used.
- One object on a quiet page: [Expeditione](https://expeditione.fun/). Light as the composition: [Windland](https://windland.vercel.app/).
- Rendering method: the three.js examples for [ambient occlusion](https://threejs.org/examples/#webgpu_postprocessing_ao), [depth of field](https://threejs.org/examples/#webgpu_postprocessing_dof) and [wood](https://threejs.org/examples/#webgpu_tsl_wood).
- Type: [Anek](https://github.com/EkType/Anek) by Ek Type (SIL Open Font License), one family across Indian scripts.
- Red is used only for the rumour. Marigold is used only for the main action.

## Submission

- Opens 25 December 2026, 00:00 IST. The event page ends 30 December, 00:00 IST, so submit by the night of 29 December.
- Main track is chosen at submission. The final submission form has not been published yet; details will be on the Sarvam Discord.
- "Send update" form: email used on Luma (required), name, team name, Discord username, GitHub repo, live link, demo video, Sarvam products used.
- "Add post" form: email (required), post link (required). Tag @SarvamAI and @SarvamForDevs, and add #SarvamYearEndHackathon.
- Needed: public GitHub repo, README with setup steps, live link or demo video.
