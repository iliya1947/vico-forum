import { MAX_ATTENTION_PAGE } from "../forum/attention-page-limit";
import {ComplaintInputError} from "../../db/complaints-domain";
import type {ReviewCase, ReviewPages} from "./review-contract";
export const reviewHeaders={"Cache-Control":"private, no-store"};
export function reviewPages(url:string):ReviewPages {
 const query=new URL(url).searchParams;
 const allowed=new Set(["reports","notes","evidence","context"]);
 for(const key of query.keys())if(!allowed.has(key)||query.getAll(key).length!==1)throw new ComplaintInputError("invalid review page");
 const parse=(key:keyof ReviewPages)=>{
  const value=query.get(key);
  if(value===null)return 0;
  if(!/^(0|[1-9]\d{0,4})$/.test(value)||Number(value)>MAX_ATTENTION_PAGE)throw new ComplaintInputError("invalid review page");
  return Number(value);
 };
 return {reports:parse("reports"),notes:parse("notes"),evidence:parse("evidence"),context:parse("context")};
}

// The complaint role alone does not confer Help duplicate-review access.
// Redact workflow identifiers before route data reaches the browser.
export function presentReviewTopic(item: ReviewCase): ReviewCase["topic"] {
 const topic=item.topic;
 const {bestAnswerHidden,...visibleTopic}=topic;
 return {...visibleTopic,
  ...(item.permissions.solution ? {bestAnswerHidden} : {}),
  bestAnswer:topic.bestAnswer?.solutionModerationStatus==="needs-review" && !item.permissions.solutionModeration
    ? {...topic.bestAnswer,solutionModerationStatus:null}:topic.bestAnswer,
  duplicateRelationshipId:item.permissions.duplicate?topic.duplicateRelationshipId:null,
  pendingHelpDuplicateAppeal:item.permissions.duplicate?topic.pendingHelpDuplicateAppeal:null};
}
