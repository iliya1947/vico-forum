// Dormant compatibility surface for the native HTTP orchestrator.
// Do not hand this object or server-only artifact handles to a model/route.
import { createComplaintVerifiedRelease, ComplaintVerifiedReleaseUnavailable } from "./complaint-verified-release.mjs";

const nativeMethods = ["register", "claimVerifiedRequest", "finish", "recordVerifiedReceipt", "locate"];
const uuid = value => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(value);

/**
 * Trusted host composition only. Write-like transport bookkeeping/locator
 * methods keep the original native ledger behavior. Its raw readVerified
 * must never be read or forwarded. The code-owned verified-release factory
 * creates a new one-shot authorization closure inside each read attempt.
 */
export function createComplaintOrchestratorLedger({ ledger, releaseOptions }) {
  if (!ledger || nativeMethods.some(name => typeof ledger[name] !== "function"))
    throw new TypeError("Incomplete native orchestration ledger");
  const release = createComplaintVerifiedRelease(releaseOptions);
  const forwarded = Object.fromEntries(nativeMethods.map(name => [name, ledger[name].bind(ledger)]));
  return Object.freeze({
    ...forwarded,
    async readVerified(scope, publication, _precomputedEvidence, artifactId) {
      // The caller's evidence is intentionally never read, copied, retained
      // or passed as an artifact ID. verifiedRelease independently creates
      // and validates fresh evidence for the exact root and dependency set.
      // Existing orchestrator uses 3 arguments for status, 4 for artifacts.
      // Do not silently downgrade an invalid explicit private artifact mode.
      if ((arguments.length !== 3 && arguments.length !== 4) ||
          (arguments.length === 4 && artifactId !== null && !uuid(artifactId))) {
        throw new ComplaintVerifiedReleaseUnavailable();
      }
      return release.readVerified(scope, publication, arguments.length === 3 ? null : artifactId);
    },
  });
}
