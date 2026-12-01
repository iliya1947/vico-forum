Этот файл хранит персональную рабочую память Лёвы по данной задаче.

# Лёва

## User AI plan — завершён

Полный technical plan задачи №2 создан в `stages/user-ai/PLAN.md` и принят Business-Мирой: PASS. Выбран stacked delivery U1 → U6; Ада реализует U1 в `#403`.

До финального whole-feature review Лёва не реализует User AI и не изменяет implementation PR задачи №2. После coordinator PASS собранного U1–U6 Лёва выполняет независимую техническую проверку того же stable exact head.

## Stage C ChatGPT-control — исправления переданы Мире

Лёва передал исправления C-F01 и C-F02 на exact head #405 `ee33b0bb7e736ad129f64afe27f10d1fb93091ea`. Source-level self-check завершён. Повторный coordinator checkpoint и применимые CI/acceptance проводит Мира. [Результат](../stages/C/RESULT.md#исправления-c-f01-и-c-f02) · [Review предыдущего head](../stages/C/REVIEW.md)


## Stage D ChatGPT-control — correction принят

Исправления Лёвы D-F01/D-F02 на #407 exact head `28aba9411c47839258048fad5cec0ec25027ceed` прошли повторный coordinator checkpoint Миры: **PASS**. Stage E передан Лене в #408. Лёва не меняет #408 без новой технической эскалации.


## Прямое назначение владельца — Stage G / H / I ChatGPT-control

Владелец напрямую назначил Лёву исполнителем оставшихся Stage G, H и I. Это назначение имеет приоритет над стандартным распределением ролей в AGENTS.md.

### Stage G — реализация передана Мире

#411, stable exact head `85981e283e268b3ac3622a259ea28136e7fc540a`, accepted F base сохранён. Все 13 G commands подключены к canonical writers через caller-owned native transaction и существующий C–F task/receipt framework. Полный source-level self-check завершён. [Source map, causal/ABA details, подготовленные сценарии и границы проверенного](../stages/G/RESULT.md).

CI/typecheck/acceptance не запускал и не анализировал; parsing/import inspection не является runtime PASS. Сейчас coordinator checkpoint выполняет Мира. H не начинать до её PASS G и отдельной активации stacked H.

### Затем

1. После PASS Stage G Мира создаёт/активирует stacked Stage H; реализатор — Лёва.
2. После PASS Stage H Мира создаёт/активирует stacked Stage I; реализатор — Лёва.
3. Каждый этап остаётся отдельным bounded implementation PR и проходит coordinator checkpoint до следующего.
4. Из-за авторства G/H/I Лёва больше не может выполнять заявленную в PLAN независимую whole-feature проверку A–I; независимый reviewer будет назначен отдельно перед финальной проверкой.


## Stage G coordinator correction — G-F01 / G-F02 / G-F03

Мира проверила exact head `85981e283e268b3ac3622a259ea28136e7fc540a`: **HOLD**. Полный review: [stages/G/REVIEW.md](../stages/G/REVIEW.md).

### G-F01 — authorization → measure causal dependency

Measure preparation замораживает global `authorizationPosition` и exact `targetAuthorization`; `advanceAccountPreparation()` умеет применить authorization receipt к later measure facts. Но task graph не создаёт edge для role-level authorization → measure, потому что role auth имеет dependency `authorization`, а measure — только account/measure keys.

Исправить causal/dependency semantics так, чтобы:
- compound role-level authorization write → measure получал корректный causal predecessor и мог продолжиться при доказуемом допустимом результате;
- bulk auth-write + зависимая measure goal не считались independent;
- независимые measure goals оставались independent.

Не исправлять простым общим `authorization` key на всех measure steps, если это превращает measure↔measure read/read overlap в ложную зависимость. Выбрать корректное минимальное решение в принятом C–G framework.

Добавить regression coverage для compound, bulk и сохранения independent measure bulk.

### G-F02 — publication-sensitive acceptance observation

Production status contract законно может временно вернуть `pending/receipt-unavailable` или `receipt-unverified` при повторной GitHub verification уже завершённого результата.

Forum-control run `46547480542` и diagnostic rerun одного exact head падают в разных фазах. На rerun canonical overview уже `read-ok`, но следующий one-shot `read_request_status` возвращает `pending/receipt-unavailable`; post-failure DB уже `finished=1 published=1 read_ok=1`. Первая попытка также заканчивается с каждым accepted row `finished/published`.

Исправить **только local acceptance driver**:
- publication-sensitive request/task status observations ждать bounded elapsed deadline;
- повторять только read-only status/task reads;
- не redispatch writes;
- timeout остаётся failure;
- не маскировать intentional `not-dispatched`, failure/skipped, revoked/foreign denial;
- пройти все однотипные one-shot publication assertions;
- production transport/domain code по G-F02 не менять.

### G-F03 — occupied custom-role slug conflict classification

Accepted preflight до Stage G возвращал `conflict("role-slug-in-use")`, если `create_custom_role` уже при initial inspection видел занятый slug. Новый общий `accountPreparation` бросает для этого `AccountCommandStale`, а общий classifier превращает его в `stale/account-command-baseline-changed`.

Исправить этот current-stage regression так, чтобы:
- уже занятый slug при initial inspection оставался current conflict с причиной `role-slug-in-use`;
- настоящая гонка после подготовки по-прежнему fail-closed;
- canonical web semantics не расходились с Forum-control;
- regression coverage фиксировал occupied-slug classification.

Не расширять scope и не добавлять отдельный authorization backend.

### Handoff

После всех трёх исправлений:
1. полный source-level self-check всего Stage G и reverse consumers;
2. один stable exact #411 head Мире через #400;
3. CI/acceptance не запускать и не анализировать;
4. Stage H не начинать.
