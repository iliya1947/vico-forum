import type { RouterContextProvider } from "react-router";
import { loader as loadCanonicalTopic } from "./topic";
import { editorWire, topicEditorAdmission, topicEditorMediaType } from "../forum/topic-editor-wire";
import { reportRouteError } from "../server-logging";

const policy = {"Cache-Control":"private, no-store","Content-Type":topicEditorMediaType};
const answer=(attempt:string,kind:"unavailable"|"denied",status:number)=>
  Response.json({attempt,kind},{status,headers:policy});
export async function loader({params, request, context}: {
  params:{locale?:string;topicId?:string;purpose?:string;attempt?:string};request:Request;context:RouterContextProvider;
}) {
  const attempt=params.attempt ?? "";
  if (request.method!=="GET" || (params.purpose!=="reply" && params.purpose!=="title") || !/^[0-9a-f-]{36}$/iu.test(attempt)) return answer(attempt,"denied",400);
  try {
    const result=await loadCanonicalTopic({params,request,context});
    if (!result.data.readAdmission || !result.data.watchActorId) return answer(attempt,"denied",403);
    // The ordinary projection deliberately fails closed if rights or measures
    // cannot be read. A false flag cannot distinguish that from a real refusal.
    // Return no projection until the initiating editor has positive evidence.
    const admission=topicEditorAdmission(result.data,params.purpose);
    if (admission==="unconfirmed")
      return answer(attempt,"unavailable",503);
    return Response.json({attempt,kind:"fresh",writable:admission==="writable",page:editorWire(result.data)},{headers:policy});
  } catch(error) {
    if(error instanceof Response && [401,403,404].includes(error.status)) return answer(attempt,"denied",error.status);
    if(!(error instanceof Response && error.status===503))reportRouteError(error);
    return answer(attempt,"unavailable",503);
  }
}
