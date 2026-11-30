# Verification — 29 November 2026

This is the build spec's final checklist, with unresolved checks deliberately left unchecked. The prototype is not yet fully submission-verified.

- [ ] **Fresh clone/copy, no `.env`: `docker compose up` starts and loads in Chrome.** Dockerfile and lockfile are present; `docker compose config --quiet` passes with no `.env`. Actual build/start was blocked by access denied to Docker Desktop's engine pipe. The permission tool cannot represent the named-pipe path. Do not treat local Node startup as a substitute for this check.
- [x] **`npm test` passes.** 78 tests, including both-script 0–100 tables, fractions, invalid numbers, parser traps, names, ledger, confirmation flow, mocked speech events and mocked optional LLM failures. Executed on local Node 24.22.1; container Node 20 execution is pending.
- [x] **Demo sentence works in Devanagari and Roman.** Browser typed test and unit tests verify seeded ₹1,200 → ₹1,450, six distinct work dates. A payment of ₹500 then yields ₹950.
- [ ] **Correction, query, payment and “sabka hisaab” work by live voice.** Typed browser tests passed. Simulated browser recognition/TTS tests passed for logging, query, payment and recovery with no listening/speaking overlap. Real microphone, vendor recognition and audible Hindi TTS need a human run.
- [x] **Nothing is saved without yes.** Flow and browser checks verify no pre-confirmation write; corrections require another yes; duplicate yes cannot save twice. The five fictional seed records are initialized automatically as specified.
- [x] **Silence, unclear speech and recovery logic.** Unit tests check the 8-second timer, confidence zero handling, low confidence, cancellation and error routing. Browser simulation verifies two-failure numeric recovery with eight amount buttons and denied-mic fallback. Live microphone silence/quiet-level behavior remains a device check.
- [x] **Typed fallback works when microphone permission is denied.** Browser simulation triggers the real error handler and exposes the fallback. Complete typed workflow, reload persistence and History tested.
- [x] **Frontend has no external application network calls.** Source scan and browser network log show same-origin assets and `/api/health` only in the no-key typed run. Optional `/api/parse` is same-origin; server-side Anthropic calls are opt-in. Browser speech service is the documented exception.
- [x] **No real data or secrets included.** Only fictional seed names/data and an empty `.env.example`; no `.env` created. Dependencies are ignored. Author's name appears only in handoff instructions. No existing employer/internship code was copied.
- [x] **README, deck and script match implementation.** Pilot size and metrics are targets, roadmap is labelled, Wispr Flow use is an author placeholder, and Docker/live voice checks are explicitly pending.

## Employer profiles verification

- [x] Tested the upgrade with three legacy entries, two equivalent spellings, and two resulting profiles. After reload all entry IDs and financial fields survived, and the v1 backup was byte-for-byte unchanged. A separate test exercises a failed v2 write and retains migrated entries in memory.
- [x] Created two same-name profiles in an isolated 400px browser. Simulated Hindi speech selected Aliganj for one payment. Tapping Gomti Nagar routed another to the other ID. History displayed their separate sites.
- [x] Exercised form name dictation, editing, canceling a merge, confirming a merge, archiving and reloading. The five entries (three migrated and two confirmed payments) survived. Browser tests injected speech events.
- [x] Unit tests cover remembered fuzzy aliases, ordinal selection, optional site confirmation/skip, daily-rate read-back and correction, separate day counts, all active balances, archive and merge.
- [x] The profile feature uses browser localStorage, the existing recognizer and same-origin ES modules. Dependency, server endpoint and environment-variable requirements are unchanged.
- [ ] Retried Docker Compose from a clean source copy without node_modules or .env. Compose configuration validated. Docker Desktop denied engine pipe access before the build could start.

## Browser and visual checks

- Tested typed logging, correction, query, payment, all balances, History and persistence across reload; no JavaScript errors observed.
- Inspected Home, confirmation and History at 400px; Home and History at 1280px. No horizontal overflow. Visible buttons met the 56px minimum-height check.
- Asset sweep: no emoji icons, placeholder images, remote media or missing icon imports. The mic is an original inline SVG; no catalog icon asset or third-party icon package is used. This task-oriented ledger needs no decorative illustration. Real screenshots are stored beside the deck.
- Hindi TTS names receive a rough Devanagari rendering; display/storage spelling stays as first confirmed. Pronunciation still needs native-speaker review.
- `GET /api/health` returned `{ "ok": true, "llm": false }`; no-key `POST /api/parse` returned `{ "result": null }`.
- Paid-provider success and genuine recognition accuracy were not tested. The optional handler's invalid output/network failure behavior is tested with mocks.

## Complete before submission

1. In a fresh checkout/copy without `.env` or `node_modules`, run `docker compose up --build` with Docker Desktop running. Open Chrome at `http://localhost:3000`; verify `/api/health` and the demo. Mark the first item only after success.
2. In Chrome, allow the mic and test the video script with real Hindi speech; include corrections, all balances, silence, quiet speech, interruption during TTS and permission denial. Tick live voice only after observing it work.
3. Adittya: proofread `public/js/strings.js` and employer pronunciation. Fill the Wispr Flow paragraph truthfully, produce final slides, record/upload the video, push the repository and submit by 30 November, 11:59 PM.
