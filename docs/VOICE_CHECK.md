# Voice check in Chrome

Five synthetic Hinglish recordings were fed as audio tracks to Chrome 158 on Windows against the local Docker Compose build. Microsoft Ravi generated each recording at a slightly slower speed. Chrome ran its native recognizer in `hi-IN`. Each recording started on Home with the seeded ledger. Microphone hardware, room noise, human accents and speaker volume still need a listening test on the intended device.

## Hands-free conversation check

In a subsequent Chrome test, one mic tap started a session with seven synthetic recordings. Chrome transcribed a ₹400 payment for Sharma ji, a rejection, a correction to ₹450 and “yes save it”. The demo balance changed from ₹1,200 to ₹750 exactly once. A follow-up balance question returned ₹750. “Stop listening” ended the session. Each spoken reply used Microsoft Ravi (English, India).

Short synthetic Hindi confirmations were less reliable. Chrome sometimes heard “ji haan” as “जिहान”, leaving the payment pending and asking for another answer. A separate browser test supplied recognized “naa” and “haan” directly and verified that three quiet listening windows preserved the pending payment. These checks used synthetic audio or simulated transcripts. Human microphone performance remains unmeasured.

## What Chrome returned

The first-guess column is the raw transcript. The next column lists every additional hypothesis Chrome supplied. Confidence values are rounded to three decimal places. In these five turns the app selected the first guess each time.

| Recorded sentence | Chrome’s first guess (confidence) | Further guesses (confidence) | Rule parser and app response |
| --- | --- | --- | --- |
| Sharma ji ke yahan kitna balance hai | शर्मा जी के यहां कितना बैलेंस है (0.908) | None returned | `query_balance`, employer शर्मा जी. The app answered ₹1,200 for five days. |
| Sharma ji ne four hundred advance diye | शर्मा जी ने 400 एडवांस्ड डा (0.833) | शर्मा जी ने 400 एडवांस्ड दिए (0.826) | `payment`, employer शर्मा जी, paid 400. The app asked for confirmation. |
| Aaj eight hours kaam kiya, six hundred fifty rupees promised the. Sharma ji ne four hundred pay kiye | आज 8 हॉर्स काम किया 650 प्रोमाइज्ड थे शर्मा जी नीड 400 पीके (0.902) | आज 8 हॉर्स काम किया 650 प्रोमाइज्ड थे शर्मा जी नीड 400 (0.908) | `log_day`, hours 8, promised 650. Employer and paid were missing. The app asked for the employer first. |
| Sabka hisaab | सबका हिसाब (0.797) | सब का हिसाब (0.740) | `query_all`. The app read back the ledger total. |
| Sharma ji ne paanch sau diye | शर्मा जी नेपाल सऊदी (0.908) | शर्मा जी नेपाल सऊदिया (0.811) | `unknown`, all four fields empty. The app asked the speaker to describe the work or payment again. |

Three turns produced the intended result, one produced a partial work entry, and one lost the payment amount in recognition. All five ran through the confirmation and recovery rules with zero new ledger entries saved.

## Playback and timing

Chrome reported that playback ended for all five replies using Microsoft Ravi (English, India). The machine exposed English voices. Unit tests checked Hindi number wording, rupees, decimals and sentence order. On a separate run of the ₹400 payment, Chrome reported that the confirmation microphone started **452 ms** after the spoken prompt ended.

At a 390-pixel viewport, the text-field balance question returned ₹1,200. Chrome completed both the automatic reply and **Hear again**. The voice selection survived a reload. The diagnostics panel appeared only with `?debug=1`.
