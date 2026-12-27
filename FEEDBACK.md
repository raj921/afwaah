# Beta Tester Feedback Report — Afwaah × Sarvam

**Track:** Beta Testers, Sarvam Year-End Hackathon
**Live app & playable proof:** [afwaah.vercel.app](https://afwaah.vercel.app) · [Voice test](https://afwaah.vercel.app/test) · [Demo](https://afwaah.vercel.app/demo)
**Test artifacts:** [`stress/results.json`](stress/results.json) (288 rows, 24 lines × 3 models × 4 noise levels) · [`stress/auditions.json`](stress/auditions.json) (8 lines, 4 held-out crowds) · [`src/lib/ears.json`](src/lib/ears.json) (18 clips, +10 dB) · [`public/voices/test/sample.json`](public/voices/test/sample.json) (playable Tamil audio)

> **Scope note:** Only 4 author-written lines per language (6 languages in the stress suite) were tested, not yet reviewed by native speakers. Every score below is taken directly from the saved JSON files, and the preview TTS model is referred to as **Sarvam's latest TTS model** (its internal name stays private in `.env`).

---

## Executive Summary

| # | Issue / Finding | Severity | Product(s) | Exact Measured Metric | Repro |
|---|---|---|---|---|---|
| 1 | Tamil time/number corruption in two independent runs | **High** | Sarvam's latest TTS model + Saaras | `stress`: `47→04:47`, `8:35→08:10`; `sample.json`: `8:35→8:30` (3× loop), `2/7` (29%) vs v4 Flash `6/7` (86%) | `npm run sample` · `npm run stress -- bulbul:v3 bulbul:v4-flash latest` |
| 2 | Tamil code-mixed drop & Hindi silent digit flip | **High** | Sarvam's latest TTS model + Saaras | `ta/mixed` **−28.6pp** (`5/7`→`3/7`); `hi/numbers` **`47→43`** (`6/7` vs v4 Flash `7/7`) | `npm run stress -- bulbul:v4-flash latest` |
| 3 | Bulbul v3 Telugu collapse at +8 dB | **Medium** | Bulbul v3 (+ speaker confounder) | Telugu `8/25` (**32%**) vs v4 Flash `22/25` (88%) & latest `24/25` (96%) | `npm run stress -- bulbul:v3 bulbul:v4-flash latest` |
| 4 | Audition speaker overfitting & pace gap | **Medium** | Bulbul TTS speaker selection | 8-line mean: `74.8%` → `85.0%` → **`95.2%`** (twice); `2/8` regressed on fresh crowds; `ashok_hi_character` won `ta/numbers` (`+50.0pp`, **8.00s** vs **4.88–5.68s**) | `npm run auditions` |
| 5 | Extreme Tamil sensitivity at +10 dB crowd | **Medium** | Bulbul v4 Flash + Saaras | 18 clips total `73/117` (**62.4%**): `hi` `19/23` (83%), `bn` `17/20` (85%), **`ta` `2/18` (11%)** | `npm run ears` |
| 6 | Eval & platform integration caveats | **Low–Med** | Saaras formatting · API · Docs · Dubbing | Whitespace/time-format penalties in `broke.ts`; `od` vs BCP-47 `or`; Doc AI 45-day retention; Dubbing ₹40/min + VTT tidy | See [Finding 6](#finding-6-benchmark--integration-caveats) |

---

## Overall Stress Test (`stress/results.json`)

288 rows (`3 models × 6 languages × 4 kinds × 4 levels`), 0 duplicates, 0 missing rows, 0 empty transcripts. Pink babble crowd at `0`, `+4`, `+8 dB` louder than voice; noisy listens are scored against each model's own clean (`no crowd`) Saaras transcript using word-order matching (`src/lib/broke.ts`).

| Model | No crowd (vs input) | +0 dB | +4 dB | +8 dB |
|---|---|---|---|---|
| **Bulbul v3** | `134/161` (83%) | `151/160` (94%) | `140/160` (88%) | `106/160` (**66%**) |
| **Bulbul v4 Flash** | `133/161` (83%) | `155/161` (96%) | `153/161` (95%) | `143/161` (**89%**) |
| **Sarvam's latest TTS model** | `133/161` (83%) | `156/161` (97%) | `151/161` (94%) | `144/161` (**89%**) |

**At +8 dB by language:**

| Language | Bulbul v3 | Bulbul v4 Flash | Sarvam's latest TTS model |
|---|---|---|---|
| Hindi (`hi`) | `26/30` (87%) | `30/30` (100%) | `29/30` (97%) |
| Bengali (`bn`) | `21/27` (78%) | `26/27` (96%) | `27/27` (100%) |
| **Tamil (`ta`)** | **`13/26` (50%)** | **`18/26` (69%)** | **`15/26` (58%)** |
| **Telugu (`te`)** | **`8/25` (32%)** | `22/25` (88%) | `24/25` (96%) |
| Marathi (`mr`) | `19/27` (70%) | `24/28` (86%) | `24/28` (86%) |
| Kannada (`kn`) | `19/25` (76%) | `23/25` (92%) | `25/25` (100%) |

**At +8 dB by line kind:** `plain` (`61%` / `95%` / `98%`), `excited` (`77%` / `83%` / `90%`), `mixed` (`69%` / `96%` / `89%`), `numbers` (`61%` / `79%` / `81%`).

![Tamil was the hardest to hear in a crowd](docs/voice-test.png)

---

## Finding 1: Tamil Time/Number Corruption in Two Independent Runs

- **Severity:** High (safety/trust bug for transit, banking, and delivery apps)
- **What happened:** On the same Tamil bus announcement (`47 எண் பேருந்து காலை 8:35 மணிக்கு வரும்.` — "Bus number 47 will come at 8:35 in the morning"), **Sarvam's latest TTS model** silently corrupted the bus number and/or arrival time in **two separate runs**, while **Bulbul v4 Flash** kept both values intact in both runs:
  1. **Stress test (`stress/results.json`, +8 dB):**
     - `bulbul:v3` (`5/7`): `"47 எண் பேருந்து காலை 8:35 நிமிடம் புறப்படும்."` (kept `47` and `8:35`)
     - `bulbul:v4-flash` (`3/7` literal): `"47 என்று காலை 8 மணி 35 நிமிடம் மணிக்கு."` (kept `47` and **exact time 8:35** — lost 1 literal point only to `08:35` vs `8 மணி 35 நிமிடம்` format)
     - `latest` (`3/7`): **`"04:47 மணி நேரம் காலை 08:10 மணிக்கு மீண்டும் வரும்."`** (bus `47` → `04:47`, time `08:35` → **`08:10`**)
  2. **Saved playable test (`public/voices/test/sample.json`, +8 dB):**
     - `bulbul:v3` (`3/7`, 43%, `4.27s`): `"47 என்று ஒரு காலை 8 மணிக்குள் உங்களை என்னிடம் சந்திக்கவும்."`
     - `bulbul:v4-flash` (`6/7`, 86%, `5.76s`): `"47 எம் பேருந்து காலை 8:35 நிமிடம் மணிக்கு வரும்."` (kept `47` and `8:35`)
     - `latest` (`2/7`, 29%, `5.52s`): **`"47, 8:30, காலை 8:30, 8:30 மணி."`** (changed `08:35` → **`8:30`** and repeated it 3×)
- **Why it matters:** A listener hears a plausible-sounding wrong bus time (`8:30` or `8:10` instead of `8:35`) with no hesitation or error signal.
- **Suggestion:** Add targeted noise-augmented regression tests for Tamil digits + `HH:MM` expressions across Bulbul + Saaras before promoting the latest TTS model over `bulbul:v4-flash`.

---

## Finding 2: Tamil Overall Drop (58%), Code-Mixed Regression, and Hindi Digit Flip

On Tamil at +8 dB, `latest` dropped from `bulbul:v4-flash`'s `18/26` (**69.2%**) to `15/26` (**57.7%**; rounded **58%**), vs `bulbul:v3` at `13/26` (**50.0%**). Line-by-line breakdown:

- **`ta/mixed` (−28.6pp, sharpest `v4-flash` → `latest` drop in the dataset):**
  - `v4-flash` (`5/7`): `"என் லேப்டாப் அப்டேட் பிறகு ரொம்ப ஸ்லோவாக இருக்கு."`
  - `latest` (`3/7`): `"என் லேப்டாப் பட்டி எனக்கு ரொம்ப ஸ்லோவா இருக்குது."` (`அப்டேட்`/"update" → `பட்டி`, `பிறகு`/"after" → `எனக்கு`/"to me"). `v3` collapsed to `1/7` (14%).
- **`ta/plain` (−14.3pp):**
  - `v4-flash` (`7/7`): `"என் பக்கத்து வீட்டுக்காரன் நேற்று புதிய விசிறி வாங்கினான்."` (minor honorific shifts `வீட்டுக்காரர்→வீட்டுக்காரன்` and `வாங்கினார்→வாங்கினான்` passed `alike >= 0.7` at `0.846` and `0.800`).
  - `latest` (`6/7`): `"என் பக்கத்து வீட்டுக்காரன் புதிய விசிறி வாங்கினான்."` (dropped `நேற்று` / "yesterday").
- **`ta/excited` (all 3 models `3/5` — whitespace artifact, zero audio lost):**
  - Clean was `"அடடா, நம்ம அணி ஜெயித்து விட்டது."` (5 words); noisy `v4-flash`/`latest` wrote `"அடடா, நம்ம அணி ஜெயித்துவிட்டது."` (4 words). Because `alike("ஜெயித்து", "ஜெயித்துவிட்டது") = 0.6957 < 0.7`, both words were penalized.
- **Adjusted for pure spacing/time-format artifacts:** real intelligible Tamil at +8 dB is `v4-flash` **`21/26` (81%)** vs `latest` **`17/26` (65%)** — a **16pp gap**, wider than the literal 11.5pp.
- **Outside Tamil (sharpest additional findings at +8 dB):**
  - **`hi/numbers` (`latest`):** silent digit flip **`47` → `43`** (`6/7` = 86%, vs `v4-flash` `7/7` = 100%).
  - **`te/plain`:** `latest` **beat** `v4-flash` by **+28.6pp** (`7/7` = 100% vs `5/7` = 71%).

---

## Finding 3: Bulbul v3 Telugu Collapse at +8 dB

- **What happened:** At +8 dB, `bulbul:v3` Telugu dropped to **`8/25` (32%)** — worse than Tamil `v3` (`13/26`, 50%) — whereas `bulbul:v4-flash` held **`22/25` (88%)** and `latest` reached **`24/25` (96%)**.
- **Confounder noted:** `bulbul:v3` does not accept the named v4 speakers (`speaker()` passes `undefined`), so part of the v3 gap may come from speaker voice and pace differences rather than the acoustic model alone. (The v4 Flash vs `latest` comparison uses the exact same speaker per language.)

---

## Finding 4: Speaker Audition Overfitting & Speaking-Pace Hypothesis

From `stress/auditions.json` (8 lines: `ta/te/mr/kn` × `plain/numbers`, 4 crowds to pick the winner, 4 **new held-out** crowds to score both the starting speaker and the winner, on Sarvam's latest TTS model):

| Line | Start → Winner | Start (new) | Winner (new) | Winner twice | Δ (after − before) |
|---|---|---:|---:|---:|---:|
| `ta/plain` | `aravind_ta_suspense` → `aravind_ta_ads` | 82.1% | **67.9%** | 90.5% | **−14.3pp** |
| `ta/numbers` | `aravind_ta_suspense` → `ashok_hi_character` | 28.6% | **78.6%** | 85.7% | **+50.0pp** |
| `te/plain` | `kavitha_te_conversation` → `pooja_te_conversation` | 75.0% | 100.0% | 100.0% | +25.0pp |
| `te/numbers` | `kavitha_te_conversation` → `pooja_te_conversation` | 82.1% | 100.0% | 100.0% | +17.9pp |
| `mr/plain` | `nilesh_mr_conversation` → `mrunal_mr_narration` | 85.7% | **67.9%** | 95.2% | **−17.9pp** |
| `mr/numbers` | `nilesh_mr_conversation` → `mrunal_mr_narration` | 63.9% | 80.6% | 92.6% | +16.7pp |
| `kn/plain` | `suchitra_kn_narration` → `suchitra_kn_narration` | 89.3% | 89.3% | 97.6% | 0.0pp |
| `kn/numbers` | `suchitra_kn_narration` → `ashok_hi_character` | 91.7% | 95.8% | 100.0% | +4.2pp |
| **Mean (8 lines)** | | **74.8%** | **85.0%** | **95.2%** | **+10.2pp** |

- **By kind:** `plain` averaged **`83.0%` → `81.3%` (−1.8pp) → `95.8%`**; `numbers` averaged **`66.6%` → `88.7%` (+22.2pp) → `94.6%`**.
- **By language:** `ta` `55.4%→73.2%→88.1%`, `te` `78.6%→100.0%→100.0%`, `mr` `74.8%→74.2%→93.9%`, `kn` `90.5%→92.6%→98.8%`.
- **Two regressions on fresh crowds:** `ta/plain` (−14.3pp) and `mr/plain` (−17.9pp). An earlier 2-crowd selection run was even noisier (winners trailed the first speaker overall, documented in `src/lib/versus.ts`).
- **Cross-language winner & pace clue:** Hindi speaker `ashok_hi_character` won **both** `ta/numbers` (+50.0pp) and `kn/numbers` (+4.2pp). In the saved Tamil clip (`public/voices/test/`), `ashok_hi_character` takes **8.00s** to say the sentence vs **4.88–5.68s** for native Tamil speakers (`aravind_ta_ads` `4.96s`, `aravind_ta_suspense` `5.36s`, `vijay_ta_narration` `4.88s`, `gokul_ta_narration` `5.52s`, `suchitra_kn_narration` `5.68s`).
- **Practical takeaway for app builders:** Repeating the announcement twice beat or tied the first speaker on **8/8 lines** (`85.7%`–`100.0%`). Exposing a **speaking pace** knob (currently not passed by `src/lib/sarvam.ts`) or guidance for noisy environments would help developers test whether slower native voices match cross-lingual gains.

![My test picked the wrong winner](docs/audition.png)

---

## Finding 5: Human vs Saaras Benchmark (`src/lib/ears.json`, +10 dB Crowd)

All 18 clips (`bulbul:v4-flash`, 16 kHz mono WAV, 2.16–5.04s) are playable under `public/voices/ears/`. We had to raise noise from +8 dB to **+10 dB** because at +8 dB Saaras caught every Hindi word (leaving humans no chance to beat it).

| Language | Plain | Mixed | Excited | Total |
|---|---:|---:|---:|---:|
| Hindi (`hi`) | `7/7` | `10/10` | `2/6` | **`19/23` (83%)** |
| Bengali (`bn`) | `5/6` | `8/8` | `4/6` | **`17/20` (85%)** |
| **Tamil (`ta`)** | **`0/7`** | **`1/7`** | **`1/4`** | **`2/18` (11%)** |
| Telugu (`te`) | `3/7` | `5/7` | `3/4` | **`11/18` (61%)** |
| Marathi (`mr`) | `6/7` | `4/7` | `2/5` | **`12/19` (63%)** |
| Kannada (`kn`) | `4/7` | `7/8` | `1/4` | **`12/19` (63%)** |
| **All 6 (18 clips)** | | | | **`73/117` (62.4%)** |

On Tamil `plain` at +10 dB, Saaras transcribed `"என் பக்கத்து வீட்டுக்காரர் நேற்று புதிய விசிறி வாங்கினார்."` as `"இப்பொழுது நீங்க."` (0/7 words).

---

## Finding 6: Benchmark & Integration Caveats

To make this report fair and reproducible for Sarvam's engineering team:

1. **Scoring artifacts in `src/lib/broke.ts` (3 rows at +8 dB):**
   - Whitespace-only compound splits penalized `ta/excited` (`ஜெயித்து விட்டது` vs `ஜெயித்துவிட்டது`, −2 words for `v4-flash` and `latest`) and `mr/mixed` `latest` (`अपडेटनंतर` vs `अपडेट नंतर`, `6/7` vs `7/7`).
   - Time-format drift affected `mr/numbers`: `bulbul:v3` clean transcribed `8:35` (**7w** denominator), while `v4-flash` and `latest` clean transcribed `8 वाजून 35` (**9w** denominator), and at +8 dB both heard `08:35` (exact right time) yet lost **3/9 words (33pp)**.
   - Suggestion for Saaras: consistent time normalization (`HH:MM` vs spoken form) across clean and noisy audio would make automated WER/intelligibility evaluations far more reliable.
2. **Odia language code mismatch:** Sarvam expects `od` (`od-IN`), whereas browsers and screen readers use BCP-47 `or` (`src/lib/story.ts` maps this via `spoken()`).
3. **Preview speaker availability:** Sarvam's latest TTS model had no Odia or Malayalam speakers during testing, so `src/lib/versus.ts` uses Kannada speaker `suchitra_kn_narration` as a stand-in for `kn`, `od`, and `ml` on both v4 Flash and the latest model.
4. **Document AI data retention:** Uploads are retained for 45 days by default ([docs](https://docs.sarvam.ai/doc-ai/resources/data-retention)); Afwaah surfaces this explicitly in its UI privacy note and strips EXIF by resizing photos in the browser. A per-request opt-out/TTL header would be valuable for privacy-sensitive consumer apps.
5. **Content Studio Dubbing API:** Worked well (~₹40/min, preserved narrator timbre in `public/demo/hi.vtt`), though product names and numbers in the generated VTT required manual tidying.

---

## Reproducing Every Number

```bash
# 1. Inspect saved results without spending credits (all numbers above)
#    stress/results.json, stress/auditions.json, src/lib/ears.json, public/voices/test/sample.json

# 2. Re-run live tests (uses Sarvam API credits; set LATEST_VOICE_MODEL in .env to include the latest TTS model)
npm run stress -- bulbul:v3 bulbul:v4-flash latest
npm run auditions
npm run ears
npm run sample
```

No key required to **hear** the saved Tamil corruption bug live: open [afwaah.vercel.app/test](https://afwaah.vercel.app/test) and click **Play a saved test**.
