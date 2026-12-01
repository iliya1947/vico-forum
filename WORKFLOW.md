# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 #385 принят через **B12** exact `fabc32bcb3e2f544ef3c2ccc789130de0fbfd243`.
- B12 final CI `46530302678`: **checks SUCCESS, database SUCCESS**; 286/286 test files, 3622/3622 tests; lint/typecheck, P0/P1 Chromium proofs, production build, UI-preview build, migration/schema, PostgreSQL 17, Worker/Better Auth Complaints, AccountState/Owner smokes PASS.
- Активно: **P2-B13 coordinator checkpoint → Мира**, exact `203c1083e03d93183775dff763d11d016e3d39f5`. B14/P3 не начинать до B13 coordinator PASS.

Внутренние B13–B15 — delivery labels уже спланированного P2. Следующая группа после PASS не определяется заново.

## 2. Зафиксированная карта оставшегося P2

| Статус | Блок | Группа PLAN / contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | Auth / Authorization / Settings | P1 |
| PASS | B10 Forum | `forumReaderContext`, `forumWriterContext`, `forumAttachmentStoreContext`, `privateAttachmentBucketContext` | B9 |
| PASS | B11 Administration / Structure / Measures | Admin/Structure/Measures contexts | B10 |
| **PASS** | **B12 Complaints** | `complaintSubmissionContext`, `complaintQueueContext`, `complaintReviewContext`, `complaintAppealContext` | B11 |
| **REVIEW** | **B13 Localization** | `registryLoaderContext`, `uiTranslationStoreContext`, `contentTranslationPresentationContext`, `contentGenerationAdmissionContext`, `contentGenerationActionContext` | B12 |
| queued | B14 Owner | Owner monitoring/profile/account-lifecycle contexts | B13 |
| queued | B15 Auth-mail / Observability / P2 closeout | `authMailRuntimeContext`, `requestAttemptCollectorContext` + remaining P2 profiles/completeness checks | B14 |

Текущий main context inventory — 38 Worker + 2 Auth; карта покрывает 40/40. Новая обязательная capability main должна давать явный inventory failure и относиться к своей PLAN-группе.

**Переход фиксирован:** B13 → B14 → B15 → whole-P2 coordinator gate → P3.

## 3. B12 — coordinator PASS

- Stable exact head: `fabc32bcb3e2f544ef3c2ccc789130de0fbfd243`; accepted B11 parent unchanged.
- 4/4 production Complaints contexts, 22/22 current methods.
- Coordinator source review подтвердил PLAN §§4/11/17 boundary: нет второго backend, receipt/CAS/rate-budget/fanout parity; transient state ограничен связным UI flow.
- Исправлены два выявленных integration defects: nullable Decision structural seam и shared Forum↔Complaints notification membership для transient Cases.
- Final coordinator CI `46530302678` на том же exact head полностью зелёный: checks/database SUCCESS, 286/286 files, 3622/3622 tests, оба build и предусмотренные smokes PASS.
- **B12 coordinator PASS.**

## 4. B13 — Localization / coordinator review

Current `main` exact `b02a6ca2443285201e5890cef4794e60b6a46420`. Закрыть Localization как одну связанную P2-группу через реальные production contexts и presentation/application code:

1. `registryLoaderContext` — current request loader `() => Promise<LoadedLocaleRegistry>`; generic runtime LocaleRegistry, canonical BCP-47, direction/fallback/health facts. EN/RU/HE — representative sample, не universe.
2. `uiTranslationStoreContext` — `RuntimeUiTranslationStore`: `readApproved` + compiled-bundle `read`; данные должны быть согласованы с registry и canonical UI resources.
3. `contentTranslationPresentationContext` — настоящий `ContentTranslationPresentationService.readCurrent` поверх typed fixture batch reader; translation/original/fallback/provenance и revision identity остаются production presentation semantics.
4. `contentGenerationAdmissionContext` — `assertAllowed` с текущими actor/account/restriction facts; отсутствие admission fail-closed.
5. `contentGenerationActionContext` — typed runtime; для enabled preview scenario capability сохраняет три production operations: `generateTopicTitle`, `generateAutomaticPostBody`, `generateExplicitPostBody`. Queue/provider/database не эмулировать: возвращать representative typed outcomes/faults по PLAN.

