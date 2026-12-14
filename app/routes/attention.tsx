import { MAX_ATTENTION_PAGE } from "../forum/attention-page-limit";
import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";
import {readBoundedFormData} from "../forum/bounded-form.server";
import {complaintAppealContext} from "../complaints/appeal-context";
import type {PendingAppealsPage} from "../../db/complaint-appeal-read";
import {strictPageQuery} from "../complaints/page-query";
import type { ComplaintResolvedHistoryPage } from "../../db/complaint-history-read";
import { redirect, useActionData, useLoaderData, type RouterContextProvider, type ShouldRevalidateFunctionArgs } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { authorizationForRequest } from "../authorization/request-context";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import type { ForumAttentionQueueGroup, ForumAttentionQueueCase, ForumAttentionQueueCounts, HelpSignalKind } from "../../db/forum-repository";
import { forumReaderForRequest } from "../forum/request-context";
import { attachmentStoreForRequest } from "../forum/attachment-request-context";
import { ForumAttachmentStorageUnavailableError } from "../../db/hyperdrive-forum-attachments";
import { editorIdentityGuard, forumMutationGuard, mutationFailure, requireForumPermission, requiredFormText, runForumMutation, type ForumMutationError } from "../forum/mutations.server";
import { AttentionCenterView, type AttentionGroup, type AttentionMode } from "../forum/views";
import { ForumRouteError } from "../forum/ui";
import { forumAttentionPath } from "../forum/paths";
import { complaintQueueContext } from "../complaints/queue-context";
import type { ComplaintQueuePage } from "../complaints/queue-contract";
import { ComplaintStorageUnavailableError } from "../../db/hyperdrive-complaints";
import { ComplaintForbiddenError } from "../../db/complaints-domain";
import { presentComplaintCases } from "../complaints/queue-presentation.server";
import {registryForRequest} from "../localization/request-context";
import {RegistryConnectionUnavailableError} from "../localization/persistent-registry";

export function headers(){return {"Cache-Control":"private, no-store"};}

const SIGNAL_GROUPS = new Set<AttentionGroup>([
  "needs-details", "needs-review", "solution-outdated", "duplicate", "appeals", "mixed",
]);
const COMPLAINT_GROUPS = new Set<AttentionGroup>(["group1", "group2", "group3"]);
const SECURITY_GROUPS = new Set<AttentionGroup>(["attachments", "group2", "group3"]);

export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "helpSolutionsNeedsAttentionMode");
}

