# Лена — UI progress preview

## P3 interaction matrix — ACTIVE

Accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`. Implementation Draft #412. Continue complete PLAN §14–16 P3 scope.

### P3 runtime composition — source implementation / interaction matrix still ACTIVE

- Draft #412, branch `feature/ui-progress-preview-p3`, accepted P2 base `57637a768ce71161289b20c7e088a9e54c19b015`.
- Prior checkpoint `dbe3a2e96561b997c5c09bd40175eaabdec25360`: total P3 diff 17 files / 5 commits, no divergence. This step 16 files / 3 commits.
- 87 route-entry cases remain matched to generated IDs and concrete paths. Route probes now use the actual P3 root middleware + fresh providers rather than a separately initialized test context. Corrected previous hidden-topic test expectation: original clientAction returns inspector redirect, not server-action JSON.
- Unpublished `pnpm ui-preview:p3-build` candidate at `dist/ui-preview-p3`: original generated routes, one P2 controller, shared existing P1 fetch/XHR dispatcher, root middleware initializes supplied context from request metadata (does not consume body), awaits downstream and finalizes in finally. 42/42 existing context registrations remain exact. Native Pages address/document adapter retained. Baseline/actor and 21 capability scenarios selected by validated bootstrap fields. New document resets local state; no new published entry.
- Native attachment port now resolves admitted current draft/published references against the same P2 metadata/bytes, including uploaded bytes and unavailable profiles. Existing production resolver still returns the same HTTP URLs; nullable presentation only represents unavailable local bytes and reuses existing translated unavailable message. P0/P1 fixed-list resolver still throws on missing references as before. Blob URLs released at document disposal.
- Added source-level integration checks for screen→HTTP sign-out→protected route, per-request finalization, upload→Blob→cancel/reset and storage/bucket fault. No executed tests, typecheck, candidate build, Chromium or CI by Lena. Source registration/diff and affected direct contracts checked; browser bundle/runtime correctness not verified. Do not claim P3 PASS or that every visible control works.
- Next within P3: close actual Better Auth native redirect/navigation and missing credential lifecycle endpoints (password reset/create, email change, explicit Google link/unlink); handle native private evidence/hidden attachment links through existing authorized handlers; finish every visible action's input/result/error/pending coverage including actual client controls. Then full P3 self-check and handoff to Mira. No P4/P5/Stage 6.

No CI; handoff to Mira only after full P3 author self-check.

### P3 Auth lifecycle continuation — ACTIVE

- Exact Draft #412 head `dec1fac46fdae83a1668c43dd18f1589fbf0f192`, accepted P2 base unchanged. This step adds four files / three commits to prior P3 composition.
- Local credential capability now handles the four canonical request/reset/create password endpoints via existing Auth route; rejects old native GET token callback; request-reset remains neutral, own creation requires fresh current identity/session; controller-local proof expiry/consumption, password overlay and revocation flow; canonical deliverLifecycleMail reused. Existing Settings reader sees updated methods/credential state, sign-in consumes the same local account overlay.
- Three authored regression cases cover neutral request/own refusal, path/method/destination boundaries and credential creation through real Auth and Settings route. Source contracts inspected; tests/typecheck/build/CI not executed by Lena. Full browser flow is not yet demonstrated.
- Local mailbox capture + additional recovery regressions attempted as one package, tool blocked that call. No claim that mailbox was written. Browser access to synthetic mail links still needs a preview-controller-only path, not exposed HTTP proofs or persisted bootstrap.
- Next: finish remaining Auth lifecycle (email change, explicit Google link/unlink, native navigation and preview mail interaction), private native resources, then all other P3 interactions. The credential part is partial, not an author PASS or P3 handoff. Preserve prior runtime composition scope; no P4/P5/Stage 6.
