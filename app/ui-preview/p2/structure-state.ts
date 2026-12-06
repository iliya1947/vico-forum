import { AdminForumUnavailableError } from "../../../db/admin-forum-error";
import { AdminUsersUnavailableError } from "../../../db/admin-users-error";
import { AdminHistoryUnavailableError } from "../../../db/admin-history-error";
import { TopicMoveWriteUnavailableError } from "../../../db/topic-move-error";
import type { AdminBrowsePage, AdminForumReader } from "../../../db/admin-forum";
import type { AdminUsersReader } from "../../../db/admin-users";
import type { AdminHistoryReader, StructureHistoryChange, StructureHistoryVersion } from "../../../db/admin-history";
import type { ForumStructureReader, StructureDestination } from "../../../db/forum-structure-reader";
import type { CategoryStructure, SectionStructure, StructureWriter } from "../../../db/forum-structure";
import type { TopicMoveWriter } from "../../../db/topic-move";
import type { AuthorizationCapability } from "../../../db/authorization-service";
import type { UserMeasureRestrictionId } from "../../admin/user-measure-restrictions";
import { HELP_SOLUTIONS_CATEGORY_ID as HELP, HELP_SOLUTIONS_SERVICE_SECTION_ID as SERVICE } from "../../../db/forum-identifiers";
import { BIGINT_MAX, parseStructureCounter, validateStructureName, StructureForbiddenError, StructureNotFoundError,
  StructureConflictError, StructureValidationError, StructureWriteUnavailableError } from "../../../db/forum-structure-contract";
import { decodeStructureCursor, encodeStructureCursor, structureIdentity, type StructureBrowseScope } from "../../../db/structure-browse";
import { adminAccess } from "../../admin/access";
import type { P2ForumState } from "./forum-state";

export type P2AdminForumFault = "admin-forum-read" | "admin-users-read" | "admin-history-read"
  | "structure-write" | "topic-move-write";
export type PreviewAdmission = (id: string, restriction?: UserMeasureRestrictionId) => void;
type Named = { id: string; name: string };
const cmp = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const position = (a: string, b: string) => BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0;
const order = (a: CategoryStructure, b: CategoryStructure) => position(a.sortPosition, b.sortPosition) || cmp(a.id, b.id);
const named = ({ id, name }: Named) => ({ id, name });
const matches = (query: string, ...values: string[]) => values.some(value => value.toLowerCase().includes(query.toLowerCase()));
const increment = (value: string, reason: "version-exhausted" | "position-exhausted") => {
  const n = parseStructureCounter(value);
  if (n === BIGINT_MAX) throw new StructureConflictError(reason);
  return String(n + 1n);
};
function cursorPage<T, P>(rows: T[], scope: StructureBrowseScope, after: string | undefined,
  tuple: (row: T) => string[], project: (row: T) => P): AdminBrowsePage<P> {
  const prior = decodeStructureCursor(scope, after);
  const positions = scope.kind === "admin-categories" ? [0, 1] : scope.kind === "sections" ? [0, 2] : [0];
  const compare = (a: string[], b: string[]) => {
    for (let i = 0; i < a.length; i++) {
      const result = positions.includes(i) ? position(a[i]!, b[i]!) : cmp(a[i]!, b[i]!);
      if (result) return result;
    }
    return 0;
  };
  const remaining = rows.sort((a, b) => compare(tuple(a), tuple(b))).filter(row => !prior || compare(tuple(row), prior) > 0);
  const page = remaining.slice(0, 25);
  const last = page.at(-1);
  return { items: page.map(project), total: rows.length,
    next: remaining.length > 25 && last ? encodeStructureCursor(scope, tuple(last)) : null };
}
function idPage<T extends {id: string}>(rows: T[], after?: string): AdminBrowsePage<T> {
  const remaining = rows.sort((a,b) => cmp(a.id,b.id)).filter(row => after === undefined || row.id > after);
  const items = remaining.slice(0,25);
  return { items, total: rows.length, next: remaining.length > 25 ? items.at(-1)!.id : null };
}
const categoryState = ({ name, sortPosition }: CategoryStructure) => ({ name, sortPosition });
const sectionState = (row: SectionStructure) => ({ ...categoryState(row), categoryId: row.categoryId });

