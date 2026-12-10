# Vico Forum — фактически исполненные проверки

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Сводка после объединения восьми карт. [Матрица из 35 семейств](./MAP-UNION-2026-12-10.md) остаётся основным списком обязательных сценариев. Ни одна строка ниже не означает приёмку всего семейства. Разные среды не складываются автоматически в один сквозной прогон.

| Семейство | Что исполнено | Что не закрыто |
|---|---|---|
| U01/U02 — HTTP/локаль | [Настоящие guards + минимальный Router/SSR](./U01-U02-LOCAL-EVIDENCE.md), закрытый degraded write, различие статуса uppercase EN | Распределённый Worker, document/data и браузер, точная locale registry на deployed DB; U03 отдельно открыт |
| U04 — списки и счётчики | [SSR пустых окон и локальная БД](./U04-LOCAL-EVIDENCE.md): актуальные counts на create/hide/restore/move, позднее окно сохраняет общий итог | Полный HTTP/навигация, concurrent triggers/cascade |
| U05 — discovery | [Search](./U05-LOCAL-EVIDENCE.md), [Tags/Tag](./U05b-LOCAL-EVIDENCE.md), [Popular/Unanswered](./U05c-SOURCE-EVIDENCE.md): реальный Router/SSR с fixture, локальный SQL для Popular/Unanswered. Подтверждены ложные глобальные empty, неправильные URL точечных тегов, потеря языка и включение позднее referenceTime | Actual SQL Search/Tags matrix и полный browser/deployed redirects, concurrency |
| U06 — тема | [Локальный PostgreSQL](./U06-SOURCE-EVIDENCE.md) 51 post и реальные окна/номера/tombstones; отдельный Chromium показал исчезнувший мобильный номер | Полный браузерный скролл/Clipboard/legacy, single-fetch, стабильность ordinal между конкурентными публикациями |
| U07 — Help | [Режимы/фильтры](./U07a-HELP-FILTER-EVIDENCE.md) на изолированном Router, [похожие вопросы](./U07b-SIMILAR-LOCAL-EVIDENCE.md) через action и реальный SQL | Mode SQL матрица, 100/101, ACL и browser revalidation/черновик. Смысл фильтров не менялся |
| U08 — Editor | [Chromium режимы](./U08a-EDITOR-BROWSER-EVIDENCE.md), [вставка](./U08b-CLIPBOARD-BROWSER-EVIDENCE.md) на реальном смонтированном компоненте. Подтверждены сброс Simple при вводе в строку из LF, изменение переносов, работа Bold в Preview, удаление выделения при пустом plain и late target | Настоящая системная IME/Clipboard, production forms/hydration, дополнительные режимы/матрица фокуса, отсюда нет продуктового PASS |
| U09 — публикация | [Три normal text actions](./U09a-TEXT-PUBLICATION-LOCAL-EVIDENCE.md) и [replay/rollback](./U09b-REPLAY-ROLLBACK-LOCAL-EVIDENCE.md) с actual repo transactions, persisted read, 302/409 и receipts | Связь с реальным браузером/Worker, network/ambiguous ACK/conflicts/roles, вложения |
| U10 — правка | [Одна текстовая правка + no-op/stale/replay](./U10a-POST-EDIT-LOCAL-EVIDENCE.md), точная ревизия и admission/read-back | История и title/source changes, browser recovery/rebase, retention/attachments, настоящая auth |
| U33 — миграции | [84 SQL миграции с нуля](./U33-ISOLATED-MIGRATION-REPLAY.md) на локальном PGlite PostgreSQL 17.5 | Upgrade с реальными данными, manifest/ACL, grants, Worker/Hyperdrive/Neon и действительные roles |

Остальные U11–U32/U34 не засчитываются по этому листу; предыдущие разрозненные findings сохранены для финальной сверки, но не считаются завершённой приёмкой. U35 и подготовка Stage 6 заблокированы до чистого полного аудита после согласованных исправлений и мержа. Никаких изменений основного кода/CI/production в этих проверках.
