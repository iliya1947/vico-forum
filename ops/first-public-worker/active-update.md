# Update the already-live Stage 6 Worker
This is an independently reviewed replacement for the disabled production-worker-rollout.yml only for the exact existing zero-zone Vico Forum account and Worker. It does not modify the disabled legacy workflow or the first-launch/recovery reservation. No previews, custom domains, new Worker, database write, force deployment, or paid-plan change.

## Find the current A100 deployment UUID
Dispatch `discover` from reviewed `main` with `expected_sha` and the expected A version UUID only; leave the deployment, candidate, attestation and confirmation fields blank. The sole discovery job uses the existing protected Cloudflare credential to re-read the exact Worker, zero-zone account and active mapping. It prints the deployment UUID only for a unique current A100 mapping with no staged candidate. No database, Hyperdrive, package, reservation, upload or deploy step runs. A stale or ambiguous mapping holds rather than guessing.

## Before either write dispatch
* Review and accept the exact current main SHA. Make sure other GitHub runs in the production-worker-rollout group, Cloudflare Builds and other operators will not deploy concurrently. Cloudflare's deployment API is not compare-and-swap and GitHub can replace an existing pending run even with cancel-in-progress disabled.
* Confirm the existing Cloudflare token's whole-account Zone Read scope and that the complete source account has no zones, not merely no visible zones under a scoped identity. Confirm Worker by immutable ID, previews off, initially A at 100%, and the exact active deployment UUID. A is the rollback anchor, not a certification that A is healthy.
* Keep protection rules for production-db and production-worker. Do not change them if the workflow holds.

## Stage: normal traffic stays on A
Dispatch mode stage with the reviewed SHA, A and current deployment ID, blank candidate and attestation, and confirmation stage-active-vico-forum. The DB and Cloudflare read-only attestations are fresh and tied to this run. Two independently built package proofs must match a new one-shot operation claim (manifest, modules and package contract). The write job uploads to the existing immutable Worker with deploy=false, verifies the exact resulting code/bindings, then asks once for A100/B0. It must read back precisely A100/B0; no substitute percentage or force/retry is accepted.

The workflow's automated override smoke checks root negotiation, English home/Questions and exact reserved CSS/JS bytes. This is not a Free-plan performance result and does not prove the override served B. The successful stage receipt stores the exact candidate and A100/B0 deployment, plus the automated smoke scope. It is created by a separate GitHub-only job.

## Confirm the real candidate before promotion
Use the documented Cloudflare-Workers-Version-Overrides dictionary header with worker key vico-forum and B's exact UUID. Supply the header on every test request (HTML, assets, and React Router .data). Do not enable preview URLs. Confirm the exact B ID for the representative dynamic invocations in Workers Logs $workers.scriptVersion.id and check outcome/CPU; a 200 alone can be A if override propagation has not reached the point of presence. Do repeated EN/RU/HE guest home/Questions/sign-in page loads, with no credentials and an ordinary browser's guest cookies; check normal traffic is still A, meaningful visible content, actual static loads and click-through. No exceededCpu/1102 on the observed B samples. Check unauthenticated protected reads still refuse safely; login/Google OAuth and authenticated actions require their own live acceptance and are not implied by guest evidence.

Only after that, dispatch mode promote with the same reviewed SHA, original A UUID, current staged A100/B0 deployment ID, exact B UUID, attestation followed as B's UUID/observed-at-zero-en-ru-he-no-cpu, and confirmation promote-active-vico-forum. The stage run, immutable receipt and proofs, current traffic, Worker identity, bindings and automated override smoke are all rechecked. One B100 change, exact active readback and unpinned public smoke must pass. An ambiguous write or bad public smoke means HOLD plus readback, no automatic resubmission, cleanup or rollback. A later rollback requires separate authorization and current-state verification.

Cloudflare references: https://developers.cloudflare.com/workers/versions-and-deployments/version-overrides/ ; https://developers.cloudflare.com/workers/observability/logs/workers-logs/ ; https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/ . The product docs and Wrangler support 0-percent selection despite the REST schema's higher documented minimum. If the provider rejects or changes the mapping, leave the normal traffic on A.

### Replacing a held candidate at zero percent

If the probe of B does not meet the CPU gate, leave A at 100% and keep the
existing deployment and immutable receipt. A newer exact reviewed main can
stage C without a separate production traffic transition: use `mode=stage`,
the exact currently active A100/B0 deployment UUID, A as `baseline_version_id`,
B as `held_version_id`, and `confirmation=replace-held-vico-forum`. Leave
`candidate_version_id` and `override_attestation` blank. The runner checks
the exact two-entry split repeatedly and requires a distinct new C before
making one A100/C0 write. If any check or readback is ambiguous, stop; do
not remove B or retry blindly. Normal requests stay on A throughout, and
historical deployments and tags are not deleted. Then independently verify
C at 0% before considering promotion. `held_version_id` is not an input to
discover or promote.
