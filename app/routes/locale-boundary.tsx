import { useMemo, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { Outlet, redirect, useLoaderData, type HeadersArgs, type RouterContextProvider } from "react-router";
import { commonTranslationDataSnapshot, commonTranslationDocumentSnapshot, commonTranslationSnapshot } from "../localization/common-snapshot.server";
import { dataCatalogVersionsContext } from "../localization/document-catalog-request.server";
import { parseLocaleCandidate } from "../localization/locale";
import {
  localeContext,
  compactDocumentCatalogsContext,
  registryForRequest,
} from "../localization/request-context";
import { resolveExplicitLocale } from "../localization/resolver";
import { createTranslationRuntime } from "../localization/runtime";
import { commonTranslationContext } from "../localization/common-translation-context";
import { createServerCommonTranslation } from "../localization/common-translation-runtime";
import type { DocumentTranslationSnapshot } from "../localization/document-catalog-wire";
import { authSessionForRequest } from "../auth/request-context";
import { authSessionPresentationStamp } from "../auth/session-presentation.server";
import { HeaderAuthProvider } from "../auth/auth-controls";
import { AdministrativeRoutingProvider } from "../administrative-routing/provider";
import { OnlinePresenceHeartbeat } from "../forum/online-presence-heartbeat";
import { LocaleNavigationProvider } from "../localization/locale-navigation";
import { authorizationForRequest, authorizationOwnerContext } from "../authorization/request-context";
import { isBoundOwner } from "../authorization/owner";
import { adminAccess } from "../admin/access";
import {
  allowedAdminEntries, allowedAttentionEntries, type AdminEntryId, type AttentionEntryAccess,
} from "../settings/workspace-access";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { forumReaderForRequest, ForumReaderConfigurationError } from "../forum/request-context";
import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";

interface LocaleBoundaryArgs {
  request: Request;
  params: { locale?: string };
  context: RouterContextProvider;
}

async function guardLocale({ request, params, context }: LocaleBoundaryArgs) {
  const candidate = params.locale;
  if (!candidate) throw new Response("Not Found", { status: 404 });

  const loaded = await registryForRequest(context);
  const resolution = resolveExplicitLocale(request, candidate, loaded.registry);
  const candidateIdentity = parseLocaleCandidate(candidate)?.translationTag;
  if (loaded.health.status === "degraded" && candidateIdentity !== loaded.registry.bootstrap.tag) {
    if (request.method !== "GET" && request.method !== "HEAD") throw new Response("Not Found", { status: 404 });
    const url = new URL(request.url);
    const suffix = url.pathname.split("/").slice(2).join("/");
    throw redirect(`/en/${suffix}${url.search}`, {
      status: 307,
      headers: { "Cache-Control": "no-store" },
    });
  }
  // A bootstrap registry is sufficient to render a read-only fallback, not
  // to authorize writes in the absence of the canonical registry.
  if (loaded.health.status === "degraded" && request.method !== "GET" && request.method !== "HEAD") {
    throw new Response("Locale registry unavailable", {
      status: 503, headers: { "Cache-Control": "private, no-store", "Retry-After": "60" },
    });
  }
  if (resolution.type === "not-found") throw new Response("Not Found", { status: 404 });
  if (resolution.type === "redirect") throw redirect(resolution.location, resolution.status);

  context.set(localeContext, resolution.context);
  return resolution.context;
}

export const middleware = [
  async (args: LocaleBoundaryArgs, next: () => Promise<Response>) => {
    await guardLocale(args);
    return next();
  },
];

// Parent loader data includes account identity, permission-derived navigation
// and unread count. Cover both the document and framework data responses.
export function headers({ parentHeaders, errorHeaders, loaderHeaders, actionHeaders }: HeadersArgs): Headers {
  const result = new Headers(parentHeaders);
  result.set("Cache-Control", "private, no-store");
  const retry = errorHeaders?.get("Retry-After") ?? actionHeaders.get("Retry-After") ?? loaderHeaders.get("Retry-After");
  if (retry !== null) result.set("Retry-After", retry);
  return result;
}

export async function loader(args: LocaleBoundaryArgs) {
  let locale;
  try {
    locale = args.context.get(localeContext);
  } catch {
    locale = await guardLocale(args);
  }

  const loadedRegistry = await registryForRequest(args.context);
  const activeLocales = loadedRegistry.registry.activeLocales()
    .map(({ tag, nativeName, direction }) => ({ tag, nativeName, direction }))
    .sort((left, right) => left.tag < right.tag ? -1 : left.tag > right.tag ? 1 : 0);

  const session = authSessionForRequest(args.context);
  const versions = args.context.get(dataCatalogVersionsContext);
  const snapshot = await (!session && versions
    ? commonTranslationDataSnapshot(args.context, locale, versions)
    : args.context.get(compactDocumentCatalogsContext)
      ? commonTranslationDocumentSnapshot(args.context, locale)
      : commonTranslationSnapshot(args.context, locale));
  // Presentation-only link: a missing optional binding in a non-Worker context is not Owner authority.
  let ownerBinding: unknown;
  if (session) {
    try { ownerBinding = args.context.get(authorizationOwnerContext); }
    catch { ownerBinding = undefined; }
  }
  const canViewSuperAdmin = !!session && isBoundOwner(session.user.id, ownerBinding);
  let canManageAuthorization = false;
  let canViewModerationAttention = false;
  let canViewAdminPanel = false;
  let adminEntryDestinations: AdminEntryId[] = [];
  let attentionEntryGroups: AttentionEntryAccess = { signals: [], complaints: [], security: [] };
  let unreadNotificationCount: number | undefined;
  if (session) {
    try {
      const resolver = authorizationForRequest(args.context).forUser(session.user.id);
      const [authorizationManage, helpModeration, duplicateManage, needsDetailsManage, attachmentSecurityRead, pin, close, visibilityManage, structureManage, topicMove, sourceAny, historyRead, adminHistoryRead, adminUsersRead, blockManage, complaintReview, complaintPriorityManage,complaintAppealReview] = await Promise.all([
        resolver.has("access.authorization.manage"),
        resolver.has("forum.solution.manageAny"),
        resolver.has("forum.helpDuplicate.manage"),
        resolver.has("forum.helpNeedsDetails.manage"),
        resolver.has("forum.attachmentSecurity.read"),
        resolver.has("forum.topic.pin"),
        resolver.has("forum.topic.close"),
        resolver.has("forum.content.visibility.manage"),
        resolver.has("forum.structure.manage"),
        resolver.has("forum.topic.move"),
        resolver.has("forum.sourceLocale.correctAny"),
        resolver.has("forum.post.history.read"),
        resolver.has("admin.history.read"),
        resolver.has("admin.users.read"),
        resolver.has("admin.users.blocks.manage"),
        resolver.has("forum.complaint.review"),
        resolver.has("forum.complaint.priority.manage"),
        resolver.has("forum.complaint.appeal.review"),
      ]);
      canManageAuthorization = authorizationManage;
      const admin = adminAccess(new Set([
        ...(authorizationManage ? ["access.authorization.manage" as const] : []),
        ...(helpModeration ? ["forum.solution.manageAny" as const] : []),
        ...(duplicateManage ? ["forum.helpDuplicate.manage" as const] : []),
        ...(pin ? ["forum.topic.pin" as const] : []),
        ...(close ? ["forum.topic.close" as const] : []),
        ...(visibilityManage ? ["forum.content.visibility.manage" as const] : []),
        ...(structureManage ? ["forum.structure.manage" as const] : []),
        ...(topicMove ? ["forum.topic.move" as const] : []),
        ...(sourceAny ? ["forum.sourceLocale.correctAny" as const] : []),
        ...(historyRead ? ["forum.post.history.read" as const] : []),
        ...(adminHistoryRead ? ["admin.history.read" as const] : []),
        ...(adminUsersRead ? ["admin.users.read" as const] : []),
        ...(blockManage ? ["admin.users.blocks.manage" as const] : []),
      ]));
      canViewAdminPanel = admin.canEnter;
      adminEntryDestinations = allowedAdminEntries(admin);
      attentionEntryGroups = allowedAttentionEntries({
        canViewSignals: helpModeration || duplicateManage || needsDetailsManage,
        canReadSecurity: attachmentSecurityRead,
        canReviewComplaints: complaintReview,
        canReviewAppeals: complaintAppealReview,
        canManageComplaintPriorities: complaintPriorityManage,
      });
      canViewModerationAttention = helpModeration || duplicateManage || needsDetailsManage || attachmentSecurityRead || complaintReview || complaintPriorityManage || complaintAppealReview;
    } catch (error) {
      if (!(error instanceof AuthorizationUnavailableError)) throw error;
      // The header link is presentation-only; the protected admin route checks permission independently.
    }

    try {
      unreadNotificationCount = await forumReaderForRequest(args.context)
        .countUnreadNotifications(session.user.id);
    } catch (error) {
      if (
        !(error instanceof ForumStorageUnavailableError)
        && !(error instanceof ForumReaderConfigurationError)
      ) throw error;
      // Header notification count is presentation-only; the protected inbox route handles outage separately.
    }
  }
  return {
    ...snapshot,
    activeLocales,
    authUser: session
      ? {
          id: session.user.id,
          sessionStamp: await authSessionPresentationStamp(session.session.token),
          image: session.user.image ?? null,
          name: session.user.name,
          canManageAuthorization,
          canViewSuperAdmin,
          canViewAdminPanel,
          canViewModerationAttention,
          adminEntryDestinations,
          attentionEntryGroups,
          ...(unreadNotificationCount === undefined ? {} : { unreadNotificationCount }),
        }
      : null,
  };
}

type TranslationProviderProps = {
  snapshot: DocumentTranslationSnapshot;
  isGuest: boolean;
  children: ReactNode;
};

function ServerTranslationProvider({ snapshot, isGuest, children }: TranslationProviderProps) {
  const translation = useMemo(() => createServerCommonTranslation(snapshot, isGuest), [snapshot, isGuest]);
  return <commonTranslationContext.Provider value={translation}>{children}</commonTranslationContext.Provider>;
}

function BrowserTranslationProvider({ snapshot, children }: TranslationProviderProps) {
  const i18n = useMemo(() => createTranslationRuntime(snapshot), [snapshot]);
  return <I18nextProvider i18n={i18n} defaultNS="common">{children}</I18nextProvider>;
}

const DocumentTranslationProvider = import.meta.env.SSR ? ServerTranslationProvider : BrowserTranslationProvider;

export default function LocaleBoundary() {
  const snapshot = useLoaderData<typeof loader>();
  return (
    <DocumentTranslationProvider snapshot={snapshot} isGuest={snapshot.authUser === null}>
      <AdministrativeRoutingProvider>
      <LocaleNavigationProvider locales={snapshot.activeLocales}>
        <HeaderAuthProvider initialUser={snapshot.authUser}>
          <OnlinePresenceHeartbeat />
          <Outlet />
        </HeaderAuthProvider>
      </LocaleNavigationProvider>
      </AdministrativeRoutingProvider>
    </DocumentTranslationProvider>
  );
}
