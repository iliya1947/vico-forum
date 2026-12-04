Этот файл фиксирует единый correction package после Final independent review 6 и coordinator verification.

# Final correction 11

## Основание

Implementation PR #399 frozen exact **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`**.  
Current main **`95a8d1071b881cde7d11cbd0a379c8b9361c964a`**; после coordinator gate product/code/SOT не менялись.

Independent review 6 и coordinator verification завершены:

- **R6-01–R6-05 = 5 CONFIRMED current-task defects**;
- **R6-06 = NOT CONFIRMED as a current-task defect** и в correction не входит;
- confirmed future/Stage-6 findings = **0**;
- additional separate current-task findings after targeted same-class census = **0**;
- PLAN revision = **не требуется**.

Полная квалификация: [FINAL-INDEPENDENT-REVIEW-6-VERIFY.md](FINAL-INDEPENDENT-REVIEW-6-VERIFY.md).

Исполнитель всего пакета — **Лена** по действующему D-22. Пакет неделимый: один correction cycle, один stable author handoff.

## Требуемый результат

Закрыть **R6-01–R6-05 одним пакетом** без расширения v1 scope, без Stage-6 работы и без добавления необязательной R6-06 discoverability-функциональности.

### R6-01 — сохранить текущую безопасную семантику Forum / Help / identity

Model-facing closed projections теряют разрешённые факты, уже присутствующие в current native/public/protected DTO.

Готово, когда:

- недоступный оригинал Help duplicate остаётся отличим от видимого пустого/обрезанного значения безопасным native placeholder-признаком без раскрытия скрытого содержимого;
- `read_topic` и `search_topics` сохраняют уже разрешённый публичный признак deactivated/deleted author там, где native projection его предоставляет;
- видимый post сохраняет native `solutionOutdatedReasonKind`, включая системный `best-answer-replaced`, независимо от free-text reason;
- Attention signal/appeal/review-status projection корректно сохраняет разрешённое имя submitter там, где оно есть, и системная запись без автора остаётся без выдуманной identity;
- closed projection, privacy/minimization и protected Help boundaries не расширяются сверх уже разрешённых native фактов;
- проверены все current consumers этих общих Forum/Help projection shapes.

### R6-02 — Complaint timeline сохраняет safe case header на каждой странице

`read_complaint_history` теряет native page-level `caseId`, initial `outcome` и `resolvedAt`, поэтому страница событий может не отражать фактический resolved-case state.

Готово, когда:

- каждая опубликованная timeline page сохраняет разрешённый native header: case identity, initial outcome и resolved timestamp;
- header доступен независимо от того, содержит ли текущая event page Decision event;
- page/total/hasMore/pageLimitReached и reporter/appellant identity permissions сохраняют current semantics;
- никакие дополнительные приватные Complaint fields не открываются;
- проверены первая/промежуточная/страница с Decision event и повторная выдача существующей страницы.

### R6-03 — capped numeric queues не публикуют невозможное продолжение

Current numeric-page adapters могут на последней допустимой native странице выдать next cursor/page за пределами допустимого диапазона.

Исправляемый класс:

- `read_attention_signals`;
- `read_attention_security`;
- `list_measures` pending appeals.

Готово, когда:

- сервер никогда не выдаёт continuation, который его собственный следующий вызов заведомо отвергнет;
- действительный остаток данных за hard page cap отражается честно как неполное покрытие/достигнутый предел, а не как `coverage:"complete"` с unusable cursor;
- реальный конец коллекции остаётся отличим от hard-cap remainder;
- соседняя допустимая страница и крайняя допустимая страница проверены для каждого из трёх families;
- Complaint pagination и другие cursor families не переписываются без необходимости.

### R6-04 — Needs-review остаётся bounded независимо от номера страницы

Native `needs-review` reader сейчас для поздней страницы загружает растущий префикс обоих источников в Worker и затем отбрасывает предыдущие строки.

Готово, когда:

- число строк/объём source data, материализуемых в Worker для одной `needs-review` страницы, имеет фиксированную текущую границу и не растёт линейно с page index;
- оба существующих источника сохраняются;
- сохраняются общий порядок, видимость, отсутствие пропусков и дублей на стыках страниц;
- ранняя и поздняя страницы со смешанными строками дают корректный стабильный результат;
- current page size и допустимый current queue scope сохраняются;
- исправление ограничивается необходимой bounded-read причиной и не превращается в unrelated pagination/refactor проекта.

### R6-05 — Monitoring coverage не противоречит native recording degradation

Shared model-facing monitor flattening может сохранить `recording:"unavailable"` внутри projection, но одновременно выдать outer `coverage:"complete"`.

Готово, когда:

- доказанная native `recording:"unavailable"` / эквивалентная текущая coverage degradation делает model-facing result неполным, при этом успешно измеренные current values сохраняются;
- успешный пустой History/recording state отличим от недоступности retained recording/coverage;
- исправлен **shared current monitor-projection class**, а не только один System fixture;
- проверены все current `flattenMonitors` consumers, где native DTO способен нести recording/coverage degradation;
- explicit Overview coverage flags из R4-04, area/source statuses, Infrastructure placeholder и существующая privacy/minimization семантика не ухудшаются.

## Явно не входит

**R6-06 не исправлять.** Current read contract оставляет semantic/cross-field filter validation native readers; обязательная полная cross-field discoverability в MCP schema/description не установлена как v1 correctness requirement. Не добавлять это улучшение «заодно».

Также не входят:

- Stage 6, production bindings/secrets/deploy/live Site acceptance;
- новые domain capabilities или generic executor;
- migrations/dependencies/public architecture changes без установленной необходимости;
- unrelated Monitoring/Forum/Complaints refactor;
- future groundwork.

## Preserve

- exact Owner/session/grant/resource/AP-10/current-permission boundaries;
- closed tool registry и отсутствие arbitrary SQL/shell/fetch;
- current read privacy/no-store/result-byte/schema limits;
- immutable inspect → prepare → confirm → execute, replay/stale/outcome-unknown и canonical writer/History semantics;
- native Forum/Help hidden-content privacy;
- Complaint native permission/identity/pagination semantics вне R6-02;
- current Monitoring source semantics и честный Infrastructure placeholder;
- все ранее закрытые R1–R5/FC corrections вне фактического blast radius.

## Author self-check перед handoff

Лена до handoff:

1. закрывает **весь R6-01–R6-05 одним correction cycle**, не передавая работу после отдельного finding;
2. делает fresh same-class/blast-radius census затронутых Forum/Help projections, Complaint timeline projection, capped numeric queues, Needs-review merge pagination и shared monitor flattening;
3. проверяет соседние current-v1 consumers и reverse-consumers, чтобы correction не создала новый mismatch;
4. выполняет доступную локальную самопроверку и точечные regressions всего пакета;
5. отдельно подтверждает, что R6-06/future/Stage-6 scope не был добавлен;
6. **не запускает и не анализирует coordinator GitHub CI/acceptance**;
7. передаёт через #400 один stable exact #399 head и один aggregate author result.

После author handoff Мира проводит fresh affected source/contract/blast-radius review нового exact head. Только **SOURCE-CLEAN** разрешает coordinator CI; acceptance — только после CI SUCCESS. После coordinator PASS нужен новый independent whole-feature review reviewer-неавтора на том же exact head.

Stage 6 inactive.
