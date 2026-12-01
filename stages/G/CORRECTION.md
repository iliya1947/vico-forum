Этот файл хранит результат correction Stage G, выполненного Леной.

# G-F01/G-F02/G-F03 — correction

- Implementation PR: #411.
- Previous reviewed head: `85981e283e268b3ac3622a259ea28136e7fc540a`.
- Corrected stable head: `c17adb3594856bdba4450120cf007ab9db8f2b04`.
- Accepted F base: `e0a022f7acd07aeefc3d632a135e530fa32b4b11`, unchanged.
- Scope: all 13 Stage G writes, corrections only; H/I and Stage 6 not activated.

## G-F01 — causal dependencies

Confirmed measure preparation reads the global authz History position and exact target raw authorization. The existing reducer already advances proven authorization effects; the missing edge was in manifest generation and decoding. Added one explicit authorization read dependency to measure snapshots and one shared symmetric conflict predicate for write/write and read/write, not read/read. Both prepare_task and readPreparedTask use it for after and cross-bulk independence; selectPreparedAccount binds the exact generated dependency list. Existing account/measure resource keys and previous Stage F dependencies remain unchanged. No live rebase or alternate writer. Older pre-correction measure inspection artifacts require reinspection; Stage 6 not activated.

DB regression covers real role rename on an assigned role → create_measure, after=[0], actual committed continuation and target/role readback; bulk auth+measure rejected by manifest decoder in both orders. Existing independent-account bulk execution remains with an explicit decoder assertion. Connected browser regression exercises actual inspection and prepare_task rejection in both orders and compound execution; lifts its created measure using canonical tool afterward.

## G-F02 — local publication observation

Confirmed result/observeWrite may return pending receipt-unavailable/receipt-unverified, and read-side receipt-state-changed is also pending. Shared local observation helper uses monotonic 20-second elapsed deadline, one-second delay and remaining-budget HTTP timeout. It retries only read_request_status/read_task_status on these exact pending publication states. Original immediate foreign/revoked denial calls and not-dispatched/skipped assertions remain; no retry of terminal errors or write dispatch. Both Stage B readbacks, Stage D explicit task receipt and all Stage E/F/G progress callers use this helper. Existing await_terminal handles initial execution pending. Production ingress/transport, Worker fixture and receipt semantics are not changed for this finding. All 406 existing browser assert/phase-marker lines remain in original order; new regression assertions added.

## G-F03 — occupied slug

Initial account preparation throws the existing AuthorizationRoleSlugConflictError; read classifier returns conflict/role-slug-in-use. Locked execution preparation continues to throw AccountCommandStale if the slug has become occupied after preparation; serialized canonical authz mutex and native unique constraint remain authoritative. DB regression covers actual competing web creation, classification, stale prepared write and absence of duplicate effect; browser checks actual occupied-slug inspection.

## Self-check

Compared final Stage G (21 files against accepted F) and correction delta (7 files against previous HOLD head), reviewed original Stage G changed code and correction paths across canonical authz/registration/measures/lifecycle writers, caller-owned transaction and live grant/claim admission, account facts/reducer/receipt/status, shared manifest producer/decoder, closed schemas, DB and browser scenarios. No migration, dependency, permission catalog or production transport change. Reviewed shared dependency graph, explicit same-account serialization, independent different-account measure groups, receipt-only status path and all direct publication observation sites. Source-level check of new tests includes canonical web writer return type, fixture target identity and exact assertions. No further confirmed blocking finding from this source inspection.

**Информация не проверена:** actual compiler/lint/unit/DB runtime, browser scheduling and adequate timeout in runner, connected Stage G outcomes; CI/acceptance neither launched nor analyzed by Лена. This is not coordinator PASS. Мира owns the complete exact-head coordinator checkpoint. Stage H stays blocked until PASS.

## Correction G-F04

Stable exact head `4873f2cbb940940ce27bf2594a70d2ac8fc2e29b`. Confirmed the original fixture returned 405 before application routing for every Stage G ordinary web POST. Reused the existing `createApplication()` composition (same entrypoint seam used by auth-02b acceptance), without new route handlers or fake responses. Fixture delegates exactly the five canonical POST route families used by the driver: authorization, registration settings, admin measure, own measure appeal and Owner deactivation. The original Request including real browser cookie, Origin, method and body is passed unchanged; normal locale middleware, Better Auth session lookup, server-bound Owner, canonical route action and native repository run in the application. Both DB bindings must identify the disposable fixture DB/public schema before web delegation; synthetic Owner binding comes from the same fixture config as OAuth and mail is explicitly disabled. The existing fixture auth/MCP/webhook/GitHub/GET paths, fallback 405 and external-network guard remain intact. No production change.

Source self-check: traced every web_post call in check.py to the delegated canonical routes in app/routes.ts and their actual action implementations, including exact status/body expectations, form field names, session actor, target IDs, Owner binding and real web↔MCP state transitions. Checked canonical application context setup, virtual server build precedent in auth-02b, both Hyperdrive workflow bindings, disposable seed, unchanged source assertions and Cloudflare composite include. Compared correction against prior G reviewed head: only worker-entry.ts changed, accepted F and remaining 21 Stage G files unchanged. Prior source findings/fixes unaffected. Actual build, session continuity through the full Worker composition, SSR and connected runtime behavior are not verified; CI/acceptance not launched or analyzed by Лена. Мира owns new checkpoint.

## Correction G-F05

Stable exact head `3dfcc6c393a336e600b2c59ea9c64eb217688660`. Confirmed first private-profile read stores transaction_timestamp-derived observedAt, while ingress rereads the canonical projection after publication. Exact full-projection equality therefore treated observation-clock movement as a meaningful change. Added sameReadProjection: only for read_owner_user_private_profile, both projections must be records with string observedAt; compare all fields except that single top-level clock. All other tools retain canonical exact equality; nested timestamps, lifecycle, session counts/status/expiry, identity and History remain compared. No output projection, grant/admission, publication, receipt, native lifecycle writer or browser driver change.

Added actual canonical-reader PostgreSQL regression on the existing disposable Stage G schema: successive distinct observation times with unchanged state; unchanged strict comparison for other tools; malformed projection rejected; real session creation/expiry and History change detected; token excluded; native deactivation receipt matched to retained private lifecycle; repeated retained read stable; foreign actor denied. Reviewed owner profile transaction clock, history reader, projected allowlist, canonical reader and ingress publication path. Compared exact head against previous reviewed G head: only canonical-reads.server.ts, overview-ingress.server.ts and forum-control-stage-g.test.ts changed; verified unrelated source bytes unchanged by reconstructing prior files. Accepted F base unchanged. Previous full Stage G source review remains applicable to unchanged files.

**Информация не проверена:** actual DB regression, compilation and connected runtime, including lifecycle parity/retention and original-session-termination. CI/acceptance neither launched nor analyzed by Лена. Мира owns the complete exact-head checkpoint; G remains HOLD until PASS.
