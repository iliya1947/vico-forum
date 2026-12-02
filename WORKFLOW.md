Этот файл хранит текущее оперативное состояние задачи и следующий переход.

# Workflow

## Активный этап

**Stage I #417 — coordinator PASS.** Stable exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`, accepted H/base unchanged. I-F01…I-F09 closed. Main CI `46957673938` — SUCCESS; all 12 path-applicable sibling acceptance workflows — SUCCESS; Forum-control `46957682207` failed once during a non-reproduced local verification interruption, then the targeted same-head rerun job `143742974312` — SUCCESS with all Stage-I markers and final session termination. [Correction](stages/I/CORRECTION.md) · [Review](stages/I/REVIEW.md).

## Назначение

- Координатор — Мира.
- Автор принятого технического плана — Лёва.
- Stage B завершила Лена (GPT-6.2); coordinator checkpoint — PASS.
- Stage C реализовал Лёва; coordinator checkpoint Миры — PASS.
- Stage A / финально собираемый первый PR — #399, ветка `feature/chatgpt-forum-control`.
- Stage B implementation PR — #402, ветка `feature/chatgpt-forum-control-stage-b`, base `feature/chatgpt-forum-control`.
- Stage C implementation PR — #405, ветка `feature/chatgpt-forum-control-stage-c`, base `feature/chatgpt-forum-control-stage-b`.
- Stage D implementation PR — #407, ветка `feature/chatgpt-forum-control-stage-d`, base `feature/chatgpt-forum-control-stage-c`; coordinator PASS на `28aba9411c47839258048fad5cec0ec25027ceed`.
- Stage E implementation PR — #408, ветка `feature/chatgpt-forum-control-stage-e`, base `feature/chatgpt-forum-control-stage-d`; coordinator PASS на `fe951abdf97ac5b55fee0f9c0acc8ecf8037219f`.
- Stage F implementation PR — #409, ветка `feature/chatgpt-forum-control-stage-f`, base `feature/chatgpt-forum-control-stage-e`; coordinator PASS на `e0a022f7acd07aeefc3d632a135e530fa32b4b11`.
- Stage G implementation PR — #411, ветка `feature/chatgpt-forum-control-stage-g`, base `feature/chatgpt-forum-control-stage-f`; setup head `adcb94ac63a9554425822c4e10bda9fb6e6f01a7`.
- Исходную реализацию Stage G выполнил Лёва; handoff exact head `85981e283e268b3ac3622a259ea28136e7fc540a`.
- Coordinator checkpoint G — **PASS** on `0fb128d554cd22b95ef0f33f71f1a162f4030c97`: exhaustive source review clean; CI `46720509588` SUCCESS; Forum-control acceptance `46720508680` SUCCESS; all 10 sibling connected/regression acceptance SUCCESS. G-F01–G-F13 closed.
- Stage H implementation PR — #415, ветка `feature/chatgpt-forum-control-stage-h`, base `feature/chatgpt-forum-control-stage-g`; author handoff head `98b97bf8cb3b9d659f15ce9f72f9e90bf469c36c`.
- Исходную реализацию Stage H выполнил Лёва, correction — Лена; coordinator PASS H на `e959a7a1c6a97ac24cbb9c11e0159d1445244bb9`.
- Stage I — #417, `feature/chatgpt-forum-control-stage-i`, base H; автор Лёва; coordinator PASS на `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`.
- Служебный PR — #400, ветка `service/chatgpt-forum-control`.

## Состояние

1. Product contract согласован; новый `PLAN.md` прошёл полную проверку Миры: PASS. [Проверка](research/plan-review-mira.md)
2. F-01 закрыт: каждый MCP tool самостоятельно проводит запрос через собственный server/GitHub path и не зависит от другого plugin/connector.
3. Delivery mode — stacked A → I по этапам принятого `PLAN.md`; первый implementation PR — `#399`.
4. Account-specific Site/OAuth/write-approval behavior остаётся обязательным Stage-6 gate. Информация не проверена до разрешённой внешней проверки.
5. Stage A coordinator checkpoint: **PASS**. CI run `46148681007` — success; Forum control local OAuth Chromium acceptance run `46149123687` — success; оба на exact head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`.
6. Stage I coordinator checkpoint: **PASS** на exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce`. Main CI `46957673938` — SUCCESS; Forum-control same-head rerun job `143742974312` — SUCCESS; все 12 фактически запущенных sibling acceptance — SUCCESS. Первый Forum-control attempt не воспроизвёлся; его точная нижележащая причина secret-safe harness не раскрывает.

