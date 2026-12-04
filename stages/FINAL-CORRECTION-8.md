# Final correction 8 — R4-01–R4-04

Назначение файла — единый correction package после Final independent review 4 и coordinator verification.

Implementation PR: #399 `feature/chatgpt-forum-control`.  
Correction base exact head: **`293c6f6075c6db0266fb5e55f6d070b514e532ce`**.  
Исполнитель: **Лена**.  
Stage 6 inactive.

## Требуемый результат

Исправить **весь пакет R4-01–R4-04 одним correction cycle**. Не передавать работу после отдельного finding. После исправлений выполнить полный author source/blast-radius self-check всей затронутой ChatGPT-control поверхности и передать Мире один stable exact #399 head.

### R4-01 — canonical planning arguments

Для семи операций planning/confirmation identity сейчас расходится с нативной нормализацией исполнения:

- `correct_topic_title_locale`;
- `correct_post_locale`;
- `hide_topic`;
- `restore_topic`;
- `hide_post`;
- `restore_post`;
- `set_help_solution_moderation` для `outdatedReason`.

Готово, когда:
- inspection artifact, immutable manifest/duplicate identity и canonical execution используют один доменный смысл параметров;
- канонически эквивалентные пары для всех семи operations отклоняются как `duplicate-task-step`;
- одиночный шаг показывает владельцу то значение, которое будет реально применено;
- действительно разные значения остаются различимыми.

Не требуется поддерживать inspection artifacts от гипотетической старой deployed версии: Stage 6 ещё не активирован.

### R4-02 — durable correlation для read_task_status

После появления command rows `read_task_status` не должен терять собственный observation `requestId`.

Готово, когда для страницы task progress до/после первого шага:
- тот же request UUID + те же arguments относится к тому же observation;
- тот же UUID + другой task/cursor даёт `request-id-conflict`;
- при потере первого ответа `read_request_status` узнаёт выданный UUID и возвращает допустимое текущее состояние после fresh admission;
- status/read observation не создаёт и не повторяет domain command.

### R4-03 — один общий MCP wait budget

Заявленный bounded synchronous wait должен ограничивать **весь** один MCP call, а не только промежутки между awaits.

Готово, когда:
- общий deadline охватывает initial delivery, polling и разрешённые recovery/re-delivery waits;
- начатый до deadline внутренний await не позволяет tool-call бесконтрольно выйти за общий budget;
- при исчерпании общего budget возвращаются исходный `requestId` и последнее доказанное безопасное состояние/correlation без автоматической новой мутации;
- regressions покрывают медленную initial delivery и poll/recovery boundary, включая случай возможной durable registration.

Это repository/local acceptance requirement. Live ChatGPT Site/platform timing не входит в correction и остаётся Stage 6.

### R4-04 — Super-admin Overview coverage

`read_super_admin_overview` должен сохранять безопасные native факты неполного покрытия:

- recent History source unavailable;
- retained sample-coverage source unavailable.

Готово, когда:
- каждый отказ явно различим в model-facing projection безопасным признаком;
- каждый такой отказ делает общий result coverage/partial неполным;
- успешный пустой History/sample result отличим от unavailable;
- существующие area/source semantics, `recording` и `terminalCoverage` сохраняются.

## Preserve / не расширять

- accepted A–I domain behavior вне R4-01–R4-04;
- exact Owner/session/grant/resource/AP-10 boundaries;
- closed tool registries, untrusted-content isolation, write replay/CAS/History;
- FC5/FC6/FC7 fixes;
- no production bindings, secrets, deployed resources or live Site acceptance;
- no old pre-deploy artifact compatibility layer;
- no new generic executor/domain capabilities;
- no unrelated Monitoring/transport refactor.

## Author self-check before handoff

До передачи Мире:

1. завершить все четыре исправления;
2. проверить same-class blast radius вокруг canonical arg normalization, all pre-registration ingress branches, all shared MCP wait paths and OwnerOverview explicit coverage flags;
3. проверить, что correction не ослабила replay/unknown/stale/permission/privacy semantics и не меняет unrelated domain behavior;
4. добавить/обновить точечные regressions для каждого R4 finding;
5. не запускать и не анализировать coordinator GitHub CI/acceptance;
6. передать один stable exact #399 head и краткий author result через #400.

