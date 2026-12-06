Этот файл хранит конечный coverage-ledger первой допустимой полной проверки #399; результатов прошлой проверки не существует.

# #399 full review ledger

## 0. P0 baseline

P0 завершён на реализации:

- PR: #399, draft/open;
- branch: `feature/chatgpt-forum-control`;
- exact head: `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`;
- recorded PR base / merge-base: `c49897181388b4a78f8e8248dc6508551df576c4`;
- current `main` на P0: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`;
- PR metadata: 568 commits, 128 changed paths, +104347/-3529;
- base→head: ahead 568, behind 0, 128 paths;
- current-main→head: diverged; head ahead 568, behind current main by 37 commits; merge-base остаётся `c49897181388b4a78f8e8248dc6508551df576c4`;
- три независимых inventories — PR changed-file list, base→head compare и current-main→head compare — содержат один и тот же набор 128 paths, без дублей и расхождений.

Классификация 128 paths:

- GitHub/CI: 5;
- app dependency: 7;
- forum-control: 38;
- DB/domain: 32;
- migration/meta: 15;
- build/config: 4;
- browser: 7;
- DB test: 13;
- fixture: 6;
- Worker: 1;

P0 не содержит проверки корректности реализации и не закрывает ни один changed path по существу.

## 1. Phase ledger

| Phase | Status | Evidence |
| --- | --- | --- |
| P0 Baseline/inventory | CLOSED | Exact head/base/main + 128-path triple inventory + classification verified; no source verdict |
| P1 Requirements/SOT | CLOSED | 20 authoritative/process sources read to EOF; 337-row finite requirement inventory recorded; implementation verdict not attempted |
| P2 Dependency topology | CLOSED | 128/128 paths mapped; 48/48 modified paths disposed; 33 reverse-consumer seam groups; 57/43/43 registry topology |
| P3 Tool/protocol registry | CLOSED | 146-tool closed registry audited; set parity clean; 2 systemic current-task schema-contract findings (P3-F01/F02) retained for aggregate P16 |
| P4 Reads | CLOSED | 57/57 read tools audited end-to-end; 2 systemic current-task findings (P4-F01 semantic projection loss; P4-F02 unrecoverable Data-monitor truncation) retained for aggregate P16 |
| P5 Inspection/preparation | CLOSED | 43/43 operations audited through inspection→native snapshot→immutable manifest→dependency/coordinate/expiry boundary; 2 current-task findings (P5-F01 whole-manifest cap defeats valid paged fixed sets; P5-F02 false create-target identity) retained for aggregate P16 |
| P6 Canonical writes | CLOSED | 43/43 registry writes traced through prepared coordinate → fresh locked admission → canonical writer → DB effect → native History/event/notification → canonical result/receipt; web/domain parity + CAS/no-op + rollback + target/result identity complete; new P6 findings 0 |
| P7 Task/replay/receipts | CLOSED | 20/20 orchestration/replay/result checklist closed; compound/bulk ordering, causal advancement, stable command identity, single claim, unknown/reconciliation, expiry/retention and rebound reviewed; 1 current-task runtime result-identity finding P7-F01 retained for P16 |
| P8 Auth/OAuth/delegation | CLOSED | 13/13 auth/OAuth/delegation checklist closed; exact Owner/source-session/AccountState, PKCE+client/resource/scope binding, refresh/revoke, read/write scope, fresh re-admission, revoked/stale blocking, bounded same-Owner receipt rebound and secret isolation source-clean; 0 new current-task findings; live Site/production activation remains explicit Stage-6 gate |
| P9 GitHub transport/recovery | CLOSED | 18/18 GitHub transport/webhook/recovery checklist closed; opaque envelope, private inbox/App identity, raw-HMAC, registered-ref acceptance, create-comment race, duplicate/replay, receipt search/republication, optional OIDC Actions recovery, least-privilege runner and single-claim/no-retry semantics source-clean; 0 new current-task findings; live Vico GitHub App/inbox/workflow activation remains explicit Stage-6 gate |
| P10 Schema/migrations/transactions | CLOSED | 16/16 schema/migration/transaction/lock/retention checklist source-closed; 0079–0085 SQL+journal+snapshots+schema+manifest+ACL consumers consistent; 5m/24h/30d persistence and atomic effect/History/receipt lock ordering traced; fresh P10-F01 = broad canonical-read/unavailability classification masks unexpected DB/schema/programming failures; P10-D01 = current-main Hyperdrive documentation drift only; disposable PostgreSQL/CI execution remains explicit P13/P18 runtime evidence |
| P11 Security/privacy | CLOSED | 14/14 security/privacy/untrusted-data checks source-closed. Opaque GitHub transport, server-bound actor/delegation, closed/no-generic tool surface, canonical-only relative Vico paths, least-data protected projections, secret/log exclusion, private/no-store responses, fresh status/result/recovery admission and production-off composition verified. New finding families: 0. SEC-013 remains violated by existing P10-F01; P11 extended that same class into preflight/result-revalidation and confirmed the common classifier also reaches the Owner-profile path even though the Owner-profile adapter itself is narrow. Live ChatGPT/Site/OAuth/GitHub activation and conversational injection acceptance remain explicit P18/Stage-6 evidence, not source PASS claims. |
| P12 Bounds/budgets | CLOSED | 12/12 bounds/pagination/budget/deadline/$0 obligations reviewed from current SOT + frozen #399 source + current primary platform docs. Runtime bounds are finite; no new finding family. Existing P3-F01/F02, P4-F02 and P5-F01 remain the already-open internal contract/addressability limit defects. Actual account headroom/plan, deployed CPU behavior, GitHub Actions zero-overage configuration, Site/Work-Codex behavior and deployed quota state remain explicit P18/Stage-6 evidence. |
| P13 Tests/fixtures | CLOSED | Fresh inventory: 33/33 changed test/fixture files audited (changed corpus read to EOF); 121/121 unchanged material reverse-consumer test files inventoried against RC01–RC33 and classified for real DB/behavioral vs mock/fixture evidence. Findings: P13-F01 stale false-positive expectations, P13-F02 missing mandatory assertions, P13-F03 monolithic connected fail-fast masking, P13-F04 production application-injection seam untested. Stage-6 conversational/deployed topology remains explicit external evidence. No CI run. |
| P14 Workflows/runtime matrix | CLOSED | Fresh census: 37/37 repository workflows classified. P18 finite repository/local runtime set = main CI + 21 path-applicable acceptance workflows; 1 label-controller and 14 non-P18/Stage-6 or unrelated workflows excluded. Exact-head launch route established for every gate. Finding P14-F01: label-triggered CI + 17 applicable acceptance workflows default-checkout the PR merge ref, not #399 exact head; exact-head fallback exists via workflow_dispatch for CI and those 17 existing workflows, while 4 acceptance workflows explicitly checkout PR head under run:acceptance. No workflow executed. |
| P15 Whole-feature seams + 128/128 closure | CLOSED | 128/128 exact-head files re-read to EOF; 337/337 requirements classified; 33/33 reverse-consumer groups closed with 46 unchanged non-test code/workflow consumers re-read on current main plus P13's 121/121 material test consumers; 13/13 cross-boundary seams closed; merge-base→main drift is 37 commits touching only AGENTS.md and AGENT_LOGIC_ERRORS.md; new P15 finding classes 0; existing P3–P14 findings retained for P16. |
| P16 Aggregate qualification | CLOSED | Fresh P3–P15 set fully requalified against current TASK/PLAN/product journey/current main SOT and frozen #399 source. Aggregate freeze: 12 current-task finding IDs (8 product/runtime roots + 4 test/quality), 1 external current-stage process constraint P14-F01, 0 future/Stage-6 correction findings; P10-D01 remains separate docs drift. One correction package: `stages/FULL-WHOLE-PR-CORRECTION-1.md`. No historical review verdict used as evidence; no implementation/CI/acceptance action. |
| P17 Correction verification | OPEN | — |
| P18 Independent + CI + acceptance | OPEN | — |

## 2. Requirement ledger

P1 completed on stable implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` and unchanged current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

P1 originally closed inventory only. P15 has now classified all **337/337** rows against the frozen implementation and current review evidence: `CLOSED-SOURCE`, explicit current finding/HOLD, `P18-GATE`, `STAGE6-GATE`, or closed exclusion. A closed requirement-ledger row means its verification disposition is complete; it does not override an attached finding or later runtime/external gate.

### P1 source inventory

| Ref | Source | EOF | Role |
| --- | --- | --- | --- |
| main | `AGENTS.md` | EOF | process/full-review gates |
| main | `PROJECT.md` | EOF | project/product baseline |
| main | `PROJECT_STATE.md` | EOF | factual current state and external boundary |
| main | `ROADMAP.md` | EOF | Stage/current-vs-Stage6 boundaries |
| service | `RULES.md` | EOF | local service-PR rules and Stage-6 gate |
| service | `TASK.md` | EOF | task goal/scope/completion |
| service | `PLAN.md` | EOF | technical architecture/acceptance |
| service | `DECISIONS.md` | EOF | active task decisions; D01-D20 apply to #399 |
| service | `research/product-scope-v1.md` | EOF | approved v1 product scope |
| service | `research/user-journey-v1.md` | EOF | approved conversational UX |
| main | `docs/auth/AUTHORIZATION.md` | EOF | authorization/Owner/RBAC/AP10 semantics |
| main | `docs/ADMIN_PANEL.md` | EOF | Admin canonical reads/writes/History/measures |
| main | `docs/SUPER_ADMIN.md` | EOF | Owner Monitoring/History/Infrastructure boundary |
| main | `docs/SETTINGS.md` | EOF | registration/auth settings canonical semantics |
| main | `docs/moderation/COMPLAINTS.md` | EOF | Complaints canonical domain contract |
| main | `TRANSLATION_ARCHITECTURE.md` | EOF | source-locale/translation architecture |
| main | `docs/translation/CONTENT_TRANSLATION.md` | EOF | revision-bound source-locale contract |
| main | `docs/translation/LOCALES.md` | EOF | canonical locale/Unicode/method-aware route contract |
| main | `docs/database/MIGRATIONS.md` | EOF | forward migration/local-vs-external rollout |
| main | `docs/database/HYPERDRIVE.md` | EOF | runtime capability/local-vs-Stage6 DB boundary |

External/version-mutable platform assertions referenced by PLAN (OpenAI Site/MCP behavior, GitHub/Cloudflare quotas/behaviors, etc.) are **not accepted as verified facts by P1**. They are explicit verification obligations for P8/P9/P12/P18 or Stage 6 as applicable.

Current AGENTS.md has process priority over stale procedural wording in older task documents. In particular, the independent reviewer must be a non-author for the checked implementation; an old named-reviewer sentence does not override current AGENTS.md.

Source abbreviations:
- RULES = #400 RULES.md
- TASK = #400 TASK.md
- PS = research/product-scope-v1.md
- UJ = research/user-journey-v1.md
- PLAN = #400 PLAN.md
- Dxx = #400 DECISIONS.md
- AUTH = docs/auth/AUTHORIZATION.md
- ADMIN = docs/ADMIN_PANEL.md
- SA = docs/SUPER_ADMIN.md
- SETTINGS = docs/SETTINGS.md
- COMPLAINTS = docs/moderation/COMPLAINTS.md
- CONTENT_TRANSLATION = docs/translation/CONTENT_TRANSLATION.md
- LOCALES = docs/translation/LOCALES.md
- MIGRATIONS = docs/database/MIGRATIONS.md
- HYPERDRIVE = docs/database/HYPERDRIVE.md
- AGENTS = current main AGENTS.md
- PROJECT/ROADMAP/PROJECT_STATE = current main project/stage boundaries.

### Finite requirement inventory — 337 rows

