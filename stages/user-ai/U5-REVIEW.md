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
