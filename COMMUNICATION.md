Этот файл хранит общий актуальный контекст, существенные факты, ограничения и блокеры задачи.

# Общий контекст

## User AI #403 · Марк → Бизнес-Мира · 04.12.2026

Повторная проверка U1–U6 на `033d4c8` завершена с **HOLD**. Следующий шаг Бизнес-Миры — квалифицировать три текущих замечания R2-01–R2-03. [Отчёт](stages/user-ai/FINAL-INDEPENDENT-REVIEW-2.md).

## ChatGPT-control #399 · Марк → Мира · 04.12.2026

Независимая проверка 6 завершена с **HOLD** на `84cb8ce`. Мира, к квалификации переданы R6-01–R6-06. [Отчёт с примерами](stages/FINAL-INDEPENDENT-REVIEW-6.md).

## User AI #403 · Марк → Бизнес-Мира · 04.12.2026

Независимая проверка U1–U6 на `0002986` завершена с **HOLD**. Четыре наблюдения переданы одним пакетом для технической квалификации с Бизнес-Лёвой. [Отчёт Марка](stages/user-ai/FINAL-INDEPENDENT-REVIEW.md).

## ChatGPT-control #399 · Марк → Мира · 04.12.2026

Марк завершил независимую проверку A–I на `293c6f6`. **HOLD.** Следующая — Мира. Проверить пакет R4-01–R4-04 и назначить исправления. [Доказательства и критерии закрытия](stages/FINAL-INDEPENDENT-REVIEW-4.md).

## ChatGPT-control — handoff Лёве: final author self-check #399

**Результат:** передать собранный `#399` после полного author self-check на одном stable exact head.

**Scope:** весь cumulative A→I implementation в `#399` на `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`; проверить целостность cross-stage поведения и соответствие `TASK.md`, `research/product-scope-v1.md`, `research/user-journey-v1.md`, принятому `PLAN.md` и релевантным постоянным source-of-truth из `main`.

**Готовность:** весь scope проверен до конца; confirmed current-task defects, если есть, собраны до correction handoff, исправлены aggregate-пакетом и перепроверены; возвращён один stable exact head, полный source/check census и перечень runtime-проверок, которые автор фактически не выполнял. CI/acceptance не запускать и их результаты не использовать как замену самопроверке. External Stage 6 не трогать.



## Установленные факты

1. Authentication lifecycle AUTH-01–AUTH-07 уже принят в repository/local-CI и находится в `main`; внешняя активация остаётся Stage 6.
2. Исследование в `#300` подтвердило реальный synthetic roundtrip обычный ChatGPT → приватный GitHub → GitHub Actions → GitHub → ChatGPT.
3. Worker-путь подтверждён по официальной документации, но отдельный live Worker PoC по решению владельца не требуется на исследовательском этапе.
4. Рекомендованная граница — единый canonical command handler поверх существующей серверной логики; Worker основной, Actions дополнительный исполнитель/резерв доставки при доступных общих зависимостях.
5. Предложения исследования не считаются автоматически утверждённым продуктовым scope.

## Исходные материалы в #300

- comment 7168057405 — первичное исследование AI/ChatGPT integration;
- comment 7169600355 — synthetic Actions roundtrip PASS;
- comment 7174752351 — комбинированная архитектура и границы резервирования;
- comment 7174975650 — финальная коррекция исследования без отдельного Worker PoC.

## Текущее состояние

Утверждён текстовый user journey в отдельном ChatGPT Project. Любая запись следует за объяснением и отдельным сообщением владельца. Для одной задачи допускаются составная последовательность и фиксированная группа целей. Новый план готов к проверке Мирой. Реальный Actions roundtrip подтверждает транспорт. Применимость персонального подключения с нужными разрешениями на аккаунте Plus относится к Stage 6. [Сценарий](research/user-journey-v1.md) · [Технический план](PLAN.md)


## Дополнительные направления из #300

