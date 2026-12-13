import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import { useLocation } from "react-router";
import type { ForumTopicPage } from "../../db/forum-repository";
import { readEditorWire, topicEditorAdmission, topicEditorMediaType } from "./topic-editor-wire";
import { forumTopicPath } from "./paths";

export function visibleTopicRange(topic: ForumTopicPage) {
  const shown=new Set(topic.posts.filter(p=>p.kind!=="hidden").map(p=>p.id));
  return (topic.window?.pagePostIds ?? topic.posts.map(p=>p.id)).filter(id=>shown.has(id));
}
type Purpose="reply"|"title";
type Reason="topicClosed"|"forbidden"|"unauthenticated"|"conflict";
type Result={phase:"reading"|"denied"|"unavailable"|"fresh"};
type Projection={order:number;scope:string;page:ReturnType<typeof readEditorWire>}|null;
type Read={id:string;order:number;reason:Reason|null;owner:string;scope:string;epoch:number;handled?:boolean;retired?:"owner"|"window";result:Result};
type Frame = {
  topic: ForumTopicPage; locale: string; actor: string|null; stamp: string|null; search: string;
  range: string; epoch: number; owner: string; scope: string; currentActor: boolean;
};

// The two forms own independent refusals, read generations and lifetimes.
// A new read cancels only a previous read for the SAME form.
function usePurposeRead(purpose: Purpose, frame: Frame, sequence: RefObject<number>,
  setProjection: Dispatch<SetStateAction<Projection>>) {
  const {topic,locale,actor,stamp,search,range,epoch,owner,scope,currentActor}=frame;
  const [attempt,setAttempt]=useState<Read|null>(null);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[scope,topic]);
  const sameDelivery=!!attempt && attempt.scope===scope && attempt.epoch===epoch;
  if(attempt && !sameDelivery) {
    if(attempt.epoch!==epoch && currentActor && (attempt.handled || (attempt.result.phase==="fresh" && (purpose==="reply" || attempt.reason===null)) ||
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
  const begin=useCallback((reason:Reason|null,submittedScope=scope)=>{
    controller.current?.abort();
    const gate=new AbortController();controller.current=gate;
    const id=crypto.randomUUID();
    const moved=submittedScope!==scope;
    const order=++sequence.current;
    setProjection(null);
    setAttempt({id,order,reason,owner,scope:submittedScope,epoch,
      ...(moved ? {retired:currentActor ? "window" as const : "owner" as const}:{}),
      result:{phase:!currentActor ? "denied" : moved ? "unavailable" : "reading"}});
    if(!currentActor || moved)return;
    function finish(result:Result,page?:ReturnType<typeof readEditorWire>){
      if(gate.signal.aborted)return;
      setAttempt(a=>a?.id===id && !a.retired ? {...a,result}:a);
      // Older completions can settle their own form, never supply the shared
      // projection. No form keeps a previous private DTO as a fallback.
      if(page && order===sequence.current)setProjection({order,scope,page});
    }
    void (async()=>{
      try{
        const path=forumTopicPath(locale,topic.id)+"/editor-baseline/"+purpose+"/"+id+search;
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
        const admission=topicEditorAdmission(page,purpose);
        if (admission==="unconfirmed" || !("writable" in wire) || wire.writable!==(admission==="writable"))
          return finish({phase:"unavailable"});
        finish({phase:"fresh"},page);
      }catch{finish({phase:"unavailable"});}
    })();
  },[actor,currentActor,epoch,locale,owner,purpose,range,scope,search,sequence,setProjection,stamp,topic]);
  const phase=active?.result.phase ?? (attempt ? (attempt.retired==="window" ? "unavailable" : "denied") : "idle");
  return {
    phase, purpose, reason: attempt?.reason ?? null, order: attempt?.order ?? 0, begin,
    retainLocal: !!attempt && attempt.owner===owner && currentActor && phase!=="denied",
    fresh: active?.result.phase==="fresh", masked:phase==="reading" || phase==="unavailable" || phase==="denied",
    consume:()=>{if(attempt) setAttempt(a=>a?.id===attempt.id ? {...a,handled:true}:a);},
    retry:()=>{if((!attempt || attempt.owner===owner) && currentActor && phase!=="reading" && phase!=="denied") begin(attempt?.reason ?? null);},
  } as const;
}

export function useTopicEditorRead(topic:ForumTopicPage,locale:string,actor:string|null,stamp:string|null,
  admittedStamp:string|undefined) {
  const loc=useLocation();
  const sequence=useRef(0);
  const [projection,setProjection]=useState<Projection>(null);
  const view=useRef({topic,epoch:0});
  if(view.current.topic!==topic)view.current={topic,epoch:view.current.epoch+1};
  const epoch=view.current.epoch;
  const range=JSON.stringify(visibleTopicRange(topic));
  const owner=JSON.stringify([topic.id,actor,stamp]);
  const currentActor=!!actor && !!stamp && admittedStamp===stamp;
  const scope=JSON.stringify([owner,admittedStamp,locale,range,loc.pathname,loc.search,epoch]);
  const frame={topic,locale,actor,stamp,search:loc.search,range,epoch,owner,scope,currentActor};
  if(projection && projection.scope!==scope)setProjection(null);
  const reply=usePurposeRead("reply",frame,sequence,setProjection);
  const title=usePurposeRead("title",frame,sequence,setProjection);
  // A page snapshot is shared, not a receipt. A slower, older read must never
  // replace a newer projection or lift a newer refusal/unavailability.
  const latest=reply.order>title.order ? reply:title;
  const fresh=latest.fresh && projection?.scope===scope && projection.order===latest.order ? projection.page:null;
  return {phase:latest.phase,fresh,masked:latest.masked || (latest.fresh && !fresh),retainLocal:latest.retainLocal,
    owner,admitted:currentActor,scope,reply,title,
    begin:(purpose:Purpose,reason:Reason,submittedScope=scope)=>(purpose==="reply" ? reply:title).begin(reason,submittedScope),
  } as const;
}
export type TopicEditorRead=ReturnType<typeof useTopicEditorRead>;
