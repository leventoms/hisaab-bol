# Hisaab Bol · हिसाब बोल

A voice-first wage ledger for daily-wage workers in India who cannot comfortably read or write. Say what you worked, what was promised, and what you received in Hindi or Hinglish. Hear the figures back, say **haan**, and ask for an employer's balance later. The app records figures; it offers no legal or financial advice and is not legal proof of wages.

## Submission

- [Idea deck (PDF)](docs/Hisaab-Bol.pdf) — problem, solution, addressable market, dependencies and proposed rollout.
- [Hinglish recording script (PDF)](docs/Hisaab-Bol-Recording-Pitch.pdf) — one-page presenter copy with screen cues and timed mic commands. Target 2 minutes 15 seconds.

## How I used Wispr Flow

I used Wispr Flow desktop dictation during development to try a real Hinglish question in Hisaab Bol’s **लिखकर बताइए** field. I dictated “Sharma ji ke yahan kitna balance hai?” while Sharma ji’s balance was visible on Home. The app said it couldn’t find his record, and I heard no answer. I reported both problems. That question became a regression test for employer lookup, and submitting dictated text now triggers spoken read-back. Hisaab Bol’s own mic and speaker use the browser’s speech APIs. [Balance-question regression test](test/hinglish.test.js)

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

## Deploy with HTTPS

