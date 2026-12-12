import type {RouterContextProvider} from "react-router";
import {complaintAppealContext} from "../complaints/appeal-context";
import {complaintReviewer} from "../complaints/queue.server";
import {complaintId} from "../../db/complaints-domain";
import {deliverEvidence,evidenceHeaders,evidenceHttpError} from "../complaints/evidence.server";

export function headers(){return evidenceHeaders;}
export async function loader({params,context}:{params:{caseId?:string;appealId?:string;attachmentId?:string};context:RouterContextProvider}){
 try{
  const actor=await complaintReviewer(context,"forum.complaint.appeal.review");
  const item=await context.get(complaintAppealContext).evidence(actor,complaintId(params.caseId),
    complaintId(params.appealId),complaintId(params.attachmentId));
  return await deliverEvidence(context,item);
 }catch(error){return evidenceHttpError(error);}
}
