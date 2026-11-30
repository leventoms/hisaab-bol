# Hisaab Bol · हिसाब बोल

A voice-first wage ledger for daily-wage workers in India who cannot comfortably read or write. Say what you worked, what was promised, and what you received in Hindi or Hinglish. Hear the figures back, say **haan**, and ask for an employer's balance later. The app records figures; it offers no legal or financial advice and is not legal proof of wages.

## Run it

```sh
docker compose up
```

Open **http://localhost:3000 in Chrome**. Docker Desktop/the Docker engine must be running. No `.env`, API key, database, frontend build, or account is required. The first image build downloads Node and Express; the served UI has no CDN, remote font, or external script dependency.

Alternative local development (Node 20 or later):

```sh
npm ci
npm start
```

## Environment variables

**No key is needed.** The rule parser, confirmation flow and ledger work without any environment variables.

| Variable | Required | Default / purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | No | Empty; enables the optional server-side fallback when supplied |
| `LLM_MODEL` | No | `claude-sonnet-5-5`; must be available to the supplied account |

The footer reports `LLM: on/off` based on key configuration, not a successful model request. Optional fallback only runs for incomplete, conflicting or low-confidence work entries. A timeout, invalid response or unavailable model leaves the rule-based flow intact. Keys never go to the browser. With the fallback enabled, ambiguous transcript text is sent to Anthropic through the server. No live paid API request was used in verification.

## Try it in 60 seconds

Start with the fictional demo balance of **₹1,200**. History → **डेमो वापस लाएँ** restores it if needed; this removes entries you added.

1. Tap the large microphone button. Say: **“Aaj 8 ghante kaam kiya, 650 rupaye milne the, Sharma ji ne 400 diye.”**
2. Listen to the read-back. Say **“haan”**. The balance is now **₹1,450**, across **6 distinct work dates**.
3. Tap the mic: **“Sharma ji ka kitna baaki hai?”**
4. Tap the mic: **“Sharma ji ne 500 diye.”** Confirm **“haan”**. The balance becomes **₹950**.
5. Tap the mic: **“Sabka hisaab.”**

To try a correction, start another work entry using the first sentence, then say **“nahi, 450 diye”** during confirmation. The app reads the corrected entry back and still waits for **haan**. A bare **nahi** asks which field is wrong. Missing fields are requested one at a time: employer, hours, promised, received.

**Typed fallback:** open “लिखकर बताइए / Type instead”. Submit the same sentences, including `haan` and `nahi`, or use the large confirmation buttons. This is a fallback for blocked microphones and demo safety; voice is the primary interface. Typed turns show the read-back as text and do not start the microphone automatically.

## Employers

Hisaab Bol keeps **one ledger per browser; no accounts or sync**. Each employer has a profile ID. Open **मालिक / Employers** to add a profile, dictate or type its name, and optionally set a site and daily rate. Employers are listed by outstanding balance. Open a card for the last entries, unsettled work days, and profile actions.

If two employers share a name, say the site or tap its button before confirming the entry. Profiles without sites have numbered choices and show their last work date. Confirming a close spelling adds it as an alias. For a new name, confirm the profile, then give a site or say **chhodo**. A saved daily rate supplies a missing promised amount and is announced during read-back. You can correct it before saving the entry.

Archive hides a profile from matching, the Employers tab, and Home totals. Its entries stay in History. Merge asks for confirmation before moving the source entries and aliases to the chosen destination. This action is permanent. Renaming a profile preserves its prior name as an alias.

## How it works

SpeechRecognition (`hi-IN`) → normalize both scripts and Hindi number words → classify and extract fields → resolve employer / ask missing fields → speak read-back → explicit yes → localStorage → balances and History.

- `numbers.js`, `parser.js`, `names.js`, `ledger.js`: DOM-free ES modules with deterministic tests.
- `flow.js`: confirmation state machine shared by typed and voice input.
- `speech.js`: TTS at 0.85 rate, auto-listen after utterance end, volume meter and error callbacks.
- `app.js`: screen rendering and browser integration. `strings.js`: UI and spoken strings.
- `server.js`: Express static server, `GET /api/health`, `POST /api/parse`. `llm.js`: optional validated fallback.

Balances equal promised minus received, minus later payments. Negative employer balances are shown as **advance**, never as worker debt. The total sums positive balances across active profiles. Unsettled work-day counts reset whenever the running balance reaches zero or below. “Last week” means the previous seven days including today; dates use the device's local calendar.

## Dependencies and limits

- Chrome/Edge and internet are needed for browser speech recognition. Chrome sends audio to Google's servers; vendor service availability varies. `http://localhost` works without HTTPS. A phone accessing a computer's LAN IP generally needs HTTPS instead.
- Hindi speech synthesis depends on voices installed on the device. If unavailable, the app uses an available voice and shows a warning with large text. Device audio and live ASR still need a human check before recording.
- Profiles and entries are stored under `hisaabbol.v2`. On first upgrade, the app links existing entries to profile IDs, merges equivalent legacy spellings, and leaves `hisaabbol.v1` untouched as a local backup. Clearing browser data, changing browser/profile/device or using private browsing can lose records. There is no account, authentication, sync, server database or off-device backup. Storage failure falls back to memory with a warning.
- Rules cover common Hindi/Hinglish phrases, not all Hindi. Employer matching is approximate and asks about uncertain matches. Work dates are today; backdating and arbitrary date-range queries are not implemented. Day questions currently use the rolling seven-day window.
- Zero recognition confidence means unknown, not low. Values strictly between 0 and 0.6 trigger retry. Eight seconds of silence prompts once; a second silent window ends the turn without saving. Two unclear attempts at a numeric step reveal common amounts and a custom stepper.
- All five seeded records are fictional. There is no claim that an employer agrees with the figures, that a debt is legally enforceable, or that any wages have been recovered.

## Tests and verification

```sh
npm test
```

Node's built-in test runner covers all 0–100 numbers in both scripts, fractions, parsing traps, matching, ledger maths, explicit confirmation and mocked speech/LLM failures. Browser checks exercised the typed workflow, persistence, simulated voice turns, denied mic, and recovery controls. These simulated voice checks do **not** establish real recognition accuracy. See [the verification checklist](docs/QA.md).

**Container verification remains pending:** Compose configuration validates, but this Codex session was denied access to Docker Desktop's engine pipe. A fresh-copy `docker compose up` and live Chrome voice run must be completed before submission.

## Built with Wispr Flow

**AUTHOR PLACEHOLDER — Adittya:** describe truthfully how you used Wispr Flow while designing, coding or preparing this submission. Do not imply the runtime uses Wispr Flow; this prototype uses browser speech APIs. Replace this paragraph only with your actual experience.

## Not implemented

WhatsApp voice notes; missed-call/IVR access; additional languages; shared employer ledger copy. These are roadmap proposals, not current functionality.

## Submission material

- [Deck content, 10 slides](docs/DECK.md), with source links and a real app screenshot.
- [2–3 minute video script](docs/VIDEO_SCRIPT.md), including an honest typed-fallback plan.
- Adittya: **please proofread `public/js/strings.js` before recording**. You own the final slides, video recording/upload, public GitHub push, Wispr Flow paragraph, and submission before **30 November, 11:59 PM**.
