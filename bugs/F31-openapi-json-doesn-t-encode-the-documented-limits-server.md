# F31: openapi.json doesn't encode the documented limits (server enforces them correctly)

| | |
|---|---|
| **Severity** | Minor |
| **Component** | API spec |
| **Feedback area** | `docs` |
| **Evidence type** | Spec (server OK) |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 08:02:11 UTC · feedback id `496466ea-afd5-40b1-afbc-45c721f2d142` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

openapi.json has no maxLength on note (docs: 8,000), no size/type constraints on files (docs: 10 MB, 20 pages, 8 types), the 3-item total only in prose, the links alias with NO maxItems while links[] has 3, and Idempotency-Key's documented 1-128 chars missing from the schema. We verified the SERVER enforces all of these correctly (3 links[] + 1 links -> 400 Too many items, req 4e9b4e67-fcec-439c-8ef3-42b17396d379; note 8,001 chars -> 400, req ce708300-...; Idempotency-Key 129 chars -> 400, req d49f4938-...), so this is spec-only: generated clients/validators can't enforce the limits. Also documented: when the extra (4th) item is a note, the error still says field links[]; an agent trusting field drops a link instead.

## Recommended fix

add maxLength/maxItems/pattern/contentMediaType to the spec; return field 'note' when the note is the extra item.

## How to stop this from being exploited

- Encode every documented limit in `openapi.json` (maxLength, maxItems, pattern, media types) so clients validate before using quota.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
