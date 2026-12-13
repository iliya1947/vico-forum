import {useEffect,useRef,useState,type FormEvent} from "react";
import {Link,useFetcher,useLocation} from "react-router";
import {useTranslation} from "react-i18next";
import type {AppealCommandError} from "./appeal-feedback";

type Reply={ok?:true;intent?:string;operationId?:string;error?:AppealCommandError};
type Packet=ReadonlyArray<readonly [string,string]>;
type Attempt={scope:string;id:string;packet:Packet|null;before:Reply|undefined;replay:boolean};
const refusal=(reply:Reply|undefined)=>reply?.error&&
 (["invalid","conflict","notFound","forbidden","unauthenticated"] as const).find(key=>key===reply.error);

// Admitted staff forms prepare on mount. The participant activates the editor.
// The hook lives at the admitted actor/resource boundary, not on a versioned form.
export function useComplaintCommand(scope:string,mode:"staff"|"participant"="staff",intent?:"note"|"decision",eligible=true,read?:{admitted:boolean;begin:()=>()=>void;canWrite:()=>boolean}){
 const fetcher=useFetcher<Reply>();
 const [mounted,setMounted]=useState(false),[activated,setActivated]=useState(false);
 const editor=useRef<HTMLTextAreaElement>(null);
 const [attempt,setAttempt]=useState<Attempt|null>(null);
 const [sending,setSending]=useState(false);
 const [notSent,setNotSent]=useState(false);
 const inFlight=useRef(false);
 useEffect(()=>{setMounted(true);},[]);
 useEffect(()=>{
  if(!eligible){
   setActivated(false);
   // A later eligibility window must not resurrect this packet. Retain only
   // the ID/response correlation for honest feedback in the still-admitted view.
   setAttempt(old=>old?.packet?{...old,packet:null}:old);
  }else if(editor.current&&editor.current===document.activeElement)setActivated(true);
 },[eligible]);
 const ready=mounted&&(mode==="staff"||activated);
 const busy=sending||fetcher.state!=="idle";
 const current=attempt?.scope===scope?attempt:null;
 const reply=current&&fetcher.data!==current.before?fetcher.data:undefined;
 const acknowledged=reply?.ok&&reply.operationId===current?.id&&(!intent||reply.intent===intent)?current?.id:undefined;
 const error=refusal(reply);
 // A refusal on an explicit replay describes *that* request. It does not turn a
 // previously ambiguous write into a proven failure. A readback is never a receipt.
 const unconfirmed=Boolean(current&&!busy&&!acknowledged&&(!error||current.replay));
 const held=unconfirmed;
 const canRetry=Boolean(eligible&&read?.admitted!==false&&ready&&held&&current?.packet&&!error);
 function dispatch(id:string,fields:Packet,replay:boolean){
  if(read&&!read.canWrite())return;
  let body:FormData;
  try{
   body=new FormData();
   for(const [name,value] of fields)body.append(name,value);
   body.set("operationId",id);
  }catch{setNotSent(true);return;}
  inFlight.current=true;setSending(true);setNotSent(false);
  setAttempt({scope,id,packet:fields,before:fetcher.data,replay});
  // The authority, including the actor, write policy and CAS, is always the
  // canonical action. Completion of this promise is not proof of a write.
  const finished=read?.begin();
  void fetcher.submit(body,{method:"post"}).catch(()=>{}).finally(()=>{
   inFlight.current=false;setSending(false);finished?.();
  });
  return id;
 }
 function submit(event:FormEvent<HTMLFormElement>,allowed=true){
  event.preventDefault();
  if(!ready||!eligible||!allowed||busy||inFlight.current||held)return;
  try{
   const fields:Packet=Array.from(new FormData(event.currentTarget),([name,value])=>{
    if(typeof value!=="string")throw new TypeError("Expected text command fields");
    return [name,value] as const;
   });
   const previous=current?.packet;
   const sameRejected=error&&previous&&previous.length===fields.length&&
    fields.every(([k,v],i)=>previous[i][0]===k&&previous[i][1]===v);
   return dispatch(sameRejected?current.id:crypto.randomUUID(),fields,false);
  }catch{setNotSent(true);return;}
 }
 function retry(){
  if(!canRetry||!current?.packet||busy||inFlight.current)return;
  // Never reread controls or replace expectedVersion on an explicit replay.
  dispatch(current.id,current.packet,true);
 }
 function acceptRefreshedBaseline(){
  if(!ready||!eligible||(read&&!read.canWrite())||busy||inFlight.current||held)return false;
  // The original request was definitely refused. Acknowledging a reviewed
  // baseline starts no write; retire the attempt together with its reply.
  // In particular, never clear a refusal on replay of an uncertain write.
  if(current&&!current.replay&&error){
   setAttempt(null);
   setNotSent(false);
   fetcher.reset();
  }
  return true;
 }
 return {ready,mounted,busy,held,notSent,unconfirmed,eligible,canRetry,retry,editor,
  activate:()=>setActivated(true),submit,acknowledged,error,conflictAttempt:current&&error==="conflict"?current.id:undefined,acceptRefreshedBaseline,Form:fetcher.Form,participant:mode==="participant"};
}

export function CommandNotice({command}:{command:ReturnType<typeof useComplaintCommand>}){
 const {t}=useTranslation("common");
 const location=useLocation();
 if(command.notSent||command.unconfirmed)return <>
  {command.notSent?<p role="alert">{t("commandNotSent")}</p>:null}
  {command.unconfirmed?<p role="alert">{t("commandUnconfirmed")}</p>:null}
  {command.canRetry?<button type="button" onClick={command.retry}>{t("commandRetryOriginal")}</button>:
   command.eligible&&command.unconfirmed?<Link to={location.pathname+location.search} target="_blank" rel="noopener noreferrer">{t("commandOpenCurrent")}</Link>:null}
 </>;
 if(command.eligible&&!command.ready)return <p role="status">{t(command.mounted&&command.participant?"commandFocusEditor":"commandNeedsScripts")}</p>;
 return null;
}
