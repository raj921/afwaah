# Afwaah beta tester feedback for Sarvam

Track: Beta Testers, Sarvam Year-End Hackathon.
Live site: [afwaah.vercel.app](https://afwaah.vercel.app), [voice test](https://afwaah.vercel.app/test), [demo](https://afwaah.vercel.app/demo).
Saved runs: [`stress/results.json`](stress/results.json) (288 rows, 24 lines, 3 models, 4 noise levels), [`stress/bus.json`](stress/bus.json) (32 recordings, 128 listens in a crowd), [`stress/auditions.json`](stress/auditions.json) (8 lines, 4 held-out crowds), [`src/lib/ears.json`](src/lib/ears.json) (18 clips, +10 dB), [`public/voices/test/sample.json`](public/voices/test/sample.json) (playable Tamil audio).

Each language has four lines, written by me and not yet checked by native speakers. The preview TTS model is called "Sarvam's latest TTS model" throughout so its internal name stays private.

## Summary

| Finding | Priority | Product | Result | Command |
| --- | --- | --- | --- | --- |
| In a loud crowd, Tamil bus times lose their minutes | High | Bulbul v4 Flash, latest TTS model, Saaras | Time right in 36 of 64 listens, bus number in 54. Said twice, the time was right in 58 | `npm run bus` |
| Tamil code-mixed drop and Hindi digit change | High | Latest TTS model, Saaras | `ta/mixed` dropped 28.6 points (`5/7` to `3/7`). `hi/numbers` heard `43` instead of `47` (`6/7` vs `7/7`) | `npm run stress -- bulbul:v4-flash latest` |
| Bulbul v3 Telugu drop at +8 dB | Medium | Bulbul v3 | Telugu `8/25` (32%) vs v4 Flash `22/25` (88%) and latest `24/25` (96%) | `npm run stress -- bulbul:v3 bulbul:v4-flash latest` |
| Speaker auditions pick winners that lose later | Medium | Bulbul speaker selection | 8-line mean: 74.8% to 85.0% to 95.2% (twice). 2 of 8 did worse on fresh crowds. `ashok_hi_character` won `ta/numbers` (+50.0 points, 8.00s vs 4.88 to 5.68s) | `npm run auditions` |
| Tamil collapses at +10 dB | Medium | Bulbul v4 Flash, Saaras | 18 clips total `73/117` (62.4%): `hi` 83%, `bn` 85%, `ta` `2/18` (11%) | `npm run ears` |
| Scoring and API quirks | Low | Saaras, API, Doc AI, Dubbing | Spacing and time-format drift in `broke.ts`, `od` vs `or`, 45-day Doc AI retention, dubbing VTT tidy | See below |

## Overall crowd test

`stress/results.json` has 288 rows (3 models, 6 languages, 4 line kinds, 4 noise levels), with no duplicates, missing rows, or empty transcripts. Crowd noise is pink babble at 0, +4, and +8 dB louder than the voice. Noisy listens are compared against what Saaras wrote for that same model with no crowd, using word-order matching in `src/lib/broke.ts`.

| Model | No crowd (vs input) | +0 dB | +4 dB | +8 dB |
| --- | --- | --- | --- | --- |
| Bulbul v3 | `134/161` (83%) | `151/160` (94%) | `140/160` (88%) | `106/160` (66%) |
| Bulbul v4 Flash | `133/161` (83%) | `155/161` (96%) | `153/161` (95%) | `143/161` (89%) |
| Sarvam's latest TTS model | `133/161` (83%) | `156/161` (97%) | `151/161` (94%) | `144/161` (89%) |

At +8 dB by language:

| Language | Bulbul v3 | Bulbul v4 Flash | Sarvam's latest TTS model |
| --- | --- | --- | --- |
| Hindi (`hi`) | `26/30` (87%) | `30/30` (100%) | `29/30` (97%) |
| Bengali (`bn`) | `21/27` (78%) | `26/27` (96%) | `27/27` (100%) |
| Tamil (`ta`) | `13/26` (50%) | `18/26` (69%) | `15/26` (58%) |
| Telugu (`te`) | `8/25` (32%) | `22/25` (88%) | `24/25` (96%) |
| Marathi (`mr`) | `19/27` (70%) | `24/28` (86%) | `24/28` (86%) |
| Kannada (`kn`) | `19/25` (76%) | `23/25` (92%) | `25/25` (100%) |

By line kind at +8 dB: plain was 61% / 95% / 98%, excited was 77% / 83% / 90%, mixed was 69% / 96% / 89%, and numbers was 61% / 79% / 81% (v3 / v4 Flash / latest).

![Tamil was the hardest to hear in a crowd](docs/voice-test.png)

## 1. In a loud crowd, the minutes get lost first

The line is `47 எண் பேருந்து காலை 8:35 மணிக்கு வரும்.` ("Bus number 47 arrives at 8:35 in the morning"). Each voice recorded it eight times with the same speaker, and Saaras listened to every recording in four crowds at +8 dB. Then we did the same with the time said twice (`... வரும். காலை 8:35 மணிக்கு.`). Everything is in [`stress/bus.json`](stress/bus.json).

| Voice | Line | Bus number right | Time right | Both right |
| --- | --- | ---: | ---: | ---: |
| Bulbul v4 Flash | Time once | 29 of 32 | 22 of 32 | 20 of 32 |
| Bulbul v4 Flash | Time twice | 30 of 32 | 29 of 32 | 27 of 32 |
| Sarvam's latest TTS model | Time once | 25 of 32 | 14 of 32 | 13 of 32 |
| Sarvam's latest TTS model | Time twice | 27 of 32 | 29 of 32 | 25 of 32 |
| Both voices | Time once | 54 of 64 | 36 of 64 | 33 of 64 |
| Both voices | Time twice | 57 of 64 | 58 of 64 | 52 of 64 |

- With no crowd, all 32 recordings came back with the right number and the right time. The voices say it correctly, and the crowd does the damage.
- The hour usually survives. 8:35 comes back as 8:05, 8:15 or 8:30, or as just 8. Those sound like normal bus times, so nobody would notice.
- A time counts as right in the "twice" rows if either mention came through.
- This does not show that one voice is better. In an earlier batch the same day, with the time said once, v4 Flash got both right 10 times out of 32 and the latest model 15. In the saved batch it was 20 and 13.
- An earlier version of this report said the latest model got this line wrong and v4 Flash did not. That came from single recordings, and this larger test does not support it.

What would help: a way to make Bulbul stress or slow down only the digits, and a confidence score on numbers from Saaras, so an app knows when to ask again. Until then, say the time twice.

## 2. Why Tamil landed at 58%, plus one Hindi digit change

At +8 dB in Tamil, the latest model fell from `bulbul:v4-flash`'s `18/26` (69.2%) to `15/26` (57.7%, rounded to 58%). Bulbul v3 got `13/26` (50.0%).

These are single recordings, and section 1 shows how much one recording can differ from the next, so treat them as examples and not as a ranking.

Here are three of the four Tamil lines at +8 dB:
- `ta/mixed` dropped 28.6 points, the biggest drop from v4 Flash to latest in the whole run. v4 Flash scored `5/7` (`"என் லேப்டாப் அப்டேட் பிறகு ரொம்ப ஸ்லோவாக இருக்கு."`). The latest model scored `3/7` (`"என் லேப்டாப் பட்டி எனக்கு ரொம்ப ஸ்லோவா இருக்குது."`), turning "update" (`அப்டேட்`) into `பட்டி` and "after" (`பிறகு`) into `எனக்கு`. v3 dropped to `1/7` (14%).
- `ta/plain` dropped 14.3 points. v4 Flash got `7/7` (`வீட்டுக்காரர்` and `வாங்கினார்` shifted endings slightly, but still scored 0.846 and 0.800 against the 0.7 threshold). The latest model got `6/7`, dropping `நேற்று` ("yesterday").
- `ta/excited` gave all three models `3/5` because of a spacing change, not lost audio. The clean transcript was `"அடடா, நம்ம அணி ஜெயித்து விட்டது."` (5 words), and the noisy listen joined the last two words into `"ஜெயித்துவிட்டது."` (4 words). That scored 0.6957 against 0.7, so both words counted as missed.

If you ignore spacing and time-format differences, Tamil at +8 dB is `21/26` (81%) for v4 Flash and `17/26` (65%) for the latest model. That is a 16-point gap, wider than the raw 11.5-point gap.

Two other lines stood out at +8 dB:
- On `hi/numbers`, the latest model turned `47` into `43` (`6/7`, 86%), while v4 Flash got `7/7` (100%).
- On `te/plain`, the latest model went the other way and beat v4 Flash by 28.6 points (`7/7` vs `5/7`).

## 3. Bulbul v3 Telugu dropped to 32% at +8 dB

In Telugu at +8 dB, `bulbul:v3` got `8/25` (32%), lower than Tamil v3 (`13/26`, 50%). Bulbul v4 Flash got `22/25` (88%) and the latest model got `24/25` (96%).

Caveat: `bulbul:v3` does not accept the named v4 speakers, so `speaker()` leaves it on its default voice. Part of the v3 gap may be speaker voice and pace, not just the model. v4 Flash and the latest model always used the same speaker per language.

## 4. Speaker auditions overfit, and pace seems to matter

`stress/auditions.json` tests eight lines (Tamil, Telugu, Marathi, Kannada; plain and numbers) on Sarvam's latest TTS model. Four crowds pick the winner, then four fresh crowds score both the starting speaker and the winner.

| Line | Start speaker to winner | Start (new) | Winner (new) | Winner twice | Change |
| --- | --- | ---: | ---: | ---: | ---: |
| `ta/plain` | `aravind_ta_suspense` to `aravind_ta_ads` | 82.1% | 67.9% | 90.5% | -14.3 |
| `ta/numbers` | `aravind_ta_suspense` to `ashok_hi_character` | 28.6% | 78.6% | 85.7% | +50.0 |
| `te/plain` | `kavitha_te_conversation` to `pooja_te_conversation` | 75.0% | 100.0% | 100.0% | +25.0 |
| `te/numbers` | `kavitha_te_conversation` to `pooja_te_conversation` | 82.1% | 100.0% | 100.0% | +17.9 |
| `mr/plain` | `nilesh_mr_conversation` to `mrunal_mr_narration` | 85.7% | 67.9% | 95.2% | -17.9 |
| `mr/numbers` | `nilesh_mr_conversation` to `mrunal_mr_narration` | 63.9% | 80.6% | 92.6% | +16.7 |
| `kn/plain` | `suchitra_kn_narration` to `suchitra_kn_narration` | 89.3% | 89.3% | 97.6% | 0.0 |
| `kn/numbers` | `suchitra_kn_narration` to `ashok_hi_character` | 91.7% | 95.8% | 100.0% | +4.2 |
| Mean (8 lines) | | 74.8% | 85.0% | 95.2% | +10.2 |

Plain lines averaged 83.0% to 81.3% (-1.8 points) to 95.8% when repeated. Number lines averaged 66.6% to 88.7% (+22.2 points) to 94.6%. By language: `ta` 55.4% / 73.2% / 88.1%, `te` 78.6% / 100.0% / 100.0%, `mr` 74.8% / 74.2% / 93.9%, `kn` 90.5% / 92.6% / 98.8%.

Two winners did worse in the fresh crowds: `ta/plain` (-14.3 points) and `mr/plain` (-17.9 points). An earlier run that only used two crowds to pick the winner was even shakier and lost to the first speaker overall (noted in `src/lib/versus.ts`).

The Hindi speaker `ashok_hi_character` won both `ta/numbers` (+50.0 points) and `kn/numbers` (+4.2 points). In the saved Tamil clips in `public/voices/test/`, Ashok takes 8.00 seconds to read the sentence. The native Tamil speakers take 4.88 to 5.68 seconds (`aravind_ta_ads` 4.96s, `aravind_ta_suspense` 5.36s, `vijay_ta_narration` 4.88s, `gokul_ta_narration` 5.52s, `suchitra_kn_narration` 5.68s).

Saying the line twice beat or tied the first speaker on all 8 lines (85.7% to 100.0%).

![My test picked the wrong winner](docs/audition.png)

## 5. Testing the pace guess directly

I ran this test twice on the same Tamil bus line (`47 எண் பேருந்து காலை 8:35 மணிக்கு வரும்.`) in four seeded crowds at +8 dB (seeds `101`, `202`, `303`, `404`). The second run (28 December) is saved in `stress/pace.json` with playable clips in `public/voices/pace/` and on [/test](https://afwaah.vercel.app/test).

| Model | Speaker | Pace | 27 Dec run | 28 Dec playable run | Length (28 Dec) |
| --- | --- | ---: | ---: | ---: | ---: |
| Bulbul v4 Flash | `aravind_ta_suspense` | 1.0 | `9/28` (32%) | `17/28` (61%) | 5.84s |
| Bulbul v4 Flash | `aravind_ta_suspense` | 0.75 | `18/28` (64%) | `17/28` (61%) | 7.55s |
| Sarvam's latest TTS model | `aravind_ta_suspense` | 1.0 | `12/28` (43%) | `10/28` (36%) | 5.12s |
| Sarvam's latest TTS model | `aravind_ta_suspense` | 0.75 | `13/28` (46%) | `19/28` (68%) | 7.66s |
| Sarvam's latest TTS model | `aravind_ta_suspense` | 0.65 | `7/28` (25%) | `7/28` (25%) | 7.24s |
| Sarvam's latest TTS model | `ashok_hi_character` | 1.0 | `23/28` (82%) | `32/40` (80%) | 7.20s |

What stayed true across both runs:
- Slowing the latest model to `0.65` broke Tamil both times: `7/28` (25%) on 27 Dec (`47` became `37-8-2023`, lost `8:35` in all four crowds) and `7/28` (25%) on 28 Dec (hallucinated `"இந்தியன் ஓவர்சீஸ்"` and `"77 பேரும்"`, lost `8:35` in all four crowds).
- `ashok_hi_character` at normal `pace: 1.0` won both runs. On 28 Dec it got both `47` and `8:35` (and every word of the sentence) right in all four crowds; its 80% literal score only lost 8 words because the clean baseline wrote `"8 மணி 35 நிமிடம்"` while two noisy crowds wrote `"08:35"`.
- A single Tamil line swings widely between generations at `1.0` and `0.75` (for instance `aravind_ta_suspense` on v4 Flash moved from 32% to 61%, and `latest` at `0.75` moved from 46% to 68%), so a single test clip is not enough to judge a voice.

`src/lib/sarvam.ts` accepts an optional `pace` parameter in `speak()`, and `/test` lets visitors toggle `1.0x` vs `0.75x` live or play all six saved 28 Dec clips without a key.

## 6. Human ears vs Saaras at +10 dB

The 18 clips in `src/lib/ears.json` are `bulbul:v4-flash`, 16 kHz mono WAV, 2.16 to 5.04 seconds, saved under `public/voices/ears/`. I pushed the crowd from +8 dB to +10 dB because at +8 dB Saaras caught every Hindi word, so no visitor could beat it.

| Language | Plain | Mixed | Excited | Total |
| --- | ---: | ---: | ---: | ---: |
| Hindi (`hi`) | `7/7` | `10/10` | `2/6` | `19/23` (83%) |
| Bengali (`bn`) | `5/6` | `8/8` | `4/6` | `17/20` (85%) |
| Tamil (`ta`) | `0/7` | `1/7` | `1/4` | `2/18` (11%) |
| Telugu (`te`) | `3/7` | `5/7` | `3/4` | `11/18` (61%) |
| Marathi (`mr`) | `6/7` | `4/7` | `2/5` | `12/19` (63%) |
| Kannada (`kn`) | `4/7` | `7/8` | `1/4` | `12/19` (63%) |
| All 6 (18 clips) | | | | `73/117` (62.4%) |

On the plain Tamil clip at +10 dB, Saaras turned `"என் பக்கத்து வீட்டுக்காரர் நேற்று புதிய விசிறி வாங்கினார்."` into `"இப்பொழுது நீங்க."` (0 of 7 words).

## 7. Scoring and API notes

A few things worth knowing when reading these numbers or integrating the APIs:

1. `src/lib/broke.ts` penalized 3 rows at +8 dB for formatting alone: `ta/excited` (`ஜெயித்து விட்டது` vs `ஜெயித்துவிட்டது`, -2 words on v4 Flash and latest) and `mr/mixed` on latest (`अपडेटनंतर` vs `अपडेट नंतर`, `6/7` vs `7/7`). In `mr/numbers`, the v3 clean baseline wrote `8:35` (7 words) while v4 Flash and latest wrote `8 वाजून 35` (9 words); at +8 dB both heard `08:35`, got the time right, and still lost 3 of 9 words (33 points). Consistent time formatting from Saaras across clean and noisy audio would make automated tests much easier to trust.
2. Sarvam uses `od` (`od-IN`) for Odia, while browsers and screen readers expect BCP-47 `or`. `src/lib/story.ts` maps between them in `spoken()`.
3. Sarvam's latest TTS model had no Odia or Malayalam speakers during testing. `src/lib/versus.ts` uses Kannada speaker `suchitra_kn_narration` for `kn`, `od`, and `ml` on both v4 Flash and the latest model.
4. Document AI keeps uploads for 45 days by default ([docs](https://docs.sarvam.ai/doc-ai/resources/data-retention)). Afwaah warns visitors and resizes photos in the browser first to strip EXIF. A per-request opt-out header would help consumer apps.
5. Content Studio's Dubbing API kept the narrator's voice well in Hindi (about ₹40/min), though product names and numbers in `public/demo/hi.vtt` needed a quick manual pass.

## Reproducing the numbers

All numbers above come from `stress/results.json`, `stress/auditions.json`, `src/lib/ears.json`, and `public/voices/test/sample.json`. To run them fresh (uses Sarvam credits; set `LATEST_VOICE_MODEL` in `.env` to include the latest TTS model):

```bash
npm run stress -- bulbul:v3 bulbul:v4-flash latest
npm run bus
npm run auditions
npm run ears
npm run sample
```

To hear the saved Tamil run without a key, open [afwaah.vercel.app/test](https://afwaah.vercel.app/test) and click Play a saved test.
