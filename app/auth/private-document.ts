/** Only documents which do not already own their private presentation. This is
 * a display identity, not a permission list or a routing/query validator. */
const resources = {
  'account-measures': [[], []], 'account-measure': [['measureId'], []],
  'complaint-history': [['caseId'], ['page']], 'complaint-priority-settings': [[], []],
  admin: [[], []], 'admin-users': [[], ['q','after']], 'admin-history': [[], ['before']],
  'admin-forum': [[], ['q','after']], 'admin-category': [['categoryId'], ['q','after']],
  'admin-section': [['sectionId'], ['q','after']],
  'admin-forum-content': [[], ['kind','beforeChangedAt','beforeId']],
  'admin-measures': [[], ['target','page']], 'admin-measure': [['measureId'], []],
  'authorization-admin': [[], []],
} as const;
export type PrivateDocumentKind = keyof typeof resources;
export type DocumentParams = Readonly<Record<string,string|undefined>>;
export interface PresentationOwner {
  actor: string; stamp: string; resource: string; admission: string;
}
export function documentResource(kind:PrivateDocumentKind, params:DocumentParams, search?:URLSearchParams) {
  const [keys, query] = resources[kind];
  return JSON.stringify([kind, params.locale ?? 'en', keys.map(key=>params[key] ?? null),
    query.map(key=>{
      const value=search?.get(key);
      if (key==='q') return value?.trim() ?? '';
      if (key==='page') return value ?? (kind==='admin-measures'?'1':'0');
      if (key==='kind') return value ?? 'topic';
      return value ?? null;
    })]);
}
export function admittedPresentation(owner:PresentationOwner|null|undefined, actor:string|null,
  stamp:string|null, resource:string) {
  return !!(owner?.admission && actor && stamp && owner.actor===actor && owner.stamp===stamp && owner.resource===resource);
}

/** Router action data can outlive a keyed child. A command receipt is useful
 * only on the exact document, account and session for which it was issued. */
export function documentFeedback<T extends {scope?:Omit<PresentationOwner,'admission'>|null}>(
  result:T|undefined, owner:PresentationOwner|null|undefined):T|undefined {
  const s=result?.scope;
  return owner && s && s.actor===owner.actor && s.stamp===owner.stamp && s.resource===owner.resource ? result:undefined;
}
