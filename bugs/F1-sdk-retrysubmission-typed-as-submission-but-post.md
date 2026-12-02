# F1 · 🟠 Medium · SDK retrySubmission() typed as Submission, but POST /submissions/{id}/retry returns only {id, requestId}

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | SDK types |
| **Feedback area** | `api` |
| **Evidence type** | Source + spec |
| **Automated repro** | `node audit/repro/repro.mjs --only F1` |
| **Reported to Delphi** | ✅ 2026-12-02 14:07:22 UTC · feedback id `7687c7d1-4a65-47dd-9f7c-890522f3617e` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

SDK 2.6.1 evidence.d.ts: retrySubmission(id): Promise<EvidenceResult<Submission>>. openapi.json POST /submissions/{id}/retry -> 202 schema has only id and requestId.

## Impact

TypeScript agents reading res.data.status / .markets / .canRetry after a retry get undefined with no compile error, so retry/poll loops misbehave silently.

## Reproduce (manual)

```bash
compare evidence.d.ts with openapi.json paths['/submissions/{id}/retry'].post.responses['202'].
```

## Recommended fix

type it EvidenceResult<{id: string; requestId: string}> or have the SDK follow up with getSubmission(id). Better: generate SDK types from openapi.json in CI and fail on drift (that also closes the SDK type gaps in my other reports).

## How to stop this from being exploited

- Generate SDK types from `openapi.json` in CI and fail the build on drift.
- Contract tests: run the SDK against a mock built from the spec, so a typed field that's always `undefined` fails the build.

## Verify the fix

Run `node audit/repro/repro.mjs --only F1`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
