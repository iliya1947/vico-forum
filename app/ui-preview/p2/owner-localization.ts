import { canonicalEnglishCatalog, catalogDescriptors } from "../../localization/catalog";
import { LocalTranslationSource } from "../../localization/sources";
import { DatabaseManualTranslationSource, DatabaseMachineTranslationSource } from "../../localization/persistent-sources";
import { manualTranslationPacks } from "../../localization/manual-packs";
import { compileNamespaceBundle } from "../../localization/bundles";
import { InMemoryLocaleRegistry } from "../../localization/registry";
import { selectCurrentContentTranslation, ContentTranslationInvalidRecordError,
  type ContentTranslationRevision } from "../../localization/content-translation";
import { protectMarkdownForTranslation } from "../../localization/content-markdown-translation";
import type { OwnerLocalizationMonitoring } from "../../../db/hyperdrive-owner-localization";
import type { OwnerLocalizationCurrent, LocalizationMonitor } from "../../../db/owner-localization-monitoring";
import { OwnerSystemUnavailableError } from "../../../db/owner-system-error";
import type { P2ForumState } from "./forum-state";
import type { createP2LocalizationState } from "./localization-state";
import type { P2OwnerHistory } from "./owner-history";

const count = (rows: readonly unknown[]) => String(rows.length);
export function createP2OwnerLocalization(forum: P2ForumState, localization: ReturnType<typeof createP2LocalizationState>,
  history: P2OwnerHistory): OwnerLocalizationMonitoring {
  return {
    async readCurrent() {
      const {uiStore, scenario, statuses} = localization.monitoring();
      if (["registry-unavailable","ui-storage-unavailable","content-storage-unavailable","generation-status-unavailable"].includes(scenario))
        throw new OwnerSystemUnavailableError("Preview localization source unavailable");
      const { domains } = forum.baseline;
      const at = forum.clock().toISOString();
      const registry = new InMemoryLocaleRegistry(domains.locales.filter(row => row.tag !== "en"));
      const locales = registry.activeLocales().map(({tag,direction,translationStatus}) => ({tag,direction,translationStatus}));
      const targets = locales.filter(row => row.tag !== "en");
      const namespaces = Object.keys(canonicalEnglishCatalog), descriptors = catalogDescriptors();
      const localSource = new LocalTranslationSource(manualTranslationPacks);
      const bundles: OwnerLocalizationCurrent["bundles"] = [];
      let localManual = 0, persistentManual = 0, retainedMachine = 0, staleRows = 0, invalidRows = 0, servedMissingUnits = 0;
      for (const {tag} of targets) {
        const local = await localSource.load(tag,namespaces);
        const manual = await new DatabaseManualTranslationSource(uiStore, issue => { invalidRows += issue.skippedRows; }).load(tag,namespaces);
        const machine = await new DatabaseMachineTranslationSource(uiStore, issue => { invalidRows += issue.skippedRows; }).load(tag,namespaces);
        staleRows += manual.staleKeys.length + machine.staleKeys.length;
        retainedMachine += Object.values(machine.resources).reduce((sum, entries) => sum + Object.keys(entries).length, 0);
        for (const namespace of namespaces) {
          const logical = descriptors.filter(row => row.namespace === namespace);
          const raw = { ...(manual.resources[namespace] ?? {}), ...(local.resources[namespace] ?? {}) };
          for (const row of logical) {
            if (Object.hasOwn(local.resources[namespace] ?? {},row.key)) localManual++;
            else if (Object.hasOwn(manual.resources[namespace] ?? {},row.key)) persistentManual++;
          }
          const compiled = await compileNamespaceBundle(tag,namespace,raw);
          const stored = await uiStore.read(tag,namespace);
          const served = stored ?? compiled;
          const missing = logical.filter(row => row.messageKind === "plural"
            ? !Object.keys(served.resources).some(key => key.startsWith(row.key + "_"))
            : !Object.hasOwn(served.resources,row.key)).length;
          servedMissingUnits += missing;
          bundles.push({ locale:tag,namespace,status:stored ? "current" : "missing",
            storedVersion:stored?.bundleVersion ?? null, servedVersion:served.bundleVersion,
            rowVersion:compiled.bundleVersion, servedMissing:String(missing) });
        }
      }
      const revisions: ContentTranslationRevision[] = [
        ...[...forum.topics.values()].map(row => ({contentType:"topic-title" as const,contentId:row.id,revisionId:row.titleRevisionId,originalContent:row.title,sourceLocale:row.sourceLocale})),
        ...[...forum.posts.values()].map(row => ({contentType:"post-body" as const,contentId:row.id,revisionId:row.bodyRevisionId,originalContent:row.body,sourceLocale:row.sourceLocale})),
      ];
      const content = { eligiblePairs:0, sameLocale:0, sourceUnresolved:0, noTranslatableContent:0,
        currentManual:0, currentMachine:0, missingPairs:0, invalidResults:0 };
      const matching = (row: {contentType:string;contentId:string;revisionId:string}, revision: ContentTranslationRevision) =>
        row.contentType === revision.contentType && row.contentId === revision.contentId && row.revisionId === revision.revisionId;
      for (const revision of revisions) {
        const translatable = revision.contentType !== "post-body" || protectMarkdownForTranslation(revision.originalContent).segments.length > 0;
        for (const {tag} of locales) {
          if (tag === revision.sourceLocale) { content.sameLocale++; continue; }
          if (!translatable) { content.noTranslatableContent++; continue; }
          const resolved = revision.sourceLocale !== "und";
          if (resolved) content.eligiblePairs++; else content.sourceUnresolved++;
          const stored = domains.contentTranslations.find(row => matching(row,revision) && row.targetLocale === tag);
          if (!stored) { if (resolved) content.missingPairs++; continue; }
          try {
            const result = selectCurrentContentTranslation(revision,tag,stored);
            if (result.selected === "translation") content[result.translation.provenance.origin === "machine" ? "currentMachine" : "currentManual"]++;
            else content.invalidResults++;
          } catch (error) {
            if (!(error instanceof ContentTranslationInvalidRecordError)) throw error;
            content.invalidResults++;
          }
        }
      }
      const monitor = (key: LocalizationMonitor["key"], values: LocalizationMonitor["values"]): LocalizationMonitor => ({
        key, schemaVersion:1, source:key === "localization.registry" || key === "localization.ui" ? "localization-database" : "web-database",
        quality:"measured", observedAt:at, values:{...values,sourceObservedAt:at,
          sourceConnection:key === "localization.registry" || key === "localization.ui" ? "localization-database" : "web-database"},
        recording:"unavailable", coverageFrom:history.entries().filter(row => row.monitorKeys.includes(key)).map(row => row.occurredAt).sort()[0] ?? null,
        lastObservedAt:null,
      });
      const expected = descriptors.length * targets.length;
      const uiValues: LocalizationMonitor["values"] = {
        shippedKeys:String(descriptors.length), namespaces:String(namespaces.length), targetLocales:String(targets.length), expectedUnits:String(expected),
        localManual:String(localManual), persistentManual:String(persistentManual), machine:"0", retainedMachine:String(retainedMachine),
        missingUnits:String(expected-localManual-persistentManual), staleRows:String(staleRows), invalidRows:String(invalidRows),
        approvedRows:count(domains.uiTranslations.filter(row => row.status === "approved" && targets.some(target => target.tag === row.locale))),
        bundlesExpected:String(bundles.length), bundlesRetained:count(bundles.filter(row => row.status === "current")),
        bundlesCurrent:count(bundles.filter(row => row.status === "current")), bundlesStale:"0",bundlesInvalid:"0",
        bundlesMissing:count(bundles.filter(row => row.status === "missing")),
        bundlesDifferFromRows:count(bundles.filter(row => row.status === "current" && row.servedVersion !== row.rowVersion)),
        servedMissingUnits:String(servedMissingUnits),machinePolicyConfigured:false,
      };
      const contentValues: LocalizationMonitor["values"] = {
        titleRevisions:count(revisions.filter(row => row.contentType === "topic-title")),bodyRevisions:count(revisions.filter(row => row.contentType === "post-body")),
        ...Object.fromEntries(Object.entries(content).map(([key,value]) => [key,String(value)])),
        staleRetainedResults:count(domains.contentTranslations.filter(row => !revisions.some(revision => matching(row,revision)))),
        ...Object.fromEntries(["ui","topic-title","post-body"].flatMap((kind,i) => {
          const rows = statuses.filter(row => row.contentType === kind);
          return [["currentTasks"+i,count(rows.filter(row => revisions.some(revision => matching(row,revision))))],
            ["staleRevisionTasks"+i,count(rows.filter(row => !revisions.some(revision => matching(row,revision))))],
            ["missingSpecifications"+i,null],["headsWithoutTask"+i,null]];
        })),
        runtimeEnabled:false,runtimeWired:false,providerCapabilityMeasured:false,
      };
      // The preview can acknowledge a denied budget scenario, but has no retained budget counters.
      const budgetValues: LocalizationMonitor["values"] = { budgetCounters:"0",usedUnits:"0",activeUsedUnits:"0",expiredUsedUnits:"0",
        globalCounters:"0",requesterCounters:"0",scopeGroups:"0",windowGroups:"0",windowsShown:"0",windowsTruncated:false,limitsConfigured:false };
      return { monitors:[
        monitor("localization.registry",{configuredLocales:String(domains.locales.length),activeLocales:String(locales.length),
          registryHealthy:true,defaultEnglishValid:true,sourceStructuralValid:true}),
        monitor("localization.ui",uiValues),monitor("localization.content",contentValues),monitor("localization.budget",budgetValues),
      ],locales,bundles,budgetWindows:[] };
    },
  };
}
