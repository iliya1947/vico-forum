/** Server-only deployment approval. No numbers or external capability are
 * inferred from a binding being present. All costs use integer micro-neurons. */
export interface UserAiPolicy {
  account: string;
  freePlanVerified: boolean;
  accountWideCutoffVerified: boolean;
  statelessDataPolicyVerified: boolean;
  tokenBoundVerified: boolean;
  dailyMicroNeurons: number;
  translationReserveMicroNeurons: number;
  interactiveMicroNeurons: number;
  backfillMicroNeurons: number;
  dailyCalls: number;
  translationReserveCalls: number;
  perUserDailyCalls: number;
  concurrency: number;
  framingTokens: number;
}

export const USER_AI_EMBEDDING_MODEL = "@cf/google/embeddinggemma-2";
// Dimension, prefix and projection version are part of the vector space.
export const USER_AI_INDEX_MODEL = USER_AI_EMBEDDING_MODEL + ":256:v1";
export const USER_AI_GENERATION_MODEL = "@cf/google/gemma-4-26b-a4b-it";
export const USER_AI_TIMEOUT_MS = 1500;

export function validUserAiPolicy(value: UserAiPolicy): boolean {
  if (!value || value.freePlanVerified !== true || value.accountWideCutoffVerified !== true ||
      value.statelessDataPolicyVerified !== true || value.tokenBoundVerified !== true ||
      typeof value.account !== "string" || !/^[A-Za-z0-9_-]{1,64}$/u.test(value.account)) return false;
  const numbers = [value.dailyMicroNeurons, value.translationReserveMicroNeurons,
    value.interactiveMicroNeurons, value.backfillMicroNeurons, value.dailyCalls,
    value.translationReserveCalls, value.perUserDailyCalls, value.concurrency, value.framingTokens];
  return numbers.every(n => Number.isSafeInteger(n) && n > 0) &&
    value.dailyMicroNeurons <= 10_000_000_000 &&
    value.translationReserveMicroNeurons + value.interactiveMicroNeurons + value.backfillMicroNeurons <= value.dailyMicroNeurons &&
    value.translationReserveCalls < value.dailyCalls && value.perUserDailyCalls <= value.dailyCalls - value.translationReserveCalls && value.dailyCalls <= 10_000 &&
    value.concurrency >= 2 && value.concurrency <= 32 && value.framingTokens <= 512;
}

/** Independent server-only key/approval values; never a user-supplied credential. */
export function validUserAiSecret(value: unknown): value is string {
  if (typeof value !== "string" || value.trim() !== value) return false;
  const size = new TextEncoder().encode(value).length;
  return size >= 32 && size <= 4096;
}

export type UserAiPurpose = "query" | "document" | "generation" | "translation";
export interface ProviderReservation {
  accountKey: string;
  identityKeyProof: string;
  occurrenceKey: string;
  /** Legacy document_key column: stable document-generation OR translation-task
   * scope, purpose/domain separated. Never an attempt, payload or user ID. */
  documentKey: string | null;
  /** Random invocation ownership, independent of the durable dedupe identity. */
  ownerToken: string;
  turnOwnerToken: string | null;
  subjectKey: string | null;
  consultationKey: string | null;
  turnKey: string | null;
  purpose: UserAiPurpose;
  microNeurons: number;
}
export type UserAiTurnState = "available" | "in-progress" | "completed" | "denied";
export interface UserAiAdmission {
  observeTurn(accountKey: string, consultationKey: string, turnKey: string, identityKeyProof: string): Promise<UserAiTurnState>;
  beginTurn(accountKey: string, subjectKey: string, consultationKey: string, turnKey: string, identityKeyProof: string, ownerToken: string): Promise<"started" | "in-progress" | "completed" | "denied">;
  /** Idempotent metadata reconciliation; never closes a different invocation. */
  endTurn(accountKey: string, turnKey: string, identityKeyProof: string, ownerToken: string): Promise<void>;
  reserve(request: ProviderReservation): Promise<boolean>;
  /** A reservation is not dispatch authority until this durable CAS succeeds. */
  startDispatch(accountKey: string, occurrenceKey: string, identityKeyProof: string, ownerToken: string): Promise<boolean>;
  /** Only for known-settled or provably never-dispatched owned work. */
  complete(accountKey: string, occurrenceKey: string, identityKeyProof: string, ownerToken: string): Promise<void>;
}
