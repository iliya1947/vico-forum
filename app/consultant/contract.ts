import type { UiKey } from "../localization/catalog";

export const CONSULTANT_CATALOG_VERSION = 1;
// A bounded projection of the native public tag directory, never a second taxonomy.
export const CONSULTANT_PUBLIC_TAG_KEYS_LIMIT = 256;
export const CONSULTANT_MAX_BODY_BYTES = 8192;
export const CONSULTANT_MAX_QUESTION_LENGTH = 1000;
// U2 browser observation guard; never an authority source or a DTO actor.
export const CONSULTANT_EXPECTED_ACTOR_HEADER = "X-Vico-Consultant-Actor";
export const CONSULTANT_EXPECTED_SESSION_HEADER = "X-Vico-Consultant-Session";

/** Non-authoritative continuity observation from the canonical locale loader.
 * Neither field is a credential or a permission source. */
export interface ConsultantIdentityObservation {
  readonly binding: string | null;
  readonly observation: string;
}

import type { ConsultantFeature } from "./features.server";
export type { ConsultantFeature } from "./features.server";

export type ConsultantPage =
  | { kind: "none" }
  | { kind: "search"; term: string }
  | { kind: "topic"; topicId: string; postId?: string }
  | { kind: "category"; categoryId: string }
  | { kind: "section"; sectionId: string }
  | { kind: "editor"; destination: "help"; tagIds?: readonly string[] }
  | { kind: "editor"; destination: "section"; sectionId: string; tagIds?: readonly string[] };

export interface ConsultantRequest {
  consultationId: string;
  turnId: string;
  question: string;
  page: ConsultantPage;
  continuation?: { selectedFeature?: ConsultantFeature; selectedTopicId?: string; clarifyIntent?: "discovery" | "placement" };
}
export interface ConsultantCard {
  feature: ConsultantFeature;
  labelKey: UiKey<"common">;
  instructionKey: UiKey<"common">;
  href: string;
  resourceLabel?: string;
  /** Present only for a verified current public topic card. */
  evidence?: string;
  isSolved?: boolean;
  hasBestAnswer?: boolean;
}
export interface ConsultantResult {
  catalogVersion: typeof CONSULTANT_CATALOG_VERSION;
  consultationId: string;
  turnId: string;
  kind: "navigation" | "fallback";
  cards: readonly ConsultantCard[];
  moreHref?: string;
  notice?: "no-match" | "no-match-read" | "clarify" | "search-unverified";
  clarification?: "discovery" | "placement";
  answer?: ConsultantAnswer;
}
export type ConsultantReplayStatus = "in-progress" | "completed";

export interface ConsultantAnswer {
  text: string;
  sources: readonly { href: string; label: string }[];
}
export function consultantPath(locale: string): string {
  return "/" + encodeURIComponent(locale) + "/consultant";
}
