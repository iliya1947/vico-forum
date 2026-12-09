import { localizedRouteTitle, type RouteTitleMetaArgs } from "../localization/route-title";
import {readBoundedFormData} from "../forum/bounded-form.server";
import { createCookie, data, redirect, redirectDocument, useActionData, useLoaderData, useLocation, useNavigate, useNavigation, useNavigationType, useRouteError, isRouteErrorResponse, type RouterContextProvider } from "react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHeaderAuthUser } from "../auth/auth-controls";
import { authSessionForRequest } from "../auth/request-context";
import { measureRestrictionsForPresentation } from "../measures/presentation.server";
import { forumReaderForRequest, forumWriterForRequest } from "../forum/request-context";
import { requireSameOrigin, type ForumMutationError, type UserBlockActionResult } from "../forum/mutations.server";
import { InvalidForumContentError } from "../../db/forum-service";
import { forumProfilePath } from "../forum/paths";
import { InvalidProfileError, validateProfileFields } from "../forum/profile";
import { ProfileView } from "../forum/profile-view";
import { useOwnerSnapshot } from "../super-admin/owner-snapshot";
import { readProfilePrivilegedSections } from "../profile/sections.server";
import { ForumRouteError } from "../forum/ui";
import { ForumEntityNotFoundError } from "../../db/forum-repository";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { UserMeasureRestrictedError } from "../../db/user-measure-policy";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";

type ProfileArgs = { request: Request; params: { locale?: string; userId?: string }; context: RouterContextProvider };
export type ProfileActionError = "invalid" | "unauthenticated" | "origin" | "forbidden" | "notFound" | "unavailable";
export interface ProfileDraft { bio: string; githubUrl: string; websiteUrl: string }
export interface ProfileActionData { error: ProfileActionError; draft?: ProfileDraft }

// A receipt is an optional presentation correlation, never identity or write authority.
function profileReceiptValue(values: readonly unknown[]): string | null {
  const token = values[0];
  return values.length === 1 && typeof token === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(token) ? token : null;
}

// Native form redirects cannot carry the in-memory enhanced submission receipt.
function nativeProfileReceiptCookie(url: URL) {
  return createCookie("vico-profile-saved", {
    path: url.pathname, httpOnly: true, sameSite: "lax", secure: url.protocol === "https:", maxAge: 120,
  });
}

async function nativeProfileReceiptStamp(token: string, sessionId: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([token, sessionId])));
  return Array.from(new Uint8Array(digest), part => part.toString(16).padStart(2, "0")).join("");
}

export function headers() { return { "Cache-Control": "private, no-store" }; }
export function meta({ matches }: RouteTitleMetaArgs = { matches: [] }) {
  return localizedRouteTitle(matches, "profileHeading");
}

