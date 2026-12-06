# Dormant task release prerequisite

This is an implementation contract, not a runtime binding or a proof of a
published action. The native inspection gate can release an inspection only
after the ledger checks that inspection's own receipt out of transaction. The
present guard returns false for positive Prepare and Task Status.

## Exact dependencies

* **Prepare:** the authenticated, scoped canonical Prepare request must be
  single mode with exactly one inspection ID. The retained task artifact on
  that Prepare row must refer to exactly that inspection. Its full embedded
  step must equal the separately retained, same-scope inspection snapshot.
* **Task Status:** the authenticated canonical Status request must refer to
  exactly one task ID and no cursor. Its positive task page must derive from
  the matching Prepare artifact on the same original grant/owner/session,
  including the first link above. Status does not create a second task.
* Logical maximum: two distinct upstream artifacts. Reject any duplicate,
  cycle, missing row, mismatched artifact kind, expired artifact, malformed or
  noncanonical request, task digest mismatch or row outside the exact scope.
  Artifact IDs crossing these edges are capabilities only after verification,
  not evidence of a published result. A past receipt comment ID alone is not
  fresh proof. Negative outputs must not carry a task or a private artifact.

## Required bridge/ledger API

Introduce an internal-only release preflight scoped by the currently admitted
native identity and exact target publication. A short native transaction
reveals only dependency coordinates to the trusted server orchestration:
request ID, artifact ID, current authenticated receipt tuple, exact immutable
content identity, and TTL. It must validate edge membership against the
canonical request and digest, under that same scope. Do not add this
visibility to the external /status route or model input.

Outside all DB transactions, verify current canonical App/repository/issue/
comment provenance for the root receipt and each exact upstream receipt, with
the existing publication bridge. Hold the verified bounded set in opaque
server context bound to that release attempt, not in model-visible JSON and
not in a cache of previous successful App lookups. Any unavailable or
negative readback means no positive result will be released.

Then enter the ledger's owning repeatable native release transaction.
Re-lock native Owner/account/original session/current grant and registration.
Re-read the same wrapped request and dependency rows in the exact scope and
compare every dependency tuple/content identity/expiry against the verified
set. Reconstruct the current inspection using the **same** client and current
native permissions, compare its normalized arguments/full private baseline to
the retained inspection, and derive the expected task page and manifest hash
using the same single-Complaint planner semantics. Compare the result (not
only an ID or caseVersion), and run the native grant/TTL check once more
before returning the original immutable receipt. Never return the newly
reconstructed page as a substitute for the published receipt.

No migration is known to be required merely to store these edges (the
single-step task embeds the inspection ID and the canonical request identifies
it), but the current ledger API does not expose an authenticated bounded
dependency preflight or carry its exact proof context to the projection
authorizer. Those pieces, exact in-transaction reprojection, and live
verification remain gates. No GitHub read inside the DB lock; no fallback to
a different pool, unscoped ID query, cached receipt, write, or domain effect.
