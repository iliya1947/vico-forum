import type {RouterContextProvider} from "react-router";
import {complaintReviewContext} from "../complaints/review-context";
import {complaintReviewer} from "../complaints/queue.server";
import {complaintId} from "../../db/complaints-domain";
import {deliverEvidence,evidenceHeaders,evidenceHttpError} from "../complaints/evidence.server";

export function headers(){return evidenceHeaders;}
export async function loader({params,context}:{params:{caseId?:string;attachmentId?:string};context:RouterContextProvider}){
 try{
  const actor=await complaintReviewer(context);
  const item=await context.get(complaintReviewContext).evidence(actor,complaintId(params.caseId),complaintId(params.attachmentId));
  return await deliverEvidence(context,item);
 }catch(error){return evidenceHttpError(error);}
}
