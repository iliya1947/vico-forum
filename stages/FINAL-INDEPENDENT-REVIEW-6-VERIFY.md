Этот файл хранит независимую квалификацию Миры findings R6-01–R6-06 после Final independent review 6.

# Final independent review 6 — coordinator verification

Implementation PR: #399 `feature/chatgpt-forum-control`.  
Frozen exact head: **`84cb8ced7ee243cbb102b7bbe64c06ed18329985`**.  
Current main during verification: **`95a8d1071b881cde7d11cbd0a379c8b9361c964a`**.

Main после coordinator gate изменился только файлом `AGENT_LOGIC_ERRORS.md`; product/code/SOT не изменились.

## Итог

- **R6-01 — CONFIRMED / current-task.**
- **R6-02 — CONFIRMED / current-task.**
- **R6-03 — CONFIRMED / current-task.**
- **R6-04 — CONFIRMED / current-task blocker через текущий native read dependency.**
- **R6-05 — CONFIRMED / current-task, shared monitor-projection class.**
- **R6-06 — NOT CONFIRMED as a current-task defect.**
- Confirmed current-task defects: **5**.
- Future/Stage-6 findings among confirmed defects: **0**.
- PLAN revision required: **no**.
- Stage 6 action required: **no**.
- Implementation/CI/acceptance in this verification: **untouched**.

## R6-01 — CONFIRMED

Current Forum/Admin/Moderation read scope must preserve the permitted semantics of the existing authoritative projection, including the native placeholder state used by the product.

Independent checks on the frozen head:

1. Native `ForumHelpDuplicateReference` includes `unavailable?: boolean`; a hidden duplicate original is intentionally emitted as `{id:"", title:"", unavailable:true}`. The MCP `duplicateOf` projection admits only `id/title`, so the safe placeholder flag is erased.
2. Native topic/post DTOs carry `authorIdentityKind:"deleted"` and the current public routes use that flag to distinguish a deactivated identity from an active account with the same display text. `read_topic` and `search_topics` omit the flag.
3. Native visible posts carry `solutionOutdatedReasonKind`; current product presentation uses `best-answer-replaced` independently of free-text `solutionOutdatedReason`. The MCP post projection drops the kind.
4. Native Attention cases expose `submittedByName`; the MCP shape instead asks `projectRead` for `authorName`. Since projection is closed and copies only declared keys, the reporter name is lost rather than renamed.

These are current native/public/protected semantics, not future metadata. The correction must retain only the already permitted safe facts; it must not expose hidden duplicate content or retained private identity.

## R6-02 — CONFIRMED

Resolved Complaint History is explicitly in current v1 read scope.

The native timeline reader returns `caseId`, initial `outcome` and `resolvedAt` on **every** page, separately from the event slice. The current web History view consumes the page-level outcome as header state. The MCP `read_complaint_history` calls that native reader, but its closed projection keeps only page/count/events and therefore erases all three header facts.

This can make two authoritative resolved-case states indistinguishable on an event page that does not itself contain the Decision event. The safe header fields are already part of the current native protected projection; retaining them is not scope expansion.

## R6-03 — CONFIRMED

Three current numeric-page readers can issue a continuation that their own next call rejects:

1. `read_attention_signals`: native page range 0..10000; at page 10000 with lookahead, current code publishes 10001.
2. `read_attention_security`: same 0..10000 bound and same `page + 1` publication.
3. `list_measures`: native pending-appeal range 0..1000; page 1000 can publish 1001.

The shared MCP `numberPage` rejects values above 10000, while AP-10 rejects above 1000. Therefore a server-issued cursor can be unusable and the result can still claim complete coverage. Complaints already implement the correct current pattern: hard-cap remainder is represented as partial/page-limit reached rather than an impossible continuation.

Same-class census of `numberPage` consumers found exactly these three queue families; Complaint pagination uses its separate capped one-based adapter.

## R6-04 — CONFIRMED

The current ChatGPT-control contract requires bounded per-page/per-operation work and $0-compatible reads. This is not a future scale optimization.

For `needs-review`, native `readHelpAttentionCases` computes `offset + pageSize + 1`, asks **both** sources for their entire prefix up to that size, merges/sorts in Worker memory, then slices the requested 50 rows. Thus work and transferred row count grow linearly with page number: page 20 can materialize up to 1051 rows from each source for a 50-row response, and the accepted native page range extends to 10000.

The connected `mixed` path was checked separately: ChatGPT-control passes `mixedPage="signals"`, which uses a bounded `pageSize + 1` query. No second same-class prefix-growth finding was confirmed there.

R6-04 is therefore a current-task blocker in an existing native dependency used by the current read tool. Fixing that bounded read path is necessary to complete the accepted v1; it does not authorize unrelated native refactoring.

## R6-05 — CONFIRMED

Current Monitoring contract requires truthful source/coverage degradation. This is the same semantic class already enforced for explicit Overview coverage flags in R4-04.

Native System current state keeps successful measurements when observation/retained-history recording is unavailable and exposes `recording:"unavailable"`. The shared MCP `flattenMonitors` publishes that scalar measure but marks `partial` only for selected `quality/status` values or structural truncation. Consequently the generic wrapper can return top-level `coverage:"complete"` while the native source explicitly says its retained recording/coverage boundary is unavailable.

Same-class census shows `flattenMonitors` is shared by Super-admin Overview and the current System, Accounts, Security, Forum, Localization, Notifications, Files, Administration, Moderation, Background, Data and Integrations readers. Several native current readers explicitly use `recording:"unavailable"` while preserving successful measurements. Correction must therefore close the shared model-facing coverage class, not special-case one System fixture, while preserving current measurements.

## R6-06 — NOT CONFIRMED as a current-task defect

The two observations are factually reproducible:

- `read_owner_history` rejects a call with neither `area` nor `monitor`;
- `list_structure_destinations` rejects `kind:"categories"` combined with `parent`.

However the accepted current contract does **not** require every semantic/cross-field filter rule to be fully encoded into the discovery JSON Schema or tool description. The model-facing read contract explicitly states that native readers validate filters and opaque cursors, and the accepted design requires a closed input schema in the sense of a bounded named property/type surface, while retaining authoritative native semantic validation.

Both invalid combinations fail closed as `conflict / invalid-filter-or-input`; they do not bypass authority, leak data, corrupt state, create an unusable server-issued continuation, or remove a current read capability. Adding richer conditional discovery guidance can be useful UX, but no current v1 acceptance/SOT rule was found that makes it a release-blocking correctness requirement.

Therefore R6-06 is excluded from the correction package on current evidence. It is **not classified as Stage-6/future functionality**; it is simply an unrequired discoverability improvement under the accepted current validation boundary.

## Final census / correction boundary

The verified current correction boundary is **R6-01–R6-05 only**.

- R6-01: safe native Forum/Help/identity semantics lost by closed projection.
- R6-02: safe resolved-Complaint timeline header lost by closed projection.
- R6-03: three capped numeric-page queues issue unusable continuations / false complete coverage.
- R6-04: Needs-review page work grows with page index instead of remaining bounded.
- R6-05: shared Monitoring projection can contradict native recording/coverage degradation.
- R6-06: excluded; no current contract violation established.

No additional current-task defect was confirmed during the targeted same-class census above. No future/Stage-6 groundwork is required to close the five confirmed defects.

## Следующий отдельный шаг

Мира формирует **один aggregate correction package R6-01–R6-05** with one stable implementer handoff. R6-06 is not included. CI/acceptance remain blocked until correction author handoff and fresh coordinator source/blast-radius review.
