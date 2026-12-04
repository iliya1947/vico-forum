Этот файл фиксирует единый correction package после coordinator runtime failure Final correction 8.

# Final correction 9

## Основание

Implementation PR #399 frozen exact **`f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`**, current main **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.

Coordinator CI **`47299664012` = FAILURE**. Acceptance не запускался. Оба CI job завершились, поэтому пакет сформирован по полному доступному runtime census, а не по первому падению.

## Подтверждённые current-task findings

### FC9-01 — R4-04 typed regression не компилируется

`checks` job `144927747268` дошёл до `pnpm typecheck` и остановился на:

`app/forum-control/stage-c-contract.test.ts(169,56): TS2322`.

Новый R4-04 test case формирует union для `OwnerOverview["terminalCoverage"]`; ветка `status: "unavailable"` с `values: {}` выводится TypeScript как несовместимая с `Record<string, never>`.

Это deterministic current-task test/source defect, не инфраструктура и не Stage 6.

Готово, когда:
- R4-04 regression типизируется по фактическому `OverviewTerminalCoverage` без ослабления production type или смысла проверки;
- measured/limited и unavailable branches по-прежнему проверяют независимые coverage semantics;
- не добавляется `any`/широкий cast, скрывающий несовместимость.

### FC9-02 — R4-01 оставил stale manual persisted-manifest fixtures

`database` job `144927746664`: **127/128 test files PASS; 2125/2128 tests PASS; 3 deterministic failures** — все в `tests/database/forum-admin-history.test.ts`:

1. `matches canonical web visibility, neutral History, and exact no-op versions (post=false)`;
2. тот же test для `post=true`;
3. `shares canonical Help moderation and exact terminal signal effects with web`.

Все три падают в `request-store.server.ts` с `prepared-step-mismatch`, потому что старый manual helper напрямую сохраняет raw args в prepared manifest. Visibility cases сохраняют padded reason, Help moderation case — noncanonical outdatedReason. После R4-01 `readPreparedTask` правильно требует persisted canonical args и отвергает эти synthetic artifacts.

Production diagnosis: current inspection/preflight path уже canonicalizes эти семь families до persisted manifest; CI не доказал production-domain regression. Исправлять production canonicality gate или добавлять compatibility для старых synthetic artifacts **не нужно**.

Готово, когда:
- manual fixture builders, которые создают текущий persisted prepared-manifest shape для R4-01 families, используют тот же canonical contract, что production;
- тесты сохраняют исходный смысл web/native parity, no-op/version/History и raw-input normalization, а не обходят новый invariant;
- выполнен same-class census всех прямых manual prepared-manifest builders/consumers, затронутых R4-01; исправляются только подтверждённые current-task mismatches;
- unrelated canonical builders не меняются «на будущее» без текущего дефекта.

## Preserve

- R4-01 production canonical normalization и rejection noncanonical persisted manifests;
- R4-02 durable task-progress correlation;
- R4-03 common MCP wait budget;
- R4-04 model-facing coverage flags;
- FC5–FC7 fixes;
- Owner/session/grant/resource/AP-10, replay/stale/unknown/privacy, closed registries/schemas, canonical writers/History;
- никаких production bindings/secrets/deploy/Stage-6 действий;
- никаких unrelated refactors.

## Author self-check перед handoff

Лена должна завершить **оба** finding одним пакетом и до handoff:

1. сделать same-class source census по R4-01 direct artifact builders и R4-04 typed consumers;
2. исправить все подтверждённые current-task mismatches этого класса, если найдутся;
3. проверить typecheck-relevant source и затронутые database regressions локально доступным способом;
4. не запускать и не анализировать coordinator GitHub CI/acceptance;
5. передать один stable exact #399 head и aggregate author result в #400.

Coordinator после handoff заново проводит source/blast-radius review нового exact head. Только SOURCE-CLEAN разрешает новый `run:ci`; acceptance — только после CI SUCCESS.

Stage 6 inactive.

## Aggregate author result — AUTHOR COMPLETE

Stable #399 exact **`db4abecdb5a3bf0fe111a040219bea859ae10982`**; base `f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`. Two test files, +6/-4 lines; no production changes. Current main `973f808146b25559d1f1f04fb8b51bf538dbebe8` differs from frozen main only by the required agent-logic-error journal entry.

1. FC9-01: `stage-c-contract.test.ts` now declares a contextual `OwnerOverview["terminalCoverage"][]` variable before iteration instead of retaining an inferred heterogeneous array through `satisfies`. This supplies the exact native discriminated union at mockResolvedValueOnce, including the unavailable `Record<string, never>` branch; no cast, loosened type or reduced assertion. Native DTO and projection implementation re-read. Isolated strict TypeScript compile of the exact union and replacement assignment succeeded with local TypeScript 5.8.3; project pins 5.9.3. This is not full project typecheck.
2. FC9-02: `tests/database/forum-admin-history.test.ts` single `preparation` and compound `multi` manual constructors now apply `normalizeForumInspectionArguments` before computing/persisting manifest digest, matching the production inspection contract. The original raw padded visibility reason and Help outdated reason still enter the connected fixture and separate native web route; parity, exact no-op/version, History, notification and replay assertions are unchanged. Normalizer default returns unaffected forum args unchanged. The decoder still rejects forged noncanonical artifacts.
3. Same-class census: exact main tree has no forum-control files; full paginated #399 changed-path list (124 predecessor paths) identified 30 test/fixture source files, including inherited forum-admin-history outside forum-control naming. Scanned all 30 for artifact builders, prepared-manifest readers/writers and Overview typed regressions. Stage E positive manifests already canonical, intentional negative artifacts stay raw; Stage G direct account-only builder and Stage H complaint selectors unaffected; Stage I uses actual native preflight; browser calls use real preflight; structureTask already uses canonical structure normalizer; Move fixture supplies canonical literal Hide/Restore reasons and no other affected raw fields, so left unchanged rather than future-proofing unrelated inputs. No other confirmed mismatch in current correction scope.
4. Exact delta verified against frozen base; only the two intended test paths changed. All FC5–FC7, R4-01–04 production behavior, grant, replay/privacy and deadline paths remain byte-identical to predecessor. Self-check failure in correction 8 recorded in both required journals.

