# AUTH-04 — baseline diagnosis for separate routing

03.12.2026. U6-F01 removes this unrelated auth correction from User AI #419. The defect remains confirmed; no separate auth implementation is assigned or published by this handoff.

## Confirmed defect

`AccountSecurityLifecycle.confirmEmailChange` reads `verification.value::jsonb` in the projection and WHERE generation predicate. The table also stores native password-reset records whose values are plaintext user identifiers. PostgreSQL does not guarantee WHERE predicate evaluation order: with a sequential plan the cast can run before exact lifecycle PK/identifier selection and fail with SQLSTATE `22P02` (`invalid input syntax for type json`).

Observed in the full local DB run on `8d28ddb`: AUTH-04 "email commit invalidates existing verification, native reset and own creation proofs" failed at the first `confirmEmailChange`. A separate full-file 41/41 pass did not disprove the defect.

## Controlled reproduction and candidate

The existing test prepares valid lifecycle verification, password-creation and native reset proofs. Disable index and bitmap scans only around the first confirm call, restoring both in `finally`:

```sql
set enable_indexscan=off;
set enable_bitmapscan=off;
-- Execute the existing native AUTH-04 email confirmation.
reset enable_indexscan;
reset enable_bitmapscan;
```

Before correction: the same test failed with `22P02`. Candidate `b489686e8103c661e510759e1a452e098959ca80` selected the exact PK/identifier row in a materialized CTE before JSON casts; the forced-plan test then passed. Auth + U6 account PG 44/44 and auth unit subset 16 files/197 tests passed. No test timeout or auth proof/session/generation contract was relaxed.

The candidate source and regression are preserved in Git history:

- [Candidate auth source](https://github.com/iliya1947/vico-forum/blob/b489686e8103c661e510759e1a452e098959ca80/app/auth/account-security-lifecycle.server.ts)
- [Candidate regression](https://github.com/iliya1947/vico-forum/blob/b489686e8103c661e510759e1a452e098959ca80/tests/database/auth-lifecycle-state.test.ts)

## Scope and next route

This defect existed in accepted U5/main and is independent of User AI request/retrieval/provider/translation behavior. A failing unrelated full-suite check did not establish functional necessity to change that writer in bounded U6. U6 restores both auth files byte-for-byte to accepted U5. Business-Мира can route this diagnosis as a separate auth correction under the project workflow; this document does not authorize or claim that separate implementation/review is complete. Do not interpret a later isolated pass as proof that the PostgreSQL plan defect disappeared.
