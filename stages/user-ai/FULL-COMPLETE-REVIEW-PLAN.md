# User AI / Vico Consultant — план полной проверки с нуля

05.12.2026. Business-Мира. Служебный PR #400. Implementation PR #403.

## Жёсткое правило выполнения

1. Все предыдущие coordinator/independent review, SOURCE-CLEAN, PASS, списки findings, «закрытые» findings и утверждения «больше дефектов нет» недействительны как доказательство качества текущего результата.
2. Они не переносятся в новую проверку как факты. Старые материалы допустимы только как навигация к коду и как источник идей для anti-regression/contradiction checks.
3. Полная проверка начинается с нуля относительно исходной задачи, актуального product contract, accepted PLAN, current main и frozen exact head #403.
4. План выполняется строго последовательно.
5. Пока текущий пункт не проверен полностью на 100% по всем его подпунктам и доступным проверкам, переход к следующему пункту запрещён.
6. Если один пункт не помещается в один ответ/сеанс работы, следующая работа продолжается на том же пункте.
7. Частично выполненный пункт не считается закрытым.
8. Найденный finding не завершает пункт и не разрешает переход дальше.
9. Большой объём, лимит ответа, наличие старого PASS или green CI не являются основанием пропускать остаток пункта.
10. Перед закрытием каждого пункта Business-Мира отдельно сверяет фактически выполненное с самим пунктом и фиксирует, что непроверенного объёма внутри него не осталось.
11. Только после этого допускается запись «Пункт N проверен полностью» и переход к N+1.
12. Любое изменение implementation exact head аннулирует незавершённую проверку изменившихся/зависимых частей; старый SOURCE-CLEAN автоматически не переносится.
13. По прямому правилу владельца Business-Мира не квалифицирует новые наблюдения как defect/non-defect. Каждый новый potential finding после фактической проверки передаётся Business-Лёве на отдельную qualification.
14. До завершения полного плана нельзя заявлять «полная проверка завершена».

## Полный план

### 1. Зафиксировать предмет проверки
- Получить текущий exact head #403, текущий exact main, PR base и merge-base.
- Получить полный cumulative commit inventory main...#403.
- Получить полный cumulative changed-path inventory.
- Сверить changed-path count минимум двумя независимыми GitHub-источниками/методами.
- Зафиксировать frozen exact head на время проверки.
- Проверить, что PR действительно является итоговым assembled U1–U6 target.
- Зафиксировать границы: Task #1/#3 и Stage 6 не входят.

### 2. Полностью восстановить действующие process rules
Полностью до фактического конца прочитать и сопоставить:
- current main AGENTS.md;
- service RULES.md;
- TASK.md;
- WORKFLOW.md;
- agents/mira-business-user-ai.md;
- STRUCTURE.md при необходимости.
Отдельно выписать действующий порядок gates, exact-head требования, роли авторов/reviewer'ов и owner-rule qualification через Business-Лёву.

### 3. Полностью восстановить исходную продуктовую задачу User AI
Полностью прочитать:
- PROJECT.md;
- PROJECT_STATE.md;
- ROADMAP.md;
- DECISIONS.md по User AI;
- research/user-ai-product-concept.md.
Отделить действующие решения от superseded материалов, Task #1/#3 и Stage-6 external work.

### 4. Полностью восстановить technical contract
Полностью прочитать stages/user-ai/PLAN.md и REVIEW.md.
Разложить PLAN/product contract на атомарные обязательства и построить requirement matrix:
requirement -> production implementation -> direct consumer -> reverse consumers -> negative/edge paths -> tests -> connected/runtime evidence -> status.

### 5. Построить полный cumulative inventory #403
Классифицировать каждый changed path без исключений:
production app, DB/schema, migrations, Worker/runtime, shared server, client/UI, localization, unit tests, DB tests, browser/connected fixtures, workflows, CI scripts, configs/generated manifests.
Сумма классов должна точно совпасть с cumulative changed-path count.

### 6. Прочитать весь изменённый production-код
Каждый изменённый production-файл прочитать до фактического конца, а не только diff.
Для каждого изменения проверить полный control flow: normal, deny, unavailable, timeout/unknown, cancellation, stale state, retry/replay, concurrency, cleanup/finally, state before/after side effect.

### 7. Полный reverse-consumer census
Для каждого изменённого export/type/function/class/schema field/DTO найти и проверить:
- producers;
- all production consumers;
- unchanged reverse consumers;
- client parsing/rendering/storage;
- DB readers/writers/cleanup;
- runtime composition/callers;
- legacy consumers старого контракта.
TypeScript compilation сама по себе blast radius не закрывает.