export function shouldRevalidate({ actionStatus, formData, formAction, currentUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  const intent = formData?.get("intent");
  if (actionStatus === 409 && formAction?.split("?", 1)[0] === currentUrl.pathname
    && (intent === "acceptHelpSignal" || intent === "rejectHelpSignal"
      || intent === "acceptHelpDuplicateAppeal" || intent === "rejectHelpDuplicateAppeal")) return true;
  return defaultShouldRevalidate;
}

function signalPermission(kind: HelpSignalKind) {
  return kind === "needs-details"
    ? "forum.helpNeedsDetails.manage" as const
    : kind === "duplicate"
      ? "forum.helpDuplicate.manage" as const
      : "forum.solution.manageAny" as const;
}

export async function loader({ request, params, context, url }: {
  request: Request;
  params: { locale?: string };
  context: RouterContextProvider;
  url?: URL;
}) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthorized", { status: 401 });

  let permissions: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  try {
    const authorization = authorizationForRequest(context).forUser(session.user.id);
    permissions = await Promise.all([
      authorization.has("forum.solution.manageAny"),
      authorization.has("forum.helpDuplicate.manage"),
      authorization.has("forum.helpNeedsDetails.manage"),
      authorization.has("forum.attachmentSecurity.read"),
      authorization.has("forum.complaint.review"),
      authorization.has("forum.complaint.priority.manage"),
      authorization.has("forum.complaint.appeal.review"),
    ]);
  } catch (error) {
    if (error instanceof AuthorizationUnavailableError) {
      throw new Response("Unavailable", { status: 503 });
    }
    throw error;
  }
  const [canViewSolutionModeration, canViewDuplicateDispute, canManageNeedsDetails, canReadSecurityAttachments, canReviewComplaints, canManageComplaintPriorities,canReviewAppeals] = permissions;
  const canViewHelpAttention = canViewSolutionModeration || canViewDuplicateDispute || canManageNeedsDetails;

  const query = (url??new URL(request.url)).searchParams;
  const requestedMode = query.get("mode");
  const mode: AttentionMode = requestedMode === "signals" || requestedMode === "complaints" || requestedMode === "security"
    ? requestedMode : canViewHelpAttention ? "signals" : canReviewComplaints || canReviewAppeals || canManageComplaintPriorities ? "complaints" : "security";
  const requestedGroup = query.get("group") as AttentionGroup | null;
  const allowedGroups = mode === "signals" ? SIGNAL_GROUPS : mode === "security" ? SECURITY_GROUPS : COMPLAINT_GROUPS;
  const group: AttentionGroup = requestedGroup && allowedGroups.has(requestedGroup)
    ? requestedGroup
    : mode === "signals" ? "needs-details" : mode === "security" ? "attachments" : canReviewComplaints ? "group1" : canReviewAppeals ? "group2" : "group1";
  if(mode === "complaints" && !canReviewComplaints && !canReviewAppeals && canManageComplaintPriorities)
    throw redirect(`/${encodeURIComponent(params.locale??"en")}/attention/complaints/settings`);
  // Each mode checks its own capability before reading a protected queue.
  if (mode === "security" ? !canReadSecurityAttachments : mode === "complaints" ? (group==="group2"?!canReviewAppeals:!canReviewComplaints) : !canViewHelpAttention) {
    throw new Response("Forbidden", { status: 403, headers: { "Cache-Control": "private, no-store" } });
  }
  const pageParam = query.get("page") ?? "0";
  const pageNumber = Number(pageParam);
  const pageIndex = mode==="complaints"&&(group==="group2"||group==="group3"||query.getAll("group").includes("group3")||query.getAll("group").includes("group2"))
    ? strictPageQuery(query,["mode","group","page"])
    : Number.isSafeInteger(pageNumber) && pageNumber >= 0 && pageNumber <= MAX_ATTENTION_PAGE
      ? pageNumber : 0;

  let queue: { cases: (Omit<ForumAttentionQueueCase, "createdAt"> & { createdAt: string })[]; hasMore: boolean; page: number } | null = null;
  let securityQueue: {
    events: Array<{
      id: string;
      uploadId: string;
      uploadedByUserId: string;
      contextKey: string;
      draftId: string;
      fileName: string;
      declaredMime: string;
      detectedType: string;
      reason: string;
      declaredByteSize: number;
      createdAt: string;
    }>;
    hasMore: boolean;
    page: number;
  } | null = null;
  let counts: ForumAttentionQueueCounts | null = null;
  let complaintQueue: ComplaintQueuePage | null = null;
  let complaintHistory: ComplaintResolvedHistoryPage | null = null;
  let complaintAppeals:PendingAppealsPage|null=null;
  if(mode==="complaints"&&group==="group1"){
    try{complaintQueue=await context.get(complaintQueueContext).readQueue(session.user.id,pageIndex);
      complaintQueue={...complaintQueue,cases:await presentComplaintCases(context,complaintQueue.cases)};}
    catch(error){
      if(error instanceof ComplaintStorageUnavailableError||error instanceof AuthorizationUnavailableError)throw new Response("Unavailable",{status:503});
      if(error instanceof ComplaintForbiddenError)throw new Response("Forbidden",{status:403});
      throw error;
    }
  }
  if(mode==="complaints"&&group==="group2"){
    try{
      complaintAppeals=await context.get(complaintAppealContext).pendingQueue(session.user.id,pageIndex);
      if(complaintAppeals.appeals.length){
        const {registry}=await registryForRequest(context).catch(error=>{
          if(error instanceof RegistryConnectionUnavailableError)
            throw new ComplaintStorageUnavailableError("source registry unavailable",{cause:error});
          throw error;
        });
        complaintAppeals={...complaintAppeals,appeals:complaintAppeals.appeals.map(appeal=>({
          ...appeal,sourceDirection:appeal.sourceLocale==="und"?"auto" as const:
            registry.find(appeal.sourceLocale)?.locale.direction??"auto" as const
        }))};
      }
    }
    catch(error){
      if(error instanceof ComplaintStorageUnavailableError||error instanceof AuthorizationUnavailableError)
        throw new Response("Unavailable",{status:503,headers:{"Cache-Control":"private, no-store"}});
      if(error instanceof ComplaintForbiddenError)throw new Response("Forbidden",{status:403,headers:{"Cache-Control":"private, no-store"}});
      throw error;
    }
  }
  if(mode==="complaints"&&group==="group3"){
    try{
      const history=await context.get(complaintQueueContext).readResolvedHistory(session.user.id,pageIndex);
      const registry=history.cases.some(item=>item.sourceLocale!=="und")
        ? await registryForRequest(context).then(value=>value.registry).catch(error=>{
          if(error instanceof RegistryConnectionUnavailableError)return undefined;
          throw error;
        }) : undefined;
      complaintHistory={...history,cases:history.cases.map(item=>({
        ...item,sourceDirection:item.sourceLocale==="und" ? "auto" :
          registry?.find(item.sourceLocale)?.locale.direction??"auto",
      }))};
    }
    catch(error){
      if(error instanceof ComplaintStorageUnavailableError||error instanceof AuthorizationUnavailableError)
        throw new Response("Unavailable",{status:503,headers:{"Cache-Control":"private, no-store"}});
      if(error instanceof ComplaintForbiddenError)throw new Response("Forbidden",{status:403,headers:{"Cache-Control":"private, no-store"}});
      throw error;
    }
  }
  if (mode === "signals") {
    const kinds: HelpSignalKind[] = [
      ...(canManageNeedsDetails ? ["needs-details" as const] : []),
      ...(canViewSolutionModeration ? ["needs-review" as const, "solution-outdated" as const] : []),
      ...(canViewDuplicateDispute ? ["duplicate" as const] : []),
    ];
    try {
      const visibility = { signalKinds: kinds, appeals: canViewDuplicateDispute };
      const reader = forumReaderForRequest(context);
      if (!requestedGroup || !SIGNAL_GROUPS.has(requestedGroup)) {
        const groupCounts = await reader.readHelpAttentionCounts(visibility);
        const available: ForumAttentionQueueGroup[] = visibility.appeals ? [...kinds, "appeals"] : kinds;
        const selected = available.find((item) => groupCounts[item] > 0) ?? available[0] ?? "needs-details";
        // Pin an implicit landing once, so a later revalidation keeps this queue even if counts change.
        const destination = new URLSearchParams({ mode: "signals", group: selected });
        if (pageIndex > 0) destination.set("page", String(pageIndex));
        throw redirect(forumAttentionPath(params.locale ?? "en") + "?" + destination, { headers: headers() });
      }
      const [cases, groupCounts] = await Promise.all([
        reader.readHelpAttentionCases(requestedGroup as ForumAttentionQueueGroup, visibility, pageIndex),
        reader.readHelpAttentionCounts(visibility),
      ]);
      counts = groupCounts;
      queue = {
        ...cases,
        cases: cases.cases.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
      };
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) {
        throw new Response("Unavailable", { status: 503 });
      }
      throw error;
    }
  }
  if (mode === "security" && group === "attachments") {
    try {
      const page = await attachmentStoreForRequest(context).readSecurityAttachmentEvents(pageIndex);
      securityQueue = {
        ...page,
        events: page.events.map((event) => ({
          ...event,
          createdAt: event.createdAt.toISOString(),
        })),
      };
    } catch (error) {
      if (error instanceof ForumAttachmentStorageUnavailableError) {
        throw new Response("Unavailable", { status: 503 });
      }
      throw error;
    }
  }

  return { locale: params.locale ?? "en", accountId: session.user.id, mode, group, queue, securityQueue, counts, complaintQueue, complaintHistory,complaintAppeals,
    canViewHelpAttention, canReadSecurityAttachments, canReviewComplaints, canReviewAppeals,canManageComplaintPriorities, referenceTime: new Date().toISOString() };
}

