import { OWNER_MONITORS, NATIVE_AREAS, type OwnerMonitorArea, type OwnerMonitorKey } from "../../../db/owner-monitor-catalog";
import { OWNER_OVERVIEW_FIELDS, type OwnerOverview, type OverviewSource, type OverviewValues, type OverviewArea } from "../../../db/owner-overview-catalog";
import type { OwnerOverviewMonitoring } from "../../../db/hyperdrive-owner-overview";
import type { OwnerSystemMonitoring } from "../../../db/owner-system-monitoring";
import type { OwnerSa02Monitoring, OwnerNativeMonitoring } from "../../../db/hyperdrive-owner-system";
import type { OwnerFilesMonitoring } from "../../../db/hyperdrive-owner-files";
import type { OwnerLocalizationMonitoring } from "../../../db/hyperdrive-owner-localization";
import type { OwnerDataMonitoring } from "../../../db/hyperdrive-owner-data";
import type { OwnerIntegrationsMonitoring } from "../../../db/hyperdrive-owner-integrations";
import { OwnerSystemUnavailableError } from "../../../db/owner-system-error";
import type { P2ForumState } from "./forum-state";
import type { P2OwnerHistory } from "./owner-history";

/** Compose the same typed preview readers; no second snapshots or external probes. */
export function createP2OwnerOverview(forum:P2ForumState,history:P2OwnerHistory,system:OwnerSystemMonitoring & OwnerSa02Monitoring,
  native:OwnerNativeMonitoring,files:OwnerFilesMonitoring,localization:OwnerLocalizationMonitoring,data:OwnerDataMonitoring,
  integrations:OwnerIntegrationsMonitoring):OwnerOverviewMonitoring {
  return {
    async readCurrent():Promise<OwnerOverview> {
      const observedAt = forum.clock().toISOString();
      const values:Partial<Record<OwnerMonitorKey,OverviewValues>> = {};
      const sources = new Map<OwnerMonitorArea,OverviewSource[]>();
      const source = (area:OwnerMonitorArea,id:string,available:boolean,connection:OverviewSource["connection"]="application") => {
        const parts = sources.get(area) ?? [];
        parts.push({id,connection,status:available?"measured":"unavailable",observedAt:available?observedAt:null,code:available?"none":"dependency-unavailable"});
        sources.set(area,parts);
      };
      const current = await system.readSystem();
      for(const row of current.monitors) values[row.key]=row.values;
      source("system","preview-runtime",true);source("system","postgresql",false,"web-database");
      const accounts = await system.readSa02Current();
      for(const row of accounts.monitors)values[row.key]=row.values;
      source("accounts","fixture-accounts",true);source("security","fixture-security",true);source("security","attempt-telemetry",false);
      for(const area of NATIVE_AREAS) {
        const state = await native.readNativeCurrent(area);
        for(const row of state.monitors) values[row.key]=row.values;
        source(area,"fixture-"+area,true);
      }
      const task=await native.readTaskCurrent(), fileState=await files.readCurrent(), cleanup=await files.readCleanup();
      values[task.monitorKey]=task.values;values[cleanup.key]=cleanup.values;
      for(const row of fileState.monitors)values[row.key]=row.values;
      source("background","fixture-status",true);source("background","worker-runtime",false);
      source("files","fixture-attachments",true);source("files","storage-binding",false);
      try {
        const state=await localization.readCurrent();
        for(const row of state.monitors) values[row.key]=row.values;
        source("localization","fixture-registry-and-translations",true);
      } catch(error) {
        if(!(error instanceof OwnerSystemUnavailableError))throw error;
        source("localization","fixture-registry-and-translations",false);
      }
      const dataState=await data.readCurrent(), retention=dataState.monitors.find(row=>row.key==="data.retention");
      const retained=(id:string)=>retention?.checks.find(row=>row.id===id)?.values;
      values["data.retention"]={retainedOwnerEvents:retained("ownerEvents")?.rows??null,retainedObservations:retained("observations")?.rows??null,
        minimumBoundaryFuture:retained("lifecycle")?.minimumBoundaryFuture??null};
      source("data","fixture-data",true);source("data","schema-compatibility",false,"web-database");
      const integration=await integrations.readCurrent();
      for(const row of integration.monitors)values[row.key]=row.values;
      values["integrations.database"]={...values["integrations.database"],actualWebState:integration.database.values.state??null,actualWebVersion:integration.database.values.version??null};
      values["integrations.authentication"]={...values["integrations.authentication"],linkedGoogleUsers:values["accounts.methods"]?.googleUsers??null,
        genericActiveSessions:values["accounts.sessions"]?.active??null,googleRegistrationEnabled:values["accounts.registration"]?.googleEnabled??null};
      values["integrations.storage"]={...values["integrations.storage"],retainedSlots:String(integration.storageSamples.filter(row=>row.sample!==null).length)};
      values["integrations.translation"]={...values["integrations.translation"],actualPending:task.values.pending,actualFailed:task.values.failed};
      source("integrations","configuration",true);source("integrations","external-dependencies",false);
      const areas:OverviewArea[] = (Object.keys(OWNER_MONITORS) as OwnerMonitorArea[]).map(area=>{
        const parts=sources.get(area)??[],measured=parts.filter(row=>row.status==="measured").length;
        return {area,status:measured===0?"unavailable":measured===parts.length?"measured":"partial",sources:parts,
          figures:OWNER_MONITORS[area].flatMap(monitorKey=>(OWNER_OVERVIEW_FIELDS[monitorKey]??[]).flatMap(field=>{
            const value=values[monitorKey]?.[field];return value===undefined||value===null?[]:[{monitorKey,field,value}];
          }))};
      });
      areas.push(forum.baseline.domains.infrastructure);
      // Not every terminal actor is retained by the preview adapter. Do not claim a full coverage check.
      return {areas,terminalCoverage:{status:"unavailable",observedAt:null,values:{}},recent:history.read({limit:5}),recentUnavailable:false,
        samples:[],sampleCoverageUnavailable:true,recording:"unavailable",readStatements:0};
    },
  };
}