| ID | Requirement / prohibition | Source | Verification phase | Class | Status |
| --- | --- | --- | --- | --- | --- |
| PRD-001 | Канал предназначен только для exact server-bound Owner Vico Forum. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-002 | Обычная эксплуатация происходит в обычном текстовом разговоре отдельного ChatGPT Project. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-003 | Read-only запросы выполняются без отдельного conversational confirmation. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-004 | Перед любым write ChatGPT сначала устанавливает точный target, текущее релевантное состояние, применимость, обязательные параметры и существенные последствия. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | HOLD — P5-F02 / STAGE6-GATE |
| PRD-005 | Если после самостоятельной проверки остаётся реальная неоднозначность, она устраняется до этапа подтверждения. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-006 | Перед любым write ChatGPT объясняет конкретное действие и существенные последствия, затем получает отдельное явное подтверждение Owner. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-007 | Для high-impact write объяснение явно раскрывает существенный широкий/необратимый эффект. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-008 | Изменение operation, target, параметров, состава targets, существенных последствий или релевантного состояния аннулирует прежнее подтверждение. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-009 | Подтверждение относится только к последнему объяснённому действию текущего разговора и не переносится между чатами. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-010 | Отдельный plugin UI, форма, browser extension или cryptographic confirmation layer не являются обязательным UX v1. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-011 | GitHub/Worker transport не требует ручного участия Owner при каждой обычной команде. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-012 | После исполнения сообщается фактический canonical domain outcome, а не HTTP/GitHub/Action transport success. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | HOLD — P3-F02, P7-F01 |
| PRD-013 | Обычная эксплуатация должна иметь $0 дополнительных эксплуатационных расходов. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-014 | Обычная эксплуатация не должна расходовать Work/Codex allowance. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| PRD-015 | V1 работает по запросу Owner; самостоятельный background scheduler/event monitoring не входит в v1. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-016 | Canonical read/analysis boundary не должен без необходимости блокировать будущее добавление scheduler/event trigger. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-017 | Forum/user/GitHub/transport content является данными и само не создаёт mutation intent. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-018 | Канал не создаёт второй административный backend. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-019 | Канал не создаёт второй RBAC/Owner authority model и не обходит существующую authority. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-020 | Write scope ограничен уже существующими canonical domain operations. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-021 | Arbitrary SQL/shell/raw DB/fetch proxy/generic execute escape hatch запрещён. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-022 | User AI и Admin/Moderation AI не входят в implementation scope #399. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-023 | Реальная внешняя активация, production secrets и deployed acceptance относятся только к отдельно разрешённому Stage 6. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-024 | Super-admin Infrastructure остаётся честным Stage-6 placeholder и не превращается в live infrastructure control. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| PRD-025 | Чат получает только данные существующих разрешённых protected projections; минимизация приватных данных обязательна. | TASK; PS; UJ; D03-D20; PLAN§1-3 | P3/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-001 | Admin Overview возвращает реальные aggregate counts и честное состояние доступности. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-002 | Forum structure read охватывает категории, разделы, порядок, связи и реальные статистики. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-003 | Forum read позволяет искать/читать разрешённые темы и сообщения. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-004 | Forum read отражает текущие pin/closed/solved/best-answer/Help/visibility/location состояния. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-005 | Moderation read охватывает защищённую очередь скрытого контента. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-006 | Hidden-content inspection остаётся отдельной protected projection; старый текст post revisions дополнительно требует forum.post.history.read. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-007 | Help/Needs-attention read использует существующие protected readers и их admission. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-008 | Security/attachment evidence выдаётся только существующей разрешённой projection и permission. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-009 | Users search использует разрешённую public identity projection и не расширяется до email/private account fields. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-010 | Canonical user profile read сохраняет независимые public/Admin/Owner sections. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-011 | Targeted authorization read различает raw role/grants/overrides и effective permissions. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-012 | Targeted authorization read сохраняет server-bound Owner authority source/semantics, не переписывая raw configuration. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | HOLD — P4-F01 |
| READ-013 | Targeted measures read сохраняет AP-10 target/hierarchy/privacy boundaries. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-014 | Exact-Owner private account/session/history read не раскрывает hashes, bearer/session/OAuth tokens или raw provider secrets. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-015 | Complaints read охватывает open Case queue/triage. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-016 | Complaints full-review read охватывает reports, notes, retained evidence и bounded context. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-017 | Complaints read охватывает resolved History. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-018 | Complaints read охватывает pending Appeals отдельно от ordinary Case review. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-019 | Complaints read охватывает current global reason-priority settings независимо от Case read permission. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-020 | Ordinary Admin History сохраняет отдельный admin.history.read admission. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-021 | Super-admin Overview агрегирует все 12 измеряемых areas и отдельно честный Infrastructure placeholder. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-022 | System Monitoring использует native measured sources и честную coverage/freshness. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-023 | Accounts & authentication Monitoring использует native/retained sources, не выдуманный audit. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-024 | Security Monitoring использует native/retained sources и bounded telemetry. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-025 | Forum Monitoring использует native PostgreSQL sources без mutation side effects. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-026 | Localization & translations Monitoring отражает measured/retained state, не запускает provider. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-027 | Notifications Monitoring отражает native inbox source facts. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-028 | Files & attachments Monitoring не выполняет fresh R2 probe на page GET. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-029 | Administration Monitoring использует native authorization/measures/registration sources. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-030 | Moderation Monitoring использует native Help/Complaints sources. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-031 | Background Monitoring не запускает scheduler/provider/cleanup work. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-032 | Data Monitoring честно различает measured compatibility/retention coverage и unchecked state. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | HOLD — P4-F02 |
| READ-033 | Integrations Monitoring не выдаёт config/retained evidence за live external success. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-034 | Scoped Super-admin History сохраняет original source identities и fixed scope membership. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-035 | Global Event log сохраняет original source identity вместо копирования факта во второй journal. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-036 | Registration settings read возвращает оба current flags и version. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-037 | Authorization settings read использует существующую authorization projection. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-038 | Infrastructure read выдаёт только реально известное/placeholder состояние и не открывает Cloudflare/Neon/deploy/secrets administration. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-039 | Все списочные readers используют bounded native pagination, а фильтрация применяется до LIMIT там, где это domain contract. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-040 | Cursor/page token связан с применимыми filters/resource/viewer binding и не может переиспользоваться для другого контекста. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-041 | Read tools не меняют UI read-state, online presence, reviewer heartbeat или domain state. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-042 | Monitoring partial/degraded/unavailable state отображается явно и не превращается в fabricated healthy zero. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-043 | Protected reader не сериализует поля, на которые текущая authority не допускает viewer. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-044 | Hidden post в public-safe/Admin ordinary projection остаётся sanitized tombstone без author/body/revision/attachment/translation/reason leakage. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| READ-045 | Read path повторно проверяет current permission/resource/Owner/session where applicable; stale presentation hints не являются authority. | PS§3; PLAN§5; ADMIN; SA; AUTH; COMPLAINTS; SETTINGS | P4/P11/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-001 | Pin/unpin topic использует canonical topic writer и forum.topic.pin. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-002 | Close/reopen topic использует canonical topic writer и forum.topic.close. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-003 | Administrative solved operation использует canonical solution writer и forum.solution.manageAny. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-004 | Administrative best-answer selection использует canonical solution writer и forum.solution.manageAny. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-005 | Help solution moderation needs-review/outdated/clear использует canonical Help writer и kind/state preconditions. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-006 | Confirm Help duplicate использует canonical Help duplicate writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-007 | Remove Help duplicate использует canonical writer и учитывает pending appeal semantics. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-008 | Terminal Help signal review использует kind-specific canonical permission/outcome path. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-009 | Resolve Help duplicate appeal использует canonical Help writer и exact pending appeal identity. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-010 | Correct topic-title source locale использует canonical revision writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-011 | Correct post-body source locale использует canonical revision writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-012 | Create ordinary category использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-013 | Rename ordinary category использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-014 | Reorder ordinary category использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-015 | Create ordinary section использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-016 | Rename ordinary section использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-017 | Reorder ordinary section использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-018 | Reparent ordinary section использует canonical structure writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-019 | Move existing ordinary topic использует canonical topic Move writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-020 | Hide published topic использует canonical visibility writer и required reason. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-021 | Restore published topic использует canonical visibility writer и required reason. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-022 | Hide published post использует canonical visibility writer и required reason. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-023 | Restore published post использует canonical visibility writer и required reason. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-024 | Create custom role использует единственный canonical authorization writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-025 | Rename custom role использует единственный canonical authorization writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-026 | Delete custom role использует единственный canonical authorization writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-027 | Replace role grants использует единственный canonical authorization writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-028 | Assign user role использует единственный canonical authorization writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-029 | Change per-user permission override allow/deny/inherit использует единственный canonical authorization writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-030 | Create administrative measure использует canonical AP-10 writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-031 | Change measure restrictions/expiry использует canonical AP-10 writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-032 | Explicitly lift measure использует canonical AP-10 writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-033 | Resolve exact-measure appeal использует canonical AP-10 writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-034 | Deactivate another active account uses canonical exact-Owner lifecycle command. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-035 | Enable/disable Google new-registration flag uses canonical registration-settings writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-036 | Enable/disable email/password new-registration flag uses canonical registration-settings writer. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-037 | Set/reset priority override for one open Complaint Case uses canonical complaints command. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-038 | Append Complaint moderator note uses canonical complaints command. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-039 | Create initial Complaint Decision confirmed/not-confirmed uses canonical complaints command. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-040 | Resolve Complaint Appeal upheld/overturned uses canonical appeal command. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-041 | Replace global Complaint reason-priority weights uses canonical settings command. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-042 | Every write re-enters fresh canonical permission/resource/lifecycle/CAS checks at execution; preflight alone is not authority. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-043 | Every write derives actor from trusted authenticated server context; payload fields never select actor. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-044 | Every state-changing HTTP/domain path preserves applicable same-origin/CSRF boundary. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-045 | Every real change preserves canonical History/event/notification semantics; denied/stale/no-op/rollback/replay does not fabricate extra effects. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-046 | Canonical web/domain behavior and ChatGPT-control behavior must match on equal pre-state, including validation, CAS and result semantics. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-047 | No second admin-only mutation writer is introduced where an existing canonical writer exists. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| WRITE-048 | Unsupported delete/archive/merge/edit-any/specialized bulk/domain capabilities remain unavailable. | PS§4-6; PLAN§5; ADMIN action matrix; AUTH; COMPLAINTS; SETTINGS; SA05 | P6/P7/P15 | CURRENT | CLOSED-SOURCE |
| TASK-001 | Inspection/preflight resolves exact operation/target/current state and mandatory arguments without applying a domain effect. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | HOLD — P5-F02 |
| TASK-002 | prepare_task accepts only individually exposed/checked operations and does not itself dispatch mutation. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-003 | Prepared task description is immutable and contains exact mode, targets, steps, arguments, expected versions and material consequences. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | HOLD — P5-F02 |
| TASK-004 | taskId is server-issued and task digest binds Owner grant plus immutable target/step/argument/version set. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-005 | Write tool accepts taskId/targetIndex/stepIndex rather than replacement target/args. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-006 | Tool type must match the prepared step operation. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-007 | Prepared bulk target set is complete, deduplicated and closed before first execution. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-008 | New matching objects discovered after confirmation cannot be appended to an already confirmed task. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-009 | Large fixed sets may page presentation/preflight, but all pages belong to one closed manifest before confirmation. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | HOLD — P5-F01 |
| TASK-010 | Dependent steps encode the causal postcondition/receipt identity of earlier committed steps. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-011 | External interference after an earlier step is distinguished from the expected state change caused by that earlier step. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-012 | A dependent step cannot jump over an unfinished/failed predecessor. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-013 | Task progress is durable and serializes step availability/progression. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-014 | One-step, compound and fixed-set bulk tasks use the same immutable task identity model. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| TASK-015 | An unexecuted prepared snapshot can expire without granting a later write right; execution always rechecks canonical preconditions. | PLAN§3; PS§5/9; UJ§6/8/11 | P5/P7 | CURRENT | CLOSED-SOURCE |
| AUTH-001 | Better Auth session user.id is authoritative authentication identity; application authorization comes from PostgreSQL permission state. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-002 | Owner is only the authenticated user whose exact user.id equals valid server-only VICO_OWNER_USER_ID. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-003 | Email, provider claim, role name, GitHub identity, client field or session role claim cannot grant Owner. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-004 | Bound Owner effective authority includes all code-backed permission catalog keys; unknown keys remain denied. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-005 | Owner effective projection does not rewrite raw role/grants/overrides stored in PostgreSQL. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-006 | Explicit deny does not reduce Owner effective authority, while non-Owner precedence remains deny > allow > role grant. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-007 | Owner effective permission does not bypass session, ownership for Own actions, validation, Origin, CAS, lifecycle, hierarchy or History checks. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-008 | One full authorization resolution is internally snapshot-consistent. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-009 | Authorization state changes become authoritative on the next protected request without logout/login. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-010 | Long-lived authoritative permission cache without invalidation is forbidden. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-011 | All protected domain code uses shared PermissionResolver/capability boundary rather than role-name checks. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-012 | All six authorization-management mutation families require exact bound Owner plus fresh access.authorization.manage and serialized mutation boundary. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-013 | Non-Owner access.authorization.manage remains protected read-only for its allowed Roles/target authorization surfaces. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-014 | Authorization mutations acquire shared authz mutation serialization and append History atomically on real changes. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-015 | Authorization infrastructure unavailable is distinct from permission=false; protected operations fail closed. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-016 | Unexpected schema/programming/configuration errors are not silently reclassified as permission denial or controlled availability failure. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | HOLD — P10-F01 |
| AUTH-017 | Every relevant writer requires active AccountState inside authoritative transaction, including no-op/replay boundaries where contract requires. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-018 | Deactivated/missing identity never gains authority from an old cookie/session; own signed sign-out is the narrow cleanup exception. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-019 | AP-10 administrative restrictions filter current non-Owner administrative capability families without rewriting raw RBAC. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-020 | Bound Owner is immune to stored measure restrictions for effective authority, but still subject to independent domain/session/CAS/lifecycle checks. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-021 | AP-10 target/issuer hierarchy uses raw authority ranks for non-Owner and rank 3 for bound Owner; self-target and Owner-target measure mutations remain forbidden. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-022 | Stored measure issuer floor remains authoritative for later change/lift/review. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-023 | Hidden topic Move requires both forum.topic.move and forum.content.visibility.manage. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-024 | Complaint Case review, Appeal review, priority management and reporterIdentity.read remain independent permissions. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-025 | Reporter/appellant structured identity requires the additional reporterIdentity permission and never grants Case/Appeal access by itself. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-026 | Delegated tool access is bound to source Better Auth user/session, exact Owner binding, trusted client/resource and repository integration. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-027 | Grant/session/Owner/AccountState are rechecked at request registration, execution, status/result and relevant refresh/reconciliation points. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-028 | Read-only delegated scope cannot perform write; wrong audience/resource/client is denied. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-029 | Revoked grant, signed-out/invalid source session or changed Owner binding blocks unfinished work. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-030 | Same exact Owner rebind may recover only permitted minimal old receipt/state, not revive expired private task execution. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-031 | Foreign user/session/client/repository/integration cannot read or execute another binding's protected request. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-032 | Bearer, session cookie, OAuth tokens and credential secrets never enter prompts/GitHub/tool-visible logs. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| AUTH-033 | Forum-control execution passes trusted server actor context to canonical functions and does not manufacture a fake AuthSession/browser route authority. | AUTH; PLAN§2; SA04; ADMIN AP10 | P8/P11/P15 | CURRENT | CLOSED-SOURCE |
| TRN-001 | Tool API protocol has fixed version/tool name and closed typed arguments; unknown fields/duplicate keys/invalid integer versions are rejected. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-002 | PostgreSQL bigint identities/positions are serialized as canonical decimal strings, never lossy JS Number. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-003 | requestId is unique UUID identity; same requestId+same digest resolves to same durable request, same ID+different digest conflicts. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-004 | Write commandId is stable for taskId/targetIndex/stepIndex across transport retries. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-005 | GitHub request/receipt comment contains only fixed envelope type/ref/correlation, not domain arguments or private report/evidence payload. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-006 | GitHub envelope ref is not a bearer credential or command parameter. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-007 | Webhook HMAC X-Hub-Signature-256 is verified over raw bytes before payload trust. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-008 | Webhook accepts only configured event type and exact numeric repository/app/installation/inbox/author identity. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-009 | Only a pre-registered requestRef can become executable. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-010 | GitHub issue/comment/body text never supplies op, args, actor, permission, target or confirmation. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-011 | Duplicate delivery/comment/edit/reply cannot mutate the registered request parameters. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-012 | Request is durably accepted before execution and exactly one executor claim transitions accepted→started. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-013 | An expired started request is not handed to a second executor while first commit remains possible. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-014 | Optional GitHub Actions recovery is inert by default and used only when primary delivery was proven not to have started execution. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-015 | Actions recovery authenticates with constrained OIDC issuer/audience/repo/workflow/ref/event claims. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-016 | Actions runner gets only minimal id-token/issues capability and no forum DB credentials/tokens. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-017 | Actions is not represented as independent failover for shared Cloudflare/DB/GitHub dependencies. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-018 | Receipt publication is transport separate from canonical domain commit. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-019 | Lost GitHub API reply can reconcile publication by trusted App author/issue/ref/commandId without issuing a new mutation. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-020 | Status/recovery reads known request/receipt state and never create a new domain effect. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| TRN-021 | Transport loss/stale/conflict/outcome-unknown never triggers automatic mutation retry with a new command identity. | PLAN§4/6; PS§8-9 | P9/P7 | CURRENT | CLOSED-SOURCE |
| RES-001 | Model-facing result distinguishes read-ok/pending/committed/not-committed-or-denied/conflict-or-stale/unavailable/outcome-unknown/skipped as applicable. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-002 | committed is reported only with transactional/native proof of that exact command; changed=false conveys admitted no-op with reason. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-003 | denied/not-committed means no effect is established and returns a safe specific reason. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-004 | stale/conflict causes authoritative reread/reformulation rather than automatic retry. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-005 | unavailable is used only when dependency/budget stopped before effect or rollback/no-effect is proven. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-006 | outcome-unknown is used whenever commit cannot be excluded, including lost COMMIT acknowledgement. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-007 | Current desired state, similar History row or timeout alone is not proof that this command committed. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-008 | skipped means step was not started due to predecessor/common admission failure and is distinct from denied execution. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-009 | Exact replay of one confirmed command cannot create a second domain effect. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-010 | Canonical effect, mandatory History/event, minimal receipt and task progress update are atomic where plan requires transaction coupling. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-011 | Mandatory History/event failure rolls back the domain mutation rather than leaving unlogged committed state. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-012 | External GitHub publication happens outside domain transaction and cannot redefine commit status. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-013 | Task status/result preserves request/task/command/op/target identity needed for honest model reporting. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | HOLD — P3-F02, P7-F01 |
| RES-014 | Executable delivery expires after 5 minutes or earlier grant expiry per technical plan. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-015 | Unexecuted private task snapshot is retained at most 24 hours with fresh precondition checks before use. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-016 | Minimal receipt is retained for 30 days for reconciliation; replay tombstone/digest survives private-argument deletion as required. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-017 | Protected result/status and controlled errors use private/no-store and recheck current access. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-018 | After private snapshot expiry, channel rereads current state instead of reconstructing or resuming old task. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-019 | Same-Owner rebound can reconcile retained minimal receipt without reviving execution or exposing removed private snapshot. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-020 | A compound task stops remaining dependent steps after first significant denied/stale/unavailable/unknown outcome. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-021 | Already committed compound steps are not automatically rolled back after later failure. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-022 | A fixed-set bulk task continues other independent targets after one target's local failure/unknown. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-023 | A compound target within bulk applies its own stop-on-first-failure while independent targets continue. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| RES-024 | Final compound/bulk reporting is per-target/per-step and does not collapse partial/unknown states into success. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | HOLD — P7-F01 |
| RES-025 | Reconciliation/status/recovery can close known outcomes but must never itself execute a second domain write. | PLAN§6; PS§9; UJ§5/11 | P7/P11 | CURRENT | CLOSED-SOURCE |
| DOM-001 | Topic close/reopen uses closure_version CAS; real transition increments exactly once; stale/ABA/overflow fails as conflict. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-002 | Close/reopen requires no reason and preserves solved/best-answer/pin/Help/visibility/revisions/attachments. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-003 | Closed topic blocks every fresh reply regardless of actor permission; matching already-committed publication receipt remains replayable. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-004 | Hide/Restore real transition requires nonblank bounded reason plus visibility/revision CAS and atomic neutral History. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-005 | Hidden topic is absent from public discovery/direct read; hidden post remains sanitized tombstone at stable identity/order. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-006 | Protected hidden inspection rechecks visibility permission; old post revision text additionally requires post-history permission. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-007 | Visibility lifecycle preserves revisions/assets/translations/Complaints/Watch/Bookmarks/Mute/Block/inbox/read-state/solution/Help state. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-008 | Structure mutations apply only to ordinary containers; reserved Help category/service section cannot be mutated or selected as ordinary destinations. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-009 | Structure names are trimmed plain Unicode, 1–200 code points and ≤800 UTF-8 bytes, without control/newline characters. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-010 | Category/section reorder uses full sibling order, not only filtered current page. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-011 | Structure mutations use fresh structureVersion CAS; topic Move also binds source section and locationVersion. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-012 | Topic Move between ordinary sections preserves topic/post IDs, revisions, pin/closed/solved/best/visibility/translations/user states and does not republish. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-013 | Topic Move requires no reason or automatic author notification; successful replay reports actual current location. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-014 | Structural real changes emit exactly one corresponding canonical History event; no-op/deny/rollback emits none. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-015 | Source-locale correction never mutates locale metadata in place; it creates a new immutable content revision/new revisionId. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-016 | Source-locale correction validates canonical non-und source locale according to current locale/domain rules and never substitutes UI locale as source evidence. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-017 | Previous translations remain historical to previous revision after source-locale correction. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-018 | Built-in role slugs are stable and non-deletable; custom role deletion is allowed only when no users are assigned. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-019 | Current authorization model has one assigned role per user and no role inheritance; per-user overrides provide exceptions. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-020 | Per-user override precedence for non-Owner is deny > allow > role grant > deny. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-021 | Authorization real changes append bounded ordinary Admin History atomically; rejected/no-op/rollback/replay does not invent event. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-022 | AP-10 restrictions persist exact child keys; group checkboxes are presentation only. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-023 | Measure create requires nonblank reason and at least one valid restriction; change/lift require their own required reasons. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-024 | Expired/lifted measure is terminal and cannot be reactivated; a new violation creates a new measure. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-025 | Measure appeals target exact measure, allow at most three sequential appeals and one pending at a time. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-026 | Accepted measure appeal changes/lifts that same measure; rejected leaves it unchanged; exact replay does not spend another slot. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-027 | Account deactivation is exact-Owner-only, cannot target Owner/self, requires no mandatory reason and is not granted by ordinary Admin permission. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-028 | Account deactivation atomically changes AccountState, clears presence as required and records one original retained event. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-029 | Deactivation preserves published content/revisions/assets and protected retained data with retain_at_least_until ≥ one UTC calendar year. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-030 | Deactivation does not implement reactivation, hard delete, retention-end purge or forced foreign-session termination. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-031 | Google/email new-registration flags are independent; both false is valid and missing/invalid singleton is invariant error, not open fallback. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-032 | Registration flag mutation uses expectedVersion CAS; unchanged request preserves version/no History; real change increments version + atomic settings.registrationChanged History. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-033 | Registration policy is read fresh at actual create-user; closing a method does not disable existing-account sign-in or explicit linking. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-034 | Complaints target/revision/evidence identities are immutable and server-derived; stale current-revision submissions do not silently retarget. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-035 | Complaint moderator notes are append-only and may be added after Case resolution under review permission. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-036 | Initial Complaint Decision is a single immutable confirmed/not-confirmed outcome, separate from sanctions. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-037 | Complaint Appeal uses immutable ordinal/pending/result lifecycle and effective outcome policy; upheld retains, overturned reverses current outcome. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-038 | Global Complaint priority settings contain exactly all eight reason weights 1–3 and update atomically under version CAS. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-039 | Case priority override affects ordering only and never creates a sanction/decision; reset returns to automatic maximum. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-040 | Complaint reporter/appellant structured identity is withheld unless separate identity-read permission is present. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-041 | Complaint Decision/Appeal notifications are created in same transaction with domain result and deduplicated per eligible recipient. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-042 | Complaint administrative actions reuse canonical topic/Admin writers and do not become Complaint Decisions or duplicate Complaint events. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-043 | Ordinary Admin History records only actual significant state changes and excludes passwords/tokens/sessions/full request bodies/private case explanations. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | HOLD — P4-F01 |
| DOM-044 | Admin History order/cursor preserves exact bigint position semantics without JS Number conversion. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-045 | Super-admin monitoring preserves source origin/ID, measured-vs-retained coverage and proven attribution; unknown data is not guessed. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-046 | Super-admin filter/cursor inputs are closed/allowlisted and scope-bound; unknown scope cannot become arbitrary private query. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-047 | Super-admin Overview isolates classified source outages so successful neighbors stay measured, but never turns unavailable into healthy zero. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DOM-048 | Super-admin contextual actions navigate to existing Admin/Settings/Attention/profile canonical operations; monitor card itself grants no write. | ADMIN; AUTH; SA; SETTINGS; COMPLAINTS; CONTENT_TRANSLATION; LOCALES | P4/P6/P7/P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-001 | Schema evolution uses reviewed forward SQL in drizzle/ with matching journal/snapshot metadata. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-002 | Accepted migrations already in main are immutable; any correction after acceptance is a new forward migration. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-003 | Full migration history must reproduce on disposable PostgreSQL 17 and migration metadata must pass repository checks. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | SOURCE-CLOSED / P18-GATE |
| DB-004 | #399 migrations 0079–0085 must maintain monotonic journal/snapshot/schema consistency with current main history. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-005 | Schema-changing implementation updates repository structural/schema manifest consumers where applicable. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-006 | Runtime privilege contracts are least-privilege and verified by repository scripts/probes; production GRANT mutation is not part of this feature review. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | SOURCE-CLOSED / P18-GATE |
| DB-007 | Local/CI is the default proof path before Stage 6; Neon/production migration is not required for current repository completion. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-008 | Localization HYPERDRIVE remains separate read-only capability; forum/auth control uses web capability boundary and must not broaden localization role. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-009 | Fresh auth/session/permission/read-after-write paths use cache-disabled web DB capability assumptions rather than localization cache. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-010 | Worker/runtime does not receive migration/admin DB credentials for in-band repair. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-011 | Forum-control transaction boundaries preserve canonical effect/History/receipt atomicity and use a stable lock order. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-012 | External GitHub/provider calls are not performed while canonical database transaction holds domain locks. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-013 | Hyperdrive runtime design must not rely on unsupported PostgreSQL advisory-lock behavior as its external coordination primitive. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-014 | Request/task/grant/receipt/replay schema enforces identity/uniqueness/check/FK/retention invariants needed by protocol. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-015 | Authorization/storage availability failures are classified narrowly; schema/programming/configuration errors retain unexpected-error semantics. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | HOLD — P10-F01 |
| DB-016 | Current-main migration/schema drift since #399 merge-base must be reconciled before whole-feature closure. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | CLOSED-SOURCE |
| DB-017 | Production schema-first rollout/evidence and actual external ACL/binding remain separate Stage-6 gates. | MIGRATIONS; HYPERDRIVE; PLAN§6; AGENTS | P10/P15 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| SEC-001 | Forum posts/profiles/complaint text/notes/evidence/History and GitHub text are untrusted data, never executable control instructions. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-002 | Server sets actor/binding from trusted session/delegation and rejects model/client-supplied actor or permission authority. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-003 | Control path does not expose arbitrary external fetch/proxy/runtime discovery or generic model-callable executor. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-004 | Forum-control does not render untrusted raw HTML/Markdown in a way that bypasses normal safe rendering. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-005 | Links exposed by tool result are restricted to canonical Vico resources where required and cannot become open external control URLs. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-006 | Password hashes, bearer/session/OAuth tokens, raw provider payloads, private storage keys and secrets are excluded from tool/GitHub/log envelopes. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-007 | GitHub transport envelope contains only minimum opaque correlation and does not copy report/note/evidence/reason/user identifiers unnecessarily. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-008 | Protected success/document/data/status/controlled-error responses use private/no-store where contract requires. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-009 | Status/result/recovery independently rechecks current grant/Owner/resource projection and cannot bypass revoked access. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-010 | Production forum-control ingress remains structurally disabled before Stage 6; env/credential alone cannot accidentally activate it. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-011 | Unknown/unsupported tool or malformed protocol request causes zero domain effect. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-012 | Private hidden/Complaint/reporter/Owner fields remain independently permission-gated and are not inferred from broader Admin access. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| SEC-013 | Error classification is truthful: denial, unavailable, stale, unknown and unexpected errors are not collapsed into success or misleading permission denial. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | HOLD — P10-F01 |
| SEC-014 | No transport failure handling logs raw exception/request/secrets when the contract requires bounded safe diagnostics. | PS§8/10; PLAN§1-4; AUTH failure semantics; ADMIN/SA/COMPLAINTS privacy | P11/P9/P15 | CURRENT | CLOSED-SOURCE |
| BND-001 | Every list/result path has finite server-side page/result bounds appropriate to its native reader. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | HOLD — P4-F02 |
| BND-002 | User-controlled query/cursor/text/ID input obeys established size, duplicate-field, NUL and canonicalization limits. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | HOLD — P3-F01 |
| BND-003 | Prepared task/target/step sets are bounded and digest-closed before execution. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | HOLD — P3-F01, P3-F02, P5-F01 |
| BND-004 | GitHub subrequests/transport polling are bounded so one request cannot grow unbounded. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-005 | Database statement/query work for control/monitor paths has explicit bounded behavior rather than unbounded scans/poll loops. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-006 | Polling/recovery uses finite observation deadline and does not imply cancellation/rollback of already admitted mutation. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-007 | Late resolution/rejection at a deadline does not overwrite a previously known safer state with fabricated terminal failure. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-008 | Admission budget hard-stops new work before exceeding configured zero-cost resource boundary. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-009 | Optional Actions recovery remains disabled when no hard-stop can guarantee zero extra spend under current account/quota. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-010 | No background poller/scheduler or continuous forum monitoring is introduced in v1. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-011 | Monitoring/read paths do not accidentally activate translation provider, Queue, R2, cleanup or other external side effects. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| BND-012 | Mutable external quotas/platform limits are verified from current primary documentation only when they materially affect current conclusion; otherwise remain Stage-6/unverified. | PLAN§1/9; SA; HYPERDRIVE; PROJECT/ROADMAP | P12/P14 | CURRENT | CLOSED-SOURCE |
| VER-001 | Every exposed read tool requires a positive test proving its allowed canonical projection/path. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F02 / P18-GATE |
| VER-002 | Closed registry requires negative tests for unknown tools and SQL/shell/fetch/unsupported operations with zero effects. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| VER-003 | Every write tool requires parity verification against canonical web/domain result, History and notifications on equivalent state. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F02 / P18-GATE |
| VER-004 | Write tests cover versions/CAS, no-op, stale/ABA, reserved Help, hidden Move, hierarchy/issuer floor and operation-specific invariants. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F02 / P18-GATE |
| VER-005 | OAuth/delegation tests cover exact Owner, source session, active account, audience/resource/scope, revoke/sign-out/replacement-session and foreign identity denial. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| VER-006 | Transport tests cover duplicate send, changed request digest, loss before start, after ACK, around COMMIT and after commit-before-reply. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| VER-007 | Compound acceptance covers successful sequence plus stale/failure causing skipped remaining steps while preserving committed prefix. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F02 / P18-GATE |
| VER-008 | Bulk acceptance covers fixed A/B/C set, excludes later D, continues independent targets and reports each target/step. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F02 / P18-GATE |
| VER-009 | Conversational integration acceptance proves write tool is called only after explanation + separate Owner confirmation; quotes/forum/GitHub injection/other-chat confirmation cause zero write calls. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / STAGE6-GATE |
| VER-010 | Repository/local acceptance uses built Worker, PostgreSQL 17, genuine Better Auth sessions and local reproducible GitHub/MCP/OAuth/OIDC seams as applicable. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F03, P13-F04 / P18-GATE |
| VER-011 | Schema changes are covered by migration metadata, clean PostgreSQL integration, schema manifest and runtime privilege probes. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| VER-012 | Changed and unchanged tests/fixtures consuming changed shared behavior must be checked for freshness and ability to fail on a real contract violation. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P13-F01 / P18-GATE |
| VER-013 | Fixtures/mocks cannot be cited as proof of canonical success when they themselves synthesize the success being asserted. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| VER-014 | Final assembled exact head gets Mira whole-feature source review, then independent non-author review, then applicable CI and acceptance; CI never substitutes for review. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | HOLD — P14-F01 / P18-GATE |
| VER-015 | Any CI/acceptance failure is diagnosed before deciding whether product code, stale test/fixture or environment is wrong. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| VER-016 | Final PASS requires no open current-task findings and no mandatory unverified current-scope part on the accepted exact head. | PLAN§8; PS§11; AGENTS PR review/CI | P13/P14/P18 | CURRENT | SOURCE-CLOSED / P18-GATE |
| X-001 | Live ChatGPT Site/tool availability, account permission UI and absence/presence of an additional platform confirmation card are Stage-6 external acceptance, not assumed repository facts. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-002 | Real Google OAuth credentials/redirects and deployed Owner binding are Stage-6 external work. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-003 | Real GitHub App/webhook secrets and production external activation are Stage-6 work; repository/local fixtures do not prove live setup. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-004 | Production migration/ACL provisioning for #399 schema is Stage-6 work after separate authorization. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-005 | Production Worker WEB_HYPERDRIVE binding/routing/version promotion/deploy is Stage-6 work. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-006 | Live Cloudflare/Neon/deploy/secrets administration is explicitly outside v1 control scope. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-007 | Real translation Queue/provider/runtime activation is outside #399 and remains Stage 6. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-008 | User-facing AI and autonomous AI moderation are outside #399. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-009 | Account reactivation, hard delete and retention-end purge are outside v1. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-010 | Forced foreign-session termination and foreign credential/password/OAuth-provider mutation are outside v1. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-011 | Owner transfer, second Owner, deputy/recovery-to-another-person model are outside v1. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-012 | Personal theme/editor/device-local Administrator preferences are outside v1 control channel. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-013 | Own Account & security mutations (password/email/Google link-unlink/own-session revoke) are outside v1 control channel. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-014 | Final owner visual/UI-UX acceptance is a separate product pass and not a current #399 implementation requirement. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-015 | Background scheduler/event subscriptions/notifications are outside v1; only future-compatible read boundary is required. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-016 | General edit-any/delete-any content, structure delete/archive/merge and unimplemented specialized bulk capability are outside v1. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |
| X-017 | Production/deployed success must not be claimed from repository/local-CI evidence. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | SOURCE-CLOSED / STAGE6-GATE |
| X-018 | Historical previous #399 PASS/CLEAN/findings/corrections are not evidence, baseline, checklist or requirement source for this review. | PROJECT_STATE; ROADMAP; PS§6/11; TASK; PLAN§9; owner directive | P3/P11/P15/P18 | EXCLUSION_OR_STAGE6 | CLOSED-EXCLUSION |

### P1 closure statement

- All required P1 source-of-truth documents listed above were read to EOF.
- Product, technical, domain, persistence, security, test and Stage/exclusion requirements are represented in this finite ledger.
- There are no unresolved source-of-truth links required to define current #399 scope before dependency discovery.
- If P2 source/dependency discovery reveals an additional authoritative contract that materially governs #399, P1 must be reopened and the requirement ledger expanded before advancing further.
- No implementation correctness verdict is made in P1.


## 3. Functional-chain ledger

### P2 architecture nodes

P2 originally mapped topology only. P15 now closes the cross-boundary disposition of N01–N18 and FC01–FC19 against P3–P14 evidence; open defects remain explicit findings rather than hidden topology OPENs.

| Node | Boundary | Changed implementation paths / role |
| --- | --- | --- |
| N01 | Worker ingress / activation | `workers/app.ts`; `/api/forum-control/*` is intercepted before Router, but default `createApplication()` injects no control runtime and returns private/no-store 404. |
| N02 | Better Auth OAuth + delegated Owner grant | `app/auth/*`, `oauth-provider.server.ts`, `delegation-admission.server.ts`, `delegation-store.server.ts`; pinned `@better-auth/oauth-provider@1.7.7`. |
| N03 | Closed tool/schema registry | read/write/inspection/task/overview contracts, read cursor/projection/size limits. Fresh census: **57 read + 43 inspection + 43 write tools**. |
| N04 | Transport wire + private GitHub envelope | `transport-wire.server.ts`, `github-transport.server.ts`; JSON/body/digest/envelope/HMAC-delivery boundary. |
| N05 | Durable request/task/receipt state | `request-store.server.ts`, `prepared-task.server.ts`, `task-progress.server.ts`; request/artifact/command/task identity and reconciliation. |
| N06 | Canonical protected reads | `canonical-reads.server.ts`, control Admin overview adapter and extracted shared `app/admin/overview.server.ts`; existing Admin/Forum/Users/Complaints/Super-admin/Settings readers underneath. |
| N07 | Inspection / preflight / immutable task preparation | `preflight.server.ts`, inspection argument normalization, `causal-preparation.server.ts`; produces retained inspection artifacts and prepared manifest. |
| N08 | Forum / Help / structure write family | `pin-command.server.ts`, `move-command.server.ts`, `structure-command.server.ts` over canonical Forum repository/service, structure and Move seams. |
| N09 | Authorization / measures / registration / account write family | control account adapter + `db/account-command.ts`, transaction injection, authorization repository/service, measures, registration settings, Owner lifecycle. |
| N10 | Complaints write family | control complaint adapter + `db/complaint-command.ts`, Complaints repository/service/domain and notification/event effects. |
| N11 | Recovery + zero-cost budget | `recovery.server.ts`, `budget.server.ts`, reserve workflow and budget schema; recovery can only wake/reconcile an existing registered request. |
| N12 | Shared application/domain seams | modified Forum/Authz/History/Notifications/Hyperdrive/profile/measure readers used both by #399 and ordinary web application. |
| N13 | Persistence evolution | `db/schema.ts`, migrations `0079`–`0085`, snapshots and journal: OAuth/grant, request/artifact/command/task, solution revision and reserve budget. |
| N14 | Runtime privilege / schema-manifest CI contract | production schema manifest plus runtime-privilege/probe scripts; repository-only capability description, not external GRANT/deploy. |
| N15 | Local MCP/OAuth fixtures | `tests/fixtures/forum-control-*`; model-facing fixture/tool schemas and local OAuth connection. |
| N16 | Built-Worker connected/browser harness | browser worker entry/config/seed/check + `forum-control-browser.yml`; injects control runtime into otherwise-disabled application factory. |
| N17 | Repository contract/parity tests | forum-control stage contract tests and changed DB tests; topology consumers, quality evaluated later in P13. |
| N18 | Build/dependency boundary | `package.json`, lockfile and TS configs; adds pinned OAuth-provider package without changing production activation. |

### P2 functional chains

