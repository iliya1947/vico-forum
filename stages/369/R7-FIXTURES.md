Этот файл хранит начало независимого source-аудита R7, не готовый verdict.

# R7 — в работе

На exact #373 `9206ffe586479c1149f4409e4222490507a78136` проверить весь fixture baseline и все scenarios/overlays: raw domain inventory, stable IDs/references, authoritative fixture identity/Owner and current account/session, reads agree across routes, derived outcomes and fixture/public separation, deterministic clock and reset, denial/unavailable/malformed/empty/conflict states. Сверить PLAN §10 и принятые D-06–D-09; не требовать production persistence, external services or SQL parity. Все предыдущие PASS не засчитываются. CI и исправления не запускать.

## Source census и подтверждённые отклонения

Один свежий `createP2RawBaseline(new Date())` на поколение, одна composition shared stores, per-request context не создаёт второй DB. Фиксированные относительные даты появляются от one referenceTime; measured outcomes и clocks должны согласоваться внутри живого поколения. Exact clock usage scan выявил 13 source-path групп. Все hardcoded credential examples — synthetic; их значения не сохранены и не повторяются в отчёте.

### R7-F01 — public reader использует замороженный cutoff вместо живого preview clock

Source finding. Один fixture presence row в `domain-facts.ts:167` относится к минуте перед boot. `public-read-context.ts:180–189` срезает его окна по **baseline.referenceTime**, тогда как `owner-native.ts:27–37` фильтрует тот же набор с `forum.clock()` и `settings-state.ts:107–114` пишет heartbeat moving clock. В рамках одного поколения stopped heartbeat продолжает считаться online на public поверхности после продуктового пяти минутного окна, тогда как Owner projection уже может считать его stale. Подобная фиксация окна существует в `readPopular` L135–140 (default baseline reference против moving production readPopular); квалифицируется в той же группе движущихся reader windows, без двойного зачёта. Наблюдение source only: состояния не исполнялись. Критерий: общий инъектируемый clock для writers и current-reader cutoffs, referenceTime оставлять для формирования seed, а не для расчёта возраста после старта.

### R7-F02 — срок синтетической сессии проверяется при выборе seed, но не при дальнейшей работе

Source finding. `session-context.ts:84–98` сравнивает issued/expires с первоначальным referenceTime; `projectedCurrent:231–242` и `isCurrentAuthorizationSession:375–378` после этого проверяют revocation/active/identity без проверки live expiry, хотя API getSession/context читают их L393–395/L866. Fresh credential/Google issuance также привязаны к boot time в L700–718 / `google-auth.ts:46–55` вместо времени входа. При долгом живом runtime/BFCache current synthetic state может не соответствовать declared expiry. Это не production auth bypass и не утверждение об открытом runtime. Критерий: единый moving preview clock и current expiry admission, в том числе повторный вход после долгой сессии; не менять identity seed при смене actor. Невалидные Date guard-проверки отдельно test-integrity negative case, а не существующее повреждение seed.

### R7-F03 — часть страниц пагинации недоступна из поставляемых тестовых данных

Source finding по текущим сценариям. PLAN §10.1 требует connected fixture для meaningful navigation и pagination. Admin Users получает 27 пользователей, поэтому в baseline нужен второй page при лимите 25. У bookmarks/mute/block/inbox shipped seed — одиночные записи, при этом current readers используют 50-row pages (`public-read-context.ts:217–255`), прежняя/следующая страницы не возникают при обычном выборе public scenario. `p3/forum-interactions.test.tsx:2962–3002,3037–3096` проверяет 51 запись через test-only baseline, и `p3/scenarios.ts:15–40` не предоставляет эквивалентной fixture истории для этих flows. Это отсутствие representative scenario в установленном preview, не отсутствие алгоритма пагинации. Критерий: один небольшой валидный, выбираемый сценарий с достаточным числом связанных synthetic rows для каждой применимой поверхности, без второго хранилища или ручного засева пользователем.

### Валидация, которую нельзя выдавать за текущую поломку seed

`raw-baseline.ts:239–318` и `domain-facts.ts:258–507` проверяют stable IDs и основные reference/revision/owner/payload edges. Отрицательные malformed cases остаются R14/test design: дубликаты assignment/override или translation composite keys, невалидное Date у отдельных session facts, отсутствующие обратные связи или несогласованные raw `duplicateOf` pointer. Actual shipped seed не содержит доказанной malformed строки из этих классов; не требовать повторной реализации DB constraints в браузере. Положительная проверка assert function не доказывает неявные архитектурные инварианты сама по себе.

## Рабочая матрица

Все шесть предметных scopes продолжаются независимо; настоящий пользовательский результат результата R7 ещё не вынесен. Осталось свести cross-domain projections, complaint/measure/evidence/Owner identifiers и typed overlays/fault boundaries. Runtime, CI и исправления не запускались.
