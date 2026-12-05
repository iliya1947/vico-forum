# User AI — final coordinator whole-feature review 10

05.12.2026, Business-Мира. Task №2 / draft PR #403 `feature/user-ai-u1`.

**Status: FULL REVIEW RESTARTED FROM ZERO / IN PROGRESS. No verdict. No independent review. No CI/acceptance.**

## Why this review exists

Review 9 and its former SOURCE-CLEAN are invalid as gate evidence: the owner required a complete restart because the prior pass was closed before all available checks in its own plan were actually completed. Review 10 does not inherit review-9 conclusions as proof. Historical reports may be used only to locate contracts/tests or formulate contradiction checks; every material conclusion must be re-established against current source.

## Frozen target

1. #403 exact head: **`5f4e93397137d3b892f757422d57e3c49a52df59`**.
2. PR base metadata: `99b40480cb4d777298aafb1ffae7f28cf0c6085d`.
3. Current main: **`315452ac9dfa53d2b7a9f1bc154108f035f01d5c`**.
4. Current main is 35 commits ahead of PR base but changes only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`; there is no source-path overlap with the 139 cumulative #403 paths.
5. #403 cumulative inventory: **107 commits / 139 changed paths**.
6. Latest correction `033d4c8...` → `5f4e933...`: exactly **1 commit / 15 paths**.
7. Stage 6 remains inactive. Task #1/#3 remain out of scope.
8. Owner rule: Business-Мира records new observations only as potential findings. Classification defect/non-defect and current-v1 rationale belongs to Business-Лёва before any correction assignment.

## Contract baseline re-read from zero

Completed before source review:

1. current `AGENTS.md` from main;
2. service `RULES.md → TASK.md → WORKFLOW.md → agents/mira-business-user-ai.md` to actual end;
3. current `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md`;
4. service `DECISIONS.md`, including D-25–D-32;
5. `research/user-ai-product-concept.md`;
6. accepted `stages/user-ai/PLAN.md` to actual end, including retrieval/index/provider/budget/fallback/U1–U6/acceptance/Stage-6 sections;
7. `stages/user-ai/REVIEW.md`.

## Full-review contours

Every cumulative path belongs to at least one contour. A contour is complete only after: production/source read → requirement mapping → direct tests/fixtures → reverse consumers → contradiction/same-class search → cross-contour consequences.

1. **C1 Admission / API / disclosure / canonical navigation** — authenticated-only use, guest gate, same-origin/private response, input DTO, current account/session/disclosure/Owner/AP-10, capability catalog, canonical route/resource guards.
2. **C2 Client consultation state / UI / localization / accessibility** — one tab-local replaceable store, navigation persistence, finish/logout/account switch/revocation/downgrade, stale response fences, launcher/panel/context entries, RTL/focus/live region/mobile, no persistence.
3. **C3 Public retrieval / Search / Help / Editor / currentness** — lexical baseline, Help corpus, bounded public projection, semantic/structure supplements, ranking/no-hit, verification state, current links/evidence, Editor current public IDs only.
4. **C4 Derived index / schema / lifecycle / concurrency** — generation/dirty/index identity, migrations 0079, pgvector schema/grants, create/edit/hide/restore/best-answer invalidation, leases/backfill/cleanup/model change, no stale vector publication.
5. **C5 Grounded topic explanation / response language / prompt-data isolation** — bounded current evidence, visible replies/best answer, source revalidation, schema/evidence IDs, explicit response locale, no arbitrary URL/tool/action.
6. **C6 Provider / admission / accounting / replay / cost zero** — Workers AI fixed models, one physical call, stable identities/dedupe, 0080 budget/admission, translation reserve, daily/per-user/call/concurrency, midnight, unknown settlement/no refund, 202 safe replay, no paid fallback/private replay storage.
7. **C7 Worker/runtime composition / privileges / build wiring** — feature flags, provider factory, Hyperdrive/web roles, runtime privilege probes, schema manifest, Worker wiring, disabled configuration and no provider on SSR/guest/off.
8. **C8 Tests / connected acceptance / workflow exact-head integrity** — every changed unit/database/browser fixture and every changed workflow, real boundaries vs mocks, exact checkout/head, path filters, no fixture-authority substitution, runtime gaps identified but not executed before independent review.
9. **C9 Prior correction-family preservation / cross-contour seams** — FINAL-F01–F07, FC-I01–FC-I04, R2-01–R2-03 re-derived from current source where they intersect shared mechanisms; historical labels are not proof.
10. **C10 Whole-result closure** — 139/139 path accounting, direct/reverse consumer census, current-main recheck, unresolved observations qualification, unverified runtime list, contradiction pass against D-25–D-32/PLAN/non-goals, exact-head recheck. No aggregate verdict before all C1–C10 are explicitly complete.

## Runtime boundary

Per current AGENTS, full pinned CI/database/build and connected/browser acceptance are not run until this coordinator source review **and** the later independent review have both completed without open findings. Runtime-only evidence therefore remains explicitly unverified rather than being used to shortcut source review.

