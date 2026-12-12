import type {RouterContextProvider} from "react-router";
import {complaintAppealContext} from "../complaints/appeal-context";
import {complaintReviewer,complaintHttpError,complaintPrivateHeaders} from "../complaints/queue.server";
import {complaintId} from "../../db/complaints-domain";
import {deliverAttachment} from "./attachment-download";
const headersValue={...complaintPrivateHeaders,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox"};
export function headers(){return headersValue;}
export async function loader({params,context}:{params:{caseId?:string;appealId?:string;attachmentId?:string};context:RouterContextProvider}){
 try{
  const actor=await complaintReviewer(context,"forum.complaint.appeal.review");
  const item=await context.get(complaintAppealContext).evidence(actor,complaintId(params.caseId),
    complaintId(params.appealId),complaintId(params.attachmentId));
  const delivered=await deliverAttachment(context,{...item,detectedType:""},null,"protected");
  for(const [key,value] of Object.entries(headersValue))delivered.headers.set(key,value);
  return delivered;
 }catch(error){return complaintHttpError(error);}
}
