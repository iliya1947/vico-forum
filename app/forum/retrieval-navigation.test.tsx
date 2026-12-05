import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, Outlet, RouterProvider, useLoaderData } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeaderAuthProvider, type HeaderAuthUser } from "../auth/auth-controls";
import { CONSULTANT_EXPECTED_SESSION_HEADER } from "../consultant/contract";
import { SearchRelatedResults } from "./retrieval-view";
import type { SearchRelatedAdmission } from "./retrieval-contract";

const listeners = vi.hoisted(() => new Set<() => void>());
vi.mock("../auth/session-change", () => ({
  subscribeAuthSessionChanged(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  notifyAuthSessionChanged() {
    for (const listener of listeners) listener();
  },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(complete => { resolve = complete; });
  return { promise, resolve };
}
const query = "EPIPE";
const actor: HeaderAuthUser = { id: "actor", name: "Actor" };
function result(id: string) {
  return Response.json({ query, cards: [{ id, title: "Topic " + id, href: "/en/topics/" + id,
    reasonKey: "retrievalMatchSemantic", evidence: "public " + id, isSolved: false, hasBestAnswer: false }] });
}
function setup() {
  let observation = 0;
  let binding = "session-a";
  let user: HeaderAuthUser | null = actor;
  let visibility: DocumentVisibilityState = "visible";
  let barrier: Promise<void> | null = null;
  let loaderCalls = 0;
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const requests: { gate: ReturnType<typeof deferred<Response>>; signal: AbortSignal; binding: string | null }[] = [];
  vi.stubGlobal("fetch", vi.fn<typeof fetch>(async (input, init) => {
    expect(String(input)).toBe("/en/search/related");
    const signal = init?.signal;
    if (!signal) throw Error("Missing abort fence");
    const gate = deferred<Response>();
    requests.push({ gate, signal, binding: new Headers(init?.headers).get(CONSULTANT_EXPECTED_SESSION_HEADER) });
    // The transport deliberately ignores abort so the component must reject a
    // noncooperative late response, not depend on browser cancellation alone.
    return gate.promise;
  }));
  function Shell() {
    const data = useLoaderData() as { authUser: HeaderAuthUser | null };
    return <HeaderAuthProvider initialUser={data.authUser}><Outlet /></HeaderAuthProvider>;
  }
  function Search() {
    const admission = useLoaderData() as SearchRelatedAdmission | null;
    return <><div>Native lexical result</div><SearchRelatedResults locale="en" query={query}
      admission={admission ?? undefined} edited={false} lexicalIds={[]} /></>;
  }
  const router = createMemoryRouter([{
    id: "routes/locale-boundary", path: "/:locale", Component: Shell,
    loader: async () => {
      loaderCalls++;
      await barrier;
      return { authUser: user ? { ...user } : null, consultantIdentity: { binding: user ? binding : null, observation: String(++observation) } };
    },
    children: [{ path: "search", Component: Search, loader: async () => {
      await barrier;
      return user ? { actorId: user.id, binding } : null;
    } }],
  }], { initialEntries: ["/en/search?q=" + query] });
  async function complete(index: number, id: string) {
    const item = requests[index];
    if (!item) throw Error("Missing related request " + index);
    const response = result(id);
    const decoded = deferred<void>();
    const readJson = response.json.bind(response);
    vi.spyOn(response, "json").mockImplementation(async () => {
      const payload: unknown = await readJson();
      decoded.resolve();
      return payload;
    });
    // A negative DOM assertion must follow consumption of the obsolete body,
    // not merely resolution of its transport promise.
    await act(async () => { item.gate.resolve(response); await decoded.promise; });
  }
  function pause() {
    const gate = deferred<void>();
    barrier = gate.promise;
    return async () => {
      await act(async () => { barrier = null; gate.resolve(); await gate.promise; });
    };
  }
  function event(name: "blur" | "focus" | "auth" | "hide" | "show") {
    if (name === "auth") for (const listener of listeners) listener();
    else if (name === "hide" || name === "show") {
      visibility = name === "hide" ? "hidden" : "visible";
      document.dispatchEvent(new Event("visibilitychange"));
    } else window.dispatchEvent(new Event(name));
  }
  render(<RouterProvider router={router} />);
  return { requests, router, complete, pause, event, loaderCalls: () => loaderCalls,
    replaceSession: () => { binding = "session-b"; },
    logout: () => { user = null; } };
}
afterEach(() => {
  cleanup();
  listeners.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("U4 Search related identity re-arm", () => {
  it.each(["focus", "show", "auth"] as const)("re-arms exactly once after %s and a new committed observation", async event => {
    const env = setup();
    try {
      await waitFor(() => expect(env.requests).toHaveLength(1));
      await env.complete(0, "initial");
      await screen.findByText("Topic initial");
      expect(screen.getByText("Native lexical result")).not.toBeNull();
      async function invalidateAndReturn(expectedRequests: number, pendingIndex?: number) {
        const before = env.loaderCalls();
        const resume = env.pause();
        try {
          await act(async () => {
            if (event === "focus") env.event("blur");
            if (event === "show") env.event("hide");
            if (event !== "auth" && pendingIndex !== undefined) expect(env.requests[pendingIndex].signal.aborted).toBe(true);
            env.replaceSession();
            env.event(event);
          });
          await waitFor(() => expect(env.loaderCalls()).toBeGreaterThan(before));
          if (pendingIndex !== undefined) expect(env.requests[pendingIndex].signal.aborted).toBe(true);
          expect(env.requests).toHaveLength(expectedRequests);
          expect(screen.queryByText("Topic initial")).toBeNull();
          expect(screen.getByText("Native lexical result")).not.toBeNull();
        } finally { await resume(); }
        await waitFor(() => expect(env.requests).toHaveLength(expectedRequests + 1));
        expect(env.requests[expectedRequests].binding).toBe("session-b");
      }
      // First prove already rendered cards disappear before the new identity
      // observation commits. Then invalidate the still-pending related request.
      await invalidateAndReturn(1);
      await invalidateAndReturn(2, 1);
      await env.complete(2, "fresh");
      await screen.findByText("Topic fresh");
      await env.complete(1, "obsolete");
      expect(screen.queryByText("Topic obsolete")).toBeNull();
      expect(screen.getByText("Topic fresh")).not.toBeNull();
      await act(async () => { env.event("focus"); });
      expect(env.requests).toHaveLength(3);
    } finally { env.router.dispose(); }
  });

  it("does not re-arm an old session if the new observation is signed out", async () => {
    const env = setup();
    try {
      await waitFor(() => expect(env.requests).toHaveLength(1));
      env.logout();
      await act(async () => { env.event("auth"); });
      await waitFor(() => expect(env.router.state.revalidation).toBe("idle"));
      await waitFor(() => expect(env.router.state.loaderData["routes/locale-boundary"]).toMatchObject({ authUser: null }));
      await env.complete(0, "revoked");
      expect(env.requests[0].signal.aborted).toBe(true);
      expect(env.requests).toHaveLength(1);
      expect(screen.queryByText("Topic revoked")).toBeNull();
      expect(screen.getByText("Native lexical result")).not.toBeNull();
    } finally { env.router.dispose(); }
  });
});
