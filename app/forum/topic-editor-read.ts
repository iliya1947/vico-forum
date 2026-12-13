import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import type { ForumTopicPage } from "../../db/forum-repository";
import { readEditorWire, topicEditorMediaType } from "./topic-editor-wire";
import { forumTopicPath } from "./paths";

export function visibleTopicRange(topic: ForumTopicPage) {
  const shown=new Set(topic.posts.filter(p=>p.kind!=="hidden").map(p=>p.id));
  return (topic.window?.pagePostIds ?? topic.posts.map(p=>p.id)).filter(id=>shown.has(id));
}
type Purpose="reply"|"title";
type Reason="topicClosed"|"forbidden"|"unauthenticated"|"conflict";
type Result={phase:"reading"|"denied"|"unavailable";page?:never}|{phase:"fresh";page:ReturnType<typeof readEditorWire>};
type Read={id:string;purpose:Purpose;reason:Reason;scope:string;epoch:number;retired?:boolean;result:Result};
export function useTopicEditorRead(topic:ForumTopicPage,locale:string,actor:string|null,stamp:string|null,
  admittedStamp:string|undefined) {
  const loc=useLocation();
  const [attempt,setAttempt]=useState<Read|null>(null);
  const view=useRef({topic,epoch:0});
  if(view.current.topic!==topic)view.current={topic,epoch:view.current.epoch+1};
  const epoch=view.current.epoch;
  const controller=useRef<AbortController|null>(null);
  const range=JSON.stringify(visibleTopicRange(topic));
  const scope=JSON.stringify([locale,actor,stamp,topic.id,range,loc.pathname,loc.search]);
  useEffect(()=>()=>controller.current?.abort(),[scope,topic]);
  // Retiring is permanent for that attempt, even if an earlier session/window returns.
  if(attempt && !attempt.retired && (attempt.scope!==scope||attempt.epoch!==epoch))
    setAttempt({...attempt,retired:true,result:{phase:"denied"}});
  const samePage=!!attempt && attempt.epoch===epoch;
  const current=samePage && !attempt.retired && attempt.scope===scope?attempt:null;
  const currentActor=!!actor && !!stamp && admittedStamp===stamp;
  const begin=useCallback((purpose:Purpose,reason:Reason)=>{
    controller.current?.abort();
    const gate=new AbortController();controller.current=gate;
    const id=crypto.randomUUID();
    setAttempt({id,purpose,reason,scope,epoch,result:{phase:currentActor?"reading":"denied"}});
    if(!currentActor)return;
    function finish(result:Result){if(!gate.signal.aborted)setAttempt(a=>a?.id===id && !a.retired?{...a,result}:a);}
    void (async()=>{
      try{
        const path=forumTopicPath(locale,topic.id)+"/editor-baseline/"+purpose+"/"+id+loc.search;
        const res=await fetch(path,{method:"GET",credentials:"same-origin",cache:"no-store",redirect:"error",signal:gate.signal,
          headers:{Accept:topicEditorMediaType}});
        if(res.headers.get("Content-Type")?.split(";")[0]!==topicEditorMediaType) return finish({phase:"unavailable"});
        const wire:unknown=await res.json();
        if(!wire || typeof wire!=="object" || !("attempt" in wire) || !("kind" in wire)) return finish({phase:"unavailable"});
        if(wire?.attempt!==id) return finish({phase:"unavailable"});
        if(wire.kind==="denied" && [401,403,404].includes(res.status))return finish({phase:"denied"});
        if(!res.ok||wire.kind!=="fresh"||!("page" in wire))return finish({phase:"unavailable"});
        const page=readEditorWire(wire.page);
        if(page.locale!==locale || page.watchActorId!==actor||page.readAdmission?.sessionStamp!==stamp||page.topic.id!==topic.id
          ||JSON.stringify(visibleTopicRange(page.topic))!==range) return finish({phase:"denied"});
        if (!(purpose==="reply" ? page.canReply : page.canEditOwnTitle)) return finish({phase:"unavailable"});
        finish({phase:"fresh",page});
      }catch{finish({phase:"unavailable"});}
    })();
  },[actor,currentActor,epoch,locale,loc.search,range,scope,stamp,topic]);
  const phase=samePage && !current?"denied":current?.result.phase ?? "idle";
  return {phase,retainLocal:!!current && currentActor && phase!=="denied",purpose:current?.purpose ?? null,
    reason:current?.reason ?? null,begin,fresh:current?.result.page ?? null,scope,
    masked:phase==="reading"||phase==="unavailable"||phase==="denied",
    retry:()=>{if(current && phase==="unavailable")begin(current.purpose,current.reason);}} as const;
}
export type TopicEditorRead=ReturnType<typeof useTopicEditorRead>;
