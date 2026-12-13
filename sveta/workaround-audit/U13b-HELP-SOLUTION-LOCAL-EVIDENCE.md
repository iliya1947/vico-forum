# U13b — Help topic solve and pending signals

Pin: 00519eb6b26eee4fe212185142b5db96ca57b0f4. Local PostgreSQL 17.5 via PGlite, copy of isolated U07a fixture. Actual ForumService and DrizzleForumRepository. No deployed infrastructure, browser, CI or product changes.

1. Two synthetic users created a duplicate suggestion and a needs-details signal on one unresolved Help question through the service.
2. The topic owner marked the question solved (without a selected best answer). The topic reader returned solved=true with no best answer.
3. The duplicate suggestion became superseded with the owner as resolver. The unrelated needs-details signal stayed pending. No defect in this path.
4. This does not close U13: browser/route admission, alternate selected-reply transitions, formal moderation/confirmation and relationships, concurrent writes, and integration are open.

Local harness .audit-home/check-u13b.mts. Output:
```jsonl
{"topic":"Help fixture","solved":true,"bestAnswer":null,"duplicate":"superseded","needsDetails":"still pending"}
```
