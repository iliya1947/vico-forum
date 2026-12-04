# Corrected final gates — coordinator execution R2

Final implementation PR #373 exact:

`fbea5ba11317b64b62a7316f42cb12161a7a82eb`

Pre-gate correction source/blast-radius:
**PASS**, evidence `stages/FINAL-CORRECTION-GATES-COORDINATOR-R1.md`.

## Fresh gate result

**HOLD.**

Primary fresh acceptance set on exact head:
- **22/22 non-skipped acceptance/control workflows SUCCESS**;
- canonical UI preview browser acceptance run **47237803838** — SUCCESS;
- all connected/browser acceptance in the primary set — SUCCESS;
- FC-GATE-F01 is therefore execution-level closed.

Primary CI run **47237809781 / #10155**:
- exact head verified: `fbea5ba…`;
- `database` job **144721293617 — SUCCESS**;
- `checks` job **144721293904 — FAILURE**.

Within `checks`:
- migration/protection prechecks PASS;
- `pnpm lint` PASS with only the inherited `app/forum/ui.test.tsx` warning;
- FC-GATE-F02 is therefore execution-level closed;
- `pnpm typecheck` FAIL;
- later CI checks were not executed because the job is fail-fast.

A duplicated CI run **47237951242 / #10159** independently reproduced the same typecheck failure in `checks`; it does not represent a distinct defect.

## FC-GATE-F03 — React Router delegate args type mismatch after Wrangler types

**Current-task defect.**

File:
`app/ui-preview/p0/action-bridge.ts`.

Fresh CI errors:

- line 105: `delegate(id, serverArgs)`
- line 143: `delegate(id, serverArgs)`

Both:
`TS2345`: object with
`request: Request<CfHostMetadata, Cf>`
is not assignable to
`ActionFunctionArgs<Readonly<RouterContextProvider>>`,
whose request is seen as
`Request<unknown, CfProperties<unknown>>`.

The failure occurs after `wrangler types` regenerates Cloudflare runtime globals and then `tsc -b` checks the bridge.

Source diagnosis:
- `PreviewServerDelegate` currently requires `ActionFunctionArgs`;
- `normalizePreviewEntryArgs` / `cloneRequest` are typed through the ambient global `Request`;
- the regenerated Cloudflare global `Request` specialization does not match the `Request` specialization exposed through React Router's public `ActionFunctionArgs` contract;
- the same delegate is used by serverAction and serverLoader delegation, hence both call sites fail.

Exact React Router **8.3.1** source confirms `ActionFunctionArgs` extends its public data-function args with a Fetch `Request`; this is a type-contract mismatch at the adapter boundary, not evidence of a runtime request failure.

This is current #369 implementation scope because the affected bridge was introduced/changed by the final preview correction chain and full typecheck is a required final gate.

### Done criteria

Correction must:
- make the preview server delegate/normalized entry args type-compatible with React Router's public loader/action argument contract after current `wrangler types`;
- preserve the existing runtime semantics already source-reviewed: normalized URL/pattern/params/context, cloned request body/headers/signal, Origin behavior, abort semantics, clientAction/serverAction and clientLoader/serverLoader delegation, Framework-visible payload/error/redirect/status behavior;
- avoid a broad unsafe cast that merely suppresses the mismatch without preserving the public contract;
- keep action and loader delegation aligned rather than fixing only one call site;
- pass full `pnpm typecheck` after Wrangler type generation.

After correction, the full CI must be rerun from the beginning because the current `checks` job stopped at typecheck; later P0/P1 proof, full unit suite, builds, canonical Chromium-in-CI, artifact provenance and schema/parity checks are not PASS from this run.

## Duplicate label-control failures

Repeated external one-shot label events created duplicate CI/acceptance runs.

Two duplicate `Manual PR test controls` runs failed. Confirmed example:
run **47238191974 / #451**, consume-label job **144722620754**:
`gh api DELETE .../labels/run:acceptance` → **404 Label does not exist**.

The workflow is intentionally a label consumer and performs a non-idempotent DELETE. Another consumer had already removed the same one-shot label. This is a duplicate-trigger/process artifact, **not a #369 product/implementation defect**, and does not invalidate the successful acceptance workflows or create a correction requirement inside #373.

No duplicate acceptance product/browser failure was observed.

## Gate status

- Correction source/blast-radius: PASS.
- Fresh primary acceptance: **22/22 PASS**.
- Fresh primary CI database: PASS.
- Fresh primary CI checks: **HOLD on FC-GATE-F03**.
- Coordinator final PASS: not issued.
- Mark independent review: do not start.
- Owner merge/P6: blocked.

Next separate step:
hand Lena **one correction package FC-GATE-F03** on exact `fbea5ba…`.