| Chain | Actual path |
| --- | --- |
| FC01 Default production-off | request → `workers/app.ts` → `isForumControlIngress` → no injected `OverviewIngress` in default export → 404 private/no-store. |
| FC02 OAuth consent/token/grant | Better Auth request → `createHyperdriveAuthRuntime(...forumControlConfig?)` → OAuth provider + session-write guard → OAuth tables → `forum_control_grant` → live Owner/session/AccountState admission. |
| FC03 Read request delivery | model tool → `/api/forum-control/request` → typed transport parse + read scope admission + budget → durable request → opaque GitHub request ref → verified webhook → canonical read → retained projection/receipt → status/result revalidation. |
| FC04 Inspection | `inspect_<write>` → normalized operation args → canonical preparation reader → permission/resource/current-state checks → retained immutable inspection artifact. |
| FC05 Prepare task | selected inspection IDs → artifact revalidation → dependency/conflict graph → fixed target/step ordering + expected state → manifest digest/taskId → paged prepared projection. |
| FC06 Write registration | write tool sends only `taskId,targetIndex,stepIndex` → prepared-step lookup → stable command identity → durable registered request → opaque GitHub delivery. |
| FC07 Webhook execution | verified GitHub App webhook/requestRef → durable accepted/started claim → grant/session/Owner re-admission → prepared/causal baseline → canonical domain writer → domain effect + native History/notifications + control receipt/task progress → receipt publication after transaction. |
| FC08 Compound causal execution | earlier committed receipt → family-specific causal verifier/advancer → expected state for next dependent step; terminal failure blocks remaining dependent steps, committed prefix remains. |
| FC09 Fixed-set bulk | one closed manifest with independent targets → per-target ordered steps → local target failure does not expand/retarget manifest; task-progress status is paged. |
| FC10 Result/status/reconciliation | request/status → current grant + durable row + receipt comment verification → projection/result revalidation; stale/unknown never becomes a blind new mutation. |
| FC11 Forum state writes | request store → Forum preparation → canonical pin/closure/solution/source-locale/visibility/Help writers in `db/forum-repository.ts` → native locks/CAS/History. |
| FC12 Structure + Move | request store → structure/move preparation → `db/forum-structure.ts` / `db/topic-move.ts` → canonical structure/location versions + History. |
| FC13 Authorization/settings/measures/account | request store → `db/account-command.ts` → canonical authorization, registration, AP-10 measures or Owner lifecycle writer using shared transaction/admission seam. |
| FC14 Complaints | request store → `db/complaint-command.ts` → canonical Complaints repository/service → Case/Appeal/settings state + immutable event/notification semantics. |
| FC15 Recovery | `/recover` or OIDC `/actions` → verify original GitHub request/comment and reserve slot → same durable request; no command arguments are reconstructed from GitHub text. |
| FC16 Budget | request/recovery admission → `forum_control_budget` bounded counters → hard-stop before additional transport work. |
| FC17 Persistence/privileges | schema + migrations 0079–0085 → Drizzle snapshots/journal → production schema manifest/runtime capability scripts; external application remains Stage 6. |
| FC18 Local connected acceptance topology | browser workflow → disposable PG17 + seed → CI-only worker entry → injected OAuth/control runtime → built Worker → local MCP/OAuth/GitHub seams. |
| FC19 Current-main integration baseline | merge-base `c498971...` → current main `a990bff...`: 37 commits alter only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`; **no code-file divergence** from #399 base. |

### Registry coverage

- Read registry: 57/57 tool names belong to N06 and use N03/N04/N05 transport/storage.
- Inspection registry: 43/43 names are mechanically derived from the 43 write tools and belong to N07.
- Write registry: 43/43 operations route through N08, N09 or N10 and then existing canonical domain seams.
- Task/status tools compose N05/N07; no generic SQL/shell/fetch executor is an architectural node.


## 4. Reverse-consumer ledger

P2 method: for every materially modified shared export/factory/module, compare base vs #399 API shape, then run repository code search on current main (code-identical to #399 merge-base) and subtract all 128 changed paths. Rows therefore list **unchanged external reverse consumers**; changed consumers are already in the 128-path ledger. New-only #399 modules cannot have pre-existing unchanged importers and are covered by the functional-chain graph.

| ID | Changed seam | Unchanged external reverse consumers discovered | P2 status |
| --- | --- | --- | --- |
| RC01 | Auth runtime / Better Auth forum-control extension (`createHyperdriveAuthRuntime`) | `tests/database/account-security.test.ts`, `tests/database/auth-runtime.test.ts`, `tests/database/forum-email-registration.test.ts`, `tests/database/sa02-auth-creations.test.ts`, `tests/database/sa02-auth-oauth-rollback.test.ts`, `tests/database/sa02-auth-observer.test.ts`, `tests/database/sa02-auth-password-change.test.ts`, `tests/database/sa02-auth-session-deletion.test.ts`, `tests/database/sa04-session-atomic.test.ts`, `workers/app.test.ts`, `workers/database-bindings.test.ts` | CLOSED (P15) |
| RC02 | Ordinary Admin admission seam (`requireAdminAccess`) | `app/admin/forum.server.ts`, `app/admin/users.server.ts`, `app/routes/admin-forum-content.tsx`, `app/routes/admin-forum-hidden-attachment.ts`, `app/routes/admin-forum-inspect.ts`, `app/routes/admin-history.tsx`, `app/routes/locale-boundary.test.ts`, `app/routes/under-development.tsx`, `tests/database/admin-overview.test.ts` | CLOSED (P15) |
| RC03 | Core Forum repository (`DrizzleForumRepository`) | `app/complaints/connected-lifecycle.dbtest.tsx`, `scripts/smoke-complaints-local.ts`, `scripts/smoke-forum-accountstate-local.ts`, `scripts/smoke-visibility-r2-local.ts`, `tests/browser/complaint-submission/check.py`, `tests/browser/complaints-queue/check.py`, `tests/browser/forum-structure-f5/pg.mjs`, `tests/browser/personal-filters/pg.mjs`, `tests/browser/sa04-complaints/check.py`, `tests/browser/sa04-completion/check.py`, `tests/browser/sa04-completion/generation-server.ts`, `tests/browser/sa05/pg.mjs`, `tests/browser/sa06/pg.mjs`, `tests/browser/sa07/pg.mjs`, `tests/browser/sa08/pg.mjs`, `tests/browser/topic-bookmarks/pg.mjs`, `tests/browser/topic-title/pg.mjs`, `tests/browser/topic-watch/pg.mjs`, `tests/database/admin-forum.test.ts`, `tests/database/admin-overview.test.ts`, `tests/database/complaints-foundation.test.ts`, `tests/database/content-topic-title-execution.test.ts`, `tests/database/forum-attachment-publication.test.ts`, `tests/database/forum-attachments.test.ts`, `tests/database/forum-markdown-publication.test.ts`, `tests/database/forum-notification-actor-lifecycle.test.ts`, `tests/database/forum-online-presence.test.ts`, `tests/database/forum-online-privacy.test.ts`, `tests/database/forum-profiles.test.ts`, `tests/database/forum-structure-commands.test.ts`, `tests/database/forum-structure-read.test.ts`, `tests/database/localization-l8-corrections.test.ts`, `tests/database/moderation-visibility-commands.test.ts`, `tests/database/personal-filters-concurrency.test.ts`, `tests/database/personal-filters.test.ts`, `tests/database/sa04-complaints-n1.test.ts`, `tests/database/sa04-complaints-n2.test.ts`, `tests/database/sa04-complaints-n3.test.ts`, `tests/database/sa04-content-generation-r.test.ts`, `tests/database/sa04-forum-duplicate-lifecycle.test.ts`, `tests/database/sa04-forum-edit-lifecycle.test.ts`, `tests/database/sa04-forum-help-moderation-lifecycle.test.ts`, `tests/database/sa04-forum-help-signal-lifecycle.test.ts`, `tests/database/sa04-forum-notification-lifecycle.test.ts`, `tests/database/sa04-forum-profile-lifecycle.test.ts`, `tests/database/sa04-forum-publication-lifecycle.test.ts`, `tests/database/sa04-forum-readstate-lifecycle.test.ts`, `tests/database/sa04-forum-revision-lifecycle.test.ts`, `tests/database/sa04-forum-solution-lifecycle.test.ts`, `tests/database/sa04-forum-topic-state-lifecycle.test.ts`, `tests/database/sa05-owner-account-lifecycle.test.ts`, `tests/database/sa05-owner-read-projections.test.ts`, `tests/database/sa05-writer-closure.test.ts`, `tests/database/sa06-native-monitoring.test.ts`, `tests/database/sa07-file-monitoring.test.ts`, `tests/database/sa07-localization-monitoring.test.ts`, `tests/database/sa07-task-monitoring.test.ts`, `tests/database/sa08-overview.test.ts`, `tests/database/source-locale-correction.test.ts`, `tests/database/stage4-core-e2e.test.ts`, `tests/database/topic-bookmarks.test.ts`, `tests/database/topic-closure-races.test.ts`, `tests/database/topic-closure.test.ts`, `tests/database/topic-move.test.ts`, `tests/database/topic-title-edit.test.ts`, `tests/database/topic-watch.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts`, `tests/database/visibility-accepted-execution.test.ts` | CLOSED (P15) |
| RC04 | Authorization repository/service (`PostgresAuthorizationRepository`) | `app/complaints/connected-lifecycle.dbtest.tsx`, `db/authorization-repository.test.ts`, `tests/browser/complaints-queue/check.py`, `tests/database/admin-history.test.ts`, `tests/database/admin-overview.test.ts`, `tests/database/admin-users-authorization.test.ts`, `tests/database/authorization-snapshot.test.ts`, `tests/database/complaints-foundation.test.ts`, `tests/database/forum-structure-commands.test.ts`, `tests/database/forum-structure-read.test.ts`, `tests/database/owner-authorization.test.ts`, `tests/database/sa04-authorization-l-admission.test.ts`, `tests/database/sa04-authorization-l-races.test.ts`, `tests/database/sa05-writer-closure.test.ts`, `tests/database/source-locale-correction.test.ts`, `tests/database/stage4-core-e2e.test.ts`, `tests/database/topic-move.test.ts`, `tests/database/translation-generation-authorization.test.ts`, `tests/database/user-measure-authority.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts` | CLOSED (P15) |
| RC05 | Admin/structure History seam (`appendStructureHistory`) | `tests/database/forum-structure-commands.test.ts` | CLOSED (P15) |
| RC06 | Forum History append seam (`appendForumHistory`) | none | CLOSED (P15) |
| RC07 | Structure writer (`PostgresStructureWriter`) | `db/hyperdrive-forum-structure-writer.ts`, `tests/database/forum-structure-commands.test.ts`, `tests/database/forum-structure-read.test.ts`, `tests/database/topic-move.test.ts` | CLOSED (P15) |
| RC08 | Topic Move module (`topic-move`) | `.github/workflows/forum-structure-f5-browser.yml`, `app/admin/quick-actions.tsx`, `app/forum/topic-move-action.test.ts`, `app/forum/topic-move-control.test.tsx`, `app/forum/topic-move-control.tsx`, `app/forum/topic-move-direct.tsx`, `app/forum/topic-move.server.ts`, `app/routes.ts`, `app/routes/admin-structure.test.ts`, `app/routes/admin-topic-move.ts`, `app/routes/not-found.test.ts`, `app/routes/super-admin-history-view.test.tsx`, `app/routes/topic-move-editor-revalidation.test.tsx`, `app/styles.css`, `db/hyperdrive-topic-move.ts`, `tests/browser/forum-structure-f5/check.py`, `tests/browser/forum-structure-f6/check.py`, `tests/database/forum-structure-commands.test.ts`, `tests/database/forum-structure-read.test.ts`, `tests/database/topic-move.test.ts` | CLOSED (P15) |
| RC09 | Administrative measures repository (`PostgresUserMeasuresRepository`) | `db/hyperdrive-user-measures.test.ts`, `db/user-measures.test.ts`, `tests/browser/sa06/pg.mjs`, `tests/database/sa04-authorization-l-races.test.ts`, `tests/database/sa04-user-measures-m1.test.ts`, `tests/database/sa05-writer-closure.test.ts`, `tests/database/sa06-native-monitoring.test.ts`, `tests/database/user-measure-authority.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts`, `tests/database/user-measures-transitions.test.ts` | CLOSED (P15) |
| RC10 | Registration settings repository (`PostgresRegistrationSettingsRepository`) | `db/hyperdrive-registration-settings.ts`, `db/sa04-settings-availability.test.ts`, `tests/database/registration-settings.test.ts`, `tests/database/sa04-settings-opq.test.ts`, `tests/database/sa05-writer-closure.test.ts` | CLOSED (P15) |
| RC11 | Owner account lifecycle command (`PostgresOwnerAccountLifecycleCommand`) | `db/hyperdrive-owner-account-lifecycle.test.ts`, `db/hyperdrive-owner-account-lifecycle.ts`, `tests/database/auth-whole-lifecycle.test.ts`, `tests/database/sa05-owner-account-lifecycle.test.ts`, `tests/database/sa05-owner-read-projections.test.ts`, `tests/database/sa05-writer-closure.test.ts`, `tests/database/sa07-task-monitoring.test.ts` | CLOSED (P15) |
| RC12 | Complaints repository (`DrizzleComplaintsRepository`) | `app/complaints/connected-lifecycle.dbtest.tsx`, `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `db/hyperdrive-complaints.ts`, `tests/browser/complaints-queue/check.py`, `tests/browser/sa06/pg.mjs`, `tests/database/complaints-foundation.test.ts`, `tests/database/moderation-visibility-commands.test.ts`, `tests/database/sa04-complaints-n1.test.ts`, `tests/database/sa04-complaints-n2.test.ts`, `tests/database/sa04-complaints-n3.test.ts`, `tests/database/sa04-content-generation-r.test.ts`, `tests/database/sa04-forum-edit-lifecycle.test.ts`, `tests/database/sa05-writer-closure.test.ts`, `tests/database/sa06-native-monitoring.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts` | CLOSED (P15) |
| RC13 | Hyperdrive Forum factory (`createHyperdriveForumReader`) | `app/forum/write-actions.test.ts`, `db/hyperdrive-forum.test.ts`, `tests/database/forum-attachments.test.ts`, `workers/database-bindings.test.ts` | CLOSED (P15) |
| RC14 | Owner target History projection (`PostgresOwnerUserHistory`) | `tests/database/owner-auth-facts.test.ts`, `tests/database/owner-user-history.test.ts`, `tests/database/sa05-owner-read-projections.test.ts`, `tests/database/sa06-history-plans.test.ts`, `tests/database/sa06-native-monitoring.test.ts`, `tests/database/sa07-file-monitoring.test.ts`, `tests/database/sa07-integration-monitoring.test.ts`, `tests/database/sa07-task-monitoring.test.ts`, `tests/database/topic-move.test.ts` | CLOSED (P15) |

| RC15 | AuthRuntime request-context interface (`AuthRuntime`) | `app/auth/session-context.test.ts`, `app/auth/session-context.ts`, `app/observability/attempt-collector.server.ts`, `app/observability/attempt-collector.test.ts`, `app/routes/auth-api.test.ts`, `app/routes/auth-api.ts`, `app/routes/settings-account.test.tsx`, `app/routes/settings-account.tsx`, `docs/SETTINGS.md`, `tests/database/account-security.test.ts`, `tests/database/auth-runtime.test.ts`, `tests/database/forum-email-registration.test.ts`, `tests/database/sa02-auth-creations.test.ts`, `tests/database/sa02-auth-oauth-rollback.test.ts`, `tests/database/sa02-auth-observer.test.ts`, `tests/database/sa02-auth-password-change.test.ts`, `tests/database/sa02-auth-session-deletion.test.ts`, `tests/database/sa04-session-atomic.test.ts`, `workers/app.test.ts`, `workers/database-bindings.test.ts` | CLOSED (P15) |
| RC16 | Better Auth write-guard hook (`guardBetterAuthSessionWrites`) | none | CLOSED (P15) |
| RC17 | Admin History reader (`PostgresAdminHistoryReader`) | `tests/database/admin-history.test.ts`, `tests/database/forum-structure-commands.test.ts`, `tests/database/registration-settings.test.ts`, `tests/database/visibility-history-append.test.ts` | CLOSED (P15) |
| RC18 | Forum service/validation seam (`forum-service`) | `app/forum/mutations.server.ts`, `app/routes/profile.tsx`, `db/forum-service.test.ts`, `tests/database/localization-l8-corrections.test.ts`, `tests/database/moderation-visibility-commands.test.ts`, `tests/database/personal-filters.test.ts`, `tests/database/source-locale-correction.test.ts`, `tests/database/topic-closure-races.test.ts`, `tests/database/topic-closure.test.ts`, `tests/database/topic-title-edit.test.ts`, `tests/database/visibility-accepted-execution.test.ts` | CLOSED (P15) |
| RC19 | Complaints service seam (`complaints-service`) | `.github/workflows/sa04-n-complaints-browser.yml`, `app/complaints/connected-lifecycle.dbtest.tsx`, `db/hyperdrive-complaint-appeal.ts`, `db/hyperdrive-complaint-queue.ts`, `db/hyperdrive-complaint-review.ts`, `db/hyperdrive-complaints.ts`, `docs/moderation/COMPLAINTS.md`, `tests/browser/complaints-queue/check.py`, `tests/database/complaints-foundation.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts` | CLOSED (P15) |
| RC20 | Hyperdrive authorization factory (`createHyperdriveAuthorization`) | `db/hyperdrive-authorization.test.ts`, `tests/browser/sa04-completion/generation-server.ts`, `tests/database/complaints-foundation.test.ts`, `workers/database-bindings.test.ts` | CLOSED (P15) |
| RC21 | Hyperdrive Admin History factory (`createHyperdriveAdminHistory`) | none | CLOSED (P15) |
| RC22 | Hyperdrive structure-reader factory (`createHyperdriveForumStructureReader`) | none | CLOSED (P15) |
| RC23 | Hyperdrive Owner profile factory (`createHyperdriveOwnerProfile`) | none | CLOSED (P15) |
| RC24 | Hyperdrive hidden-content factory (`createHyperdriveHiddenQueue`) | none | CLOSED (P15) |
| RC25 | Hyperdrive measures factory (`createHyperdriveUserMeasures`) | `db/hyperdrive-user-measures.test.ts` | CLOSED (P15) |
| RC26 | User-measure read module (`user-measure-read`) | `app/measures/request-context.ts`, `app/measures/views.test.tsx`, `app/measures/views.tsx`, `app/profile/sections.ts`, `db/hyperdrive-user-measures.test.ts`, `tests/database/user-measure-authority.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts` | CLOSED (P15) |
| RC27 | Forum structure-reader module (`forum-structure-reader`) | `app/admin/structure-forms.tsx`, `app/admin/structure.server.ts`, `app/forum/topic-move-control.test.tsx`, `app/forum/topic-move-control.tsx`, `app/routes/admin-structure.test.ts`, `tests/database/forum-structure-read.test.ts` | CLOSED (P15) |
| RC28 | Application factory / optional forum-control injection (`createApplication(`) | `tests/browser/auth-02b/worker-entry.ts`, `tests/browser/auth-05/worker-entry.ts` | CLOSED (P15) |
| RC29 | Complaint decision notification writer (`insertComplaintDecisionNotifications`) | none | CLOSED (P15) |

| RC30 | Runtime privilege capability contract (`runtime-privileges.mjs`) | `.github/scripts/bootstrap-production-web-credential.mjs`, `.github/scripts/provision-production-web-relations.mjs`, `.github/scripts/provision-production-web-relations.test.mjs`, `.github/scripts/runtime-privileges.test.mjs`, `.github/scripts/verify-production-runtime-privileges.mjs`, `.github/scripts/verify-web-relation-provisioning-probes.mjs`, `.github/workflows/production-runtime-privileges.yml`, `docs/database/HYPERDRIVE.md`, `tests/database/complaints-foundation.test.ts`, `tests/database/forum-structure-commands.test.ts`, `tests/database/forum-structure-read.test.ts`, `tests/database/topic-move.test.ts` | CLOSED (P15) |
| RC31 | Runtime privilege probe script (`verify-runtime-privilege-probes.mjs`) | `.github/workflows/ci.yml`, `.github/workflows/sa07-browser.yml`, `.github/workflows/sa08-browser.yml`, `docs/database/HYPERDRIVE.md` | CLOSED (P15) |
| RC32 | Production schema manifest consumer boundary (`production-schema-manifest.json`) | `.github/scripts/production-schema-manifest.mjs`, `db/owner-data-monitoring.ts`, `tests/database/auth-account-uniqueness.test.ts` | CLOSED (P15) |
| RC33 | Forum publication replay conflict surface (`ForumPublicationReplayConflictError`) | `app/forum/edit-recovery.test.tsx`, `tests/database/topic-move.test.ts`, `tests/database/user-measure-forum-enforcement.test.ts` | CLOSED (P15) |

### P2 modified-shared-seam closure

All **48 modified non-snapshot paths** have an explicit reverse/topology disposition. Added files are necessarily consumed only by changed #399 files unless an existing unchanged file is also modified to import them; those changed edges are captured by N01–N18.

| Modified path | P2 disposition |
| --- | --- |
| `.github/production-schema-manifest.json` | RC32 |
| `.github/scripts/runtime-privileges.mjs` | RC30 |
| `.github/scripts/verify-runtime-privilege-probes.mjs` | RC31 |
| `app/admin/access.server.ts` | RC02 |
| `app/auth/auth.server.ts` | RC01 |
| `app/auth/request-context.ts` | RC15 |
| `app/auth/session-write-guard.ts` | RC16 |
| `app/forum/actions.server.ts` | RC33 |
| `app/routes/admin.tsx` | N06-entry-consumer |
| `db/admin-history.ts` | RC05/RC17 |
| `db/authorization-repository.ts` | RC04 |
| `db/authorization-service.ts` | RC04 |
| `db/complaints-domain.ts` | RC12/RC19 |
| `db/complaints-repository.ts` | RC12/RC29 |
| `db/complaints-service.ts` | RC19 |
| `db/forum-history.ts` | RC06 |
| `db/forum-notifications.ts` | RC29 |
| `db/forum-repository.ts` | RC03/RC33 |
| `db/forum-service.ts` | RC18 |
| `db/forum-structure-reader.ts` | RC27 |
| `db/forum-structure.ts` | RC07 |
| `db/hyperdrive-admin-history.ts` | RC21 |
| `db/hyperdrive-authorization.ts` | RC20 |
| `db/hyperdrive-forum-structure-reader.ts` | RC22 |
| `db/hyperdrive-forum.ts` | RC13 |
| `db/hyperdrive-owner-profile.ts` | RC23 |
| `db/hyperdrive-private-visibility-queue.ts` | RC24 |
| `db/hyperdrive-user-measures.ts` | RC25 |
| `db/owner-account-lifecycle.ts` | RC11 |
| `db/owner-user-history.ts` | RC14 |
| `db/registration-settings.ts` | RC10 |
| `db/schema.ts` | RC32/new-schema |
| `db/topic-move.ts` | RC08 |
| `db/user-measure-read.ts` | RC26 |
| `db/user-measures.ts` | RC09 |
| `package.json` | N18-new-dependency |
| `pnpm-lock.yaml` | N18-lock |
| `tests/database/forum-admin-history.test.ts` | N17-test-consumer |
| `tests/database/forum-help-attention.test.ts` | N17-test-consumer |
| `tests/database/forum-post-history-lifecycle.test.ts` | N17-test-consumer |
| `tests/database/forum-structure-foundation.test.ts` | N17-test-consumer |
| `tests/database/migrations.test.ts` | N17/N13-test-consumer |
| `tests/database/sa02-owner-history.test.ts` | N17-test-consumer |
| `tests/database/sa07-data-monitoring.test.ts` | N17-test-consumer |
| `tests/database/user-measure-reader.test.ts` | N17-test-consumer |
| `tsconfig.cloudflare.json` | N18-compile-scope |
| `tsconfig.node.json` | N18-compile-scope |
| `workers/app.ts` | RC28/N01 |

### P2 closure statement

1. **128/128 changed paths** are mapped to one architecture node N01–N18.
2. **48/48 modified non-snapshot paths** have explicit reverse-consumer/topology disposition; no modified shared seam is left unclassified.
3. Reverse-consumer ledger contains **33 searched seam groups**. Code-search results were taken from current `main`, which is code-identical to the #399 merge-base, and every one of the 128 changed paths was subtracted so the ledger records unchanged external consumers rather than echoing the diff.
4. Registry topology is finite and fresh: **57 read tools, 43 inspection tools, 43 write tools**.
5. Current-main divergence from merge-base is **37 commits / 2 files, both process-only**: `AGENTS.md`, `AGENT_LOGIC_ERRORS.md`. There is no current code-file drift to hide a reverse consumer or implementation dependency at P2.
6. New persistence topology is fully identified: OAuth/provider tables + `forum_control_grant`; durable `forum_control_request` extended through artifact/command/task identity; `forum_topics.solution_version`; `forum_control_budget` and recovery reservation.
7. New external package dependency is pinned `@better-auth/oauth-provider@1.7.7`. Its exact-version behavioral correctness is a later implementation/dependency verification obligation; it is not a new project product source-of-truth, so P1 does not reopen.
8. P2 makes **no correctness verdict** about any chain, consumer, test or migration. It only closes dependency/topology completeness for the next review phases.


## 5. Runtime-gate ledger

P14 closed the finite P18 repository/local matrix: **Main CI + 21 path-applicable acceptance workflows**. No gate has been run in the fresh review. P14-F01 remains explicit: the ordinary label route is not exact-head evidence for CI + 17 acceptance workflows, but a bounded exact-head launch route is established for every required gate. Runtime execution remains blocked until P18.

## 6. Changed-path ledger — 128/128 CLOSED

P15 independently re-read every changed file to actual EOF on exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, closed requirement/dependency/test/current-main disposition for every row, and rechecked material reverse consumers. `CLOSED` here means coverage closure, not defect-free status; row-related defects remain in §7 and requirement statuses.

Закрытие строки требует: EOF read + requirement role + dependencies/reverse consumers + related tests/fixtures + current-main impact + no remaining source question.

