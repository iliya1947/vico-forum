# User AI — strict full review point 9: C2 client consultation state

Frozen implementation: `#403 5f4e93397137d3b892f757422d57e3c49a52df59`.
Current-main reference at point start: `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

Fresh source review only; old review verdicts are not evidence.

## 14/14 point-9 checks

| Check | Result | Fresh source evidence |
|---|---|---|
| 9.1 State location | **PROVEN (source)** | `createConsultantStore()` is created by `useState()` inside the mounted `ConsultantProvider`; it is neither a module singleton nor shared with Search/Help. |
| 9.2 No forbidden persistence | **PROVEN (source)** | No Consultant production addition uses localStorage/sessionStorage/indexedDB/cookies. In-tab state is plain memory. Durable admission schema contains only pseudonymized operational keys/counters; no question/query/prompt/answer/transcript/result/body columns are introduced. |
| 9.3 Finish clears consultation | **PROVEN (source)** | `store.end()` cancels/aborts the pending turn, increments generation and sets consultation=null; Finish button also closes panel and returns focus. |
| 9.4 Logout clears state | **PROVEN (source)** | Auth-session notification suspends and revalidates; guest loader identity becomes null and `observeIdentity(null,null)` calls reset. Credential-layout transition also unmounts/reset-cleans the store. |
| 9.5 Account switch clears state | **PROVEN (source)** | Actor or session-binding change causes `observeIdentity()` -> `reset(actor,binding)` -> pending abort, revoked=false, consultation=null. Server expected-actor/session guards independently reject stale tab identity. |
| 9.6 Session revoke response | **PROVEN (source)** | Client maps server 401/409 to `revoked`; accepted pending turn executes `store.revoke()` which aborts, sets revoked=true and deletes consultation, then forces canonical revalidation. |
| 9.7 Session rotation / renewal | **PROVEN (source)** | Binding is SHA-256 over actor + opaque session ID: same-session renewal preserves state; a different session ID changes binding and resets state. Persisted session token/expiry still receives server-side freshness checks. |
| 9.8 Permission downgrade | **PROVEN (source)** | Every new loader authorization observation triggers conservative `invalidateObservation()`: cards/results/replay are dropped and pending is aborted while consultation ID/questions/draft remain. Next request is server-authorized from current permissions; protected target routes also re-guard natively. |
| 9.9 Navigation / page-context change | **PROVEN (source)** | Client navigation/locale observation keeps the same consultation but clears old result/replay/pending and sets page to `none`; contextual entry `start(actor,page)` replaces bounded page and cancels stale pending work. Editor sync carries only bounded section/tag IDs. |
| 9.10 Late response fencing | **PROVEN (source)** | `accepts()` requires exact pending object, non-aborted signal, actor, binding, non-suspended/non-revoked state, generation and consultation ID; `append()` additionally requires exact returned consultationId+turnId. |
| 9.11 Duplicate / old-generation result | **PROVEN (source)** | Any cancel/reset/suspend/end increments generation and aborts pending. After one accepted result pending becomes null, so stale/duplicate append/fail/replay cannot mutate the store. |
| 9.12 Pending / replay lifecycle | **PROVEN (source)** | `prepare()` allows one pending turn, clears prior result/replay, adds bounded question history. 202 marker calls `settleReplay()` and stores only `in-progress` / `completed`; marker is explicitly non-recoverable and starts no automatic request. |
| 9.13 Explicit next turn after replay | **PROVEN (source)** | After replay marker, only a fresh user draft+Send can call `prepare()` again; it creates a new random turnId. There is no automatic retry/recovery loop in the store or panel. |
| 9.14 Search/Help enrichment isolation | **PROVEN (source)** | Search related and Help related state live in independent component `useState/useRef/AbortController` fences in `retrieval-view.tsx`; they do not import or mutate Consultant store and are cleared on identity/navigation/background changes. |

## State lifecycle

The in-tab state machine is:

`actor + session binding`
→ optional `start(page)`
→ bounded draft
→ `prepare()` creates one pending turn + AbortController + current generation
→ one of `append / fail / settleReplay / revoke`
→ navigation/authorization observations can `invalidateObservation`
→ background can `suspend`
→ Finish/pagehide/unmount can `end/reset`.

Cancellation increments a generation before aborting the old controller, so a promise that ignores/loses its abort cannot publish into the new generation.

## Identity and account lifecycle

1. `consultantSessionBinding()` is a domain-separated SHA-256 digest of actor + opaque DB session ID, never the bearer token.
2. Same-session renewal keeps the binding; different session ID/account changes it.
3. `ConsultantForumBoundary` receives a fresh random authorization observation from the locale-boundary loader.
4. Actor/binding mismatch resets the entire consultation.
5. Observation/navigation changes conservatively discard result/replay/pending without discarding bounded question history or unsent draft.
6. BroadcastChannel carries only the literal `"changed"`; no identity/session/consultation data is broadcast or stored. Focus/visibility revalidation is the fallback when BroadcastChannel is unavailable.

## 401/409 revoked anti-confirmation

A possible sticky-revoke concern was investigated instead of assumed:

- client maps both 401 and 409 to `revoked`;
- `revoke()` sets `revoked=true`, and `resume()` by itself does not clear it;
- server-side 409 is emitted only for expected-actor or expected-session-binding mismatch;
- expected-session binding is derived from actor + canonical session ID.

Therefore a legitimate 409 necessarily means the subsequent canonical loader observation has a different actor and/or binding; `observeIdentity()` then executes `reset(...)`, which explicitly restores `revoked=false`. Permission/disclosure changes are not encoded as 409; they are handled through current disclosure/fallback/final-boundary checks.

No unresolved point-9 observation remains from this seam.

## Persistence boundary

Production additions were mechanically scanned for browser persistence APIs:
- `localStorage`: 0
- `sessionStorage`: 0
- `indexedDB`: 0
- direct Consultant cookie persistence: 0

`0080_workers_ai_admission.sql` does not introduce question/query/prompt/answer/transcript/result/body storage. It stores operational HMAC-derived account/subject/consultation/turn/occurrence/document identities, budget counters and lifecycle timestamps. `WorkersAiProvider.identity()` HMAC-pseudonymizes non-account identities before admission storage.

That durable operational admission state is reviewed again under later replay/accounting points; it is not treated as browser consultation memory.

## Search / Help isolation

`SearchRelatedResults` owns only:
- identity-correlated request key;
- attempted key;
- AbortController;
- current related cards.

`useHelpRelatedFence` owns only:
- random requestId;
- actor/binding/locale;
- settled location/authorization observation.

Both are separate from Consultant store, invalidate on stale identity/navigation/background conditions, and never copy their result set into Consultant memory. Consultant may later receive the **current page/query context** only when the user explicitly opens a contextual Consultant entry.

## Point-9 observation census

After all 14 planned C2 subchecks and the 409 anti-confirmation, **no unresolved new C2 observation remains to send for qualification from this point**.

This does not classify facts from other review points.

## Point-9 closure self-check

- planned C2 concerns represented: 14
- completed: 14
- client persistence APIs used by Consultant: 0
- hidden Search/Help → Consultant memory bridges: 0
- unresolved state-generation/identity seams: 0
- old-review verdicts used as proof: 0
- runtime/CI used as proof: 0

Later test/browser points still independently verify these source conclusions.
