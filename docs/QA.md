# Verification — 29 November 2026

This is the build spec's final checklist, with unresolved checks deliberately left unchecked. The prototype is not yet fully submission-verified.

- [x] **Clean-copy Docker startup.** No API key, .env or node_modules was present. Compose built and started a healthy service. A separate browser check against the same container build verified a pending entry, confirmation and reload. See the build-cache and local certificate details in the README.
- [x] **Automated suite.** 93 tests passed and one real-transcript schema check skipped while awaiting author recordings.
- [x] **Demo sentence works in Devanagari and Roman.** Browser typed test and unit tests verify seeded ₹1,200 → ₹1,450, six distinct work dates. A payment of ₹500 then yields ₹950.
- [ ] **Correction, query, payment and “sabka hisaab” work by live voice.** Typed browser tests passed. Simulated browser recognition/TTS tests passed for logging, query, payment and recovery with no listening/speaking overlap. Real microphone, vendor recognition and audible Hindi TTS need a human run.
- [x] **Nothing is saved without yes.** Flow and browser checks verify no pre-confirmation write; corrections require another yes; duplicate yes cannot save twice. The five fictional seed records are initialized automatically as specified.
- [x] **Silence, unclear speech and recovery logic.** Unit tests check the 8-second timer, confidence zero handling, low confidence, cancellation and error routing. Browser simulation verifies two-failure numeric recovery with eight amount buttons and denied-mic fallback. Live microphone silence/quiet-level behavior remains a device check.
- [x] **Typed fallback works when microphone permission is denied.** Browser simulation triggers the real error handler and exposes the fallback. Complete typed workflow, reload persistence and History tested.
- [x] **Frontend has no external application network calls.** Source scan and browser network log show same-origin assets and `/api/health` only in the no-key typed run. Optional `/api/parse` is same-origin; server-side Anthropic calls are opt-in. Browser speech service is the documented exception.
- [x] **No real data or secrets included.** Only fictional seed names/data and an empty `.env.example`; no `.env` created. Dependencies are ignored. Author's name appears only in handoff instructions. No existing employer/internship code was copied.
- [x] **README, deck and script match implementation.** Pilot size and metrics are targets, roadmap is labelled, Wispr Flow use is an author placeholder, and the live-device check is explicitly pending.

## Employer profiles verification

- [x] Tested the upgrade with three legacy entries, two equivalent spellings, and two resulting profiles. After reload all entry IDs and financial fields survived, and the v1 backup was byte-for-byte unchanged. A separate test exercises a failed v2 write and retains migrated entries in memory.
- [x] Created two same-name profiles in an isolated 400px browser. Simulated Hindi speech selected Aliganj for one payment. Tapping Gomti Nagar routed another to the other ID. History displayed their separate sites.
- [x] Exercised form name dictation, editing, canceling a merge, confirming a merge, archiving and reloading. The five entries (three migrated and two confirmed payments) survived. Browser tests injected speech events.
- [x] Unit tests cover remembered fuzzy aliases, ordinal selection, optional site confirmation/skip, daily-rate read-back and correction, separate day counts, all active balances, archive and merge.
- [x] The profile feature uses browser localStorage, the existing recognizer and same-origin ES modules. Dependency, server endpoint and environment-variable requirements are unchanged.
- [x] The November 30 Docker run supersedes the earlier engine-pipe failure.

## Browser and visual checks

- Tested typed logging, correction, query, payment, all balances, History and persistence across reload; no JavaScript errors observed.
- Inspected Home, confirmation and History at 400px; Home and History at 1280px. No horizontal overflow. Visible buttons met the 56px minimum-height check.
- Asset sweep: no emoji icons, placeholder images, remote media or missing icon imports. The mic is an original inline SVG; no catalog icon asset or third-party icon package is used. This task-oriented ledger needs no decorative illustration. Real screenshots are stored beside the deck.
- Hindi TTS names receive a rough Devanagari rendering; display/storage spelling stays as first confirmed. Pronunciation still needs native-speaker review.
- `GET /api/health` returned `{ "ok": true, "llm": false }`; no-key `POST /api/parse` returned `{ "result": null }`.
- Paid-provider success and genuine recognition accuracy were not tested. The optional handler's invalid output/network failure behavior is tested with mocks.