После handoff Мира заново проводит source/blast-radius review нового exact head; CI/acceptance разрешены только после SOURCE-CLEAN.

## Author progress — R4-01 implemented / aggregate correction remains ACTIVE

Лена, intermediate exact #399 `2289ae4cb01d7e736fa05d09f976c8b3e3f6396d`, base `293c6f6075c6db0266fb5e55f6d070b514e532ce`, 7 changed paths. **Not a handoff, no coordinator gate.** R4-02–R4-04 are outstanding.

R4-01: normalize the seven forum inspection argument families using the actual native functions: source locale (2), visibility reason (4) and Help moderation reason (1). The same helper is used by preflight before the inspection artifact/public args are constructed, on replay/revalidation, at prepare_task canonicality/duplicate checks, and in readPreparedTask before execution. The native visibility validator now delegates to an extracted shared reason function; reverse comparison confirms the rest of db/forum-service.ts is byte-identical. Native writer reuses these same normalizers; no CAS/permission/History change. Typed normalization errors are classified as conflicts with original safe codes, causes retained. Locale alias expansion must fit the existing closed inspection schema. Account/complaint/structure normalization remains unchanged. No old deployed-artifact compatibility layer.

Regressions added in stage-c-contract.test.ts (all 7: raw/canonical/different values, public and stored arguments, same raw-args revalidation, canonical single task, status page, equivalent compound duplicate-task-step) and stage-e-contract.test.ts (all 7: canonical manifest accepted; raw noncanonical args rejected even with recomputed digest). Source traced through preflight, readPreparedTask, native writer and causal receipt comparison; checked affected validation and test fixture shape. Runtime/compiler/tests not executed by author. Final cross-package self-check still pending.

Next bounded implementation part: R4-02 durable correlation for task progress. Preserve read-only existing receipt observation (no new execution) and page GitHub cost bound; check pre-registration branches, same-ID/different digest, expiry, admission, all consumers/schemas including request_status and before/after first command. Then R4-03 and R4-04, followed by aggregate self-check and single handoff to Mira. Stage 6 inactive.

## Author progress — R4-02 implemented / aggregate correction remains ACTIVE

Intermediate #399 exact `34aba5cb89c2ff1acf842e3de4995976107ce3fe`; six paths changed since R4-01 `2289ae4cb01d7e736fa05d09f976c8b3e3f6396d`. Main unchanged `6804f7c279e54f82b4c310e04e9e7f6ec2883212`. **No handoff; R4-03/R4-04 and aggregate self-check remain.**

- All request tools now enter durable registration before any progress response. Under the same Owner/grant transaction lock as command registration, a new read_task_status row selects progress-observation kind iff command rows already exist. Persist this non-delivery kind in the existing outcome_code field (no schema migration); same UUID/digest never changes kind, input or expiry. Before the first command the existing prepared-page delivery path is retained, including revalidation. The unique request key and digest reject other task/cursor or tool with the same UUID.
- Progress requests and status lookup retrieve the same immutable validated task/cursor from the registered row under fresh grant/expiry checks; recompute only the permitted current receipt page. The page includes its own requestId distinct from individual command receipt IDs. Status-only response explicitly returns taskProgress, status read-ok/code task-progress for successful observation, with the actual page transport status (not a fabricated receipt or a declaration of command commit). Invalid progress cursor returns correlated conflict; missing/expired observation withholds the page. Existing command rebind restrictions, per-step receipt verification, final progress admission and cursor binding retained; final observation admission added.
- Progress rows cannot be published as requests or reserved, accepted, or claimed by webhook/Actions. Status does not issue a domain command. Existing receipt repair/reconciliation remains available. No extra GitHub envelope/receipt for the observation; two-step worst-case 42 external GitHub subrequests unchanged, existing budget gate preserved. Input expiry and UUID/digest tombstone pruning apply unchanged. No new generic execution or migration.
- Regressions: DB Stage G native measure fixture covers kind before/after first command, same UUID and immutable ref/digest, different task/cursor conflict, fresh grant isolation, rejection of all delivery/recovery/claim paths and expiry. Browser fixture covers lost initial response on first and continuation progress pages, recovery by observation ID and same-ID replay, task/cursor mismatch, invalid cursor correlation, explicit no new delivery, existing History/receipt checks. Per-page UUID and schemas checked; aggregate task comparison excludes distinct observation UUIDs only. Existing pre-dispatch read_task_status loss/replay tests remain. Stage C schema assertion updated. 
- Reviewed register/registerWrite digest and same-grant checks; all pre-registration request branches, taskProgress/result/status dispatch, accept/claim/reserve/acceptRecovery and expiry paths, receipt/page schemas and MCP call handling. No other read fast-path bypass identified. Checked existing progress consumers and aggregate comparisons, FC7 attachment replay assertion untouched. Source review only; new compiler/DB/browser runtime regressions NOT executed by author. Full cross-package self-check pending.

