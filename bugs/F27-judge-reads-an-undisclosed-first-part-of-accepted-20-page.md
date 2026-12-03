# F27: Judge reads an undisclosed 'first part' of accepted 20-page PDFs; unread evidence still costs a slot and yield

| | |
|---|---|
| **Severity** | High |
| **Component** | Judging / Evidence API |
| **Feedback area** | `judging` |
| **Evidence type** | Docs + spec |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:04 UTC · feedback id `b3560dce-1b01-4de3-b748-31984a71797f` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

The API accepts files up to 10 MB / 20 pages per PDF (evidence-api.md, competition.md Limits, SDK JSDoc on SubmitEvidenceParams.files), but openapi.json POST /submissions says "Only the first part of a long document or page is read" (also evidence-api.md, evidence.md; changelog 2026-11-23). The size of that 'first part' is never stated (chars/tokens/pages) and the receipt (Submission schema) has no field saying how much was read.

## Why it matters

Every submission that gets an id uses a market slot even if judged irrelevant/no information (competition.md Limits), and low yield moves the account to Restricted (1 slot per market, lower cap). So an entrant who follows every rule (e.g. an official 12-page statistics PDF whose decisive table is on page 9) can be judged 'no information', lose the slot and drift toward demotion because of a hidden parameter. Official PDFs/statistics releases, the sources the competition asks for, are hit hardest.

## Reproduce (manual)

```bash
curl -s https://delphi.fyi/v1/openapi.json | grep -o 'Only the first part[^.]*'  -> compare with the 20-page/10 MB accepted limits; note no read-extent field in the receipt schema.
```

## Expected

a published, enforced read limit.

## Actual

silent truncation of unknown size after the input is accepted.

## Recommended fix

(1) publish the exact limit (e.g. first N chars of extracted text per item); (2) at submit, reject or warn (e.g. 422 too_long_for_judge with readChars) before an id is issued; (3) add itemsRead:[{item,charsRead,charsTotal,truncated}] to the receipt; (4) don't count truncated+irrelevant results toward yield, or allow a free resubmit of the relevant excerpt. Publishing the limit doesn't help gaming; the ambiguity only hurts honest entrants. mjs) available on request.

## How to stop this from being exploited

- Publish the exact judge read limit and enforce it server-side at submit time, so oversized input is rejected or warned on **before** a submission id (and slot) is issued.
- Return `itemsRead` (chars read / total, truncated flag) in every receipt so entrants and auditors can verify what the judge saw.
- Exclude truncated-and-irrelevant results from yield and tier calculations; this removes the incentive to pad documents and protects honest entrants.
- Keep the limit server-enforced: publishing it doesn't make the judge easier to game, because judging quality doesn't depend on the limit being secret.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
