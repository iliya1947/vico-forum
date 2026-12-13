import { PrivateDocument } from "../auth/private-document-view";
import { documentFeedback } from "../auth/private-document";
import { presentationOwner, presentationScope } from "../auth/private-document.server";
import {readBoundedFormData} from "../forum/bounded-form.server";
import { useActionData, useLoaderData, useFormAction, useNavigation, type RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { authorizationForRequest, authorizationOwnerContext } from "../authorization/request-context";
import { adminAccess } from "../admin/access";
import { PERMISSION_CATALOG } from "../authorization/catalog";
import { canMutateAuthorization, isBoundOwner } from "../authorization/owner";
import { requireSameOrigin, requiredFormText } from "../forum/mutations.server";
import { AuthorizationForbiddenError, AuthorizationNotFoundError, AuthorizationRoleAssignedError, AuthorizationRoleSlugConflictError } from "../../db/authorization-repository";
import { AuthorizationUnavailableError, InvalidAuthorizationInputError } from "../../db/authorization-service";
import { UserMeasureRestrictedError } from "../../db/user-measure-policy";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import {
  AuthorizationAdminView,
  type AuthorizationFailure,
} from "../authorization/admin-view";
import { ForumRouteError } from "../forum/ui";

export { headers, meta } from "./admin";

type Failure = AuthorizationFailure;
type ActionFeedback = { scope:Awaited<ReturnType<typeof presentationScope>>; actorId: string; ok?: true; error?: Failure };
async function manager(context: RouterContextProvider) {
  const session = authSessionForRequest(context);
  if (!session) throw new Response("Unauthenticated", { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const capability = authorizationForRequest(context);
  const resolver = capability.forUser(session.user.id);
  try {
    if (!(await resolver.has("access.authorization.manage"))) {
      throw new Response("Forbidden", { status: 403, headers: { "Cache-Control": "private, no-store" } });
    }
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof AuthorizationUnavailableError) {
      throw new Response("Unavailable", { status: 503, headers: { "Cache-Control": "private, no-store" } });
    }
    throw error;
  }
  return { actorId: session.user.id, capability, resolver };
}

export async function loader({ params, context }: { params: { locale?: string }; context: RouterContextProvider }) {
  const { capability, resolver, actorId } = await manager(context);
  try {
    const [state, resolved] = await Promise.all([capability.readManagementState(), resolver.resolve()]);
    return {owner:await presentationOwner(context,actorId,"authorization-admin",params), locale: params.locale ?? "en", ...state, permissions: PERMISSION_CATALOG,
      canManageElevated: isBoundOwner(actorId, context.get(authorizationOwnerContext)),
      canMutateAuthorization: canMutateAuthorization(actorId, context.get(authorizationOwnerContext)),
      access: { ...adminAccess(new Set(resolved.effectivePermissions)), actorId } };
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof AuthorizationUnavailableError) {
      throw new Response("Unavailable", { status: 503, headers: { "Cache-Control": "private, no-store" } });
    }
    throw error;
  }
}

export async function action({ request, context, params={} }: { params?:{locale?:string}; request: Request; context: RouterContextProvider }) {
  const { actorId, capability } = await manager(context);
  const scope=await presentationScope(context,actorId,"authorization-admin",params);
  if (!canMutateAuthorization(actorId, context.get(authorizationOwnerContext))) {
    return Response.json({ actorId, scope, error: "forbidden" } satisfies ActionFeedback, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  }
  if (!requireSameOrigin(request)) return Response.json({ actorId, scope, error: "forbidden" } satisfies ActionFeedback, { status: 403 });
  let form: FormData;
  try { form = await readBoundedFormData(request); } catch { return Response.json({ actorId, scope, error: "invalid" } satisfies ActionFeedback, { status: 400 }); }
  const expectedActors = form.getAll("expectedActorId");
  const expectedActor = expectedActors.length === 1 ? expectedActors[0] : null;
  if (typeof expectedActor !== "string" || !expectedActor) {
    return Response.json({ actorId, scope, error: "invalid" } satisfies ActionFeedback, {
      status: 400, headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (expectedActor !== actorId) {
    return Response.json({ actorId, scope, error: "conflict" } satisfies ActionFeedback, {
      status: 409, headers: { "Cache-Control": "private, no-store" },
    });
  }
  const intent = requiredFormText(form, "intent");
  try {
    if (intent === "createRole") await capability.createCustomRole(actorId, { slug: required(form, "slug"), displayName: required(form, "displayName") });
    else if (intent === "renameRole") await capability.renameCustomRole(actorId, required(form, "roleId"), { displayName: required(form, "displayName") });
    else if (intent === "roleGrants") await capability.replaceRoleGrants(actorId, required(form, "roleId"), form.getAll("permission"));
    else if (intent === "deleteRole") await capability.deleteCustomRole(actorId, required(form, "roleId"));
    else if (intent === "assignRole") await capability.assignUserRole(actorId, required(form, "userId"), required(form, "roleId"));
    else if (intent === "override") { const effect = required(form, "effect"); await capability.setUserOverride(actorId, required(form, "userId"), required(form, "permission"), effect === "inherit" ? null : effect); }
    else throw new InvalidAuthorizationInputError();
    return { actorId, scope, ok: true } satisfies ActionFeedback;
  } catch (error) {
    if (error instanceof AccountInactiveError || error instanceof AccountMissingError) {
      throw new Response("Unauthenticated", { status: 401,
        headers: { "Cache-Control": "private, no-store" } });
    }
    const mapped: [Failure, number] | undefined =
      error instanceof InvalidAuthorizationInputError || error instanceof AuthorizationRoleSlugConflictError ? ["invalid", 400]
      : error instanceof AuthorizationForbiddenError || error instanceof UserMeasureRestrictedError ? ["forbidden", 403]
      : error instanceof AuthorizationNotFoundError ? ["notFound", 404]
      : error instanceof AuthorizationRoleAssignedError ? ["conflict", 409]
      : error instanceof AuthorizationUnavailableError ? ["unavailable", 503]
      : undefined;
    if (!mapped) throw error;
    const [name, status] = mapped;
    return Response.json({ actorId, scope, error: name } satisfies ActionFeedback, { status, headers: { "Cache-Control": "private, no-store" } });
  }
}
function required(form: FormData, name: string) { const value = requiredFormText(form, name); if (!value) throw new InvalidAuthorizationInputError(); return value; }

export const ErrorBoundary = ForumRouteError;

export default function AuthorizationAdmin() {
  return <PrivateDocument kind="authorization-admin"><AuthorizationAdminContent/></PrivateDocument>;
}
function AuthorizationAdminContent() {
  const data = useLoaderData<typeof loader>();
  const result = useActionData<ActionFeedback>();
  const navigation = useNavigation();
  const formAction = useFormAction();
  const pending = navigation.state !== "idle" && navigation.formMethod?.toUpperCase() === "POST"
    && navigation.formAction === formAction;
  return <AuthorizationAdminView {...data}
    pending={pending} result={documentFeedback(result,data.owner)} />;
}
