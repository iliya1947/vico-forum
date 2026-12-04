# FC-GATE-F01/F02 — author correction handoff

Implementation #373 exact `fbea5ba11317b64b62a7316f42cb12161a7a82eb`, parent `f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`. One commit. HOLD.

## Correction and source self-check

- F01: only the passive BFCache observer exempts GET blob URLs whose embedded creator origin matches the artifact origin. HTTP artifact allowlist, HTTP/API/provider escape rejection and method checks unchanged. Added passive page WebSocket observation before navigation (including new pages), with no request/socket interception in the BFCache context. The existing routed main context continues blocking sockets and non-artifact requests. Verified Playwright Python 1.62.0 generated public API: context page event and page websocket event. Read all of check.py, host.py and relevant anti-drift consumer boundaries. BFCache persisted pageshow Back/Forward, actual post-restore Watch submit/state flip, error/network assertions and every later canonical acceptance case unchanged. Passive observation detects escapes and fails acceptance; unlike the main routed context it does not prevent the attempted network access itself, preserving real BFCache behavior.
- F02: replace literal repeated spaces in both publication regexes with exact quantifiers (2 and 4). Same regex language, flags and remaining patterns; no whitespace widening. Reviewed full publication test and current Pages workflow; deploy-scoped concurrency, max queue/non-cancel and live-main-before-publication assertions preserved. Workflow and implementation unchanged.
- Git full recursive tree comparison: exactly two modified files, no additions/deletions, 1406 unchanged entries; one commit ahead/zero behind parent. No product, dependency, PLAN or schema changes. Ref verified. Main changed since last check only in AGENT_LOGIC_ERRORS.md; previous source-of-truth context remains applicable. Self-check omission recorded in main log commit `9a7921d18c3ab2c36f99a8c32e48888e14dc9acc` and service log.
- Source self-check only. No CI, acceptance, browser, lint or project test execution by Lena. Actual execution remains unverified; prior gate evidence belongs to previous head and does not establish PASS.

## Handoff

Mira repeats correction source/blast-radius review, then full fresh run:ci and run:acceptance on this exact head; only after full coordinator PASS may Mark independently review the same head. Owner merge and P6 remain gated. Lena STOP.
