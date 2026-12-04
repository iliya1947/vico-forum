Этот файл фиксирует единый correction package после independent whole-feature review 5 и coordinator verification.

# Final correction 10

## Основание

Implementation PR #399 frozen exact **`db4abecdb5a3bf0fe111a040219bea859ae10982`**.  
Current main **`973f808146b25559d1f1f04fb8b51bf538dbebe8`**.  
Independent review 5 и coordinator verification завершены: **R5-01–R5-04 = 4/4 CONFIRMED current-task defects; future-only = 0; дополнительных findings после same-class census = 0**.

Полная квалификация: [FINAL-INDEPENDENT-REVIEW-5-VERIFY.md](FINAL-INDEPENDENT-REVIEW-5-VERIFY.md).

Исполнитель всего пакета — **Лена**. Пакет неделимый: один correction cycle, один stable author handoff.

## Требуемый результат

Закрыть R5-01–R5-04 без расширения v1 scope, без изменения принятого PLAN и без Stage-6 работы.

### R5-01 — model-facing History сохраняет разрешённый смысл события

Current MCP projection теряет разрешённые semantic values/context в Owner History/private-profile History и ordinary Admin History.

Готово, когда:
- разрешённые текущим native contracts значения Owner History доступны модели через **явный closed allowlist**, достаточный для различения фактических наблюдений вроде `count=3` и `count=8`;
- ordinary Admin History сохраняет разрешённый типизированный смысл изменения регистрации, включая различение Google/email и before/after;
- raw History payload, secrets и лишний private context не начинают передаваться;
- действующие privacy, byte/schema и protected-read boundaries сохраняются;
- проверены все current consumers общих `ownerEvent` / `adminEvent` projections.

### R5-02 — единая опубликованная пагинация Complaints

MCP принимает one-based `page`, но публикует native zero-based index и имеет несовпадающую верхнюю границу.

Готово, когда:
- номер страницы из MCP-ответа при повторном запросе воспроизводит ту же страницу;
- при `hasMore` следующий номер возвращает следующую страницу без повтора;
- одна система нумерации действует для open Cases, resolved Cases, Case timeline/history, pending Appeals и nested `reports/notes/evidence/context` в Case и Appeal review;
- input schema и adapter/native boundary согласованы по нижней и верхней границе;
- native Complaints contract не переписывается ради transport convenience.

### R5-03 — заведомо невалидный MCP input не становится outcome-unknown

Repository/local MCP branch `connected.additional` пропускает invalid args до ingress, после чего pre-registration HTTP 400 ошибочно превращается в UUID + `outcome-unknown/transport-unavailable`.

Готово, когда:
- read/inspection/`prepare_task`/`read_task_status` tools в этом path дают однозначную invalid-arguments ошибку **до transport**;
- класс закрыт для всех tools, использующих `connected.additional`, а не только четырёх воспроизводящих примеров;
- genuine response loss после возможной durable registration по-прежнему возвращает исходную correlation identity и честный `outcome-unknown` без повторного исполнения;
- существующие уже корректные validation paths не ухудшаются.

### R5-04 — structure identity не меняет допустимость между prepare и registration

Inspection/preparation считает model-facing ID limit в code points, а structure selector и retained attempted-target identity — в JavaScript UTF-16 units. Допустимая persisted/native non-BMP цель может пройти prepare и затем получить `prepared-step-mismatch`.

Готово, когда:
- inspection, preparation, prepared-step selection, registration и receipt/attempted-target identity используют согласованную с текущей native structure identity границу;
- допустимый target сохраняет точный исходный ID до квитанции;
- если существует обязательный более узкий current limit, он применяется **до** выдачи готовой задачи;
- контроли покрывают ASCII, non-BMP и значения по обе стороны фактической границы;
- отдельный UTF-8 byte boundary Topic Move сохраняется и не унифицируется без текущей необходимости.

## Preserve