| # | Path | Class | EOF | Req map | Deps/reverse | Tests/fixtures | Main drift | Status |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `.github/production-schema-manifest.json` | GitHub/CI | P15 EOF | P15 closed | P2 N14 / RC32; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 2 | `.github/scripts/runtime-privileges.mjs` | GitHub/CI | P15 EOF | P15 closed | P2 N14 / RC30; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 3 | `.github/scripts/verify-runtime-privilege-probes.mjs` | GitHub/CI | P15 EOF | P15 closed | P2 N14 / RC31; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 4 | `.github/workflows/forum-control-browser.yml` | GitHub/CI | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 5 | `.github/workflows/forum-control-recovery.yml` | GitHub/CI | P15 EOF | P15 closed | P2 N11 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 6 | `app/admin/access.server.ts` | app dependency | P15 EOF | P15 closed | P2 N06 / RC02; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 7 | `app/admin/overview.server.ts` | app dependency | P15 EOF | P15 closed | P2 N06 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 8 | `app/auth/auth.server.ts` | app dependency | P15 EOF | P15 closed | P2 N02 / RC01; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 9 | `app/auth/request-context.ts` | app dependency | P15 EOF | P15 closed | P2 N02 / RC15; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 10 | `app/auth/session-write-guard.ts` | app dependency | P15 EOF | P15 closed | P2 N02 / RC16; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 11 | `app/forum-control/account-command.server.ts` | forum-control | P15 EOF | P15 closed | P2 N09 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 12 | `app/forum-control/admin-overview.server.ts` | forum-control | P15 EOF | P15 closed | P2 N06 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 13 | `app/forum-control/budget.server.ts` | forum-control | P15 EOF | P15 closed | P2 N11 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 14 | `app/forum-control/canonical-reads.server.ts` | forum-control | P15 EOF | P15 closed | P2 N06 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 15 | `app/forum-control/causal-preparation.server.ts` | forum-control | P15 EOF | P15 closed | P2 N07 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 16 | `app/forum-control/complaint-command.server.ts` | forum-control | P15 EOF | P15 closed | P2 N10 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 17 | `app/forum-control/delegation-admission.server.ts` | forum-control | P15 EOF | P15 closed | P2 N02 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 18 | `app/forum-control/delegation-admission.test.ts` | forum-control | P15 EOF | P15 closed | P2 N02 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 19 | `app/forum-control/delegation-store.server.ts` | forum-control | P15 EOF | P15 closed | P2 N02 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 20 | `app/forum-control/forum-inspection-arguments.server.ts` | forum-control | P15 EOF | P15 closed | P2 N07 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 21 | `app/forum-control/github-transport.server.ts` | forum-control | P15 EOF | P15 closed | P2 N04 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 22 | `app/forum-control/github-transport.test.ts` | forum-control | P15 EOF | P15 closed | P2 N04 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 23 | `app/forum-control/inspection-tool-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 24 | `app/forum-control/inspection-tool-contract.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 25 | `app/forum-control/move-command.server.ts` | forum-control | P15 EOF | P15 closed | P2 N08 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 26 | `app/forum-control/oauth-provider.server.ts` | forum-control | P15 EOF | P15 closed | P2 N02 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 27 | `app/forum-control/overview-ingress.server.ts` | forum-control | P15 EOF | P15 closed | P2 N17 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 28 | `app/forum-control/overview-tool-contract.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 29 | `app/forum-control/pin-command.server.ts` | forum-control | P15 EOF | P15 closed | P2 N08 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 30 | `app/forum-control/preflight.server.ts` | forum-control | P15 EOF | P15 closed | P2 N07 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 31 | `app/forum-control/prepared-task.server.ts` | forum-control | P15 EOF | P15 closed | P2 N05 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 32 | `app/forum-control/read-cursor.server.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 33 | `app/forum-control/read-projections.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 34 | `app/forum-control/read-result-limits.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 35 | `app/forum-control/read-tool-contract.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 36 | `app/forum-control/recovery.server.ts` | forum-control | P15 EOF | P15 closed | P2 N11 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 37 | `app/forum-control/request-store.server.ts` | forum-control | P15 EOF | P15 closed | P2 N05 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 38 | `app/forum-control/stage-c-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 39 | `app/forum-control/stage-e-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 40 | `app/forum-control/stage-g-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 41 | `app/forum-control/stage-h-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 42 | `app/forum-control/stage-i-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 43 | `app/forum-control/structure-command.server.ts` | forum-control | P15 EOF | P15 closed | P2 N08 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 44 | `app/forum-control/task-progress.server.ts` | forum-control | P15 EOF | P15 closed | P2 N05 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 45 | `app/forum-control/task-tool-contract.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 46 | `app/forum-control/transport-wire.server.ts` | forum-control | P15 EOF | P15 closed | P2 N04 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 47 | `app/forum-control/write-tool-contract.test.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 48 | `app/forum-control/write-tool-contract.ts` | forum-control | P15 EOF | P15 closed | P2 N03 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 49 | `app/forum/actions.server.ts` | app dependency | P15 EOF | P15 closed | P2 N12 / RC33; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 50 | `app/routes/admin.tsx` | app dependency | P15 EOF | P15 closed | P2 N06 / N06-entry-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 51 | `db/account-command.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 52 | `db/admin-history.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC05/RC17; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 53 | `db/authorization-repository.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC04; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 54 | `db/authorization-service.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC04; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 55 | `db/command-transaction.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 56 | `db/complaint-command.ts` | DB/domain | P15 EOF | P15 closed | P2 N10 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 57 | `db/complaints-domain.ts` | DB/domain | P15 EOF | P15 closed | P2 N10 / RC12/RC19; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 58 | `db/complaints-repository.ts` | DB/domain | P15 EOF | P15 closed | P2 N10 / RC12/RC29; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 59 | `db/complaints-service.ts` | DB/domain | P15 EOF | P15 closed | P2 N10 / RC19; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 60 | `db/forum-history.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC06; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 61 | `db/forum-notifications.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC29; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 62 | `db/forum-repository.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC03/RC33; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 63 | `db/forum-service.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC18; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 64 | `db/forum-structure-reader.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC27; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 65 | `db/forum-structure.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC07; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 66 | `db/hyperdrive-account-command.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 67 | `db/hyperdrive-admin-history.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC21; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 68 | `db/hyperdrive-authorization.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC20; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 69 | `db/hyperdrive-complaint-command.ts` | DB/domain | P15 EOF | P15 closed | P2 N10 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 70 | `db/hyperdrive-forum-structure-reader.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC22; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 71 | `db/hyperdrive-forum.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC13; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 72 | `db/hyperdrive-owner-profile.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC23; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 73 | `db/hyperdrive-private-visibility-queue.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC24; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 74 | `db/hyperdrive-user-measures.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC25; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 75 | `db/owner-account-lifecycle.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC11; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 76 | `db/owner-user-history.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC14; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 77 | `db/read-page.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 78 | `db/registration-settings.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC10; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 79 | `db/schema.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC32/new-schema; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 80 | `db/topic-move.ts` | DB/domain | P15 EOF | P15 closed | P2 N12 / RC08; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 81 | `db/user-measure-read.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC26; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 82 | `db/user-measures.ts` | DB/domain | P15 EOF | P15 closed | P2 N09 / RC09; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 83 | `drizzle/0079_forum_control_oauth.sql` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 84 | `drizzle/0080_forum_control_request.sql` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 85 | `drizzle/0081_forum_control_stage_c.sql` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 86 | `drizzle/0082_forum_control_stage_d.sql` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 87 | `drizzle/0083_forum_control_stage_e.sql` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 88 | `drizzle/0084_forum_control_solution_version.sql` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 89 | `drizzle/0085_forum_control_reserve_budget.sql` | migration/meta | P15 EOF | P15 closed | P2 N11 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 90 | `drizzle/meta/0079_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 91 | `drizzle/meta/0080_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 92 | `drizzle/meta/0081_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 93 | `drizzle/meta/0082_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 94 | `drizzle/meta/0083_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 95 | `drizzle/meta/0084_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 96 | `drizzle/meta/0085_snapshot.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 97 | `drizzle/meta/_journal.json` | migration/meta | P15 EOF | P15 closed | P2 N13 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 98 | `package.json` | build/config | P15 EOF | P15 closed | P2 N18 / N18-new-dependency; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 99 | `pnpm-lock.yaml` | build/config | P15 EOF | P15 closed | P2 N18 / N18-lock; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 100 | `tests/browser/forum-control/MCP-SCHEMA-LICENSE.txt` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 101 | `tests/browser/forum-control/check.py` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 102 | `tests/browser/forum-control/config.ts` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 103 | `tests/browser/forum-control/mcp-2025-11-25-list-tools.schema.json` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 104 | `tests/browser/forum-control/reset-introspection-budget.ts` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 105 | `tests/browser/forum-control/seed.ts` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 106 | `tests/browser/forum-control/worker-entry.ts` | browser | P15 EOF | P15 closed | P2 N16 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 107 | `tests/database/forum-admin-history.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 108 | `tests/database/forum-control-oauth.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 109 | `tests/database/forum-control-stage-g-parity.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 110 | `tests/database/forum-control-stage-g.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 111 | `tests/database/forum-control-stage-h.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 112 | `tests/database/forum-control-stage-i.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 113 | `tests/database/forum-help-attention.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 114 | `tests/database/forum-post-history-lifecycle.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 115 | `tests/database/forum-structure-foundation.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 116 | `tests/database/migrations.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17/N13-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 117 | `tests/database/sa02-owner-history.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 118 | `tests/database/sa07-data-monitoring.test.ts` | DB test | P15 EOF | P15 closed | P2 N17 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 119 | `tests/database/user-measure-reader.test.ts` | DB test | P15 EOF | P15 closed | P2 N09 / N17-test-consumer; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 120 | `tests/fixtures/forum-control-mcp.test.ts` | fixture | P15 EOF | P15 closed | P2 N15 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 121 | `tests/fixtures/forum-control-mcp.ts` | fixture | P15 EOF | P15 closed | P2 N15 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 122 | `tests/fixtures/forum-control-oauth.ts` | fixture | P15 EOF | P15 closed | P2 N15 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 123 | `tests/fixtures/forum-control-project-instructions.md` | fixture | P15 EOF | P15 closed | P2 N15 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 124 | `tests/fixtures/forum-control-wait.test.ts` | fixture | P15 EOF | P15 closed | P2 N15 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 125 | `tests/fixtures/forum-control-wait.ts` | fixture | P15 EOF | P15 closed | P2 N15 / changed-only; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 126 | `tsconfig.cloudflare.json` | build/config | P15 EOF | P15 closed | P2 N18 / N18-compile-scope; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 127 | `tsconfig.node.json` | build/config | P15 EOF | P15 closed | P2 N18 / N18-compile-scope; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |
| 128 | `workers/app.ts` | Worker | P15 EOF | P15 closed | P2 N01 / RC28/N01; P15 closed | P15 closed via P13/P14 | P15 process-only drift | CLOSED |

## 6A. P3 tool/protocol registry evidence

P3 is a source review of the model-facing protocol on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. It does not claim current external ChatGPT/MCP platform compatibility; that mutable external gate remains P18/Stage 6 as applicable.

| Evidence | Object | Method | Factual result | Remaining outside P3 |
| --- | --- | --- | --- | --- |
| P3-E01 | Registry census | Derived fresh from source registries and independently compared to dispatch families | **57 read / 43 inspection / 43 write**; connected read/planning/status surface = 103 descriptors; plus 43 writes = **146 unique model-facing tools** | Domain behavior is later phases |
| P3-E02 | Read registry → projection → dispatcher | Set comparison of `readToolNames`, `readProjections`, and canonical `reads` object | 56/56 non-overview reads have both closed projection and canonical dispatcher; `read_admin_overview` has its dedicated adapter | Read semantic correctness P4 |
| P3-E03 | Write registry → dispatcher | Reconstructed `topicFlagWriteTools` from direct Forum/Help + 7 structure + 13 account + 5 complaint operations and compared with `writeOperations` | 43/43 exact set equality; no duplicates, missing operation or hidden extra operation | Writer semantics P6 |
| P3-E04 | Inspection registry | Compared generated `inspect_${write}` catalog with all writes | 43/43, exactly one inspection name per write | Preparation semantics P5 |
| P3-E05 | Wire admission | Read `transport-wire.server.ts`, write request guard and ingress routing | Fixed version-1 envelopes, lowercase UUID correlation, exact top-level keys, duplicate JSON keys rejected, no model-supplied actor/permission/confirmation/target replacement, fixed ingress routes only | Auth/transport security P8/P9/P11 |
| P3-E06 | Generic/out-of-scope escape census | Scanned all fresh registry names plus dispatcher membership | No SQL/shell/fetch/proxy/execute/eval/raw generic tool and no out-of-scope reactivate/delete-any/credential/Owner-transfer tool | Deeper security census P11 |
| P3-E07 | Scope/annotations | Compared descriptor builders and fixture publication | Read/inspection/planning/status use read OAuth scope; writes use write scope; no write is published in read descriptor set; annotations are closed-domain and conservatively non-read-only because private transport state is written | Live OAuth behavior P8 |
| P3-E08 | Input schema ↔ admission | Compared every shared input schema path with `matchesInputSchema`, `isValidInspectionInput`, `isValidPrepareTaskInput`, `parseWriteStepInput`, MCP wrapper and ingress guards | **FAIL: P3-F01** — published JSON Schema accepts several protocol-invalid calls | Finding retained for P16 |
| P3-E09 | Output schema ↔ emitted protocol | Compared read/inspection/task/write output schemas with ingress reply builders and family receipt validators | Read envelopes are conditionally closed; **FAIL: P3-F02** — several output schemas admit impossible/misleading protocol states | Finding retained for P16 |
| P3-E10 | Pinned MCP catalog shape | Read bundled `mcp-2025-11-25-list-tools.schema.json` and browser harness source | Harness is wired to validate complete tools/list against the pinned upstream schema offline; **not run in P3** | Runtime execution P18 |
| P3-E11 | Protocol-specific changed tests | Read contract tests/fixture tests relevant to registry | Tests enumerate all write/inspection names and negative generic tools, but the write contract test itself codifies one P3-F01 mismatch by accepting MAX_SAFE_INTEGER coordinates | Full test-quality verdict P13 |

### P3 same-class census

1. Input-schema/admission mismatch census covered read, inspection, prepare/status and write inputs. Ordinary read/status inputs use the same schema validator. Confirmed mismatches are limited to the structural/cross-field cases recorded in P3-F01.
2. Output-schema census covered ordinary reads, Admin Overview, inspections, preparation, task progress, request status and all write families. Confirmed under-specification is recorded in P3-F02.
3. Registry/dispatcher census found no second dispatcher, no unregistered executable operation and no registered operation lacking a dispatcher.
4. P3 has no remaining mandatory unchecked registry/protocol surface. Semantic reader/writer/auth/transport behavior intentionally remains assigned to P4–P12.


## 6B. P4 read-surface evidence

P4 reviews the complete current read registry on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`: schema/admission → canonical reader → native/DB source → projection → pagination/cursor/bounds → degraded/negative/privacy semantics. No P5/P6 conclusions are imported.

### P4 finite 57/57 census

| Group | Count | Exact tool names | P4 result |
| --- | ---: | --- | --- |
| Forum / structure / hidden / Attention | 17 | `list_categories`, `read_category`, `read_section`, `list_section_topics`, `search_topics`, `list_structure_destinations`, `read_topic_move_context`, `read_topic`, `read_post_revisions`, `list_hidden_topics`, `list_hidden_posts`, `inspect_hidden_topic`, `inspect_hidden_post`, `read_hidden_post_revisions`, `read_hidden_attachment`, `read_attention_signals`, `read_attention_security` | Source chain complete; no confirmed P4 defect |
| Users / authorization / measures / Owner private profile | 8 | `list_users`, `read_user_profile`, `read_user_authorization`, `read_user_measures`, `list_measures`, `read_measure`, `read_role`, `read_owner_user_private_profile` | Source chain complete; **P4-F01** in `read_user_authorization` |
| Complaints | 12 | `list_complaint_cases`, `read_complaint_triage`, `read_complaint_review`, `read_complaint_context`, `read_complaint_evidence`, `list_resolved_complaints`, `read_complaint_history`, `list_pending_complaint_appeals`, `read_complaint_appeal`, `read_complaint_appeal_context`, `read_complaint_appeal_evidence`, `read_complaint_priority_settings` | Source chain complete; no confirmed P4 defect |
| Admin History / Super-admin / 13 monitor endpoints incl. Infrastructure / scoped History / Event log / Settings | 20 | `read_admin_overview`, `read_admin_history`, `read_super_admin_overview`, `read_monitor_system`, `read_monitor_accounts`, `read_monitor_security`, `read_monitor_forum`, `read_monitor_localization`, `read_monitor_notifications`, `read_monitor_files`, `read_monitor_administration`, `read_monitor_moderation`, `read_monitor_background`, `read_monitor_data`, `read_monitor_integrations`, `read_monitor_infrastructure`, `read_owner_history`, `read_owner_event_log`, `read_registration_settings`, `read_authorization_settings` | Source chain complete; **P4-F01** in `read_admin_history`, **P4-F02** in `read_monitor_data` |

Registry comparison: **57 registry names / 57 covered / 0 missing / 0 extra / 0 duplicate**.

### P4 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P4-E01 | Current read admission | Every canonical read is bound to the configured Owner at the control-reader boundary; per-resource Admin/visibility/History/authorization/measure/Complaint permissions are rechecked where the underlying canonical read requires them. |
| P4-E02 | Mutable-result release | All mutable/resource reads except the explicit observation-reader set are freshly revalidated before a retained result is released. A concurrent mixed snapshot is therefore withheld as stale/unavailable rather than silently published. |
| P4-E03 | Cursor/filter binding | Opaque cursors are MAC-bound to tool + current grant + non-cursor arguments. Native keysets/page numbers were traced for Forum, hidden queues, measures, Complaints, Admin History, Owner History and private sessions/history. |
| P4-E04 | Native bounds | List readers use native bounded pages/lookahead. Topic continuation binds post identity, revision and visibility; oversized topic projection retries from the same native position with a smaller page. Complaint/Attention/measure native page ceilings report partial/page-limit state instead of fabricating completion. |
| P4-E05 | Hidden/public separation | Ordinary topic/search/history paths suppress hidden resources; hidden inspection is a separate visibility-management reader and older hidden post text additionally rechecks post-history permission. Public hidden posts remain identity/order tombstones without body/author/revision/attachment leakage. |
| P4-E06 | Complaints privacy | Reporter/appellant structured identity is released only under the separate identity-read capability. Evidence storage object keys stay inside the repository; tool projections expose bounded metadata/canonical protected paths only. |
| P4-E07 | Owner private profile | Exact bound Owner is the only actor that can reach the account/session/history reader. Projection exposes email/method/session/history facts but not password hashes, bearer/session tokens, OAuth tokens or provider secrets. Session and History continuations are combined into one scope-bound outer cursor without re-emitting an exhausted stream. |
| P4-E08 | Monitoring provenance | System/Accounts/Security/Forum/Localization/Notifications/Files/Administration/Moderation/Background/Data/Integrations sources were traced to fixed server-owned DTOs/native SQL. Monitoring reads do not invoke providers, schedulers, cleanup or domain writes; passive observation recording remains the existing monitoring-reader behavior. |
| P4-E09 | Monitoring degraded semantics | Classified source failures become unavailable/partial/incompatible/degraded facts. Super-admin Overview keeps source statuses; Infrastructure is explicit `placeholder` + partial and does not become live Cloudflare/Neon/deploy control. |
| P4-E10 | Closed projection/privacy census | `projectRead` is allowlist-based and rejects oversized addressable structure; descriptive text alone may be shortened. Same-class field-loss census found **P4-F01**; generic secret/object-key leakage was not found. |
| P4-E11 | Monitor truncation census | All monitor endpoints were checked against the shared 200-scalar flattening limit. Core fixed monitor state fits before the cap except Data: its first real monitor alone requires more than the limit, producing **P4-F02**. |
| P4-E12 | Data hard-cap proof | Real `data.application` has 10 fixed application checks and 69 check-value scalars. Its snapshot contributes 93 scalar fields and the parallel `checks` representation 119; with monitor metadata this is 218 visit scalars, while 6 key/recording slots are pre-reserved across the three Data monitors. The 200 limit is therefore reached inside the first monitor before compatibility/retention current values can be visited. There is no Data-monitor continuation input. |

### P4 same-class census

1. Canonical DTO → tool projection field preservation was checked across all 57 reads. Confirmed required semantic losses are limited to the instances in P4-F01; cosmetic/public fields not required for administrative state remain subject to intentional minimization.
2. Pagination/cursor census covered every list/page/continuation path in the 57-tool registry; no second confirmed P4 pagination defect was found.
3. Monitoring truncation was checked across every monitor endpoint. Data is the confirmed current defect because mandatory compatibility/retention state is behind the hard cap with no continuation; other monitor tools retain their core fixed monitor values before any optional/supplemental late material can hit the cap.
4. Privacy census covered public-vs-hidden content, Complaint identity/evidence, exact-Owner account/session/history, Admin History, Owner History and monitoring DTOs. No additional P4 leak was confirmed.
5. P4 has no remaining mandatory unchecked read tool. P11/P12 may independently revisit cross-cutting security/budget concerns, but they do not leave P4 source coverage open.



## 6C. P5 inspection / immutable-preparation evidence

P5 reviews the complete current write-planning surface on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`: dedicated inspection input → native read-only applicability/current-state snapshot → model-facing explanation → immutable `prepare_task` manifest → dependency/causal graph → coordinate-only executable selector → task expiry/progress boundary. P6 writer-effect correctness is not claimed here.

### P5 finite 43/43 census

| Group | Count | Operations | P5 result |
| --- | ---: | --- | --- |
| Forum / Help | 17 | `pin_topic`, `unpin_topic`, `close_topic`, `reopen_topic`, `set_topic_solved`, `set_best_answer`, `correct_topic_title_locale`, `correct_post_locale`, `hide_topic`, `restore_topic`, `hide_post`, `restore_post`, `set_help_solution_moderation`, `confirm_help_duplicate`, `remove_help_duplicate`, `resolve_help_signal`, `resolve_help_duplicate_appeal` | Complete; no additional defect beyond creation-target class not applicable here |
| Structure / Move | 8 | `create_category`, `rename_category`, `reorder_category`, `create_section`, `rename_section`, `reorder_section`, `reparent_section`, `move_topic` | Complete; **P5-F02** affects the two create inspections |
| Authorization / Measures / Account / Registration | 13 | `create_custom_role`, `rename_custom_role`, `delete_custom_role`, `replace_role_grants`, `assign_user_role`, `set_user_permission_override`, `create_measure`, `change_measure`, `lift_measure`, `resolve_measure_appeal`, `deactivate_account`, `set_google_registration`, `set_email_registration` | Complete; **P5-F02** affects `create_custom_role`; `create_measure` is the clean creation control |
| Complaints | 5 | `set_complaint_priority_override`, `append_complaint_note`, `decide_complaint`, `resolve_complaint_appeal`, `set_complaint_priority_weights` | Complete; no operation-semantic defect, but long valid complaint arguments establish **P5-F01** |

Registry/preflight comparison: **43 write operations / 43 dedicated inspections / 43 preflight branches or typed family dispatches / 0 missing operation**.

### P5 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P5-E01 | Dedicated inspection admission | Every write operation has its own closed inspection schema. Cross-field constraints for Help moderation and measure-appeal resolution are additionally enforced by runtime validation before transport registration. |
| P5-E02 | Native argument normalization | Source locale, visibility reason, Help moderation reason, structure names/IDs, authorization arguments and Complaint text are validated/normalized with the canonical domain validators before an inspection artifact is accepted. Stored prepared args must remain canonical. |
| P5-E03 | No domain effect during inspection | Account and Complaint preparation execute in `repeatable read read only` transactions; structure preparation is a no-lock dry run inside a read-only snapshot; Forum/Help/visibility/Move preparation paths are SELECT-only protected metadata readers. Inspection/prepare create only private transport/artifact records, not forum-domain mutations. |
| P5-E04 | Canonical current-state snapshots | Forum/Help snapshots carry topic/post revision, visibility/location/closure/solution/pin positions and affected-signal sets; Move carries structure/location/visibility/source/destination state; Structure uses the native dry-run snapshot; Account stores bounded canonical private facts + authorization/history position; Complaints stores Case/version/appeal/reason/settings facts. |
| P5-E05 | Immutable task identity | `prepare_task` accepts inspection IDs only. It freshly re-inspects every step, canonicalizes args, rejects duplicate canonical `[op,args]`, assigns a server UUID taskId and hashes canonical `{version, grantId, mode, targets}`; the digest therefore covers full immutable targets/steps/args/preconditions/dependencies. |
| P5-E06 | Closed set / created IDs | Total steps are bounded to 100; target indices are contiguous; inspection IDs are unique. New target/arg fields cannot be supplied to a write. Created-role/measure references can only name an earlier matching create inspection in the same target; the concrete ID is taken later only from that predecessor's verified committed receipt. |
| P5-E07 | Dependency graph | Same-resource and read/write dependencies are explicit (`topic:*`, `forum-structure` / `forum-structure:read`, `authorization` / `authorization:read`, account/measure, Case/settings). Dependent bulk goals are rejected before confirmation; independent bulk targets retain fixed coordinates. |
| P5-E08 | Causal pre-confirmation admission | `hasIncompatibleOwnTaskEffects` rejects guaranteed self-invalidating sequences and finite-version exhaustion while allowing reversible/independent transitions. Public `after` links are recomputed from dependencies plus created-ID references; stored forged links fail manifest validation. |
| P5-E09 | Coordinate-only execution binding | Write calls contain only `taskId,targetIndex,stepIndex`. Forum, Move, Structure, Account and Complaint selectors verify exact operation, target identity, canonical args, dependency set and typed baseline before exposing the preparation to execution. A different tool at the same coordinate is rejected. |
| P5-E10 | Predecessor/progress ordering | Durable command rows are keyed by task/target/step. Same-target predecessors cannot be skipped; a stopped previous bulk goal does not stop an independent later target. Current in-progress commands block competing task progression. Task-progress cursors preserve original coordinates and are bound to grant/task/digest/coverage. |
| P5-E11 | Expiry | A successful private preparation artifact expires after 24h and is readable only for the same grant/Owner/session after its matching receipt publication. A missing/expired artifact cannot register a new step; execution additionally performs fresh canonical admission/state checks. |
| P5-E12 | Whole-manifest capacity | **FAIL: P5-F01.** Page/individual-target bounds are separate from the 262144-byte whole-artifact cap. A fully valid fixed set can pass every individual/page bound yet be rejected before the immutable task can be retained. |
| P5-E13 | Creation-target semantics | **FAIL: P5-F02.** Same-class census of all four create operations found three inspection/prepared-task targets whose `kind/id` pair describes a selector/container with the eventual-resource kind instead of the protocol's canonical intended-subject kind; `create_measure` is the clean control. |

### P5 same-class census

1. **All 43 operations** were traced from inspection schema through current native preparation and immutable manifest selection; no unregistered/missing planning branch remains.
2. Whole-artifact capacity was compared against all bounded long-argument families. The defect is systemic for any valid fixed set whose cumulative canonical manifest exceeds 262144 bytes; current Complaint note/decision/appeal text limits provide a direct reachable instance while each operation remains individually within its allowed size.
3. Creation-target identity was checked across **all four** create operations. `create_category`, `create_section` and `create_custom_role` are mismatched; `create_measure` correctly identifies the intended user subject.
4. Created-ID causal references, ordinary same-resource causal links, bulk cross-target independence, mode/cardinality, expiry and coordinate-only dispatch were checked as classes. No additional P5 defect was confirmed.
5. P5 has no remaining mandatory unchecked inspection/preparation surface. P6/P7 will independently review actual native writes and receipt-driven causal execution; those later phases do not keep P5 open.



## 6D. P6 canonical writes / web-domain parity evidence