## Следующий переход

**Stacked-finalization preflight — PASS.** Актуальный `main` сдвинулся с исходного base `c49897181388b4a78f8e8248dc6508551df576c4` на `e2d246172c12bcf2debcb89bf7e2ab9e521c8d21`, но его 19 новых commits изменяют только `AGENTS.md` и `AGENT_LOGIC_ERRORS.md`; пересечения с 114 файлами cumulative ChatGPT-control diff нет. Текущий `AGENTS.md` полностью перечитан и применяется.

Вся A→I цепочка сохранена как строгая ancestry: каждый принятый stage head является прямым предком следующего, а `#399` остаётся на принятом A head `ce85db5f4ae7bc33992174cc6ae69b47da0bf2cd`. Поэтому следующий bounded шаг — обычный fast-forward ветки `feature/chatgpt-forum-control` на уже принятый I exact head `9c7f898b5aaeb8f0b4c881d0357257cc45e689ce` с lease на текущий A head; rebase/новый implementation commit для сборки не требуется. После переноса промежуточные PR `#402/#405/#407/#408/#409/#411/#415/#417` закрываются как superseded. Затем — final author self-check → whole-feature review Миры → независимый whole-feature review того же stable exact head. До отдельного owner authorization не выполнять external Stage 6.

## Независимая финальная проверка

Прямое назначение владельца делает Лёву автором Stage G/H/I. Поэтому прежняя рекомендация `PLAN.md`, где Лёва указан независимым whole-feature reviewer после сборки A–I, больше не может обеспечить независимость проверки. Технический scope PLAN не меняется; отдельный независимый reviewer будет назначен Мирой перед final whole-feature review из агента, не являвшегося автором проверяемого финального head.

## Параллельные AI product-tracks

1. **User AI / Vico Consultant** — U1–U4 accepted. U5 checkpoint 2 **HOLD** on exact #416 head `268eeb96bfb0d7cb93444f312f365c030a9612b7`; F01 original timeout path and F02 are source-corrected, F03 connected harness is source-ready but runtime-unverified. One aggregate **F04–F06** correction is assigned to Ада: direct Search/Help query-isolation regression, React Router 8.3 route-param encoding mismatch, and missing durable reconciliation for settlement/admission bookkeeping failures. Coordinator CI/acceptance not launched. U6 blocked. [U5 review](stages/user-ai/U5-REVIEW.md).
2. **Admin/Moderation AI** — полная product concept proposal подготовлена в `research/admin-moderation-ai-product-concept.md`; ожидает решения владельца.
3. Ни один из этих product-tracks не расширяет Stage A–I ChatGPT-control и его implementation PR.


## User AI — U5 checkpoint 2 HOLD / correction 2

- Автор исходного U5 — **Business-Лёва**; current correction owner — **Ада**; implementation draft **#416**, `feature/user-ai-u5`.
- Accepted base — U4 `f93a602df6634285ab4960151f4fba09e72888cb`.
- Reviewed stable exact head: `268eeb96bfb0d7cb93444f312f365c030a9612b7`.
- Business-Мира completed the repeated full 45-file source/contract checkpoint before coordinator CI: **HOLD**.
- F01 original premature-turn-completion path is source-corrected; F02 source-corrected; F03 connected harness source-ready but runtime-unverified.
- **U5-F04:** a timed-out direct Search/Help Q1 leaves the actor-wide synthetic retrieval consultation busy and incorrectly blocks a distinct Q2; same-query short-window dedupe must be preserved without cross-query replay classification.
- **U5-F05:** U4/U5 retrieval/grounded code pre-encodes route IDs before React Router 8.3.1 `generatePath` encodes path params; allowed `:`/non-ASCII IDs can be double-encoded or rejected by the client validator.
- **U5-F06:** `complete/endTurn` persistence failures are swallowed with no reconciliation; physically settled/never-dispatched occurrences can remain durable `in-progress` and leak concurrency indefinitely.
- Schema/manifest semantic comparison is clean outside the two intended U5 admission tables.
- Coordinator CI/database/acceptance **not launched** while source findings are open.

