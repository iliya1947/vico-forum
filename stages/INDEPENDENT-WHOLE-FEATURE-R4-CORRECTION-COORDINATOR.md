# R4 correction — coordinator source/blast review

Implementation PR #373 exact:
`7ec3c5d212bc3e0686915bd819a9bc117d056bbf`

Correction parent:
`806f5454206055158ac0d3aed9d9b00121d22223`

Current main during review:
`9f8053057c8beb840c096c0c335e15e582813cfd`.

The current main advance is log-only (`AGENT_LOGIC_ERRORS.md`); no relevant runtime, route, product, PLAN or source-of-truth behavior changed.

## Result

**SOURCE / BLAST-RADIUS HOLD.**

The complete one-commit correction and its direct blast radius were reviewed. R4-F02, R4-F03 and R4-F04 are closed at source level. The password-reset path reported as R4-F01 is also source-closed.

One additional confirmed current-task defect was found while checking the full Auth/Settings mail blast radius:

### R4-C01 — accepted synthetic mail remains browser-inaccessible for other current auth/account flows

The new preview mail bridge accepts only `password-reset` messages. The shipped controller therefore provides a browser path only for password recovery.

Current P3 interaction coverage still reaches other existing mail-linked user flows by reading internal test-runtime proofs and navigating directly:

- registration / resend email verification uses `verificationProofFor(...)`;
- password creation for a Google-only account uses `credentialProofFor(..., "password-create")`;
- both phases of own email change use `emailChangeProofFor(...)`.

Those are current product flows in the existing Auth/Settings scope, not future groundwork. Their real product pages already consume and scrub the proof from the browser address; the missing piece is a shipped browser-accessible synthetic-mail transition.

This is one generic preview mail-access gap, not three unrelated defects.

## Confirmed source closures

1. **R4-F01 password recovery — source closure confirmed.**
   Accepted synthetic password-reset mail is observed locally, exposed to the controller only by opaque message ID, opened inside the same live fixture through the real reset-password route, and the proof-bearing fragment is withheld from controller/share state until the product page scrubs it.

2. **R4-F02 relative application HTTP — source closure confirmed.**
   String fetch and XHR addresses now use the current virtual forum address. Concrete generated application routes win; existing native Pages asset resolution remains physical. The same resolver is installed before product imports in the public runtime and diagnostic roots.

3. **R4-F03 Router-generated HTTP results — source closure confirmed.**
   `Response` and React Router `isRouteErrorResponse` values are normalized into HTTP Responses while aborts and unexpected execution exceptions stay distinct. XHR receives those HTTP responses through the same fetch dispatcher.

4. **R4-F04 draft Blob lifetime — source closure confirmed.**
   Draft presentation now has an optional lease lifetime with per-reference/mode sharing and final-consumer release. The real attachment and inline-image presentation consumers use it in P3; published resources keep their existing lifetime and production resolver remains synchronous.

## Blast radius / scope

Correction is one commit, 19 files (17 modified + 2 added), with no schema, dependency, PLAN or production-storage change.

The review covered:
- preview mail observation/controller/runtime and real verification/reset/account consumers;
- virtual/physical URL resolution, fetch/XHR and generated resource error handling;
- attachment resolver/provider, both shared presentation consumers and preview URL registry;
- added unit/integration/browser regression surfaces;
- current Auth/Settings interaction coverage that depends on issued mail proofs.

No other confirmed current-task source finding was found in the reviewed correction/blast scope.

## Execution status

Local exact-head execution is unavailable in the coordinator environment because the repository cannot be fetched through the current network/DNS path. Lena also reported no local execution.

Therefore source inspection does **not** establish typecheck/lint/unit/browser PASS. Coordinator CI/acceptance must not run while R4-C01 remains open.

Next: one unified correction of R4-C01, then a fresh complete corrected-head source/blast review before any coordinator execution gates.
