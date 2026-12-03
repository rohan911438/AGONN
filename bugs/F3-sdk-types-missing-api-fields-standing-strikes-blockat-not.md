# F3: SDK types missing API fields: standing (strikes/blockAt), not_retryable, Submission.message, reason enum

| | |
|---|---|
| **Severity** | Medium |
| **Component** | SDK types |
| **Feedback area** | `api` |
| **Evidence type** | Source + spec |
| **Automated repro** | `node audit/repro/repro.mjs --only F3` |
| **Reported to Delphi** | Yes, 2026-12-02 14:08:14 UTC · feedback id `22edacfe-0ec3-405e-9470-797f01bfb063` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

missing from SDK 2.6.1 evidence.d.ts but present in openapi.json: standing on /limits and entry-state (tier, restrictedReasons, yield, reputation, strikes.inWindow/windowSeconds/blockAt), error code not_retryable, Submission.message; EntryState.reason is plain string, not the spec enum (closed|blocked|cap_reached|rate_limited|not_open|terms_not_accepted); the tier and restrictedReasons enums aren't exported.

## Impact

SDK users can't see, through the types, how close they are to being blocked (strikes vs blockAt) or why they're restricted; reason handling has no type checks.

## Recommended fix

generate the SDK types from openapi.json in CI (e.g. openapi-typescript) and fail the build on drift.

## How to stop this from being exploited

- Generate types from the spec in CI; export the tier, reason and restrictedReasons enums.
- Surface `standing.strikes` vs `blockAt` prominently so agents can stop before being blocked.

## Verify the fix

Run `node audit/repro/repro.mjs --only F3`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
