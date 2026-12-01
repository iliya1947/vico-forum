import type { PermissionKey } from "../../authorization/catalog";
import type { UserMeasureCapability } from "../../measures/request-context";
import { USER_MEASURE_ADMIN_RESTRICTIONS, type UserMeasureRestrictionId } from "../../admin/user-measure-restrictions";
import { UserMeasuresService, type UserMeasureCommandRepository, type ValidatedChange, type ValidatedLift } from "../../../db/user-measure-service";
import { assertUserMeasureAuthority, assertUserMeasureAdminRestrictionsAuthority, rawUserMeasureAuthorityLevel,
  BLOCK_MANAGE_PERMISSION, UserMeasureForbiddenError, type UserMeasureAuthorityLevel } from "../../../db/user-measure-authority";
import { UserMeasureConflictError, UserMeasureNotFoundError, UserMeasureRestrictedError } from "../../../db/user-measures-error";
import type { UserMeasureSummary, UserMeasureDetail, UserMeasureAppealView, UserMeasureTimelineEvent, UserMeasurePendingAppeal } from "../../../db/user-measure-read";
import type { UserMeasureHistoryChange, UserMeasureHistoryState } from "../../../db/admin-history";
import type { P2ForumState } from "./forum-state";
import type { PreviewAdmission } from "./structure-state";

type Measure = {
  id: string; targetUserId: string; issuerId: string; floor: UserMeasureAuthorityLevel;
  createdAt: Date; expiresAt: string | null; liftedAt: string | null;
  version: number; reason: string; latestChangeReason: string | null; restrictions: UserMeasureRestrictionId[];
  createFingerprint?: string;
};
type Appeal = UserMeasureAppealView & { measureId: string; appellantId: string };
const notFound = (message: string): never => { throw new UserMeasureNotFoundError(message); };
const conflict = (message: string): never => { throw new UserMeasureConflictError(message); };
const administrative = new Set<UserMeasureRestrictionId>(USER_MEASURE_ADMIN_RESTRICTIONS);
const copyState = (row: Measure): UserMeasureHistoryState => ({
  version: row.version, restrictions: [...row.restrictions], expiresAt: row.expiresAt, lifted: row.liftedAt !== null,
});

/** Controller-local AP-10 data; reuse the real command service's input validation
 * and the browser-safe authority policy, without PostgreSQL locks/transactions. */
