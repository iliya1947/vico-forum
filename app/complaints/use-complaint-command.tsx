import {useEffect,useRef,useState,type FormEvent} from "react";
import {useFetcher} from "react-router";
import {useTranslation} from "react-i18next";
import type {AppealCommandError} from "./appeal-feedback";

type Reply={ok?:true;intent?:string;operationId?:string;error?:AppealCommandError};
type Attempt={scope:string;id:string;values:string;before:Reply|undefined;retryAfterUnknown:boolean};
type Feedback="commandNotSent"|"commandChangedUnconfirmed"|"commandUnconfirmed";

// Staff tools become usable on mount. A participant's editor is the activation
// boundary, including focus acquired before hydration. Neither allocates a UUID.
export function useComplaintCommand(scope:string,mode:"staff"|"participant"="staff",intent?:"note"|"decision"){
 const fetcher=useFetcher<Reply>();
 const [mounted,setMounted]=useState(false),[activated,setActivated]=useState(false);
 const editor=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{
  setMounted(true);
  if(editor.current&&editor.current===document.activeElement)setActivated(true);
 },[]);
 const ready=mounted&&(mode==="staff"||activated);
 const [attempt,setAttempt]=useState<Attempt|null>(null);
 const [notice,setNotice]=useState<{scope:string;key:Feedback}|null>(null);
 const feedback=notice?.scope===scope?notice.key:null;
 const show=(key:Feedback)=>setNotice({scope,key});
 const inFlight=useRef(false);
 const current=attempt?.scope===scope?attempt:null;
 const reply=current&&fetcher.data!==current.before?fetcher.data:undefined;
 const acknowledged=reply?.ok&&reply.operationId===current?.id&&(!intent||reply.intent===intent)?current?.id:undefined;
 const busy=fetcher.state!=="idle";

 function submit(event:FormEvent<HTMLFormElement>,allowed=true){
  event.preventDefault();
  if(!ready||!allowed||busy||inFlight.current)return;
  let packet:FormData, next:Attempt;
  try{
   packet=new FormData(event.currentTarget);
   const values=JSON.stringify([...packet]);
   const refused=reply?.error&&["invalid","conflict","notFound","forbidden","unauthenticated"].includes(reply.error)&&!current?.retryAfterUnknown;
   const unresolved=Boolean(current&&!acknowledged&&!refused);
   if(unresolved&&current&&values!==current.values){show("commandChangedUnconfirmed");return;}
   const id=current&&!acknowledged&&current.values===values?current.id:crypto.randomUUID();
   packet.set("operationId",id);
   next={scope,id,values,before:fetcher.data,retryAfterUnknown:unresolved};
  }catch{show("commandNotSent");return;}
  // No deferred queue: one packet taken from this form, one immediate dispatch.
  inFlight.current=true;
  setNotice(null);setAttempt(next);
  void fetcher.submit(packet,{method:"post"}).catch(()=>show("commandUnconfirmed"))
   .finally(()=>{inFlight.current=false;});
  return next.id;
 }
 return {ready,mounted,busy,editor,activate:()=>setActivated(true),submit,acknowledged,
  error:reply?.error,feedback:feedback??(!busy&&reply&&!reply.error&&!acknowledged?"commandUnconfirmed":null),reset:fetcher.reset,Form:fetcher.Form,participant:mode==="participant"};
}

export function CommandNotice({command}:{command:ReturnType<typeof useComplaintCommand>}){
 const {t}=useTranslation("common");
 if(command.feedback)return <p role="alert">{t(command.feedback)}</p>;
 if(!command.ready)return <p role="status">{t(command.mounted&&command.participant?"commandFocusEditor":"commandNeedsScripts")}</p>;
 return null;
}
