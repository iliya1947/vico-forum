import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import type {ReviewCase} from "./review-contract";

export type ReviewSnapshot={accountId:string;sessionStamp:string;locale:string;item:ReviewCase};
type ReadState={kind:"admitted";item:ReviewCase}|{kind:"unknown"|"denied"};
const pageKey=(item:ReviewCase)=>JSON.stringify([item.reports.page,item.notes.page,item.evidence.page,item.context.page]);

/** Only supplemental reads on this mounted, admitted reviewer page. Normal
 * navigations still go through the route loader, not an application cache. */
export function useReviewReread(initial:ReviewSnapshot,url:string){
 const scope=useMemo(()=>({actor:initial.accountId,stamp:initial.sessionStamp,locale:initial.locale,
   id:initial.item.id,pages:pageKey(initial.item),url}),[initial,url]);
 const [override,setOverride]=useState<{scope:typeof scope;read:ReadState}|null>(null);
 const latest=useRef(scope), flight=useRef<AbortController|null>(null),retired=useRef(false);
 const admitted=useRef(true);
 const commands=useRef(new Set<symbol>()),deferred=useRef(false);
 const invalidate=useCallback(()=>{const old=flight.current;flight.current=null;old?.abort();},[]);
 useLayoutEffect(()=>{
   latest.current=scope;retired.current=false;admitted.current=true;deferred.current=false;
   // The route supplied a genuinely new canonical projection. A request from
   // the superseded page must not replace it, even if transport ignores abort.
   return ()=>{retired.current=true;invalidate();};
 },[scope,invalidate]);
 const reread=useCallback((withdraw=false)=>{
   if(latest.current!==scope||retired.current)return;
   // A lease 404 is newer information than any read already in flight.
   if(withdraw){admitted.current=false;invalidate();setOverride({scope,read:{kind:"unknown"}});}

   if(commands.current.size){deferred.current=true;return;}
   if(flight.current)return;
   const controller=new AbortController();
   flight.current=controller;
   const current=()=>flight.current===controller&&latest.current===scope&&!retired.current;
   const publish=(read:ReadState)=>{
    if(!current())return;
    admitted.current=read.kind==="admitted";
    if(read.kind==="denied")retired.current=true;
    setOverride({scope,read});
   };
   void (async()=>{
    try{
     const response=await fetch(url,{cache:"no-store",credentials:"same-origin",redirect:"error",
      signal:controller.signal,headers:{Accept:"application/json"}});
     if(!current())return;
     if([401,403,404,409].includes(response.status)){publish({kind:"denied"});return;}
     if(response.status!==200||!response.headers.get("content-type")?.startsWith("application/json")){publish({kind:"unknown"});return;}
     const next:ReviewSnapshot=await response.json();
     if(!current())return;
     if(next.accountId!==scope.actor||next.sessionStamp!==scope.stamp||next.item?.id!==scope.id||next.locale!==scope.locale){
       publish({kind:"denied"});return;
     }
     if(pageKey(next.item)!==scope.pages){publish({kind:"unknown"});return;}
     publish({kind:"admitted",item:next.item});
    }catch{publish({kind:"unknown"});}
    finally{if(flight.current===controller)flight.current=null;}
   })();
 },[scope,url,invalidate]);
 // A read begun before a command cannot supply the post-command baseline.
 // Wait for overlapping commands, but never interpret a GET as their receipt.
 const after=useRef(reread);
 useLayoutEffect(()=>{after.current=reread;},[reread]);
 const begin=useCallback(()=>{
   const token=Symbol();
   commands.current.add(token);
   if(flight.current)deferred.current=true;
   invalidate();
   return ()=>{
    commands.current.delete(token);
    if(!commands.current.size&&deferred.current){deferred.current=false;after.current();}
   };
 },[invalidate]);
 useEffect(()=>()=>{commands.current.clear();},[]);
 const deny=useCallback(()=>{
   if(latest.current!==scope)return;
   retired.current=true;admitted.current=false;deferred.current=false;invalidate();
   setOverride({scope,read:{kind:"denied"}});
 },[scope,invalidate]);
 const read:ReadState=override?.scope===scope?override.read:{kind:"admitted",item:initial.item};
 const canWrite=()=>latest.current===scope&&!retired.current&&admitted.current;
 return {read,reread,begin,deny,canWrite};
}