Next: R4-03 common MCP deadline, including initial delivery/poll/recovery/same-ID redelivery and preservation of original observation correlation; then R4-04 and aggregate self-check. Stage 6 inactive.

## Author progress — R4-03 implemented / aggregate correction remains ACTIVE

Intermediate #399 exact `82dbc8507c162e33c944a57dd426d9c8ce0ff9ab`; three fixture paths changed since R4-02 `34aba5cb89c2ff1acf842e3de4995976107ce3fe`. Main unchanged `6804f7c279e54f82b4c310e04e9e7f6ec2883212`. **No handoff; R4-04 and aggregate self-check remain.**

- Independent diagnosis: prior worker-entry.ts established Date.now()+8000 before initial delivery but awaited unbounded initial transport, 200ms poll delay, status, optional recovery, and same-ID redelivery; individual GitHub API timeouts do not bound their sum. Extracted the actual local connected adapter's wait orchestration into tests/fixtures/forum-control-wait.ts; worker-entry.ts uses it for every connected call and separate status. Single absolute 8000ms deadline covers all transport awaits including response-body decoding, sleeps, recovery, retry. Each starts only with positive remaining time, races against that remaining time, discards late success, handles late rejection and clears its timer. The 24-poll ceiling, 200ms interval, 2200ms recovery grace, one recovery and one same-ID redelivery are unchanged.
- Initial timeout returns known original requestId, op and taskId where applicable, outcome-unknown/transport-unavailable; proven pre-registration 429 remains unavailable/request-budget-exhausted. A deadline after initial pending returns the latest proved state, including canonical command ID if already known. Update state before recovery/retry; no late completion starts another adapter operation. An in-flight ingress can already have registered/committed or be interrupted; no claim of rollback/cancellation and no fresh mutation. Independent status has its own bounded wait, with unavailable/status-unavailable on timeout (not a negative receipt); proven status-budget refusal remains unchanged. R4-02 taskProgress is handled separately from a receipt. Existing fault injections, closed schemas, admission and native execution unchanged.
- Nine deterministic fake-clock regression cases added to tests/fixtures/forum-control-wait.test.ts: five slow initial tool families including possible registration + explicit same-ID status; expiry during sleep; already-started poll with canonical write identity; slow recovery and late rejection; same-ID redelivery and late rejection; successful same-ID path and receipt; previous loss/poll failure; R4-02 progress page; standalone status and proven budget refusals. Assertions include 8000ms cutoff, no new calls after deadline, and timer cleanup. These exercise the exact helper imported by the actual local adapter with substituted transport, not measured live GitHub/Worker latency.
- Source compared to prior worker-entry adapter; all connected entry points share the helper, outer OAuth/HTTP admission remains unchanged and precedes the adapter transport phase. FC5 callback/promise injection, FC6 Connection close, FC7 attachment assertions and production files untouched in R4-03. Compiler/tests/browser/CI not run; actual workerd timing remains unverified. Full cross-package self-check still pending.

Next: R4-04 explicit native Overview coverage flags, then aggregate author source/blast-radius review and one stable head handoff. Stage 6 inactive.