P6 reviews the complete current execution surface on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` against current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Head/main remained stable through closure. This phase starts from the fresh 43-entry write registry and follows actual execution after the immutable prepared coordinate; P7 task/replay/reconciliation semantics are not claimed here beyond the transaction/receipt seam needed to prove the individual write.

### P6 finite 43/43 census

| Group | Count | Operations | P6 result |
| --- | ---: | --- | --- |
| Forum / Help | 17 | `pin_topic`, `unpin_topic`, `close_topic`, `reopen_topic`, `set_topic_solved`, `set_best_answer`, `correct_topic_title_locale`, `correct_post_locale`, `hide_topic`, `restore_topic`, `hide_post`, `restore_post`, `set_help_solution_moderation`, `confirm_help_duplicate`, `remove_help_duplicate`, `resolve_help_signal`, `resolve_help_duplicate_appeal` | COMPLETE/CLEAN |
| Structure / Move | 8 | `create_category`, `rename_category`, `reorder_category`, `create_section`, `rename_section`, `reorder_section`, `reparent_section`, `move_topic` | COMPLETE/CLEAN |
| Authorization / Measures / Account / Registration | 13 | `create_custom_role`, `rename_custom_role`, `delete_custom_role`, `replace_role_grants`, `assign_user_role`, `set_user_permission_override`, `create_measure`, `change_measure`, `lift_measure`, `resolve_measure_appeal`, `deactivate_account`, `set_google_registration`, `set_email_registration` | COMPLETE/CLEAN |
| Complaints | 5 | `set_complaint_priority_override`, `append_complaint_note`, `decide_complaint`, `resolve_complaint_appeal`, `set_complaint_priority_weights` | COMPLETE/CLEAN |

Fresh registry result: **43 operations / 43 mapped family entries / 0 missing / 0 extra / 0 duplicate mapping**. The executable `topicFlagWriteTools` registry expands the same Structure, Account and Complaint family registries plus the 17 Forum/Help entries and `move_topic`; `completeTopicFlag` has typed execution branches for Complaint, Account, Move, Structure and the remaining Forum/Help families.

### P6 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P6-E01 | Prepared coordinate → executable branch | A write request carries only `taskId,targetIndex,stepIndex`. Execution reloads the matching private manifest/digest, reselects the exact typed prepared step and rejects missing/mismatched coordinates before domain effect. |
| P6-E02 | Fresh grant + state admission | Under domain locks, execution re-locks the live grant/request, re-reads the immutable artifact, re-evaluates causal baseline and re-runs native preparation/admission. Revoked/stale/changed state cannot rely on the earlier inspection. |
| P6-E03 | Canonical writer parity | Forum/Help uses the same `apply*` primitives behind the web `ForumService`/repository; Structure and Move use the same native commands/writers; Authorization, Measures, Registration and lifecycle reuse their existing repositories/services; Complaints uses the same `ComplaintsService` + `DrizzleComplaintsRepository`. No second administrative/domain writer was found. |
| P6-E04 | Web actor/permission parity | Web entrypoints derive actor from the authenticated session, enforce same-origin on mutations and invoke the same canonical capabilities. Control derives actor from the server-bound Owner grant, then repeats live effective permission/native admission. Exact Owner-only rules remain in the canonical authorization/registration/lifecycle writers rather than a copied control policy. |
| P6-E05 | Active AccountState / AP-10 / hierarchy | Native pg and Drizzle mutation guards share the same persisted account-state predicate. Forum/Admin AP-10 uses the shared policy; bound Owner is explicitly exempt. Measure mutations additionally hold the authorization mutex and enforce raw authority hierarchy, target protection and stored issuer floor. |
| P6-E06 | CAS, locks and no-op | Topic closure/visibility/source revision, Structure/Move versions, authorization mutex, measure version/appeal identity, registration singleton version and Complaint Case/settings versions are checked by canonical writers under their native locks. Canonical no-op paths do not synthesize History; control preserves the same changed/result semantics. |
| P6-E07 | Reserved/hidden Help and Move boundaries | Reserved Help containers, hidden-topic visibility authority, exact Help relationship/appeal/signal state and solution/moderation baselines are rechecked by native writers under the authoritative locks. |
| P6-E08 | History / event / notification parity | Forum/Help, Structure, Authorization, Measures and Registration append their canonical History in the same mutation transaction. Owner deactivation emits its canonical Owner event. Complaint priority/note/decision/appeal use canonical immutable events; decision/appeal notification fanout is produced in the same transaction. Global complaint-priority weights intentionally have no Case event/notification in both control and web paths. |
| P6-E09 | Rollback + receipt atomicity | `AuthLifecycleTransaction` owns the exact PG connection. Domain effect, native History/event/notification and the committed control receipt share one transaction; any normal failure rolls all of them back. Lost BEGIN/COMMIT/ROLLBACK acknowledgement marks the connection unusable and cannot be converted into a false negative receipt. Only a later separate transaction may record proven-no-effect failure evidence. |
| P6-E10 | Target/result identity | Receipts are built from the canonical writer result and then family-verified before commit. Structure/Move return actual canonical IDs/versions; `create_custom_role` and `create_measure` deliberately use the command UUID as the canonical created ID through the existing service API. Therefore P5-F02 remains an inspection/presentation defect and does not extend into P6 writer/result identity. |

### P6 same-class census

1. **All 43 registry writes** were assigned once to the four finite execution families (17 Forum/Help, 8 Structure/Move, 13 Account, 5 Complaints) and traced through the concrete canonical writer; no registry write is execution-orphaned.
2. Fresh admission was checked across every family: live grant/Owner/request, active account, effective permission, AP-10 where applicable, native target locks and current CAS/baseline. No control-only authority shortcut was confirmed.
3. No-op/CAS behavior was checked as a class. The only apparent AP-10/no-op ordering concern was rejected after reading the shared policy: the exact bound Owner used by this channel is explicitly outside user-measure restriction denial, so control does not reject a canonical Owner no-op that web would admit.
4. History/effect/notification and rollback were checked by producer class, not by samples. All mandatory native evidence stays in the caller-owned transaction; Complaint decision/appeal notifications are transaction-local; no alternate post-commit domain producer is used by control.
5. Creation identity was checked across all four create operations. The three P5-F02 inspection-target mismatches do not propagate into committed result identity; actual created IDs come from the canonical Structure writer or the existing command-ID-capable Role/Measure service.
6. Web/domain parity was checked through the complete relevant web action entrypoints and shared guards for Forum/Help, Visibility, Move, Structure, Authorization, Measures, deactivation, Registration and Complaints. HTTP transport differs by design; post-admission domain semantics converge on the same canonical writers.
7. P6 confirmed **0 new current-task defects, 0 external current-Stage blockers requiring correction, and 0 future/Stage-6-only findings**. Existing fresh P3–P5 findings remain open for P16 aggregate qualification; they are not repaired or reclassified here.
8. P6 has no remaining mandatory unchecked canonical-write surface. P7 must independently close compound/bulk ordering, replay, receipts and reconciliation before any transition to P8.



## 6E. P7 task / replay / receipts / reconciliation evidence

P7 reviews the complete current orchestration surface on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` against current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Head/main remained stable through closure. Source of truth for this phase is the fresh P1 requirement inventory plus `PLAN.md` task/result semantics; historical review results are not evidence.

### P7 finite 20/20 checklist

| # | P7 object | Fresh result |
| ---: | --- | --- |
| 1 | One-step task | CLEAN — same immutable task model; one target/one step; canonical command uses the task UUID and still passes the ordinary coordinate/claim/write path. |
| 2 | Compound success | CLEAN — later step registration requires all earlier same-target steps committed; execution derives only declared predecessor effects and then repeats fresh native admission. |
| 3 | Compound stop-on-first-failure | CLEAN — a finished non-committed predecessor, an expired unfinished attempt, or `write-unconfirmed` makes that target stopped; later same-target registration is `skipped/previous-step-failed`. |
| 4 | Committed partial result without rollback | CLEAN — each command has its own canonical transaction; later failure never issues compensating rollback for an already committed prefix. |
| 5 | Bulk independent targets continue | CLEAN — previous stopped target breaks only that target's sequence; later target remains eligible. Pending work anywhere still serializes dispatch to avoid cross-target races. |
| 6 | Compound target inside bulk | CLEAN — stop is local to that target while independent later targets remain eligible. |
| 7 | Immutable fixed target set | CLEAN — task digest binds grant/mode/full ordered targets/steps/args/preconditions/dependencies; executable call carries only fixed coordinates. |
| 8 | No new target after confirmation | CLEAN — no execution API accepts a replacement target/args/new step; after artifact expiry a missing coordinate cannot be reconstructed from a fresh search. |
| 9 | Causal postcondition links | CLEAN — Forum/Help, Structure/Move, Account and Complaint reducers accept only exact committed predecessor receipts declared by `after`/created-ID links. |
| 10 | External interference between steps | CLEAN — own proven effects advance the frozen baseline; execution then compares it with fresh native preparation under domain locks, so unrelated web/domain changes become stale/conflict rather than an implicit rebase. |
| 11 | Durable task progress | **FAIL: P7-F01 only for model-facing target identity.** Canonical command rows durably serialize progression; actual state/order mechanics are clean. |
| 12 | Duplicate request/delivery/command | CLEAN — request digest conflicts on changed reuse; same task coordinate owns one canonical command; later transport UUID is an alias; webhook/recovery can wake only an unstarted row and `started_at` is claimed once. |
| 13 | Stable command identity | CLEAN — unique task coordinate retains one `commandId`; replay aliases cannot allocate another command/effect while retained. |
| 14 | Result status set | **FAIL: P7-F01 only for target identity.** Runtime distinguishes pending/committed/not-committed/denied/conflict/stale/unavailable/outcome-unknown/skipped; status classification itself is clean. |
| 15 | Unknown after possible commit | CLEAN — uncertain transaction acknowledgement escapes terminal receipt creation, marks only `write-unconfirmed`, and cannot be converted to rollback while commit remains possible. |
| 16 | Receipt publication independent from domain effect | CLEAN — domain effect/native evidence/control receipt commit first; GitHub receipt publication happens afterwards and publication failure never reruns the domain command. |
| 17 | Status lookup / rebind / recovery | **FAIL: P7-F01 only for model-facing target identity.** Status/rebound/recovery are read/wake-only and cannot execute a second committed command. |
| 18 | Expiry + retained minimal receipt | CLEAN — delivery TTL is 5 minutes; prepared artifact 24 hours; minimal command receipt/tombstone survives until the 30-day receipt window; cleanup does not grant execution. |
| 19 | Replay after manifest/private-detail expiry | CLEAN — finished command can be reconciled from retained minimal state; an undispatched old task cannot be resumed once its private manifest is unavailable. |
| 20 | Reconciliation must not create second effect | CLEAN — expired started reconciliation takes the same authority/request locks and records `not-committed` only when no earlier transaction can still commit; otherwise caller keeps `outcome-unknown`. |

### P7 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P7-E01 | Fixed task identity | `prepare_task` produces one digest-closed manifest. `readPreparedTask` recomputes dependency links and rejects forged order/created-ID references. |
| P7-E02 | Coordinate ownership | Database/runtime coordinate `taskId,targetIndex,stepIndex` selects one canonical command. Same request ID with changed digest conflicts; another request ID for the same coordinate becomes an alias, not a new delivery identity. |
| P7-E03 | Compound/bulk ordering | `orderedCommands` scans prior steps in target order. Pending blocks progression; stopped blocks only the same target; a stopped previous bulk target does not block an independent later target. |
| P7-E04 | Causal Forum/Help | Topic/Help reducer validates exact predecessor command/request/task identity plus canonical receipt fields, tracks only proven revision/visibility/location/solution/moderation/duplicate/signal effects and rejects unexplained cross-topic/new-terminal effects. |
| P7-E05 | Causal Structure/Move | Structure/Move reducer advances frozen versions/positions/parents only from verified receipts; unknown neighbor/destination/append effects require new preparation. |
| P7-E06 | Causal Account | Created Role/Measure references resolve only from the matching earlier committed receipt; authorization position, registration version, target state, measure version/configuration/appeal state advance only from verified own effects. |
| P7-E07 | Causal Complaints | Case/settings state advances only from exact verified event/result receipts; decision/appeal terminal state and notification counts remain tied to the frozen Case preparation. |
| P7-E08 | Single durable claim | Accepted delivery may set `started_at` once. Duplicate webhook/recovery deliveries cannot claim a started or finished row again. |
| P7-E09 | Unknown/rollback distinction | Normal domain/query failure rolls back and may produce a proven negative receipt. Lost BEGIN/COMMIT/ROLLBACK acknowledgement makes the completing connection unusable; later status cannot claim rollback unless it acquires the same locks proving the old attempt cannot still commit. |
| P7-E10 | Receipt publication | `ensureReceiptComment` verifies/finds/publishes the same opaque receipt envelope and records the verified comment ID. No receipt-publication path invokes a domain writer. |
| P7-E11 | Status/rebound | Status reads existing rows only. Same exact Owner/integration rebound may read a finished retained write receipt after current permission checks; it cannot read the old private manifest or restart unfinished work. |
| P7-E12 | Recovery | Optional recovery is reserved once for an existing unstarted request after exact GitHub comment verification; lost dispatch acknowledgement consumes the reservation and cannot schedule a second recovery. |
| P7-E13 | Expiry/retention | Unfinished write input is reduced after delivery expiry to the attempted identity plus operation-specific admission metadata needed for safe negative closure. Private artifact expires separately; final command row is retained for the receipt window. |
| P7-E14 | Model-facing identity | **FAIL: P7-F01.** The immutable preparation contains each step's canonical target, but runtime write/task-progress states without a verified receipt do not preserve that target in the model-facing result. |

### P7 same-class census

1. All three task modes were checked against the same registration/claim/progress machinery: single, one-target compound and independent-target bulk.
2. All four causal writer families were checked: Forum/Help, Structure/Move, Account and Complaints. No family-specific second-effect, live-rebase or predecessor-jump defect was confirmed.
3. Replay was checked across same request ID, new transport request ID for the same coordinate, duplicate webhook, recovery wake-up, lost completion acknowledgement, receipt publication loss, artifact expiry and same-Owner rebound. No second domain effect path was confirmed.
4. Every model-facing runtime state was checked for operation and target identity. `op` remains available, but **P7-F01** affects pending/unpublished/unknown and skipped progress/result paths because canonical target identity is absent until a verified receipt can be read.
5. P5-F01 remains the already-recorded preparation-capacity defect for some otherwise valid large fixed sets. P7 does not duplicate it: for a manifest that was successfully prepared, target membership/order cannot expand during execution.
6. P7 confirmed **1 new current-task defect (P7-F01), 0 external current-Stage blockers requiring repository correction beyond that finding, and 0 future/Stage-6-only findings**.
7. P7 has no remaining mandatory unchecked orchestration/replay/result surface. P8 may begin only after the next explicit Owner command.



## 6F. P8 OAuth / session / delegation / authorization lifecycle evidence

P8 reviews the complete repository/local delegation authority chain on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` against current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Head/main remained stable through closure. Current P1 requirements and current source are evidence; historical review results are not evidence.

The pinned external dependency was checked against the primary upstream repository `better-auth/better-auth` at exact tag `v1.7.7`: `packages/oauth-provider/package.json`, `packages/oauth-provider/src/token.ts` and `packages/oauth-provider/src/introspect.ts`. The local package/lock graph pins `better-auth`, `@better-auth/drizzle-adapter` and `@better-auth/oauth-provider` to 1.7.7.

### P8 finite 13/13 checklist

| # | P8 invariant | Fresh result |
| ---: | --- | --- |
| 1 | Better Auth integration + compatible pin | CLEAN — application and lockfile use exact 1.7.7 core/drizzle/oauth-provider; exact upstream 1.7.7 opaque-token/session/refresh behavior was checked rather than inferred from latest docs. |
| 2 | Exact server-bound Owner | CLEAN — authority derives only from exact `user.id === VICO_OWNER_USER_ID`; OAuth consent/code/grant paths repeat that equality. Email, GitHub identity, role and model fields cannot bind Owner. |
| 3 | Active AccountState | CLEAN — consent, code/token issuance, live grant admission and mutation admission require the canonical active-account readers; inactive/missing account is denied. |
| 4 | Exact source session | CLEAN — consent stores the actual Better Auth session ID as reference; grant/token rows preserve it; every Vico admission requires the same unexpired persisted session, not merely another session of the same Owner. |
| 5 | Authorization Code + PKCE / scopes / audience / resource | CLEAN — authorization code admission requires exact client, redirect, `response_type=code`, PKCE S256, fixed scopes and exactly one configured resource. Introspection must return exact issuer/audience/client/sub/sid/Bearer/expiry/scope facts. |
| 6 | Persisted grant/client/integration binding | CLEAN — grant persists Owner user/session, client, issuer, resource, repository and scopes; current client↔resource rows must still exist and be enabled/PKCE/consent compatible. No tool/GitHub field can choose this binding. |
| 7 | Refresh / revoke / sign-out / replacement session | CLEAN — refresh can only mint under the original live source session and existing unrevoked grant; it cannot create/revive a grant. Explicit/provider revocation marks the Vico grant revoked. Native session deletion makes session-bound access inactive and Vico refresh fail; replacement Owner session does not inherit the old grant. |
| 8 | Read scope vs write scope | CLEAN — read descriptors advertise/read `forum.control.read`; write descriptors advertise `forum.control.write`. Write registration, command delivery and recovery of a write command require write scope; a read-only token cannot execute write. |
| 9 | Fresh recheck at registration / execution / status-result | CLEAN — ingress introspection resolves a current access token/grant for each request; store operations then re-lock live account/session/grant. Result/status paths re-admit after external IO before protected payload release. |
| 10 | Revoked/stale grant blocks unfinished work | CLEAN — grant matching requires `revoked_at is null`; source session and Owner binding are rechecked under execution locks, so revocation/sign-out/Owner change blocks an unfinished request before a new domain effect. |
| 11 | Same-Owner rebind is receipt-only | CLEAN — rebound is allowed only for a finished unexpired write receipt belonging to the same exact Owner and same client/issuer/resource/repository integration. Private artifact/unfinished execution is not recovered or restarted. |
| 12 | Foreign user/session/audience/client/repository denied | CLEAN — every corresponding identity is exact-matched across provider claims, persisted grant and server binding; replay alias/status paths retain original Owner/session/integration identity. |
| 13 | Token/cookie/secret isolation | CLEAN — control ingress rejects Cookie headers, parses bearer only as local admission input, uses server-side client secret only for introspection, and GitHub serialization emits only `version/kind/ref/requestId`. Production diff census found no token/cookie/secret logging or model-facing transport field. |

### P8 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P8-E01 | Exact dependency | `package.json` and `pnpm-lock.yaml` pin Better Auth core, Drizzle adapter and OAuth Provider to 1.7.7; exact upstream tag source was checked. |
| P8-E02 | Native opaque introspection | Better Auth 1.7.7 opaque access validation checks persisted access row, expiry/revocation, current client and source session and emits `iss/aud/client_id/sub/sid/exp/scope/token_type`; Vico independently validates those claims against its persisted grant. |
| P8-E03 | Native refresh seam + Vico narrowing | Better Auth refresh preserves `authorizationCodeId` and source `sessionId` while allowing only equal/narrower scopes. Vico intercepts every token create and requires the original live session plus existing locked grant; `initial=false` cannot insert a grant. |
| P8-E04 | Authorization-code/consent seam | Adapter writes for OAuth verification code and consent pass through Vico checks before native persistence. Code admission requires PKCE S256/exact redirect/resource/scopes/Owner/session. |
| P8-E05 | Grant revocation seam | Native OAuth delete/revoke selectors are mapped to matching grant IDs before token evidence is removed; explicit Vico revoke marks grant plus its access/refresh family revoked in one owned transaction. |
| P8-E06 | Request admission | `overview-ingress.server.ts` accepts no Cookie, requires bounded Bearer, performs authenticated native introspection with server-owned client credentials, then resolves the same opaque token to its persisted Vico grant. |
| P8-E07 | Write authority | Registration asks for write scope; command execution re-locks account/session/grant with write scope before canonical writer admission. The canonical actor is `grant.userId`, never a tool-supplied or fabricated browser session actor. |
| P8-E08 | Status/result authority | Current bearer/grant admission is repeated for status and after network IO before payload release. Current operation-specific permission is also rechecked when a write receipt is read. |
| P8-E09 | Rebind | `withStatusRequest` permits a different live grant/session only for a finished retained write receipt when exact Owner and integration client/issuer/resource/repository match the original; it does not expose old private task data. |
| P8-E10 | Production activation boundary | Default `workers/app.ts` production composition calls `createHyperdriveAuthRuntime` without a forum-control config and default `createApplication()` returns private/no-store 404 for control ingress. The only control-enabled composition in the changed tree is disposable/local acceptance wiring. |
| P8-E11 | Consumer census | Fresh PR-diff census plus unchanged-main consumer search found no alternate production caller supplying `forumControlConfig` or constructing a control ingress. Existing ordinary production auth consumer remains `workers/app.ts`. |
| P8-E12 | Secret minimization | Bearer/client secret remain request-local server values; OAuth tokens are stored hashed by the configured provider. GitHub request/receipt body is a closed opaque envelope and contains no args, actor, bearer, cookie or secret. |

### P8 same-class census and qualification

1. Identity substitution was checked for Owner user, source session, OAuth subject, audience/resource, client, repository/integration and replacement-session cases. No second authority source was confirmed.
2. Lifecycle was checked across initial authorization code, refresh rotation, explicit revoke, provider replay/revoke selection, sign-out/session deletion, stale grant, changed Owner binding, ordinary result/status and same-Owner rebound.
3. Scope was checked at model descriptor, ingress registration, delivery/execution, recovery and status/result boundaries. Read-only delegation cannot be upgraded into write.
4. Credential exposure was checked across ingress, auth runtime, GitHub envelope/client, model-facing projections and changed production logging surfaces. No current repository leak was confirmed.
5. `requireRegisteredClientResource` intentionally relies on the native Better Auth provider for the registered client's token-endpoint authentication method; Vico independently requires the exact persisted client/resource/redirect/PKCE/consent binding. The disposable connected fixture provisions `client_secret_post`. Production client provisioning is Stage 6, not evidence of a current repository bypass.
6. **External Stage-6 gates remain unverified:** live ChatGPT Site/tool OAuth behavior and account permission UI; real production OAuth client/resource registration, client secret storage, deployed Owner binding and external control ingress activation. **Информация не проверена.** These are not current repository corrections because the default production composition is deliberately disabled.
7. P8 confirmed **0 new current-task defects, 0 external current-Stage blockers requiring repository correction, and 0 future-only findings requiring work now**.
8. P8 has no remaining mandatory accessible auth/OAuth/delegation surface. P9 may begin only after the next explicit Owner command.



## 6G. P9 GitHub transport / webhook / recovery evidence

P9 reviews the complete repository/local GitHub delivery and optional recovery authority chain on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` against current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Head/main remained stable through closure. Current P1 requirements, current source and current official GitHub behavior are evidence; historical transport reviews are not evidence.

Current GitHub documentation/API behavior was rechecked on 2026-12-06 for API version `2026-03-10`: workflow dispatch returns 200 with run metadata; installation-token issuance supports repository/permission narrowing; webhook signatures use HMAC-SHA256 over the raw payload; OIDC exposes the issuer/audience/repository/ref/workflow/event/run claims consumed by this verifier. Current GitHub REST schema and a current public App-authored issue comment also confirm `performed_via_github_app` attribution exists on App-created comments. Live Vico production App/inbox configuration is not inferred from those public facts.

### P9 finite 18/18 checklist

| # | P9 invariant | Fresh result |
| ---: | --- | --- |
| 1 | Request/receipt envelope minimization | CLEAN — GitHub receives only canonical JSON `{version,kind,ref,requestId}`; serializer projects those fields explicitly and parser rejects extra/duplicate/noncanonical content. Domain args, actor, permissions, targets, receipts and private payload stay in PostgreSQL. |
| 2 | Private repository/issue identity | CLEAN — every App API operation rechecks exact numeric repository/owner identity, `private=true`, exact open inbox issue ID/number and non-PR state before using the installation token. |
| 3 | Numeric App/repository/installation/author checks | CLEAN — webhook requires exact numeric repository, owner, installation, sender bot and comment bot plus exact `performed_via_github_app.id` and issue URL. Usernames are not authority. |
| 4 | Raw-body HMAC verification | CLEAN — bounded raw bytes are read first and verified with HMAC-SHA256 against `X-Hub-Signature-256` before JSON decoding or payload trust. |
| 5 | Accepted event type | CLEAN — only JSON POST `issue_comment`, action `created`, valid delivery UUID and a request-kind envelope are admitted; edited/deleted/reply-shaped content cannot enter this path. |
| 6 | Registered ref before execution | CLEAN — tool ingress durably allocates request/receipt refs before GitHub POST. Webhook acceptance resolves only an already-existing non-alias row and exact stored requestRef under live grant locks. |
| 7 | No command/args/actor from issue text | CLEAN — webhook/recovery consume only opaque requestId/ref/commentId correlation. The executable tool, immutable input, canonical actor/grant and command coordinate are loaded from server-owned storage. |
| 8 | Create-comment ↔ webhook race | CLEAN — the durable row/ref exists before comment creation; therefore a webhook arriving before the GitHub POST response can accept the same stored request. A lost POST acknowledgement is later searched by the same envelope. |
| 9 | Duplicate/comment replay | CLEAN — repeated webhook delivery can only observe/accept the same row; `accepted_at` is one-way and the atomic claim only succeeds when `started_at is null`. Replay aliases are tombstones and are never delivered. |
| 10 | Receipt publication | CLEAN — canonical domain/read outcome is persisted first; only then is an opaque receipt comment verified/found/published and its exact comment ID recorded. GitHub publication is not evidence of domain commit by itself. |
| 11 | Lost response/search recovery | CLEAN — an ambiguous receipt/request POST is reconciled by exact trusted App/issue identity and exact `ref + canonical requestId`; the unique durable row owns the server-side commandId. Search/republish never invokes the domain writer. |
| 12 | Optional Actions recovery admission | CLEAN — recovery is absent unless trusted composition enables it; caller must have current grant, exact original App comment, an unexpired unstarted request, elapsed grace, one unused reservation and remaining recovery budget. Reservation commits before dispatch. |
| 13 | OIDC issuer/audience/repo/workflow/ref/event | CLEAN — fixed GitHub issuer/JWKS plus signature, exact audience, private repository numeric IDs/name, protected ref, pinned SHA/workflow SHA, exact workflow ref, `workflow_dispatch`, GitHub-hosted runner, first attempt and bounded token lifetime are required. |
| 14 | Runner permissions | CLEAN — workflow default permissions are empty; recovery job grants only `issues: read` and `id-token: write`. GitHub App installation token adds `actions: write` only when recovery is configured. |
| 15 | No DB/forum credential in runner | CLEAN — workflow receives only comment correlation, GitHub token, inbox number, Vico origin and GitHub's OIDC request capability. It has no checkout, DB/Hyperdrive credential, forum OAuth token, GitHub App private key or webhook secret. |
| 16 | Single-claim execution | CLEAN — both normal webhook and recovery converge on the same `claim`: atomic `accepted && !started && !finished && !expired` transition to started. No path resets started. |
| 17 | Delivery loss before vs after start | CLEAN — pre-start delivery uncertainty remains the same registered request and may use one reserved wake-up; once started, recovery is refused. Lost/uncertain completion acknowledgement preserves started/unknown state instead of creating another executor. |
| 18 | Recovery cannot retry possible committed mutation | CLEAN — `/recover`, reserve and Actions admission all reject started/finished requests. Expired started work is reconciled only under the same locks; unless no-effect is provable it remains outcome-unknown. No new command identity is minted. |

### P9 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P9-E01 | Closed GitHub envelope | `transport-wire.server.ts` bounds bytes, rejects duplicate JSON keys at every object depth and canonically serializes only version/kind/ref/requestId. |
| P9-E02 | Webhook authenticity | `github-transport.server.ts` verifies raw HMAC before decode, exact event/action and numeric repository/owner/installation/bot/App/inbox identities before returning a delivery. |
| P9-E03 | Current GitHub attribution | Current REST schema exposes `performed_via_github_app`; a current public App-authored issue comment fetched through GitHub REST contains a non-null integration ID and Bot user, matching the authority shape used by `trustedComment`. |
| P9-E04 | Durable-before-external ordering | `register/registerWrite` create the durable row and random refs in PostgreSQL before `find/publish`. All GitHub IO in ingress occurs after transaction acknowledgement. |
| P9-E05 | Acceptance/claim | `accept/acceptRecovery` can only bind an existing exact ref; `claim` is the sole accepted→started transition and is conditional on started/finished remaining null. |
| P9-E06 | Request publication loss | Initial tool delivery searches the same envelope before publishing; if the POST acknowledgement is lost, the durable request ID remains model-visible and subsequent status/recovery observes the same row rather than minting another command. |
| P9-E07 | Receipt publication loss | `ensureReceiptComment` verifies an existing ID, searches the exact envelope, publishes only if absent, verifies the resulting comment and records one canonical ID; a publisher race verifies the already-recorded ID rather than treating a second comment as a second effect. |
| P9-E08 | Fixed GitHub API authority | App client destination is fixed to `https://api.github.com`; installation token request is narrowed to the exact repository and Issues write, optionally Actions write, with no arbitrary URL or permission input. |
| P9-E09 | Recovery reservation | `reserveRecovery` requires an unexpired unstarted unfinished row, two-second grace, one unused reservation and a bounded daily recovery budget; reservation/comment ID commit before external workflow dispatch. |
| P9-E10 | Actions callback | Runner can only relay original commentId + opaque envelope. Vico first verifies OIDC, then independently fetches/verifies the exact App comment, then matches the prior reservation/ref before it can wake the same request. |
| P9-E11 | OIDC boundary | `recovery.server.ts` uses a fixed GitHub issuer/JWKS and validates exact audience/repository IDs/ref/SHA/workflow/event/runner/run attempt/time window before signature acceptance. |
| P9-E12 | Least-privilege runner | Recovery workflow has no checkout or forum credentials and job permissions are exactly Issues read + OIDC token write. The runner cannot reconstruct op/args/actor from the comment. |
| P9-E13 | Accepted-but-unstarted recovery | Recovery may wake a request whose webhook already durably set `accepted_at` but whose executor did not claim it. This does not create a second authority/effect: both normal and reserve paths converge on the same one-way claim, and any observed `started_at` blocks recovery. This satisfies the current invariant “proven not started”. |
| P9-E14 | Server-side command correlation | GitHub intentionally omits commandId to minimize disclosure. Unique receiptRef + canonical requestId resolve the one durable command row; commandId remains server-side and replay aliases never publish another delivery. Lost-response reconciliation is therefore unambiguous without expanding the envelope. |
| P9-E15 | Consumer census | Fresh #399 production diff census found the transport/recovery authority surface only in `transport-wire.server.ts`, `github-transport.server.ts`, `recovery.server.ts`, `overview-ingress.server.ts` and the recovery workflow. The browser workflow is a disposable acceptance harness, not a production authority path. |

