# F20: Hourly limit is a fixed UTC clock hour; duplicate refunds depend on when judging finishes, and 2x burst at :59/:00

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Evidence API quotas |
| **Feedback area** | `api` |
| **Evidence type** | LIVE + docs |
| **Automated repro** | `node audit/repro/repro.mjs --only F20` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:54 UTC · feedback id `3d2244ac-21a6-453a-8994-a5fe442cf9db` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

/v1/limits -> hourEndsAt = top of the UTC hour (e.g. 2026-12-02T14:00:00.000Z, req 1dd34d9f-92d0-4458-bafc-3048fb3d9f6f). Docs: a duplicate 'gives that hour's count back only if its result arrives in the same UTC hour it was sent in'; judging 'usually takes a few minutes, longer when the queue is busy'.

## Impact

the same action costs different amounts depending on the clock: submit at :58 -> the refund almost never lands in that hour; submit at :05 -> it usually does. Busy queues make it worse. The fixed window also allows 2 x submitsPerHour within about 2 minutes around the hour boundary.

## Recommended fix

refund to the hour the slot was taken from (store takenInHour on the submission), or use a sliding 60-minute window.

## How to stop this from being exploited

- Use a sliding 60-minute window (or a token bucket) instead of fixed clock hours, which removes the 2× boundary burst.
- Refund duplicates to the hour the slot was taken from (`takenInHour`), not the hour the verdict arrives.

## Verify the fix

Run `node audit/repro/repro.mjs --only F20`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
