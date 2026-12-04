# FC-GATE-F03 — correction candidate and verification blocker

Implementation #373 exact `15b21a8c808cfadea842b994e43baddf332e6e42`, parent `fbea5ba11317b64b62a7316f42cb12161a7a82eb`. One commit. HOLD; author verification incomplete.

## Source correction

- React Router 8.3.1 public LoaderFunctionArgs and ActionFunctionArgs extend the same DataFunctionArgs with Fetch Request. The existing normalizePreviewEntryArgs returns the input args type T; the specialization was lost at cloneRequest(request: Request).
- Verified pinned Workerd v1.20260908.1 generated-snapshot/index.d.ts: Request<CfHostMetadata, Cf>.clone() returns Request<CfHostMetadata, Cf>. The helper now takes and returns ActionFunctionArgs["request"], preserving the router's specialization. Both action and loader delegate paths use the same helper, with no type assertion added.
- The runtime body of cloneRequest is unchanged, including clone(), own headers and Origin; normalization, request body/signal/abort, pattern/params/context, memoization, payload/error/redirect/status and the server pipeline are untouched. The entire implementation delta is a type annotation and explanatory comment. Full recursive tree comparison confirmed one modified file, 1407 other entries unchanged, no additions/deletions; compare one ahead/zero behind. Ref verified.
- Previous author source-check omission recorded in both error logs (main log-only commit `6804f7c279e54f82b4c310e04e9e7f6ec2883212`).

## Mandatory local verification blocked

The assigned full local pnpm typecheck (including Wrangler generation) and relevant action-bridge/route-adapter tests could not execute. Checked local environment: Node v22.16.0, tsc 5.8.3, pnpm absent, no local checkout or project node_modules/package cache; registry.npmjs.org DNS resolution fails. Project requires Node 24.21.0, pnpm 12.3.4 and TypeScript 5.9.3. GitHub source connector works but does not provide a project execution environment.

No CI or acceptance label was added. No local typecheck/test PASS claimed. The correction is source-grounded, not a verified closure of FC-GATE-F03. The prior acceptance and lint evidence applies to parent only.

## Escalation

Mira must arrange the specifically required local verification with an authorized agent/environment capable of checking out this exact head, or resolve the verification constraint with the owner. Only after author verification is complete may normal source/blast-radius review and full fresh gates proceed. Lena STOP at this concrete environment blocker; no PLAN or runtime architecture change.
