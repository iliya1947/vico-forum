import { useLayoutEffect, useRef } from "react";
import { useFetcher } from "react-router";
import { useTranslation } from "react-i18next";
import type { ForumMutationError, TopicTitleEditResult } from "./mutations.server";
import type { TopicEditorRead } from "./topic-editor-read";
import { forumTopicPath } from "./paths";

type Draft = { text:string; revisionId:string; dirty:boolean };
/** This is mounted by the local draft host, not by a returned post/heading. */
export function TopicTitleEditor({ topicId, actorId, locale, title, canEdit, draft, editorRead, onChange, onClose }: {
  topicId:string; actorId:string; locale:string; title:{id:string;originalContent:string}; canEdit:boolean;
  draft:Draft;editorRead:TopicEditorRead;onChange:(draft:Draft)=>void;onClose:()=>void;
}) {
  const {t}=useTranslation("common");
  const fetcher=useFetcher<TopicTitleEditResult|ForumMutationError>();
  const submitted=useRef(false), input=useRef<HTMLInputElement>(null);
  const pending=fetcher.state!=="idle";
  const error=fetcher.data && "error" in fetcher.data ? fetcher.data.error:null;
  const needsRead=error==="conflict" || error==="unauthenticated" || error==="forbidden";
  useLayoutEffect(()=>{input.current?.focus();},[]);
  useLayoutEffect(()=>{
    if (pending || !submitted.current || !fetcher.data) return;
    submitted.current=false;
    if ("ok" in fetcher.data && fetcher.data.ok) onClose();
    else if(needsRead) editorRead.begin("title",error);
  },[pending,fetcher.data,error,needsRead,editorRead,onClose]);
  const fresh=!!editorRead.fresh && editorRead.purpose==="title";
  const needsBaseline=error==="conflict" || (fresh && title.id!==draft.revisionId);
  const canWrite=canEdit && !editorRead.masked && !pending && (!needsRead || fresh) && !needsBaseline;
  const hideOriginal=(editorRead.masked || !canEdit) && !draft.dirty;
  return <div className="topic-title-editor"><fetcher.Form method="post" action={forumTopicPath(locale,topicId)}
    aria-label={t("topicTitleEdit")} aria-busy={pending}
    onSubmit={e=>{if(!canWrite || submitted.current)e.preventDefault();else submitted.current=true;}}>
    <input type="hidden" name="intent" value="editTopicTitle"/>
    <input type="hidden" name="titleReadback" value="separate"/>
    <input type="hidden" name="expectedRevisionId" value={draft.revisionId}/>
    <input type="hidden" name="editorActorId" value={actorId}/>
    <label>{t("topicTitleLabel")}<input ref={input} name="title" dir="auto" required disabled={pending}
      readOnly={hideOriginal} value={hideOriginal?"":draft.text}
      onChange={e=>onChange({...draft,text:e.target.value,dirty:true})}/></label>
    {error && <p role="alert">{t(error==="conflict"?"topicTitleEditConflict":`forumWriteError_${error}`)}</p>}
    {needsBaseline && fresh && canEdit && <div><p dir="auto">{title.originalContent}</p>
      <button type="button" disabled={pending} onClick={()=>{onChange({...draft,revisionId:title.id});fetcher.reset();}}>{t("topicTitleEditUseCurrent")}</button></div>}
    <div className="topic-title-editor-actions">
      <button type="submit" disabled={!canWrite || !draft.text.trim()}>{t("postEditSave")}</button>
      <button type="button" disabled={pending} onClick={onClose}>{t("postEditCancel")}</button>
    </div></fetcher.Form></div>;
}
