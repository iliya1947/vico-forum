/** Test-only positive accounting envelope and separate synthetic keys. */
import type { UserAiPolicy } from "../../../app/consultant/provider-policy.server";
export const policy: UserAiPolicy = {
  account: "synthetic-u5-browser", freePlanVerified: true, accountWideCutoffVerified: true,
  statelessDataPolicyVerified: true, tokenBoundVerified: true,
  dailyMicroNeurons: 1_000_000_000, translationReserveMicroNeurons: 400_000_000,
  interactiveMicroNeurons: 500_000_000, backfillMicroNeurons: 100_000_000,
  dailyCalls: 100, translationReserveCalls: 10, perUserDailyCalls: 40, concurrency: 4, framingTokens: 32,
};
export const stableKey = "synthetic-u5-browser-stable-identity-key-only";
export const approval = "synthetic-u5-browser-approval-credential-only";
export const rotatedApproval = "synthetic-u5-browser-rotated-approval-credential-only";
export const answerText = "OAuth redirect URI matching prevents callback errors.";
export const vector = Array.from({ length: 256 }, (_, i) => i === 0 ? 1 : 0);
