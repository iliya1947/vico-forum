# Final correction 4 — coordinator review

Назначение файла — whole-feature/source/blast-radius review Final correction 4 на stable exact #399.

Correction base: `8300941444c1ba9599a381cc0cea77447c4340a9`.
Reviewed head: `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.
Correction delta: 23 paths.
Current main during Pass 1: `999ff99eeaf3bbca320185ded793440b90c471a5`; delta from author-checked `a678051c...` is only two added lines in `AGENT_LOGIC_ERRORS.md`, so implementation/product contracts are unchanged.

Coordinator CI/acceptance not launched.

## Review plan

1. Pass 1/3 — R3-01…R3-03: deterministic causal preparation, structure canonical identity, authorization impact/read projection.
2. Pass 2/3 — R3-04…R3-06: budget/status classification, protected revalidation semantics, bounded point reads.
3. Pass 3/3 — R3-07/R3-08/R3-C01 + remaining whole-feature/correction blast-radius census.

No correction handoff or CI before all three passes complete.

## Pass 1/3 — PASS

### R3-01 — CLOSED source-level

- `prepare_task` first revalidates every individual inspection against current native preparation, derives exact causal `after` edges, then invokes `hasIncompatibleOwnTaskEffects` for the complete ordered target **before** creating `taskId` or digest.
- The original defect is closed: Complaint `decide_complaint -> set_complaint_priority_override` is rejected as `incompatible-task-sequence`, while `priority -> decision` remains admissible and executable.
- The guard is not complaint-only. It projects only guaranteed own-task effects across current families: Complaint terminal state/version; authorization created/deleted role and assignment effects; AP-10 measure lift/change/appeal transitions; registration version/flags; topic visibility/closure/solution/Help/duplicate/location; structure positions/names/append/reparent and finite counters.
- It does not fabricate created IDs, receipts, versions or live state. Existing canonical writers and receipt reducers remain authoritative at execution; external races remain stale/conflict/unknown rather than being hidden by preparation.
- Reviewed same-class reversible/independent cases: hide→restore→close remains admissible; change→lift measure remains admissible; independent target IDs do not become causal conflicts; Complaint resolved notes remain valid; supported cross-topic proof paths remain allowed while dependent paths the existing receipt reducer cannot advance are rejected before confirmation.
- Finite counter checks only reject a guaranteed increment past the native bound; unchanged/no-op transitions do not consume a counter.
- No new current-task defect confirmed in this causal-preparation blast radius.

### R3-02 — CLOSED source-level

- Native structure writer canonicalizes create/rename names with `validateStructureName` (trim + existing validity/length rules).
- Inspection entry now applies the same `normalizeStructureInspectionArguments` before native preparation and stores the canonical args in the immutable inspection artifact.
- `prepare_task` rejects any stored noncanonical structure inspection and computes duplicate identity from canonical stored args.
- `readPreparedTask` independently rejects noncanonical structure args even if an artifact/digest were recomputed, and `selectPreparedStructure` again verifies writer-equivalent canonical names.
- Therefore `"Архив"` and `"Архив "` cannot become two approved same-container create/rename steps, while same section names in different parents remain distinct because parent/category identity remains part of the args.
- Reorder/reparent semantics are untouched.
- No same-class normalization defect confirmed for the four affected structure name operations.

### R3-03 — CLOSED source-level

- Targeted `read_user_authorization` now returns the native `explicitAssignment` fact from `resolveUser`; it therefore distinguishes implicit built-in default-role use from an explicit assignment of that same role.
- `replace_role_grants` public preconditions expose `explicitAssignmentCount` as what it actually is — explicit assignment rows — plus `appliesToImplicitDefaultRoleUsers=true` for the built-in `user` role.
- The high-impact consequence explicitly states that the default role supplies grants to every user without an explicit assignment and that this population is not included in `explicitAssignmentCount`; individual overrides and server-bound Owner authority are preserved as caveats.
- This does not invent a global affected-user count and does not alter native authorization semantics.
- The underlying current authorization contract already has implicit default-role behavior and native `explicitAssignment`; this is current projection/impact correctness, not new RBAC scope.
- No new current-task defect confirmed in this authorization-impact blast radius.

## Pass 1 result

**PASS.** R3-01, R3-02 and R3-03 are source-closed on exact `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.

