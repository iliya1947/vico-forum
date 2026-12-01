import { compileExactLocaleNamespaceBundle } from "../../localization/bundles";
import { DatabaseManualTranslationSource, DatabaseMachineTranslationSource } from "../../localization/persistent-sources";
import { LocalTranslationSource } from "../../localization/sources";
import { manualTranslationPacks } from "../../localization/manual-packs";
import { ContentTranslationPresentationService } from "../../localization/content-translation-presentation";
import {
  ContentTranslationStorageUnavailableError, selectCurrentContentTranslation,
  type ContentTranslationIdentity, type ContentTranslationRevision,
} from "../../localization/content-translation";
import { ContentGenerationPlanningUnavailableError } from "../../localization/content-generation-error";
import { ContentGenerationStatusStorageUnavailableError, type ContentGenerationStatusReader,
  type ContentGenerationTaskStatus } from "../../localization/content-generation-status";
import { contentGenerationUnitKey } from "../../localization/content-generation-view";
import { countMarkdownTranslationSemanticCharacters } from "../../localization/content-markdown-translation";
import { MAX_AUTOMATIC_POST_TRANSLATION_SEMANTIC_CHARACTERS } from "../../localization/content-generation-policy";
import type { ContentGenerationActionCapability, ContentGenerationActionResult } from "../../localization/content-generation-action.server";
import type { RuntimeUiTranslationStore, ContentGenerationAdmission, ContentGenerationActionRuntime } from "../../localization/request-context";
import type { LoadedLocaleRegistry } from "../../localization/persistent-registry";
import type { P2ForumState } from "./forum-state";
import type { PreviewAdmission } from "./structure-state";

/** Trusted controller choices: no form field selects a storage/provider outcome. */
export type P2LocalizationScenario = "baseline" | "registry-unavailable" | "ui-storage-unavailable"
  | "content-storage-unavailable" | "generation-disabled" | "generation-unavailable"
  | "generation-budget-denied" | "generation-status-unavailable" | "admission-unavailable";

type GenerationInput = Parameters<ContentGenerationActionCapability["generateTopicTitle"]>[0];
const matches = (row: ContentTranslationIdentity, identity: ContentTranslationIdentity) =>
  row.contentType === identity.contentType && row.contentId === identity.contentId &&
  row.revisionId === identity.revisionId && row.targetLocale === identity.targetLocale;

/** Fixture reads plus the minimum queued status needed by the next real topic loader.
 * No planner storage, provider calls, translation worker or budget algorithm. */
