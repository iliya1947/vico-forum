import { createAuthClient } from "better-auth/react";
import { describe, expect, it, vi } from "vitest";
import { emailAuthClientActions, verificationClientActions } from "../../auth/auth-client";
import { verificationAndSignIn } from "./registration-test-support";
import { authSessionForRequest } from "../../auth/request-context";
import { action as authApiAction, loader as authApiLoader } from "../../routes/auth-api";
import { assertP2RawBaselineIntegrity, createP2RawBaseline } from "./raw-baseline";
import { createP2AuthSessionFlow } from "./session-context";

const baseUrl = "https://vico.test";
const baseline = () => createP2RawBaseline(new Date("2026-11-24T10:00:00.000Z"));
const signup = (body: unknown, origin: string | null = baseUrl) =>
  new Request(baseUrl + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(origin === null ? {} : { Origin: origin }) },
    body: JSON.stringify(body),
  });
const applicant = (email = "new-member@preview.invalid", extra: Record<string, unknown> = {}) => ({
  name: "New member", email, password: "Preview-NewMember-2026!", ...extra,
});
async function routed(flow: ReturnType<typeof createP2AuthSessionFlow>, request: Request) {
  const { context } = await flow.createRequestContext(request);
  return request.method === "GET"
    ? authApiLoader({ request, context })
    : authApiAction({ request, context });
}
function withEmailRegistration(enabled: boolean) {
  const seed = baseline();
  return { ...seed, domains: { ...seed.domains, registrationSettings: {
    ...seed.domains.registrationSettings, emailRegistrationEnabled: enabled,
  } } };
}

