# Hisaab Bol — investment-style deck content

[Submission PDF](Hisaab-Bol.pdf) · [Editable slide deck](Hisaab-Bol.pptx)

Ten slides. All pilot figures below are proposed targets, not results. Use `home-mobile.png` and `confirmation-mobile.png` from this directory as real product screenshots. No users, revenue, partnerships or field-validation outcomes are claimed.

## 1. Hisaab Bol

- A voice-first wage ledger for daily-wage workers.
- Say the day's work. Hear the figures. Confirm the record.
- Remember what was promised, paid and still remaining.

![Home showing the outstanding balance, microphone and latest entry](home-mobile.png)

**Speaker note:** We are building for people who report their day by speaking and cannot comfortably use a typed ledger. This is a prototype, not a collection or legal service.

## 2. The problem: a day's work, an incomplete payment

- A worker may receive only part of a promised wage.
- Dates and amounts become hard to recall across several days.
- Paper and typed apps can be barriers for workers with limited literacy.
- A later conversation about payment needs a remembered record.

**Speaker note:** These are the problem hypotheses we will test with workers. We have not measured prevalence or established wage recovery outcomes.

## 3. The solution: four steps

- **Speak:** “Aaj 8 ghante kaam kiya…”
- **Hear:** employer, hours, promised, received and balance read back.
- **Confirm:** say “haan” or tap हाँ; only then save.
- **Ask later:** “Sharma ji ka kitna baaki hai?”

![Actual prototype confirmation screen](confirmation-mobile.png)

**Speaker note:** The seeded ₹1,200 becomes ₹1,450 over six work dates after this entry is confirmed. The screenshot is from the working local app, with fictional data. Voice recognition itself requires a live browser service; typed fallback is visibly labelled.

## 4. Why voice first

- Speaking is already a natural way to describe a shift.
- Read-back lets the worker catch a number error before saving.
- Large controls support tired hands and outdoor phone use.
- Voice is the interface; typing is a fallback for access and demos.

**Speaker note:** We have implemented this interaction, not yet validated its usability with workers. A 2018–19 analysis found 37% of casual workers were not literate; this is historical context, not a current literacy estimate. [Analysis based on PLFS 2018–19, republished by Shivaji College](https://www.shivajicollege.ac.in/sPanel/uploads/econtent/b3530e0f2d131d5b4745f6e445d27e92.pdf).

## 5. Market: a large population, a narrow first pilot

- **TAM estimate:** 61.6 crore employed persons age 15+ × 20.2% casual labour = **12.4432 crore**, approximately **12.4 crore** casual workers. This is our calculation from PLFS 2025 estimates, not a count of app users. [MoSPI/PIB PLFS 2025 release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246009&lang=1&reg=1).
- **Context:** construction represented **12.0% of employment in 2025**; it is not the same population as all casual labour. [MoSPI/PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246009&lang=1&reg=1).
- **Wage context:** **₹433 per day**, all-India persons in casual labour other than public works, Apr–Jun 2024; nominal and historical. [PLFS 2023–24, earnings table](https://dge.gov.in/sites/default/files/2025-05/Annual_Report_Periodic_Labour_Force_Survey_23_24_0.pdf).
- **SAM assumption:** casual workers in the chosen urban/construction segments with access to a compatible smartphone, internet and Hindi speech. Formula: eligible segment population × measured access share. **Not quantified yet**; segment overlap and smartphone access require evidence.
- **SOM pilot target:** **50 workers** at one site cluster or labour chowk; zero pilot adoption claimed today.

**Speaker note:** Do not multiply the 12% construction share by TAM as if these were independent populations. Do not invent smartphone penetration or a rupee revenue opportunity. The older 37% literacy figure is labelled 2018–19 on slide 4. PLFS changed its survey design in 2025, so cross-year comparisons need care.

## 6. Product in the app today

- A working local prototype with deterministic parsing and browser storage.
- Explicit confirmation gates every added work/payment entry.
- The Docker-served app passed a browser save-and-reload check. Human speech accuracy in the field is still unmeasured.

| Implemented | Not implemented |
| --- | --- |
| Hindi/Hinglish work logging; speech read-back and auto-listen | WhatsApp voice notes / IVR |
| Corrections, missing-field questions, unusual-value checks | Additional languages |
| Employer balances, rolling seven-day work count, later payments | Employer acknowledgement or shared ledger |
| Employer profiles with site or ordinal choices for same-name employers and confirmed spelling aliases | Multiple workers per browser, accounts or sync |
| Optional daily-rate read-back, profile details, edit, archive and confirmed merge | Off-device backups |
| Typed fallback, recovery buttons, local history and demo reset | Proven wage recovery or field-validated accuracy |
| Optional server-side LLM fallback; no-key rules | Required paid AI service |

![Employers with separate site balances](employers-mobile.png)

**Speaker note:** Unit tests, typed browser checks and simulated voice events passed. Do not call simulated ASR a real voice field test. The footer's LLM indicator means a key is configured; it does not certify provider availability.

## 7. Dependencies and risks

- Browser recognition: Chrome sends audio to Google's service; internet and permission required.
- Device Hindi TTS: voice availability and pronunciation vary.
- Browser localStorage: no account or off-device backup; data can be cleared.
- Optional Anthropic requests for ambiguous work transcripts can incur usage charges or time out. The rule parser works without a key.
- HTTPS hosting is needed for a public microphone demo. Free hosts may sleep and a continuously running service may cost money.
- Numeric ASR mistakes and employer acceptance remain risks; read-back plus yes reduces accidental recording, but does not prove correctness or agreement.

**Speaker note:** We record figures and speak them back. We do not give legal or financial advice or claim legal proof. Typed fallback helps a demo proceed honestly when a microphone or network fails.

## 8. Go to market: learn in one cluster

- Recruit a proposed **50-worker pilot** through outreach at one construction cluster or labour chowk.
- Approach contractors, worker groups and NGOs as potential channels; no partnerships are confirmed.
- Help each participant record and check the first few shifts.
- **Roadmap:** WhatsApp voice notes, then missed-call/IVR access for feature-phone users.

**Speaker note:** Confirm worker consent, phone access and practical usefulness before expansion. The channels are hypotheses and the pilot has not started. WhatsApp and IVR are not part of this build.

## 9. Impact and metrics — targets, not results

- Adoption: **70%** of pilot workers log **4+ days/week for 4 weeks**.
- Accuracy: **85%** of entries confirmed on first read-back; separately audit against worker-verified intended amounts.
- Speed: complete an entry in **under 30 seconds**.
- Benefit: measure the gap between what a worker remembers is owed and what the ledger shows, then reconcile discrepancies with them.

**Speaker note:** A fast “yes” is not proof of accurate recognition. Use field observation and interviews, and report actual results only after the pilot. These metrics are not automatically collected by this prototype.

## 10. Ask and next steps

- Use prize support for the 50-worker usability pilot and facilitator time.
- Improve number recognition and read-back wording from observed errors.
- Validate whether records help workers recall and discuss payments.
- Explore wider access only after the core flow proves useful.

**Speaker note:** We are asking for support to learn, not claiming traction. For the submission, the author will check live Hindi audio, proofread strings, fill in actual Wispr Flow usage and record the demo.
