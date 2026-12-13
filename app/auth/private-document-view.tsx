import { Fragment, useState, type ReactNode } from 'react';
import { useLoaderData, useLocation, useParams } from 'react-router';
import { useHeaderAuthSessionStamp, useHeaderAuthUser } from './auth-controls';
import { ForumShell } from '../forum/ui';
import { admittedPresentation, documentResource, type PresentationOwner, type PrivateDocumentKind } from './private-document';

export function PrivateDocument({kind,children}:{kind:PrivateDocumentKind;children:ReactNode}) {
  const owner=useLoaderData<{owner?:PresentationOwner|null}>()?.owner;
  const params=useParams();
  const resource=documentResource(kind,params,new URLSearchParams(useLocation().search));
  const actor=useHeaderAuthUser()?.id ?? null;
  const stamp=useHeaderAuthSessionStamp();
  const allowed=admittedPresentation(owner,actor,stamp,resource);
  // Retire the actual admitted read, not a JS object reference. Only a fresh
  // matched read can restore it. Same-scope revalidation preserves child state.
  const [retired,setRetired]=useState<ReadonlySet<string>>(()=>new Set());
  if (!allowed && owner?.admission && !retired.has(owner.admission)) {
    setRetired(new Set(retired).add(owner.admission));
  }
  if (!allowed || !owner || retired.has(owner.admission)) {
    const variant=kind.startsWith('account-')?'profile':kind.startsWith('complaint-')?'attention':'admin';
    return <ForumShell locale={params.locale??'en'} variant={variant}>{null}</ForumShell>;
  }
  return <Fragment key={JSON.stringify([actor,stamp,resource])}>{children}</Fragment>;
}