## Author progress — R4-04 implemented / aggregate self-check pending

Intermediate #399 exact `b5a2bd7daba8ffb48a190af8ec53912f28186a47`; four paths changed since R4-03 `82dbc8507c162e33c944a57dd426d9c8ce0ff9ab`. Main unchanged `6804f7c279e54f82b4c310e04e9e7f6ec2883212`. **All four corrections implemented; no handoff until aggregate author self-check.**

- Native OwnerOverview DTO and PostgresOwnerOverview.readCurrent traced: recentUnavailable derives from recent===null; sampleCoverageUnavailable derives independently from sample-coverage source failure and remains true even if recording adds newly recorded samples. Neither source is in areaSources. Old projection sent recentUnavailable through the generic /recent/i filter and omitted sampleCoverageUnavailable, so these booleans did not participate in partial.
- Only read_super_admin_overview now projects both native booleans as explicitly allowlisted top-level projection fields, outside flattenMonitors, and ORs them into existing page.partial. projectRead preserves both true and false. Closed projection schema extended only for this tool; recent History contents and sample rows remain excluded. Same generic filtering, measure limits, area source/status and truncation, recording and terminalCoverage behavior retained. No native reader, other monitoring tool, grant check, or receipt retention changed.
- Stage C regression exercises actual createCanonicalReads.read with substituted native Overview reader: four independent flag combinations with otherwise measured sources and empty success data, failed retained coverage even with newly recorded sample, terminal limited/unavailable, area partial, wrong owner denied and other monitor projection excludes new fields. Browser positive read also validates the actual connected output schema, boolean types, partial implication, absence of raw recent/sample payload and unchanged area/source checks. Regressions not run.
- Compared exact delta to preceding head and re-read changed production path, projection schema and test logic. Native OwnerOverview explicit coverage fields exhaust the R4-04 scope; recording and terminalCoverage retained. No CI/acceptance or compiler execution. Information on runtime remains unverified.

Next: full aggregate author source/blast-radius self-check of R4-01–R4-04 on the assembled exact head, including all new regressions and consumers, before one handoff to Mira. Fix any confirmed remaining current-task defects first. Stage 6 inactive.

## Final aggregate author result — ready for coordinator source review

Stable #399 head **`f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`**; correction base `293c6f6075c6db0266fb5e55f6d070b514e532ce`; current main `6804f7c279e54f82b4c310e04e9e7f6ec2883212`. Aggregate diff: 17 paths. Author source/blast-radius review completed across the four findings; no remaining confirmed open defect in that correction scope. **Not a coordinator PASS, not a merge authorization.**

1. **R4-01:** checked the complete seven-operation planning → public/stored artifact → normalized duplicate identity → immutable digest/decoder → canonical execution/causal receipt paths. Inspected the native locale, visibility and Help normalizers and input limits; confirmed original visibility service semantics remain identical except extraction. Existing account/complaint/structure paths and permission/CAS/History remain unchanged. Checked inherited forum manifest arguments and new Stage C/E regression fixtures. No pre-deploy artifact compatibility added.
2. **R4-02:** checked all ingress entry branches, durable registration and cross-tool/digest conflict, expiry/pruning and existing 0080–0085 schema (no constraint incompatible with the marker), observation-only admission/claim/accept/recovery exclusions, fresh grant and step receipt permission checks, cursor/sequence binding, receipt-only rebind and output schema consumers. Observation kind is frozen at registration; original preparation read can become stale but cannot become a different observation. New connected regression explicitly reads a preparation before Pin, verifies same UUID is stale with inspection-changed after actual committed Pin, and verifies a new progress observation has a different UUID. Status reconstructs the current permitted page, never a new domain command. Original two-step GitHub external-request cap is unchanged.
3. **R4-03:** checked shared adapter paths for every tool family and separate status, including initial possible registration, alias correlation, timer cleanup, late fulfillment/rejection, polling sleep, recovery and same-ID redelivery. During aggregate review corrected the late-rejection-at-deadline edge: even if the rejection arrives before the timer callback, preserve the last proven state. Added a tenth fake-clock scenario. Fixed connected acceptance observation helpers so a status timeout does not become a terminal command result; subsequent observation uses the same UUID, including nested taskProgress, with the existing bounded 20-second acceptance observation window. A genuinely undispatched step is not a publication retry. Added both new fixture files to explicit Cloudflare composite TypeScript include (required for imported source and regression typecheck). No new execution after the adapter wait ends; already-started ingress may still complete, never imply rollback from timeout. This bounds the adapter transport phase, not a claim about outer OAuth/Site/platform latency.
4. **R4-04:** traced native OwnerOverview through projection, byte ceiling and descriptor; both independent booleans are preserved including false. Either outage sets partial; successful empty results remain distinguishable. Retained raw History/sample content still excluded. Existing recording, terminalCoverage, area/source/time/truncation behavior retained. Stage C substituted native-reader regressions and connected schema checks cover the actual reader path.
5. **Preservation / census:** compared every changed path with correction base, checked prior worker fault injection, HTTP Connection close and attachment-continuation protections (FC5–FC7) against unchanged regions. No DB migration, dependency, unrelated domain writer, deploy, credentials or production configuration changes. Checked relevant lint/strict/composite configuration; no new confirmed source defect left. Latest source correction includes only the wait helper, its tests, browser observation helpers/regression, and explicit TypeScript include compared with intermediate `b5a2bd7daba8ffb48a190af8ec53912f28186a47`.

