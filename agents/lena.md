# Лена — UI progress preview

## Author correction handoff — Лена → Мира

- #412 stable exact `62f5d866705f9e315eb4a0ac2f48e9579a555907`, accepted P2 base unchanged `57637a768ce71161289b20c7e088a9e54c19b015`. Compared to `ab5d77c859e63428b4f4794c39479f1cf81497db`: four files, five commits, +112 −40.
- P3-F01: current decision form must be disabled and preserve reasoning before stale-state recovery. F02: target monitoring route, Overview unmount, exact monitor count and all canonical history links. F03: global form must contain area and monitor controls. F04: current rendered row identities and exact virtual cursor-bearing links, both independent cursors retained. F05: rendered pending translation feedback is the barrier.
- F06: direct synthetic Auth switch explicitly revalidates locale/header on the public route after successful session change before entering the protected destination.
- F07–F09: read acknowledgement explicitly targets canonical topic URL, binds the actor through existing editorActorId guard, deduplicates by actor/topic/delivered post, waits for idle navigation/fetcher and uses React Router per-submit defaultShouldRevalidate:false. Read acknowledgement changes the read marker, not topic body/notification count. Other mutations retain normal revalidation. Hide submit availability matches its existing revalidation guard; existing CAS and authorization preserved. Original edit read-after-write assertion retained and strengthened with shared reader and rendered body checks. Existing delivered-post regression additionally asserts canonical path, actor and no loader rerun.
- F10: compare exact byte values independently of typed-array realm. F11: assert canonical Hebrew Home /he.
- Source-reviewed the full corrective diff and affected action/writer/read-state, actor/header, Hide, pagination, Pages URL and rendered DOM contracts. No changes to route action handlers, authorization, CAS, P2 adapters or delivery scope. Both error journals updated.
- **Execution unverified:** Lena did not run lint, typecheck, tests, CI, build or browser. F07–F09 runtime convergence in particular remains to be demonstrated by corrected-head checks; no runtime closure or P3 PASS claimed.
- **Next: Мира** — whole corrective-diff/blast-radius review and full applicable CI on this exact head. P3 HOLD; P4/P5/Stage 6 not started. Lena STOP.