Границы:
- переиспользовать реальные routes/loaders/actions/localization services и существующий P2 forum revision state;
- не hard-code список языков в route/type logic;
- не создавать provider/Queue/background worker, persistent translation backend или второй generation policy engine;
- generation permission/admission и original fallback не подменять UI-флагами;
- B14/Owner и B15 observability не расширять.

B13 readiness:
- 5/5 current Worker context bindings закрыты без generic success/any;
- registry, UI resource load и content presentation согласованы по locale/revision IDs;
- реальные topic/admin-topic translation presentation paths получают translation/original/fallback;
- реальные generation actions проходят permission + admission + typed runtime и показывают предусмотренные queued/no-op/explicit-required/budget-denied/unavailable outcomes без внешнего provider/Queue;
- Guest/inactive/restricted/allowed actor boundaries и unavailable/degraded representative states не обходят production checks;
- reset/new controller очищает transient localization/generation state, baseline остаётся неизменяемым;
- Лена выполняет полный source self-check B12→B13; PR CI запускает только Мира.

### B13 author handoff — Лена → Мира

- Implementation #385 exact `203c1083e03d93183775dff763d11d016e3d39f5`; accepted B12 parent unchanged; bounded diff: 6 files under `app/ui-preview/p2/`. Initial B13 commit `ce97a459034a6772676a9487eb077f7e15476dfb` belongs to B13, not B12.
- 5/5 assigned Worker contexts wired; additionally `contentGenerationStatusReaderContext` is required by the actual topic loader when preview generation is enabled (production Worker currently disables generation). No new production context or application route.
- Shared production registry loader, UI resource compiler, translation presentation service, semantic length threshold, real forum revision state and permission/admission seams. Fixture translation lookup is locale/revision-bound. Generation returns typed representative outcomes; only transient status overlay is stored. No provider, Queue, database writes, detector or copied persistent generation policy engine. Unknown source without detector returns source-unresolved.
- Added five regression cases through real route handlers: generic locale registry (additional French overlay), canonical redirects and degraded UI/registry; public/admin content translation, revision changes and original fallback; queued/no-op outcomes and reset; explicit-required/explicit generation; permission, admission, stale session, origin, budget and unavailable boundaries. Inventory checks current typed operations including the conditional status reader.
- Source self-check: all six changed paths, real handler arguments/results and revision/admission paths reviewed; compared 92 relevant main files, six differing files retain prior browser-safe import/error extraction seams rather than changed Localization contracts. Checked exact B12 merge base and current head.
- PR CI, tests, typecheck, builds and browser execution **not run by author**; executable verification remains for Мира. Coordinator checks B13 against the original readiness criteria and runs applicable CI on this exact head. Do not activate B14/P3 before PASS.

## 5. После B13

- B14 Owner: все Owner monitoring/profile/account-lifecycle contexts на deterministic facts; Infrastructure остаётся честным Stage-6 placeholder; Monitoring GET не активирует внешние сервисы.
- B15 Auth-mail / Observability / P2 closeout: local/fake auth-mail без provider egress, request-scoped attempt collector без внешнего collector, remaining P2 scenario/fault/delay profiles и completeness checks.
- После B15 — whole-P2 gate, затем P3 interaction matrix.

## 6. Правило движения

Лена реализует весь назначенный B13 и делает source self-check → Мира проверяет bounded diff, запускает применимый CI и делает coordinator checkpoint → при PASS сразу активируется уже зафиксированный B14. При установленном PLAN defect — эскалация Лёве.