Whole-feature coordinator review remains incomplete. Next pass is R3-04…R3-06. CI/acceptance remain prohibited until all source passes are complete and aggregate result is SOURCE-CLEAN.

## Pass 2/3 — PASS

### R3-04 — CLOSED source-level

- Shared ingress budget rejection occurs before request parsing, OAuth admission, request registration, GitHub delivery and canonical execution. In the connected in-process transport seam, HTTP 429 therefore proves that this tool attempt did not register.
- Ordinary MCP `tools/call` maps that proven refusal to schema-valid `unavailable / request-budget-exhausted` using the caller-generated original `requestId`; it does not mint a replacement ID and does not retry.
- The separate status tool maps its own pre-dispatch budget refusal to `unavailable / status-budget-exhausted`; this is an observation failure and does not claim a terminal outcome for the already-known command.
- Initial response loss after ingress may have registered the request remains `outcome-unknown / transport-unavailable` with the same correlation ID. A successful pending registration followed by poll failure remains `pending / status-unavailable`.
- Connected acceptance source covers read, inspection, preparation, preparation/status and write tool calls under a zero budget and verifies that refused request IDs have no durable row; lost-response recovery remains same-ID and no-auto-retry.
- No same-class status/correlation defect confirmed.

### R3-05 — CLOSED source-level

- Canonical retained reads use typed revalidation: a fresh canonical `denied`, `unavailable`, `conflict` or `stale` outcome is preserved unchanged; only a successful current reread with a different projection becomes `stale / projection-changed`.
- Native source/query failures classify as `unavailable / canonical-reader-unavailable`; current permission/resource loss classifies as `denied / resource-unavailable`.
- Inspection, `prepare_task` and undispatched `read_task_status` converge through `requireCurrentStep/readPage` and the same typed failure classifier rather than a boolean currentness collapse.
- Published protected payload is withheld for every failed revalidation. The final successful release performs another live grant admission and rereads the same published receipt; a verified publication whose retained payload cannot be read is `unavailable / retained-projection-unavailable`, not falsely `denied`.
- Browser/source tests cover the same persisted read through both ordinary same-ID replay and `read_request_status`: native source outage → unavailable, recovery → original immutable result, resource denial → denied, successful projection mismatch → stale.
- The checked artifact-null path does not create a demonstrated current residual: normal published revalidation occurs inside the artifact/result retention window, and actual native/source unavailability is classified separately. No confirmed current-task blocker found.

### R3-06 — CLOSED source-level

- Model-facing `read_measure` now calls `adminDetailExcerpt` for the exact selected measure rather than loading every measure for the target user.
- Exact measure summary is queried by `m.id=$1`; enabled restrictions use one selected-measure lookup. Unrelated measures no longer add per-measure restriction fan-out.
- Model-facing History is bounded at the SQL boundary with `LIMIT 201`; only 200 events are exposed and the extra row sets top-level partial coverage. Ordinary web/own detail can retain its pre-existing full timeline behavior.
- Appeals for an exact measure remain bounded by the existing native writer quota of at most three submitted appeals per measure; no new unbounded model-facing collection is introduced.
- Targeted `read_user_authorization` now calls `resolveUser(userId)`: exact target role, that role's grants and exact-user overrides only. It no longer loads the global roles collection or elevated-role IDs used by the web management UI.
- Database regression source explicitly adds unrelated measures/roles and asserts the point projections and query shape remain target-bounded.
- No same-class unbounded point-read defect confirmed in the changed reader paths.

## Pass 2 result

