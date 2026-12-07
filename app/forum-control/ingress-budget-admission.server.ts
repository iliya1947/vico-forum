// Dormant callback adapter for the native HTTP orchestrator. No extra debit or route.
import type { ForumControlIngressDecision } from "../../db/forum-control-ingress-budget";

/** Only a confirmed refusal is rate limiting; storage uncertainty stays unavailable. */
export function createForumControlIngressDecisionAdapter(reserve: () => Promise<ForumControlIngressDecision>) {
  if (typeof reserve !== "function") throw new TypeError("Missing forum ingress budget");
  return async (route: unknown): Promise<boolean> => {
    if (route !== "request" && route !== "status" && route !== "webhook")
      throw new Error("Forum ingress unavailable");
    let decision: ForumControlIngressDecision;
    try { decision = await reserve(); }
    catch { throw new Error("Forum ingress unavailable"); }
    if (decision === "allow") return true;
    if (decision === "budget-refused") return false;
    throw new Error("Forum ingress unavailable");
  };
}
