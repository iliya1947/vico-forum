import type { loader as loadCanonicalTopic } from "../routes/topic";

type TopicPage = Awaited<ReturnType<typeof loadCanonicalTopic>>["data"];
// A canonical page read is not write admission. Reuse the editor's normal
// participation rule; a title edit is separate and is not forbidden by closure.
export function topicReplyIsWritable(topic: Pick<TopicPage["topic"],"isClosed"|"duplicateOf">,canReply:boolean) {
  return canReply && topic.isClosed===false && topic.duplicateOf===null;
}
export function topicEditorAdmission(page:TopicPage,purpose:"reply"|"title") {
  if(purpose==="title")return page.canEditOwnTitle ? "writable" : "unconfirmed";
  if(!page.canReply)return "unconfirmed";
  return topicReplyIsWritable(page.topic,page.canReply) ? "writable" : "readonly";
}
export const topicEditorMediaType = "application/vnd.vico.topic-editor-baseline.v1+json";

// A direct resource GET is isolated from Router module-loading failures and
// error boundaries. Only dates in the canonical topic projection need encoding.
export function editorWire(page: TopicPage) {
  return {...page,topic:{...page.topic,createdAt:page.topic.createdAt.toISOString(),
    posts:page.topic.posts.map(p=>p.kind==="hidden"
      ? {...p,createdAt:p.createdAt.toISOString()}
      : {...p,createdAt:p.createdAt.toISOString(),editedAt:p.editedAt?.toISOString() ?? null})}};
}
type Wire = ReturnType<typeof editorWire>;
const isRecord=(v:unknown):v is Record<string,unknown>=>!!v && typeof v==="object" && !Array.isArray(v);
function instant(v:unknown) {
  if(typeof v!=="string")throw Error("Invalid topic read");
  const date=new Date(v); if(!Number.isFinite(date.getTime()) || date.toISOString()!==v)throw Error("Invalid topic read");
  return date;
}
export function readEditorWire(value:unknown):TopicPage {
  if(!isRecord(value)||!isRecord(value.topic)||!isRecord(value.readAdmission)
    ||typeof value.watchActorId!=="string"||typeof value.readAdmission.sessionStamp!=="string"
    ||typeof value.topic.closureVersion!=="number" || !Number.isSafeInteger(value.topic.closureVersion) || value.topic.closureVersion<0
    ||typeof value.topic.isClosed!=="boolean" || (value.topic.duplicateOf!==null && !isRecord(value.topic.duplicateOf))
    ||typeof value.topic.id!=="string"||!isRecord(value.topic.title)||typeof value.topic.title.id!=="string"
    ||!isRecord(value.topic.section)||!isRecord(value.topic.section.category)||!Array.isArray(value.topic.tags)
    ||!Array.isArray(value.topic.posts)||!Array.isArray(value.postPresentations)||!isRecord(value.titlePresentation)
    ||!Array.isArray(value.generationUnits)||!Array.isArray(value.blockedAuthorIds)
    ||["canReply","canEditOwnTitle","canUploadAttachments","canManageSolution","canConfirmOwnSolution",
      "canManageAnySolution","canModerateHelpSolution","canManageHelpDuplicate","canCorrectTitleSourceLocale",
      "canCorrectAnySourceLocale","canManagePin","canManageClosure","canManageVisibility","canMoveTopic",
      "canUseAdminPanel","canReadPostHistory","canSubmitComplaint","isTopicAuthor"].some(k=>typeof value[k]!=="boolean")
    ||["bookmarkActorId","muteActorId","blockedActorId"].some(k=>value[k]!==value.watchActorId)
    ||!Array.isArray(value.correctablePostIds)||!Array.isArray(value.editablePostIds))
    throw Error("Invalid topic read");
  const page=value as Wire;
  return {...page,topic:{...page.topic,createdAt:instant(page.topic.createdAt),posts:page.topic.posts.map(p=>{
    if (!p || typeof p.id!=="string" || (p.kind!=="hidden" && (!p.body || typeof p.body.originalContent!=="string"))) throw Error("Invalid topic read");
    return p.kind==="hidden"?{...p,createdAt:instant(p.createdAt)}:{...p,createdAt:instant(p.createdAt),editedAt:p.editedAt===null?null:instant(p.editedAt)};
  })}};
}
