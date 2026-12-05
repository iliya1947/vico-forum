import { ForumStorageUnavailableError } from "../../db/hyperdrive-forum";
import { isRetrievalTagKey } from "../forum/retrieval-presentation";
import { CONSULTANT_PUBLIC_TAG_KEYS_LIMIT } from "./contract";
import { createContext, type RouterContextProvider } from "react-router";
import { authSessionForRequest, type AuthSession } from "../auth/request-context";
import { authorizationForRequest, authorizationOwnerContext } from "../authorization/request-context";
import { isBoundOwner } from "../authorization/owner";
import { AuthorizationUnavailableError } from "../../db/authorization-service";
import { AuthorizationNotFoundError } from "../../db/authorization-repository";
import { AccountMissingError, AccountStateUnavailableError } from "../../db/account-state";
import { forumReaderForRequest, forumRetrievalContext, forumRetrievalFreshAuthorizationContext, forumRetrievalSessionFreshnessContext, forumOutputBoundaryContext } from "../forum/request-context";
import type { ForumReader } from "../../db/forum-repository";
import type { ForumOutputSnapshot } from "../../db/forum-output-snapshot";
import { measureRestrictionsForPresentation } from "../measures/presentation.server";
import { localeContext, registryForRequest } from "../localization/request-context";
import { supportedResponseLocale } from "./response-language.server";
import { administrativeRoutingForRequest } from "../administrative-routing/request-context";
import type { UserAiEgressFence } from "./workers-ai.server";
import { sameDisclosure, projectDisclosure, type Disclosure } from "./disclosure.server";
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
    async responseLocale(language: string) {
      const loaded = await registryForRequest(context);
      return loaded.health.status === "healthy" ? supportedResponseLocale(language, loaded.registry) : undefined;
    },
    routing: () => administrativeRoutingForRequest(context),
    reader: (): Pick<ForumReader, "readTopicPage" | "readSection" | "readCategory" | "readHomepage" | "readTopicWatch" | "readTopicBookmark" | "readTags"> => forumReaderForRequest(context),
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

/** The final interactive proof runs entirely in the native read-only view.
 * A mutation after that MVCC point belongs to the unavoidable network boundary;
 * no independent authority/source DB wait follows this proof. */
export function requestUserAiEgressFence(deps: ConsultantDependencies, session: AuthSession,
  initial: () => Disclosure | undefined): UserAiEgressFence {
  return async (proof, requirements) => {
    const boundary = deps.outputBoundary();
    if (!boundary || session.session.expiresAt.getTime() <= Date.now()) return false;
    const valid = await boundary(session, async snapshot => {
      const fresh = deps.outputDisclosure(session.user.id, snapshot);
      const expected = requirements.disclosure ?? initial();
      if (!expected || !sameDisclosure(expected, fresh) || requirements.topicCreate &&
          (!fresh.permissions.has("forum.topic.create") || snapshot.restrictions.has("topics.create"))) return false;
      return proof(snapshot);
    });
    return valid && session.session.expiresAt.getTime() > Date.now();
  };
}

/** Unparameterized native public taxonomy, bounded before loader serialization.
 * Unknown/overflow is distinct from a known empty directory. No raw editor
 * value is sent to a validation endpoint or used to look up private tags. */
export async function readConsultantPublicTagKeys(reader: Pick<ForumReader, "readTags">): Promise<readonly string[] | undefined> {
  try {
    const tags = await reader.readTags(CONSULTANT_PUBLIC_TAG_KEYS_LIMIT + 1);
    if (tags.length > CONSULTANT_PUBLIC_TAG_KEYS_LIMIT || tags.some(tag => !isRetrievalTagKey(tag.key))) return undefined;
    return tags.map(tag => tag.key);
  } catch (error) {
    if (!(error instanceof ForumStorageUnavailableError)) throw error;
    return undefined;
  }
}
