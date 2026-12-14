import { APIError, changeEmail, createAuthEndpoint, formCsrfMiddleware, getSessionFromCtx,
  unlinkAccount, verifyEmail, type AuthEndpoint } from "better-auth/api";
import { AuthMailValidationError } from "./auth-mail-contract.server";
import type { VerificationAttemptCode } from "../observability/attempt-collector.server";
import { AccountInactiveError, AccountMissingError } from "../../db/account-state";
import { AccountMethodConflictError, type AccountLifecycleTransition, type AccountSecurityLifecycle } from "./account-security-lifecycle.server";
import { InvalidLifecycleProofError } from "./lifecycle-state.server";
import { LifecycleBudgetExceededError } from "./lifecycle-budget.server";
import { deliverLifecycleMail, type AuthMailRuntime } from "./auth-mail.server";
import { verificationMailDestination } from "./auth-mail-urls.server";
import type { OwnerOperationalFactSink } from "../observability/operational-facts";
import { readOwnSession } from "./own-session.server";
import { accountRefusalCodes, type AccountCommand } from "./account-command-refusal";
import type { FreshCredentialSession } from "./credential-lifecycle.server";

type EmailBody = ReturnType<typeof changeEmail.options.body.strict>;
type UnlinkBody = ReturnType<typeof unlinkAccount.options.body.strict>;
type TokenPick = ReturnType<typeof verifyEmail.options.query.pick<{ token: true; callbackURL: true }>>;
type TokenBody = ReturnType<TokenPick["strict"]>;
type Post<Body> = { method: "POST"; operationId: string; body: Body; use: (typeof formCsrfMiddleware)[] };
type Ack = { status: boolean };
export type AccountSecurityEndpoints = {
  changeEmail: AuthEndpoint<"/change-email", Post<EmailBody>, Ack>;
  confirmEmailChange: AuthEndpoint<"/confirm-email-change", Post<TokenBody>, Ack>;
  unlinkAccount: AuthEndpoint<"/unlink-account", Post<UnlinkBody>, Ack>;
};
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export function accountSecurityEndpoints(service: AccountSecurityLifecycle, unavailable: (error: unknown) => boolean,
  mail?: AuthMailRuntime, sink?: OwnerOperationalFactSink,
  observe?: (transition: AccountLifecycleTransition) => void,
  observeAttempt?: (operation: "email-change" | "unlink-account", code: VerificationAttemptCode) => void,
  observeResolvedActor?: (userId: string) => void): AccountSecurityEndpoints {
  async function run<T>(ctx: Parameters<typeof getSessionFromCtx>[0], operation: "email-change" | "unlink-account", work: () => Promise<T>): Promise<T> {
    for (const [key, value] of Object.entries(headers)) ctx.setHeader(key, value);
    try { return await work(); }
    catch (error) {
      if (!ctx.request) {
        const code = error instanceof LifecycleBudgetExceededError ? "rate-limited" : unavailable(error) ? "unavailable"
          : error instanceof APIError || error instanceof InvalidLifecycleProofError || error instanceof AccountMethodConflictError ||
            error instanceof AccountMissingError || error instanceof AccountInactiveError || error instanceof AuthMailValidationError ? "invalid" : "gap";
        try { observeAttempt?.(operation, code); } catch { /* Passive recording. */ }
      }
      if (error instanceof AccountMethodConflictError) throw new APIError("CONFLICT", { message: "Account operation unavailable" }, headers);
      if (error instanceof AccountMissingError || error instanceof AccountInactiveError) throw new APIError("UNAUTHORIZED", { message: "Unauthorized" }, headers);
      if (error instanceof InvalidLifecycleProofError || error instanceof AuthMailValidationError) throw new APIError("BAD_REQUEST", { message: "Invalid or expired request" }, headers);
      if (error instanceof LifecycleBudgetExceededError) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many requests" },
        { ...headers, "Retry-After": String(error.retryAfterSeconds), "X-Retry-After": String(error.retryAfterSeconds) });
      if (unavailable(error)) throw new APIError("SERVICE_UNAVAILABLE", { message: "Service unavailable" }, headers);
      throw error;
    }
  }
  // Only this boundary may attest to a refused domain command. Mail and
  // other work after a successful transition must stay outside it.
  async function domainCommand<T>(ctx: Parameters<typeof getSessionFromCtx>[0], operation: AccountCommand,
    perform: (actor: FreshCredentialSession) => Promise<T>): Promise<T> {
    const sessionRequired = () => new APIError("UNAUTHORIZED", { message: "Unauthorized",
      code: accountRefusalCodes["session-required"], operation }, headers);
    try {
      const current = await readOwnSession(ctx).catch(error => {
        // Only this read precedes every invocation of perform.
        if (unavailable(error)) throw new APIError("SERVICE_UNAVAILABLE", {
          message: "Service unavailable", code: accountRefusalCodes["temporarily-unavailable"], operation,
        }, headers);
        throw error;
      });
      if (!current) throw sessionRequired();
      try { observeResolvedActor?.(current.user.id); } catch { /* Passive recording. */ }
      if (ctx.headers?.get("x-vico-account-user") !== current.user.id ||
        ctx.headers?.get("x-vico-account-session") !== current.session.id) throw new APIError("CONFLICT", {
        message: "Account changed", code: accountRefusalCodes["account-changed"], operation }, headers);
      return await perform({ userId: current.user.id, sessionId: current.session.id, freshAgeSeconds: ctx.context.sessionConfig.freshAge });
    } catch (error) {
      if (error instanceof AccountMissingError || error instanceof AccountInactiveError) throw sessionRequired();
      if (operation === "unlink-account" && error instanceof AccountMethodConflictError) throw new APIError("CONFLICT", {
        message: "Account operation unavailable", code: accountRefusalCodes["unlink-refused"], operation }, headers);
      throw error;
    }
  }
  function publish(transition: AccountLifecycleTransition) {
    try { observe?.(transition); } catch { /* Passive reporting after proven commit. */ }
  }
  return {
    changeEmail: createAuthEndpoint<"/change-email", Post<EmailBody>, Ack>("/change-email", {
      method: "POST", operationId: "changeEmail", use: [formCsrfMiddleware], body: changeEmail.options.body.strict(),
    }, ctx => run(ctx, "email-change", async () => {
      const { destination, proof } = await domainCommand(ctx, "change-email", async current => {
        const destination = verificationMailDestination(ctx.body.callbackURL, new URL(ctx.context.baseURL).origin);
        return { destination, proof: await service.requestEmailChange(current, ctx.body.newEmail) };
      });
      await deliverLifecycleMail(mail, sink, proof, "email-change-confirmation", destination);
      return ctx.json({ status: true });
    })),
    confirmEmailChange: createAuthEndpoint<"/confirm-email-change", Post<TokenBody>, Ack>("/confirm-email-change", {
      method: "POST", operationId: "confirmEmailChange", use: [formCsrfMiddleware],
      body: verifyEmail.options.query.pick({ token: true, callbackURL: true }).strict(),
    }, ctx => run(ctx, "email-change", async () => {
      const destination = verificationMailDestination(ctx.body.callbackURL, new URL(ctx.context.baseURL).origin);
      const result = await domainCommand(ctx, "confirm-email-change", current => service.confirmEmailChange(current, ctx.body.token));
      if ("proof" in result) await deliverLifecycleMail(mail, sink, result.proof, "email-change-verification", destination);
      else publish(result.transition);
      return ctx.json({ status: true });
    })),
    unlinkAccount: createAuthEndpoint<"/unlink-account", Post<UnlinkBody>, Ack>("/unlink-account", {
      method: "POST", operationId: "unlinkAccount", use: [formCsrfMiddleware], body: unlinkAccount.options.body.strict(),
    }, ctx => run(ctx, "unlink-account", async () => {
      publish(await domainCommand(ctx, "unlink-account", current => service.unlinkGoogle(current, ctx.body.accountId)));
      return ctx.json({ status: true });
    })),
  };
}
