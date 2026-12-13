import type {RouterContextProvider} from "react-router";
import {authSessionForRequest} from "../auth/request-context";
import {authSessionPresentationStamp} from "../auth/session-presentation.server";
import {registryForRequest} from "../localization/request-context";
import {RegistryConnectionUnavailableError} from "../localization/persistent-registry";
import {ComplaintStorageUnavailableError} from "../../db/hyperdrive-complaints";
import {complaintId} from "../../db/complaints-domain";
import {complaintReviewContext} from "./review-context";
import {presentReviewTopic,reviewPages,reviewHeaders} from "./review.server";
import {complaintReviewer,complaintHttpError} from "./queue.server";

export async function readReviewSnapshot({url,params,context}:{url:URL;params:{locale?:string;caseId?:string};context:RouterContextProvider}){
 try{
  const actor=await complaintReviewer(context);
  const session=authSessionForRequest(context);
  if(!session||session.user.id!==actor)throw new Response("Unauthorized",{status:401,headers:reviewHeaders});
  const id=complaintId(params.caseId);
  const page=await context.get(complaintReviewContext).read(actor,id,reviewPages(url.href));
  let registry;
  try{({registry}=await registryForRequest(context));}
  catch(error){
   if(error instanceof RegistryConnectionUnavailableError)throw new ComplaintStorageUnavailableError("source registry unavailable",{cause:error});
   throw error;
  }
  const direction=(locale:string)=>locale==="und"?"auto" as const:registry.find(locale)?.locale.direction??"auto" as const;
  const present=(source:typeof page.reported)=>({...source,direction:direction(source.sourceLocale)});
  const item={...page,topic:presentReviewTopic(page),reported:present(page.reported),current:present(page.current),
    currentTopicTitle:present(page.currentTopicTitle),
    context:{...page.context,items:page.context.items.map(post=>({...post,direction:direction(post.sourceLocale)}))}};
  return {accountId:actor,sessionStamp:await authSessionPresentationStamp(session.session.token),locale:params.locale??"en",item};
 }catch(e){return complaintHttpError(e);}
}
