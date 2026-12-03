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