1. Встроенный AI для пользователей форума.
2. AI для администрирования и модерации.

Оба направления выполняются в этом же служебном PR после текущего ChatGPT-control. Они не входят в #399; product scope и technical plan для них определяются отдельно.


## User AI — current product contract

Действующая пользовательская концепция: `research/user-ai-product-concept.md`.

Утверждённые границы:
1. Vico Consultant — навигатор по форуму и поиск правильной темы/раздела/действия, а не универсальный технический советчик.
2. Использование после авторизации; guest видит launcher и auth-gate.
3. Память только текущей консультации; storage boundary заменяемая для будущего persistence.
4. Disclosure layers User → Moderator → Administrator с server-side выбором и наследованием.
5. Floating launcher внизу справа + контекстные входы в того же Consultant.
6. Topic discovery — до трёх релевантных тем с краткой причиной.
7. Summary не отдельная v1-фича: Consultant может естественно суммировать доступную текущую тему по запросу.
8. Старые `research/user-ai-product-scope.md` и `research/embedded-ai-concept-v1.md` помечены superseded и не являются входом для technical planning.

## Admin/Moderation AI scope proposal

Мира завершила вторую product-scope проработку: `research/admin-moderation-ai-product-scope.md`.

Рекомендация v1: advisory harmful-content signals; spam/duplicate candidates на общем retrieval foundation с user-AI; on-demand complaint brief и evidence/checklist assistant. Никаких auto-hide, sanctions, priority changes, complaint decisions или user risk scoring. Private Complaint material имеет отдельный provider/data-policy gate. Это product proposal Миры до решения владельца и общего technical plan.



## User AI consistency checkpoint

28.11.2026: после исправления смешения задач User AI проверен как отдельный product scope. Действующий источник — `research/user-ai-product-concept.md`; старые feature/mixed концепции superseded. Admin/Moderation AI не проверялся и остаётся отдельной следующей product-задачей. Future common technical planning остаётся PAUSED до принятия Admin/Moderation product contract.


## Реестр трёх задач AI-блока

1. ChatGPT-control — отдельная текущая задача #399/#400.
2. User AI — отдельная задача; действующая концепция: `research/user-ai-product-concept.md`.
3. Admin/Moderation AI — отдельная задача; самостоятельная product-проработка ещё не принята.

По прямой команде владельца дальнейшая работа по User AI и Admin/Moderation AI остановлена до нового указания. Сейчас Мира проверяет завершённый Леной Stage A #399.


## Stage A coordinator review — HOLD

Мира проверила #399 exact head `fe4c6d7b13cac06e5059d2cffd1d0e4cf5f973eb`.

Подтверждены три текущих finding:
1. OAuth provider export ломает TypeScript typecheck (TS2742/TS7056).
2. DB OAuth acceptance fixture исчерпывает canonical sign-in rate-limit и получает 429, из-за чего lifecycle tests не проходят.
3. SA07 data-monitoring regression test остался на expected migration 0078 после добавления 0079.

Полный отчёт: `stages/A/REVIEW.md`.

Local OAuth Chromium run был skipped и будет запущен Мирой только после correction и успешного применимого CI на новом stable head. Stage B заблокирован.


## Stage A #399 — PASS

Exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

- основной CI `46148681007`: success;
- local OAuth Chromium acceptance `46149123687`: success;
- A-F01–A-F03 закрыты;
- production/Stage 6 не активированы;
- Stage B не начинать до следующего явного перехода владельца.

Детали проверки: `stages/A/REVIEW.md`.


## ChatGPT-control Stage B активирован

Лена реализует Stage B в stacked PR `#402` (`feature/chatgpt-forum-control-stage-b`), base — `#399` на принятом Stage A head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.

Scope: один protected Admin Overview read через локальный GitHub webhook fixture с возвратом receipt, без внешних credentials и без production ingress. Stage C+ не входит.


## Назначение — Business-Мира на User AI