### Next

Ада fixes **F04–F06 in one aggregate cycle**, preserves accepted U4 and unrelated U5 provider/privacy/currentness/migration behavior, adds the required same-class regressions, performs a whole U1–U5 author source re-audit and hands one stable exact #416 head. No partial handoff. Business-Мира repeats the full source checkpoint; only source-clean head proceeds to CI/database/U5 connected acceptance. **U6 blocked until U5 PASS.**

### Ада — correction 2 work in progress (2026-12-02)
- Detached candidate `b13dd259b555bdff5b046df9b581889d941aa5af`, tree `3094887671643bd0917fc7e7ad26cb754bf96fb5`: eleven commits / 20 changed files since checkpoint-2 HOLD; 46 cumulative files against accepted U4. #416 remains at the rejected head. No handoff, CI, acceptance or merge.
- Additional current-scope author finding/fix: U5 document wire-input truncation after the tag list could drop the entire current question and visible best answer, contrary to PLAN §4.2. Fixed deterministic bounded per-kind packing without changing the accepted U3/U4 projection or total provider/token ceiling. New provider blob `9655fbb442e554237e3c2de8f0ae96bc5633e669`, test blob `ca434741d0a27029b1d101484bab4b74851eefee`; verified exact two-file delta and 43/43 isolated old/new packing checks including the original 650-byte tag-only counterexample and all four primary evidence combinations, Unicode, ordering, determinism and byte limits. Four new Vitest cases assert actual adapter payload and charge; not executed in Vitest. Re-read real-PG F06 fault matrix and admission SQL, all U5 fixture/Worker/workflow paths, current Consultant response lifecycle, U3 index lease and revalidation, U4 discovery/link validators. Local Node 22/tsc available; DNS to GitHub/npm, project dependencies, pnpm and PG still unavailable. Earlier isolated provider/identity results apply to their respective blobs; new packing is the only production delta since `9d3d433`.
- F04 additional real-PG regression (blob `3e86736523dc6132704a661e8afbddece2e226a9`): normalized same query after confirmed settlement remains completed within the minute; a different query and a new occurrence in the next minute are admitted, no leaked slots, exactly three charged calls/turns. Source and one-file delta verified, not executed in PG. UUID correction: exact extracted old/new bindTurn/interactiveKeys/observeBoundTurn methods passed 19/19 isolated checks (including old-blob counterexample, upper/lower/mixed equivalence, distinct consultation/turn/actor, unchanged direct identities, synthetic in-progress/completed replay); deterministic serialized identity seam, not PG/crypto/Vitest. Reviewed U1 input/disclosure/catalog/identity, U2 tab store/panel, U3 public source/projection/ranking, U4 Search/Help request correlation, actual post anchors and U5 localization/schema/privilege consumers. Need complete remaining full source/reverse-consumer and test/fixture checks before handoff.
- Same-class author finding/fix: input UUIDv4 accepts upper/lower/mixed hex case, but U5 admission HMAC previously used the raw spellings. This split consultation/turn/call identities for the same UUID. RFC 9562 §4 confirms equivalent representations. Canonicalize the two admission UUIDs only at bindTurn; leave API correlation DTO and raw actor unchanged. Added unit identity/observe equivalence and connected in-progress/completed alias replay cases. Verified exact three-file delta and blob equality, runtime not executed. New provider blob `d3ca03f131ede49bb5c93acee788cb2ab51808e0`; prior isolated execution applies to earlier provider blob only. Static relative import/include check on prior candidate covered all 36 changed TS files: node 154 edges, Worker 255 edges, zero absent includes under both applicable project graphs; this is not tsc and latest three-file correction adds no imports. Verified official React Router 8.3.0+ path encoding contract and actual raw HTML post-anchor consumers.
- Further author audit: inspected provider/admission runtime, real-PG fault matrix, connected harness, retrieval cancellation, canonical link/client validation, request composition and Search/Help route correlation. Added a 43-line cross-surface F04 regression (exact connected test blob `2f172673c8958d19c789818f48cecadc24c422ea`): pending Search Q1 blocks same normalized Help query; different Help Q2 starts while Q1 is unknown; pending Help Q2 blocks same Search query; no extra attempts/charges; both settle. Git compare and blob equality verified one-file delta. Browser/PG execution unverified. Main AGENTS.md is newer than service copy; main rules apply. Local Git DNS rechecked and still unavailable.
- F04 query-specific direct consultation identity; same normalized query blocked across minute boundaries while unknown, distinct query subject to shared limits. F05 canonical raw path parameters and separate anchors; colon/Unicode regressions across consumers. F06 random invocation ownership, durable reserve/arm CAS, bounded idempotent settlement and finish retries, no inference retry or refund, output suppressed on failed durable confirmation. 60s lease recovers only provably never-armed work; armed unknown stays blocked. All provider continuations held; document deadline cancels late dispatch. Added 32 real-PG fault cases and additional ownership/expiry/cancellation tests; not executed against PG.
- Exact provider blob `e776195644ef623a79d60b476fd2165e183f6c70`: 32/32 executable logic checks passed with mechanical TS annotation removal and synthetic crypto, validation/projection and admission seams. Not a TypeScript build or real PG runtime. Static snapshot/manifest delta limited to owner_token and dispatch_started_at in unmerged U5 attempts table. No accepted schema drift. Local DNS, pnpm/dependencies and PG unavailable.
- Final-candidate semantic schema check on `9d3d433bec1e659d65fd8860627bf096968cc0dc`: compared normalized complete 0079 and 0080 snapshots, manifest, migration journal and DDL blobs; only `workers_ai_attempts` and `workers_ai_budget` added; all pre-existing tables and other snapshot sections unchanged; parent snapshot ID linked; journal prefix unchanged with only idx80 appended; manifest target advanced to 0080 with only those two added tables; accepted 0079 DDL byte-identical, 0080 DDL unchanged since prior correction audit. This is a source consistency check, not a migration run.
- Remaining: complete whole U1–U5 author source re-audit and test/type/SQL/connected consumer checks on candidate, correct any further defect before handoff. Actual pinned build/PG/Worker/Chromium results unverified. If every settlement write fails and Worker dies, durable proof is absent; armed marker intentionally remains fail-closed. No production activation. Continue with Ада.


