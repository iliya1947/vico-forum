import {useOwnerSnapshot} from "../super-admin/owner-snapshot";
import { data, useLoaderData, type RouterContextProvider } from "react-router";
import { complaintQueueContext } from "../complaints/queue-context";
import { complaintCommand, complaintCommandFailure, complaintHttpError, complaintReviewer, complaintPrivateHeaders, requireComplaintViewAccount } from "../complaints/queue.server";
import { complaintId, ComplaintInputError } from "../../db/complaints-domain";
import { ComplaintActivityBoundary, ComplaintTriageView } from "../complaints/queue-view";
import { ForumRouteError } from "../forum/ui";
import { presentComplaintCases } from "../complaints/queue-presentation.server";

export function headers(){return complaintPrivateHeaders;}
export async function loader({params,context}:{params:{locale?:string;caseId?:string};context:RouterContextProvider}) {
  try{const actor=await complaintReviewer(context);
    const item=await context.get(complaintQueueContext).readTriage(actor,complaintId(params.caseId));
    return {accountId:actor,locale:params.locale??"en",item:(await presentComplaintCases(context,[item]))[0]!};
  }catch(error){return complaintHttpError(error);}
}
export async function action({request,params,context}:{request:Request;params:{caseId?:string};context:RouterContextProvider}): Promise<ReturnType<typeof data<{ok:true;operationId:string}>>|ReturnType<typeof complaintCommandFailure>> {
  try{
    const {actor,form}=await complaintCommand(request,context);
    requireComplaintViewAccount(form,actor);
    const priority=form.get("priority"), version=form.get("expectedVersion");
    if(!["auto","1","2","3"].includes(priority??"")||!version||!/^[1-9]\d{0,9}$/.test(version)||Number(version)>2147483647)throw new ComplaintInputError();
    const operationId=complaintId(form.get("operationId"));
    await context.get(complaintQueueContext).changePriority(actor,{caseId:complaintId(params.caseId),
      operationId,expectedVersion:Number(version),priority:priority==="auto"?null:Number(priority)});
    return data({ok:true as const,operationId},{headers:complaintPrivateHeaders});
  }catch(error){return complaintCommandFailure(error);}
}
export default function ComplaintTriageRoute(){const data=useLoaderData<typeof loader>();if(!useOwnerSnapshot(data,data.accountId))return null;return <ComplaintActivityBoundary key={JSON.stringify([data.accountId,data.item.id])}
  accountId={data.accountId} locale={data.locale} caseId={data.item.id}>
  <ComplaintTriageView {...data}/>
</ComplaintActivityBoundary>;}
export const ErrorBoundary=ForumRouteError;
