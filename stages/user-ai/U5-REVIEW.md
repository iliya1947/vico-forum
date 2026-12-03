# User AI U5 — Coordinator Review

## Checkpoint 1 — exact head 8867f21b: HOLD

Reviewed exact head: `8867f21b0a310e10143e8a9b6864407031726f86`.  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`.  
Implementation PR: #416, branch `feature/user-ai-u5`.

Итог: **HOLD**.

Business-Мира completed an independent source/contract review of the complete bounded U5 diff before coordinator CI: 33 changed files / 2 commits, provider/admission, grounded generation, retrieval integration, auth/currentness, client DTO/rendering, migration/schema/manifest/privileges, localization, tests, Worker composition and reverse consumers. Review continued after each finding and the findings below are one aggregate package.

Coordinator CI/acceptance was **not launched** because the stable head already has blocking source/test-contract findings. Green author-local checks are evidence only and do not replace this review.

## 1. Source areas accepted in checkpoint 1

1. The U5 provider seam is narrow: fixed Workers AI binding, no arbitrary provider URL/fetch, no tools, no gateway, no model-built links and no provider write authority.
2. Query/document embeddings share the registered `@cf/google/embeddinggemma-2:256:v1` space; query/document prefixes and 256 dimensions match the current official Cloudflare contract.
3. Current official Cloudflare documentation was rechecked on 02.12.2026:
   - `@cf/google/embeddinggemma-2` is current, zero-data-retention, supports 256 dimensions, `encoding_format=float`, the selected query/document prefixes and the expected `data[].embedding` response;
   - `@cf/google/gemma-4-26b-a4b-it` is current and supports the direct Workers AI message/JSON-response-format contract used here;
   - current published unit prices still match the U5 conservative micro-neuron factors used in the code.
   No current model/API mismatch finding was established.
4. Provider input is bounded and rejects the implemented secret/credential/email risk classes. Raw Editor draft/body, attachments, session/JWT/account/profile data and arbitrary model URLs are not added to provider payloads.
5. Grounded current-topic generation uses current public projection evidence only; source IDs returned by the model are treated as untrusted, server citations are built locally, and source/session/disclosure are revalidated before publication.
6. Provider timeout/validation/quota failure preserves the U4 local/lexical path rather than inventing output.
7. Query/document provider I/O stays outside PostgreSQL transactions; document source/lease is revalidated after admission and before egress.
8. The account-level reservation mechanism serializes the account row, uses the DB UTC clock, protects translation reserve, keeps ambiguous provider calls charged and retains unknown calls in concurrency accounting.
9. U5 does not add a deployed AI binding, production secret, cron or traffic activation. External production/provider activation remains a U6/Stage-6 gate.
10. The existing translation provider is not active in the normal production Worker. U5 supplies a shared-admission `translationRunner`; wiring every account consumer before external activation remains the explicit Stage-6 prerequisite. This was investigated and is **not** classified as a U5 defect on the current repo state.
11. Migration `0080_workers_ai_admission` stores bounded hashed identities/counters only, not prompt/query/output text. Full structural comparison of `0080_snapshot.json` against `0079_snapshot.json` found no drift outside the two new admission tables and snapshot IDs. Full production-manifest comparison found only target migration `0079 → 0080` plus `workers_ai_budget` / `workers_ai_attempts`; no existing table was removed or changed by the manifest delta.
12. No ChatGPT-control or Admin/Moderation AI implementation is included in the U5 diff.

## 2. U5-F01 — OPEN: provider timeout closes the consultation turn while the physical call is still unknown/in-flight

The U5 plan requires one in-flight turn per consultation and a safe `in-progress/completed` replay marker. Unknown provider outcomes remain charged and are not proof of cancellation.

Current source violates that combined contract:

1. `WorkersAiProvider.call()` starts `binding.run()`.
2. On the 1500 ms UX timeout, `Promise.race` returns `null` while the physical provider promise can remain unresolved.
3. Correctly, the provider occurrence remains incomplete and keeps its account concurrency slot until `binding.run()` physically settles.
4. But `app/routes/consultant.ts` always executes `await deps.provider()?.endTurn()` in `finally`.
5. `WorkersAiProvider.endTurn()` immediately calls admission `endTurn`.
6. `WorkersAiAdmissionStore.endTurn()` marks the `purpose='turn'` row completed without checking unresolved child provider attempts.
7. `beginTurn()` blocks a second turn only while an incomplete turn row exists for that consultation.

Therefore after timeout the HTTP request can return local fallback, the old external call can still be physically running/unknown, yet a new turn in the same consultation is admitted. Replay of the first turn can also become `completed` before the provider outcome is actually known.

The existing timeout unit test proves only that the provider-call reservation/concurrency remains incomplete; it does not test consultation-turn state after route `finally`.

### Required correction F01

1. A timed-out unresolved provider call must keep the consultation turn `in-progress` until the physical provider operation settles or an explicit safe reconciliation resolves the unknown state.
2. Do not block the user response waiting indefinitely for the external call. Local fallback may return at the UX timeout, but the durable turn gate must remain closed.
3. Normal settled calls may complete the turn after the request is finished. Multiple calls in one turn must not complete the turn merely because the first child call settles.
4. If the Worker dies while provider outcome is unknown, fail closed: do not infer cancellation from process/request timeout.
5. Add end-to-end admission/provider tests: paused unresolved generation → UX timeout/local fallback → second turn same consultation gets only `in-progress` and no second provider call; settle old provider → turn can transition safely; same original turn has the correct replay marker.
6. Re-audit direct Search/Help short-turn paths for the same premature-turn-completion class without changing their intended short-window dedupe semantics.

## 3. U5-F02 — OPEN: admission-key rotation resets subject/consultation/turn/call identities inside the same accounting window

`WorkersAiProvider.identity()` deliberately makes only `domain === "account"` independent of the admission secret. `actor`, `consultation`, `turn` and `call` identities are HMACs keyed by `VICO_USER_AI_ADMISSION_KEY`.

Consequences when that key rotates during the same UTC accounting/replay window:

1. the same actor gets a new `subjectKey`, so `perUserDailyCalls` counting no longer sees earlier calls;
2. the same consultation gets a new `consultationKey`, so the one-in-flight consultation gate no longer sees an existing turn from the previous key;
3. the same turn gets a new `turnKey`, so `in-progress/completed` replay semantics no longer find the old marker;
4. the same logical call gets a new `occurrenceKey`, so occurrence dedupe can be bypassed across rotation.

The author test named “keeps the same account allowance identity across admission-key rotation” checks only `accountKey`. It does not prove the per-user, consultation, replay or occurrence contracts that also depend on durable identity continuity.

### Required correction F02

1. Secret rotation must not mint a second per-user quota/replay namespace within an active daily/turn window.
2. Keep broad/raw user IDs out of admission tables.
3. Use a rotation-safe pseudonymization design: e.g. a stable versioned identity key separate from a rotatable provider/config credential, or an overlap/key-ring/reconciliation design that preserves old identities until their accounting/replay window expires.
4. Do not “fix” this by removing per-user limits, one-in-flight turn enforcement or replay dedupe.
5. Add real admission regressions spanning two provider instances with different current credentials: same actor cannot exceed the existing per-user daily calls; same consultation with an unresolved old-key turn remains busy; same turn/occurrence cannot be charged/called again merely because the credential rotated.
6. Re-audit query/document/generation occurrence identities for the same rotation reset.

## 4. U5-F03 — OPEN: no U5 connected built-Worker / PostgreSQL / Chromium acceptance harness exists

The accepted PLAN section 8 requires real built Worker + PostgreSQL 17 migrations + Better Auth + disposable fixtures + Chromium for connected flows, with mock inference replacing only external inference — not auth, admission, forum repository or revision/currentness boundaries.

Current repo has no U5 connected workflow or `tests/browser/user-ai-u5/**`.

The existing `user-ai-u4-browser.yml` uses the U4 worker fixture and injects only synthetic retrieval. It does **not** instantiate the U5 WorkersAiProvider/admission/generation path and cannot prove U5 production composition.

Also, repository search found no direct tests of the production `createRequestUserAi` gating for `VICO_USER_AI`, `VICO_USER_AI_POLICY`, `VICO_USER_AI_ADMISSION_KEY`, guest/GET/off behavior.

Thus the required U5 connected acceptance cannot be executed on this head even if normal CI is green.

### Required correction F03

Add an explicit U5 connected acceptance surface using built Worker + disposable PG17/pgvector + real Better Auth/session/repository/admission/currentness boundaries and **mock inference only**.

At minimum prove:

1. guest, GET/SSR and provider-off/config-invalid paths make zero inference/admission calls;
2. signed-in current-topic explanation returns bounded plaintext grounded answer and server-built public citations;
3. false evidence ID / arbitrary URL / malformed model output never publishes model text/link;
4. source hide/edit during inference suppresses the answer;
5. session revoke / permission downgrade during inference suppresses protected output;
6. quota denial and provider timeout preserve U4 local/lexical fallback and do not make a second provider call;
7. secret/PII canaries, private profile/session data, raw Editor draft/body and attachments never reach the mock provider payload;
8. production request composition/gates are actually exercised, not replaced wholesale by a fixture that bypasses `createRequestUserAi`;
9. the F01 unknown-outcome/second-turn behavior and F02 rotation behavior have production-like PostgreSQL admission coverage.

The connected workflow must be triggerable by the normal `run:acceptance` mechanism and have U5 path filters.

## 5. Findings explicitly not assigned in checkpoint 1

1. **Translation consumer wiring:** not a U5 defect on current runtime because no external translation provider is active; shared admission bridge exists. Before external activation U6 must prove every same-account translation/AI consumer uses the common admission.
2. **Live Cloudflare Free balance / paid-overage / real token framing / real RU-HE-EN quality:** U6 external verification gates; not locally provable U5 source defects.
3. **Separate Consultant/hybrid/index-drain rollout switches and scheduled cleanup/drain:** mandatory final runtime/rollout contract; current external path remains disabled because no deployed binding/secret/cron. Verify/finish in U6 before activation.
4. **Parallel migration numbering with the separate ChatGPT-control stack:** current User AI accepted stack is internally contiguous and valid. Final integration must synchronize migration numbering if another stack lands first; this is not a reason to modify task #1 from U5.
5. No additional confirmed U5 source defect was found after the complete checkpoint-1 source/contract review and contradiction scans.

## 6. Decision

U5 checkpoint 1: **HOLD** on exact head `8867f21b0a310e10143e8a9b6864407031726f86`.

One aggregate correction package; последующим прямым owner override от 02.12.2026 исполнителем correction F01–F03 назначена **Ада**:

1. **U5-F01** — preserve one-in-flight consultation turn across unknown/timed-out provider calls.
2. **U5-F02** — make actor/consultation/turn/call admission identity continuity safe across credential rotation.
3. **U5-F03** — add the missing U5 connected built-Worker/PG/Chromium acceptance harness and production-composition coverage.

After correction:
1. Ада repeats the entire U1–U5 author source self-check, not only F01–F03;
2. re-audit unknown-outcome/replay/quota identity across all provider purposes;
3. re-audit provider egress/currentness/fallback and migration/privilege reverse consumers;
4. hand Business-Мира one stable exact #416 head;
5. Ада does not run/analyze coordinator CI/acceptance for this correction; current service assignment keeps coordinator runtime with Business-Мира. Business-Лёва does not modify this correction without a new direct assignment.

Business-Мира then performs a new full exact-head source checkpoint and, only when source-clean, launches applicable CI/database/U5 connected acceptance. U6 remains blocked. #416 remains draft/no merge.

**Информация не проверена:** live Cloudflare account Free/Paid mode and remaining neurons, actual production pgvector/migrator privilege, real model latency/quality/token framing, and deployed-resource behavior. These remain U6/external gates.

## Checkpoint 2 — exact head 268eeb96: HOLD

Reviewed exact head: `268eeb96bfb0d7cb93444f312f365c030a9612b7`.  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`.  
Implementation PR: #416, branch `feature/user-ai-u5`.

Итог: **HOLD**.

Business-Мира completed a repeated source/contract review of the complete current U5 result before coordinator CI: **45 changed files / 16 commits** against accepted U4, including all 30 files touched by correction 1 and the full reverse-consumer blast radius. The review did not stop after the assigned F01–F03 correction and continued through provider/admission, Consultant/Search/Help/Editor, retrieval/index lifecycle, Worker production composition, migration/schema/manifest/privileges, client rendering/localization and the new connected acceptance harness.

Coordinator CI/database/acceptance is **not launched** on this head because confirmed source findings remain open.

### Correction-1 status

1. **U5-F01 original reported path — source-corrected:** a timed-out physical child now keeps the durable turn unfinished; request finish and physical settlement are separated; direct lookup continuation is kept alive through the Worker lifetime. This does not close the broader durability class: F06 below is a newly found persistence-failure path.
2. **U5-F02 — source-corrected:** a stable `VICO_USER_AI_IDENTITY_KEY` now owns actor/consultation/turn/call pseudonymization while the separate admission approval value can rotate. The durable account row pins an identity-key proof and fails closed on namespace replacement.
3. **U5-F03 — source-ready, runtime not yet verified:** the new triggerable U5 acceptance uses the built application Worker, disposable PostgreSQL 17/pgvector, Better Auth, real forum/retrieval/admission/currentness boundaries and Chromium; only external inference is mocked. Runtime closure remains a coordinator acceptance gate after the source findings below are corrected.
4. Full canonical comparison of Drizzle `0080` against accepted `0079` shows only the intended `workers_ai_budget` and `workers_ai_attempts` additions after semantic/key-order normalization; no existing table/enum/schema/sequence/role/policy/view drift was established. Production-manifest and migration reverse consumers were also checked.
5. No new raw Editor/private/session/attachment provider egress, model-built links/tools/arbitrary fetch, production binding/secret/cron activation, persistent transcript or task #1/#3 implementation was established.

### U5-F04 — OPEN: direct Search/Help unknown turn blocks different queries of the same actor

The correction changed the intended short-window direct-query dedupe into an actor-wide one-in-flight gate:

1. For direct Search/Help, `WorkersAiProvider.interactiveKeys()` derives one synthetic `consultationKey` from `actor + "retrieval"`, while `turnKey` separately includes the normalized query and minute.
2. `WorkersAiAdmissionStore.turnState()` returns `in-progress` for **any** unfinished turn with the same consultation key, not only the same turn key.
3. After F01 correction, a timed-out/unknown Q1 correctly keeps its parent turn unfinished.
4. A different Q2 by the same actor therefore inherits Q1's `in-progress` solely through the actor-wide synthetic retrieval consultation and makes no provider call.
5. The new real-PG/provider lifecycle test and connected browser test currently codify this regression by expecting a different query after timeout to be blocked until Q1 settles.

This conflicts with the accepted PLAN: topic discovery deduplicates the **same current query** of the same user in a short window; one-in-flight is per consultation. Checkpoint-1 F01 also explicitly required re-auditing Search/Help without changing their intended short-window dedupe semantics. Account/per-user quota and concurrency remain the cross-query safety controls.

**Required correction F04**

1. Keep the same direct query occurrence deduplicated/fail-closed while its physical call is unknown.
2. Do not classify a distinct direct query as the same in-progress turn solely because it belongs to the same actor.
3. Preserve account/per-user daily limits, concurrency and occurrence dedupe.
4. Replace the current tests that expect a different Q2 to be blocked with a matrix proving: same Q1 is deduped; distinct Q2 is not rejected as Q1 replay/in-progress; Search/Help cross-surface behavior remains deliberate and bounded.

### U5-F05 — OPEN: U4/U5 retrieval links pre-encode route params before React Router 8.3.1 encodes them

The pinned project runtime is React Router 8.3.1. Since 8.3.0, `generatePath()` encodes path params itself using RFC 3986 path-segment rules. The current feature still applies the old pre-encoding assumption:

1. `app/consultant/grounded.server.ts` passes `encodeURIComponent(source.id)` into `forumTopicPath()`; this is U5-added grounded citation code.
2. `app/consultant/discovery.server.ts` passes pre-encoded section IDs into `forumSectionPath()`.
3. Accepted U4 `app/forum/retrieval-presentation.ts` has the same pre-encoded topic-ID pattern and `isRetrievalTopicHref()` validates against `encodeURIComponent(topicId)`.
4. `isRetrievalRouteId()` deliberately permits Unicode letters/numbers and `:`; forum entity IDs are text. These are therefore supported/legacy IDs, not impossible input.
5. Under React Router 8.3.1, a pre-existing percent escape is itself escaped, while RFC3986 path-segment characters such as `:` may remain literal. The current builder/validator pair can therefore double-encode or reject a valid canonical route.

Consequences: U5 grounded citations can be rejected by the client or point to the wrong route; retrieval cards and Editor section suggestions can disappear or navigate incorrectly for admitted non-plain IDs. Current tests use UUID/plain IDs and do not cover this contract.

**Required correction F05**

1. Pass raw path-param values to React Router path helpers; do not pre-encode params owned by `generatePath()`.
2. Make retrieval href validation use the same current router path-segment canonicalization instead of a separate `encodeURIComponent` assumption.
3. Keep fragment/anchor encoding separate from path-param encoding.
4. Scan the whole U4/U5 retrieval/Consultant path-builder class.
5. Add regressions with at least one allowed `:` ID and one non-ASCII ID across retrieval cards, Editor/section suggestions, grounded citations and client decode.

### U5-F06 — OPEN: durable settlement/request-finish writes are one-shot and their failures are swallowed

F01 requires the durable turn to remain busy only while the physical provider operation is actually unknown, and to transition safely after physical settlement/reconciliation. The corrected source still has no durable recovery path when its bookkeeping write fails:

1. After `binding.run()` physically settles, `WorkersAiProvider.call()` runs `admission.complete(...).catch(() => undefined)`. A failed completion write is swallowed and the original provider result can still flow to query/index/generation/translation consumers.
2. `WorkersAiProvider.endTurn()` likewise catches and suppresses admission/end-turn failures.
3. An unfinished child or parent is never released by `cleanup()`; cleanup intentionally deletes only rows already marked completed. `UserAiAdmission` exposes no reconciliation operation.
4. Therefore a provider call can be physically settled — and its answer/vector/translation may even be consumed — while the durable child/turn remains `in-progress` indefinitely, leaking concurrency and blocking replay/next-turn admission.
5. The same class exists on acknowledgment loss before dispatch: `beginTurn/reserve` can have an uncertain DB outcome, but `binding.run()` is invoked only after a successful return. If the row was committed but the acknowledgment was lost, no provider call has started; the deterministic turn/occurrence can be safely finalized/reconciled without an external retry. Current code has no such path.
6. No unit, real-PG or connected case injects `complete/endTurn` persistence failure or commit-then-error admission acknowledgment loss.

**Required correction F06**

1. Add an idempotent durable reconciliation path for request-finished and physically-settled occurrences. Do **not** retry the external provider automatically and do not refund already charged usage.
2. Preserve the distinction between a truly unknown external call (must remain fail-closed) and bookkeeping whose external call is known settled or never dispatched.
3. A failed `complete/endTurn` write must not be silently treated as durable success; retry/reconcile it through an explicit bounded/durable mechanism appropriate to the Worker lifetime.
4. Handle begin/reserve acknowledgment-loss safely using deterministic keys: if dispatch never started, a possibly committed reservation/turn must not become an eternal unknown provider call.
5. Add provider + real-PG regressions for transient/commit-then-error `beginTurn/reserve/complete/endTurn` cases across query/generation/document and the shared translation path, proving no duplicate provider call, no refund/double charge, no leaked concurrency and correct replay marker after reconciliation.

### Decision

U5 checkpoint 2: **HOLD** on exact head `268eeb96bfb0d7cb93444f312f365c030a9612b7`.

One aggregate correction package to **Ада**: **U5-F04–U5-F06**. Re-audit the full U1–U5 result after all three fixes; do not hand off findings separately. Business-Мира then repeats the full exact-head source checkpoint. Only a source-clean head proceeds to coordinator CI, full database regression and U5 connected acceptance. U6 remains blocked and #416 remains draft/no merge.

## Checkpoint 3 — exact head b13dd259: HOLD

Reviewed exact head: `b13dd259b555bdff5b046df9b581889d941aa5af`.  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`.  
Implementation PR: #416, branch `feature/user-ai-u5`.  
Cumulative U5 diff: **47 changed files / 27 commits**; correction 2 from checkpoint-2 head: **20 paths / 11 commits**.

Итог: **HOLD**.

Business-Мира repeated the full U5 source/contract checkpoint and continued the same-class/reverse-consumer review after F04–F06. Coordinator runtime was then launched on the stable exact head. The source continuation found F07; runtime found F08 and a reproducible F03 connected-boundary failure F09. Therefore the earlier interim statement that the source checkpoint was clean is superseded by this completed checkpoint.

### Correction-2 status

1. **U5-F04 — source-closed:** direct Search/Help uses a query-specific synthetic consultation identity; the same unknown query remains deduped, while a distinct query is not classified as the first query's replay/in-progress. Subject/account limits and concurrency remain shared.
2. **U5-F05 — source-closed:** U4/U5 route builders now pass raw path params into the pinned React Router 8.3.1 canonical helpers; fragment encoding remains separate. Regressions cover allowed colon and non-ASCII topic/post/section IDs through retrieval cards, Editor placement, grounded citations and client decode.
3. **U5-F06 — source-closed for the assigned durability class:** random owner tokens, explicit dispatch authority, idempotent bounded metadata reconciliation and output suppression preserve the distinction between never-dispatched/physically-settled bookkeeping and a truly unknown armed provider call. Wrong owners cannot close another invocation's reservation. The remaining document retry defect below is a separate interaction between completed occurrence dedupe and the index retry lifecycle.
4. Drizzle 0079→0080 semantic comparison remains clean outside the intended `workers_ai_budget` and `workers_ai_attempts` tables; snapshot parent, manifest target and privilege consumers are aligned.
5. No new raw Editor/private/session/attachment provider egress, arbitrary provider URL/tools/fetch, production provider binding/secret/cron/traffic activation, persistent transcript or task #1/#3 implementation was established.

### U5-F07 — OPEN: a known-settled retryable document failure cannot actually retry

The U5 provider and the U3 index currently disagree about the lifecycle of a retryable document inference:

1. `ForumRetrievalIndex.drainOne()` gives a document call the deterministic occurrence identity `topic + generation + model + inputDigest`.
2. `WorkersAiProvider.call()` durably completes that occurrence when the physical provider promise settles, including a settled provider failure.
3. `documentEmbedding()` maps a null provider result to `RetrievalFixtureRetryableError("Document inference unavailable")`.
4. `ForumRetrievalIndex.fail(claim, true)` therefore records the same source generation as `dirty` with bounded backoff and expects a later retry, as required by PLAN §4.8.
5. On the later claim the same generation/model/digest produces the same occurrence key. `WorkersAiAdmissionStore.reserve()` uses `INSERT ... ON CONFLICT DO NOTHING`; the completed occurrence still exists, so reservation is denied.
6. The document provider converts that denial to `RetrievalAdmissionDeferredError`; `deferAdmission()` decrements the index attempt and postpones another five minutes instead of making the planned retry.
7. No production U5 path invokes `WorkersAiAdmissionStore.cleanup()`; even a future cleanup after the 24-hour marker lifetime would not implement the current bounded retry/backoff contract.

Thus a **known physically settled retryable failure** is marked retryable by the index but cannot issue the next provider attempt. This is distinct from a truly unknown armed call, which must remain fail-closed and must not be retried.

**Required correction F07**

1. Represent retry attempts so a known-settled retryable document failure can perform one later bounded provider call after the index backoff without weakening occurrence dedupe for the same attempt.
2. Preserve fail-closed behavior for an unresolved/unknown armed provider call: no second external call while the first physical outcome is unknown.
3. Preserve charges already reserved; no refund, double charge or automatic same-request retry.
4. Keep the existing bounded `RETRIEVAL_MAX_ATTEMPTS`/backoff semantics and current-source/lease revalidation.
5. Add real-PG regressions proving:
   - first known-settled retryable document failure → due retry → exactly one second provider call → ready is possible;
   - unknown/unsettled timeout → later drain does **not** issue a second provider call;
   - duplicate replay of one attempt stays deduped;
   - retry exhaustion remains terminal/bounded.

### U5-F08 — OPEN: exact head fails project lint

Coordinator CI #10122 on the reviewed exact head fails at the first application gate:

`app/consultant/workers-ai.server.ts:300:9`
`no-useless-assignment: The value assigned to 'vector' is not used in subsequent statements`.

The query embedding path initializes `vector` to `[]`, but every path that reaches a read first overwrites it in the `try`; the initialization is therefore a useless assignment under the project ESLint contract.

**Required correction F08**

1. Remove the useless assignment without changing the F06 rule that an unconfirmed `endTurn()` suppresses the vector.
2. Keep abort/invalid-vector behavior unchanged.
3. Re-run the pinned lint before author handoff.

Because the `checks` job stopped at lint, its **Typecheck, application Test, Build, UI preview, migration metadata and Drizzle parity steps did not execute** on this head. They are not runtime evidence for checkpoint 3.

### U5-F09 — OPEN: connected U5 acceptance deterministically fails at the first positive grounded UI submit

The dedicated F03 workflow is not passing on the exact head.

Coordinator evidence:

- `User AI U5 provider connected acceptance` run #2, first attempt: failure at `tests/browser/user-ai-u5/check.py:199`;
- the failed job was rerun on the same exact head and failed **again at the same line**;
- both runs successfully prepared disposable PostgreSQL 17/pgvector and built the Worker before the failure;
- failure: Playwright waited 30 seconds for the first positive POST `/consultant` **response** after opening the admitted topic panel and filling `"What is this topic about?"`, then timed out.
- On the same head, U2 connected acceptance is green and the full database suite is green; the real-PG U5 grounded route group passes 9 cases, including the positive grounded answer. This narrows the unresolved failure to the U5 built-Workerd/browser composition or its connected fixture/synchronization rather than proving a generic Consultant route failure.

The current U5 harness does not expose enough bounded evidence to distinguish whether the submit button never became actionable, the request was sent and aborted/failed before a response, or the Workerd/provider path failed to return. The `expect_response` context can mask the original click/request failure and the workflow redirects the Worker log to a temporary file without emitting a sanitized failure tail.

**Информация не проверена:** the exact sub-cause of the first positive connected POST (not dispatched vs requestfailed/aborted vs Workerd request hang), because the current two failed jobs do not expose that boundary.

**Required correction F09**

1. Make the connected proof diagnostic before changing production behavior:
   - assert the send button is enabled before click;
   - record a bounded same-origin Consultant request/requestfailed phase without cookies, payload, actor/session IDs or private text;
   - on workflow failure expose only a sanitized Worker/fixture phase summary, never provider payloads or secrets.
2. Establish the actual failing boundary from that evidence and fix it. Do **not** merely increase the 30-second timeout.
3. Preserve the proven U2 focus/session/identity lifecycle and the production `createRequestUserAi` composition.
4. Re-run the positive grounded browser path until it observes the exact POST response and server-built citations, then continue the **entire** F03 scenario matrix; do not stop after the first now-unblocked case.

### Runtime evidence completed on b13dd259

1. Main CI #10122:
   - `checks`: **FAIL** at Lint due F08; later checks in that job skipped.
   - `database`: **SUCCESS**.
2. Database evidence: **126/126 files, 2090/2090 tests PASS**, including U5 real-PG admission and grounded-response groups; clean PG17 migrations, manifest parity, runtime privilege probes and downstream built-Worker/Better Auth smokes completed successfully.
3. U5 connected acceptance run #2: **FAIL**, and its exact-job rerun: **FAIL** at the same first positive grounded UI response wait.
4. These runtime results confirm only the checks that actually executed; they do not replace the source finding F07 or the skipped main-checks tail.

### Decision

U5 checkpoint 3: **HOLD** on exact head `b13dd259b555bdff5b046df9b581889d941aa5af`.

One aggregate correction package to **Ада**: **U5-F07–U5-F09**. Do not hand off after fixing only lint or the first browser blocker. After all three corrections, re-audit the complete U1–U5 result and same-class document retry/unknown-outcome, query/replay, route encoding, provider currentness/privacy and connected-boundary behavior, then hand Business-Мира one stable exact #416 head. Business-Мира repeats the full source checkpoint and only then relaunches coordinator CI/database/U5 connected acceptance. U6 remains blocked and #416 remains draft/no merge.

## Final checkpoint 4 — exact head d824b8fa: PASS

Reviewed exact #416 head: `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`.  
Accepted U4 base: `f93a602df6634285ab4960151f4fba09e72888cb`.  
Cumulative U5 diff: **47 changed files / 31 commits**.

Итог: **PASS**.

Business-Мира completed the repeated full exact-head U5 source/contract checkpoint **before** launching coordinator runtime. Correction 3 was independently checked against checkpoint-3 findings and the cumulative U1–U5 boundaries; same-class document retry/unknown-outcome, query/replay, path canonicalization, settlement ownership/reconciliation, privacy/currentness, migration/schema/privileges and connected-harness boundaries were re-audited. No new confirmed source defect remained.

### F07–F09 closure

1. **U5-F07 CLOSED.** Document admission now separates the stable logical document-generation scope from the exact index claim attempt. The same attempt remains deduped; an unresolved attempt in the same document scope blocks a second physical call; after a known physical settlement a later bounded index claim can reserve exactly one new attempt. Existing source/lease revalidation, account/per-subject accounting, backoff and maximum-attempt semantics remain intact. Real-PG coverage exercises known failure → due retry → second call → ready, unknown/unsettled → no second call until settlement, duplicate attempt dedupe and exhaustion.
2. **U5-F08 CLOSED.** The redundant query-vector initialization is removed without weakening abort/invalid-vector or F06 settlement suppression. Fresh coordinator Lint is PASS.
3. **U5-F09 CLOSED.** The original connected failure was established as two harness/lifecycle interactions, not a reason to weaken production guards:
   - the first positive case submitted before the accepted initial loader/header observation had reconciled, and its request was correctly cancelled as stale; the U5 harness now uses the same `networkidle` readiness boundary as accepted U2 before opening the panel;
   - the later fixture poll used synchronous `time.sleep`, starving synchronous Playwright routing callbacks; it now pumps Playwright events with `page.wait_for_timeout(20)` under the same bounded poll deadline.
   Production Consultant auth/currentness/focus guards and the 30-second POST timeout are unchanged. Diagnostic output is privacy-bounded and allowlisted; no cookies, request bodies, actor/session IDs or private canaries are emitted.

### Cumulative source/contract result

1. F01–F09 are **CLOSED** on this exact head.
2. Provider creation remains signed-in POST only and requires the explicit binding, valid policy, separate valid admission/identity keys and enabled Consultant. Guest/GET/SSR/off/config-invalid paths do not create provider/admission calls.
3. Provider egress remains bounded to the submitted question and current public evidence/document projection. No raw Editor body, hidden/private record, profile/session/JWT/attachment payload, arbitrary provider URL, tools or model-authored link authority was introduced.
4. Grounded output remains bounded plaintext; evidence IDs are untrusted model data; final citations are built server-side from current public sources and late session/disclosure/source checks remain authoritative.
5. F04 query-specific direct replay isolation, F05 React Router 8.3 canonical path encoding and F06 durable owner-token/dispatch/reconciliation semantics remain intact.
6. Semantic 0079→0080 schema comparison adds only `workers_ai_budget` and `workers_ai_attempts`; snapshot parent/journal, production manifest and table-level runtime privilege consumers are aligned. F07's nullable hashed `document_key` does not require a column-grant delta.
7. No production Workers AI binding, secret, cron, traffic activation, persistent transcript or task #1/#3 implementation is part of U5.

### Coordinator runtime evidence on the same exact head

1. Main CI **#10130** / run `47000411793`: **SUCCESS**.
   - accepted migration history guard: PASS;
   - Lint: PASS (0 errors; one pre-existing unrelated unused eslint-disable warning);
   - Typecheck: PASS;
   - application Test: **262/262 files, 3521/3521 tests PASS**;
   - production Build: PASS;
   - UI preview build: PASS;
   - migration metadata: PASS;
   - Drizzle schema parity: PASS.
2. Database job: **SUCCESS**.
   - disposable PostgreSQL 17 + pgvector;
   - **126/126 files, 2094/2094 tests PASS**;
   - `forum-retrieval-index`: 35/35;
   - `forum-retrieval-source`: 3/3;
   - U5 real-PG provider lifecycle group PASS;
   - production schema manifest parity: **79 public tables**;
   - runtime privilege positive/negative probes, split-authority provisioning, credential diagnostics/recovery/bootstrap, Worker/Hyperdrive, Better Auth/Complaints, AccountState and Owner protected-resource smokes: PASS.
   Expected negative-probe SQL errors in the PostgreSQL container log are not test failures; the owning probe steps completed SUCCESS.
3. Dedicated **User AI U5 provider connected acceptance #4** / run `47000417512`: **SUCCESS**. The built production Worker + disposable PostgreSQL 17/pgvector + real Better Auth/repository/admission/currentness + Chromium path completed the full matrix with the explicit marker:  
   `PASS: U5 connected production-composition, privacy, currentness, admission and replay`.
4. The `run:acceptance` event also actually executed **22 acceptance workflows**, all SUCCESS; active=0, failures=0. This includes U2 Consultant, U4 retrieval and the path-matched auth/account/attachment/moderation/monitoring regressions. Skipped duplicate dispatches are not counted as evidence.
5. PR head was re-read after completion and remained exactly `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`; #416 remains open draft with no merge.

### Decision

**U5 coordinator PASS** on exact #416 head `d824b8fa85de9d9eeeb6eb50ab0fe1bc774e8628`.

- U1–U5 accepted stacked state is now the lower stage for U6.
- #416 remains an intermediate stacked draft/no separate merge.
- U6 is **unblocked** for Business-Лёва under the existing owner assignment.
- U6 must remain repository/local-first and must not activate production provider binding, secret, cron or traffic without the separate owner/Stage-6 permission in the accepted plan.
- Because Business-Лёва authored U5 and owns U6, he cannot serve as the final independent whole-feature reviewer. A different independent reviewer is required after U6 and coordinator whole-feature acceptance.

