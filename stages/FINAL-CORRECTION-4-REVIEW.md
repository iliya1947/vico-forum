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