export async function loader({ request, params, context }: ProfileArgs) {
  if (!params.userId) throw new Response("Not Found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  try {
    const profile = await forumReaderForRequest(context).readProfile(params.userId);
    if (!profile) throw new Response("Not Found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
    const session = authSessionForRequest(context);
    const isSelf = session?.user.id === profile.id;
    let blockState: "on" | "off" | "unavailable" | null = null;
    if (session && !isSelf) {
      try {
        blockState = await forumReaderForRequest(context).readUserBlock(session.user.id, profile.id) ? "on" : "off";
      } catch (error) {
        if (!(error instanceof ForumStorageUnavailableError)) throw error;
        blockState = "unavailable";
      }
    }
    const canEditProfile = isSelf && profile.identityKind !== "deleted" &&
      !(await measureRestrictionsForPresentation(context,profile.id)).has("profile.edit");
    const url = new URL(request.url);
    const query = url.searchParams;
    const nativeToken = isSelf ? profileReceiptValue(query.getAll("savedNative")) : null;
    const responseHeaders = new Headers({ "Cache-Control": "private, no-store" });
    let nativeSaved = false;
    if (nativeToken && session) {
      const cookie = nativeProfileReceiptCookie(url);
      const stamp = await cookie.parse(request.headers.get("Cookie")).catch(() => null);
      nativeSaved = typeof stamp === "string" && stamp === await nativeProfileReceiptStamp(nativeToken, session.session.id);
      if (nativeSaved) responseHeaders.append("Set-Cookie", await cookie.serialize("", { maxAge: 0 }));
    }
    const privileged = await readProfilePrivilegedSections(request, context, profile.id);
    return data({
      locale: params.locale ?? "en",
      profile: {
        id: profile.id, name: profile.name, image: profile.image, joinedAt: profile.joinedAt.toISOString(),
        bio: profile.bio, githubUrl: profile.githubUrl, websiteUrl: profile.websiteUrl,
        role: { slug: profile.role.slug, displayName: profile.role.displayName, isSystem: profile.role.isSystem },
        messageCount: profile.messageCount, bestAnswerCount: profile.bestAnswerCount,
        ...(profile.identityKind === "deleted" ? { identityKind: "deleted" as const } : {}),
      },
      isSelf, canEditProfile, privileged,
      blockActorId: session?.user.id ?? null, blockState,
      editing: canEditProfile && query.get("edit") === "1",
      profileReceipt: isSelf ? profileReceiptValue(query.getAll("saved")) : null,
      nativeSaved,
    }, { headers: responseHeaders });
  } catch (error) {
    if (error instanceof ForumStorageUnavailableError) throw new Response("Unavailable", { status: 503, headers: { "Cache-Control": "private, no-store" } });
    throw error;
  }
}

export async function action({ request, params, context }: ProfileArgs) {
  const failure = (error: ProfileActionError, status: number, draft?: ProfileDraft) => data<ProfileActionData>({ error, ...(draft ? { draft } : {}) }, { status, headers: { "Cache-Control": "private, no-store" } });
  if (request.method !== "POST") throw new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST", "Cache-Control": "private, no-store" } });
  const session = authSessionForRequest(context);
  if (!session) return failure("unauthenticated", 401);
  if (!requireSameOrigin(request)) return failure("origin", 403);
  if (!params.locale) return failure("invalid", 400);
  let form: FormData;
  try { form = await readBoundedFormData(request); } catch { return failure("invalid", 400); }
  // Personal Block targets the public profile route and must precede the own-profile save guard.
  const blockIntent = form.getAll("intent").includes("setUserBlock") || form.has("blocked");
  if (blockIntent) {
    const deny = (error: ForumMutationError["error"], status: number) => data<UserBlockActionResult>(
      { operation: "userBlock", error }, { status, headers: { "Cache-Control": "private, no-store" } });
    const fields = ["intent", "editorActorId", "blocked"];
    if (form.get("intent") !== "setUserBlock" ||
      fields.some(field => form.getAll(field).length !== 1) ||
      [...form.keys()].some(key => !fields.includes(key))) return deny("invalid", 400);
    const expectedActor = form.get("editorActorId");
    const desired = form.get("blocked");
    if (typeof expectedActor !== "string" || !expectedActor.trim()
      || (desired !== "true" && desired !== "false")) return deny("invalid", 400);
    if (expectedActor !== session.user.id) return deny("conflict", 409);
    if (!params.userId) return deny("notFound", 404);
    if (params.userId === session.user.id) return deny("invalid", 400);
    try {
      const blocked = await forumWriterForRequest(context).setUserBlock({
        actorId: session.user.id, blockedUserId: params.userId, blocked: desired === "true",
      });
      return data<UserBlockActionResult>({
        operation: "userBlock", ok: true, actorId: session.user.id,
        targetId: params.userId, blocked,
      }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
      if (error instanceof AccountInactiveError || error instanceof AccountMissingError)
        return deny("unauthenticated", 401);
      if (error instanceof InvalidForumContentError) return deny("invalid", 400);
      if (error instanceof ForumEntityNotFoundError) return deny("notFound", 404);
      if (error instanceof ForumStorageUnavailableError) return deny("unavailable", 503);
      throw error;
    }
  }
  if (session.user.id !== params.userId) return failure("forbidden", 403);
  const values = [form.get("bio"), form.get("githubUrl"), form.get("websiteUrl")];
  if (values.some((value) => typeof value !== "string") || form.get("intent") !== "save-profile") return failure("invalid", 400);
  const [bio, githubUrl, websiteUrl] = values as string[];
  // Preserve bounded draft text on recoverable failures without trusting it as stored data.
  const draft = { bio: bio.slice(0, 2000), githubUrl: githubUrl.slice(0, 2048), websiteUrl: websiteUrl.slice(0, 2048) };
  try {
    const fields = validateProfileFields({ bio, githubUrl, websiteUrl });
    const receipt = profileReceiptValue(form.getAll("profileReceipt"));
    const path = forumProfilePath(params.locale, session.user.id);
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    let location = `${path}?saved=${receipt}`;
    if (!receipt) {
      const nativeToken = crypto.randomUUID();
      const cookie = nativeProfileReceiptCookie(new URL(path, request.url));
      headers.append("Set-Cookie", await cookie.serialize(await nativeProfileReceiptStamp(nativeToken, session.session.id)));
      location = `${path}?savedNative=${nativeToken}`;
    }
    await forumWriterForRequest(context).updateProfile({ actorId: session.user.id, fields });
    // The path-scoped receipt cookie belongs to the document URL, not its .data request.
    return receipt ? redirect(location, { headers }) : redirectDocument(location, { headers });
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError)
      return failure("unauthenticated", 401);
    if (error instanceof InvalidProfileError) return failure("invalid", 400, draft);
    if (error instanceof ForumEntityNotFoundError) return failure("notFound", 404);
    if (error instanceof UserMeasureRestrictedError) {
      return data<ProfileActionData>({ error: "forbidden", draft }, {
        status: 403, headers: { "Cache-Control": "private, no-store" },
      });
    }
    if (error instanceof ForumStorageUnavailableError) return failure("unavailable", 503, draft);
    throw error;
  }
}

type ProfileReceipt = { actorId: string; token: string; locationKey: string };

function useProfileSaveReceipt(marker: string | null, actorId: string | null) {
  const { key } = useLocation();
  const { state } = useNavigation();
  const navigationType = useNavigationType();
  const attempt = useRef<ProfileReceipt | null>(null);
  const [receipt, setReceipt] = useState<ProfileReceipt | null>(null);

  useLayoutEffect(() => {
    if (attempt.current?.actorId !== actorId) attempt.current = null;
    setReceipt(current => current?.actorId === actorId ? current : null);
  }, [actorId]);

  useEffect(() => {
    if (state !== "idle") return;
    const pending = attempt.current;
    attempt.current = null;
    if (pending && pending.actorId === actorId && pending.token === marker
      && pending.locationKey !== key && navigationType !== "POP") {
      setReceipt({ ...pending, locationKey: key });
    }
  }, [actorId, key, marker, navigationType, state]);

  useEffect(() => {
    const clearRestoredReceipt = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      attempt.current = null;
      setReceipt(null);
    };
    window.addEventListener("pageshow", clearRestoredReceipt);
    return () => window.removeEventListener("pageshow", clearRestoredReceipt);
  }, []);

  function begin(token: string) {
    attempt.current = token && actorId ? { token, actorId, locationKey: key } : null;
    setReceipt(null);
  }

  return { begin, confirmed: state === "idle" && navigationType !== "POP"
    && receipt !== null && receipt.actorId === actorId && receipt.token === marker && receipt.locationKey === key };
}

