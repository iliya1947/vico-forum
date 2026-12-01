Этот файл хранит персональную рабочую память Лёвы по данной задаче.

# Лёва

## User AI — прямое назначение владельца на U5/U6

Полный technical plan задачи №2 создан в `stages/user-ai/PLAN.md` и принят Business-Мирой: PASS. Delivery остаётся stacked U1 → U6.

Прямое назначение владельца от 01.12.2026 меняет только ownership оставшихся этапов, не технический scope плана:

1. Ада завершает только текущий U4 correction в #414 и передаёт его Business-Мире.
2. Business-Мира доводит U4 до coordinator PASS.
3. После U4 PASS **U5 и U6 выполняет Business-Лёва**.
4. До U4 PASS Лёва не начинает User AI U5/U6 и не меняет #414.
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

