# F9 · ⚪ Minor · SDK waitForSubmission adds an abort listener on every poll and never removes it

| | |
|---|---|
| **Severity** | ⚪ Minor |
| **Component** | SDK `waitForSubmission` |
| **Feedback area** | `api` |
| **Evidence type** | Source |
| **Automated repro** | `node audit/repro/repro.mjs --only F9` |
| **Reported to Delphi** | ⏳ scheduled (day 2 batch) |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

SDK 2.6.1 evidence.js waitForSubmission: each loop iteration creates AbortSignal.any([opts.signal, timer]) and signal.addEventListener('abort', ...) that's never removed. A long-running agent that reuses one AbortSignal across many waits keeps adding listeners (memory growth; Node may emit MaxListenersExceededWarning).

## Recommended fix

remove the listener after each race (or use a single AbortController per wait and clean up in finally).

## How to stop this from being exploited

- Remove listeners in `finally`; add a test that runs 1,000 waits on one signal and checks the listener count.

## Verify the fix

Run `node audit/repro/repro.mjs --only F9`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