- exact Owner/session/grant/resource/AP-10/current-permission boundaries;
- closed tool registry и отсутствие generic SQL/shell/fetch executor;
- immutable inspect → prepare → confirm → execute identity, replay/stale/outcome-unknown semantics и canonical writers/History;
- protected-data minimization, no-store и byte/schema limits;
- Complaints native domain semantics и независимые pagination totals;
- current structure/Move domain contracts;
- все ранее закрытые corrections R1–R4/FC и current #399 behavior вне blast radius;
- никаких migrations/dependencies/public architecture changes без установленной необходимости;
- никаких production bindings, secrets, deploy или иных Stage-6 действий;
- никаких unrelated refactors/future groundwork.

## Author self-check перед handoff

Лена до handoff:

1. исправляет **весь R5-01–R5-04 одним пакетом** и не останавливается на первом закрытом finding;
2. делает fresh same-class/blast-radius census затронутых projections, Complaint page consumers, MCP validation paths и structure identity consumers;
3. проверяет, что исправления не создают новый mismatch в соседних current-v1 paths;
4. выполняет доступную локальную самопроверку затронутого scope;
5. **не запускает и не анализирует coordinator GitHub CI/acceptance**;
6. передаёт один stable exact #399 head и aggregate author result в #400.

После author handoff Мира проводит fresh full affected source/contract/blast-radius review нового exact head. Только **SOURCE-CLEAN** разрешает coordinator CI; acceptance — только после CI SUCCESS. Independent whole-feature review выполняет reviewer-неавтор на том же stable head.

Stage 6 inactive.

## Author progress — R5-01 implemented, package still open

Intermediate #399 head: `79b8fd44378a67a7fa153b004c6a716f8183dc74`. Four files changed from frozen base, exclusively R5-01. Owner History, Event log and private-profile History now share a fixed scalar field allowlist derived from existing native producers, including bounded indexed fields and catalog-derived Data fields. Ordinary Admin History projects typed before/after and other permitted context through a closed schema; arbitrary payload, raw reasons and internal fingerprint/operation metadata remain excluded. Native History itself is unchanged; scoped/global page size reduced to five to accommodate retained semantic values, preserving cursor progression and the existing byte ceiling/rejection.

Source review traced the three consumers of ownerEvent and the single consumer of adminEvent; regressions cover semantic distinctions, unknown keys, nested non-scalar values, byte boundary, registration changes, role/measure/Help/structure context, and connected registration/Owner-profile/structure/system observation paths. Isolated recursive Shape/type fragment compiled with available TS 5.8.3; pinned project TS 5.9.3, full build and runtime tests not verified. No CI/acceptance launched or analyzed. No handoff yet. Remaining: R5-02, R5-03, R5-04 and aggregate self-check.

## Author progress — R5-02 implemented, package still open

Intermediate #399 head: `6677c63943f3b5e04acfed9bee65a3e23ac434eb`. Incremental scope since R5-01: 8 changed paths. All six MCP paged Complaint readers (four top-level collections and nested reports/notes/evidence/context in Case and Appeal review) now convert input one-based pages to native indexes and convert the native result back to one-based pages. Omission defaults to page 1, accepted range 1–10001; schema and adapter share the existing native 0–10000 boundary via a single domain constant. The seven native validation checks are byte-identical after reversing the constant substitution; query, permissions, ordering, independent totals and native page semantics unchanged. MCP `pageLimitReached` is true only when the native last allowed index has further records: `hasMore=false`, coverage partial, original total retained. This avoids advertising an unusable next page. At an actual last/empty page the marker remains false. Tool descriptions explain the boundary and cross-request concurrency caveat.

Source census verified each six reader call sites, the common four nested projection fields (both consumers), read-input validation/transport validation and model-facing schemas. Added adapter contract regression with synthetic distinct row identities, independent totals, invalid 0/-1/10002/fraction/string/null/nonfinite inputs, same/next page, per-section ceiling and true end at max. Connected fixture assertions cover round-trip first/next, totals, identities, and published receipt schema for all six actual native read paths. No tests/typecheck or coordinator CI/acceptance run; runtime remains unverified. No handoff. Next R5-03, then R5-04 and aggregate self-check.

## Author progress — R5-03 implemented, package still open

