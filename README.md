# Afwaah

[![Checks](https://github.com/raj921/afwaah/actions/workflows/checks.yml/badge.svg)](https://github.com/raj921/afwaah/actions/workflows/checks.yml)

Whisper one harmless line, or show a photo. Six toys pass it on through a noisy crowd, each in a different Indian language, and each changes a word. By the end, a whole toy country believes something else.

![The toy country at night](docs/night.jpg)

**Track:** Beta Testers, Sarvam Year-End Hackathon.

## Try it in 60 seconds

- Play a 6-language rumour, whisper or upload a photo, then ring the news anchor: [afwaah.vercel.app](https://afwaah.vercel.app)
- Hear the saved Tamil `8:35` bug, speaker auditions, and 6 playable pace clips (no key needed): [afwaah.vercel.app/test](https://afwaah.vercel.app/test)
- Watch the 83-second demo in English or dubbed Hindi (Content Studio): [afwaah.vercel.app/demo](https://afwaah.vercel.app/demo)
- Read the full transcripts, caveats, and repro commands: [FEEDBACK.md](FEEDBACK.md)

## State

Live: [afwaah.vercel.app](https://afwaah.vercel.app). Demo video, 83 seconds: [in English or Hindi on the site](https://afwaah.vercel.app/demo), or on X [in English](https://x.com/RajKuma39078041/status/2136428337535029293) and [dubbed into Hindi](https://x.com/RajKuma39078041/status/2136531918216900854).

You can whisper a line, type it, or use a photo of a headline, a sign or anything else, and the whole chain runs live on Sarvam. There is also a sample story that needs no key: its six lines were written by hand, spoken by Bulbul, and checked with Saaras.

In one test, "Our neighbour got a puppy" ended as "Our neighbour is kissing a purple lion".

When a story ends, **Ring the news anchor** starts a live phone call. The anchor believes the rumour and says a parrot saw it. Tell them what was really said, and they read out a correction on air. A call lasts up to two minutes, in English or any of ten Indian languages.

After a live story, **What broke?** shows which words the crowd swallowed in each language, and what Saaras heard instead.

**[Voice test](https://afwaah.vercel.app/test)** is for anyone choosing a voice for an app that talks to people on a street or at a station. Type a line, pick one of ten languages, and Bulbul v3, v4 Flash and Sarvam's latest TTS model each say it in the same loud crowd. You can play them all, and see which words Saaras could still make out. In one test, v3's "Your auto is waiting at gate number 4" was heard as "Your auto booking number 44900", while v4 Flash got every word through.

**Test your ears**, on the same page, puts the visitor in the crowd. They hear three short lines once each, in one of six languages, and say back what they heard. Saaras had the same recordings, so the page shows both sets of words side by side. The crowd here is 10 decibels louder than the voice. At 8, Saaras caught every Hindi word and nobody could beat it. Saaras also writes down what the visitor says, so a slip there can cost them a word.

**Find a clearer speaker** then has up to six Bulbul speakers (two for Odia and Malayalam) read your line in the same four crowds. The clearest one is tested again in four new crowds, next to the speaker you started with. If it does worse there, the page tells you to keep the first one. **Play a saved test** shows a real run without a key.

**Let an agent test your app** needs only a sentence about your app. A Sarvam Cowork agent picks the language, writes three lines the app might say, runs our crowd test on each, and explains what got lost. It takes about 15 seconds.

The first version was built between 22 and 24 December, before the hackathon opened, and committed here on 25 December. Work continues through the build week.

## What we found

Full write-up with exact transcripts, caveats, and commands: [FEEDBACK.md](FEEDBACK.md).

- At +8 dB, Tamil dropped to 58% (`15/26`) on Sarvam's latest TTS model, down from 69% (`18/26`) on Bulbul v4 Flash and 50% (`13/26`) on v3. `ta/mixed` fell 28.6 points (`5/7` to `3/7`).
- On the Tamil line "Bus number 47 at 8:35", the latest model got the bus number or time wrong in two separate runs: `04:47` and `08:10` in `stress/results.json`, and `8:30` three times (`2/7`) in the playable saved test on [/test](https://afwaah.vercel.app/test). v4 Flash kept both `47` and `8:35` (`6/7`). In Hindi, the latest model flipped `47` to `43`. In Telugu, Bulbul v3 dropped to `8/25` (32%).
- In eight speaker auditions checked in four fresh crowds (`stress/auditions.json`), the starting speaker averaged 74.8%, the winner averaged 85.0%, and the winner repeated twice hit 95.2%. Two of eight winners did worse in the fresh crowds (`ta/plain`, `mr/plain`). Hindi speaker `ashok_hi_character` won `ta/numbers` (+50.0 points), reading the line in 8.00 seconds vs 4.88 to 5.68 seconds for native Tamil speakers.
- At +10 dB on the 18 Test your ears clips (`src/lib/ears.json`), Saaras caught `73/117` words (62.4%): Hindi 83%, Bengali 85%, Kannada and Marathi 63%, Telugu 61%, and Tamil `2/18` (11%).
- In a follow-up pace test on that Tamil bus line (`stress/pace.json`, four seeded crowds at +8 dB), we ran it twice (27 Dec and 28 Dec, playable clips live on [/test](https://afwaah.vercel.app/test)). Two results held in both runs: slowing the latest model to `0.65` dropped it to 25% (`7/28`), and Hindi speaker `ashok_hi_character` at normal `pace: 1.0` won both runs (82% on 27 Dec, and 4 of 4 crowds right on both `47` and `8:35` on 28 Dec, 80% literal because two crowds formatted the time as `08:35`). You can also switch between `1.0x` and `0.75x` in the live voice test.

![Tamil was the hardest to hear in a crowd](docs/voice-test.png)
![My test picked the wrong winner](docs/audition.png)

## Sarvam products

| Product | What it does here |
|---|---|
| Document AI | Copies the headline off a photo, in the language it is printed in |
| Token Factory: Gemma 4 | Says what a photo shows when it has no headline, and stands in as the storyteller when Sarvam-105B is busy |
| Token Factory: EmbeddingGemma 2 | Measures how far each toy moved the meaning, to name the biggest twist |
| Dictate | Writes down the visitor's whisper, leaving out "umm" and anything they took back |
| Sarvam-105B | Tells each toy's version of the story |
| Prism | Judges every line before anyone sees or hears it |
| Bulbul | Gives each toy its voice |
| Saaras | Listens for the next toy through the crowd |
| Sarvam Translate | Passes a line on unchanged when no new version is good enough |
| Voice Agents | Plays the news anchor in a live phone call, and decides when the visitor has put the rumour right |
| Cowork: Managed Agents | Plans and runs a voice test for a visitor's app, using our crowd test as its tool |
| Content Studio: Dubbing API | Dubs the narrator of the [demo video](https://afwaah.vercel.app/demo) into Hindi, in the same voice. Switch the page to Hindi to hear it |

The dub is made by `scripts/dub.mts`. Every other call is in `src/lib/sarvam.ts`.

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

You can whisper your own line in any language Dictate understands. The buttons and text are in English and Hindi.

## Run it

```bash
npm install
npm run dev
```

To whisper your own line, copy `.env.example` to `.env` and fill in `SARVAM_API_KEY`. Without it, the sample story and the saved voice test still work. The key stays on the server.

- `LIVE_RUMOUR=off` turns the live part off.
- `RUMOURS_PER_DAY` caps how many live stories a server will run in a day, and separately how many voice tests, auditions, ear tests and agent runs (60 of each if not set).
- `VOICE_AGENT_KEY` and `VOICE_AGENT` open the phone line to the news anchor, at most 30 calls a day on each server. The key stays on the server: the page only gets an address that works for one call. Without them, the line is always busy.
- `LATEST_VOICE_MODEL` is the name Sarvam gave you for its latest TTS model. Without it, that voice sits out, and v4 Flash auditions instead.

Checks: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. GitHub runs all four on every push.

The sample recordings are in `public/voices`. `npm run voices` makes them again.

`npm run stress -- bulbul:v3 bulbul:v4-flash` speaks 24 test lines with each voice model, buries them in the same crowd, and counts the words Saaras can still make out. Add `--kinds plain` for a small run. It uses credits. Add `latest` to include Sarvam's latest TTS model, with its name in `LATEST_VOICE_MODEL` in `.env`. Finished lines are kept in `stress/results.json`, so a rerun only pays for what is missing.

`npm run auditions` runs the page's audition on eight lines and saves `stress/auditions.json`. `npm run sample` records the saved voice test again. `npm run ears` makes the clips for Test your ears. All three use credits.

`npm run dub -- narration.wav hi-IN out` dubs a recording or video with Sarvam's Dubbing API and saves the new voice and its subtitles. It costs about ₹40 a minute. For the demo, only the narrator was dubbed: the toys keep their own languages. The Hindi captions in `public/demo/hi.vtt` also come from the dub, with product names and numbers tidied by hand.

## What the voices survive

Words Saaras still understood, out of what it heard with no crowd. 24 lines in 6 languages, tested on 25 December 2026:

| Voice | Crowd as loud as the voice | 4 dB louder | 8 dB louder |
|---|---|---|---|
| Bulbul v3 | 94% | 88% | 66% |
| Bulbul v4 Flash | 96% | 95% | 89% |
| Sarvam's latest TTS model | 97% | 94% | 89% |

- The latest model is no clearer than v4 Flash in noise. Tamil was its hardest language: 58% at the loudest level.
- v3 spoke with a different speaker, with its own pace, so part of its gap may come from that and not the model.
- Each language has only four lines, written by the author and not yet checked by native speakers. Every transcript is in `stress/results.json`.

The speaker matters too. On the eight plain and number lines in Tamil, Telugu, Marathi and Kannada, 8 dB louder, with Sarvam's latest TTS model:

| Reading | Words that got through |
|---|---|
| The speaker we started with | 75% |
| The audition's winner | 85% |
| The winner, saying it twice | 95% |

- These are averages over four crowds that played no part in picking the winner. On two of the eight lines the winner did worse than the first speaker there.
- "Twice" counts a word if either of two listens caught it.
- We first had Sarvam-105B rewrite the lines to be clearer. That did not help reliably, so it was dropped.

## The live loop

1. **Dictate** turns a whisper into text, in whichever language it was spoken. "Our neighbour, no no, our teacher got a puppy" becomes "Our teacher got a puppy". For a photo, **Document AI** looks for a headline while **Gemma 4** describes the picture. A headline of three words or more is used; otherwise the description is.
2. **Prism** (`sarvam-prism`) judges it. Lines about real people, communities or anything that could cause harm are refused, and a person's name is swapped for a job.
3. For each toy, **Sarvam-105B** (`sarvam-105b`) bends what the toy heard to suit its character, in its own language. Prism judges that too: is it safe, does it make sense, is it still about the same character, and does the voice say what the subtitle says? A toy cannot go back to a word the story already used, and the first toys must stay believable. If Sarvam-105B is too busy to answer, Gemma 4 takes the turn. If no new version passes, or both are busy, **Sarvam Translate** (`sarvam-translate:v1`) passes the line on unchanged in the toy's language, so the story still reaches the last toy.
4. **Bulbul** (`bulbul:v4-flash`) speaks the line, while **EmbeddingGemma 2** measures how far its meaning moved.
5. The recording is mixed with crowd noise, 4 to 8 decibels louder than the voice, and **Saaras** (`saaras:v4`) listens for the next toy. If too little survives, the noise drops. The slips marked "misheard" on screen are Saaras's own, not scripted.

A toy's turn takes about 1 to 3 seconds to make and 7 to play, so the story starts after about 2 seconds, or 4 with a photo, and then stays ahead.

Visitors' recordings, photos and lines are not saved by this site. A phone call is different: Sarvam records it, and we can play it back. The page says so before the call starts. A photo is made smaller in the browser first, which also removes where and when it was taken. Sarvam's Document AI [keeps uploads for 45 days](https://docs.sarvam.ai/doc-ai/resources/data-retention) by default. Each visitor gets 4 stories, 4 voice tests, 4 auditions, 4 ear tests and 4 agent runs in 10 minutes. Counts are kept in each server's memory, so with several servers the limits are looser.

## How it works

- `src/lib/loop.ts`: the live loop. `src/lib/sarvam.ts`: every call to Sarvam. `src/lib/judge.ts`: what Prism is asked. `src/lib/script.ts`: the scripts and translation rules. `src/lib/noise.ts`: the crowd. `src/lib/broke.ts`: which words were lost. `src/lib/limits.ts`: who may run it, and how often.
- `src/app/api/rumour/route.ts`: checks the request and streams each toy's turn as soon as it is ready.
- `src/lib/versus.ts`: the voice test and the audition, run by `src/app/api/test/route.ts` and `src/app/api/audition/route.ts`. `src/lib/tester.ts`: the Cowork agent, its instructions and its tool, run by `src/app/api/advise/route.ts`. The site makes the agent the first time it is needed. `src/lib/scores.ts`: turns the saved test results into the table on that page. `src/lib/ears.ts`: compares a visitor's ears with Saaras, using the recordings sent to `src/app/api/ears/route.ts`.
- `src/lib/call.ts`: the phone call. `src/app/api/call/route.ts` opens the line, and `public/microphone.js` turns the microphone into the sound Sarvam expects.
- `src/lib/whisper.ts`: records or shrinks a photo in the browser. `src/lib/stream.ts`: sends and reads the live streams.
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

## License

Released under the [MIT License](LICENSE). See [FEEDBACK.md](FEEDBACK.md) for the full Beta Tester report.
