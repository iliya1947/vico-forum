import type {RouterContextProvider} from "react-router";
import {complaintReviewContext} from "../complaints/review-context";
import {complaintReviewer,complaintHttpError} from "../complaints/queue.server";
import {complaintId} from "../../db/complaints-domain";
import {deliverAttachment} from "./attachment-download";
import {reviewHeaders} from "../complaints/review.server";

const evidenceHeaders={...reviewHeaders,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox"};
export function headers(){return evidenceHeaders;}
export async function loader({params,context}:{params:{caseId?:string;attachmentId?:string};context:RouterContextProvider}){
 try{
  const actor=await complaintReviewer(context);
  const item=await context.get(complaintReviewContext).evidence(actor,complaintId(params.caseId),complaintId(params.attachmentId));
  const delivered=await deliverAttachment(context,{...item,detectedType:""},null,"protected");
  for(const [key,value] of Object.entries(evidenceHeaders))delivered.headers.set(key,value);
  return delivered;
 }catch(error){return complaintHttpError(error);}
}