External provider/production activation remains forbidden without the separate U6/owner gate. Tasks #1/#3 remain separate.

**Информация не проверена:** live Cloudflare account Free/Paid state and remaining allowance, production pgvector/migrator privileges, real provider latency/quality/token framing and deployed-resource behavior.


## Зафиксированные три направления AI-блока

По прямому уточнению владельца три направления из #300 ведутся как отдельные задачи:

1. **ChatGPT-control** — управление Vico Forum владельцем из обычного ChatGPT; текущая активная реализация #399.
2. **User AI** — встроенный пользовательский консультант/навигация по форуму; product concept согласован отдельно.
3. **Admin/Moderation AI** — отдельная активная product-задача; исходный scope широкий: определить практически полезные встроенные AI-функции для администрации/модерации, не ограничиваясь прежними примерами. Первый шаг — factual workload map — завершён.

User AI: U5 #416 checkpoint 2 HOLD on `268eeb96bfb0d7cb93444f312f365c030a9612b7`; active aggregate F04–F06 correction у Ады, U6 blocked; актуальный head и переход указаны выше. Общий смешанный embedded-AI planning не возобновляется. Admin/Moderation AI и ChatGPT-control остаются отдельными задачами.


## Admin/Moderation AI — product concept

Product discovery завершён до полной концепции-предложения Миры: `research/admin-moderation-ai-product-concept.md`.

Модель: advisory Vico Staff AI = Radar + Context Assistant. Рекомендуемый минимальный release scope: Public Safety Radar, Complaint/Appeal Brief, Admin/Owner Analyst; Related/Placement Helper включается при наличии общего лёгкого retrieval foundation. AI не получает write authority, protected/private data ограничены отдельными tiers, generative staff functions on-demand, paid fallback отсутствует.

Статус: **ожидает решения владельца по концепции**. Technical planning и implementation не начинать до принятия product concept.