export function createP2MeasureState(forum: P2ForumState, rawPermissions: (id: string) => ReadonlySet<PermissionKey>) {
  const baseline = forum.baseline, ownerId = baseline.ownerUserId;
  const started = Date.now();
  const clock = () => new Date(baseline.referenceTime.getTime() + Math.max(0, Date.now() - started));
  const level = (id: string) => rawUserMeasureAuthorityLevel(id, rawPermissions(id), ownerId);
  const measures = new Map<string, Measure>(baseline.domains.measures.map(row => [row.id, {
    id: row.id, targetUserId: row.targetUserId, issuerId: row.issuerId, floor: row.issuerAuthorityFloor,
    createdAt: new Date(row.createdAt), expiresAt: row.expiresAt?.toISOString() ?? null,
    liftedAt: row.liftedAt?.toISOString() ?? null, version: row.version, reason: row.reason,
    latestChangeReason: null, restrictions: [...row.restrictions].sort(),
  }]));
  const appeals = new Map<string, Appeal>(baseline.domains.measureAppeals.map(row => [row.id, {
    id: row.id, measureId: row.measureId, appellantId: row.appellantId, ordinal: row.ordinal,
    body: row.body, status: row.status, createdAt: row.createdAt.toISOString(), resolvedAt: null,
    explanation: null, remedy: null,
  }]));
  const status = (row: Measure): UserMeasureSummary["status"] => row.liftedAt !== null ? "lifted"
    : row.expiresAt !== null && Date.parse(row.expiresAt) <= clock().getTime() ? "expired" : "active";
  const active = (row: Measure) => row.createdAt <= clock() && status(row) === "active";
  function restrictions(id: string): UserMeasureRestrictionId[] {
    if (id === ownerId) return [];
    return [...new Set([...measures.values()].filter(row => row.targetUserId === id && active(row))
      .flatMap(row => row.restrictions))].sort();
  }
  function isRestricted(id: string, restriction: UserMeasureRestrictionId): boolean {
    return id !== ownerId && [...measures.values()].some(row => row.targetUserId === id && active(row) && row.restrictions.includes(restriction)
      && (!administrative.has(restriction) || row.floor > level(id)));
  }
  function assertRestriction(id: string, restriction: UserMeasureRestrictionId) {
    if (isRestricted(id, restriction)) throw new UserMeasureRestrictedError(restriction);
  }
  const rowFor = (id: string) => measures.get(id) ?? notFound("measure does not exist");
  const appealsFor = (id: string) => [...appeals.values()].filter(row => row.measureId === id).sort((a,b)=>a.ordinal-b.ordinal);
  const target = (id: string) => forum.user(id) ?? notFound("target user does not exist");
  function summary(row: Measure): UserMeasureSummary {
    const list = appealsFor(row.id);
    return { id:row.id, createdAt:row.createdAt.toISOString(),expiresAt:row.expiresAt,liftedAt:row.liftedAt,
      version:row.version,initialReason:row.reason,latestChangeReason:row.latestChangeReason,status:status(row),
      restrictions:[...row.restrictions],usedAppeals:list.length,pendingAppeal:active(row)&&list.some(a=>a.status==="pending") };
  }
  function record(actorId: string, row: Measure, action: UserMeasureHistoryChange["action"], reason: string,
    before: UserMeasureHistoryState | null, options: Partial<Pick<UserMeasureHistoryChange["context"],"operationId"|"fingerprint"|"appealId"|"outcome"|"remedy">> = {}, at = clock(), eventId?: string) {
    forum.recordHistory(actorId, { action,targetType:"user-measure",targetId:row.id,targetLabel:target(row.targetUserId).identity.name,
      reason,context:{targetUserId:row.targetUserId,before,after:copyState(row),...options} },at,eventId);
  }
  for (const row of measures.values()) record(row.issuerId,row,"measure.created",row.reason,null,{},row.createdAt,row.id);
  function detail(row: Measure): UserMeasureDetail {
    const timeline: UserMeasureTimelineEvent[] = forum.history.flatMap(event => {
      const change=event.change;
      if(change.targetType!=="user-measure"||change.targetId!==row.id)return [];
      return [{action:change.action,occurredAt:event.at,reason:change.reason,before:change.context.before,
        after:change.context.after,outcome:change.context.outcome??null,remedy:change.context.remedy??null}];
    });
    return {...summary(row),appeals:appealsFor(row.id).map(a=>({
      id:a.id,ordinal:a.ordinal,body:a.body,createdAt:a.createdAt,resolvedAt:a.resolvedAt,
      explanation:a.explanation,remedy:a.remedy,status:a.status==="pending"&&!active(row)?"moot":a.status,
    })),timeline};
  }
  function list(id: string) {
    return [...measures.values()].filter(row=>row.targetUserId===id)
      .sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime()||b.id.localeCompare(a.id)).map(summary);
  }
  function authority(actorId: string, targetId: string, floor?: number) {
    target(targetId);
    return assertUserMeasureAuthority({actorId,targetUserId:targetId,ownerUserId:ownerId,
      actorRawPermissions:rawPermissions(actorId),targetRawPermissions:rawPermissions(targetId),
      ...(floor===undefined?{}:{issuerAuthorityFloor:floor})});
  }
  function requireActive(row: Measure) { if(!active(row))conflict("measure has already terminated"); }
  function requireFuture(expiresAt: string|null) {
    if(expiresAt!==null&&Date.parse(expiresAt)<=clock().getTime())conflict("expiry must be future at admission");
  }
  function expected(row: Measure,version: number) {
    requireActive(row);
    if(row.version!==version||row.version>=2147483647)conflict("measure version changed or exhausted");
  }
  function replay(id: string, operationId: string, actorId: string, action: UserMeasureHistoryChange["action"], fingerprint: string) {
    const prior=forum.history.find(event=>event.change.targetType==="user-measure"&&event.change.targetId===id
      &&event.change.context.operationId===operationId);
    if(!prior)return undefined;
    const change=prior.change;
    if(change.targetType!=="user-measure"||prior.actorId!==actorId||change.action!==action||change.context.fingerprint!==fingerprint)
      return conflict("operation ID conflicts with committed operation");
    return change.context.after.version;
  }
  function transition(row: Measure,input:ValidatedChange|ValidatedLift,issuerLevel:UserMeasureAuthorityLevel,requireChange=false):Measure {
    expected(row,input.expectedVersion);
    if("restrictions" in input) {
      assertUserMeasureAdminRestrictionsAuthority(issuerLevel,input.restrictions);
      if(row.expiresAt===input.expiresAt&&row.restrictions.join("\0")===input.restrictions.join("\0")){
        if(requireChange)conflict("accepted change must modify measure");
        return row;
      }
      requireFuture(input.expiresAt);
      return {...row,version:row.version+1,floor:Math.max(row.floor,issuerLevel) as UserMeasureAuthorityLevel,
        restrictions:[...input.restrictions],expiresAt:input.expiresAt,latestChangeReason:input.reason};
    }
    return {...row,version:row.version+1,floor:Math.max(row.floor,issuerLevel) as UserMeasureAuthorityLevel,liftedAt:clock().toISOString()};
  }
  function store(row: Measure, acceptedAppeal?: string) {
    measures.set(row.id,row);
    if(row.liftedAt!==null)for(const a of appealsFor(row.id)){
      if(a.status==="pending"&&a.id!==acceptedAppeal)appeals.set(a.id,{...a,status:"moot",resolvedAt:clock().toISOString()});
    }
  }
  function forRequest(admit: PreviewAdmission): UserMeasureCapability {
    function manager(actorId:string) {
      admit(actorId,"admin.usersAccess");
      if(actorId!==ownerId&&!rawPermissions(actorId).has(BLOCK_MANAGE_PERMISSION))throw new UserMeasureForbiddenError();
    }
    function own(actorId:string,row:Measure) {
      admit(actorId);
      if(row.targetUserId!==actorId)throw new UserMeasureForbiddenError();
    }
    function changeOrLift(input:ValidatedChange|ValidatedLift,action:"measure.changed"|"measure.lifted") {
      admit(input.actorId);
      const row=rowFor(input.measureId),issuerLevel=authority(input.actorId,row.targetUserId,row.floor);
      const prior=replay(row.id,input.operationId,input.actorId,action,input.fingerprint);
      if(prior!==undefined)return {id:row.id,version:prior,changed:true};
      manager(input.actorId);
      const after=transition(row,input,issuerLevel);
      if(after!==row){store(after);record(input.actorId,after,action,input.reason,copyState(row),{operationId:input.operationId,fingerprint:input.fingerprint});}
      return {id:row.id,version:after.version,changed:after!==row};
    }
    const repository:UserMeasureCommandRepository={
      async create(input) {
        admit(input.actorId);
        const issuerLevel=authority(input.actorId,input.targetUserId);
        const prior=measures.get(input.id);
        if(prior){
          if(prior.targetUserId!==input.targetUserId||prior.issuerId!==input.actorId||prior.createFingerprint!==input.fingerprint)
            conflict("measure ID belongs to a different request");
          return {id:input.id,version:1};
        }
        manager(input.actorId);assertUserMeasureAdminRestrictionsAuthority(issuerLevel,input.restrictions);requireFuture(input.expiresAt);
        const row:Measure={id:input.id,targetUserId:input.targetUserId,issuerId:input.actorId,floor:issuerLevel,
          createdAt:clock(),expiresAt:input.expiresAt,liftedAt:null,version:1,reason:input.reason,latestChangeReason:null,
          restrictions:[...input.restrictions],createFingerprint:input.fingerprint};
        store(row);record(input.actorId,row,"measure.created",input.reason,null);
        return {id:row.id,version:1};
      },
      async change(input){return changeOrLift(input,"measure.changed");},
      async lift(input){return changeOrLift(input,"measure.lifted");},
      async submitAppeal(input) {
        admit(input.actorId);const row=rowFor(input.measureId);own(input.actorId,row);
        const prior=appeals.get(input.id);
        if(prior){
          if(prior.measureId!==row.id||prior.appellantId!==input.actorId||prior.body!==input.body)conflict("appeal ID already committed");
          return {id:prior.id,measureId:row.id,ordinal:prior.ordinal};
        }
        requireActive(row);
        const list=appealsFor(row.id),ordinal=(list.at(-1)?.ordinal??0)+1;
        if(ordinal>3||list.length>=3||list.some(a=>a.status==="pending"))conflict("appeal quota exhausted or pending");
        appeals.set(input.id,{id:input.id,measureId:row.id,appellantId:input.actorId,ordinal,body:input.body,
          createdAt:clock().toISOString(),resolvedAt:null,explanation:null,remedy:null,status:"pending"});
        return {id:input.id,measureId:row.id,ordinal};
      },
      async resolveAppeal(input) {
        admit(input.actorId);
        const row=rowFor(input.measureId),issuerLevel=authority(input.actorId,row.targetUserId,row.floor);
        const appeal=appeals.get(input.appealId);
        if(!appeal||appeal.measureId!==row.id||appeal.appellantId!==row.targetUserId)return notFound("appeal does not belong to measure");
        const result=(version:number)=>({appealId:appeal.id,measureId:row.id,outcome:input.outcome,version,remedy:input.remedy});
        const prior=replay(row.id,input.operationId,input.actorId,"measure.appealResolved",input.fingerprint);
        if(prior!==undefined)return result(prior);
        manager(input.actorId);requireActive(row);
        if(row.version!==input.expectedVersion||appeal.status!=="pending")conflict("measure or appeal changed");
        const common={measureId:row.id,operationId:input.operationId,actorId:input.actorId,expectedVersion:input.expectedVersion,
          reason:input.explanation,fingerprint:input.fingerprint};
        const after=input.outcome==="rejected"?row:transition(row,input.remedy==="change"?
          {...common,restrictions:input.restrictions!,expiresAt:input.expiresAt}:common,issuerLevel,true);
        appeals.set(appeal.id,{...appeal,status:input.outcome,resolvedAt:clock().toISOString(),explanation:input.explanation,remedy:input.remedy});
        if(after!==row)store(after,appeal.id);
        record(input.actorId,after,"measure.appealResolved",input.explanation,copyState(row),{operationId:input.operationId,
          fingerprint:input.fingerprint,appealId:appeal.id,outcome:input.outcome,...(input.remedy?{remedy:input.remedy}:{})});
        return result(after.version);
      },
    };
    const service=new UserMeasuresService(repository);
    return {
      async ownList(id){admit(id);return list(id);},
      async activeRestrictions(id){admit(id);return restrictions(id);},
      async ownDetail(id,measureId){admit(id);const row=rowFor(measureId);if(row.targetUserId!==id)return notFound("measure not found");return detail(row);},
      async adminTarget(actorId,targetId){manager(actorId);authority(actorId,targetId);return {id:targetId,name:target(targetId).identity.name,measures:list(targetId)};},
      async adminDetail(actorId,id){manager(actorId);const row=rowFor(id),actorLevel=authority(actorId,row.targetUserId);
        return {...detail(row),targetUserId:row.targetUserId,targetName:target(row.targetUserId).identity.name,canMutate:actorLevel>=row.floor};},
      async adminPendingAppeals(actorId,page=0){
        manager(actorId);
        if(!Number.isSafeInteger(page)||page<0||page>1000)conflict("invalid pending appeal page");
        const rows=[...appeals.values()].filter(a=>a.status==="pending"&&active(rowFor(a.measureId)))
          .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id));
        const items:UserMeasurePendingAppeal[]=[];
        for(const a of rows.slice(page*25,(page+1)*25)){
          const row=rowFor(a.measureId);
          try{authority(actorId,row.targetUserId,row.floor);}catch(error){if(error instanceof UserMeasureForbiddenError)continue;throw error;}
          items.push({id:a.id,measureId:row.id,ordinal:a.ordinal,submittedAt:a.createdAt,targetUserId:row.targetUserId,targetName:target(row.targetUserId).identity.name});
        }
        return {appeals:items,nextPage:rows.length>(page+1)*25?page+1:null};
      },
      create:input=>service.create(input),change:input=>service.change(input),lift:input=>service.lift(input),
      submitAppeal:input=>service.submitAppeal(input),resolveAppeal:input=>service.resolveAppeal(input),
    };
  }
  function monitoring() {
    const rows = [...measures.values()], appealRows = [...appeals.values()];
    const effective = (row: Measure, restriction: UserMeasureRestrictionId) => active(row)
      && row.targetUserId !== ownerId && row.restrictions.includes(restriction)
      && (!administrative.has(restriction) || row.floor > level(row.targetUserId));
    return { rows, appealRows, effective, status };
  }
  return {forRequest,assertRestriction,isRestricted,restrictions,monitoring};
}