Intermediate #399 head: `fe87387be967935ab2c0f36beacc26449d141595`. Incremental scope since R5-02: five files. Extracted the existing read wire argument validator as `isValidReadRequestArguments` and reused it in the MCP connected.additional path, after scope admission and before call/UUID allocation. The ingress envelope check retains exact keys, version, UUID and the same read/inspection/prepare/task-status shape and cross-field checks. Known invalid input returns JSON-RPC -32602 without entering transport. Valid-shaped but domain-invalid cursors and filters still reach authoritative server checks. Existing Overview/status/write validation, genuine initial response loss and same-ID observation/recovery are unchanged. Same-class boundary check found a compact 65532-byte JSON-RPC input that serializes into a 65539-byte transport envelope; added an exact UTF-8 byte check before transport and shared the existing 65536-byte request limit with ingress/parser (no limit change).

Source census checked descriptor registry, OAuth composition, all MCP dispatch branches, actual Worker transport and ingress validation ordering, wait helper and all applicable existing loss/replay paths. Regressions enumerate every connected.additional descriptor with invalid inputs and check zero transport calls, specific semantic validators and Complaint page bounds, oversized envelope, valid family inputs, preserved Overview/status/write paths, and simulated genuine loss for all four families with explicit original-ID status observation. Connected negative assertions exercise eight representative inputs with response-loss injection enabled and no GitHub deliveries/comments; existing positive connected loss controls remain untouched. Final incremental diff verified, main unchanged. No tests/typecheck or coordinator CI/acceptance run. Runtime remains unverified. No handoff. Next R5-04, then aggregate self-check.

## Author progress — R5-04 implemented, aggregate self-check pending

Intermediate #399 head: `9cea36e9162aaceaec0b8c83218c6f25266171e2`. Incremental scope since R5-03: five files. Structure selector and committed receipt decoder now use the published 2048 Unicode code-point boundary, not UTF-16 length. Structure attempted-target registration, saved write-input decoding, negative receipt production and retained receipt decoding use that same predicate. Preflight checks native-discovered resource, parent, destination and neighbor identities before publishing an inspection, including during preparation revalidation, so an out-of-contract native fact cannot produce a ready but unregistrable task. Exact identity is preserved without trimming or normalization. Native forbidden character/reserved container rules, operation-specific facts, CAS, causal validation, existing byte ceilings and Topic Move's separate 2048 UTF-8 byte validation remain unchanged. No native schema/writer changes.

Source review covered all seven structure operations, prepared manifest/selector, registerWrite/attemptedTarget/writeInput/writeReceipt/readPublishedWrite and causal receipt advancement. Added Stage E controls for all seven selectors and committed receipt decoders with ASCII 2047/2048 and non-BMP 1025/2048, invalid 2049 code points and forbidden IDs in every derived identity, plus unchanged Move byte boundary. Added disposable DB regression through actual native inspection/preparation persistence and publication, registration, commit, alias replay, stale negative receipt and a short section whose native parent exceeds the model bound. Tests are added, not executed. Exact incremental five-path diff verified; main unchanged. No CI/acceptance run or analyzed. No handoff yet. All four corrections implemented; next aggregate author source/blast-radius self-check, including cross-correction interactions and test/type compatibility, then one handoff only after closure.

## Aggregate author result — AUTHOR COMPLETE

Stable #399 exact **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`**, frozen base `db4abecdb5a3bf0fe111a040219bea859ae10982`. Aggregate diff: 18 paths, including the original four correction slices and one additional native DB regression file. Current main `21170a221a7e19e9b1b41b67116bea73c6a81e70` differs from the frozen main only in the agent logic journal; no relevant native source changes.

