# Vico Forum — итог разрешённого аудита по исходникам

Снимок `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Пройдены **34 блока по коду**, с выборочными локальными подтверждениями. Остальные браузерные/изолированные DB проверки — [отдельно](CODEX-VERIFICATION-BACKLOG.md); U35 и внешняя приёмка Stage 6 не запускались. Сквозного PASS нет. Правки продукта, CI и Codex не запускались.

## По моделям

**51 первопричина с установленным авторством среди шести сравниваемых моделей** — нижняя граница, не число всех дефектов. Несколько моделей могут независимо найти один корень. Подтверждённые проблемы без сохранившегося автора остаются в общем реестре. Отдельно помечены условные находки отключённой ветки и отличия [текущего main от снимка](PIN-TO-MAIN-DELTA-2026-12-11.md). Эксклюзивы и промахи считаются только по одинаковым отчётам завершённых волн, не по недостающим историческим отчётам.

| Модель | Нашла, не менее | Эксклюзивные находки | Эксклюзивные промахи | Снятые тревоги, минимум по доступным отчётам |
|---|---:|---:|---:|---:|
| GPT-6.2 Astra | 33 | 6 | 0 | н/д |
| GPT-6.2 Sol | 30 | 4 | 0 | 2 |
| GPT-6.1 Terra | 12 | 0 | 0 | 1 |
| GPT-6.1 Sol | 13 | 0 | 0 | н/д |
| GPT-6 Astra | 15 | 1 | 0 | н/д |
| GPT-6 Sol | 9 | 0 | 1 | н/д |

**Эксклюзив**: дефект зафиксирован только в одном из сопоставимых отчётов и подтверждён. **Эксклюзивный промах**: пять из шести независимо зафиксировали один корень, а полный отчёт шестой модели его не назвал. Это наблюдение по отчётам, не суждение о способности модели. GPT-6 Sol одна не отметила разрыв визуального и клавиатурного порядка в мобильной шапке: [U03](U03-INDEPENDENT-SIX-2026-12-11.md). Более ранние находки авторов за пределами этой шестёрки сохранены в общем реестре, но не входят в таблицу и её счёт.

| Эксклюзив в сопоставимом задании | Модель | Подтверждение |
|---|---|---|
| Английский стоит раньше другого настроенного запасного языка | GPT-6.2 Astra | [условно по коду](U30-INDEPENDENT-SIX-2026-12-11.md) |
| Обрезается Unicode-инициал в нескольких карточках | GPT-6.2 Astra | [код](U30-INDEPENDENT-SIX-2026-12-11.md) |
| Направление стрелки изменения в ивритском журнале выглядит обратным | GPT-6.2 Sol | [код; без браузера](U30-INDEPENDENT-SIX-2026-12-11.md) |
| Нельзя процитировать выбранный фрагмент раскрытого оригинала | GPT-6.2 Sol | [код; без браузера](U31-INDEPENDENT-SIX-2026-12-11.md) |
| Навигационная копия заголовка теряет собственный язык и направление | GPT-6.2 Astra | [код; отдельный потребитель от U05](U31-INDEPENDENT-SIX-2026-12-11.md) |
| Сбой доставки после сохранения задачи не объяснён | GPT-6.2 Sol | [только выключенная ветка](U32-INDEPENDENT-SIX-2026-12-11.md) |
| Планировщик может принять работу без одного подходящего адаптера | GPT-6.2 Astra | [условно, только выключенная ветка](U32-INDEPENDENT-SIX-2026-12-11.md) |
| Сбой чтения состояния помечает показанный перевод недоступным | GPT-6.2 Astra | [только выключенная ветка](U32-INDEPENDENT-SIX-2026-12-11.md) |
| Повтор со старого экрана выдаёт внутреннюю ошибку вместо неуспеха | GPT-6.2 Astra | [только выключенная ветка](U32-INDEPENDENT-SIX-2026-12-11.md) |
| Отказ rollback при чтении структуры скрывает исходное исключение | GPT-6 Astra | [условно по коду](U33-INDEPENDENT-SIX-2026-12-11.md) |
| Вход через шапку восстановления теряет исходную страницу | GPT-6.2 Sol | [код; сам вход остаётся](U34-INDEPENDENT-SIX-2026-12-11.md) |

[Детальный список дефектов и отклонённых предположений](DEFECT-INVENTORY-INDEX.md) · [Разбор по моделям и первичные опоры](MODEL-DEFECT-ATTRIBUTION.md) · [Открытая проверка исполнения](CODEX-VERIFICATION-BACKLOG.md).

## Снятые тревоги и открытые вопросы

[Журнал: кто поднял и кто снял тревогу, восстановленные доказательства и правило для новых проверок](FINDING-REVIEW-LEDGER.md).

- **GPT-6.2 Sol — две опровергнутые промежуточные находки:** якобы отсутствующие ключи переводов оказались записаны в кавычках; якобы необработанный невалидный Markdown уже попадает в специальную ветку конечной ошибки. Отчёты исправлены самими проверяющими, в дефекты не засчитано.
- **GPT-6.1 Terra — одна снятая промежуточная гипотеза:** обычная кнопка публикации якобы может отправить пустое скрытое поле до гидратации. Общая форма блокирует кнопку до готовности. Это гипотеза, снятая после сверки, не дефект из финального отчёта.
- **Без надёжной индивидуальной разбивки:** общий вывод о том, что рабочий Worker использует необработанные права, снят после проверки [композиции AP-10](AP10-COMPOSITION-CORRECTION-2026-12-11.md). Не приписываем его модели без исходного отчёта.
- **Не подтверждено — не значит опровергнуто.** В [списке открытых проверок](CODEX-VERIFICATION-BACKLOG.md) есть случаи, которым нужны браузер или база. Они не являются ложными тревогами, пока их не опровергли. Для остальных моделей ставим «н/д», а не выдуманный ноль: общей истории промежуточных отзывов нет.

## Покрытие

Ссылка каждой строки ведёт на одно из основных свидетельств блока; [сводная карта](MAP-UNION-2026-12-10.md), [журнал локальных запусков](EXECUTION-LEDGER-2026-12-10.md) и полные подотчёты содержат соседние признаки. Прочтение и единичный локальный сценарий не означают полной сквозной приёмки блока.

| Блок | Объём | Свидетельство |
|---|---|---|
| U01 | Worker → Router → document/data/action, root/404/API | [отчёт](U01-U02-LOCAL-EVIDENCE.md) |
| U02 | Реестр локалей, root negotiation, явное URL, fallback | [отчёт](U01-U02-LOCAL-EVIDENCE.md) |
| U03 | Shell, ссылки/шапка, ошибки, тема оформления | [отчёт](U03-INDEPENDENT-SIX-2026-12-11.md) |
| U04 | Главная → категория → раздел, Help-исключение | [отчёт](U04-LOCAL-EVIDENCE.md) |
| U05 | Search, Popular, Unanswered, Tags/Tag | [отчёт](U05-LOCAL-EVIDENCE.md) |
| U06 | Тема, прямые ссылки, окна, ответы и best answer | [отчёт](U06-SOURCE-EVIDENCE.md) |
| U07 | Семь Help-режимов, наборы фильтров, похожие вопросы | [отчёт](U07b-SIMILAR-LOCAL-EVIDENCE.md) |
| U08 | Editor Simple/Advanced/Preview/Split, Markdown, clipboard, IME | [отчёт](U08b-CLIPBOARD-BROWSER-EVIDENCE.md) |
| U09 | Новая обычная тема, Help, reply | [отчёт](U09b-REPLAY-ROLLBACK-LOCAL-EVIDENCE.md) |
| U10 | Собственная правка поста/заголовка, старая ревизия, history/source correction | [отчёт](U10a-POST-EDIT-LOCAL-EVIDENCE.md) |
| U11 | Upload/cancel, generation, retained/new refs, download/cleanup | [отчёт](U11a-ATTACHMENT-NORMAL-LOCAL-EVIDENCE.md) |
| U12 | Цитата, mention selection, новый или отредактированный пост | [отчёт](U12a-QUOTE-MENTION-LOCAL-EVIDENCE.md) |
| U13 | Solved/best answer, Help quality, signals/duplicate/dispute | [отчёт](U13a-SOLUTION-LOCAL-EVIDENCE.md) |
| U14 | Watch, Bookmarks, Topic Mute, Block, раскрытие скрытого для зрителя | [отчёт](U14-SYNTHESIS-2026-12-10.md) |
| U15 | Read cursor, first unread, уведомления и badge | [отчёт](U15-SYNTHESIS-2026-12-10.md) |
| U16 | Public/own/Admin/Owner profile, Privacy и presence | [отчёт](U16-SYNTHESIS-2026-12-10.md) |
| U17 | Email/Google login, signup/challenge/verification/resend/recovery, wildcard Better Auth | [отчёт](U17-SYNTHESIS-2026-12-10.md) |
| U18 | Account security: email, password, link/unlink, отзыв сессий, logout | [отчёт](U18-SYNTHESIS-2026-12-10.md) |
| U19 | Пять Settings surfaces и browser/account persistence | [отчёт](U19-INDEPENDENT-WAVES-2026-12-10.md) |
| U20 | Fresh RBAC, overrides, Owner, AP‑10, прямые и contextual entrypoints | [отчёт](U20B-INDEPENDENT-WAVES-2026-12-10.md) |
| U21 | Ordinary Admin, Users, защищённая история, быстрые действия | [отчёт](U21A-INDEPENDENT-WAVES-2026-12-10.md) |
| U22 | Create/rename/reorder/reparent, Move, destination/context | [отчёт](U22A-INDEPENDENT-WAVES-2026-12-10.md) |
| U23 | Pin, close/reopen, Hide/Restore; guarded hidden inspector/assets | [отчёт](U23A-INDEPENDENT-WAVES-2026-12-10.md) |
| U24 | Меры create/change/lift/expiry, пересечения и отдельная апелляция | [отчёт](U24B-INDEPENDENT-WAVES-2026-12-10.md) |
| U25 | Attention Signals/Complaints/Security, mode/group, leases/priority | [отчёт](U25A-INDEPENDENT-WAVES-2026-12-10.md) |
| U26 | Complaint submission/revision/evidence → priority/triage/review/Decision | [отчёт](U26B-INDEPENDENT-WAVES-2026-12-10.md) |
| U27 | Complaint participant result, resolved History, Appeals и inbox | [отчёт](U27B-INDEPENDENT-WAVES-2026-12-10.md) |
| U28 | Owner деактивация и unified profile | [отчёт](U28A-INDEPENDENT-WAVES-2026-12-10.md) |
| U29 | Owner Overview, 12 areas/35 monitors, scoped/global History, telemetry | [отчёт](U29B-INDEPENDENT-WAVES-2026-12-10.md) |
| U30 | UI catalog/RTL, manual+persisted bundles и SSR hydration | [отчёт](U30-INDEPENDENT-SIX-2026-12-11.md) |
| U31 | Переводы текущих title/body, exact revision и показ оригинала | [отчёт](U31-INDEPENDENT-SIX-2026-12-11.md) |
| U32 | Generation, allowance, Queue, claim/retry, provider и publication | [отчёт](U32-INDEPENDENT-SIX-2026-12-11.md) |
| U33 | Миграции, manifest/ACL, транзакции, deadlines, совместимость | [отчёт](U33-INDEPENDENT-SIX-2026-12-11.md) |
| U34 | Совместимость старых маршрутов и утверждённо незавершённые функции | [отчёт](U34-INDEPENDENT-SIX-2026-12-11.md) |
| U35 | Deploy/изоляция, DNS/OAuth/mail/challenge, внешние Queue/R2, backup/restore, smoke | Stage 6 открыт, не запускался |