**PASS.** R3-04, R3-05 and R3-06 are source-closed on exact `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.

Whole-feature coordinator review remains incomplete. Next pass is R3-07, R3-08, R3-C01 plus the remaining correction/whole-feature blast-radius census. CI/acceptance remain prohibited until that final source pass is complete and the aggregate result is SOURCE-CLEAN.

## Pass 3/3 — PASS

### R3-07 — CLOSED source-level

- Native retained Help duplicate-appeal cases explicitly emit `topicUnavailable: true` when the current duplicate topic is hidden, while setting `topicTitle: ""` and withholding the hidden original as `original: null`.
- The canonical `read_attention_signals` projection carries the authoritative availability fact as an explicit boolean for every case: `topicUnavailable: item.topicUnavailable === true`.
- The closed model-facing projection schema retains that boolean independently of display text. Text shortening/truncation can blank or shorten `topicTitle` but cannot manufacture or erase the availability marker.
- Native regression source covers visible → hidden original → hidden duplicate → restored original/duplicate and asserts that hidden titles/original IDs are not leaked while the marker remains truthful.
- Stage C projection regression covers long-title truncation and proves the boolean marker is invariant under the text byte budget.
- No same-class Help availability/privacy defect confirmed.

### R3-08 — CLOSED source-level

- Private Owner profile keeps native History `coverage` metadata nested in `history` and uses `hasKnownHistoryGap` for top-level completeness.
- A real native gap is defined by a validated numeric `count > 0`; a present metadata row with `count="0"` is not itself a gap.
- Sessions-only continuation explicitly rereads target History coverage even when no History entries are re-emitted, so a known nonzero gap remains top-level `partial`.
- Generic projection truncation/page partiality remains an independent top-level partial cause; the History predicate does not suppress it.
- Database regression source checks count 0 → complete, count 1 → partial, sessions continuation with count 1 → partial, and recovery to count 0 → complete.
- No same-class target/private History coverage defect confirmed.

### R3-C01 — CLOSED source-level

- `read_owner_history` and `read_owner_event_log` share the same `ownerHistory` helper and the same `hasKnownHistoryGap` predicate.
- `readNativeHistoryCoverage` may truthfully expose an applicable metadata row with count 0, but top-level partial now depends on `BigInt(count) > 0n`.
- Filter scopes that cannot include the known measure-appeal-moot gap receive no such coverage row.
- Count > 0 remains partial; count 0 remains complete unless an independent page/projection partial cause applies.
- No symmetric/global Owner History coverage residual confirmed.

## Final whole-feature invariant census — PASS

After the nine correction closures, the current exact head was re-censused against the accepted A–I/v1 invariants rather than treating correction closure as whole-feature closure:

1. **Tool surface / no alternate backend.** Read, inspection, preparation, task/request status and write registries remain closed typed catalogs. No generic executor, arbitrary HTTP, shell or SQL model tool was introduced. Write input remains only `taskId/targetIndex/stepIndex`.
2. **Owner/authentication/admission.** OAuth remains authorization-code + PKCE-bound, exact client/resource/redirect, exact bound Owner, live Better Auth session, persisted grant, current scopes and current client/resource registration. Actor/authority are server-derived; no conversational `confirmed` or model actor field enters server admission.
3. **Private transport.** GitHub comments serialize only version/kind/ref/requestId opaque envelopes. Webhook admission verifies exact private repository/issue/App/bot/installation identities and raw HMAC before resolving an already registered request. Private content/args do not move through GitHub.
4. **Preparation/confirmation boundary.** Inspections are read-only, `prepare_task` only accepts immutable inspection IDs, manifest digest covers grant/mode/full ordered targets, createdBy references require their in-target producer, and preparation cannot execute a write. Project instructions require the full concrete task and separate same-conversation Owner confirmation.
5. **Dispatch/idempotency/task progression.** A task coordinate owns one canonical command. Later request IDs are aliases, not new attempts. Dependent failures stop that target; independent bulk targets remain independent. Status reads inspect existing state and cannot dispatch/resume a mutation.
6. **Canonical domain writes.** Forum/Help/structure/Move, authorization/account/measures/registration and Complaints continue through their native preparation/writer/permission/CAS/History boundaries. Committed receipts are reconstructed from closed operation-specific effects; negative receipts expose only safe attempted identity.
7. **Unknown/unavailable semantics.** Proven pre-registration refusal, pending delivery, ambiguous post-registration loss, verified negative receipts and retained status remain distinct. Unknown outcomes are not automatically retried.
8. **Privacy/currentness.** Protected retained results require current admission and typed fresh revalidation before release. Current denial/source unavailability/projection change remain distinct; old protected payload is withheld on failed freshness proof.
9. **Boundedness/$0.** Task-status page size is derived from the 50-subrequest bound; point measure/history and targeted authorization paths are bounded at their native query boundary. The apparent unbounded appeal list was separately checked: DB schema itself enforces unique per-measure ordinal and `ordinal between 1 and 3`, so the exact-measure appeal collection is physically bounded to three rows.
10. **Stage 6 boundary.** Default production `createApplication()` supplies no forum-control ingress and returns private `404` for that path. No production secret, external binding, deploy or Stage-6 activation entered this correction.

No additional current-task defect or future-groundwork item was found by this final census.

## Aggregate coordinator source verdict

**SOURCE-CLEAN / PASS** on exact #399 head `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.

