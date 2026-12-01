import type {OwnerMonitorArea,OwnerMonitorKey} from "./owner-monitor-catalog";
import type {OwnerHistoryPage} from "./owner-sa02-history";
export type OverviewValues=Record<string,string|number|boolean|null>;
export interface OverviewSource {
  id:string;connection:"web-database"|"localization-database"|"application";
  status:"measured"|"unavailable";observedAt:string|null;
  code:"none"|"dependency-unavailable"|"deadline"|"source-incompatible";
}
export interface OverviewFigure {monitorKey:OwnerMonitorKey;field:string;value:string|number|boolean|null}
export interface OverviewArea {
  area:OwnerMonitorArea|"infrastructure";status:"measured"|"partial"|"unavailable"|"placeholder";
  sources:OverviewSource[];figures:OverviewFigure[];
}
export type OverviewTerminalCoverage=
  | {status:"measured"|"limited";observedAt:string;values:Record<string,string>}
  | {status:"unavailable";observedAt:null;values:Record<string,never>};
export interface OwnerOverview {
  terminalCoverage:OverviewTerminalCoverage;
  areas:OverviewArea[];recent:OwnerHistoryPage|null;recentUnavailable:boolean;
  samples:Array<{key:OwnerMonitorKey;first:string|null;last:string|null}>;
  sampleCoverageUnavailable:boolean;recording:"available"|"unavailable";readStatements:number;
}

/** Shared compact figure selection for production and test infrastructure. */
export const OWNER_OVERVIEW_FIELDS:Partial<Record<OwnerMonitorKey,readonly string[]>>={
  "system.runtime":["state"],"system.dependencies":["state","version"],"system.requests":["count"],
  "accounts.users":["total","deactivatedUsers","retentionPendingUsers"],"accounts.methods":["googleUsers"],"accounts.sessions":["active"],
  "security.auth":["attributedAttempts","gapAttempts"],"security.access":["attributedAttempts","gapAttempts"],"security.attachments":["total"],
  "forum.structure":["topics","posts"],"forum.content":["missingCurrentTitles","missingCurrentBodies"],
  "administration.authorization":["roles"],"administration.measures":["effective","appealsPending","mootTimeUnproven"],"administration.registration":["googleEnabled","emailEnabled"],
  "moderation.complaints":["open","pendingAppeals"],"moderation.help":["pending"],
  "notifications.inbox":["unread","missingTargets"],
  "background.translation":["pending","processingExpired","failed","runtimeEnabled"],"background.attachments":["eligibleUnreferenced","cleanupClaimsExpired","schedulerEnabled"],
  "files.assets":["assets","assetBytes"],"files.operations":["uploadJournal"],
  "localization.registry":["activeLocales"],"localization.ui":["missingUnits"],"localization.budget":["usedUnits","limitsConfigured"],
  "data.retention":["retainedOwnerEvents","retainedObservations","minimumBoundaryFuture"],
  "integrations.database":["webBindingPresent","localizationBindingPresent","actualWebState","actualWebVersion"],
  "integrations.authentication":["googleParametersPresent","genericSessionProviderKnown","linkedGoogleUsers","genericActiveSessions","googleRegistrationEnabled"],
  "integrations.storage":["fixedSampleSlots","retainedSlots","allCallsMeasured"],
  "integrations.translation":["generationEnabled","providerWired","consumerWired","actualPending","actualFailed"],
};
