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

После author handoff Мира проводит fresh affected source/contract/blast-radius review нового exact head. При отсутствии open findings затем обязательна независимая проверка reviewer-неавтора того же stable exact head. Только после завершения обеих самостоятельных проверок без findings Мира запускает применимые coordinator CI/checks и acceptance.

Stage 6 inactive.

## Aggregate author result

**AUTHOR HANDOFF — #399 `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`**, cumulative delta from `84cb8ced7ee243cbb102b7bbe64c06ed18329985`: 3 commits, 6 files, +465/-71. Main `9f8053057c8beb840c096c0c335e15e582813cfd`; compare to coordinator qualification main shows one log-only commit (`AGENT_LOGIC_ERRORS.md`).

| Finding | Implemented and source-checked behavior |
| --- | --- |
| R6-01 | Closed read_topic/search_topics preserve native deleted-author marker; duplicateOf.unavailable and visible post solutionOutdatedReasonKind retained; Attention submittedByName retained, null system identity unchanged. Existing public/protected native DTOs supply values; hidden tombstones and raw author/submitter IDs remain excluded. Descriptive names/titles still subject to existing byte/text budget. |
| R6-02 | Native timeline caseId/initial outcome/resolvedAt retained on every page and in receipt revalidation. Existing one-based Complaint pagination and conditional reporter/appellant identity unchanged. Regression covers first/intermediate/Decision/cap and repeated page. |
| R6-03 | Exactly three numberPage consumers: Signals/Security cap 10000, AP-10 pending appeal cap 1000. Adjacent continuation valid, cap remainder partial with pageLimitReached and null continuation, real end complete. Other cursor families unchanged. |
| R6-04 | Existing signal selection and review-status predicates combined in one PostgreSQL UNION ALL, with one shared ORDER BY and LIMIT 51/OFFSET, preserving page size 50, type distinction, Date millisecond ordering and canonical lowercase UUID tie order (C collation). Both source filters/visibility preserved; web mixed topic path and connected mixed signal path unchanged. Added late-page regression with 1051 signals, mixed source ordering, hidden topic/post controls, equal-ms UUID ordering across page boundary and SQL parameter/statement checks. |
| R6-05 | Shared flattenMonitors detects unavailable recording at top-level or nested monitor/database. Self-check identified that a late Data recording qualifier could be lost behind the 200-scalar cap; fixed by reserving current native recording qualifiers and corresponding monitor keys before ordinary flattening. The existing measure cap, sensitive-key filter, measured values, Overview flags and Infrastructure placeholder remain. Regressions cover all 12 measured areas and Overview, both recording states, late Data saturation and preservation of measurements. |

### Affected-source and reverse-consumer census

- Changed closed shapes and shared projection/schema generator, task descriptor, canonical reader and result revalidation/publication path reviewed. Native Forum topic/search/Help identity DTOs and their Hyperdrive, public topic/search, Admin topic model and Attention route consumers checked; Complaint native timeline/header, Hyperdrive and History view checked. No new authority or secret fields.
- All numeric page adapters and native page bounds checked, with exact existing page/nextPage contract. Needs-review query uses the same signal predicate construction as other groups, one unioned SQL page, native status identity/visibility, no growing Worker prefix; web mixed mode keeps prior topic grouping, connected mixed mode keeps bounded signals.
- All flattenMonitors call sites checked: Overview, System, Accounts, Security, Forum, Localization, Notifications, Files, Administration, Moderation, Background, Data, Integrations; top-level recording (System/SA02/native/background/Overview), per-monitor recording (native/localization/files/data/integrations), nested dependency recording (Integrations). Confirmed capped Data fixture has >200 eligible scalar leaves. Existing browser consumers address measures by path, not array ordering; Infrastructure bypass remains unchanged. No R6-06 semantic-discoverability change, migration, dependency, writer, production or future/Stage-6 path in diff.
- Final cumulative GitHub compare lists only canonical-reads.server.ts, read-projections.ts, stage-c-contract.test.ts, task-tool-contract.ts, db/forum-repository.ts, tests/database/forum-help-attention.test.ts. Added-line trailing whitespace census clean.

### Evidence and limits

Local GitHub clone still fails DNS; project checkout/node_modules, pnpm, pinned TypeScript 5.9.3, PostgreSQL 17 and browser harness unavailable. Local Node 22.16.0/TypeScript 5.8.3 strict compilation and 34 standalone assertions passed for copied helper functions (numeric pages and recording flattening, including saturated nested Data); flattenMonitors excerpt fingerprint matched exact source (2408 UTF-16 code units, FNV-1a bcfec360). This is limited author logic evidence, **not** whole-project typecheck or repository tests. The newly added Vitest/database regression scenarios and actual Drizzle/PG SQL execution are **not executed or verified at runtime**; information not verified. No coordinator CI/checks/acceptance launched or analyzed, no production action. Available source review found no further open defect in this bounded correction; no self-acceptance/SOURCE-CLEAN claim.

**Handoff:** Mira — review this exact head as one package, including source/contract/blast radius and regression validity; SOURCE-CLEAN before coordinator CI, acceptance after CI SUCCESS, then independent whole-feature review on unchanged head. Author stops here until new assignment.