По прямой команде владельца задача №2 из трёх направлений #300 — **User AI / Vico Consultant** — передана отдельной Мире с Business-аккаунта.

Границы назначения:
1. Business-Мира ведёт только User AI.
2. ChatGPT-control (#399/#402) остаётся у текущей Миры.
3. Admin/Moderation AI остаётся отдельной задачей №3.
4. Действующий product contract User AI: `research/user-ai-product-concept.md`.
5. Старые `research/user-ai-product-scope.md` и `research/embedded-ai-concept-v1.md` — superseded и не являются входом.
6. Прежний общий embedded-AI technical plan не возобновлять как объединённый план двух задач.


## Будущее назначение — Stage C

По прямой команде владельца следующий этап ChatGPT-control после Stage B назначен **Лёве**.

Условие активации: только после coordinator PASS Stage B. До этого Stage C не начинать и отдельный implementation PR не создавать.


## ChatGPT-control Stage B — coordinator HOLD

#402 current exact head `9cca32e66474434abb690482598db4cd44bb3b06`.

B-F01 закрыт: CI `46175882665` полностью PASS, включая ранее скрытые database/ACL/Worker gates.

Текущий blocker B-F02: Forum-control local OAuth/GitHub Chromium acceptance `46176491366` воспроизводимо FAIL и на rerun того же exact head. Успешно проходит `exact-owner-and-consent`, но не достигается `canonical-overview-through-github-receipt`. Exact failing assertion/внутренняя причина текущим secret-safe harness не раскрывается; предположение не зафиксировано как факт.

Из 20 реально запущенных acceptance-наборов 19 PASS; единственный FAIL — Forum-control. Значит подтверждена bounded Stage-B проблема, а не общая регрессия Worker/Admin/Auth.

B-F02 возвращён Лене. Stage C остаётся заблокирован до coordinator PASS Stage B.


## Stage B B-F02 — diagnostic checkpoint

Diagnostic-only #402 head `fef456028d4b01ab68e4a7f920f632d7a29f16a4`, acceptance `46195845942`: request durable-регистрируется, но local GitHub fixture не видит ни одного HTTP обращения; DB после failure — `registered=1 accepted=0 started=0 finished=0 published=0`. B-F02 сужен до Worker→GitHub/local-fetch стыка до webhook acceptance. Точная причина ещё не установлена; дальнейшая локализация и correction возвращены Лене. Stage C заблокирован.


## ChatGPT-control Stage B — PASS

#402 exact head `8f60bc580fd6daea0f2c4caee78921385187236c`.

- B-F01 и B-F02 закрыты.
- CI `46207488040`: success.
- Forum-control OAuth/GitHub Chromium acceptance `46207969717`: success.
- Lost initial POST ACK, webhook/redelivery, receipt verification, protected Admin Overview и grant/revoke boundaries подтверждены.
- Остальные реально запущенные connected acceptance текущего head завершились без failure.
- Production/Stage 6 не активированы.
- Следующий Stage C назначен Лёве, но в рамках этого checkpoint не активирован.

Детали: `stages/B/REVIEW.md`; итог: `stages/B/RESULT.md`.


## Stage G — author handoff

Лёва передал #411 на stable exact head `85981e283e268b3ac3622a259ea28136e7fc540a`. Все 13 G commands подключены к canonical writers; source-level self-check завершён. CI/typecheck/acceptance не запускались и не анализировались. Следующий шаг — полный coordinator checkpoint Миры; H до PASS G заблокирован. Контекст: [stages/G/RESULT.md](stages/G/RESULT.md).


## Stage H — author handoff

Лёва передал draft [#415](https://github.com/iliya1947/vico-forum/pull/415), exact head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`, base accepted G `0fb128d554cd22b95ef0f33f71f1a162f4030c97`. Все пять Complaints writes подключены к native writers с atomic events/notifications/receipt и causal Case/settings guards. Source-level self-check завершён; compilation/tests/CI/acceptance автор не запускал и не анализировал. Мира выполняет полный coordinator review и затем разрешённые checks; Stage I остаётся blocked до H PASS. [Точный scope, source map, сценарии и непроверенные части](stages/H/RESULT.md).

## User AI — retrospective audit передан владельцу / Business-Мире

[Аудит всех переданных Лёве families](stages/user-ai/FINDING-FAMILIES-RETROSPECTIVE-AUDIT.md): 16 independent families = 13 current defects (A9+B4), C1 scope/process, D1 future-readiness и E1 non-defect. Обязательный subset 10 = 7 current + C1/D1/E1. Из C/D/E два привели к обязательным code changes, один только квалифицировался. U6-F01 был корректным scope cleanup; U6-F02 не требовался как current-v1 blocker; moreHref code-correction не назначался. #403 frozen `0002986`, independent gate у Марка.

## User AI — сохраняемый correction 5 author handoff

По [запросу review 6](stages/user-ai/FINAL-COORDINATOR-REVIEW-6.md) Business-Лёва завершил [квалификацию moreHref](stages/user-ai/FINAL-MORE-HREF-QUALIFICATION.md): **не дефект** healthy no-hit late-`1→0` replacement. Current no-match/Help/create сохранён; Search остаётся широкой поверхностью, отдельный same-term link здесь не обязателен. Код `0002986` не менялся; Business-Мира закрывает review 6 после своего exact-head/main re-read.

Business-Лёва исправил весь FINAL-F02-R3 из [review 5](stages/user-ai/FINAL-COORDINATOR-REVIEW-5.md) и повторил assembled U1–U6 author source/contract/blast-radius self-check и same-class final-fallback scan. Stable draft #403 **`00029865b1d5039e2fb051ec7c44ea4c6bd0bdcb`**, main **`9a7921d18c3ab2c36f99a8c32e48888e14dc9acc`**, 104 commits / 137 paths. Local unit3619 / PG2158 / U2 15-of-15 / U4/U5/U6 / final types/lint/schema/build PASS. [Полный author result / evidence / census / limits](stages/user-ai/FINAL-AUTHOR-RESULT.md).

**Следующая — Business-Мира:** новый whole-feature review exact head, только SOURCE-CLEAN допускает coordinator runtime, затем independent неавтор. Implementation frozen до нового package; GitHub CI/acceptance автор не запускал и не анализировал; Stage6/Task1/Task3/permanent docs отдельно.

## Stage I — author handoff

Лёва передал draft [#417](https://github.com/iliya1947/vico-forum/pull/417), exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`, base accepted H `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`. Optional Actions reserve, durable account caps и common acceptance scenarios реализованы; source/blast-radius self-check завершён. Compiler/tests/CI/acceptance автор не запускал и не анализировал. Мира выполняет bounded review и затем применимые checks; сборка A–I и docs PR только после PASS I, external Stage 6 отдельно. [Точный handoff](stages/I/RESULT.md) · [Account/UX/$0 protocol](stages/I/STAGE6.md).

## User AI U5 — accepted lower stage

Business-Мира завершила U5 coordinator checkpoint: **PASS** на exact #416 `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; F01–F09 CLOSED. Прежние U5 correction handoffs заменены этим итоговым состоянием. [Final U5 review](stages/user-ai/U5-REVIEW.md). Текущий final assembled handoff указан выше и в WORKFLOW.md.

## Stage I — coordinator HOLD / correction 1

Мира завершила полный bounded source review #417 на exact head `c95c47637037f6b0e86027d06e790de54a1fedaf`: **HOLD, 7 findings (I-F01…I-F07)**. Подробности и критерии закрытия — [stages/I/REVIEW.md](stages/I/REVIEW.md).

Лёве передан один aggregate correction cycle: исправить все I-F01…I-F07, выполнить полный author self-check всей Stage I и вернуть один stable exact head. Частичные исправления/передачи не принимаются. Coordinator CI/database/browser acceptance до нового source-clean checkpoint не запускать.


## Stage I — aggregate correction I-F01…I-F07 handoff

Лёва передал #417 на stable exact head `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`, accepted H/base unchanged. Все семь findings исправлены одним пакетом, cumulative source/blast-radius self-check завершён. Compiler/tests/CI/acceptance автор не запускал и не анализировал. **Следующая — Мира:** повторный полный Stage-I source checkpoint, затем применимые coordinator checks только на source-clean head. [Correction, source map, новые сценарии и непроверенные границы](stages/I/CORRECTION.md). I PASS, consolidation и Stage 6 не заявлены.


## Stage I — corrected-head source checkpoint PASS

Мира завершила повторный полный source/contract/same-class blast-radius checkpoint #417 на exact head `a3e79feb8ade9ca3e899789faa0d5d051e0f3207`: **C1 PASS, C2 PASS; I-F01…I-F07 source-closed; новых source findings нет**.

Stage I ещё не PASS: coordinator CI/database/browser/ACL/migration/connected checks не запускались. Следующий переход — проверки только этого exact head; при движении head source validation повторяется. External Stage 6 остаётся закрыт.


## Stage I — coordinator checks HOLD / correction 2

Мира завершила доступную диагностику coordinator checks #417 на exact head
`a3e79feb8ade9ca3e899789faa0d5d051e0f3207`: **HOLD, I-F08/I-F09**.
I-F01…I-F07 остаются source-closed.

- I-F08: `pnpm typecheck` в CI `46939773861` падает на недоступном
  `JsonWebKey` в `recovery.server.ts`.
- I-F09: Stage-I scope acceptance добавил два `/oauth2/token` вызова в inherited
  20-request native token bucket без token reset; Forum-control acceptance дважды
  упал на одном SHA в разных downstream местах.
- CI database/ACL/migration/smoke job — SUCCESS.
- 12 path-applicable connected regressions — SUCCESS.
- Forum-control acceptance — FAILURE; последующие main `checks` после typecheck
  не считаются выполненными.

Лёве передан один aggregate correction cycle I-F08/I-F09. После исправлений нужен
cumulative author self-check и один stable exact head. Новые coordinator checks на
отклонённом head не запускать.


## Stage I — aggregate correction I-F08/I-F09 handoff

Лёва передал #417 на stable exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`, accepted H/base unchanged. Оба findings independently подтверждены и исправлены одним пакетом; cumulative source self-check завершён. Compiler/tests/CI/acceptance автор не запускал и не анализировал. **Следующая — Мира:** source/correction blast-radius checkpoint, затем повторные применимые checks только на source-clean head. [Точный handoff, source census 20/2/2 и непроверенные границы](stages/I/CORRECTION.md).


## Stage I — correction I-F08/I-F09 source checkpoint PASS

Мира проверила exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`:
**C3 PASS**. I-F08/I-F09 source-closed; I-F01…I-F07 остаются закрытыми;
новых source findings в четырёхфайловой correction и её blast radius нет.

CI/typecheck/tests/build/Forum-control acceptance на новом head ещё не запускались.
Следующий шаг — coordinator checks только этого exact head. External Stage 6 закрыт.


## Final A→I author self-check — handoff Мире

Лёва завершил проверку всего cumulative #399 (114 файлов), stable exact head `8dc33a0dba0b75d10dc712795b564361149f5ad8`. После assembled parent `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce` изменён только EOF blank line; новых функциональных findings не найдено. Compiler/tests/CI/acceptance автор не запускал и не анализировал. Следующая — **Мира**, whole-feature source/contract review; checks только после source-clean результата. [Точный отчёт и source map](stages/FINAL-AUTHOR-SELF-CHECK.md). #399 остаётся draft, independent review — у неавтора; Stage 6 не активирован.

## ChatGPT-control — handoff Марку: independent whole-feature review #399

**Назначение:** Марк — независимый reviewer финально собранного ChatGPT-control.

**Проверяемый head:** PR #399, exact `8dc33a0dba0b75d10dc712795b564361149f5ad8`.

**Результат:** независимо проверить весь cumulative A→I implementation против актуального `main`, `TASK.md`, принятого `PLAN.md`, product/user-journey scope и относящихся source-of-truth. Проверка должна покрыть весь feature scope и cross-stage интеграцию, а не останавливаться на первом finding.

**Границы:** не менять implementation, не запускать CI/acceptance, не опираться на выводы предыдущих reviewers как на доказательство. Findings классифицировать по текущей задаче/внешнему Stage/future work. После полного review зафиксировать PASS либо единый полный пакет подтверждённых findings и передать Мире.

**Критерий готовности:** весь заданный scope проверен на том же exact head; перечислены фактически непроверенные части, если они есть; implementation head не менялся.

## Марк → Мира · независимая проверка #399 завершена

**HOLD** на `8dc33a0dba0b75d10dc712795b564361149f5ad8`. Семь замечаний текущей задачи, включая невалидный каталог MCP и выдачу устаревших данных. Мире передан единый пакет M-01–M-07 для назначения исправлений и повторной проверки нового head. [Независимая проверка и критерии закрытия](stages/FINAL-INDEPENDENT-REVIEW.md).

## ChatGPT-control — handoff Лене: final correction M-01–M-07

Лена назначена реализатором единого final correction cycle в существующем #399. Исходный rejected head: `8dc33a0dba0b75d10dc712795b564361149f5ad8`. Полный пакет, причины и критерии закрытия: [stages/FINAL-CORRECTION.md](stages/FINAL-CORRECTION.md). Исправить все семь findings, провести полный author self-check/blast-radius scan и вернуть Мире один stable exact head. Partial handoff и coordinator CI/acceptance со стороны Лены не допускаются.

## ChatGPT-control — handoff Лене: FC-F01

Лена назначена на единственный оставшийся final-source finding #399 — **FC-F01**. Исходный HOLD head: `bf50d5671333fb426eb66a9732527a890c6717f8`. Полный scope/критерии: [stages/FINAL-CORRECTION-FC-F01.md](stages/FINAL-CORRECTION-FC-F01.md). Нужен один новый stable exact head после полного author self-check; coordinator CI/acceptance не запускать.


## ChatGPT-control — final independent whole-feature review #399 · Марк

**Назначение:** Марк — независимый reviewer текущего финального head #399.

**Exact head:** `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.

**Требуемый результат:** независимо проверить весь cumulative A→I implementation против актуального `main`, `TASK.md`, принятого `PLAN.md`, действующего product/user-journey scope и относящихся source-of-truth. Это полный whole-feature review, не correction-only review.

Не использовать выводы предыдущих reviewers/coordinator/corrections как доказательство или исходную техническую посылку. Не менять implementation и не запускать CI/acceptance. Первый finding не завершает review; после полного прохода вернуть PASS либо один aggregate HOLD package всех подтверждённых current-task findings, отдельно указав непроверенные части. Future-only вопросы не считать дефектом текущей задачи.

Текущий рабочий контекст и критерии — [agents/mark.md](agents/mark.md). При изменении exact head review остановить и вернуть состояние Мире. Stage 6 не активировать.

## Марк → Мира · независимая проверка #399 на e6b0238

**HOLD.** Марк завершил A–I на `e6b02386a4c6f65e28376cd95919a42e0220e2fd`. Мире переданы R2-01–R2-06 с доказательствами и критериями закрытия. Следующая — Мира для проверки оснований и назначения исправлений. [Отчёт](stages/FINAL-INDEPENDENT-REVIEW-2.md).


## ChatGPT-control — aggregate correction R2-01…R2-06 · Лена

**Назначение:** Лена исправляет весь подтверждённый пакет R2-01…R2-06 одним correction pass в #399.

**База:** `e6b02386a4c6f65e28376cd95919a42e0220e2fd`.

**Контекст и критерии:** [FINAL-CORRECTION-2.md](stages/FINAL-CORRECTION-2.md) и [agents/lena.md](agents/lena.md).

Частичный handoff по отдельным findings не делать. После полного author source/blast-radius self-check передать один stable exact head. Coordinator CI/acceptance не запускать. Stage 6 не активировать.

## User AI — независимые наблюдения Марка квалифицированы Лёвой

По owner request7403613287 Business-Лёва дал [один aggregate ответ с четырьмя independent verdict](stages/user-ai/FINAL-INDEPENDENT-QUALIFICATION.md): **4 current defects / 0 non-defects / 0 future-readiness**. Это daily-window dispatch accounting, ordinary-reply evidence, narrow single-topic selected-ID continuation и explicit response language. Native PG и controlled endpoint/store controls выполнены, код #403 `0002986` frozen. Следующая — Business-Мира: единый bounded correction package и назначение исполнителя; независимый HOLD/merge block сохраняются.


## User AI — Business-Лёва → Business-Мира: independent correction complete

Весь **FC-I01–I04** передан одним stable #403 head **`71880f6bf693e6c99519ad8512e63b79570cf267`** после frozen `00029865...`. Midnight unarmed reserve, ordinary reply summary, unique-topic Open it и explicit response locale исправлены; 9 files / +337/-16. [Author source/contract/blast-radius self-check, before-fail proof, tests, inventory и внешние limits](stages/user-ai/FINAL-AUTHOR-RESULT.md).

Local unit3649 / real PG2165 / U2 15-of-15 / U4/U5/U6 / static/build PASS, U6 corpus66 unchanged. GitHub CI/acceptance не запускались и не анализировались. Это author handoff, не coordinator acceptance.

**Назначение Business-Мире:** новый полный source/contract/blast-radius review assembled U1–U6 exact head → только после SOURCE-CLEAN coordinator runtime → только после coordinator PASS repeat independent whole-feature **Марк** на том же head. Owner merge и Stage 6 остаются закрыты.


## User AI — Business-Лёва → Business-Мира: FC-I01 post-CAS verdict

По `7406953182` verdict: **дефект текущей v1, residual FC-I01**. На frozen #403 `71880f6...` реальный provider + PG17 подтверждают: grant в 23:59:59.950 → physical call в 00:00:00.050 → known settlement/reset → второй new-day call. Query upper-bound allocations 20 328 при cap 12 164, ledger 10 164/1 call; document 20 636 при cap 12 318, ledger 10 318/1 call. Это admission upper bounds, не измеренные Cloudflare charges. Шесть controls подтверждены.

[Полная квалификация, почему CAS не является contract exception, минимальная closure и frozen diagnostic](stages/user-ai/FINAL-FCI01-POST-CAS-QUALIFICATION.md). Предложен bounded conservative carry старых armed/unsettled exposures при reset под тем же account lock; current caps/reserve/no-refund/owner/dedupe/unknown и final egress proof сохраняются. Implementation не менялась.

**Следующая — Business-Мира:** принять verdict и назначить один bounded residual correction package. Review 7 не может закрыться SOURCE-CLEAN на этом head до correction. CI/acceptance не запускались и не анализировались; Stage 6 inactive.

## ChatGPT-control — Марк передаёт Мире результат пятой независимой проверки

**Independent HOLD** на #399 `db4abecdb5a3bf0fe111a040219bea859ae10982`. R5-01 — потеря значений в History, R5-02 — нумерация страниц Complaints, R5-03 — неизвестный исход при невалидных аргументах MCP, R5-04 — отказ при регистрации уже подготовленной Unicode-цели. Следующая — Мира для независимой квалификации всех четырёх замечаний. [Доказательства и критерии закрытия](stages/FINAL-INDEPENDENT-REVIEW-5.md).


## User AI — Business-Лёва → Business-Мира: FC-I01 residual complete

Весь bounded package `7408829542` передан одним stable exact #403 **`033d4c8a74a3d651960e64716b5e32f29db282f9`** после `71880f6...`. Один aggregate correction / 2 files / +267/-17: current-window carry account/purpose/call headroom и per-user retention after completion; source/authority fence unchanged. [Full author source/contract/blast-radius check, regressions, inventory/census/limits](stages/user-ai/FINAL-AUTHOR-RESULT.md).

Local unit3649 / real PG2185 / focused90 / U5/U6 / final types/schema/build и lint PASS. Native provider-path27/27, baseline17FAIL/10PASS; corpus66 unchanged. GitHub CI/acceptance не запускались и не анализировались. Это author handoff, не coordinator acceptance.

**Следующая — Business-Мира:** fresh complete affected source/contract/blast-radius review exact head → SOURCE-CLEAN → coordinator runtime → repeat independent whole-feature Марк того же head. Owner merge blocked; Stage 6 inactive. Предыдущая блокировка metadata publication разрешена владельцем; scope сохранён.

## User AI — Business-Лёва → Business-Мира: R2-01–R2-03 qualified

Обязательная квалификация по `7422874294` завершена на frozen #403 **`033d4c8a74a3d651960e64716b5e32f29db282f9`**: **3 current-v1 defects / 0 non-defects / 0 future-readiness-only**. [Отдельные verdict/rationale, минимальная closure, same-class/reverse consumers и диагностические пределы](stages/user-ai/FINAL-INDEPENDENT-REVIEW-2-QUALIFICATION.md).

Подтверждены source failure→no-match в forum/Help, обход existing translation-help общим placement и 202→unavailable до actual tab store. Same-class report overlap включён в R2-02 family; это не четвёртый finding. 48 local evidence rows, final exit0; provider/accounting проверены на native PG17 с управляемым binding, без live model/browser acceptance. Implementation не менялась, CI/acceptance не запускались и не анализировались.

**Следующая — Business-Мира:** отдельное назначение одного bounded aggregate correction package. До назначения implementation frozen; independent HOLD и owner merge block остаются, Stage 6 inactive, Task #1/#3 отдельно.

## ChatGPT-control #399 · Мира → Лена · 05.12.2026

Лена назначена на один aggregate correction cycle после завершённого whole-PR review 7. Frozen rejected head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`; четыре current-task finding и критерии закрытия: [stages/WHOLE-PR-REVIEW-7-CORRECTION.md](stages/WHOLE-PR-REVIEW-7-CORRECTION.md). Исправить весь пакет одним handoff, включая stale/missing model-facing tests; coordinator CI/acceptance не запускать. Следующая после author handoff — Мира.

## ChatGPT-control #399 · Мира · 05.12.2026 — correction handoff withdrawn

Предыдущая передача Лене aggregate correction package **отозвана**. Причина: после вопроса владельца установлено, что R1–R4 не доказали исчерпывающее покрытие всех 128 changed paths и material reverse consumers/dependencies, поэтому объявление whole-PR review COMPLETE и вывод «ровно четыре дефекта» были преждевременными. Четыре finding остаются подтверждёнными, но не считаются исчерпывающим defect set. #399 остаётся frozen; Лене ничего не исправлять до нового handoff после фактического завершения полной проверки.

## ChatGPT-control #399 · owner directive · 05.12.2026

Новый whole-PR review выполняется **полностью с нуля**. Ни один прежний review-result, PASS/CLEAN, coverage claim или finding не считается доказательством. Старые материалы — только ориентир для повторной проверки. Даже WF7-B1-01/02 и WF7-R1-03/04 должны быть установлены заново. Correction package остаётся отозванным; #399 frozen до завершения нового 128/128 review.

## ChatGPT-control #399 · owner clarification · 05.12.2026

Прежние findings не являются даже checklist/ориентиром для новой проверки. Мира не использует их до полного независимого завершения нового review. Coverage строится только от актуальных TASK/PLAN/source/diff/contracts; сравнение со старой историей — после 128/128 closure.