1. R5-01: checked Owner History, Event log, private-profile history and ordinary Admin History projections against the native SQL branches, typed History changes, auth/account/system/operational facts and observation producers (including fixed indexed and catalog-derived fields). During aggregate self-check restored omitted native categorical `linkContext`; fixed native v2 History cursor parsing to bind the actual five-row limit rather than the parser default 25. The same parsed options now feed the native reader. Added a real native method-link fixture with seven distinct events and first/second-page comparison for both History readers. Closed projection and existing result byte limits retained; no raw arbitrary payload forwarding.
2. R5-02: reviewed all six paginated Complaint routes and both consumers of the nested review pages, independent totals and terminal cap handling; confirmed shared native maximum 10000 and model-facing 1–10001. Native permission/SQL/order semantics unchanged. Checked typed fixtures against native queue, review, history and appeal DTOs and connected round-trip assertions.
3. R5-03: verified shared argument admission before connected.additional transport and correlation allocation, native ingress revalidation, exact UTF-8 envelope size bound, existing scope-first admission and genuine response-loss recovery paths. Checked all descriptor families, existing special dispatch paths and representative connected negative controls. Existing wait/observation semantics unchanged.
4. R5-04: reviewed seven structure operations from inspection/preparation to selection, registerWrite, retained writeInput/attemptedTarget and committed/negative receipt decoding. Model boundary now consistently counts Unicode code points; native-discovered identifiers checked before a ready task is issued. Native writer, CAS, reserved-target admission and separate Move byte limit unchanged. Checked the new selector and DB regression fixtures against source DTOs and actual registration flow.

Aggregate changed-path census and affected source/contract review completed. The two newly discovered History defects were corrected before handoff. No further confirmed blocking finding in the author-reviewed correction scope. No full project typecheck, DB or connected runtime executed; the available local environment lacks the pinned dependency tree and database, and the developer reserved test execution for the coordinator. Runtime/build results are not verified. No coordinator CI/acceptance launched or analyzed. Stage 6 inactive, no PLAN revision.

**Handoff — Мира (ChatGPT-control):** fresh complete affected source/contract/blast-radius review of stable #399 `84cb8ced7ee243cbb102b7bbe64c06ed18329985`; CI only after SOURCE-CLEAN, acceptance only after CI SUCCESS, then independent review by non-author on the same exact head. No author changes to #399 until a new assignment.


## Coordinator source/contract/blast-radius review — SOURCE-CLEAN

Мира independently reviewed stable #399 exact **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`** against correction base **`db4abecdb5a3bf0fe111a040219bea859ae10982`** and current main **`21170a221a7e19e9b1b41b67116bea73c6a81e70`**. Current main differs from the previously fully read project/SOT baseline only by `AGENT_LOGIC_ERRORS.md`; product/code contracts are unchanged.

**Verdict: SOURCE-CLEAN.** No remaining confirmed current-task defect was found in R5-01–R5-04, the two correction-time History fixes, or the reviewed same-class/cross-consumer blast radius. Future-only findings: **0**.

1. **R5-01 / History semantics.** Reverse-checked the closed model projection against native Owner History producers (system/auth/account/admin/native/storage/operational facts), private-profile History and Admin History consumers. Permitted scalar `values` are retained through an explicit allowlist, including distinct measured counts; auth `linkContext` is retained; arbitrary payload/private fields remain excluded. Admin History preserves typed `context` needed to distinguish Google/email registration changes and other admitted change states while intentionally excluding private `reason`, internal fingerprint/operation metadata and arbitrary context. The filter-bound Owner History cursor now parses and executes with the same five-row page size; the real seven-event method-link regression exercises 5+2 continuation for both Owner History tools. Protected-profile projection keeps the same closed field policy.
2. **R5-02 / Complaint pagination.** Checked every current paginated Complaint MCP route: open queue, resolved queue, Case timeline, pending appeals, Case review and Appeal review with all four nested collections (reports/notes/evidence/context). MCP uses one-based pages consistently; returned `page` can be resubmitted for the same native page and incremented for the next page. Published max `10001` maps to native index `10000`; if native lookahead proves more data at that cap, `pageLimitReached=true`, `hasMore=false` and outer coverage is partial. Native web/repository zero-based contracts, totals and ordering remain unchanged.
3. **R5-03 / pre-transport validation.** The shared read/inspection/preparation/task-status argument admission now runs before connected transport and before a correlation UUID is allocated. The local MCP also checks the exact private request-envelope byte limit before transport. Existing special overview/status/write validation remains intact. Shape-valid domain-invalid inputs still reach the authoritative server; genuine response loss after possible registration still returns the original correlation as `outcome-unknown` and is observable by status.
4. **R5-04 / structure identity.** Traced all seven structure operations through inspection, preparation, persisted manifest selection, attempted-target registration and receipt validation. The published 2048-character boundary is now consistently Unicode-code-point based for structure IDs; native-discovered resource/parent/target/neighbor IDs are rejected before a ready inspection if they cannot be represented. ASCII and non-BMP boundary regressions cover accepted and rejected sides. Topic Move keeps its separate UTF-8 byte-bound contract and was not generalized.
5. **Preservation / test relevance.** No migration, dependency, production binding, secret, deploy, Stage-6 activation, generic executor or unrelated future refactor was introduced. The correction tests exercise current v1 contracts and the concrete R5 regressions; no obsolete/future-only expectation was identified in the changed test surface. Privacy/no-store, Owner/session/grant/AP-10, immutable prepare-confirm-execute, replay/stale/outcome-unknown and canonical writer/History boundaries remain preserved.

