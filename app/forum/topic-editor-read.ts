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
type Read={id:string;purpose:Purpose;reason:Reason;owner:string;scope:string;epoch:number;usedTitleBaseline?:boolean;retired?:"owner"|"window";result:Result};
export function useTopicEditorRead(topic:ForumTopicPage,locale:string,actor:string|null,stamp:string|null,
  admittedStamp:string|undefined) {
  const loc=useLocation();
  const [attempt,setAttempt]=useState<Read|null>(null);
  const view=useRef({topic,epoch:0});
  if(view.current.topic!==topic)view.current={topic,epoch:view.current.epoch+1};
  const epoch=view.current.epoch;
  const controller=useRef<AbortController|null>(null);
  const range=JSON.stringify(visibleTopicRange(topic));
  // Compose/confirmed-navigation state belongs to the signed-in user and
  // topic, not the delivered window. Only a recovery read belongs to a window.
  const owner=JSON.stringify([topic.id,actor,stamp]);
  const currentActor=!!actor && !!stamp && admittedStamp===stamp;
  const scope=JSON.stringify([owner,admittedStamp,locale,range,loc.pathname,loc.search,epoch]);
  useEffect(()=>()=>controller.current?.abort(),[scope,topic]);
  const sameDelivery=!!attempt && attempt.scope===scope && attempt.epoch===epoch;
  if(attempt && !sameDelivery) {
    if(attempt.epoch!==epoch && currentActor && ((attempt.result.phase==="fresh" && (attempt.purpose!=="title" || attempt.reason!=="conflict" || attempt.usedTitleBaseline)) ||
      attempt.result.phase==="denied" || attempt.owner!==owner)) {
      // A genuinely new admitted route delivery supersedes an old grant or
      // an owner loss. It never brings back the old component or response.
      setAttempt(null);
    } else {
      const retired=attempt.owner!==owner || !currentActor || attempt.result.phase==="denied" ? "owner":"window";
      if(attempt.retired!==retired) setAttempt({...attempt,retired,
        result:{phase:retired==="owner" ? "denied":"unavailable"}});
    }
  }
  const active=attempt && sameDelivery && !attempt.retired ? attempt:null;
  const begin=useCallback((purpose:Purpose,reason:Reason,submittedScope=scope)=>{
    controller.current?.abort();
    const gate=new AbortController();controller.current=gate;
    const id=crypto.randomUUID();
    const moved=submittedScope!==scope;
    setAttempt({id,purpose,reason,owner,scope:submittedScope,epoch,
      ...(moved ? {retired:currentActor ? "window" as const : "owner" as const}:{}),
      result:{phase:!currentActor ? "denied" : moved ? "unavailable" : "reading"}});
    if(!currentActor || moved)return;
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
        if(page.locale!==locale || page.watchActorId!==actor||page.readAdmission?.sessionStamp!==stamp||page.topic.id!==topic.id) return finish({phase:"denied"});
        // A different delivered range cannot authorize this attempt, but
        // alone it is not evidence that the local draft changed owners.
        if(JSON.stringify(visibleTopicRange(page.topic))!==range)return finish({phase:"unavailable"});
        if (!(purpose==="reply" ? page.canReply : page.canEditOwnTitle)) return finish({phase:"unavailable"});
        finish({phase:"fresh",page});
      }catch{finish({phase:"unavailable"});}
    })();
  },[actor,currentActor,epoch,locale,loc.search,owner,range,scope,stamp,topic]);
  const phase=active?.result.phase ?? (attempt ? (attempt.retired==="window" ? "unavailable" : "denied") : "idle");
  return {phase,owner,admitted:currentActor,retainLocal:!!attempt && attempt.owner===owner && currentActor && phase!=="denied",
    purpose:attempt?.purpose ?? null,reason:attempt?.reason ?? null,begin,
    fresh:active?.result.page ?? null,scope,
    masked:phase==="reading"||phase==="unavailable"||phase==="denied",
    acceptTitleBaseline:()=>{if(active?.purpose==="title" && active.result.phase==="fresh")
      setAttempt(a=>a?.id===active.id ? {...a,usedTitleBaseline:true}:a);},
    retry:()=>{if(attempt && phase==="unavailable" && attempt.owner===owner && currentActor)begin(attempt.purpose,attempt.reason);}} as const;
}
export type TopicEditorRead=ReturnType<typeof useTopicEditorRead>;