### 8. C1 — Consultant admission/API/disclosure/navigation
Проверить полностью:
guest/off gates, methods/origin/content type, input DTO validation, canonical actor/session/account/Owner/permissions/AP-10/disclosure, canonical navigation/resource IDs, hidden/private/deleted destinations, Help service structure exclusion, late authority/source mutation, final fresh output boundary.

### 9. C2 — client consultation state
Проверить storage/lifecycle:
consultation state location, no forbidden persistence, Finish, logout, account switch, revoke, session rotation, downgrade, navigation/page-context change, late result fencing, duplicate/old generation, pending/replay lifecycle, explicit next turn, Search/Help enrichment isolation.

### 10. UI/UX/accessibility
Полностью проверить launcher, panel, mobile modal, focus entry/return/trap, Escape/close, live regions, pending/error/replay states, RTL, RU/HE/EN, narrow viewport, visual viewport/reflow, disabled/guest/off, truthful link/button affordances.

### 11. Localization
Собрать полный Consultant/retrieval key set и проверить RU/HE/EN:
presence, semantics, placeholders, plural/number rules where applicable, RTL ordering, response-language vs UI language, invalid locale, explicit override, locale change during pending request.

### 12. C3 — lexical Search/Help/retrieval
Проверить native lexical baseline, semantic supplemental behavior, semantic failure, canonical hydration, partial hydration failures, duplicate identities, hidden/deleted/stale sources, verification states, honest verified-empty/no-hit, placement/create advice, final link currentness.
Обязательные edge cases: valid lexical hit + embedding/index-ineligible source, safe query + unsafe fragment, tag overflow, duplicate post IDs, invalid projection metadata, mixed-validity source.

### 13. Ranking/structure placement
Проверить section/category names and renames, move/hide/delete, category with/without usable children, late 1->0 transition, create allow/deny, AP-10, contextual Home, Search/Help fallback, no dead-end destination, no false «создать здесь».

### 14. Editor integration
Проверить exact payload boundary: draft title/body, attachments, existing/new/hidden/private tags, overflow, stale loader, section/category selection, current public IDs, server revalidation, raw draft authority isolation, private data/provider boundary.

### 15. C4 — retrieval index/derived state
Проверить migration/schema/index identities, source revision, generation/dirty state, claim/lease, provider outside transaction where required, final revalidation, complete CAS, fail/defer/cleanup, concurrency, edit/hide/restore/delete/best-answer/tag/source-locale/model/projection changes, stale-vector prevention, backfill, known-settled retry and unknown no-retry.

### 16. Document-building / safety boundary
Проверить eligibility rules, unsafe fragments, credential/contact-like detectors where applicable, fragment/tag limits, duplicate IDs, oversize, invalid Unicode, mixed safe/unsafe evidence.
Отдельно проверить всех consumers buildRetrievalIndexDocument/аналогов и не используется ли index/provider eligibility как ложное доказательство отсутствия canonical forum source.

### 17. C5 — grounded topic explanation
Проверить supported intents/current topic/post, question, ordinary replies, best answer, selected reply, reply-only/question-only, late hide/delete/change, bounded evidence count/IDs, server-built citations, no arbitrary URL/tool/action, prompt-data isolation, explicit response language, invalid locale, mixed safe+unsafe fragment, fail-closed fallback и соответствие contract.

### 18. Currentness pass
Проверить TOCTOU до provider, после retrieval, после provider и перед final output для:
session, account, permissions, source visibility/revision, structure destination, best answer, tags, Editor selections, create permission, AP-10.

### 19. C6 — provider composition
Проверить provider construction and all physical egress callsites:
fixed models, no paid fallback, no hidden alternate path, disabled/missing/invalid config, guest/SSR/GET, Search/Help/Consultant/indexing/translation current consumers.
Создание provider object само по себе не должно тратить allowance.

### 20. Admission/accounting
Проверить account/user/call/purpose limits, interactive/translation/backfill reserves, concurrency, one-in-flight, occurrence/logical identities, key rotation continuity, dedupe, reserve/startDispatch/final fence/settlement, known failure, unknown outcome, no-refund, retry after known settlement, no retry while unknown, duplicate attempt, concurrent attempts, crash/restart seams.

### 21. UTC midnight/rollover
Полный matrix:
reserve/startDispatch/final fence/physical call before/after midnight, unsettled/known-settled/unknown old-day call, new-day concurrent request, translation reserve, query/document provider, account lock boundaries.
Exposure не должен исчезать или учитываться дважды.