On Render, choose **New → Blueprint**, connect this repository, choose the branch containing `render.yaml`, review the free web service and deploy. Render builds the root Dockerfile and checks `/api/health`. The prototype needs no secrets or persistent disk. A sleeping free instance can take time to respond on the first visit. [Render Blueprint reference](https://render.com/docs/blueprint-spec) · [Free service limits](https://render.com/docs/free)

Open the assigned HTTPS URL in Chrome. Check that `/api/health` returns `{"ok":true,"llm":false}` with the optional key unset. Ledger entries belong to the browser and site where they were recorded. A deployed URL starts its own ledger.

For another Docker host, use the root Dockerfile, let the host supply `PORT`, and point its health check to `/api/health`.

## Environment variables

**No key is needed.** The rule parser, confirmation flow and ledger work without any environment variables.

| Variable | Required | Default / purpose |
| --- | --- | --- |
| `PORT` | No | HTTP listening port for Node or a hosted container. Defaults to 3000. |
| `HOST_PORT` | No | Published port for local Compose. Defaults to 3000. |
| `ANTHROPIC_API_KEY` | No | Empty; enables the optional server-side fallback when supplied |
| `LLM_MODEL` | No | `claude-sonnet-5-5`; must be available to the supplied account |

The footer reports `LLM: on/off` based on key configuration, not a successful model request. Optional fallback only runs for incomplete, conflicting or low-confidence work entries. A timeout, invalid response or unavailable model leaves the rule-based flow intact. Keys never go to the browser. With the fallback enabled, ambiguous transcript text is sent to Anthropic through the server. No live paid API request was used in verification.

## Try it in 60 seconds

Tap the microphone once and ask in Hindi, English or Hinglish. After each reply the app listens again, including after saving an entry, answering a question or waiting through silence. Say **बस**, **bas ho gaya** or **stop listening**, or tap the active microphone to end the conversation. Ending discards an unconfirmed entry. The app uses the words in each transcript to choose the reply language. Hindi and Hinglish use the Hindi recognition hint, and a detected English turn sets the next microphone turn to Indian English. Typed and desktop-dictated input follow the same rules. Try “Aaj eight hours kaam kiya, six hundred fifty rupees promised the, Sharma ji ne four hundred pay kiye.” To correct the amount received, say “No, four hundred fifty received”. Say “haan save kar do” to save. Short confirmations, amounts and names keep the current conversation language.

Start with the fictional demo balance of **₹1,200**. History → **डेमो वापस लाएँ** restores it if needed; this removes entries you added.

1. Tap the large microphone button. Say: **“Aaj 8 ghante kaam kiya, 650 rupaye milne the, Sharma ji ne 400 diye.”**
2. Listen to the read-back. Say **“haan”**. The balance is now **₹1,450**, including the new **₹250** shortfall.
3. Ask **“Sharma ji ka kitna baaki hai?”**
4. Say **“Sharma ji ne 500 diye.”** Confirm **“haan”**. The balance becomes **₹950**.
5. Say **“Sabka hisaab.”**

To try a correction, start another work entry using the first sentence, then say **“nahi, 450 diye”** during confirmation. The app reads the corrected entry back and still waits for **haan**. A bare **nahi** asks which field is wrong. Missing fields are requested one at a time: employer, hours, promised, received.

**Typed fallback:** open “लिखकर बताइए / Type instead”. Submit the same sentences, including `haan` and `nahi`, or use the large confirmation buttons. This is a fallback for blocked microphones and demo safety; voice is the primary interface. Submitting typed or dictated text shows the reply and reads it aloud using an available browser voice. Use **Hear again** to replay it. The app microphone starts only when you tap it.

### Checking what the microphone heard

Open `/?debug=1` and tap the microphone. Below the Home panels, Voice diagnostics keeps the eight most recent turns until you reload. Each microphone turn shows the raw first guess, the alternatives and confidence Chrome returned for each phrase, the selected transcript, and the rule parser’s fields. A text-field submission shows its submitted text. The diagnostic entry includes the detected reply language, voice name, language and playback status. On the next microphone turn, `playbackEndToListenMs` measures the time from playback ending to Chrome reporting that it started listening.

[Five Chrome recordings and their diagnostic traces](docs/VOICE_CHECK.md) show examples from the Docker build.

Try a balance question, a payment, and a work entry with a short pause between the promised and paid amounts. The microphone allows about 1.5 seconds for another phrase. For ledger dictation the app favors alternatives that fill more unambiguous fields. Confirmation uses Chrome’s first guess. The same system voice reads subsequent replies even when their language changes. In diagnostics, choose **Read-aloud voice** to test another installed Hindi or English voice, then tap **Hear again**.

## Using the three screens

On Home, the balance and latest saved entry sit beside the microphone on desktop and stack on phones. A typed entry brings the reply into view and shows a confirmation card when figures are ready to review. Employers shows the worksite and amount owed on each card. History groups dated entries by employer. Use the bottom navigation on phones or the header navigation on desktop.

## Employers

Hisaab Bol keeps **one ledger per browser; no accounts or sync**. Each employer has a profile ID. Open **मालिक / Employers** to add a profile, dictate or type its name, and optionally set a site and daily rate. Employers are listed by outstanding balance. Open a card for the last entries, unsettled work days, and profile actions.

If two employers share a name, say the site or tap its button before confirming the entry. Profiles without sites have numbered choices and show their last work date. Confirming a close spelling adds it as an alias. For a new name, confirm the profile, then give a site or say **chhodo**. A saved daily rate supplies a missing promised amount and is announced during read-back. You can correct it before saving the entry.

Archive hides a profile from matching, the Employers tab, and Home totals. Its entries stay in History. Merge asks for confirmation before moving the source entries and aliases to the chosen destination. This action is permanent. Renaming a profile preserves its prior name as an alias.

## How it works

SpeechRecognition (initially `hi-IN`, then `hi-IN` or `en-IN` according to the conversation) → normalize both scripts and Hindi number words → classify and extract fields → resolve employer / ask missing fields → speak read-back → explicit yes → localStorage → balances and History.

- `numbers.js`, `parser.js`, `names.js`, `ledger.js`: DOM-free ES modules with deterministic tests.
- `flow.js`: confirmation state machine shared by typed and voice input.
- `speech.js`: reads short sentences at 0.87 speed and waits 450 ms after playback before restarting the microphone.
- `app.js`: screen rendering and browser integration. `strings.js`: UI and spoken strings.
- `server.js`: Express static server, `GET /api/health`, `POST /api/parse`. `llm.js`: optional validated fallback.

Balances equal promised minus received, minus later payments. Negative employer balances are shown as **advance**, never as worker debt. The total sums positive balances across active profiles. Unsettled work-day counts reset whenever the running balance reaches zero or below. “Last week” means the previous seven days including today; dates use the device's local calendar.

## Dependencies and limits

- Chrome/Edge and internet are needed for browser speech recognition. Chrome may use Google’s speech service; vendor service availability varies. `http://localhost` works without HTTPS. A phone accessing a computer's LAN IP generally needs HTTPS instead.
- Hindi speech synthesis depends on voices installed on the device. If unavailable, the app uses an available voice and shows a warning with large text. Recognition quality and audible playback depend on the device and environment.
- Profiles and entries are stored under `hisaabbol.v2`. On first upgrade, the app links existing entries to profile IDs, merges equivalent legacy spellings, and leaves `hisaabbol.v1` untouched as a local backup. Clearing browser data, changing browser/profile/device or using private browsing can lose records. There is no account, authentication, sync, server database or off-device backup. Storage failure falls back to memory with a warning.
- Rules cover common Hindi/Hinglish phrases, not all Hindi. Employer matching is approximate and asks about uncertain matches. Work dates are today; backdating and arbitrary date-range queries are not implemented. Day questions currently use the rolling seven-day window.
- Zero recognition confidence means unknown, not low. Values strictly between 0 and 0.6 trigger retry. Quiet microphone windows restart listening and preserve the pending entry. Two unclear attempts at a numeric step reveal common amounts and a custom stepper.
- All five seeded records are fictional. There is no claim that an employer agrees with the figures, that a debt is legally enforceable, or that any wages have been recovered.

## Tests and verification

```sh
npm test
```

Node's built-in test runner covers all 0–100 numbers in both scripts, fractions, parsing traps, matching, ledger maths, explicit confirmation and mocked speech/LLM failures. Browser checks exercised the typed workflow, persistence, simulated voice turns, denied mic, and recovery controls. These simulated voice checks do **not** establish real recognition accuracy. The [voice check](docs/VOICE_CHECK.md) includes five synthetic recordings and Chrome’s actual transcripts.

**Container verification, 30 November 2026.** A clean source copy with no `.env`, `node_modules` or API key started with Compose. The health check passed, and a browser confirmed a demo entry and retained the ₹1,450 balance after reload. A separate container also answered the health check on a host-assigned `PORT=10000`. The final local suite passed 104 tests and skipped one evaluation awaiting human transcripts.

For the one-speaker parser evaluation, open `/capture.html` in Chrome, read the 30 prompts and save the download as `eval/transcripts.json`. Run `npm run eval`. The sample-only check is `npm run eval -- --sample`. A complete human dataset produces the baseline and accuracy reports in `docs/`.

On this Windows machine, antivirus software re-signs npm HTTPS traffic. For the initial dependency download we supplied its trusted root certificate as a BuildKit secret. The clean-copy check reused the resulting dependency layer. If your Docker environment uses a similar TLS proxy, supply your administrator-approved PEM during the first build with `docker build --secret id=npm_ca,src=/path/to/root.pem -t hisaab-bol .`, then run Compose. Normal hosts use the default build. The certificate is mounted only for dependency installation.