export function createP2LocalizationState(forum: P2ForumState, scenario: P2LocalizationScenario = "baseline") {
  const { domains } = forum.baseline;
  const translationFor = (identity: ContentTranslationIdentity) =>
    domains.contentTranslations.find(row => matches(row, identity));
  const statuses = new Map<string, ContentGenerationTaskStatus>(domains.generationStatuses.map(({targetLocale, ...row}) =>
    [contentGenerationUnitKey(row, targetLocale), { ...row }]));
  const local = new LocalTranslationSource(manualTranslationPacks);
  const uiStore: RuntimeUiTranslationStore = {
    async readApproved(locale, namespaces) {
      if (scenario === "ui-storage-unavailable" || locale === "en" ||
          !domains.locales.some(row => row.tag === locale)) return [];
      return domains.uiTranslations.filter(row => row.locale === locale && row.status === "approved" &&
        namespaces.includes(row.namespace)).map(row => ({
          locale: row.locale, namespace: row.namespace, key: row.key,
          origin: row.origin, status: row.status, sourceFingerprint: row.sourceFingerprint,
          translatedPayload: row.translatedContent, generationPolicyVersion: row.generationPolicyVersion,
        }));
    },
    async read(locale, namespace, generationPolicyVersion = null) {
      // A representative compiled hit where fixture rows exist; otherwise the
      // real resource loader takes its normal local/raw/English miss path.
      if (!(await uiStore.readApproved(locale, [namespace])).length) return undefined;
      return compileExactLocaleNamespaceBundle(locale, namespace, [
        local, new DatabaseManualTranslationSource(uiStore),
        ...(generationPolicyVersion === null ? [] :
          [new DatabaseMachineTranslationSource(uiStore, undefined, generationPolicyVersion)]),
      ], generationPolicyVersion);
    },
  };
  const presentation = new ContentTranslationPresentationService({
    async readBatch(identities) {
      if (scenario === "content-storage-unavailable") throw new ContentTranslationStorageUnavailableError();
      // Return only requested exact identities; production presentation checks
      // provenance, source locale and content validity and selects fallback.
      return { translations: domains.contentTranslations.filter(row => identities.some(identity => matches(row, identity)))
        .map(row => ({ ...row, provenance: { ...row.provenance } })) };
    },
  });
  const statusReader: ContentGenerationStatusReader = {
    async readCurrent(identities, targetLocale) {
      if (scenario === "generation-status-unavailable") throw new ContentGenerationStatusStorageUnavailableError();
      return identities.map(identity => ({
        ...identity, ...(statuses.get(contentGenerationUnitKey(identity, targetLocale)) ?? {state: "idle" as const}),
      }));
    },
  };

  function currentRevision(revision: ContentTranslationRevision): boolean {
    const row = forum.revisions.get(revision.revisionId);
    if (!row || row.kind !== revision.contentType || row.contentId !== revision.contentId ||
        row.originalContent !== revision.originalContent || row.sourceLocale !== revision.sourceLocale) return false;
    return revision.contentType === "topic-title"
      ? forum.visibleTopic(revision.contentId)?.titleRevisionId === revision.revisionId
      : forum.visiblePost(revision.contentId)?.bodyRevisionId === revision.revisionId;
  }

  function forRequest(admit: PreviewAdmission, loadRegistry: () => Promise<LoadedLocaleRegistry>) {
    const admission: ContentGenerationAdmission = {
      async assertAllowed(actorId) {
        admit(actorId, "translations.generate");
        if (scenario === "admission-unavailable") throw new ContentGenerationPlanningUnavailableError();
      },
    };
    async function generate(input: GenerationInput, type: ContentTranslationRevision["contentType"],
      automatic: boolean): Promise<ContentGenerationActionResult> {
      if (input.revision.contentType !== type) throw new TypeError("wrong preview generation content type");
      await admission.assertAllowed(input.actorId);
      // This is the same application threshold used by the real generation
      // capability and view, before any simulated planning outcome.
      if (automatic && countMarkdownTranslationSemanticCharacters(input.revision.originalContent)
          > MAX_AUTOMATIC_POST_TRANSLATION_SEMANTIC_CHARACTERS) return { outcome: "explicit-required" };
      const loaded = await loadRegistry();
      // Do not commit a pending status using a request whose actor changed
      // while the real asynchronous registry load was in progress.
      admit(input.actorId, "translations.generate");
      if (loaded.health.status !== "healthy" || scenario === "generation-unavailable") {
        throw new ContentGenerationPlanningUnavailableError();
      }
      const target = loaded.registry.find(input.targetLocale);
      if (!target || target.locale.tag !== input.targetLocale || target.locale.publicationStatus !== "active") {
        return { outcome: "no-op", reason: "target-ineligible" };
      }
      if (!currentRevision(input.revision)) return { outcome: "no-op", reason: "revision-not-current" };
      if (!input.revision.originalContent.trim() ||
          (type === "post-body" && countMarkdownTranslationSemanticCharacters(input.revision.originalContent) === 0)) {
        return { outcome: "no-op", reason: "no-translatable-content" };
      }
      const { contentType, contentId, revisionId } = input.revision;
      const identity = { contentType, contentId, revisionId, targetLocale: input.targetLocale };
      const selection = selectCurrentContentTranslation(input.revision, input.targetLocale, translationFor(identity));
      if (selection.selected === "translation") return { outcome: "no-op", reason: "translation-current" };
      if (selection.reason === "same-locale") return { outcome: "no-op", reason: "same-locale" };
      // No detector is configured in this fixture infrastructure. Do not infer
      // an unknown source language from the interface locale.
      if (input.revision.sourceLocale === "und") return { outcome: "no-op", reason: "source-unresolved" };
      if (scenario === "generation-budget-denied") return { outcome: "budget-denied", retryAfterSeconds: 60 };
      // Simulated acknowledgement only; the pending unit is shown by the next
      // loader, but no provider task is created or completed.
      statuses.set(contentGenerationUnitKey(identity, identity.targetLocale),
        { contentType, contentId, revisionId, state: "pending" });
      return { outcome: "queued" };
    }
    const capability: ContentGenerationActionCapability = {
      generateTopicTitle: input => generate(input, "topic-title", false),
      generateAutomaticPostBody: input => generate(input, "post-body", true),
      generateExplicitPostBody: input => generate(input, "post-body", false),
    };
    const generation: ContentGenerationActionRuntime = scenario === "generation-disabled"
      ? { enabled: false } : { enabled: true, capability };
    return { uiStore, presentation, statusReader, admission, generation };
  }
  const monitoring = () => ({ uiStore, scenario, statuses: [...statuses.values()] });
  return { forRequest, monitoring };
}
