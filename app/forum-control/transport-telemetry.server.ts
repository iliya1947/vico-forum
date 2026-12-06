/** Passive diagnostics for the dedicated Forum Control protocol only. */
export type TransportPhase = "request" | "status" | "webhook" | "recover" | "actions";
export type TransportFailure =
  | "invalid-request" | "denied" | "not-found" | "conflict" | "budget-refused"
  | "dependency-unavailable" | "delivery-unconfirmed" | "receipt-unavailable"
  | "result-unavailable" | "execution-unconfirmed" | "execution-unavailable";

export interface TransportDiagnostic {
  readonly phase: TransportPhase;
  readonly code: TransportFailure;
  readonly correlation: string;
  readonly durationMs: number;
}
export type TransportDiagnosticSink = (event: TransportDiagnostic) => void;

export function transportHttpFailure(status: number): TransportFailure | undefined {
  if (status === 401 || status === 403) return "denied";
  if (status === 404) return "not-found";
  if (status === 409) return "conflict";
  if (status === 429) return "budget-refused";
  if (status >= 500 && status <= 599) return "dependency-unavailable";
  if (status >= 400 && status <= 499) return "invalid-request";
  return undefined;
}

export function transportResultFailure(code: string): TransportFailure | undefined {
  switch (code) {
    case "request-delivery-unconfirmed": return "delivery-unconfirmed";
    case "receipt-unavailable": case "receipt-unverified": case "receipt-state-changed":
      return "receipt-unavailable";
    case "transport-unavailable": return "dependency-unavailable";
    case "result-unavailable": case "retained-projection-unavailable": case "result-revalidation-unavailable":
      return "result-unavailable";
    case "write-unconfirmed": case "expired-attempt-unconfirmed": return "execution-unconfirmed";
    default: return undefined;
  }
}

export function createTransportDiagnostics(
  sink: TransportDiagnosticSink = event => console.warn("forum-control transport", event),
  now: () => number = () => performance.now(),
) {
  // Limit unlinked events per phase/category, independently of invalid traffic.
  // This is an in-memory per-instance ceiling, not an account billing guarantee.
  const unlinked = new Map<string, number>();
  return async (phase: TransportPhase, code: TransportFailure, started: number,
    persistedReceiptRef?: string): Promise<void> => {
    try {
      const elapsed = now() - started;
      const durationMs = Number.isFinite(elapsed) ? Math.min(300_000, Math.max(0, Math.round(elapsed))) : 0;
      let correlation: string;
      if (persistedReceiptRef) {
        // Only a server-generated opaque reference from an admitted row is used.
        const digest = await crypto.subtle.digest("SHA-256",
          new TextEncoder().encode("vico-forum-control-diagnostic:v1:" + persistedReceiptRef));
        correlation = Array.from(new Uint8Array(digest).subarray(0, 16), byte => byte.toString(16).padStart(2, "0")).join("");
      } else {
        const key = phase + ":" + code;
        const current = now();
        if (current - (unlinked.get(key) ?? -Infinity) < 60_000) return;
        unlinked.set(key, current);
        correlation = crypto.randomUUID();
      }
      void Promise.resolve(sink({ phase, code, correlation, durationMs })).catch(() => undefined);
    } catch {
      // Telemetry is never an input to admission, execution, or the response.
    }
  };
}