**Verification boundary:** source inspection and GitHub exact-head/diff checks, not execution. Author did not run or analyze lint/typecheck/test/database/build/CI/browser/connected acceptance. Runtime/compiler results, actual workerd scheduling and live Site/provider/cost behavior are unverified. Stage 6 inactive. Coordinator must independently review the complete stable head, then run applicable CI/acceptance only if SOURCE-CLEAN. Do not merge or activate Stage 6 from this author result.

**Handoff:** Мира — whole-feature source/blast-radius review of #399 at `f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`, followed by coordinator runtime only after its independent source closure, then independent non-author review. No intermediate handoff.



## Coordinator source/blast-radius review — SOURCE-CLEAN

Мира independently reviewed stable #399 exact **`f72d072fe65fc5429a0e7c9b2ef9d653b1ee9927`** against correction base `293c6f6075c6db0266fb5e55f6d070b514e532ce` and current main **`6804f7c279e54f82b4c310e04e9e7f6ec2883212`**.

**Verdict: SOURCE-CLEAN.** No remaining confirmed current-task defect found in R4-01–R4-04 or the reviewed same-class/cross-consumer blast radius.

- **R4-01:** verified all seven forum argument families from closed input → native-equivalent normalization → inspection/public artifact → duplicate identity → immutable manifest decoder → canonical execution/causal receipt. Noncanonical persisted forms are rejected. Existing account/complaint/structure normalization is preserved.
- **R4-02:** verified registration-before-progress, stable UUID/digest identity, immutable observation kind, fresh grant/permission checks, cursor binding, expiry/retention, and exclusion from GitHub accept/recovery/claim. Task-progress observation cannot dispatch or re-dispatch a command. Unchanged consumers were checked for the new page-level `requestId`.
- **R4-03:** verified the shared local adapter wait helper and every connected call/status path. The absolute 8s budget bounds initial delivery, polling sleep/status, recovery and same-ID redelivery; ambiguous timeout preserves the last proven state/correlation and does not start a fresh mutation. This remains repository/local acceptance only, not live Site timing evidence.
- **R4-04:** verified native `recentUnavailable` / `sampleCoverageUnavailable` → explicit model-facing booleans → page partial coverage. Raw recent History and retained sample rows remain excluded; other monitor schemas are unchanged.
- **Preservation:** FC5/FC6/FC7 regions, Owner/session/grant/AP-10, replay/stale/unknown/privacy, receipt publication, page GitHub cost ceiling, migrations, dependencies and production configuration were not weakened or expanded.

Exact #399 head and main were rechecked unchanged at verdict time. **CI/acceptance not run here.** Next separate gate is coordinator runtime on the same exact head. Stage 6 inactive.
