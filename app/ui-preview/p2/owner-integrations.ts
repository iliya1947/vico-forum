import { STORAGE_SLOTS } from "../../observability/storage-observations";
import type { IntegrationRuntimeFacts } from "../../observability/integration-runtime";
import { INTEGRATION_MONITOR_KEYS, type OwnerIntegrationsCurrent, type IntegrationCurrentMonitor, type IntegrationValues } from "../../../db/owner-integration-catalog";
import type { OwnerIntegrationsMonitoring } from "../../../db/hyperdrive-owner-integrations";
import type { OwnerSystemMonitoring } from "../../../db/owner-system-monitoring";
import type { P2ForumState } from "./forum-state";
import type { P2SettingsState } from "./settings-state";
import type { P2AuthRuntime } from "./session-context";
import type { P2OwnerHistory } from "./owner-history";

export function createP2OwnerIntegrations(forum:P2ForumState,settings:P2SettingsState,runtime:P2AuthRuntime,
  history:P2OwnerHistory,system:OwnerSystemMonitoring,
  generation:Pick<IntegrationRuntimeFacts,"generationEnabled"|"generationAdmissionWired">,
  mailMode: "disabled" | "fake"):OwnerIntegrationsMonitoring {
  return {
    async readCurrent() {
      const state = await system.readSystem(), dependency = state.monitors.find(row=>row.key==="system.dependencies");
      if (!dependency) throw new Error("Missing preview System dependency");
      const observedAt = forum.clock().toISOString(), registration = settings.readRegistration();
      const config:Record<IntegrationCurrentMonitor["key"],IntegrationValues> = {
        "integrations.database":{webBindingPresent:false,localizationBindingPresent:false,webRoutingRole:"web",localizationRoutingRole:"localization-read",
          requiredLocalizationOutcome:"unmeasured",requiredLocalizationObservedAt:null,requiredLocalizationQuality:"unmeasured"},
        "integrations.authentication":{googleParametersPresent:false,googleCallbackCoverageMeasured:false,genericSessionProviderKnown:false,
          mailModeRequested:mailMode,mailProviderParametersPresent:false},
        "integrations.storage":{bucketBound:false,fixedSampleSlots:STORAGE_SLOTS.length,recordingBestEffort:true,allCallsMeasured:false},
        "integrations.translation":{...generation,providerWired:false,enqueuerWired:false,consumerWired:false,codeAvailable:true},
      };
      const monitors: IntegrationCurrentMonitor[] = INTEGRATION_MONITOR_KEYS.map(key=>({
        key,schemaVersion:1,source:"application",quality:"measured",observedAt,values:config[key],
        recording:"unavailable",coverageFrom:history.entries().filter(row=>row.monitorKeys.includes(key)).map(row=>row.occurredAt).sort()[0]??null,lastObservedAt:null,
      }));
      const authentication: OwnerIntegrationsCurrent["authentication"] = {
        source:"database",observedAt,values:{
          googleLinkedUsers:String(runtime.previewAccounts().filter(row=>row.methods.includes("google")).length),
          googleMethodLinkFacts:"0",genericSessionCreatedFacts:"0",genericSessionDeletedFacts:"0",passwordChangeFacts:"0",verificationFacts:"0",retainedGenericAuthGroups:"0",
          googleRegistrationEnabled:registration.googleRegistrationEnabled,emailRegistrationEnabled:registration.emailRegistrationEnabled,
          registrationVersion:registration.version,registrationUpdatedAt:registration.updatedAt,
        },googleMethodLink:null,genericSession:null,
      };
      return {monitors,database:{observedAt:state.observedAt,source:"existing-system-dependency-reader",quality:dependency.quality,
        values:dependency.values,recording:state.recording,retainedSample:null},requiredLocalizationRead:null,authentication,
        storageSamples:STORAGE_SLOTS.map(scope=>({scope,sample:null})),translation:{taskOutcome:null,providerExecution:null}};
    },
  };
}