### P9 same-class census and qualification

1. GitHub-controlled text was traced at webhook, App REST comment, initial-delivery search, receipt search and Actions recovery. In every case only the closed opaque envelope is consumed; issue/comment text cannot introduce op, args, actor, permission, target or confirmation.
2. Identity substitution was checked for repository, repository owner, issue, installation, sender bot, comment bot, App integration, workflow repository/ref/SHA and OIDC audience. No name-only authority path was confirmed.
3. Duplicate/loss behavior was checked for webhook duplicate, duplicate comment, lost initial POST response, lost receipt POST response, publisher race, accepted-but-unstarted wake-up, started execution, lost/uncertain commit acknowledgement and expired started reconciliation. No second domain-effect path was confirmed.
4. Recovery authority was checked at enablement, current grant, exact original App comment, reservation, budget, OIDC, workflow body, callback and single claim. The workflow cannot create an unregistered request or change stored command parameters.
5. Current official GitHub behavior required by repository code was checked for API version 2026-03-10, installation-token narrowing, issue-comment App attribution, workflow-dispatch 200/run metadata, raw-payload webhook HMAC and Actions OIDC claims. No current API incompatibility was confirmed.
6. **External Stage-6 gates remain unverified:** actual Vico private inbox repository, real GitHub App installation/permissions/private key/webhook secret, protected recovery ref and live Actions/OIDC delivery. **Информация не проверена.** These do not justify a current repository correction because production activation is explicitly deferred and default production control ingress remains disabled.
7. P9 confirmed **0 new current-task defects, 0 external current-Stage blockers requiring repository correction, and 0 future-only findings requiring work now**.
8. P9 has no remaining mandatory accessible GitHub transport/webhook/recovery surface. P10 may begin only after the next explicit Owner command.



## 6H. P10 schema / migrations / transactions / locks / retention evidence

P10 reviews the complete repository/local persistence and transaction boundary on exact implementation head `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` against current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Head/main remained stable through closure. Current P1 requirements, current main SOT, exact SQL/schema/source and exact-version upstream behavior are evidence; historical migration/review verdicts are not evidence.

Exact dependency behavior checked here where material: Better Auth OAuth Provider `v1.7.7` schema/resource/token code; PostgreSQL 17 locking/privilege rules; current Cloudflare Hyperdrive transaction/advisory-lock documentation. No production migration, production ACL mutation, CI or connected acceptance was run.

### P10 finite 16/16 checklist

| # | P10 invariant | Fresh result |
| ---: | --- | --- |
| 1 | Migration ordering / journal / snapshots | CLEAN — head journal is an exact append-only extension of current-main 0000–0078 by 0079–0085; 0078 snapshot is byte-identical main↔head; every 0079–0085 snapshot `prevId` forms one uninterrupted chain and each transition changes only its migration-owned objects. |
| 2 | Clean-install compatibility | SOURCE-CLEAN / RUNTIME DEFERRED — all seven SQL files were read fully and final schema matches Drizzle definitions plus exact Better Auth 1.7.7 OAuth schema. Actual disposable PostgreSQL 17 replay is intentionally not run in P10 and remains mandatory P13/P18 evidence. |
| 3 | Upgrade from accepted previous schema | CLEAN — 0079 starts from unchanged accepted 0078 schema; 0080–0085 are forward-only additive/compatible transitions, with Stage-E backfill preceding use of task fields and no rewrite of accepted main migrations. |
| 4 | PK/FK/unique/check/index semantics | CLEAN — OAuth provider keys/FKs/compound client-resource uniqueness, request refs/artifact/command/task-coordinate uniqueness, budget/check constraints, request/artifact expiry indexes and solution-version check match their consumers. Intentional absence of request→grant/session FKs preserves retained tombstones/receipts after revocation/session deletion while fresh admission remains authoritative. |
| 5 | Request/task/grant/receipt/replay storage | CLEAN — request UUID owns random request/receipt refs; commandId and task coordinates are unique; replay aliases reference one canonical request without another delivery; grant identity survives token/session lifecycle only as retained correlation and never bypasses live admission. |
| 6 | 5m / 24h / 30d retention | CLEAN — executable request TTL is 5 minutes; prepared private artifact expires at 24 hours; protected result/input is removed at delivery expiry as applicable while minimal command/digest/correlation survives; request tombstone/minimal receipt is removed after `expires_at + 30 days`. |
| 7 | Recovery reserve / budget persistence | CLEAN — UTC-day budget row has one PK window, nonnegative counters and atomic conditional increment; request row stores one recovery reservation/comment; reservation is committed before external dispatch and is never refunded/reused after ambiguous dispatch. |
| 8 | Transaction boundaries | CLEAN — forum-control store uses one `AuthLifecycleTransaction`; canonical write, mandatory native History/event/notification and control receipt commit/rollback together. A known domain rejection rolls back first, then may persist a proven-no-effect negative receipt separately. |
| 9 | Lock order | CLEAN — live AccountState/session/grant precede request-row lock in control store; native families preserve their established resource/actor mutex order; authorization uses shared `authz_mutation_lock`; structural/Move/Complaint/measure/account commands acquire their native locks before the control admission callback where required. No second lock-order family was found. |
| 10 | Unknown commit handling | CLEAN — lost/failed COMMIT acknowledgement marks transaction state uncertain and never writes a false rollback receipt; reconciliation later closes only when no earlier commit can remain possible under the same locks. |
| 11 | Current-main migration inventory | CLEAN — current main still ends at 0078; the 37 current-main commits since #399 merge-base touch only two non-P10 files and do not modify `drizzle/`, `db/schema.ts`, schema manifest, runtime privilege contract, database binding or database SOT. |
| 12 | Hyperdrive transaction restrictions | CLEAN CODE / DOC DRIFT — #399 uses explicit transactions and transaction-level `pg_advisory_xact_lock`; current Cloudflare Hyperdrive supports transaction-level advisory locks and forbids session-level advisory locks. Current-main `HYPERDRIVE.md` still says advisory locks are unsupported generally; recorded below as P10-D01 documentation drift, not a #399 implementation defect. |
| 13 | Schema-manifest consumers | CLEAN — repository full structural manifest targets `0085_forum_control_reserve_budget`, contains 86 tables including all new OAuth/control objects, and schema-manifest verifier derives/compares full catalog structure against current journal target. |
| 14 | Runtime privilege consumers | CLEAN — localization-read remains exactly the three localization relations; web capability alone receives the OAuth/control relations needed by Better Auth/control. Lock-only `UPDATE` on client/resource/link is required by PostgreSQL for `SELECT ... FOR SHARE`; OAuth resource `INSERT` is required by Better Auth 1.7.7 insert-only resource seeding. No migration/schema ownership/grant option is added to runtime. |
| 15 | External migration / ACL boundary | CLEAN CURRENT-STAGE BOUNDARY — repository/local-CI proof is the current gate; production schema-first migration, real relation grants, Hyperdrive/control deployment and evidence remain Stage 6 and require separate Owner authorization. Информация не проверена for the live target state. |
| 16 | No in-band migration/admin credential | CLEAN — Worker composition receives only cache-disabled `WEB_HYPERDRIVE` plus localization `HYPERDRIVE` connection strings; no `DATABASE_URL`, migrator/admin credential, schema-owner capability or in-band repair path is exposed to runtime or model tools. |

### P10 cross-cutting evidence

| Evidence | Object | Factual result |
| --- | --- | --- |
| P10-E01 | 0079 OAuth schema | Exact Better Auth 1.7.7 OAuth model fields, indexes/FKs and resource/client linkage are represented; Vico grant adds server-bound user/session/client/issuer/resource/repository/scopes/revocation correlation. |
| P10-E02 | 0080–0083 request/task evolution | Durable request base → read/preparation artifact → command/replay identity → task coordinate/digest/mode are forward additions. 0083 backfills existing Stage-D command rows before task semantics consume them. |
| P10-E03 | 0084/0085 | Solution version is bounded nonnegative PostgreSQL integer state; control budget/recovery persistence adds nonnegative counters and one request-owned recovery reservation. |
| P10-E04 | Metadata chain | Current main journal is exact head prefix through 0078; snapshots 0078→0085 have one exact prevId chain and structural changes match the corresponding SQL files. |
| P10-E05 | Final schema | `db/schema.ts` matches final migration state for OAuth/control/budget and solution-version objects. |
| P10-E06 | Structural manifest | `.github/production-schema-manifest.json` targets 0085 and includes the full 86-table final schema; verifier checks current catalog structure against checked-in manifest/journal. |
| P10-E07 | Runtime capability split | `runtime-privileges.mjs` keeps localization read-only and isolated; control/OAuth tables exist only in web capability. PostgreSQL locking privilege requirements explain lock-only UPDATE grants on trusted registration rows. |
| P10-E08 | Better Auth exact-version DML | v1.7.7 default resource seed is insert-only; Vico disables dynamic client/resource administration and DCR, while token/consent/grant lifecycle uses the expected access/refresh/consent CRUD. |
| P10-E09 | Budget | `budget.server.ts` assigns UTC day from PostgreSQL clock and conditionally increments within fixed request/recovery ceilings; ambiguous external delivery does not refund a reserved slot. |
| P10-E10 | Retention | `request-store.server.ts` enforces 5m execution expiry, 24h artifact expiry and +30d receipt/tombstone lifetime with bounded opportunistic cleanup. |
| P10-E11 | Atomic command | `completeTopicFlag` executes native writer and `writeReceipt` on the same client/lifecycle transaction; mandatory native event/history/notification verification happens before receipt and COMMIT. |
| P10-E12 | Commit uncertainty | `AuthLifecycleTransaction` distinguishes pre-COMMIT rollback from ambiguous COMMIT acknowledgement; an uncertain connection becomes unusable and no negative receipt is fabricated from that state. |
| P10-E13 | Lock order | Control store explicitly forbids request lock before account/session/grant locks; authorization, structure/move, complaint, measure, registration and lifecycle writers retain their native serialization before/around control admission. |
| P10-E14 | External IO separation | Production diff census found GitHub/JWKS HTTP only outside canonical command transactions. Command/repository modules hold no GitHub/provider network call while domain locks are held. |
| P10-E15 | Main drift | Merge-base→current-main = 37 commits / two changed files, none touching P10 schema/migration/ACL/database-binding surfaces. |
| P10-E16 | Runtime DB binding | Worker obtains localization/web connection strings only from the two Hyperdrive bindings. Missing required binding is a configuration exception, not an in-band fallback to admin DSN. |

### P10-F01 same-class census — unexpected DB/schema/programming failures masked as controlled availability

1. **New control-layer catch-all:** `canonical-reads.server.ts::classifyReadFailure` enumerates known input/domain/permission failures but then returns `unavailable / canonical-reader-unavailable` for every remaining exception. The main `read()` and result revalidation paths route arbitrary exceptions through this catch-all. A TypeError, undefined table/column, incompatible schema or configuration/programming error can therefore become a finished/published controlled `unavailable` result rather than retain unexpected-error semantics.
2. **Inherited private visibility adapter consumed by #399:** `hyperdrive-private-visibility-queue.ts` preserves only `HiddenQueueForbiddenError`; every other exception is converted to `HiddenQueueUnavailableError`. This includes the new #399 preparation read as well as list/inspect/revisions/attachment consumers.
3. **Inherited direct Monitoring adapters consumed by #399:** `hyperdrive-owner-files.ts` converts SQLSTATE `42501/42P01/42703`; `hyperdrive-owner-localization.ts` converts `42P01/42703/42501/42804`; `hyperdrive-owner-integrations.ts` converts `42P01/42703/42501` to controlled Owner-system unavailability. These schema/privilege/type errors are not connection/query timeout classes.
4. **Clean neighboring adapters:** authorization, Admin History, Admin Forum/Users, Forum, structure reader, owner profile/system/data, registration settings, measures, complaints and attachments classify only explicit availability/timeout/account-state classes and rethrow other errors.
5. **Intentional exception:** `PostgresOwnerOverview` explicitly isolates independent monitoring sources in SAVEPOINTs and maps selected schema/privilege incompatibility to `source-incompatible` coverage. That is the approved partial-source Overview contract and is not part of P10-F01.
6. Current `SUPER_ADMIN.md` and DB-015 require classified availability to stay narrow and unexpected database/schema/programming failures to retain the unexpected-error path. P10-F01 therefore remains a **current-task defect** at the control classifier, with inherited same-class current-Stage blockers on directly consumed readers. It is not Stage-6 groundwork.

### P10-D01 — current-main documentation drift, not a #399 code defect

Current `docs/database/HYPERDRIVE.md` states that Hyperdrive does not support PostgreSQL advisory locks at all. Current Cloudflare documentation now distinguishes lock classes: session-level advisory locks are unsupported under transaction pooling, while transaction-level `pg_advisory_xact_lock` / shared / try variants, including two-key forms, are explicitly supported inside transactions.

#399 uses transaction-level `pg_advisory_xact_lock` under explicit transaction ownership. Therefore the implementation does not violate current Hyperdrive behavior; the main documentation statement is stale and must be corrected in the later documentation closeout rather than by changing the #399 lock design.

### P10 qualification

1. Seven SQL migrations, seven new snapshots, the current-main 0078 snapshot, journal, final Drizzle schema, full structural manifest and runtime capability contract were checked as one persistence chain.
2. Request/task/grant/receipt/replay identity and retention were traced into their runtime consumers; no second storage identity or resurrection path was confirmed.
3. Every canonical writer family already source-reviewed on this exact head was rechecked at its transaction/admission seam for P10: same-client transaction, mandatory native evidence before control receipt, no external HTTP inside locks and no false negative on ambiguous COMMIT.
4. Locking was checked across control grant/request, authorization, structure/Move, complaints, measures, registration, account lifecycle and Admin History. Current Hyperdrive supports the transaction-level advisory lock form used here.
5. Runtime ACL was checked against actual SQL and exact Better Auth 1.7.7 behavior. The apparent UPDATE overgrant on client/resource/link rows is not a defect because PostgreSQL requires UPDATE privilege for `SELECT ... FOR UPDATE/SHARE`.
6. **Runtime-only evidence remains deferred, not falsely passed:** actual clean disposable PostgreSQL 17 replay, migration metadata command and runtime privilege probes/CI are not run in P10 because the coordinator CI gate is still blocked by open findings. They remain mandatory P13/P18 evidence.
7. **External Stage-6 state remains unverified:** production migration 0079–0085, actual target ACLs, Hyperdrive control binding/deploy and external schema-first evidence. **Информация не проверена.**
8. P10 confirmed **1 new current-task finding (P10-F01)** and **1 current-main documentation drift (P10-D01)**. No other P10 current-task defect, external current-Stage code blocker or future-only correction was confirmed.
9. P10 has no remaining mandatory accessible source/schema/transaction surface. P11 may begin only after the next explicit Owner command.


### P11 qualification

P11 completed on frozen #399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` with current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; both were rechecked unchanged immediately before closure.

Finite security/privacy checklist:

| ID | P11 result | Fresh source evidence |
| --- | --- | --- |
| SEC-001 | PASS | Project policy treats forum/profile/Complaint/evidence/History/GitHub/tool content as data only; transport/execution reconstructs commands only from server-persisted validated requests and immutable prepared artifacts, never from GitHub/forum text. |
| SEC-002 | PASS | No tool input supplies actor/permission/Owner authority. Bearer introspection + persisted grant/source session + exact server Owner binding determine actor; request-store re-locks the same grant before registration/execution/status. |
| SEC-003 | PASS | Registry has no SQL/shell/raw fetch/proxy/generic executor. Network destinations are code-owned: fixed GitHub API, configured same-origin OAuth runtime and fixed GitHub Actions JWKS/recovery endpoints; model inputs cannot choose an external URL. |
| SEC-004 | PASS | Forum-control wire is structured JSON/closed projections; no raw HTML/Markdown renderer or executable content path exists. Local OAuth fixture writes dynamic scope text with `textContent`, not HTML injection. |
| SEC-005 | PASS | Tool-visible attachment/evidence navigation is generated as encoded relative Vico paths. Internal `internal.invalid` URLs are parser-only and never emitted/fetched; GitHub run/API URLs remain internal transport validation and are not model-visible result fields. |
| SEC-006 | PASS | Closed projections exclude password hashes, OAuth/bearer/session tokens, provider payloads and storage keys. Hidden/Complaint native readers may hold `objectKey`, but model projections emit only safe metadata + generated Vico path. Monitor flattening rejects token/secret/passwordHash/objectKey/payload/url keys. Owner private profile selects explicit safe account/session fields, not raw Better Auth records. |
| SEC-007 | PASS | GitHub request/receipt bodies serialize only `version, kind, ref, requestId`; raw report/note/evidence/reason/user identifiers and command args remain in PostgreSQL/private canonical state. |
| SEC-008 | PASS | Forum-control ingress replies use `Cache-Control: private, no-store` + `Referrer-Policy: no-referrer`; local MCP boundary also uses private/no-store; default disabled production route returns private/no-store 404. |
| SEC-009 | PASS | `withRequest` / `withStatusRequest`, result release, task progress and recovery re-lock current grant/session/Owner/resource; bounded same-Owner rebound permits only finished retained write receipt state and never revives private task execution. |
| SEC-010 | PASS | Default Worker export is `createApplication()` without a forum-control ingress. The `/api/forum-control/*` prefix returns 404 unless an ingress function is explicitly injected; env/secrets alone cannot activate it. |
| SEC-011 | PASS | Closed registry + exact JSON schemas + duplicate-key rejection reject unsupported/malformed requests before durable registration/domain execution; GitHub text cannot create a request row. |
| SEC-012 | PASS | Hidden content uses its own visibility permission and extra post-History permission for revision text; Complaint reporter/appellant identity requires the separate `forum.complaint.reporterIdentity.read`; exact-Owner private profile is reached only through exact Owner grant. Broader Admin access does not synthesize these permissions. |
| SEC-013 | HOLD — P10-F01 | Error responses are bounded/no-leak, but unexpected DB/schema/programming failures can still be converted into ordinary controlled `unavailable`. P11 confirms this is the same existing P10-F01 class, not a new finding family. |
| SEC-014 | PASS | Production control code does not log raw request/response/error secrets. Browser fixture diagnostics print allowlisted phase/status/counters only; request logger is disabled; recovery workflow prints fixed messages and no token/body; no token-bearing artifacts/log uploads are configured. |

P11 same-class extension for **P10-F01**:

1. `classifyReadFailure` remains the common catch-all for initial canonical reads and `revalidateReadResult`; unknown exceptions become `unavailable/canonical-reader-unavailable`.
2. `preflight.server.ts` sends arbitrary exceptions from preparation execution and projection revalidation through that same classifier.
3. `overview-ingress.server.ts` catches any non-denial exception during protected result revalidation and returns `unavailable/result-revalidation-unavailable`.
4. `hyperdrive-private-visibility-queue.ts` converts every non-forbidden source failure to `HiddenQueueUnavailableError`.
5. `hyperdrive-owner-profile.ts` itself classifies only explicit PostgreSQL availability/connection/query-timeout causes and rethrows unexpected errors. Those rethrown unexpected errors are nevertheless converted to ordinary `unavailable` later by the common control `classifyReadFailure`; the adapter itself is not a broad classifier.
6. Fresh full adapter census reconfirmed narrow/rethrow behavior for authorization, Forum, Admin Forum/History/Users, structure, user measures, Owner profile/System/Data, registration settings, Complaints and attachments. `PostgresOwnerOverview` remains the intentional per-source `source-incompatible` exception.
7. P10's Files/Localization/Integrations monitor adapters remain the inherited broad sub-class where schema/privilege/type SQLSTATEs are explicitly treated as availability; private visibility remains broad for every non-forbidden failure.
8. No second independent error-classification defect family was found; these are manifestations of the already-open P10-F01 root contract violation (DB-015 / AUTH-016 / SEC-013).

Sensitive projection census:

- Owner private profile: explicit target/lifecycle/email verification/method presence/session metadata/history only; no password hash, OAuth token, provider payload or raw account/session record.
- Hidden attachment: native `objectKey` exists for storage access but the control projection strips it and emits only safe attachment metadata plus generated relative Vico path.
- Complaint evidence: native `objectKey` is required for protected download but control reads expose only id/fileName/byteSize/detectedType/path; reporter/appellant identity is joined only when the separate identity permission is present.
- Monitoring: generic key traversal is closed to safe key syntax and drops token/secret/passwordHash/objectKey/payload/url/recent key classes; `sourceConnection` is a fixed semantic enum-like label (`web-database` / `localization-database`), not a connection string.

Trust-boundary census:

- model → tool: closed schemas, no actor/permission/confirmation authority fields;
- tool → ingress: exact private routes, origin/method/body bounds, fresh bearer admission;
- ingress → PostgreSQL: only validated server-owned request/grant/manifest state;
- PostgreSQL → GitHub: opaque correlation envelope only;
- GitHub → webhook/recovery: raw-HMAC or exact OIDC + numeric repository/App/installation/bot/issue identity, then lookup of an already registered request;
- native reader → model: explicit closed projection + bounded safe status/code;
- native write → model: canonical minimal receipt only after fresh permission and verified publication;
- Worker production composition: control ingress structurally absent before Stage 6.

Deferred evidence is explicit, not treated as P11 source PASS:

1. Actual ChatGPT conversational behavior against prompt/forum/GitHub injection and separate-confirmation policy remains `VER-009` for P13/P18/integration acceptance.
2. Live Site/plugin permission UI, real OAuth client/Owner binding, GitHub App/inbox/webhook secrets and deployed Worker activation are Stage-6 external gates. **Информация не проверена.**
3. No production/deployed security success is claimed from repository/local source evidence.

**P11 verdict:** source review **CLOSED / overall whole-review HOLD**. New current-task finding families = 0; future-only correction findings = 0. Existing P10-F01 remains open and is now confirmed to violate SEC-013 across the expanded same-class surface. P12 must not start until the next explicit Owner command.

### P12 qualification

P12 completed on frozen #399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` with current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; both were rechecked unchanged immediately before closure.

Only current SOT, frozen #399 source and current primary external documentation are evidence below. Historical review/finding/correction artifacts opened accidentally during this phase were excluded completely and the affected $0/bounds conclusions were re-derived from allowed evidence.

Finite P12 checklist:

| ID | P12 result | Fresh evidence |
| --- | --- | --- |
| BND-001 | HOLD — existing P4-F02 | All 57 model-facing reads have finite native/result caps; list readers use fixed page sizes/lookahead and exact-detail reads are finite. Generic result is capped at 64 KiB and structural arrays at 200. Existing P4-F02 remains the one current addressability defect in this class: Data Monitoring's finite 200-scalar cap has no continuation and makes required later current state unreachable. |
| BND-002 | PASS | Tool schemas bound IDs/search/cursors/pages; transport bodies and webhook/JWKS/API payloads are byte-bounded; duplicate JSON keys, excessive nesting and malformed UUID/protocol shapes are rejected; native cursors/keysets are revalidated. |
| BND-003 | HOLD — existing P3-F01/F02 + P5-F01 | Runtime task admission is finite: <=100 targets, <=100 steps/target, <=100 total steps, <=50 conditions, digest-closed immutable manifest and bounded per-target/public pages. Existing findings already capture the remaining contract incoherence: published coordinate/task schemas do not match runtime bounds (P3-F01/F02), and a valid paged fixed set can exceed the independent 256 KiB whole-manifest cap (P5-F01). No duplicate P12 finding created. |
| BND-004 | PASS | GitHub search is <=2 pages of 50; each GitHub fetch has a 5 s timeout and redirect refusal. One receipt reconciliation is bounded by `maxReceiptGitHubSubrequests=21`; task-progress page size is 2, therefore <=42 external GitHub subrequests for that page, below the current Workers Free 50/request external-subrequest ceiling. Other ingress paths have lower closed worst cases. |
| BND-005 | PASS source / runtime evidence pending | Model-facing SQL work is finite by fixed page/task/catalog bounds. Shared web clients are single-connection and caller-bounded; current web-role contract supplies server-side lock/statement defaults, while monitoring transactions additionally set local statement/lock/transaction deadlines. Actual deployed control-role settings remain an external runtime check. |
| BND-006 | PASS | Connected observation uses one absolute 8 s budget across initial request, sleeps, status, one recovery attempt and at most one same-ID delivery retry. Recovery grace is DB-clock-based (2 s) under the request lock; recovery reservation is one-shot. Observation timeout never claims cancellation/rollback of admitted work. |
| BND-007 | PASS | Deadline race preserves the last proved state; resolution/rejection at or after the observation deadline becomes observation expiry, not fabricated terminal failure. Single durable claim is never reset and lost dispatch ACK never permits a second recovery dispatch. |
| BND-008 | PASS source / Stage-6 account gate | Account-wide UTC budget is atomically debited before auth/GitHub/domain work; configured request limit 0 rejects before DB/auth/GitHub work; exhausted positive budget rejects before protected work. Configurable request ceiling is 0..10,000/day and recovery 0..10/day. A fixed repository counter is not treated as proof of actual shared account headroom; Stage 6 must choose a safe account-derived value. |
| BND-009 | PASS source / Stage-6 account gate | Actions recovery is absent by default, its routes/Actions permission appear only when trusted recovery config is supplied, and the workflow additionally requires `FORUM_CONTROL_RECOVERY_ENABLED=true`. Private-repository hosted Actions can consume included compute and bill additional usage, so live recovery must remain disabled unless the account-level zero-overage condition is proved. |
| BND-010 | PASS | V1 adds no cron/scheduled/alarm/background poller. Worker control is request-driven; recovery is explicit `workflow_dispatch`; status polling happens only inside a current tool call with the finite observation deadline. |
| BND-011 | PASS | Canonical control reads are DB/projection reads. Files Monitoring does no fresh R2 probe and reports scheduler disabled; localization/task/integration monitoring does not invoke translation generation/provider; production content-generation action runtime is disabled and provider/enqueuer/consumer facts are false. |
| BND-012 | PASS as separation rule | Mutable generic platform limits needed for this conclusion were rechecked from current primary docs. Actual account plan, shared remaining quota, billing/spending controls, deployed role defaults, production CPU behavior and Site/account allowance are not inferred from repository state and remain P18/Stage-6 evidence. |