export default function ProfileRoute() {
  const loaderState = useLoaderData<typeof loader>();
  const { profileReceipt, nativeSaved, ...state } = loaderState;
  const currentActor = useHeaderAuthUser()?.id;
  const actorId = state.isSelf && currentActor === state.profile.id ? currentActor : null;
  const { begin, confirmed } = useProfileSaveReceipt(profileReceipt, actorId);
  const showNativeReceipt = useOwnerSnapshot(loaderState, state.profile.id);
  const [restoredNativeDocument, setRestoredNativeDocument] = useState(false);
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setRestoredNativeDocument(true);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  return <ProfileView {...state} saved={confirmed || (nativeSaved && showNativeReceipt && !!actorId && !restoredNativeDocument)} onBeginSaveReceipt={begin}
    feedback={useActionData<ProfileActionData>()} />;
}
export function ErrorBoundary() {
  const error = useRouteError();
  const location = useLocation();
  const navigate = useNavigate();
  const recoveryAttempted = useRef(false);
  const revoked = isRouteErrorResponse(error) && (error.status === 401 || error.status === 403);
  useEffect(() => {
    if (!revoked || recoveryAttempted.current) return;
    recoveryAttempted.current = true;
    // A new GET refreshes actor and permissions. Never replay the rejected POST.
    void navigate(location.pathname + location.search + location.hash, { replace: true });
  }, [revoked, location.pathname, location.search, location.hash, navigate]);
  return <ForumRouteError />;
}
