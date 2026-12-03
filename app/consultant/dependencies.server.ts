import { createContext, type RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { authorizationForRequest, authorizationOwnerContext } from "../authorization/request-context";
import { isBoundOwner } from "../authorization/owner";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { AuthorizationNotFoundError } from "../../db/authorization-repository";
import { AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import { forumReaderForRequest, forumRetrievalContext, forumRetrievalFreshAuthorizationContext, forumRetrievalSessionFreshnessContext, forumOutputBoundaryContext } from "../forum/request-context";
import type { ForumReader } from "../../db/forum-repository";
import type { ForumOutputSnapshot } from "../../db/forum-output-snapshot";
import { measureRestrictionsForPresentation } from "../measures/presentation.server";
import { localeContext } from "../localization/request-context";
import { administrativeRoutingForRequest } from "../administrative-routing/request-context";
import { projectDisclosure } from "./disclosure.server";
import { consultantProviderContext } from "./provider-context.server";

/** Request-local canonical readers and an optional separately admitted U5 provider. No domain write capability. */
export function createConsultantDependencies(context: RouterContextProvider,
  assertActive: (actorId: string) => Promise<void>, enabled: boolean) {
  return {
    enabled, assertActive,
    session: () => authSessionForRequest(context),
    async freshSession(session: NonNullable<ReturnType<typeof authSessionForRequest>>) {
      const read = context.get(forumRetrievalSessionFreshnessContext);
      if (!read) throw new AccountStateUnavailableError();
      return read(session);
    },
    locale: () => context.get(localeContext).translationLocale,
    routing: () => administrativeRoutingForRequest(context),
    reader: (): Pick<ForumReader, "readTopicPage" | "readSection" | "readCategory" | "readHomepage"> => forumReaderForRequest(context),
    retrieval: () => context.get(forumRetrievalContext),
    provider: () => context.get(consultantProviderContext),
    outputBoundary: () => context.get(forumOutputBoundaryContext),
    outputDisclosure: (actor: string, snapshot: ForumOutputSnapshot) =>
      projectDisclosure(snapshot.authorization, isBoundOwner(actor, context.get(authorizationOwnerContext))),
    restrictions: (actor: string) => measureRestrictionsForPresentation(context, actor),
    async disclosure(actor: string, fresh = false) {
      try {
        const read = context.get(forumRetrievalFreshAuthorizationContext);
        const snapshot = fresh ? (read ? await read(actor) : null) : await authorizationForRequest(context).forUser(actor).resolve();
        return projectDisclosure(snapshot, isBoundOwner(actor, context.get(authorizationOwnerContext)));
      } catch (error) {
        if (error instanceof AuthorizationUnavailableError) return projectDisclosure(null, false);
        // A missing actor after the AccountState read is not an admitted user.
        // Missing role/catalog invariants remain unexpected errors, not permission denials.
        if (error instanceof AuthorizationNotFoundError && error.message === "user does not exist") {
          throw new AccountMissingError();
        }
        throw error;
      }
    },
  };
}
export type ConsultantDependencies = ReturnType<typeof createConsultantDependencies>;
export const consultantDependenciesContext = createContext<ConsultantDependencies>();