## Complete before submission

1. After deploying, open the public HTTPS URL and check the health endpoint and mic permission on the target phone.
2. In Chrome, allow the mic and test the video script with real Hindi speech; include corrections, all balances, silence, quiet speech, interruption during TTS and permission denial. Tick live voice only after observing it work.
3. Adittya: proofread `public/js/strings.js` and employer pronunciation. Fill the Wispr Flow paragraph truthfully, record/upload the video, push the repository and submit by 30 November, 11:59 PM.

## Real Chrome transcript evaluation

1. Start the app and open `http://localhost:3000/capture.html` in Chrome. Enter a device label. Read each of the 30 prompts once, varying noise and pace across both splits. Change the session settings before each batch. Use Retake for interrupted attempts, not to select the cleanest recognition. Keep the tab open until download. Only text, alternatives and session metadata are exported. There is no audio file.
2. Save **Download transcripts.json** as `eval/transcripts.json`. This is a one-speaker evaluation. The catalogue freezes the expected fields and alternates 15 dev and 15 holdout prompts. A no-with-number prompt uses the app's correction intent in a work read-back context.
3. Run `npm test` and `npm run eval` on the unchanged parser. The first export with all 30 prompt IDs reviewed (captured or explicitly skipped) creates `docs/ACCURACY_BASELINE.md` once, and `docs/ACCURACY.md`. A partial export writes only `docs/ACCURACY_PARTIAL.md`. A fingerprint prevents comparing different exports. Keep the baseline and transcripts with the evaluation branch.
4. Inspect only `npm run eval -- --dev-failures` for debugging. Keep the holdout failure appendix closed until fixes are frozen. Add a regression test for each general rule fix and rerun `npm test` and `npm run eval`. The report compares the current full-sentence score with the baseline and lists field scores and condition/pace breakdowns. Report the holdout numerator, denominator and one-speaker caveat in the README and deck only after real capture.
5. To check the pipeline before recording, run `npm run eval -- --sample`. The synthetic fixture writes only `work/eval-sample/SAMPLE.md`. It cannot generate a real baseline or a claim in the deck.

## Main interface verification, 30 November 2026

Checked phone and desktop layouts in a browser. A typed 8-hour entry for ₹650 promised and ₹400 received left the saved balance at ₹1,200 while pending. Confirming raised the balance to ₹1,450. After reloading, History showed six entries. Adding a second employer displayed its site and zero balance separately. The automated suite passed 81 tests and skipped one pending the real-transcript dataset. Live speech was outside this UI check.

## Hinglish voice verification

Home remembers the selected voice language after reload. Switching from Hinglish back to Hindi restored Hindi recognition in the browser check.

- **Native Chrome recognition, synthetic audio.** Using the app's microphone button in Hinglish mode, a generated audio track saying “Sharma ji ka balance kitna hai?” produced the final transcript “Sharma ji ka balance kitna hai”. The app answered 1,200 rupees across five work days. A separate longer synthetic work sentence produced a partial transcript that omitted the hours. Human microphone and accent accuracy remain unmeasured.
- **Simulated browser voice conversation.** An eight-hour entry with 650 rupees promised and 400 received was corrected to 450 received. The balance stayed at 1,200 until confirmation, then reached 1,400. The voice selection and recognizer used Indian English throughout the Hinglish turns.
- **Automated suite.** 93 tests passed. The author-recorded transcript check skipped because its dataset was absent.

## Typed dictation and microphone read-back

The seeded ledger answered “Sharma ji ke yahan kitna balance hai?” with ₹1,200 across five work days. In a phone-sized Chrome window, submitting the text collapsed the input and moved focus to the answer. Chrome's native speech synthesizer completed the automatic Hinglish read-back and a replay. The app started no recognition sessions during this typed test. The input was filled directly, without running the Wispr desktop client.

In a separate test, the app microphone button started Chrome's native Indian English recognizer on a synthetic audio track. The final transcript included an extra word after “ke Yahan”. The app still resolved Sharma ji and returned ₹1,200. These checks used the local build.