export function createP2StructureCapabilities(state: P2ForumState, authorization: AuthorizationCapability, admit: PreviewAdmission, currentActor: () => string | null, fault?: P2AdminForumFault) {
  const { categories, sections, structure } = state;
  const category = (id: string) => categories.find(row => row.id === id);
  const section = (id: string) => sections.find(row => row.id === id);
  const ordinaryCategory = (id: string) => {
    const row = category(structureIdentity(id));
    if (!row || row.id === HELP) throw new StructureNotFoundError("Ordinary category not found");
    return row;
  };
  const ordinarySection = (id: string) => {
    const row = section(structureIdentity(id));
    if (!row || row.id === SERVICE || row.categoryId === HELP) throw new StructureNotFoundError("Ordinary section not found");
    return row;
  };
  const visibleTopics = (id: string) => [...state.topics.values()].filter(row => row.sectionId === id && !row.hidden);
  const counts = (ids: string[]) => {
    const topics = ids.flatMap(visibleTopics);
    return { topicCount: topics.length, postCount: topics.reduce((sum,row) => sum + state.visibleThread(row.id).length, 0) };
  };
  const projectCategory = (row: CategoryStructure) => {
    const children = sections.filter(s => s.categoryId === row.id);
    return { ...named(row), sectionCount: children.length, ...counts(children.map(s => s.id)), reserved: row.id === HELP };
  };
  const projectSection = (row: SectionStructure) => ({ ...named(row), category: named(category(row.categoryId)!),
    ...counts([row.id]), service: row.id === SERVICE });
  async function readAdmission(kind: "canReadForum" | "canReadUsers" | "canReadHistory") {
    const actor = currentActor();
    if (!actor) throw new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "private, no-store" } });
    const access = adminAccess(new Set((await authorization.forUser(actor).resolve()).effectivePermissions));
    if (!access[kind]) throw new Response("Forbidden", { status: 403, headers: { "Cache-Control": "private, no-store" } });
    admit(actor);
  }
  const adminForum: AdminForumReader = {
    async listCategories(query) {
      await readAdmission("canReadForum");
      if (fault === "admin-forum-read") throw new AdminForumUnavailableError();
      const scope: StructureBrowseScope = {kind: "admin-categories", parent: null, search: query.search};
      return { ...cursorPage(categories.filter(row => matches(query.search,row.name,row.id)),scope,query.after,
        row => [row.id === HELP ? "0" : "1",row.sortPosition,row.id],projectCategory), structureVersion: structure.version };
    },
    async readCategory(id, query) {
      await readAdmission("canReadForum");
      if (fault === "admin-forum-read") throw new AdminForumUnavailableError();
      const root = category(id);
      const scope: StructureBrowseScope = { kind: "admin-sections", parent: id, search: query.search };
      const children = cursorPage(sections.filter(row => row.categoryId === id && matches(query.search,row.name,row.id)),scope,query.after,
        row => [row.sortPosition,row.id],projectSection);
      return root ? { category: projectCategory(root), sections: children, structureVersion: structure.version } : undefined;
    },
    async readSection(id) {
      await readAdmission("canReadForum");
      if (fault === "admin-forum-read") throw new AdminForumUnavailableError();
      const row = section(id);
      return row ? { ...projectSection(row), structureVersion: structure.version } : undefined;
    },
    async readSectionTopics(id,query) {
      await readAdmission("canReadForum");
      if (fault === "admin-forum-read") throw new AdminForumUnavailableError();
      const row = section(id);
      if (!row) return undefined;
      const topics = visibleTopics(id).filter(t => matches(query.search,t.title,t.id)).map(t => ({
        id:t.id,title:t.title,sourceLocale:t.sourceLocale,isSolved:t.isSolved,postCount:state.visibleThread(t.id).length,
      }));
      return { section:projectSection(row),topics:idPage(topics,query.after),structureVersion:structure.version };
    },
  };
  const adminUsers: AdminUsersReader = {
    async listUsers(query) {
      await readAdmission("canReadUsers");
      if (fault === "admin-users-read") throw new AdminUsersUnavailableError();
      const users = state.allUsers().map(({ identity }) => {
        const publicUser = state.publicUser(identity.id);
        return { id: identity.id, name: publicUser.name, image: publicUser.image, joinedAt: identity.createdAt.toISOString(),
          ...(publicUser.kind === "deleted" ? { identityKind: "deleted" as const } : {}) };
      }).filter(row => matches(query.search,row.name,row.id));
      return idPage(users,query.after);
    },
  };
  const adminHistory: AdminHistoryReader = {
    async read(cursor,limit=25) {
      await readAdmission("canReadHistory");
      if (fault === "admin-history-read") throw new AdminHistoryUnavailableError();
      if (!Number.isInteger(limit)||limit<1||limit>50) throw new Error("Invalid history page size");
      const before = cursor ? parseStructureCounter(cursor.position) : null;
      const rows = [...state.history].reverse().filter(row=>before===null||BigInt(row.position)<before);
      const page = rows.slice(0,limit);
      return {events:page.map(({id,at,actorId,actorLabel,change,reason})=>({id,at,actorId,actorLabel,change,reason})),next:rows.length>limit?{position:page.at(-1)!.position}:null};
    },
  };
  async function admission(actorId: string, moveOnly: boolean, writeStructure = false) {
    structureIdentity(actorId);
    admit(actorId,"admin.forum");
    const resolver=authorization.forUser(actorId);
    const allowed = writeStructure ? await resolver.has("forum.structure.manage")
      : await resolver.has("forum.topic.move") || (!moveOnly && await resolver.has("forum.structure.manage"));
    if (!allowed) throw new StructureForbiddenError("Structure permission required");
    admit(actorId,"admin.forum");
  }
  function eligibleTopic(id: string) {
    const topic=state.topics.get(id), source=topic&&section(topic.sectionId);
    return topic && source && source.id !== SERVICE && source.categoryId !== HELP ? topic : undefined;
  }
  const reader: ForumStructureReader = {
    async readMoveContext(actorId,id) {
      structureIdentity(id); await admission(actorId,true);
      const topic=eligibleTopic(id);
      if (!topic || (topic.hidden && !await authorization.forUser(actorId).has("forum.content.visibility.manage"))) return undefined;
      admit(actorId,"admin.forum");
      const place=state.location(topic);
      return {actorId,topicId:id,currentSection:{...place.section,category:place.category},isHidden:topic.hidden,
        locationVersion:structure.locationVersions.get(id)??"0",structureVersion:structure.version};
    },
    async listDestinations(actorId,query) {
      if (query.kind!=="categories"&&query.kind!=="sections") throw new StructureValidationError("Unknown destination kind");
      const scope:StructureBrowseScope={kind:query.kind,parent:query.parent??null,search:query.search};
      if (query.kind==="categories"&&scope.parent!==null) throw new StructureValidationError("Categories cannot have a parent");
      await admission(actorId,false);
      const page=query.kind==="categories"?
        cursorPage(categories.filter(row=>row.id!==HELP&&matches(query.search,row.name,row.id)),scope,query.after,row=>[row.sortPosition,row.id],named):
        cursorPage(sections.filter(row=>row.id!==SERVICE&&row.categoryId!==HELP&&(scope.parent===null||scope.parent===row.categoryId)
          &&matches(query.search,row.name,row.id,category(row.categoryId)!.name,row.categoryId)),scope,query.after,
          row=>[category(row.categoryId)!.sortPosition,row.categoryId,row.sortPosition,row.id],
          (row):StructureDestination=>({...named(row),category:named(category(row.categoryId)!)}));
      return {...page,actorId,structureVersion:structure.version};
    },
  };
  function check(expected: string) {
    if (parseStructureCounter(expected).toString()!==structure.version) throw new StructureConflictError("stale");
  }
  const unchanged=<T>(value:T)=>({value:{...value},structureVersion:structure.version,changed:false});
  function commit<T>(actorId:string,value:T,apply:()=>void,change:(versions:StructureHistoryVersion)=>StructureHistoryChange) {
    const previousVersion=structure.version,version=increment(previousVersion,"version-exhausted");
    const event=change({previousVersion,version});
    if (fault === "structure-write") throw new StructureWriteUnavailableError();
    apply(); structure.version=version; state.recordHistory(actorId,event);
    return {value:{...value},structureVersion:version,changed:true};
  }
  const appendPosition=(rows:CategoryStructure[])=>{
    const last=[...rows].sort(order).at(-1);
    return last?increment(last.sortPosition,"position-exhausted"):"0";
  };
  function replace<T extends CategoryStructure>(rows:T[],row:T) {
    const index=rows.findIndex(item=>item.id===row.id);
    if(index<0) throw new StructureNotFoundError("Structure row missing");
    rows[index]=row;
  }
  function neighbor<T extends CategoryStructure>(rows:T[],row:T,direction:"up"|"down") {
    if(direction!=="up"&&direction!=="down") throw new StructureValidationError("Invalid reorder direction");
    const sorted=[...rows].sort(order),index=sorted.findIndex(item=>item.id===row.id);
    return sorted[index+(direction==="up"?-1:1)];
  }
  const writer:StructureWriter={
    async createCategory(actor,input) {
      const name=validateStructureName(input.name); await admission(actor,false,true); check(input.expectedStructureVersion);
      const value={id:crypto.randomUUID(),name,sortPosition:appendPosition(categories.filter(row=>row.id!==HELP))};
      return commit(actor,value,()=>categories.push(value),versions=>({action:"category.created",targetType:"category",targetId:value.id,targetLabel:name,context:{...versions,before:null,after:categoryState(value)}}));
    },
    async renameCategory(actor,id,input) {
      const name=validateStructureName(input.name); await admission(actor,false,true);check(input.expectedStructureVersion);
      const before=ordinaryCategory(id);if(before.name===name)return unchanged(before);
      const value={...before,name};return commit(actor,value,()=>replace(categories,value),versions=>({action:"category.renamed",targetType:"category",targetId:id,targetLabel:name,context:{...versions,before:categoryState(before),after:categoryState(value)}}));
    },
    async reorderCategory(actor,id,input) {
      await admission(actor,false,true);check(input.expectedStructureVersion);const before=ordinaryCategory(id);
      const other=neighbor(categories.filter(row=>row.id!==HELP),before,input.direction);
      if(!other)return unchanged(before);
      if(other.sortPosition===before.sortPosition)throw new StructureConflictError("order-invariant");
      const value={...before,sortPosition:other.sortPosition};
      return commit(actor,value,()=>{replace(categories,value);replace(categories,{...other,sortPosition:before.sortPosition});},
        versions=>({action:"category.reordered",targetType:"category",targetId:id,targetLabel:value.name,context:{...versions,before:categoryState(before),after:categoryState(value),neighborId:other.id,neighborBeforePosition:other.sortPosition,neighborAfterPosition:before.sortPosition}}));
    },
    async createSection(actor,id,input) {
      const name=validateStructureName(input.name);await admission(actor,false,true);check(input.expectedStructureVersion);ordinaryCategory(id);
      const value={id:crypto.randomUUID(),name,categoryId:id,sortPosition:appendPosition(sections.filter(row=>row.categoryId===id))};
      return commit(actor,value,()=>sections.push(value),versions=>({action:"section.created",targetType:"section",targetId:value.id,targetLabel:name,context:{...versions,before:null,after:sectionState(value)}}));
    },
    async renameSection(actor,id,input) {
      const name=validateStructureName(input.name);await admission(actor,false,true);check(input.expectedStructureVersion);const before=ordinarySection(id);
      if(before.name===name)return unchanged(before);const value={...before,name};
      return commit(actor,value,()=>replace(sections,value),versions=>({action:"section.renamed",targetType:"section",targetId:id,targetLabel:name,context:{...versions,before:sectionState(before),after:sectionState(value)}}));
    },
    async reorderSection(actor,id,input) {
      await admission(actor,false,true);check(input.expectedStructureVersion);const before=ordinarySection(id);
      const other=neighbor(sections.filter(row=>row.categoryId===before.categoryId&&row.id!==SERVICE),before,input.direction);
      if(!other)return unchanged(before);
      if(other.sortPosition===before.sortPosition)throw new StructureConflictError("order-invariant");
      const value={...before,sortPosition:other.sortPosition};
      return commit(actor,value,()=>{replace(sections,value);replace(sections,{...other,sortPosition:before.sortPosition});},
        versions=>({action:"section.reordered",targetType:"section",targetId:id,targetLabel:value.name,context:{...versions,before:sectionState(before),after:sectionState(value),neighborId:other.id,neighborBeforePosition:other.sortPosition,neighborAfterPosition:before.sortPosition}}));
    },
    async moveSection(actor,id,input) {
      await admission(actor,false,true);check(input.expectedStructureVersion);const before=ordinarySection(id);
      if(input.targetCategoryId===HELP)throw new StructureConflictError("reserved-destination");
      ordinaryCategory(input.targetCategoryId);
      if(before.categoryId!==structureIdentity(input.expectedCategoryId))throw new StructureConflictError("parent-changed");
      if(before.categoryId===input.targetCategoryId)return unchanged(before);
      const value={...before,categoryId:input.targetCategoryId,sortPosition:appendPosition(sections.filter(row=>row.categoryId===input.targetCategoryId))};
      return commit(actor,value,()=>replace(sections,value),versions=>({action:"section.moved",targetType:"section",targetId:id,targetLabel:value.name,context:{...versions,before:sectionState(before),after:sectionState(value)}}));
    },
  };
  const move:TopicMoveWriter={
    async moveTopic(actorId,topicId,input) {
      structureIdentity(topicId);structureIdentity(input.expectedSectionId);structureIdentity(input.targetSectionId);
      const expectedLocation=parseStructureCounter(input.expectedLocationVersion).toString();
      await admission(actorId,true);
      const topic=eligibleTopic(topicId),target=section(input.targetSectionId);
      if(!topic||!target|| (topic.hidden&&!await authorization.forUser(actorId).has("forum.content.visibility.manage")))throw new StructureNotFoundError("Movable topic or destination not found");
      admit(actorId,"admin.forum");
      check(input.expectedStructureVersion);
      const locationVersion=structure.locationVersions.get(topicId)??"0";
      if(topic.sectionId!==input.expectedSectionId||locationVersion!==expectedLocation)throw new StructureConflictError("stale");
      if(target.id===SERVICE||target.categoryId===HELP)throw new StructureConflictError("reserved-destination");
      const response={topicId,currentSectionId:target.id,structureVersion:structure.version,locationVersion,changed:false};
      if(topic.sectionId===target.id)return response;
      const version=increment(locationVersion,"version-exhausted");
      const location=(id:string)=>{const s=section(id)!,c=category(s.categoryId)!;return {sectionId:s.id,sectionName:s.name,categoryId:c.id,categoryName:c.name};};
      const before=location(topic.sectionId),after=location(target.id);
      if (fault === "topic-move-write") throw new TopicMoveWriteUnavailableError();
      state.topics.set(topicId,{...topic,sectionId:target.id});
      structure.locationVersions.set(topicId,version);
      state.recordHistory(actorId,{action:"topic.moved",targetType:"topic",targetId:topicId,targetLabel:"topic:"+topicId,context:{previousVersion:locationVersion,version,before,after}});
      return {...response,locationVersion:version,changed:true};
    },
  };
  return {adminForum,adminUsers,adminHistory,reader,writer,move};
}