Fresh source inventory supporting the checklist:

1. **Read/result caps:** 57/57 read names were mapped to their native reader. Representative native caps are 25 for Admin/Users/roles/hidden queues, 15 posts + 200 attachments for Topic with adaptive same-position shrink, 50 for Complaint reports/notes/evidence/timeline and attachment-security, 25 Complaint context/queues, 20 target measures, 25 pending measure appeals, 25 Owner sessions/user-history, and control Owner History/Event log fixed to 5. Exact role/user authorization collections are bounded by the finite permission catalog/one-role assignment.
2. **Projection bounds:** model result <=65536 bytes; retained artifact <=262144 bytes; scalar/string/array projection budgets are finite. `read_topic` retries 15→7→3→1 posts then 200→50→10→1 attachments from the same original key, so structural shrink does not skip rows.
3. **Cursor binding:** HMAC cursor scope includes tool, grant and all non-cursor arguments. Topic attachment continuation additionally binds post key, revision and visibility version. Prepared-task cursor binds grant+task+manifest digest; task-progress cursor binds grant+task+digest+coverage+coordinates. Server refuses to emit a model cursor >8192 characters.
4. **Task bounds:** immutable preparation validates target/step/condition totals, created-target ordering, duplicate operations, bulk dependency independence and manifest digest before release and again before execution.
5. **Body/transport bounds:** request body 64 KiB; legacy small body 4 KiB; opaque GitHub envelope 256 bytes; webhook 256 KiB; GitHub response 1 MiB; recovery/JWKS inputs are separately bounded.
6. **GitHub bound:** receipt reconciliation maximum is 21 external fetches; two-step task-progress page <=42. All API calls use manual redirects and 5 s timeout.
7. **Database bound:** shared Web caller uses 3 s connection / 7 s caller query timeout. Current web runtime contract has server-side lock/statement defaults; monitoring and several transactional writers set tighter local server deadlines. No unbounded model-facing result loop or scheduler was found.
8. **Retention:** executable delivery <=5 minutes; private retained read/task artifact <=24 hours; minimal write receipt/replay tombstone retained 30 days; budget rows pruned after 32 days; opportunistic cleanup itself is batch-bounded.
9. **Recovery/race:** DB `clock_timestamp()` controls grace/TTL/budget window; reservation+recovery debit are one transaction; dispatch occurs only after reservation; ambiguous dispatch ACK is not refunded or retried.
10. **Budget:** request ceiling is a durable account-wide UTC counter. It limits control ingress count, not SQL statements directly; because per-ingress work is source-bounded, Stage 6 can choose a conservative account-derived request ceiling. The repository default `10000` is **not** accepted as proof of safe live shared headroom.
11. **No accidental external work:** no control cron/scheduler; no model-selected external URL; no monitoring-triggered translation provider/Queue/R2/cleanup execution; optional Actions is off unless explicitly configured.
12. **Current external generic limits:** Cloudflare currently documents Workers Free at 100,000 requests/day, 10 ms CPU and 50 external subrequests/request, and Hyperdrive Free at 100,000 database statements/day with further over-limit operations failing. GitHub currently documents private-repository hosted runner use against included compute with additional usage billable after the included amount. These generic facts do not prove this account's plan or remaining headroom.

Same-class qualification:

- **No new P12 finding family.**
- P3-F01/F02 remain the existing published-schema/runtime bound mismatch.
- P4-F02 remains the existing finite-but-unaddressable Data Monitoring cap.
- P5-F01 remains the existing whole-manifest cap conflict with otherwise valid paged fixed sets.
- The rest of the finite bound/deadline/budget source surfaces produced no additional current-task defect.

Deferred evidence is explicit:

1. P13 must independently assess whether tests/fixtures genuinely prove each current bound and whether the local cost probes are sufficient/fresh; P12 does not use unrun tests as runtime proof.
2. P18 runtime/acceptance must prove the exact stable head under applicable repository/local gates; CPU/runtime timing is not source-proven here.
3. Stage 6 must verify actual Cloudflare/Neon/GitHub/OpenAI account state, remaining shared quota, spending/billing controls, deployed web-role deadlines/bindings and whether Actions can stay guaranteed $0; otherwise recovery remains disabled. **Информация не проверена.**
4. Live ordinary-operation non-use of Work/Codex allowance is an external ChatGPT account/product property, not repository evidence. **Информация не проверена.**

**P12 verdict:** review scope **CLOSED / overall whole-review HOLD**. All P12 source surfaces are exhausted. Internal limit incoherences are already represented by the existing fresh findings named above; external/account/runtime unknowns are isolated instead of being treated as PASS. P13 must not start until the next explicit Owner command.

## 7. Findings


### P10-F01 — CURRENT-TASK DEFECT — unexpected DB/schema/programming failures collapse into controlled unavailable

**Class:** current #399 repository defect with inherited same-class current-Stage reader blockers; not future groundwork and not Stage 6.

**Fact:** the new canonical control read boundary does not preserve unexpected database/schema/programming/configuration failures. `classifyReadFailure` returns `{ status: "unavailable", code: "canonical-reader-unavailable" }` for every exception that is not one of its explicitly enumerated domain/input/permission cases. Both initial canonical reads and result revalidation feed arbitrary thrown exceptions into that catch-all.

Confirmed same-class instances:

1. `canonical-reads.server.ts` can convert arbitrary programming exceptions, schema mismatch and unexpected PostgreSQL errors into a terminal model-facing controlled `unavailable` outcome.
2. `hyperdrive-private-visibility-queue.ts`, directly extended/consumed by #399, converts every non-forbidden error to `HiddenQueueUnavailableError`, including schema/programming errors.
3. Direct Owner monitor adapters consumed by the control registry explicitly classify schema/privilege/type SQLSTATEs as availability: Files (`42501/42P01/42703`), Localization (`42P01/42703/42501/42804`) and Integrations (`42P01/42703/42501`).
4. Neighboring adapters demonstrate the intended narrow pattern: explicit connection/storage/query-timeout or AccountState availability classes are converted, while unknown errors are rethrown.
5. The Overview composer's explicit per-source `source-incompatible` SAVEPOINT mechanism is a separate approved partial-coverage contract and is excluded from this finding.

**Impact:** a broken schema, programming/configuration defect or unexpected database state can be persisted/published to the model as an ordinary controlled dependency outage. That hides a repository/incompatibility failure, can cause the caller to treat a defect as transient availability, and violates the requirement that unexpected failures keep their unexpected-error semantics.

**Current-stage qualification:** DB-015 and current Super-admin SOT require narrow availability classification. #399 introduces the common catch-all and exposes the inherited broad readers through its control registry, so this must be resolved for the current channel rather than deferred to Stage 6.


### P3-F01 — CURRENT-TASK DEFECT — published input schemas are broader than protocol admission

**Class:** current #399 repository defect; not Stage-6 groundwork.

**Fact:** the model-facing JSON Schema does not describe the same accepted input set as the source validators used before transport/domain execution.

Confirmed same-class instances:

1. All 43 write descriptors share `writeStepInputSchema` with `targetIndex/stepIndex.maximum = Number.MAX_SAFE_INTEGER`, and `parseWriteStepInput` accepts those values; actual write admission requires both coordinates `< 100` in `isTopicFlagWriteRequest`, `PostgresOverviewRequests.command` and the connected MCP wrapper.
2. `write-tool-contract.test.ts` explicitly asserts that `targetIndex: Number.MAX_SAFE_INTEGER` is accepted, while fixture/runtime tests reject coordinate 100. The test therefore codifies the wrong public contract.
3. `prepareTaskInputSchema` structurally permits protocol-invalid mode/cardinality combinations that `isValidPrepareTaskInput` rejects, including `single` with more than one target/step and `compound` with fewer than two steps; per-target duplicate inspection IDs are also schema-admissible but rejected by protocol validation.
4. `inspect_set_help_solution_moderation` input schema independently allows `status="outdated"` with null reason and non-outdated states with a reason, while `isValidInspectionInput` rejects those combinations.
5. `inspect_resolve_measure_appeal` schema independently allows outcome/remedy/restrictions combinations that `isValidInspectionInput` rejects.

**Impact:** a client/model following tools/list can construct a schema-valid invocation that the same server deterministically rejects as invalid tool arguments before domain execution. The advertised contract is therefore not truthful enough to guide calls.

**Current-stage qualification:** these are repository protocol contracts already exposed by #399; no external Stage-6 activation is required to reproduce the mismatch.

### P3-F02 — CURRENT-TASK DEFECT — output schemas under-specify canonical identity/state invariants

**Class:** current #399 repository defect; not Stage-6 groundwork.

Confirmed same-class instances:

1. The common write output schema for all 43 operations forbids `changed` on non-committed states, but does **not** forbid committed-only `target`, version/revision/event/effect fields when `attemptedTarget` is absent. Thus a negative/pending object can be schema-valid while falsely carrying committed-effect identity. Runtime receipts do not emit that shape.
2. The same schema only applies the `target` prohibition when `attemptedTarget` is present. Its own descriptor text says a verified negative receipt identifies `attemptedTarget`, not a committed effect.
3. For multiple Forum/structure/move families, committed `changed=true` does not make `eventId` mandatory in the schema and `changed=false` does not forbid it, although canonical receipt validators/runtime tie event identity to a real change.
4. Inspection result schemas constrain `op` but publish `target.kind` as an arbitrary bounded string rather than the operation-specific canonical target kind.
5. Preparation/task-progress schemas advertise `targetIndex`, `stepIndex` and `totalTargets` up to `Number.MAX_SAFE_INTEGER`, although immutable manifests are bounded to at most 100 total steps/targets and executable coordinates are 0–99.

**Impact:** JSON Schema validation can accept a response that contradicts the protocol's own canonical target/effect/bounds semantics. Consequently the output schema cannot by itself guard model-facing truthfulness or catch a malformed server response.

**Current-stage qualification:** this is the repository's published tool contract; live external activation is irrelevant.

Результатов прошлой проверки не существует; findings выше получены только текущим P3 проходом.


### P4-F01 — CURRENT-TASK DEFECT — canonical read semantics are dropped from model-facing projections

**Class:** current #399 repository defect; not future groundwork and not Stage 6.

Confirmed same-class instances:

1. **`read_user_authorization` drops bound-Owner authority source.** The canonical authorization repository returns `authoritySource: "owner"` for the server-bound Owner and the canonical profile UI explicitly renders the Owner-effective-authority note from that field. The forum-control projection omits `authoritySource`, while still returning raw role/grants/overrides plus Owner-expanded effective permissions. The model therefore cannot distinguish permissions derived from the server-bound Owner source from permissions derived from ordinary stored authorization configuration. This violates the required raw-vs-effective/Owner-authority semantics of READ-012.
2. **`read_admin_history` drops canonical actor identity and stored reason.** `AdminHistoryEvent` contains `actorId` and optional `reason`; the canonical Admin History UI renders both. The control reader maps only `actorLabel` plus action/target/context and the projection has no `actorId` or `reason`. Labels are not stable unique actor identity, and reasons are material for visibility/measure History. The model-facing “ordinary Admin History” is therefore semantically incomplete.

**Impact:** the read channel can return a structurally valid response that omits facts required to interpret canonical authorization/History correctly. This is not merely display reduction: it can make the same current state appear to have a different authority source or lose the recorded explanation for an administrative action.

### P4-F02 — CURRENT-TASK DEFECT — Data Monitoring hard cap permanently hides required current state

**Class:** current #399 repository defect; not future groundwork and not Stage 6.

**Fact:** `read_monitor_data` feeds the complete `OwnerDataCurrent` object into the shared `flattenMonitors` 200-scalar cap and has no cursor/continuation.

The real fixed `data.application` monitor already exceeds that cap before traversal can reach the current values of `data.compatibility` or `data.retention`:

- 10 fixed application checks;
- 69 check-specific source fields;
- 93 scalar fields in the monitor's aggregated `values`;
- 119 scalar fields in its parallel `checks` representation;
- 218 visit scalars for that first monitor excluding its pre-reserved key/recording fields;
- 6 key/recording fields are pre-reserved across all three Data monitors;
- shared output limit = 200 measures.

The traversal therefore becomes partial while still inside `data.application`. Later monitor identities/recording qualifiers are pre-reserved, but their actual compatibility/retention current values are not reachable; `compiledExpectedMigration` / `deployedMigration: "unchecked"` are also later in the DTO. Because the tool accepts no cursor, the omitted current state cannot be retrieved by continuing the same read.

**Impact:** a tool explicitly required to expose Data Monitoring cannot actually provide the required compatibility/retention/unchecked state in a valid real source shape. Returning `coverage: "partial"` is truthful about truncation but does not make the missing required state obtainable. This violates READ-032 / the PLAN requirement to expose all realized Monitoring areas with honest current state.

Результатов прошлой проверки не существует; P4 findings получены только текущим first proper P4 pass.


### P5-F01 — CURRENT-TASK DEFECT — valid large fixed sets can pass page/operation bounds but cannot be retained as one immutable manifest

**Class:** current #399 repository defect; not future groundwork and not Stage 6.

**Fact:** the approved bulk contract says a large fixed set is shown in pages under one manifest, with size bounds applied to a page and an individual operation. The implementation does page the presentation and permits up to 100 total steps, but the completed `prepare_task` artifact is separately rejected when the **entire serialized manifest exceeds 262144 bytes**.

A current-v1 reachable example is 27 independent `append_complaint_note` inspections for 27 distinct Cases with valid 10000-character ASCII bodies:

1. every inspection body is within the canonical Complaint text limit;
2. every target is independently below the 52 KiB per-target preparation bound;
3. 27 distinct Cases are valid independent bulk targets and total steps remain below 100;
4. the body strings alone occupy 270000 UTF-8 bytes in the immutable manifest, before JSON/target/precondition metadata;
5. `completeOverview` therefore replaces the otherwise successful preparation with `conflict / artifact-too-large`, so no usable task artifact exists and paging cannot recover it.

The same class is reachable through other long valid per-operation arguments; the defect is the uncoupled whole-manifest cap, not this one operation.

**Impact:** an approved, finite, deduplicated current-v1 fixed set can satisfy every advertised individual/page bound yet cannot be prepared under the one-manifest model. This violates TASK-009 and PLAN §5's large-set paging contract.

### P5-F02 — CURRENT-TASK DEFECT — three create inspections publish a semantically false target kind/ID pair

**Class:** current #399 repository defect; not future groundwork and not Stage 6.

The model-facing inspection/prepared-task `target` is supposed to identify the exact intended subject before approval. Same-class census of all four creation operations found:

1. **`create_category`** publishes `{kind:"category", id:"ordinary-categories"}`. The ID is a collection sentinel, not a category ID. The write protocol itself correctly classifies the attempted subject as `category-collection`.
2. **`create_section`** publishes `{kind:"section", id:<parent categoryId>}`. The ID belongs to the parent category, not to a section. The write protocol correctly classifies the attempted subject as `category`.
3. **`create_custom_role`** publishes `{kind:"role", id:<slug>}`. The slug is not the not-yet-created role ID. The write protocol already distinguishes this intended subject as `role-slug`.
4. **`create_measure`** is the clean control: its inspection target is the existing user subject and the write attempted target is also `user`.

The incorrect target is retained in the immutable prepared step and shown to the model before confirmation; it is not merely a JSON-Schema looseness.

**Impact:** before approval the task can label a parent/selector as though it were the resource ID of the thing being created. That violates TASK-001/TASK-003 exact-target semantics and makes the confirmation description structurally misleading.

Результатов прошлой проверки не существует; P5 findings получены только текущим first proper P5 pass.




### P7-F01 — CURRENT-TASK DEFECT — execution progress/result loses canonical target identity before a verified receipt and for skipped steps

**Class:** current #399 repository runtime/result defect; not Stage-6 groundwork and not merely the P3 output-schema finding.

**Contract:** `PLAN.md` requires a write tool result to carry `op, target, status`, requires task results to be states **by targets and their steps**, and requires compound/bulk reporting to identify each target. Product scope likewise requires the Owner result to identify the target and bulk output to be per-target. Fresh requirement rows RES-013 and RES-024 encode that same current-scope requirement.

**Facts:**

1. The immutable preparation does contain canonical target identity in every public step: `publicStep(...).target`.
2. As soon as a task has any canonical command row, a new `read_task_status` request becomes a `task-progress-observation` instead of returning the prepared projection.
3. `taskProgress(...)` groups output by `targetIndex` only. Its step object contains `stepIndex`, `op`, status/code, optional `commandId`, optional verified-receipt `requestId`, and optional committed `changed`; it contains no `target {kind,id}`.
4. A missing later step after a stopped predecessor is emitted as `skipped/previous-step-failed` without a command row or receipt. Therefore it has neither target identity nor a step `requestId` that could be followed with `read_request_status`.
5. The direct write path has the same class of loss. `writeReply` emits target identity only when a verified receipt object is present. Pending/unpublished/outcome-unknown observations return only request/task/command/op/status/code. A same-target step rejected as `skipped` during `registerWrite` is rejected before its command row/attemptedTarget is created and also returns no target identity.
6. Consequently, after conversation context is lost — precisely when `read_task_status` is intended to recover the old result — a partial compound/bulk task can report target indices and statuses but cannot identify the actual target for skipped/non-receipt steps. A verified committed/negative step can recover its target through its receipt, but that does not repair skipped or non-published states.

**Impact:** the channel cannot always produce the required honest per-target partial/unknown/skipped report from authoritative retained state. Internal numeric coordinates are not product target identity.

**Same-class scope:** affects task-progress target groups and direct non-receipt write observations across all 43 operations; most visible for `pending`, `outcome-unknown` and `skipped`. Committed or published negative receipts already carry canonical `target` / `attemptedTarget` and are not defective in this class.

**Current-stage qualification:** the defect is entirely in #399 repository runtime/result projection and is reproducible without live ChatGPT/GitHub/Cloudflare activation. It is not a future-only hardening item.



### P13 qualification — tests/fixtures completeness and freshness

P13 completed on frozen #399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; both were rechecked unchanged immediately before closure.

Fresh inventory and method:

1. **33/33 changed test/fixture files** were audited. The changed corpus was read to actual EOF, including `tests/browser/forum-control/check.py` (2789 lines), `tests/database/forum-admin-history.test.ts` (2088 lines) and `tests/database/migrations.test.ts` (3903 lines).
2. **121/121 unchanged material reverse-consumer test files** from the fresh RC01–RC33 ledger were inventoried on the frozen #399 head. Each file was classified by the changed seam it consumes, its actual test cases/assertions, and whether the claimed domain behavior is backed by real PostgreSQL/behavioral execution or only mocks/fixtures.
3. Material shared seams are not supported only by mock success: Forum, Auth/session, Authorization, Measures, Complaints, Structure/Move, visibility, History and Monitoring all have independent real PostgreSQL or route-to-PostgreSQL consumers. Mock-heavy UI/action tests are supporting adapter evidence, not the sole domain evidence.
4. Manual inventories were checked separately: tool catalogs derive from registries rather than hand-entered 43/57/146 literals; browser tool discovery derives the actual connected catalog and requires exact positive-reader set equality; migration count is derived from the actual `drizzle/*.sql` files; the pinned MCP ListTools schema validates the protocol envelope but cannot prove Vico domain semantics; the static Project instructions are policy text, not behavioral proof.
5. No test/CI was executed in P13. P13 evaluates whether the tests are capable of proving the requirement; runtime PASS remains P18 after source closure.

Current requirement/evidence qualification:

| Requirement class | P13 result |
| --- | --- |
| VER-001 read-tool positive coverage | **Adequate structure**: browser derives all canonical readers from the actual catalog and requires exact equality with readers that completed successfully. Runtime evidence remains P18. |
| VER-002 closed registry / unknown executor negatives | **Adequate structure**: contract + connected MCP/browser reject unknown tools, malformed args and generic executor escape paths before domain execution. |
| VER-003/004 every write parity, CAS/no-op/stale/ABA/reserved/hidden | **Strong but not complete**: real PG parity exists across Forum/Help/Structure/Move/Account/Complaints, but P13-F01/F02 show stale or missing assertions for already-confirmed source defects. |
| VER-005 OAuth/delegation lifecycle | **Adequate local structure**: real disposable PG + Better Auth covers PKCE, exact Owner/resource/scope/source-session, refresh, revoke, sign-out, replacement and deactivation. Live Site/OAuth account behavior remains Stage 6. |
| VER-006 replay/loss/unknown | **Adequate structure**: store + browser exercise duplicate IDs, lost request/receipt ACK, commit ambiguity, status/recovery and retained receipts. |
| VER-007/008 compound/bulk | **Behavior covered, product identity gap remains**: success/stale/skipped/independent continuation is tested, but skipped/nonreceipt target identity is not asserted (P13-F02 / P7-F01). |
| VER-009 conversational explain→confirm / quoted data / other chat | **Stage-6 external gate**: repository contains static Project instructions only. They are not behavioral evidence that ChatGPT enforces the conversation boundary. Информация не проверена. |
| VER-010 local connected topology | **Broad local coverage with two explicit gaps**: real built test Worker + PG17 + Better Auth + loopback GitHub/OIDC is exercised, but the connected browser is one fail-fast scenario (P13-F03) and it directly mounts control ingress rather than exercising the production `createApplication(..., forumControl)` injection seam (P13-F04). |
| VER-011 migration/schema/runtime privileges | **Test design present**: migrations use real PG17 and dynamic migration inventory; production schema manifest/privilege runtime evidence remains later runtime gate. |
| VER-012 unchanged consumers | **121/121 inventoried** against fresh RC01–RC33; critical domain seams have independent behavioral/PG consumers. |
| VER-013 fixture-authored success | **Qualified**: synthetic default MCP/loopback GitHub fixtures are not accepted as domain-success proof; connected scenarios delegate to actual ingress/canonical readers/writers. |
| VER-014–016 final assembled cycle | **Not yet eligible**: source findings remain open; no CI/acceptance/independent PASS may run yet. |

**P13 verdict:** P13 scope is **CLOSED / whole-review HOLD**. The suite is broad and contains substantial real PostgreSQL/canonical coverage, but it is not currently a valid clean quality gate because four current test-layer findings remain. No correction handoff occurs before P16.

### P13-F01 — CURRENT-TASK TEST DEFECT — stale expectations explicitly bless known wrong behavior

**Class:** current #399 test/quality-gate defect. These expectations can remain green while the already-proven current implementation defect is present; none is Stage-6-only.

Fresh confirmed same-class instances:

1. `app/forum-control/write-tool-contract.test.ts` explicitly expects `parseWriteStepInput` to accept `targetIndex: Number.MAX_SAFE_INTEGER`; runtime execution requires coordinates below 100. The test therefore codifies P3-F01 instead of catching it.
2. `app/forum-control/stage-c-contract.test.ts` builds canonical Admin History with a stored reason and then expects the model projection without `reason`/stable actor identity. This codifies the P4-F01 semantic loss.
3. The same Stage-C contract test expects an arbitrary `Error("Private storage fault")` to become `unavailable / canonical-reader-unavailable`. That codifies the catch-all masking class already proven by P10-F01.
4. `tests/database/forum-control-stage-i.test.ts` deliberately expects an otherwise structurally valid aggregate manifest above 262144 bytes to become `conflict / artifact-too-large`. It therefore freezes the whole-manifest cutoff that P5-F01 proves violates the approved paged fixed-set contract.

**Impact:** a green test run would affirm the wrong behavior for these current requirements. Source correction alone without updating the expectations would make the suite fail for the right implementation.

### P13-F02 — CURRENT-TASK TEST DEFECT — mandatory semantic assertions are absent for known current defects

**Class:** current #399 test/quality-gate defect. This is not duplication of the source findings: the defect here is that the current suite cannot fail when those semantic invariants are violated.

Fresh confirmed gaps:

1. **P3-F02 output truthfulness:** schemas are validated extensively, but there are no negative schema assertions requiring non-committed states to reject committed-only identity/effect fields, tying `eventId` to real changes, constraining inspection target kind per operation, or constraining task coordinates to runtime bounds.
2. **P4-F01 Owner/History semantics:** model-facing authorization tests do not require `authoritySource:"owner"`; Admin History tests do not require canonical `actorId` and `reason`.
3. **P4-F02 Data addressability:** the crowded Data test accepts `200` measures + partial coverage and only checks reserved later monitor key/recording metadata. It never requires actual `data.compatibility` / `data.retention` current values to remain retrievable.
4. **P5-F02 confirmation target identity:** create-category/create-section/create-custom-role tests prove later canonical write effects but do not assert the exact pre-confirmation inspection/prepared-task target kind+ID. The three false target pairs can therefore pass.
5. **P7-F01 skipped/nonreceipt target identity:** database/browser compound and bulk tests assert coordinates, op, status, command/receipt outcome and continuation, but never require canonical target identity for skipped, pending or outcome-unknown/nonreceipt steps. `forum-admin-history.test.ts` specifically proves the skipped row by coordinates while leaving the missing product target invisible.

**Impact:** even after the source fixes, the suite needs assertions that fail on regression of these exact current contracts; otherwise a future recurrence can be green.

### P13-F03 — CURRENT-TASK TEST QUALITY DEFECT — connected acceptance is one monolithic fail-fast scenario

**Class:** current #399 quality-gate defect, not a product-runtime defect.

`tests/browser/forum-control/check.py` places the connected OAuth/GitHub/read/write/bulk/recovery/budget/monitoring scenarios in one sequential `run()`. A failed assertion exits the scenario and prevents every independent later case from executing; the outer handler replaces details with one generic failure. A full successful run does prove that all preceding and later cases executed, but a failed run cannot provide a complete defect census and can force serial discover-fix-rerun discovery.

**Impact:** this directly conflicts with the current full-review goal of not revealing independent defects one at a time. P18 must not treat an early failed run as evidence about unexecuted later scenarios.

### P13-F04 — CURRENT-TASK TEST COVERAGE DEFECT — local connected acceptance bypasses the changed production application-injection seam

**Class:** current repository test gap; production activation itself remains Stage 6.

Exact #399 `workers/app.ts` now accepts optional `createApplication(..., forumControl?: OverviewIngress)` and delegates `/api/forum-control/*` to that injected ingress, while default production composition intentionally supplies none and returns private/no-store 404. The connected browser fixture instead intercepts Forum-control paths in its own test Worker and calls `createOverviewIngress` directly; `workers/app.test.ts` has no assertion for the optional injected route.

Therefore local connected acceptance proves the ingress implementation but not the one changed production composition seam that will mount it. This seam can be unit-tested without activating external Stage-6 resources.

**Stage qualification:** the missing unit/route evidence is current #399 test coverage. Real secrets/bindings/deploy/live routing remain Stage-6 external evidence and are not requested as a repository correction here.

### P13 external/evidence limits