function helpQueueReturn(locale: string, requestUrl: string, fallbackGroup: "needs-details" | "appeals") {
  const requested = new URL(requestUrl).searchParams;
  const group = requested.get("group") as AttentionGroup | null;
  const page = requested.get("page");
  const params = new URLSearchParams({
    mode: "signals",
    group: requested.getAll("group").length === 1 && group && SIGNAL_GROUPS.has(group) ? group : fallbackGroup,
  });
  if (requested.getAll("page").length === 1 && page && /^(?:0|[1-9][0-9]{0,4})$/.test(page)
    && Number(page) <= MAX_ATTENTION_PAGE) params.set("page", page);
  return forumAttentionPath(locale) + "?" + params.toString();
}

export async function action({ request, context, params }: {
  request: Request;
  params: { locale?: string };
  context: RouterContextProvider;
}) {
  const denied = forumMutationGuard(request, context);
  if (denied) return denied;
  let formData: FormData;
  try { formData = await readBoundedFormData(request); } catch { return mutationFailure("invalid", 400); }
  const fields = ["intent", "topicId", "caseId", "editorActorId"];
  if (fields.some((field) => formData.getAll(field).length !== 1)
    || [...formData.keys()].some((field) => !fields.includes(field))
    || !requiredFormText(formData, "editorActorId")) return mutationFailure("invalid", 400);
  const changedIdentity = editorIdentityGuard(formData, context);
  if (changedIdentity) return changedIdentity;
  const intent = requiredFormText(formData, "intent");
  const topicId = requiredFormText(formData, "topicId");
  const caseId = requiredFormText(formData, "caseId");
  if (!topicId || !caseId) return mutationFailure("invalid", 400);

  if (intent === "acceptHelpSignal" || intent === "rejectHelpSignal") {
    // Do not read an arbitrary private signal ID for actors without any
    // current Help-review entitlement (including sanctioned admins).
    const permitted = new Set<ReturnType<typeof signalPermission>>();
    try {
      const resolver = authorizationForRequest(context).forUser(authSessionForRequest(context)!.user.id);
      const allowed = await Promise.all([
        resolver.has("forum.helpNeedsDetails.manage"),
        resolver.has("forum.helpDuplicate.manage"),
        resolver.has("forum.solution.manageAny"),
      ]);
      if (allowed[0]) permitted.add("forum.helpNeedsDetails.manage");
      if (allowed[1]) permitted.add("forum.helpDuplicate.manage");
      if (allowed[2]) permitted.add("forum.solution.manageAny");
      if (!permitted.size) return mutationFailure("forbidden", 403);
    } catch (error) {
      if (error instanceof AuthorizationUnavailableError) return mutationFailure("unavailable", 503);
      throw error;
    }
    let signal;
    try {
      signal = await forumReaderForRequest(context).readHelpSignal(caseId);
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) return mutationFailure("unavailable", 503);
      throw error;
    }
    if (!signal || signal.topicId !== topicId || !permitted.has(signalPermission(signal.kind))) return mutationFailure("notFound", 404);
    const forbidden = await requireForumPermission(context, signalPermission(signal.kind));
    if (forbidden) return forbidden;
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.resolveHelpSignal({
        signalId: caseId, actorId,
        resolution: intent === "acceptHelpSignal" ? "accepted" : "rejected",
      });
      return redirect(helpQueueReturn(params.locale ?? "en", request.url, "needs-details"));
    });
  }

  if (intent === "acceptHelpDuplicateAppeal" || intent === "rejectHelpDuplicateAppeal") {
    const forbidden = await requireForumPermission(context, "forum.helpDuplicate.manage");
    if (forbidden) return forbidden;
    let appeal;
    try {
      appeal = await forumReaderForRequest(context).readPendingHelpDuplicateAppeal(topicId);
    } catch (error) {
      if (error instanceof ForumStorageUnavailableError) return mutationFailure("unavailable", 503);
      throw error;
    }
    if (!appeal || appeal.id !== caseId) return mutationFailure("conflict", 409);
    return runForumMutation(request, context, async (writer, actorId) => {
      await writer.resolveHelpDuplicateAppeal({
        topicId, actorId, expectedAppealId: caseId,
        resolution: intent === "acceptHelpDuplicateAppeal" ? "accepted" : "rejected",
      });
      return redirect(helpQueueReturn(params.locale ?? "en", request.url, "appeals"));
    });
  }
  return mutationFailure("invalid", 400);
}

export default function AttentionRoute() {
  const snapshot = useLoaderData<typeof loader>();
  const actionData = useActionData<ForumMutationError>();
  const canShow = useOwnerSnapshot(snapshot, snapshot.accountId);
  if (!canShow) return null;
  return <AttentionCenterView key={snapshot.accountId} {...snapshot} actionData={actionData} />;
}

export const ErrorBoundary = ForumRouteError;