describe("P2 current email registration and verification through original Auth API", () => {
  it("acknowledges signup without a session; verification and explicit login authorize fresh contexts", async () => {
    const seed = baseline();
    const flow = createP2AuthSessionFlow(seed, "guest");
    const previous = (await flow.createRequestContext(new Request(baseUrl + "/en"))).context;
    const response = await routed(flow, signup(applicant()));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Pragma")).toBe("no-cache");
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(response.headers.get("Location")).toBeNull();
    expect(await response.json()).toEqual({ status: true, token: null });
    expect(authSessionForRequest(previous)).toBeNull();
    expect(authSessionForRequest((await flow.createRequestContext(new Request(baseUrl + "/en"))).context)).toBeNull();
    const unverified = await routed(flow, new Request(baseUrl + "/api/auth/sign-in/email", {
      method: "POST", headers: { "Content-Type": "application/json", Origin: baseUrl },
      body: JSON.stringify({ email: applicant().email, password: applicant().password }),
    }));
    expect(unverified.status).toBe(403);
    expect(await unverified.json()).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });
    expect(unverified.headers.getSetCookie()).toEqual([]);
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    await verificationAndSignIn(flow, baseUrl, applicant().email, applicant().password);
    const after = (await flow.createRequestContext(new Request(baseUrl + "/en"))).context;
    expect(authSessionForRequest(after)?.user.id).toBe("preview-registered-1");
    expect(authSessionForRequest(after)?.user.emailVerified).toBe(true);
    expect(authSessionForRequest(after)?.session.userId).toBe("preview-registered-1");
    expect(flow.runtime.verificationProofFor(applicant().email)).toBeUndefined();
    const session = await routed(flow, new Request(baseUrl + "/api/auth/get-session"));
    expect(await session.json()).toMatchObject({
      user: { id: "preview-registered-1", emailVerified: true },
      session: { id: "preview-registered-session-1", userId: "preview-registered-1" },
    });
    expect(seed.users.some((user) => user.identity.id === "preview-registered-1")).toBe(false);
    expect(seed.domains.sessions.some((item) => item.userId === "preview-registered-1")).toBe(false);
    expect(() => assertP2RawBaselineIntegrity(seed)).not.toThrow();
  });

  it("denies new email accounts under closed policy while keeping existing sign-in enabled", async () => {
    const seed = withEmailRegistration(false);
    expect(seed.domains.registrationSettings.googleRegistrationEnabled).toBe(true);
    const flow = createP2AuthSessionFlow(seed, "guest");
    const response = await routed(flow, signup(applicant()));
    expect(response.status).toBe(403);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(await response.json()).toMatchObject({ code: "vico_email_registration_closed" });
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    const member = seed.users.find((user) => user.identity.id === seed.actorIds.member)!;
    const existingLogin = await routed(flow, new Request(baseUrl + "/api/auth/sign-in/email", {
      method: "POST", headers: { "Content-Type": "application/json", Origin: baseUrl },
      body: JSON.stringify({ email: member.identity.email, password: member.credentialPassword }),
    }));
    expect(existingLogin.status).toBe(200);
    expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe(seed.actorIds.member);
    // Repeated denied registration must never switch the existing session.
    expect((await routed(flow, signup(applicant()))).status).toBe(403);
    expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe(seed.actorIds.member);
  });

  it("returns the same neutral acknowledgement for duplicate baseline and new accounts without linking identities", async () => {
    const seed = baseline();
    const flow = createP2AuthSessionFlow(seed, "guest");
    const existing = seed.users.find((u) => u.identity.id === seed.ownerUserId)!;
    const duplicate = await routed(flow, signup(applicant(existing.identity.email.toUpperCase())));
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toEqual({ status: true, token: null });
    expect(flow.runtime.verificationProofFor(existing.identity.email)).toBeUndefined();
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    expect((await routed(flow, signup(applicant()))).status).toBe(200);
    const proof = flow.runtime.verificationProofFor(applicant().email);
    expect(proof).toBeTruthy();
    const replay = await routed(flow, signup(applicant("NEW-MEMBER@preview.invalid", { password: "Different-password-2026!" })));
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ status: true, token: null });
    expect(replay.headers.getSetCookie()).toEqual([]);
    expect(flow.runtime.verificationProofFor(applicant().email)).toBe(proof);
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    await verificationAndSignIn(flow, baseUrl, applicant().email, applicant().password);
    expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe("preview-registered-1");
    expect(seed.assignments.find((role) => role.userId === seed.ownerUserId)?.roleId).toBe("user");
  });

  it("never authorizes role/Owner/account fields supplied by registration body or headers", async () => {
    const seed = baseline();
    const flow = createP2AuthSessionFlow(seed, "guest");
    const request = signup(applicant("forged@preview.invalid", {
      name: "  Safe Name  ", userId: seed.ownerUserId, roleId: "admin",
      isOwner: true, emailVerified: true, methods: ["google"],
      credentialPassword: "attempted overwrite", image: "https://outside.test/track.png",
    }));
    request.headers.set("x-preview-actor", "owner");
    request.headers.set("cookie", "better-auth.session_token=preview-session-owner");
    const response = await routed(flow, request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: true, token: null });
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    await verificationAndSignIn(flow, baseUrl, "forged@preview.invalid", applicant().password);
    expect((await flow.runtime.getSession(new Headers())).session?.user).toMatchObject({
      id: "preview-registered-1", name: "Safe Name", emailVerified: true, image: null,
    });
    expect(seed.ownerUserId).toBe("preview-owner");
    expect(seed.assignments.some((assignment) => assignment.userId === "preview-registered-1")).toBe(false);
    expect(seed.users.find((u) => u.identity.id === seed.ownerUserId)?.credentialPassword).toBeNull();
  });

  it("rejects foreign, null and malformed Origin before any mutation", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "member");
    for (const origin of ["https://evil.test", "null", "https://vico.test.evil.test"]) {
      const response = await routed(flow, signup(applicant(), origin));
      expect(response.status).toBe(403);
      expect(response.headers.getSetCookie()).toEqual([]);
      expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe("p0-preview-user");
    }
  });

  it("rejects invalid names, emails, passwords and callback destinations", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "guest");
    const inputs = [
      applicant("invalid-email"), applicant("bad@preview.invalid", { name: " " }),
      applicant("long@preview.invalid", { name: "X".repeat(101) }),
      applicant("short@preview.invalid", { password: "short" }),
      applicant("long-password@preview.invalid", { password: "X".repeat(129) }),
      applicant("bad-callback@preview.invalid", { callbackURL: "https://outside.test/en" }),
      applicant("bad-callback2@preview.invalid", { callbackURL: "//outside.test/en" }),
      applicant("bad-callback3@preview.invalid", { callbackURL: "/\\outside.test" }),
      { email: "missing-name@preview.invalid", password: "Preview-Password-2026!" },
      null,
    ];
    for (const input of inputs) {
      const response = await routed(flow, signup(input));
      expect(response.status).toBe(400);
      expect(response.headers.getSetCookie()).toEqual([]);
      expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    }
  });

  it("fails unsupported media, malformed JSON and wrong method without creating an account", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "guest");
    const cases = [
      new Request(baseUrl + "/api/auth/sign-up/email", { method: "POST",
        headers: { Origin: baseUrl, "Content-Type": "text/plain" }, body: "hello" }),
      new Request(baseUrl + "/api/auth/sign-up/email", { method: "POST",
        headers: { Origin: baseUrl, "Content-Type": "application/json" }, body: "{" }),
    ];
    expect((await routed(flow, cases[0]!)).status).toBe(415);
    expect((await routed(flow, cases[1]!)).status).toBe(400);
    const wrong = await routed(flow, new Request(baseUrl + "/api/auth/sign-up/email"));
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get("Allow")).toBe("POST");
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
  });

  it("accepts the standard URL-encoded body but does not follow external verification flows", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "guest");
    const body = new URLSearchParams({
      name: "Encoded member", email: "encoded@preview.invalid",
      password: "Preview-Encoded-2026!", callbackURL: "/en",
    });
    const request = new Request(baseUrl + "/api/auth/sign-up/email", {
      method: "POST",
      headers: { Origin: baseUrl, "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const response = await routed(flow, request);
    expect(response.status).toBe(200);
    expect(response.headers.get("Location")).toBeNull();
    expect(await response.json()).toEqual({ status: true, token: null });
    await verificationAndSignIn(flow, baseUrl, "encoded@preview.invalid", "Preview-Encoded-2026!");
    expect((await flow.runtime.getSession(new Headers())).session?.user).toMatchObject({ id: "preview-registered-1", name: "Encoded member" });
  });

  it("checks policy on each creation rather than caching the initial open result", async () => {
    const seed = baseline();
    const flow = createP2AuthSessionFlow(seed, "guest");
    expect((await routed(flow, signup(applicant("first@preview.invalid")))).status).toBe(200);
    await verificationAndSignIn(flow, baseUrl, "first@preview.invalid", applicant().password);
    // Simulated scenario policy flip within a single isolated runtime.
    const settings = seed.domains.registrationSettings as { emailRegistrationEnabled: boolean };
    settings.emailRegistrationEnabled = false;
    const response = await routed(flow, signup(applicant("second@preview.invalid")));
    expect(response.status).toBe(403);
    expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe("preview-registered-1");
    settings.emailRegistrationEnabled = true;
    const allowed = await routed(flow, signup(applicant("second@preview.invalid")));
    expect(allowed.status).toBe(200);
    expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe("preview-registered-1");
    await verificationAndSignIn(flow, baseUrl, "second@preview.invalid", applicant().password);
    expect((await flow.runtime.getSession(new Headers())).session?.user.id).toBe("preview-registered-2");
  });

  it("fails loudly for invalid registration policy rather than silently opening creation", async () => {
    const seed = withEmailRegistration(true);
    const invalid = { ...seed, domains: { ...seed.domains,
      registrationSettings: { ...seed.domains.registrationSettings, version: 0 },
    } };
    const flow = createP2AuthSessionFlow(invalid, "guest");
    await expect(routed(flow, signup(applicant()))).rejects.toThrow("registration settings");
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
  });

  it("keeps newly registered credentials inside one flow; sign-out and re-sign-in work", async () => {
    const seed = baseline();
    const first = createP2AuthSessionFlow(seed, "guest");
    expect((await routed(first, signup(applicant()))).status).toBe(200);
    await verificationAndSignIn(first, baseUrl, applicant().email, applicant().password);
    const second = createP2AuthSessionFlow(seed, "guest");
    const lost = await routed(second, new Request(baseUrl + "/api/auth/sign-in/email", {
      method: "POST", headers: { Origin: baseUrl, "Content-Type": "application/json" },
      body: JSON.stringify({ email: applicant().email, password: applicant().password }),
    }));
    expect(lost.status).toBe(401);
    const signedOut = await routed(first, new Request(baseUrl + "/api/auth/sign-out", {
      method: "POST", headers: { Origin: baseUrl },
    }));
    expect(signedOut.status).toBe(200);
    expect((await first.runtime.getSession(new Headers())).session).toBeNull();
    const restored = await routed(first, new Request(baseUrl + "/api/auth/sign-in/email", {
      method: "POST", headers: { Origin: baseUrl, "Content-Type": "application/json" },
      body: JSON.stringify({ email: applicant().email, password: applicant().password }),
    }));
    expect(restored.status).toBe(200);
    expect((await first.runtime.getSession(new Headers())).session?.user.id).toBe("preview-registered-1");
    expect(seed.topics.find((topic) => topic.id === "p0-preview-topic")?.authorId).toBe("sample-author");
  });

  it("uses the original production signup and verification clients, then the native sign-in/session client", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "guest");
    const paths: string[] = [];
    const localFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(typeof input === "string" ? new URL(input, baseUrl) : input, init);
      paths.push(new URL(request.url).pathname);
      return routed(flow, request);
    };
    vi.stubGlobal("fetch", localFetch);
    try {
      expect(await emailAuthClientActions.signUpWithEmail("New member", "sdk@preview.invalid", applicant().password, "/en")).toBe(true);
      expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
      const token = flow.runtime.verificationProofFor("sdk@preview.invalid")!;
      expect(await verificationClientActions.inspect(token)).toBe("ok");
      expect(await verificationClientActions.confirm(token)).toBe("ok");
      expect(await verificationClientActions.confirm(token)).toBe("invalid");
      expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
      const client = createAuthClient({ baseURL: baseUrl, fetchOptions: { customFetchImpl: localFetch } });
      const signedIn = await client.signIn.email({ email: "sdk@preview.invalid", password: applicant().password });
      expect(signedIn.error).toBeNull();
      expect(signedIn.data).toMatchObject({ user: { id: "preview-registered-1", emailVerified: true } });
      expect((await client.getSession()).data).toMatchObject({ user: { id: "preview-registered-1" } });
      expect((await client.signOut()).error).toBeNull();
      expect((await client.getSession()).data).toBeNull();
      expect(paths).toContain("/api/auth/sign-up/email");
      expect(paths).toContain("/api/auth/inspect-email-verification");
      expect(paths).toContain("/api/auth/verify-email");
      expect(paths).toContain("/api/auth/sign-in/email");
      expect(paths.every(path => path.startsWith("/api/auth/"))).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  });

  it("resend replaces the old proof, inspect is read-only, verification never changes the ambient actor", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "member");
    const before = (await flow.runtime.getSession(new Headers())).session;
    expect((await routed(flow, signup(applicant()))).status).toBe(200);
    const old = flow.runtime.verificationProofFor(applicant().email)!;
    const command = (path: string, body: object) => new Request(baseUrl + "/api/auth/" + path, {
      method: "POST", headers: { Origin: baseUrl, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const resend = await routed(flow, command("send-verification-email", { email: applicant().email, callbackURL: "/en" }));
    expect(await resend.json()).toEqual({ status: true });
    const fresh = flow.runtime.verificationProofFor(applicant().email)!;
    expect(fresh).not.toBe(old);
    expect((await routed(flow, command("verify-email", { token: old }))).status).toBe(400);
    const inspect = new Request(baseUrl + "/api/auth/inspect-email-verification?token=" + encodeURIComponent(fresh));
    const ctx = await flow.createRequestContext(inspect);
    expect(authSessionForRequest(ctx.context)).toBeNull();
    expect((await routed(flow, inspect)).status).toBe(200);
    expect(flow.runtime.verificationProofFor(applicant().email)).toBe(fresh);
    expect((await routed(flow, command("verify-email", { token: fresh }))).status).toBe(200);
    expect((await routed(flow, command("verify-email", { token: fresh }))).status).toBe(400);
    expect((await flow.runtime.getSession(new Headers())).session).toEqual(before);
    expect(flow.runtime.verificationProofFor(applicant().email)).toBeUndefined();
    expect(await (await routed(flow, command("send-verification-email", { email: "unknown@preview.invalid" }))).json()).toEqual({ status: true });
    expect(flow.runtime.verificationProofFor("unknown@preview.invalid")).toBeUndefined();
  });

  it("rejects expired and foreign-flow proofs without creating a session", async () => {
    vi.useFakeTimers();
    try {
      const first = createP2AuthSessionFlow(baseline(), "guest");
      const second = createP2AuthSessionFlow(baseline(), "guest");
      expect((await routed(first, signup(applicant()))).status).toBe(200);
      const token = first.runtime.verificationProofFor(applicant().email)!;
      const inspect = () => new Request(baseUrl + "/api/auth/inspect-email-verification?token=" + encodeURIComponent(token));
      expect((await routed(second, inspect())).status).toBe(400);
      vi.advanceTimersByTime(3_600_001);
      expect((await routed(first, inspect())).status).toBe(400);
      expect(first.runtime.verificationProofFor(applicant().email)).toBeUndefined();
      expect((await first.runtime.getSession(new Headers())).session).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it("does not create a second account for the same transient email through the synthetic Google scenario", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "guest", "new-account");
    expect((await routed(flow, signup(applicant("preview-google-new@preview.invalid")))).status).toBe(200);
    const response = await routed(flow, new Request(baseUrl + "/api/auth/sign-in/social", {
      method: "POST", headers: { Origin: baseUrl, "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "google", callbackURL: "/en", disableRedirect: true }),
    }));
    const { url } = await response.json() as { url: string };
    const callback = await routed(flow, new Request(url));
    expect(callback.status).toBe(302);
    expect(callback.headers.get("Location")).toContain("account_unavailable");
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
    expect(flow.runtime.verificationProofFor("preview-google-new@preview.invalid")).toBeTruthy();
  });

  it("rejects malformed or identity-unbound lifecycle requests and keeps unknown endpoints fail-closed", async () => {
    const flow = createP2AuthSessionFlow(baseline(), "member");
    const before = (await flow.runtime.getSession(new Headers())).session;
    for (const [endpoint, status] of [
      ["request-password-reset", 400], ["reset-password", 400],
      ["request-password-create", 409], ["create-password", 409],
      ["change-email", 409], ["confirm-email-change", 409], ["unlink-account", 409],
    ] as const) {
      const request = new Request(baseUrl + "/api/auth/" + endpoint, {
        method: "POST", headers: { Origin: baseUrl, "Content-Type": "application/json" }, body: "{}",
      });
      const response = await routed(flow, request);
      expect(response.status, endpoint).toBe(status);
      expect((await flow.runtime.getSession(new Headers())).session).toEqual(before);
    }
    await expect(routed(flow, new Request(baseUrl + "/api/auth/set-password", { method: "POST" })))
      .rejects.toThrow("P2 Auth API not configured");
    expect((await flow.runtime.getSession(new Headers())).session).toEqual(before);
  });

  it("exposes exact closed-registration error through the actual SDK; no login transition", async () => {
    const flow = createP2AuthSessionFlow(withEmailRegistration(false), "guest");
    const client = createAuthClient({
      baseURL: baseUrl,
      fetchOptions: { customFetchImpl: async (input, init) =>
        routed(flow, new Request(input, init)) },
    });
    const rejected = await client.signUp.email(applicant());
    expect(rejected.data).toBeNull();
    expect(rejected.error?.status).toBe(403);
    expect(rejected.error?.code).toBe("vico_email_registration_closed");
    expect((await flow.runtime.getSession(new Headers())).session).toBeNull();
  });
});
