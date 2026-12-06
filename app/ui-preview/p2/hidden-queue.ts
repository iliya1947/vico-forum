import type { AuthorizationCapability } from "../../../db/authorization-service";
import { HiddenQueueForbiddenError, HiddenQueueUnavailableError, type HiddenQueueReader, type HiddenQueueItem,
  type HiddenInspection, type HiddenVisibilityEvent } from "../../../db/private-visibility-queue";
import { HELP_SOLUTIONS_CATEGORY_ID, HELP_SOLUTIONS_SERVICE_SECTION_ID } from "../../../db/forum-identifiers";
import type { P2ForumState, Post, Topic } from "./forum-state";
import type { PreviewAdmission } from "./structure-state";

const textEncoder = new TextEncoder();

// Both routes carry fixed-precision UTC timestamps. Their ID tiebreaker
// must use UTF-8 bytes, like PostgreSQL COLLATE "C", not the host's locale.
function compareCursor(leftAt: string, leftId: string, rightAt: string, rightId: string): number {
  if (leftAt !== rightAt) return leftAt < rightAt ? -1 : 1;
  if (leftId === rightId) return 0;
  const left = textEncoder.encode(leftId), right = textEncoder.encode(rightId);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const order = left[i]! - right[i]!;
    if (order) return order;
  }
  return left.length - right.length;
}

export function createP2HiddenQueue(state:P2ForumState,authorization:AuthorizationCapability,admit:PreviewAdmission):HiddenQueueReader {
  async function allowed(actor:string,history=false) {
    try { admit(actor); } catch { throw new HiddenQueueForbiddenError(); }
    const resolver=authorization.forUser(actor);
    if(!await resolver.has("forum.content.visibility.manage") || (history&&!await resolver.has("forum.post.history.read")))throw new HiddenQueueForbiddenError();
    try { admit(actor); } catch { throw new HiddenQueueForbiddenError(); }
  }
  function lastEvent(row:Topic|Post,kind:"topic"|"post"):HiddenVisibilityEvent|null {
    if(row.visibilityVersion===0)return null;
    const event=[...state.history].reverse().find(({change})=>
      change.targetId===row.id&&change.targetType===kind&&(change.action===kind+".hidden"||change.action===kind+".restored"));
    if(!event||!event.reason)throw new HiddenQueueUnavailableError();
    const action=kind==="topic"?(row.hidden?"topic.hidden":"topic.restored"):(row.hidden?"post.hidden":"post.restored");
    if(event.change.action!==action || !("version" in event.change.context) || event.change.context.version !== row.visibilityVersion)throw new HiddenQueueUnavailableError();
    return {action,at:event.at,reason:event.reason};
  }
  function postFields(post:Post) {
    const topic=state.topics.get(post.topicId);
    if(!topic)throw new HiddenQueueUnavailableError();
    return {topicHidden:topic.hidden,parentPostId:post.parentPostId,
      parentUnavailable:topic.hidden||Boolean(post.parentPostId&&state.posts.get(post.parentPostId)?.hidden)};
  }
  function common(row:Topic|Post,kind:"topic"|"post") {
    const event=lastEvent(row,kind);
    return {id:row.id,isHidden:row.hidden,visibilityVersion:row.visibilityVersion,visibilityChangedAt:event?.at??null,lastEvent:event};
  }
  return {
    async list(actor,query) {
      await allowed(actor);
      const rows:HiddenQueueItem[]=query.kind==="topic"?
        [...state.topics.values()].filter(row=>row.hidden).map(row=>({kind:"topic",id:row.id,topicId:row.id,
          changedAt:lastEvent(row,"topic")!.at,visibilityVersion:row.visibilityVersion})):
        [...state.posts.values()].filter(row=>row.hidden).map(row=>({kind:"post",id:row.id,topicId:row.topicId,
          changedAt:lastEvent(row,"post")!.at,visibilityVersion:row.visibilityVersion,...postFields(row)}));
      const remaining=rows.filter(row=>
        !query.before||compareCursor(row.changedAt,row.id,query.before.changedAt,query.before.id)<0)
        .sort((a,b)=>compareCursor(b.changedAt,b.id,a.changedAt,a.id));
      const items=remaining.slice(0,25),last=items.at(-1);
      return {items,next:remaining.length>25&&last?{id:last.id,changedAt:last.changedAt}:null};
    },
    async inspect(actor,target):Promise<HiddenInspection|undefined> {
      await allowed(actor);
      const topic=state.topics.get(target.topicId);if(!topic)return undefined;
      if(target.kind==="topic"){
        const place=state.location(topic);
        return {kind:"topic",topicId:topic.id,...common(topic,"topic"),currentRevisionId:topic.titleRevisionId,
          isOrdinary:topic.sectionId!==HELP_SOLUTIONS_SERVICE_SECTION_ID&&place.category.id!==HELP_SOLUTIONS_CATEGORY_ID};
      }
      const post=state.posts.get(target.postId);if(!post||post.topicId!==topic.id)return undefined;
      return {kind:"post",topicId:topic.id,...common(post,"post"),currentRevisionId:post.bodyRevisionId,...postFields(post)};
    },
    async revisions(actor,target,before) {
      await allowed(actor,true);
      const post=state.posts.get(target.postId);
      if(!post||post.topicId!==target.topicId)return {items:[],next:null};
      const rows=[...state.revisions.values()].filter(row=>row.kind==="post-body"&&row.contentId===post.id)
        .map(row=>({id:row.id,createdAt:row.createdAt.toISOString().replace(/Z$/, "000Z"),sourceLocale:row.sourceLocale,originalContent:row.originalContent}))
        .filter(row=>!before||compareCursor(row.createdAt,row.id,before.createdAt,before.id)<0)
        .sort((a,b)=>compareCursor(b.createdAt,b.id,a.createdAt,a.id));
      const items=rows.slice(0,25),last=items.at(-1);
      return {items,next:rows.length>25&&last?{createdAt:last.createdAt,id:last.id}:null};
    },
    async attachment(actor,topicId,postId,id) {
      await allowed(actor);
      const topic=state.topics.get(topicId),post=state.posts.get(postId);
      if(!topic||!post||post.topicId!==topic.id||(!post.hidden&&!topic.hidden))return null;
      return state.attachments.publishedAttachments(postId).find(row=>row.id===id.toLowerCase()&&row.verificationStatus==="type-checked")??null;
    },
  };
}