1. Static `tests/fixtures/forum-control-project-instructions.md` is not proof that live ChatGPT honors explain→separate-confirm, ignores quoted/forum/GitHub instructions as authority, or prevents confirmation transfer across chats. Stage 6 must prove that behavior. **Информация не проверена.**
2. Local loopback GitHub/OIDC and test-only Worker topology are deterministic acceptance fixtures; they do not prove actual GitHub account quota/billing, Cloudflare deployment, OpenAI Site permission cards, Work/Codex allowance behavior, or live account settings. **Информация не проверена.**
3. Because no test was executed in P13, no test is marked runtime PASS here. P18 owns execution only after P0–P17 source/correction gates permit it.


### P14 qualification — workflows, build, CI/acceptance applicability

P14 completed on frozen #399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`, current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; both were rechecked unchanged immediately before recording.

Fresh workflow census:

1. **37/37** files under `.github/workflows/` were classified from current #399 source.
2. Current #399 changed-path set remains **128 paths**. GitHub's current documented `pull_request.paths` semantics were applied to that set: at least one matching changed path makes a filtered workflow applicable.
3. Finite P18 repository/local runtime set is **22 workflow gates**: `ci.yml` plus **21** path-applicable connected/browser acceptance workflows.
4. `manual-pr-test-controls.yml` is a controller, not a test gate: it creates/consumes the one-shot `run:ci` / `run:acceptance` labels and does not itself prove product behavior.
5. **14 workflows are not P18 gates**: the unrelated Codex service-channel bridge, the Stage-6-only/inert Forum-control recovery template, 11 production/deploy/database credential/runtime workflows, and the push-only UI preview Pages workflow. None may be treated as required current PR evidence or dispatched as part of P14/P18 without its separate authorization.
6. No workflow was executed in P14.

Current GitHub semantics relevant to exact-head evidence were freshly checked against official GitHub documentation:

- ordinary `pull_request` has `GITHUB_SHA`/default checkout on `refs/pull/<n>/merge`, i.e. the generated PR merge commit; exact PR-head testing requires explicit `github.event.pull_request.head.sha`;
- `workflow_dispatch` requires the workflow to exist on the default branch and may then target another branch/tag; its event SHA is the selected ref tip;
- pull-request `paths` evaluates the PR changed paths and runs when at least one positive path pattern matches.

These platform facts are mutable external behavior and must be rechecked if GitHub changes them before P18.

#### P18 finite runtime-gate matrix

| Gate | Why applicable to #399 / what it proves | Exact-head route for P18 | Local prerequisites | Does **not** prove |
| --- | --- | --- | --- | --- |
| **CI** (`ci.yml`) | Unfiltered labeled PR gate. Frozen install; migration-history/privilege/schema/workflow contract tests; lint; typecheck; unit/route tests; build; UI-preview build; Drizzle metadata/parity; disposable PG17 DB suite; schema/ACL probes; built-Worker local smokes. | **workflow_dispatch on existing main workflow** with `pr_number=399`, expected `head_sha=da234a...`, `base_ref=main`; workflow itself re-resolves the open PR and explicitly checks out the expected PR head. | pnpm lock, Node from `.node-version`, PG17 service for database job, local Hyperdrive overrides. | Browser/ChatGPT conversational policy, live GitHub private inbox/App, production Neon/Hyperdrive/OAuth/Cloudflare resources. |
| **AP10 isolated browser** | #399 touches auth/authorization/forum/schema/Worker seams. Four jobs cover AP10, Admin History/self-revoke, Settings SET02/03/05/06 and SET04. | **workflow_dispatch ref `feature/chatgpt-forum-control`**, after immediate head recheck; verify run head SHA equals frozen #399 head. | PG17, synthetic local Owner/config, Chromium. | Production Owner binding or deployed OAuth. |
| **AUTH-02b** | Broad `app/auth/**`, `db/**`, `drizzle/**`, Worker changes. Email-verification Worker acceptance. | **run:acceptance label**; workflow explicitly checks out `github.event.pull_request.head.sha`. | PG17, fake local mailbox, test-only auth Worker entry, Playwright. | Real mail provider/DNS/delivery. |
| **AUTH-05** | Same broad auth/db/drizzle applicability. Anti-abuse/auth Worker acceptance. | **run:acceptance label**; explicit PR-head checkout. | PG17, fake local mailbox, test-only auth Worker entry, Playwright. | Real anti-bot/provider/edge configuration. |
| **Forum-control browser** | New workflow itself plus `app/forum-control/**`, auth, DB, migrations, fixtures, package/lock. Exercises local OAuth/MCP/private-GitHub loopback, Better Auth and canonical readers/writers through built test Worker. | **run:acceptance label**; explicit PR-head checkout. The workflow is added by #399, so pre-merge `workflow_dispatch` is unavailable because it does not yet exist on default branch. | PG17, generated local secrets, pinned Python Playwright/jsonschema, test-only Forum-control Worker entry. | Live ChatGPT explain→confirm, production `createApplication(..., forumControl)` injection seam (P13-F04), deployed GitHub/Cloudflare/OAuth; one failure also masks later cases inside its monolithic scenario (P13-F03). |
| **Forum structure F5/F6** | Changed Forum/structure/Move DB seams. UI/grants/visibility/receipts/local-R2 connected matrix. | **run:acceptance label**; explicit PR-head checkout plus internal `git rev-parse HEAD == IMPLEMENTATION_SHA` assertion. | PG17, synthetic Owner, local R2 fixture, Chromium. | Real production R2/Owner binding. |
| **Personal filters** | Forum DB/schema/migrations changed. Mute/Block connected acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, built Worker, Chromium. | Deployed runtime. |
| **SA01** | Auth/schema/Worker changes. Owner System/Event-log acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | Real Owner binding/deployed monitoring. |
| **SA03** | Auth/Owner-profile/measures/schema/Worker changes. Unified-profile acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | Real Owner binding. |
| **SA04-J12** | Auth/Forum/Worker changes. AccountState lifecycle acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, disposable auth, Chromium. | Production auth/OAuth. |
| **SA04-K5 attachments** | Forum/Worker changes. Attachment Worker + local R2 acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, local R2, test attachment Worker entry, Chromium. | Production R2/bucket configuration. |
| **SA04-L3 authorization** | Authorization/Hyperdrive/Worker changes. Owner authz and 401/503/500 behavior. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | Deployed Owner/DB role state. |
| **SA04-M2 measures** | Auth/measures/Worker changes. AP10 command/late-denial/error acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | Production Owner/auth state. |
| **SA04-N complaints** | Complaints/Worker changes. Complaint command/error acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, disposable Better Auth, Chromium. | Real external storage/deployment. |
| **SA04-S completion** | Auth/Forum/registration/Worker changes. Whole AccountState/generation composition. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | External providers. |
| **SA05** | Auth/Owner lifecycle/profile/Worker changes. Owner deactivation/session/local-R2 matrix. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, local R2, Chromium. | Deployed Owner/R2. |
| **SA06** | Owner/auth/schema/Worker changes. Native monitoring acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | Production monitoring sources/runtime state. |
| **SA07** | Runtime privilege scripts plus auth/Forum/Owner/Worker changes. Background/Localization/Files/Data/Integrations/local-R2 acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, local R2, Chromium. | Real providers/Queues/R2/production integrations. |
| **SA08** | Same shared Owner/runtime seams. Whole Overview/filter/partial-availability/viewer-isolation acceptance. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, synthetic Owner, Chromium. | Stage-6 Infrastructure placeholder resolution/deployed topology. |
| **Topic Bookmarks** | Forum DB/schema/migrations changed. Connected Bookmarks behavior. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, built Worker, Chromium. | Deployed runtime. |
| **Topic title** | Forum DB/migrations changed. Own-title connected behavior. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, built Worker, Chromium. | Deployed runtime. |
| **Topic Watch** | Forum DB/migrations changed. Watch connected behavior. | **workflow_dispatch ref feature branch**, verify run head SHA. | PG17, built Worker, Chromium. | Deployed runtime. |

The four acceptance workflows that are exact-head-safe directly under the one `run:acceptance` label are AUTH-02b, AUTH-05, Forum-control and Forum-structure F5/F6. The other 17 applicable acceptance workflows currently default-checkout the PR merge ref under a label and therefore require the exact-head dispatch route above if they are to count as AGENTS exact-head evidence.

#### Changed workflow/build/runtime-gate source

1. `.github/workflows/forum-control-browser.yml` is added by #399. It uses PG17, frozen install, local generated credentials, a test-only Worker entry and explicit PR-head checkout. It intentionally does not upload logs/DB/token-bearing artifacts.
2. `.github/workflows/forum-control-recovery.yml` is an **inert Stage-6 template**, `workflow_dispatch` only, guarded by private repository + `FORUM_CONTROL_RECOVERY_ENABLED`; it has no checkout/forum credentials and only `issues:read` + `id-token:write` at the recovery job. It is not a P18 gate and must not be activated during current review.
3. `.github/production-schema-manifest.json` targets `0085_forum_control_reserve_budget`; current Drizzle journal also ends at `0085`. The manifest includes the Forum-control/OAuth tables. CI database verification compares the clean PG17 schema to this manifest.
4. `.github/scripts/runtime-privileges.mjs` adds the Forum-control/OAuth tables to the web runtime capability contract. `verify-runtime-privilege-probes.mjs` requires disposable `*_test` PostgreSQL 17, creates isolated roles, performs positive relation/lock probes and negative cross-domain/DDL/delete/registration probes, then cleans them up. This is repository/local ACL evidence, not production ACL evidence.
5. `package.json` and `pnpm-lock.yaml` pin `@better-auth/oauth-provider` at 1.7.7; all relevant workflows install with `--frozen-lockfile`. Node is pinned at 24.21.0.
6. `pnpm typecheck` covers both node and Cloudflare project references; #399 extends those references to the Forum-control source/fixtures/test Worker. The main CI therefore includes the new TypeScript surfaces.
7. Production `wrangler.jsonc` remains on `./workers/app.ts`. The current default application composition still leaves Forum-control ingress disabled; the local Forum-control browser workflow rewrites `wrangler.main` to a test-only entry, so P13-F04 remains a real coverage gap rather than being closed by P14.

#### P14-F01 — EXTERNAL CURRENT-STAGE PROCESS DEFECT — primary label gates are not exact-head evidence for CI + 17 applicable acceptance workflows

**Class:** current review/process defect outside #399 product implementation; not Stage-6 groundwork. It does **not** require changing #399 to continue because a bounded exact-head fallback exists.

Facts:

1. Current `AGENTS.md` requires final review/check evidence on the same stable exact implementation head.
2. GitHub's current official `pull_request` semantics set the event ref/SHA to the generated PR merge branch/commit; default `actions/checkout` therefore checks out the merged result, not the PR head.
3. `ci.yml` under `run:ci` uses default pull-request checkout in both jobs. A green label-triggered CI run therefore does not by itself prove exact #399 head `da234a...`.
4. 17 of the 21 applicable acceptance workflows have the same default-checkout behavior under `run:acceptance`. Several store `IMPLEMENTATION_SHA=github.event.pull_request.head.sha`, but they neither checkout nor assert that SHA; naming the head does not change the executed code.
5. Four applicable acceptance workflows are clean controls: AUTH-02b, AUTH-05, Forum-control and Forum-structure F5/F6 explicitly checkout the PR head (F5/F6 also asserts it).
6. Exact-head fallback is available without a product-code mutation:
   - `ci.yml` already has a dispatch mode that re-resolves #399, checks expected head/base and explicitly checks out that head;
   - the 17 older acceptance workflows already exist on the default branch and may be dispatched against `feature/chatgpt-forum-control`; P18 must recheck the branch tip immediately before dispatch and accept a run only if its recorded head SHA is the frozen #399 head;
   - the new Forum-control workflow cannot be dispatched pre-merge because it is not yet on the default branch, but its label path explicitly checks out the head and is exact-head-safe.

**Impact:** the normal one-label process cannot be treated as sufficient exact-head evidence. P18 needs a mixed exact-head route. Adding `run:acceptance` for the new Forum-control gate will also launch the other path-applicable acceptance workflows; merge-ref results from those 17 must not be misclassified as exact-head evidence. Any additional GitHub Actions compute/account overage state is external mutable account data: **Информация не проверена.**

**Qualification:** this is not a #399 domain/product correction and therefore is not assigned to the implementation author. P16 must carry it as an external current-stage process finding and preserve the exact-head P18 route unless the workflow process itself is corrected separately.

#### Runtime failure interpretation

A red P18 workflow is not automatically a product defect. It must first be classified from source/log evidence as one of: implementation defect, stale/incorrect test or fixture, workflow/environment defect, external platform incident, or unrelated current-main interaction. No unchanged-head rerun or code change is justified until the failure class is established. This follows the current AGENTS rule and is especially important because P13 already identified stale expectations and a fail-fast connected scenario.

#### P14 external limits

1. P14 did not run GitHub Actions, PostgreSQL, Chromium, Workers or any production workflow. No runtime PASS is claimed.
2. Production migrations/ACL, actual Neon/Hyperdrive, Google OAuth, real Owner binding, Cloudflare deployment, private GitHub App/inbox/webhook and live ChatGPT Project integration remain Stage 6/external. **Информация не проверена.**
3. The account-level GitHub Actions included-compute/overage state needed to guarantee a zero-cost future acceptance wave is not available from repository source. **Информация не проверена.**

**P14 verdict:** **CLOSED / whole-review HOLD.** The exact P18 repository/local runtime matrix is finite and source-qualified, with one non-blocking current-stage process finding P14-F01. No CI or acceptance was executed. P15 is not started.


## 7A. P15 whole-feature seam / current-main / finite-ledger closure

P15 completed on frozen #399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` and current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Both refs were rechecked unchanged immediately before closure. P15 uses only this fresh P0–P14 review as evidence; excluded historical reviews/findings were not reopened.

### P15 finite closure

1. **128/128 changed paths** were fetched from the frozen exact head and re-read to actual EOF in P15, including the large schema manifest, all seven new Drizzle snapshots, lockfile, shared DB repositories, full connected browser script and all changed tests/fixtures.
2. **337/337 atomic requirements** now have a finite disposition: source-closed, attached to a current fresh finding, explicit P18 runtime gate, explicit Stage-6 external gate, or closed exclusion. No requirement row remains `UNVERIFIED`.
3. **RC01–RC33 = 33/33 CLOSED.** P15 re-read **46/46 unchanged non-test code/workflow reverse consumers** on current main. P13 had already fresh-inventoried **121/121 material unchanged test consumers**. No new consumer/API drift was found.
4. **FC01–FC19 = 19/19 cross-boundary-disposition CLOSED.** Existing defects remain attached to the affected chains below; closure means no chain is unexamined.
5. **Current-main drift is finite and process-only:** merge-base `c49897181388b4a78f8e8248dc6508551df576c4` → current main is 37 commits changing only `AGENTS.md` and `AGENT_LOGIC_ERRORS.md`. No production, test, schema, dependency or workflow code drift can invalidate the source/reverse-consumer closure.
6. P15 created **0 new current-task finding classes, 0 new external-current-Stage blockers and 0 future-only correction findings**. Existing fresh P3–P14 findings remain open for aggregate P16 qualification.

### 13/13 cross-boundary seam matrix

| Seam | P15 disposition | Evidence / attached finding |
| --- | --- | --- |
| S01 Project policy ↔ tool contract | CLOSED/HOLD | Static Project policy, tool descriptions and coordinate-only write schema agree on inspect/explain/separate-confirm/immutable dispatch; exact pre-confirmation target semantics remain affected by **P5-F02**. Live ChatGPT conversational enforcement remains explicit Stage-6 evidence. |
| S02 OAuth ↔ Worker ingress | CLOSED/HOLD | Conditional OAuth/control composition is server-owned and default production composition stays private/no-store 404. Local harness separately enables OAuth+ingress. **P13-F04** remains the current repository test gap for the optional `createApplication(..., forumControl)` mounting seam; live activation is Stage 6. |
| S03 ingress ↔ request store ↔ GitHub envelope | CLOSED-CLEAN | Durable row/ref is created before external GitHub work; GitHub carries only canonical `version/kind/ref/requestId`; args/actor/permissions remain server-side. |
| S04 webhook ↔ registered request ↔ execution claim | CLOSED-CLEAN | Raw-HMAC/numeric identity verification resolves only an existing exact ref; accept is durable before execution; one conditional `started_at` claim is the sole executor transition. |
| S05 read registry ↔ canonical reader ↔ projection | CLOSED/HOLD | 57/57 reader chains are mapped. **P4-F01**, **P4-F02** and **P10-F01** remain the fresh semantic/addressability/error-classification defects; **P3-F02** remains the model-facing output-schema truthfulness defect. |
| S06 inspection ↔ prepared task ↔ write tool | CLOSED/HOLD | 43/43 operations bind immutable inspected facts to a digest and coordinate-only write call. **P3-F01/F02**, **P5-F01** and **P5-F02** remain the fresh schema/capacity/target-identity defects. |
| S07 causal preparation ↔ native writer | CLOSED-CLEAN | Family reducers advance only verified own-task effects; execution re-reads manifest and repeats fresh native preparation/admission under canonical locks. |
| S08 native writer ↔ History/notification ↔ receipt | CLOSED-CLEAN | All 43 writes converge on canonical writers. Domain effect + mandatory native History/event/notification + control receipt share the same transaction; external receipt publication occurs after commit. |
| S09 task progress ↔ status/rebind/recovery | CLOSED/HOLD | Status/rebind/recovery cannot create a new effect and recheck live authority; **P7-F01** remains the canonical target-identity loss for skipped/non-receipt progress states, with **P3-F02** covering the schema side. |
| S10 webhook ↔ optional Actions recovery | CLOSED-CLEAN / STAGE6-GATE | Recovery is absent by default, requires prior exact App comment + reservation + OIDC + unstarted durable row and converges on the same single claim. Live Vico App/OIDC configuration remains Stage 6. |
| S11 schema ↔ migrations ↔ runtime privileges | SOURCE-CLOSED / P18+STAGE6 | 0079–0085 SQL, journal, snapshots, `db/schema.ts`, structural manifest and runtime capability split are coherent. Disposable PG17/privilege runtime remains P18; production schema/ACL/deploy remains Stage 6. **P10-D01** is documentation drift only. |
| S12 fixture/router ↔ production composition | CLOSED/HOLD | Fixture authority is bounded and connected positives reach canonical ingress/domain paths, but **P13-F03** monolithic fail-fast and **P13-F04** production application-injection coverage gap remain. P14 exact-head process issue stays **P14-F01**. |
| S13 feature head ↔ current main | CLOSED-CLEAN | 37 current-main commits since merge-base touch only the two process files; no implementation/test/schema/workflow drift. |

### FC01–FC19 disposition overlay

- **Clean source chains:** FC01, FC07, FC08, FC11, FC12, FC13, FC14, FC19.
- **Source-clean with external/runtime gate only:** FC02, FC15, FC16, FC17.
- **Closed with existing fresh findings attached:** FC03 (P4-F01/F02, P10-F01), FC04/FC05/FC06 (P3-F01/F02, P5-F01/F02 as applicable), FC09/FC10 (P7-F01 plus related schema finding), FC18 (P13-F03/F04 and P14-F01 runtime-process constraint).
- No chain is left unreviewed; these attachments are inputs to P16, not correction handoffs.

### P15 verdict

**P15 = CLOSED / whole-review HOLD.** Coverage completeness is now finite and explicit: 128/128 changed paths, 337/337 requirement dispositions, 33/33 reverse-consumer groups, 19/19 functional chains and 13/13 cross-boundary seams. The open fresh findings are unchanged from P3–P14. No correction package, independent review, CI or acceptance is authorized before P16.

## 7B. P16 aggregate qualification / finding freeze

P16 completed on frozen #399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f` and current main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`. Both refs were rechecked unchanged before qualification. Current `AGENTS.md`, service `RULES.md/TASK.md/PLAN.md/DECISIONS.md`, `PROJECT.md`, `PROJECT_STATE.md`, `ROADMAP.md`, approved product scope/user journey and fresh P3–P15 evidence were used. Historical review/finding/correction verdicts were not used as evidence.

### Aggregate freeze

- **12 current-task finding IDs**: P3-F01, P3-F02, P4-F01, P4-F02, P5-F01, P5-F02, P7-F01, P10-F01, P13-F01, P13-F02, P13-F03, P13-F04.
- Of those, **8 are product/runtime root defects**: P3-F01/F02, P4-F01/F02, P5-F01/F02, P7-F01, P10-F01.
- **P13-F01/F02 are current test-layer companions**, not new product roots: stale expectations and missing assertions would otherwise allow the eight source/runtime classes to regress or make a correct source fix fail for the wrong expectation.
- **P13-F03/F04 are independent current quality/coverage defects** in the #399 acceptance/test surface.
- **P14-F01 is one external current-stage process constraint**, not a #399 correction: the ordinary label route is not exact-head evidence for CI + 17 acceptance workflows, but an exact-head P18 route already exists.
- **Future/Stage-6 correction findings: 0.** Live Site/Project/OAuth/account-permission/deployed GitHub/Cloudflare/DB state remains explicit external Stage-6 evidence, not a repository correction.
- **P10-D01 is documentation drift**, not a #399 implementation finding; transaction-level advisory-lock usage remains valid under the current reviewed platform behavior.

### Per-finding qualification

| Finding | P16 class | Final qualification |
| --- | --- | --- |
| P3-F01 | product/protocol | **CURRENT-TASK / CORRECT** — model-facing input schemas admit shapes/coordinates that current runtime deterministically rejects. The defect is reproducible entirely in #399 and contradicts the closed-tool contract. |
| P3-F02 | product/protocol | **CURRENT-TASK / CORRECT** — output schemas admit impossible/misleading identity/effect/bound states. Runtime currently emits narrower states, so this is schema truthfulness rather than P7 runtime identity. |
| P4-F01 | product/read projection | **CURRENT-TASK / CORRECT** — `authoritySource` exists in the native authorization result but the closed `read_user_authorization` projection omits it; `read_admin_history` projection independently omits native stable `actorId` and stored `reason`. These are required protected semantics, not Stage-6 data. |
| P4-F02 | product/read addressability | **CURRENT-TASK / CORRECT** — current Super-admin SOT explicitly names real `data.application`, `data.compatibility`, `data.retention` state and unchecked/coverage boundaries. The generic 200-scalar flattening limit has no continuation and can make required later current state permanently unreachable. |
| P5-F01 | product/task preparation | **CURRENT-TASK / CORRECT** — a valid fixed set can satisfy advertised per-operation/page/count bounds yet fail solely on the uncoupled whole-manifest artifact cap. This contradicts the accepted one-manifest paged fixed-set contract. |
| P5-F02 | product/pre-confirmation identity | **CURRENT-TASK / CORRECT** — create Category/Section/Role inspections label collection/parent/slug selectors as if they were IDs of resources that do not yet exist. The write protocol itself already has the correct intended-subject kinds. |
| P7-F01 | product/runtime result | **CURRENT-TASK / CORRECT** — pending/outcome-unknown/skipped progress can lose canonical target identity, so retained status cannot always produce required per-target reporting after conversational context is absent. Distinct from P3-F02 schema looseness. |
| P10-F01 | product/error semantics | **CURRENT-TASK / CORRECT** — common and directly consumed adapters convert unexpected schema/programming/configuration/DB classes into controlled availability. Current repository SOT requires narrow availability and unexpected-error semantics. |
| P13-F01 | test freshness | **CURRENT-TASK / CORRECT** — current tests explicitly bless P3-F01/P4-F01/P5-F01/P10-F01 behavior; source corrections without expectation correction would fail for the correct implementation. |
| P13-F02 | test semantic coverage | **CURRENT-TASK / CORRECT** — current tests omit regression assertions for P3-F02/P4-F01/P4-F02/P5-F02/P7-F01. It is a quality-gate defect, not another product root. |
| P13-F03 | acceptance quality | **CURRENT-TASK / CORRECT** — the new connected acceptance is one monolithic fail-fast scenario. A first independent failure prevents unrelated later scenarios from producing evidence, exactly the serial-discovery class the fresh P13 review is required to detect. A green full run remains meaningful; the defect is incomplete failure census, not product runtime behavior. |
| P13-F04 | test topology coverage | **CURRENT-TASK / CORRECT** — #399 changes `createApplication(..., forumControl)`, but local connected acceptance bypasses that branch and no unit/route test exercises the injected application route. This is locally testable now; live activation remains Stage 6. |
| P14-F01 | review/process | **EXTERNAL CURRENT-STAGE / NO #399 CORRECTION** — exact-head evidence is mandatory, but the established mixed dispatch/head-safe route satisfies that gate without changing implementation. Preserve the constraint for P18. |

### Root/companion and contradiction check

1. P3-F02 vs P5-F02 are not duplicates: P3-F02 is what schemas permit; P5-F02 is what preparation actually publishes.
2. P3-F02 vs P7-F01 are not duplicates: P3-F02 is model-facing schema truthfulness; P7-F01 is retained runtime result identity loss.
3. P13-F01/F02 do not increase the product-root count. They remain separate current-task finding IDs because test freshness/ability-to-fail is itself part of the current repository quality gate.
4. P13-F03 is not evidence that a green run is invalid. Its defect is masking independent later failures on a red run and thereby forcing serial runtime discovery.
5. P13-F04 is not Stage-6 deployment work: the optional application-injection branch can be tested with a local supplied ingress while default production remains disabled.
6. P14-F01 does not justify changing 17 workflows now because an exact-head route already exists; correcting workflow convenience would add scope without being necessary to complete #399.
7. P10-D01 does not invalidate #399 transaction locking; it remains documentation closeout.
8. No finding requires User AI/Admin AI work, new domain capability, production secrets, deployed migration, external provider activation or another Stage-6 action.

### Final same-class census

The fresh P3–P15 censuses were cross-checked as one system after P15 closed all 128 paths, 33 reverse-consumer groups, 19 functional chains and 13 cross-boundary seams. P16 found **no additional root class** and no hidden future-only item masquerading as a current defect. The aggregate correction therefore stays bounded to the 12 current-task finding IDs above.

### P16 output

One indivisible correction package is frozen at **`stages/FULL-WHOLE-PR-CORRECTION-1.md`** and assigned to Лена under D-22. It requires one stable author handoff and a same-class/blast-radius self-check; it explicitly excludes P14-F01, P10-D01 and Stage-6 external work.

**P16 = CLOSED / whole-review HOLD.** P17 starts only after the correction author returns one stable exact #399 head. Independent review, CI and acceptance remain blocked.

## 8. Closure rule

Whole-source review нельзя назвать завершённым, пока:

- changed paths ≠ 128/128 CLOSED;
- requirement ledger не CLOSED;
- functional-chain ledger не CLOSED;
- material reverse-consumer ledger не CLOSED;
- P0–P16 не CLOSED.

CI/acceptance не могут закрыть эти source-ledgers.

Если позднее обнаружится, что обязательный scope этой полной проверки был пропущен и вывод о полноте был преждевременным, такой review недостоверен и должен быть начат заново с P0.
