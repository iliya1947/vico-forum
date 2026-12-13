import { data, type RouterContextProvider } from 'react-router';
import { authSessionForRequest } from './request-context';
import { authSessionPresentationStamp } from './session-presentation.server';
import { documentResource, type DocumentParams, type PrivateDocumentKind, type PresentationOwner } from './private-document';

/** Use the actor admitted by the route's existing read or command. Neither the
 * equality-only stamp nor the per-read identity grants access to any command. */
export async function presentationScope(context:RouterContextProvider, actor:string|undefined,
  kind:PrivateDocumentKind, params:DocumentParams, search?:URLSearchParams):Promise<Omit<PresentationOwner,'admission'>|null> {
  const session=authSessionForRequest(context);
  if (!actor || !session?.session.token || session.user.id!==actor) return null;
  return { actor, stamp:await authSessionPresentationStamp(session.session.token),
    resource:documentResource(kind,params,search) };
}

export async function presentationOwner(...args:Parameters<typeof presentationScope>):Promise<PresentationOwner|null> {
  const scope=await presentationScope(...args);
  return scope && {...scope, admission:crypto.randomUUID()};
}

export function withDocumentFeedback<T extends object>(response:ReturnType<typeof data<T>>,
  scope:Omit<PresentationOwner,'admission'>|null) {
  return data({...response.data, scope}, response.init ?? undefined);
}
