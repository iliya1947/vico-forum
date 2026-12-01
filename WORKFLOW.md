# WORKFLOW.md — текущее оперативное состояние

## 1. Текущий этап

- Служебный PR #369, **не merge**.
- Канонический технический маршрут — `PLAN.md`; delivery mode: stacked `P0 → P1 → P2 → P3 → P4 → P5`, затем P6 после merge.
- P0 #373 exact `b91adfc256dccc5a0179d173d3221fb7d5961c78` — coordinator PASS.
- P1 #375 exact `2d6224010eed6dd55026ee91c061447245ea4909` — coordinator PASS.
- P2 #385 принят через **B13** exact `203c1083e03d93183775dff763d11d016e3d39f5`.
- B13 final same-head CI `46546182527`: **checks SUCCESS, database SUCCESS**; 287/287 test files, 3627/3627 tests; lint/typecheck, P0/P1 browser proofs, production/UI-preview builds, PG17/Worker/Better Auth/Owner smokes PASS.
- Активно: **P2-B14 Owner → Лена: correction required**. B15/P3 не начинать до B14 coordinator PASS.

Внутренние B14–B15 — delivery labels уже спланированного P2. Следующая группа после PASS не определяется заново.

## 2. Зафиксированная карта оставшегося P2

| Статус | Блок | Группа PLAN / contexts | Зависимость |
|---|---|---|---|
| PASS | B1–B9 foundation | Auth / Authorization / Settings | P1 |
| PASS | B10 Forum | Forum contexts | B9 |
| PASS | B11 Administration / Structure / Measures | Admin/Structure/Measures contexts | B10 |
| PASS | B12 Complaints | 4 Complaints contexts | B11 |
| **PASS** | **B13 Localization** | registry/UI/content/generation contexts | B12 |
| **CORRECTION** | **B14 Owner** | Owner monitoring/profile/account-lifecycle contexts | B13 |
| queued | B15 Auth-mail / Observability / P2 closeout | `authMailRuntimeContext`, `requestAttemptCollectorContext` + remaining P2 profiles/completeness checks | B14 |

**Переход фиксирован:** B14 → B15 → whole-P2 coordinator gate → P3.

## 3. B13 — coordinator PASS

- Stable exact head: `203c1083e03d93183775dff763d11d016e3d39f5`.
- Source review: bounded six-file preview-only diff; пять assigned Localization contexts закрыты typed capabilities, supporting `contentGenerationStatusReaderContext` обоснован реальным topic loader при enabled generation.
- Generic LocaleRegistry сохранён; EN/RU/HE не hard-coded universe. Реальные localization presentation/action services переиспользованы; provider/Queue/persistent backend не эмулируются; transient overlay ограничен generation status.
- Первый CI `46545400042`: checks SUCCESS; database упал на 30s timeout неизменённого `tests/database/localization-l8-corrections.test.ts`, после чего второй параметризованный case увидел оставшееся состояние. B13 этот файл и DB-код не менял; предыдущий B12 run проходил тот же файл.
- Диагностический same-head rerun `46546182527` полностью SUCCESS: checks/database, 287/287 files, 3627/3627 tests, оба build и DB/Worker smokes. Первый run классифицирован как timing-flake существующего DB-теста.
- **B13 coordinator PASS.**

## 4. B14 — Owner / correction required

Current `main` exact `35693100f6b10876933e016c4f0933ae6c34b492`; delta from the B14 assignment base changes only `AGENT_LOGIC_ERRORS.md`, so Owner/P2 contracts are unchanged. Source-driven current inventory: **10 Owner contexts / 16 methods**:

- `ownerSystemMonitoringContext` — 3: `readSystem`, `readTimeline`, `recordRequestFailure`;
- `ownerSa02MonitoringContext` — 2: `readSa02Current`, `readSa02History`;
- `ownerNativeMonitoringContext` — 2: `readNativeCurrent`, `readTaskCurrent`;
- `ownerDataMonitoringContext` — 1: `readCurrent`;
- `ownerFilesMonitoringContext` — 2: `readCurrent`, `readCleanup`;
- `ownerLocalizationMonitoringContext` — 1: `readCurrent`;
- `ownerIntegrationsMonitoringContext` — 1: `readCurrent`;
- `ownerOverviewMonitoringContext` — 1: `readCurrent`;
- `ownerProfileContext` — 2: `readTarget`, `readHistory`;
- `ownerAccountLifecycleContext` — 1: `deactivate`.

Цель — закрыть Owner как один связный P2-блок поверх accepted B13:

1. Подключить все 10 current production contexts и 16/16 methods typed adapters без generic success/any.
2. Переиспользовать реальные Super-admin/profile routes, exact-Owner admission, presentation и current P2 domain facts. Не создавать второй Owner UI, второй permission layer или отдельный mutation backend.
3. Monitoring возвращает deterministic truthful facts для существующих 12 measured areas; source quality/coverage/unavailable/disabled должны оставаться честными. Monitoring GET не активирует provider, Queue, R2, cleanup, credentials или внешнюю инфраструктуру.
4. `Infrastructure` остаётся **Under development / Stage 6** placeholder без fake live readings.
5. Owner profile/private History и deactivation используют текущие profile/account-lifecycle contracts. Для связного preview flow разрешён минимальный transient lifecycle result/state, но не production transaction/audit/session-revocation backend parity.
6. Existing Admin/Settings/Attention actions остаются canonical destinations; Monitoring links не получают новую write authority.

### Handoff Лена → Мира

- Implementation exact #385 head `172344ae9b17a7a4241fed17b9181899c7ac991b`; accepted B13 base `203c1083e03d93183775dff763d11d016e3d39f5`. Bounded comparison: 24 files, six commits, no divergence from B13.
- Source review: all ten bindings and sixteen typed methods; real route test coverage of 17 Owner loaders, canonical profile/deactivation, shared History/current state/reset, unavailable localization source; no external calls in preview Owner adapters. Shared session-cursor and overview-field helpers extracted without changing canonical routes.
- No runtime tests, lint, typecheck or build executed by Лена: full checkout/dependencies unavailable; PR CI reserved for Мира. **Not coordinator PASS.** Inspect complete exact diff and execute coordinator gate. Unmodeled telemetry, durable queue, SQL compatibility and external bindings remain explicitly unmeasured/unavailable/unchecked, not live production observations.

### Coordinator checkpoint exact `172344ae9b17a7a4241fed17b9181899c7ac991b` — HOLD

Full B13→B14 bounded source review completed before handoff. Shared production extraction (Overview field catalog and profile-session cursor helper) preserves existing production semantics; no second backend/provider/Queue/R2/cleanup runtime found. Two current B14 blockers remain:

1. **CI/typecheck blocker.** CI `46558976317`: database **SUCCESS** including PG17 and Worker/Better Auth/Owner smokes; checks lint PASS, then Typecheck FAIL. Exact errors:
   - `app/ui-preview/p2/owner-capabilities.test.ts:87,91,97` — parsed response `changed` is `unknown` (TS18046);
   - `app/ui-preview/p2/owner-history.ts:69` — unsafe direct conversion of typed structure-history state to `Record<string, unknown>` (TS2352).
   Downstream checks/tests/builds were skipped after Typecheck.
2. **Truth/coherence defect in Owner Integrations.** `owner-integrations.ts` hard-codes `generationEnabled:false` and `generationAdmissionWired:false`. In the same baseline preview controller B13 wires an enabled `contentGenerationActionContext` and a non-null generation admission capability. Production derives these two Integration facts from those actual request contexts, and the Owner UI labels/rendering expose them literally. Owner Monitoring therefore contradicts the current preview runtime. Provider/enqueuer/consumer remain unwired; this finding does not require external execution.

Correction acceptance:
- typecheck clean with the Owner tests/history projection remaining type-safe;
- Integrations/Overview report translation action/admission wiring coherently with the selected B13 localization runtime (including the disabled scenario), without claiming provider/Queue/consumer wiring;
- add/adjust targeted regression coverage for this cross-domain coherence;
- recheck the full B13→corrected-B14 diff and hand the new exact #385 head to Mira;
- **do not launch PR CI** and do not start B15/P3.

B14 readiness:
- 10/10 bindings и 16/16 current methods закрыты typed implementation;
- representative real Owner routes: Overview, System/Accounts/Security/native monitoring areas, scoped/global History/Event log, SA07 areas, Infrastructure placeholder, canonical profile Owner section и deactivation path;
- guest/non-Owner/inactive/Owner admission и private/no-store/error boundaries проходят реальные route guards;
- current/read-after-write facts согласованы там, где deactivation меняет следующий экран; reset/new controller возвращает baseline;
- monitoring scenarios показывают representative available/unavailable/degraded/disabled facts без внешних calls;
- Лена делает source self-check полного B13→B14 bounded diff; PR CI запускает только Мира.

Не входят в B14: auth-mail/attempt collector/P2 closeout (B15), P3 interaction matrix, Stage 6 external infrastructure.

## 5. После B14

- B15 Auth-mail / Observability / P2 closeout: local/fake auth-mail без provider egress, request-scoped attempt collector без внешнего collector, remaining P2 scenario/fault/delay profiles и current-context completeness checks.
- После B15 — whole-P2 gate, затем P3 interaction matrix.

## 6. Правило движения

Лена реализует весь B14 одним bounded блоком и делает source self-check → Мира проверяет полный B13→B14 diff, запускает применимый CI и делает coordinator checkpoint → при PASS сразу активируется уже зафиксированный B15. При установленном PLAN defect — эскалация Лёве.