**Verification boundary:** source/contract/diff and same-class review only. Coordinator CI, database/runtime and browser/connected acceptance have **not** been run on this head in this review step.

**Next separate gate:** one coordinator `run:ci` on unchanged exact `84cb8ced7ee243cbb102b7bbe64c06ed18329985`; acceptance only after CI SUCCESS and an exact-head recheck. Stage 6 remains inactive.


## Coordinator CI — PASS

Stable #399 exact head: **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`**. Main CI run: **`47380195665`**.

**Final verdict: CI PASS.** No implementation change occurred during the gate.

1. **Attempt 1:** `checks` completed SUCCESS. `database` completed FAILURE only because Vitest reported one **unhandled rejection** from `tests/database/personal-filters-concurrency.test.ts`, associated with the existing test `serializes committed Mute ON and Hide in both PostgreSQL lock orders`. The database suite itself reported **128/128 test files passed and 2130/2130 tests passed**; no assertion/test case failed.
2. The rejected path is an expected product outcome (`ForumEntityNotFoundError: topic does not exist`) after Hide wins the lock order. The test and `db/forum-repository.ts` blobs are unchanged between the prior green #399 head `db4abecdb5a3bf0fe111a040219bea859ae10982` and current `84cb8ced7ee243cbb102b7bbe64c06ed18329985`. The prior green database job `144999665757` passed this same `personal-filters-concurrency.test.ts` file with all **28** tests.
3. Therefore attempt 1 did **not** establish a current-task product regression. It was qualified as a nondeterministic test-harness rejection-timing failure on unchanged code. No code/test change was made.
4. **Attempt 2:** one targeted same-head rerun of the failed `database` job only. The previously failing full PostgreSQL test step completed SUCCESS, followed by production-schema parity, runtime privilege probes, split-authority provisioning, credential diagnostics/recovery/bootstrap, Workers build/smoke, Complaints HTTP smoke, SA04-J12 and SA05-2 smoke — all SUCCESS. The workflow run finished SUCCESS.
5. `run:ci` was consumed and removed; #399 remained exact `84cb8ced7ee243cbb102b7bbe64c06ed18329985`.

**Verification boundary:** browser/connected acceptance has not yet been triggered for this head.

**Next separate gate:** recheck exact head, then one coordinator `run:acceptance`; after acceptance PASS, independent whole-feature review by a non-author on the same stable head. Stage 6 remains inactive.


## Coordinator acceptance — PASS

Stable #399 exact head: **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`**.

**Verdict: acceptance PASS.** One `run:acceptance` label wave was consumed; no implementation change occurred.

- Applicable acceptance workflows: **21**.
- SUCCESS: **21/21**.
- FAILURE/CANCELLED/active: **0**.
- Control workflow: SUCCESS.
- CI workflow emitted by the acceptance label path: expected SKIPPED.
- Forum-control primary acceptance: `47388738003` — **SUCCESS**.
- Other applicable connected/browser suites, including structure, Complaints/AccountState, AP-10, Owner/Super-admin, SA06–SA08, Watch, Bookmarks, Mute/Block, auth and attachments/R2 — **SUCCESS**.

Coordinator cycle for Final correction 10 is therefore **PASS** on exact `84cb8ced7ee243cbb102b7bbe64c06ed18329985`: source-clean + CI PASS + acceptance PASS.

**Next separate gate:** independent whole-feature review by a non-author on the same frozen exact head. Neutral assignment: [Final independent review 6](FINAL-INDEPENDENT-REVIEW-6.md). Stage 6 remains inactive.