### 22. Replay/202/in-progress
Проверить initial accepted, lost response, 202 in-progress, explicit next turn, duplicate submit, consultation/turn/attempt variants, completed/denied/unknown replay, permitted tab lifecycle, localization, no double provider call, no forbidden private persistence.

### 23. C7 — Worker/runtime wiring
Проверить default/request-scoped composition, Hyperdrive/web/DB roles, admission/retrieval stores, provider, feature flags, production vs test wiring, fixture leakage, privileges/negative probes, manifest, provisioning, credentials, built Worker smoke.

### 24. Migrations/schema
Проверить каждую User-AI migration, fresh DB, upgrade path, generated metadata, Drizzle parity, manifest parity, indexes, constraints, grants/ownership, functions/triggers, privilege widening, unrelated drift, cleanup paths.

### 25. Все изменённые tests
Каждый changed unit/DB/browser/connected test и helper прочитать до конца.
Для каждого установить: что реально доказывает, какую production boundary проходит, где mock, positive/negative controls, stale expectations, implementation-detail-only assertions, тесты которые могут пройти при удалении защищаемого поведения.

### 26. Fixture-authority audit
Проверить fake auth/permissions/currentness/provider/DB/index/202/navigation.
Ни один fixture не должен сам создавать требуемый результат в обход production logic.
Connected acceptance должен реально пересекать требуемые native boundaries.

### 27. Все изменённые workflows
Каждый YAML прочитать до конца:
triggers, path filters, labels, permissions, checkout ref, exact SHA, environments, DB/Worker/browser setup, failure propagation, timeouts, artifact/report logic, secrets.
Skipped != PASS; duplicate run != дополнительное доказательство.

### 28. Exact-head integrity audit
Для каждого applicable runtime workflow установить фактически checkout'имый SHA, отличить PR head от merge ref, проверить git HEAD against frozen #403.
Workflow разделить на exact-head-valid / invalid / not-applicable.
Если допустимость merge-ref спорна, это observation для Business-Лёвы.

### 29. CI scripts/config
Проверить lint/typecheck/unit/DB/build/UI preview/migration/schema/manifest/privilege/Worker-smoke config и что все новые User-AI files входят в соответствующие scopes.

### 30. Same-class search
После каждого potential issue:
найти все production instances того же pattern, all tests, all reverse consumers, соседние flows и противоположный класс allow/deny, positive/negative, query/document, Search/Help.
Первый экземпляр не завершает census.

### 31. Anti-confirmation для каждого observation
Фактическое поведение -> ожидаемое current contract -> возможное non-defect объяснение -> source check -> PLAN/product check -> consumer check -> future/Stage-6 boundary.
Старые мнения агентов не доказательство.
Business-Мира отправляет observation, не verdict.

### 32. Qualification Business-Лёвой
По каждому новому observation отдельно:
defect/non-defect, current-v1 obligation, factual chain, future/Stage-6 boundary, minimal closure, same-class correction boundary, evidence.
Никакой implementation correction до отдельного назначения Business-Миры.

### 33. Finding не останавливает проверку
Первый, десятый или любой finding не завершает review.
HOLD не означает, что полный план выполнен.
Проверка продолжается до фактического закрытия всего плана.

### 34. Cross-contour seam audit
Проверить auth<->retrieval, retrieval<->provider, provider<->accounting, accounting<->replay, replay<->UI store, structure<->navigation, Editor<->Consultant, Search/Help<->Consultant, index<->forum source, localization<->generated response, Worker<->DB privileges, migration<->runtime, CI/workflow<->frozen SHA.

### 35. Security/privacy pass
Проверить untrusted forum content/prompt injection authority, public/private boundaries, identity/provider disclosure, durable IDs, query/content persistence, logs/errors/network payloads/Worker logs/DB fields/provider prompt/attachments/hidden content/secret-like fragments/cross-user/cross-tab/cross-account leakage.

### 36. Cost/$0 pass
Проверить only allowed free path, no paid fallback, no uncontrolled retry/duplicate spend, bounded indexing/interactive/translation usage, conservative unknown charging, rollover accounting, no infinite background retry.

### 37. Non-AI fallback
Проверить работу Forum/Search/Help/Editor/navigation без AI при provider/admission/vector/Hyperdrive failure.
AI не должен становиться mandatory dependency базового форума.

### 38. Повторно проверить current main
После source pass снова получить main SHA, сравнить drift, установить User-AI relevance и при релевантном drift перепроверить зависимые части.
Старое утверждение «process-only» не переносится автоматически.

### 39. Итоговый cumulative path census
Для каждого changed path должна быть запись где и как проверен.
Требования: unchecked=0; unknown-purpose=0; assumed-from-old-review=0; арифметика совпадает.

