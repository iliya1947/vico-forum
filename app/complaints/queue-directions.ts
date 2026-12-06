import type { LocaleRegistry } from "../localization/registry";
import type { ComplaintQueueCase } from "./queue-contract";

export function withComplaintSourceDirections(cases: readonly ComplaintQueueCase[], registry: LocaleRegistry): ComplaintQueueCase[] {
  const direction=(locale:string)=>locale==="und"?"auto" as const:registry.find(locale)?.locale.direction??"auto" as const;
  return cases.map(item=>({...item,topicDirection:direction(item.topicLocale),excerptDirection:direction(item.sourceLocale)}));
}