- R3-01…R3-08 and R3-C01: source-closed.
- All three coordinator source passes: PASS.
- Final current-v1 invariant census: PASS.
- No new current-task blocker confirmed.
- No Stage-6/future-groundwork change was pulled into the correction scope.
- Coordinator CI/connected acceptance has **not** been run yet.

Next gate: Mira runs the applicable coordinator CI/connected acceptance on this same unchanged exact head. Any head change invalidates this source-clean gate for the affected scope.

## Coordinator runtime gate — HOLD

Runtime запускался только после aggregate SOURCE-CLEAN на unchanged exact #399 head `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.

### Complete run census

- Applicable connected/browser acceptance: **21 actual runs = 20 SUCCESS + 1 FAILURE**.
- Failure: `Forum control local OAuth Chromium acceptance` run `47220319115`, job `144660533130`.
- Main CI run `47220311503`: `database` job `144660505563` SUCCESS; `checks` job `144660505991` FAILURE at Lint.
- Checks after Lint (Typecheck, Test, Build, UI-preview build, db:check, Drizzle parity) did not execute.
- 22 opposite-label sibling workflow events were SKIPPED by their guards; two manual label-controller runs succeeded. No active run remains.
- Stage 6 inactive.

### FC5-01 — CONFIRMED current-task

`pnpm lint` fails at `tests/browser/forum-control/worker-entry.ts:225:71`: `preserve-caught-error`. Final correction 4 added a `catch (error)` branch which throws `new Error("Missing write task identity")` without preserving the caught cause. This is deterministic correction-source failure, not infrastructure noise.

### FC5-02 — CONFIRMED current-task

The new category-source outage fixture monkeypatches `Client.prototype.query` and returns a rejected Promise directly for `forum_categories`. The actual `read_category` path uses `createHyperdriveAdminForum` with `pg.Pool`. The pinned dependency is `pg@8.23.0` / `pg-pool@3.14.0`; Pool query dispatch uses `client.query(..., callback)` and settles/releases the pool client through that callback. The fixture branch never calls it, so the artificial failure hangs the outer pooled query.

Observed acceptance evidence is consistent and complete: execution passes `closed-read-preflight-immutable-task`, begins the first R3 outage replay, never reaches `r3-native-revalidation-outage-and-recovery`, then fails after the browser timeout while durable DB state remains at the six already-completed `read_ok` requests. No production/domain commit failure is established.

Same-class scan across the Final correction 4 changed-path set found no second query-protocol monkeypatch; full lint output reports one blocking error. Runtime findings are therefore one aggregate pair, not an incomplete first-finding handoff.

### Main drift during diagnosis

Current main advanced from `999ff99eeaf3bbca320185ded793440b90c471a5` to `9cbe6e29471d9ad0239b8996380a484339201bc0` only by two added lines in `AGENT_LOGIC_ERRORS.md`. No implementation, contract, dependency or workflow source changed, so the exact-head source review and runtime diagnosis remain applicable.

## Runtime verdict

**HOLD.** Final correction 4 is source-closed at the domain/contract level, but exact head `cdf2cbd6…` is not coordinator-PASS because FC5-01 and FC5-02 block the required runtime gate.

One aggregate correction is defined in [Final correction 5](FINAL-CORRECTION-5.md). No retry on the unchanged failed head is warranted.

