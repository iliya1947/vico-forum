Этот файл хранит персональную рабочую память Лёвы по данной задаче.

# Лёва

## User AI — прямое назначение владельца на U5/U6

Полный technical plan задачи №2 создан в `stages/user-ai/PLAN.md` и принят Business-Мирой: PASS. Delivery остаётся stacked U1 → U6.

Прямое назначение владельца от 01.12.2026 меняет только ownership оставшихся этапов, не технический scope плана:

1. U4 завершён coordinator PASS на exact #414 head `f93a602df6634285ab4960151f4fba09e72888cb`.
2. Business-Мира завершила назначенный U4 checkpoint; Ада завершила User AI assignment.
3. **U5 и U6 выполняет Business-Лёва** в принятом stacked порядке.
4. U5 активирован в draft #416, branch `feature/user-ai-u5`, accepted base U4 `f93a602df6634285ab4960151f4fba09e72888cb`, empty setup head `820a1923408df82f6a271058ae392d6c186beaba`.
5. U5/U6 сохраняют все принятые stage boundaries, privacy/provider/budget/rollout gates и stacked order; прямое назначение не разрешает external provider или production rollout само по себе.
6. Поскольку Лёва становится автором U5/U6, он **не может выполнять ранее запланированную независимую техническую whole-feature проверку User AI**. Перед финальным review нужен другой независимый reviewer, не являвшийся автором проверяемого final head.

Это назначение независимо от текущих обязанностей Лёвы по ChatGPT-control Stage H/I; задачи №1 и №2 не смешивать.

## Stage C ChatGPT-control — исправления переданы Мире

Лёва передал исправления C-F01 и C-F02 на exact head #405 `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`. Source-level self-check завершён. Повторный coordinator checkpoint и применимые CI/acceptance проводит Мира. [Результат](../stages/C/RESULT.md#исправления-c-f01-и-c-f02) · [Review предыдущего head](../stages/C/REVIEW.md)


## Stage D ChatGPT-control — correction принят

Исправления Лёвы D-F01/D-F02 на #407 exact head `28aba9411c47839258048fad5cec0ec25027ceed` прошли повторный coordinator checkpoint Миры: **PASS**. Stage E передан Лене в #408. Лёва не меняет #408 без новой технической эскалации.


## Прямое назначение владельца — Stage G / H / I ChatGPT-control

Владелец напрямую назначил Лёву исполнителем оставшихся Stage G, H и I. Это назначение имеет приоритет над стандартным распределением ролей в AGENTS.md.

### Stage G — исходная реализация и принятый correction

#411, stable exact head `85981e283e268b3ac3622a259ea28136e7fc540a`, accepted F base сохранён. Все 13 G commands подключены к canonical writers через caller-owned native transaction и существующий C–F task/receipt framework. Полный source-level self-check завершён. [Source map, causal/ABA details, подготовленные сценарии и границы проверенного](../stages/G/RESULT.md).

CI/typecheck/acceptance не запускал и не анализировал. Последующий correction Лены принят Мирой на G exact head `0fb128d554cd22b95ef0f33f71f1a162f4030c97`; Stage H отдельно активирован.

### Stage H — реализация передана Мире

Draft #415, exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`, base — accepted G. Пять Complaint writes, native same-client transaction/admission, bounded internal CAS, minimal public receipts, native events/notification-once, Case/settings causal chains. Source-level self-check завершён; compiler/tests/CI/acceptance не запускал и не анализировал. Полный source map, подготовленные сценарии и непроверенные границы: [stages/H/RESULT.md](../stages/H/RESULT.md). Мира выполняет coordinator checkpoint; H не менять до обратного назначения/correction package.

### Затем

1. Stage H ожидает coordinator review Миры на указанном exact head.
2. Только после PASS Stage H Мира создаёт/активирует stacked Stage I; реализатор — Лёва.
3. Каждый этап остаётся отдельным bounded implementation PR и проходит coordinator checkpoint до следующего.
4. Из-за авторства G/H/I Лёва больше не может выполнять заявленную в PLAN независимую whole-feature проверку A–I; независимый reviewer будет назначен отдельно перед финальной проверкой.


## Stage G correction — передан Лене

По новой прямой команде владельца исправления G-F01/G-F02/G-F03 в #411 выполняет **Лена**. Лёва не изменяет correction implementation Stage G без нового прямого назначения.

Исходный Stage G head Лёвы остаётся `85981e283e268b3ac3622a259ea28136e7fc540a`; coordinator review — [stages/G/REVIEW.md](../stages/G/REVIEW.md). Stage H и I остаются назначенными Лёве после соответствующих coordinator PASS; G correction принят на `0fb128d554cd22b95ef0f33f71f1a162f4030c97`; текущий H handoff указан выше.



## User AI U5 — ACTIVE

Business-Лёва now owns U5 implementation in draft **#416**.

Exact starting state:
- base: accepted U4 `f93a602df6634285ab4960151f4fba09e72888cb`;
- setup head: `820a1923408df82f6a271058ae392d6c186beaba`;
- changed files at setup: 0;
- U6 blocked until independent coordinator PASS U5.

Implement only accepted U5 scope from `stages/user-ai/PLAN.md`:

1. mockable Workers AI embedding/generation adapters; no provider tools or storage/write authority;
2. hard provider admission before every external call, with account-wide budget and translation priority/reserve;
3. bounded provider inputs from current admitted public evidence + bounded typed context only;
4. short grounded current-topic explanation/summary, with stale/current evidence revalidation before output;
5. false/stale-source rejection; zero hidden/private/staff/raw-editor/JWT/attachment/role data provider egress;
6. timeout/quota/provider failure falls back to accepted U4 local navigation/retrieval; no paid fallback;
7. no persistent consultation transcript or cross-account query/vector cache;
8. external live-provider/production activation only under the separate accepted gates; U5 implementation alone is not rollout authorization.

Mandatory author self-check before handoff:
1. review the whole cumulative U1–U5 result against the accepted PLAN and U4 lower stage, not only new files;
2. search provider-egress, budget/admission, stale-evidence, session/disclosure and fallback counterexamples;
3. verify tasks #1/#3 and production rollout remain untouched;
4. hand one stable exact #416 head with explicit unverified runtime/external limits;
5. do not self-approve: the U5 coordinator/reviewer must be independent from Business-Лёва.

This User AI assignment remains separate from Business-Лёва's ChatGPT-control Stage H/I work.