### 40. Итоговый requirement census
Для каждого atomic requirement:
production evidence, reverse-consumer evidence, negative/edge evidence, test/runtime evidence или честная automation limitation, current status.
unmapped requirement=0; proof-only-by-CI=0; proof-only-by-old-review=0.

### 41. Aggregate observation package
Только после полного source pass собрать все observations одним пакетом, убрать дубликаты, не раздувать residual одного root cause в независимые families без основания, приложить exact chains/evidence.
Business-Лёва возвращает aggregate qualification.

### 42. Если есть current defect
Runtime gate закрыт.
Создать один bounded aggregate correction package по всем подтверждённым current defects.
Не дробить по одному.
После нового exact head никакого переноса SOURCE-CLEAN; повторить весь необходимый source/contract/blast-radius объём нового конечного результата.

### 43. Independent whole-feature review
Только после source-clean candidate.
Reviewer-неавтор получает neutral assignment, проверяет весь assembled U1–U6, не первый finding.
Новые observations снова проходят owner-rule qualification.
Confirmed current defect возвращает процесс в correction/source review.

### 44. Coordinator CI gate
Только в установленном process order после source-clean + требуемого clean independent gate.
Перед запуском перечитать exact #403 head.
Один run:ci; проверить фактический SHA и каждый job:
lint, typecheck, unit, DB, build, UI preview, migration metadata, Drizzle/schema, manifest, privileges, provisioning, credentials, Worker smokes.
Любой failure исследовать полностью, не слепо rerun.

### 45. Acceptance gate
После успешного CI один run:acceptance на том же exact head.
Полный census all workflow runs: applicable / expected skipped / unexpected skipped / failed / active.
Проверить фактический checkout SHA.
Проверить U2/U4/U5/U6 и все generic/regression surfaces cumulative #403.
Требования: failure=0, unexpected skipped=0, active=0, all applicable SUCCESS на допустимом exact-head execution.

### 46. Runtime failure census
Не чинить первую ошибку сразу.
Собрать все failures, отделить primary от downstream skipped, доказать causal relation to #403, провести same-class search, потом aggregate correction.
После code change снова соответствующие source/independent/runtime gates нового SHA.

### 47. Stage-6 boundary
Без отдельного owner permission не запускать live provider/production secrets/bindings/traffic/paid resources.
Live quota/plan, retention/logging, real RU/HE/EN quality/cost/token framing и deployed Cloudflare/Neon behavior помечать «Информация не проверена».

### 48. Финальная авторская проверка самой проверки
Перечитать исходную задачу и этот план.
Проверить факт выполнения каждого пункта, all files, all requirements, observations, qualifications, corrections, exact head, main drift, independent gate, CI, acceptance.
Активно искать основания опровергнуть собственный final conclusion.
Пока остаётся доступная существенная проверка, review не завершён.

### 49. Допустимые статусы
- IN PROGRESS — план не закрыт.
- HOLD — полный запланированный соответствующий pass закончен, но есть blockers/current defects.
- SOURCE-CLEAN — полный source/contract/blast-radius pass закрыт; последующие gates ещё не завершены.
- COORDINATOR PASS — предусмотренные coordinator source/runtime gates закрыты на одном exact head.
- FINAL PASS — только после всех требуемых независимых и runtime gates.
Никакого PASS при непройденной обязательной части.

### 50. Когда разрешено сказать «ПОЛНАЯ ПРОВЕРКА ЗАКОНЧЕНА»
Только если одновременно:
- проверка действительно начата с нуля;
- current rules/source-of-truth полностью прочитаны;
- product contract и PLAN полностью разобраны;
- 100% cumulative changed paths учтены;
- весь изменённый production code и существенные reverse consumers проверены;
- functional/security/privacy/cost/currentness/replay/concurrency contours и seams проверены;
- all changed tests/fixtures/workflows проверены;
- all observations собраны только после полного прохода и квалифицированы Business-Лёвой;
- all confirmed current defects исправлены и новый final head повторно проверен в необходимом полном объёме;
- required independent whole-feature gate завершён;
- required CI/database/build/acceptance gates завершены на правильном exact head;
- current-main drift повторно проверен;
- финальная самопроверка не нашла пропущенного обязательного пункта.

До выполнения всех этих условий формулировка «полная проверка закончена» запрещена.

## Текущий стартовый статус

- Предыдущие проверки не считаются основанием закрывать ни один пункт этого плана.
- Активный пункт новой проверки: **пункт 1**.
- Переход к пункту 2 запрещён до 100% закрытия пункта 1 и отдельной фиксации его полного результата.
