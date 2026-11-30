# Hisaab Bol — 2 minute 45 second walkthrough

Before recording: Adittya, please proofread `public/js/strings.js`, check a real Hindi voice, allow Chrome's microphone, and complete the Docker check in `QA.md`. Reset demo data once. In Employers, add a fictional Verma ji profile at Aliganj, leave its daily rate blank, and tap “हाँ, सेव करें”. Return to Home. The opening total is still ₹1,200. Use fictional names only. The runtime uses browser speech APIs; describe Wispr Flow only in terms of how you actually used it to build the project.

| Time | Screen / action | Voiceover or exact spoken input |
| --- | --- | --- |
| 0:00–0:20 | Show Home and the mic | “A daily-wage worker finishes a shift, but receives only part of the promised pay. Remembering dates and amounts is hard, and a typed ledger can be a barrier. Hisaab Bol records the day through a spoken conversation.” |
| 0:20–0:35 | Show terminal running `docker compose up`, then Chrome at localhost:3000 | “This starts with Docker Compose. No API key, database or account is needed. These five records are fictional demo data.” Do not film a successful command unless it really succeeds. |
| 0:35–1:00 | Tap mic; let prompt finish; show pending card; confirm | **“Aaj 8 ghante kaam kiya, 650 rupaye milne the, Sharma ji ne 400 diye.”** Wait for read-back and automatic listening. **“Haan.”** Show **₹1,450**. “Nothing was saved until I confirmed.” |
| 1:00–1:20 | Log a second work entry, then correct it | Tap mic: **“Aaj 8 ghante kaam kiya, 650 rupaye milne the, Sharma ji ne 400 diye.”** At confirmation: **“Nahi, 450 diye.”** Let corrected read-back finish; **“Haan.”** Balance is now **₹1,650**. |
| 1:20–1:35 | Ask employer balance | Tap mic: **“Sharma ji ka kitna baaki hai?”** App answers **₹1,650 over 6 days**. There are seven work entries but only six distinct dates; the second demo entry is also today. |
| 1:35–1:55 | Record a later payment | Tap mic: **“Sharma ji ne 500 diye.”** After “पुराने बाकी में से 500 कम करूँ?” say **“Haan.”** Balance becomes **₹1,150**. |
| 1:55–2:15 | Demonstrate a retry without saving | Tap mic: **“Aaj 8 ghante kaam kiya, Sharma ji ke yahan.”** At the amount-received question (the seeded profile supplies its ₹650 daily rate), say **“Samajh nahi aaya”** twice, waiting for each retry. Common amount buttons appear. If ASR instead hears an unexpected phrase, explain what happened; do not conceal it. Leave this incomplete entry unconfirmed. |
| 2:15–2:25 | Open Employers | “Sharma ji at Gomti Nagar shows ₹1,150. Verma ji at Aliganj shows ₹0. Each has a separate profile and balance.” |
| 2:25–2:35 | Open History, showing work entries and the payment | “History groups the records by employer. This is a personal record in this browser, not legal proof or an employer-approved balance. Clearing browser data can remove it.” |
| 2:35–2:45 | Return to Home | “Our next step is a proposed 50-worker pilot to test usefulness, recognition accuracy and time per entry. WhatsApp and missed-call access are future ideas, not built features.” |

## Fallback plan — show it honestly

If recognition fails during a step, open **लिखकर बताइए / Type instead · fallback**. Say on camera: **“The browser speech service is not working for this step, so I am using the labelled typed fallback. It runs the same parser and confirmation flow.”** Enter the exact sentence above, and type `haan` or tap **हाँ**. Do not edit a typed step to look like successful voice recognition. Typed turns display the read-back without automatically turning on the microphone.

For a deterministic recovery demonstration, use the typed fallback for the incomplete sentence and the two nonnumeric answers, explicitly saying so. For a genuine silence demonstration, leave the mic silent for eight seconds, hear one prompt, then leave it silent for another eight seconds. The turn ends without saving; adjust recording length accordingly.

Keep the final cut under three minutes. If Hindi TTS is slower, shorten narration or the second-entry setup, not the actual confirmation. Record and verify the live voice sequence before making any claim about it.
