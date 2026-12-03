import { validUserAiPolicy, validUserAiSecret, type UserAiPolicy } from "./provider-policy.server";
import { WorkersAiProvider, type WorkersAiBinding } from "./workers-ai.server";
import { createHyperdriveUserAiAdmission } from "../../db/workers-ai-admission";
import { CloudflareM2m100TranslationProvider } from "../localization/cloudflare-m2m100-provider";
import type { TranslationProviderDataPolicy } from "../localization/translation-provider-data-policy";

/** Configuration is absent by default. This does not install a Cloudflare
 * binding, secret, cron or external resource. Deployment approval is Stage 6. */
export function approvedWorkersAiConfig(env: unknown) {
  if (!env || typeof env !== "object") return null;
  const config = env as { VICO_USER_AI?: WorkersAiBinding; VICO_USER_AI_POLICY?: string; VICO_USER_AI_ADMISSION_KEY?: string; VICO_USER_AI_IDENTITY_KEY?: string };
  // Admission approval may rotate. The independently stored identity key
  // is stable for the account's durable accounting namespace (v1).
  if (!config.VICO_USER_AI || typeof config.VICO_USER_AI.run !== "function" || !config.VICO_USER_AI_POLICY ||
      !validUserAiSecret(config.VICO_USER_AI_ADMISSION_KEY) || !validUserAiSecret(config.VICO_USER_AI_IDENTITY_KEY) ||
      config.VICO_USER_AI_ADMISSION_KEY === config.VICO_USER_AI_IDENTITY_KEY) return null;
  try {
    const policy = JSON.parse(config.VICO_USER_AI_POLICY) as UserAiPolicy;
    if (!validUserAiPolicy(policy)) return null;
    return { binding: config.VICO_USER_AI, policy, identityKey: config.VICO_USER_AI_IDENTITY_KEY };
  } catch { return null; }
}

/** Inactive until an approved translation consumer explicitly supplies its
 * stable canonical task, exact attempt, event lifetime and cost envelope.
 * Uses the SAME account/identity store
 * as User AI; disabling Consultant must not disable the translation reserve.
 * No job consumer, binding, scheduler or content capability is enabled here.
 */
export function createAccountTranslationProvider(env: unknown, connection: string, input: {
  task: string;
  attempt: string;
  envelope: { verified: boolean; maxSourceBytes: number; microNeurons: number };
  revalidate: () => Promise<boolean>;
  dataPolicy?: TranslationProviderDataPolicy;
  /** The real Worker/Queue execution context; register before physical egress.
   * If the event is killed, durable unknown fencing must remain in place. */
  lifetime: { waitUntil(task: Promise<void>): void };
}): CloudflareM2m100TranslationProvider | null {
  const config = approvedWorkersAiConfig(env);
  if (!config || typeof input?.lifetime?.waitUntil !== "function") return null;
  const keepAlive = input.lifetime.waitUntil.bind(input.lifetime);
  const account = new WorkersAiProvider(config.binding, config.policy, config.identityKey,
    createHyperdriveUserAiAdmission(connection, config.policy), null, input.revalidate, undefined, keepAlive);
  return new CloudflareM2m100TranslationProvider(
    account.translationRunner({ task: input.task, attempt: input.attempt }, input.envelope, input.revalidate), input.dataPolicy);
}