**Verification boundary:** full project typecheck and database runtime not executed: local compiler is 5.8.3 rather than pinned 5.9.3, no local dependency tree or PostgreSQL executable; user restricts tests to coordinator. Information not verified for actual pinned build and DB/runtime. No GitHub CI/acceptance launched or analyzed by author. No Stage 6 work.

**Handoff:** Мира — fresh whole-feature source/blast-radius review stable #399 `db4abecdb5a3bf0fe111a040219bea859ae10982`; then applicable CI only after SOURCE-CLEAN, acceptance only after CI SUCCESS, independent review after coordinator PASS.



## Coordinator source/blast-radius review — SOURCE-CLEAN

Reviewed stable #399 exact **`db4abecdb5a3bf0fe111a040219bea859ae10982`** against current main **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**. Main moved from the correction base only by the already-recorded `AGENT_LOGIC_ERRORS.md` entry; project/code contracts are unchanged.

1. **FC9-01 PASS.** The only R4-04 correction is a contextual `OwnerOverview["terminalCoverage"][]` variable. It matches the native discriminated union exactly: measured/limited keeps string-valued coverage with non-null observedAt; unavailable keeps `observedAt:null` and `Record<string, never>`. No cast, `any`, production type change or assertion weakening was introduced. The current project still pins TypeScript 5.9.3.
2. **FC9-02 PASS.** The two manual Stage-D persisted-manifest constructors now canonicalize their forum-specific arguments before digest/persistence, matching production inspection semantics and the immutable decoder check. Raw padded visibility/Help inputs still reach the independent native web path; parity, no-op/version, History, notification and replay assertions remain intact.
3. **Reverse-consumer census complete.** All current #399 test/fixture source consumers were re-scanned by artifact/manifest/type patterns, not filename assumptions. Stage E positive forum manifests are already canonical and its raw forms are intentional decoder-negative tests; Stage G direct manifest builder is account-only; Stage H uses real preflight; Stage I derives steps from real native inspection; structureTask already applies the structure normalizer; Move helper uses canonical visibility literals and has no affected raw field. No second current-task mismatch was confirmed.
4. Exact correction delta from `f72d072f...` is only the two intended test files. R4-01–R4-04 production implementation, FC5–FC7, auth/grant/replay/privacy/deadline paths are byte-identical to the predecessor.
5. No migrations, dependencies, public contracts, production bindings, secrets or Stage-6 state changed.

**Verdict: SOURCE-CLEAN.** No coordinator CI/acceptance was run in this review step. Next separate gate: one coordinator `run:ci` on the unchanged exact head; `run:acceptance` only after CI SUCCESS and exact-head recheck.


## Coordinator runtime — COORDINATOR PASS

Frozen #399 exact **`db4abecdb5a3bf0fe111a040219bea859ae10982`**, current main **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.

1. Coordinator CI run **`47319514203`** finished **SUCCESS**.
   - Database job completed SUCCESS, including the full PostgreSQL suite and later Worker smokes. This runtime-closes FC9-02; the prior three `prepared-step-mismatch` failures did not recur.
   - Initial checks job `144995063722` passed lint and pinned TypeScript 5.9.3 typecheck, runtime-closing FC9-01, then hit one unrelated timeout in unchanged `app/admin/visibility-pending.test.tsx` (1 failed / 3421 passed).
   - Diagnosis before rerun: that test and both `VisibilityHideForm`/`VisibilityRestoreForm` source blobs are byte-identical on current head, current main and prior coordinator-PASS head `293c6f...`; prior CI `47244432985` ran the same 5-test file successfully. No Final correction 9 or R4 path changed those sources.
   - One targeted same-head rerun of only the failed checks job (`144999663367`) completed SUCCESS. No source/head change and no second rerun. Final CI workflow conclusion is SUCCESS.

2. Acceptance was triggered only after final CI SUCCESS and exact-head recheck.
   - **21/21 applicable acceptance workflows SUCCESS**.
   - Forum-control local OAuth run **`47321608395` SUCCESS**.
   - SA08 Overview/whole-program run **`47321608305` SUCCESS**.
   - Manual PR test controls SUCCESS.
   - Opposite-label CI run `47321608509` SKIPPED as designed.
   - Final acceptance-wave census: **22 SUCCESS + 1 expected SKIPPED, 0 failures, 0 active**.

3. Final head stayed exactly `db4abecdb5a3bf0fe111a040219bea859ae10982`; labels auto-cleared. No production/Stage-6 action occurred.

**Verdict: COORDINATOR PASS.**

Next separate gate: repeat independent whole-feature review by a non-author on this same stable exact head. Mark remains the eligible reviewer for #399; Lena authored the latest corrections and Leva authored earlier implementation.
