import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { createMemoryRouter, Outlet, RouterProvider, useLoaderData, useParams } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderAuthProvider, type HeaderAuthUser } from "../auth/auth-controls";
import { canonicalEnglishCatalog } from "../localization/catalog";
import { russianCommonValues, hebrewCommonValues } from "../localization/manual-values";
import { createTranslationRuntime } from "../localization/runtime";
import { CONSULTANT_CATALOG_VERSION, CONSULTANT_EXPECTED_ACTOR_HEADER, CONSULTANT_EXPECTED_SESSION_HEADER, type ConsultantIdentityObservation, type ConsultantPage, type ConsultantRequest } from "./contract";
import { ConsultantEntry, ConsultantForumBoundary, useConsultantEditorTags } from "./panel";
import routes from "../routes";

const actor = { id: "actor-a", name: "A" };
const credentialRoutes = [
  ["sign-in", "routes/credential-sign-in"], ["sign-up", "routes/credential-sign-up"],
  ["forgot-password", "routes/forgot-password"], ["reset-password", "routes/reset-password"],
  ["verify-email", "routes/verify-email"], ["resend-verification", "routes/resend-verification"],
] as const;
const dialogPrototype = HTMLDialogElement.prototype;
const originalMethods = Object.fromEntries(["show", "showModal", "close"].map(key =>
  [key, Object.getOwnPropertyDescriptor(dialogPrototype, key)]));
const show = vi.fn(function(this: HTMLDialogElement) { this.setAttribute("open", ""); });
const showModal = vi.fn(function(this: HTMLDialogElement) { this.setAttribute("open", ""); });
function installDialogMethods() {
  // jsdom does not reproduce the browser top layer/focus trap. Exercise the
  // actual mode selection and focus restoration; connected Chromium covers it.
  show.mockClear();
  showModal.mockClear();
  Object.defineProperties(dialogPrototype, {
    show: { configurable: true, writable: true, value: show },
    showModal: { configurable: true, writable: true, value: showModal },
    close: { configurable: true, writable: true, value: function(this: HTMLDialogElement) { this.removeAttribute("open"); } },
  });
}
beforeEach(installDialogMethods);
afterEach(() => {
  cleanup();
  for (const [key, descriptor] of Object.entries(originalMethods)) {
    if (descriptor) Object.defineProperty(dialogPrototype, key, descriptor);
    else Reflect.deleteProperty(dialogPrototype, key);
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function flatten(values: Readonly<Record<string, string | Readonly<Record<string, string>>>>) {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "string") result[key] = value;
    else for (const [branch, text] of Object.entries(value)) result[key + "_" + branch] = text;
  }
  return result;
}
const english = flatten(Object.fromEntries(Object.entries(canonicalEnglishCatalog.common).map(([key, descriptor]) => [key, descriptor.source])));
function runtime(locale: string) {
  const direction = locale === "he" ? "rtl" : "ltr";
  return createTranslationRuntime({
    locale: { translationLocale: locale, fallbackLocales: locale === "en" ? [] : ["en"], direction,
      formatting: { locale, timeZone: "UTC" }, nativeName: locale, presentationMetadata: {} },
    fallbackLocales: locale === "en" ? [] : ["en"],
    resourcesByLocale: { en: { common: english }, ru: { common: flatten(russianCommonValues) },
      he: { common: flatten(hebrewCommonValues) } },
    bundleVersions: { en: { common: "test" } }, staleKeys: {},
  });
}
function setup(user: HeaderAuthUser | null = actor, path = "/en/search?q=Cloudflare", narrow = false,
  page: ConsultantPage = { kind: "search", term: "Cloudflare" }) {
  let currentUser = user;
  let binding = user ? user.id + "-session" : null;
  let observation = 0;
  let loaderBarrier: Promise<void> | null = null;
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: narrow, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  const transport = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", transport);
  function Shell() {
    const { locale = "en" } = useParams();
    const data = useLoaderData() as { authUser: HeaderAuthUser | null; identity: ConsultantIdentityObservation };
    return <I18nextProvider i18n={runtime(locale)}>
      <HeaderAuthProvider initialUser={data.authUser}>
        <ConsultantForumBoundary locale={locale} direction={locale === "he" ? "rtl" : "ltr"} loaderUser={data.authUser} identity={data.identity}>
          <Outlet />
        </ConsultantForumBoundary>
      </HeaderAuthProvider>
    </I18nextProvider>;
  }
  const forum = <main><form onSubmit={event => event.preventDefault()}>
    <input aria-label="Editor draft" defaultValue="RAW-EDITOR-CANARY" />
    <ConsultantEntry page={page} />
  </form></main>;
  const router = createMemoryRouter([{ path: "/:locale", loader: async () => {
      await loaderBarrier;
      return { authUser: currentUser ? { ...currentUser } : null, identity: { binding, observation: String(++observation) } };
    }, Component: Shell,
    children: [
      ...credentialRoutes.map(([path, id]) => ({ path, id, element: <main className="credential-page">Credential lifecycle</main> })),
      { index: true, element: forum },
      { path: "*", element: forum },
    ],
  }], { initialEntries: [path] });
  const rendered = render(<RouterProvider router={router} />);
  function setIdentity(next: HeaderAuthUser | null, nextBinding = next ? next.id + "-session" : null) {
    currentUser = next;
    binding = nextBinding;
  }
  return { transport, router, rendered, setIdentity, pauseLoader: () => {
    let release!: () => void;
    loaderBarrier = new Promise<void>(resolve => { release = resolve; });
    return () => { loaderBarrier = null; release(); };
  }, setActor: async (next: HeaderAuthUser | null) => {
    setIdentity(next);
    await act(async () => { await router.revalidate(); });
  } };
}
async function launcher() {
  return await waitFor(() => {
    const button = document.querySelector<HTMLButtonElement>(".consultant-launcher");
    expect(button).not.toBeNull();
    return button!;
  });
}
function panel() {
  const element = document.querySelector<HTMLDialogElement>(".consultant-panel");
  expect(element?.open).toBe(true);
  return within(element!);
}
function reply(init: RequestInit | undefined, locale = "en", card = "bookmarks") {
  const request = JSON.parse(String(init?.body)) as ConsultantRequest;
  return Response.json({ catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: request.consultationId,
    turnId: request.turnId, kind: "navigation", cards: [{
      feature: card, labelKey: "bookmarksNav", instructionKey: "bookmarksIntro", href: "/" + locale + "/bookmarks",
    }] });
}
function send(question: string) {
  fireEvent.change(panel().getByRole("textbox"), { target: { value: question } });
  fireEvent.click(panel().getByRole("button", { name: "Send" }));
}

describe("persistent Consultant layout UI", () => {
  it("binds the six exclusions to the actual framework route files/IDs", () => {
    const localized = routes.find(route => route.path === ":locale")?.children;
    for (const [path, id] of credentialRoutes) {
      const configured = localized?.find(route => route.path === path);
      expect(configured?.file).toBe(id + ".tsx");
      expect(configured?.id ?? configured?.file.replace(/\.tsx$/, "")).toBe(id);
    }
  });

  it.each(credentialRoutes)("does not mount any Consultant surface on credential route %s", async (path) => {
    const env = setup(null, "/he/" + path.toUpperCase() + "/?token=PRIVATE-PROOF");
    await waitFor(() => expect(document.querySelector(".credential-page")).toBeInTheDocument());
    expect(document.querySelector(".consultant-launcher, .consultant-panel, .consultant-launcher-space")).toBeNull();
    expect(document.querySelectorAll('a[href*="PRIVATE-PROOF"]')).toHaveLength(0);
    expect(env.transport).not.toHaveBeenCalled();
  });

  it("unmounts on credential navigation and never restores that consultation on return", async () => {
    const env = setup();
    env.transport.mockImplementation(async (_url, init) => reply(init));
    fireEvent.click(await launcher());
    send("Old private question");
    await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible());
    let resolve!: (response: Response) => void;
    env.transport.mockImplementationOnce(() => new Promise<Response>(done => { resolve = done; }));
    send("Old in-flight question");
    const pending = env.transport.mock.calls[1][1];
    fireEvent.change(panel().getByRole("textbox"), { target: { value: "Old draft" } });
    await act(async () => { await env.router.navigate("/en/forgot-password"); });
    expect(document.querySelector(".consultant-launcher, .consultant-panel")).toBeNull();
    expect(pending?.signal?.aborted).toBe(true);
    await act(async () => { resolve(reply(pending)); });
    await act(async () => { await env.router.navigate("/en/search"); });
    fireEvent.click(await launcher());
    expect(panel().getByRole("textbox")).toHaveValue("");
    expect(panel().queryByText("Old private question")).not.toBeInTheDocument();
    expect(panel().queryByText("Old in-flight question")).not.toBeInTheDocument();
    expect(panel().queryByRole("link", { name: "Bookmarks" })).not.toBeInTheDocument();
    expect(env.transport).toHaveBeenCalledTimes(2);
  });

  it("shows guest auth gate and safe return links without creating a turn or calling the API", async () => {
    const env = setup(null, "/en/settings/account#token=private-proof");
    const trigger = await launcher();
    expect(document.querySelector(".consultant-panel a")).toBeNull();
    fireEvent.click(trigger);
    expect(panel().getByText("Sign in or register to use the forum consultant.")).toBeVisible();
    expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
    for (const name of ["Sign in", "Sign up"]) {
      expect(panel().getByRole("link", { name })).toHaveAttribute("href",
        "/en/" + (name === "Sign in" ? "sign-in" : "sign-up") + "?returnTo=%2Fen%2Fsettings%2Faccount");
    }
    expect(env.transport).not.toHaveBeenCalled();
    fireEvent.click(panel().getByRole("button", { name: "Close" }));
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("uses one dialog, keeps draft and completed result across Close, and clears on Finish", async () => {
    const env = setup();
    env.transport.mockImplementation(async (_url, init) => reply(init));
    const trigger = await launcher();
    fireEvent.click(trigger);
    expect(show).toHaveBeenCalledTimes(1);
    expect(showModal).not.toHaveBeenCalled();
    expect(panel().getByRole("textbox")).toHaveFocus();
    send("Where are my bookmarks?");
    await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toHaveAttribute("href", "/en/bookmarks"));
    fireEvent.change(panel().getByRole("textbox"), { target: { value: "Unsent draft" } });
    fireEvent.keyDown(panel().getByRole("textbox"), { key: "Escape" });
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    expect(panel().getByRole("textbox")).toHaveValue("Unsent draft");
    expect(panel().getByText("Where are my bookmarks?")).toBeVisible();
    expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible();
    expect(document.querySelectorAll(".consultant-panel")).toHaveLength(1);
    fireEvent.click(panel().getByRole("button", { name: "Finish" }));
    fireEvent.click(trigger);
    expect(panel().getByRole("textbox")).toHaveValue("");
    expect(panel().queryByText("Where are my bookmarks?")).not.toBeInTheDocument();
    expect(panel().queryByRole("link", { name: "Bookmarks" })).not.toBeInTheDocument();
    expect(env.transport).toHaveBeenCalledTimes(1);
  });

  it.each([
    { narrow: false, status: 200 },
    { narrow: false, status: 503 },
    { narrow: true, status: 200 },
    { narrow: true, status: 503 },
  ])("keeps Escape reachable after a focused Send (narrow=$narrow, status=$status)", async ({ narrow, status }) => {
    const env = setup(actor, "/en/search", narrow);
    let resolve!: (response: Response) => void;
    env.transport.mockImplementationOnce(() => new Promise<Response>(done => { resolve = done; }));
    const trigger = await launcher();
    fireEvent.click(trigger);
    const textarea = panel().getByRole("textbox");
    const submit = panel().getByRole("button", { name: "Send" });
    fireEvent.change(textarea, { target: { value: "Where are my bookmarks?" } });
    submit.focus();
    expect(submit).toHaveFocus();
    fireEvent.click(submit);
    expect(submit).toBeDisabled();
    expect(textarea).toHaveFocus();
    const init = env.transport.mock.calls[0][1];
    await act(async () => {
      resolve(status === 200 ? reply(init) : new Response(null, { status }));
    });
    await waitFor(() => {
      if (status === 200) expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible();
      else expect(panel().getByText(english.consultantUnavailable)).toBeVisible();
    });
    expect(textarea).toHaveFocus();
    fireEvent.keyDown(textarea, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    expect(panel().getByText("Where are my bookmarks?")).toBeVisible();
    expect(panel().getByRole("textbox")).toHaveFocus();
    fireEvent.click(panel().getByRole("button", { name: "Finish" }));
    fireEvent.click(trigger);
    expect(panel().queryByText("Where are my bookmarks?")).not.toBeInTheDocument();
    expect(env.transport).toHaveBeenCalledTimes(1);
  });

  it.each([200, 503])("does not take desktop background focus when a pending turn completes (%s)", async status => {
    const env = setup();
    let resolve!: (response: Response) => void;
    env.transport.mockImplementationOnce(() => new Promise<Response>(done => { resolve = done; }));
    fireEvent.click(await launcher());
    const textarea = panel().getByRole("textbox");
    const submit = panel().getByRole("button", { name: "Send" });
    fireEvent.change(textarea, { target: { value: "Where are my bookmarks?" } });
    submit.focus();
    fireEvent.click(submit);
    expect(textarea).toHaveFocus();
    const background = document.querySelector<HTMLInputElement>('input[aria-label="Editor draft"]')!;
    background.focus();
    expect(background).toHaveFocus();
    const init = env.transport.mock.calls[0][1];
    await act(async () => {
      resolve(status === 200 ? reply(init) : new Response(null, { status }));
    });
    await waitFor(() => {
      if (status === 200) expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible();
      else expect(panel().getByText(english.consultantUnavailable)).toBeVisible();
    });
    expect(background).toHaveFocus();
    expect(background).toHaveValue("RAW-EDITOR-CANARY");
    // Escape is scoped to the panel; other interactive surfaces own their keys.
    fireEvent.keyDown(background, { key: "Escape" });
    expect(panel().getByRole("textbox")).toBeVisible();
    textarea.focus();
    fireEvent.keyDown(textarea, { key: "Escape" });
    expect(await launcher()).toHaveAttribute("aria-expanded", "false");
    expect(env.transport).toHaveBeenCalledTimes(1);
  });

  it.each([
    { kind: "search", term: "Cloudflare" },
    { kind: "topic", topicId: "public" },
    { kind: "category", categoryId: "help-solutions" },
    { kind: "editor", destination: "help" },
    { kind: "editor", destination: "section", sectionId: "public-section" },
  ] satisfies ConsultantPage[])("opens the same panel with only typed context $kind", async page => {
    const env = setup(actor, "/en/search", false, page);
    env.transport.mockImplementation(async (_url, init) => reply(init));
    await launcher();
    const entry = document.querySelector<HTMLButtonElement>(".consultant-context-entry")!;
    expect(entry).toHaveAttribute("type", "button");
    fireEvent.click(entry);
    expect(env.transport).not.toHaveBeenCalled();
    send("Find a place");
    await waitFor(() => expect(env.transport).toHaveBeenCalledTimes(1));
    const init = env.transport.mock.calls[0][1];
    expect(JSON.parse(String(init?.body))).toMatchObject({ question: "Find a place", page });
    expect(new Headers(init?.headers).get(CONSULTANT_EXPECTED_ACTOR_HEADER)).toBe(actor.id);
    expect(new Headers(init?.headers).get(CONSULTANT_EXPECTED_SESSION_HEADER)).toBe(actor.id + "-session");
    expect(JSON.parse(String(init?.body))).not.toHaveProperty("actor");
    expect(String(init?.body)).not.toContain("RAW-EDITOR-CANARY");
    expect(document.querySelectorAll(".consultant-panel")).toHaveLength(1);
    await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible());
    fireEvent.click(panel().getByRole("button", { name: "Close" }));
    expect(entry).toHaveFocus();
  });

  it("preserves in-tab text and consultation identity across route/locale changes and rehydrates only fresh cards", async () => {
    const env = setup();
    env.transport.mockImplementation(async (url, init) => reply(init, String(url).split("/")[1]));
    fireEvent.click(await launcher());
    send("Where are my bookmarks?");
    await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible());
    const first = JSON.parse(String(env.transport.mock.calls[0][1]?.body)) as ConsultantRequest;
    fireEvent.change(panel().getByRole("textbox"), { target: { value: "Preserved draft" } });
    await act(async () => { await env.router.navigate("/he/topics/public"); });
    expect(document.querySelector(".consultant-panel")).toHaveAttribute("dir", "rtl");
    expect(panel().getByRole("textbox")).toHaveValue("Preserved draft");
    expect(panel().getByText("Where are my bookmarks?")).toBeVisible();
    expect(panel().queryByRole("link", { name: hebrewCommonValues.bookmarksNav as string })).not.toBeInTheDocument();
    fireEvent.click(panel().getByRole("button", { name: hebrewCommonValues.consultantSend as string }));
    await waitFor(() => expect(env.transport).toHaveBeenCalledTimes(2));
    const second = JSON.parse(String(env.transport.mock.calls[1][1]?.body)) as ConsultantRequest;
    expect(second.consultationId).toBe(first.consultationId);
    expect(second.page).toEqual({ kind: "none" });
    expect(env.transport.mock.calls[1][0]).toBe("/he/consultant");
    await waitFor(() => expect(panel().getByRole("link", { name: hebrewCommonValues.bookmarksNav as string })).toHaveAttribute("href", "/he/bookmarks"));
  });

  it.each(["same-session", "logout", "switch", "same-actor-new-session"] as const)(
    "hides all actor text and prevents sends until a fresh canonical observation: %s", async mode => {
      const env = setup();
      env.transport.mockImplementation(async (_url, init) => reply(init));
      fireEvent.click(await launcher());
      send("PRIVATE-QUESTION bookmarks");
      await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible());
      const original = JSON.parse(String(env.transport.mock.calls[0][1]?.body)) as ConsultantRequest;
      fireEvent.change(panel().getByRole("textbox"), { target: { value: "PRIVATE-DRAFT" } });
      const release = env.pauseLoader();
      if (mode === "logout") env.setIdentity(null);
      if (mode === "switch") env.setIdentity({ id: "actor-b", name: "B" });
      if (mode === "same-actor-new-session") env.setIdentity(actor, "new-session");
      act(() => { window.dispatchEvent(new Event("blur")); });
      expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
      expect(panel().queryByText("PRIVATE-QUESTION bookmarks")).not.toBeInTheDocument();
      expect(panel().queryByRole("link", { name: "Bookmarks" })).not.toBeInTheDocument();
      act(() => { window.dispatchEvent(new Event("focus")); });
      expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
      expect(panel().queryByRole("button", { name: "Send" })).not.toBeInTheDocument();
      expect(env.transport).toHaveBeenCalledTimes(1);
      await act(async () => { release(); });
      if (mode === "logout") {
        await waitFor(() => expect(panel().getByRole("link", { name: "Sign in" })).toBeVisible());
        expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
      } else {
        await waitFor(() => expect(panel().getByRole("textbox")).toHaveValue(mode === "same-session" ? "PRIVATE-DRAFT" : ""));
        expect(panel().queryByRole("link", { name: "Bookmarks" })).not.toBeInTheDocument();
        send("New question");
        const next = JSON.parse(String(env.transport.mock.calls[1][1]?.body)) as ConsultantRequest;
        if (mode === "same-session") expect(next.consultationId).toBe(original.consultationId);
        else expect(next.consultationId).not.toBe(original.consultationId);
      }
      if (mode !== "same-session") expect(panel().queryByText("PRIVATE-QUESTION bookmarks")).not.toBeInTheDocument();
    });

  it("does not revalidate unrelated pages for an empty closed Consultant; a later context entry waits for freshness", async () => {
    const env = setup();
    await launcher();
    const before = env.router.state.loaderData;
    act(() => { window.dispatchEvent(new Event("blur")); window.dispatchEvent(new Event("focus")); });
    expect(env.router.state.revalidation).toBe("idle");
    expect(env.router.state.loaderData).toBe(before);
    const release = env.pauseLoader();
    const entry = document.querySelector<HTMLButtonElement>(".consultant-context-entry")!;
    expect(entry).toBeEnabled();
    fireEvent.click(entry);
    expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
    await act(async () => { release(); });
    await waitFor(() => expect(panel().getByRole("textbox")).toHaveFocus());
    env.transport.mockImplementation(async (_url, init) => reply(init));
    send("New question");
    expect(JSON.parse(String(env.transport.mock.calls[0][1]?.body))).toMatchObject({
      page: { kind: "search", term: "Cloudflare" },
    });
    await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible());
  });

  it("keeps a second blur closed even when the preceding refresh completes", async () => {
    const env = setup();
    fireEvent.click(await launcher());
    fireEvent.change(panel().getByRole("textbox"), { target: { value: "PRIVATE-DRAFT" } });
    const release = env.pauseLoader();
    act(() => { window.dispatchEvent(new Event("blur")); window.dispatchEvent(new Event("focus")); });
    act(() => { window.dispatchEvent(new Event("blur")); });
    await act(async () => { release(); });
    expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
    expect(env.transport).not.toHaveBeenCalled();
    act(() => { window.dispatchEvent(new Event("focus")); });
    await waitFor(() => expect(panel().getByRole("textbox")).toHaveValue("PRIVATE-DRAFT"));
  });

  it("discards a privileged card after same-actor permission revalidation without discarding the consultation", async () => {
    const env = setup({ ...actor, canViewAdminPanel: true });
    env.transport.mockImplementation(async (_url, init) => {
      const request = JSON.parse(String(init?.body)) as ConsultantRequest;
      return Response.json({ catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: request.consultationId,
        turnId: request.turnId, kind: "navigation", cards: [{ feature: "admin-overview", labelKey: "adminPanelTitle",
          instructionKey: "consultantOpenPage", href: "/en/admin" }] });
    });
    fireEvent.click(await launcher());
    send("Where is admin?");
    const name = english.adminPanelTitle;
    await waitFor(() => expect(panel().getByRole("link", { name })).toBeVisible());
    fireEvent.change(panel().getByRole("textbox"), { target: { value: "Unsent" } });
    await env.setActor({ ...actor, canViewAdminPanel: false });
    expect(panel().queryByRole("link", { name })).not.toBeInTheDocument();
    expect(panel().getByRole("textbox")).toHaveValue("Unsent");
    expect(panel().getByText("Where is admin?")).toBeVisible();
    expect(env.transport).toHaveBeenCalledTimes(1);
  });

  it("aborts and drops late results on Finish and account change, even when the transport ignores abort", async () => {
    const env = setup();
    let resolve!: (response: Response) => void;
    env.transport.mockImplementationOnce(() => new Promise<Response>(done => { resolve = done; }));
    fireEvent.click(await launcher());
    send("private first");
    const first = env.transport.mock.calls[0][1];
    fireEvent.click(panel().getByRole("button", { name: "Finish" }));
    expect(first?.signal?.aborted).toBe(true);
    await act(async () => { resolve(reply(first)); });
    fireEvent.click(await launcher());
    expect(panel().queryByText("private first")).not.toBeInTheDocument();
    env.transport.mockImplementationOnce(() => new Promise<Response>(done => { resolve = done; }));
    send("private second");
    const second = env.transport.mock.calls[1][1];
    await env.setActor({ id: "actor-b", name: "B" });
    expect(second?.signal?.aborted).toBe(true);
    await act(async () => { resolve(reply(second)); });
    expect(panel().queryByText("private second")).not.toBeInTheDocument();
    expect(panel().queryByRole("link", { name: "Bookmarks" })).not.toBeInTheDocument();
    expect(panel().getByRole("textbox")).toHaveValue("");
    await env.setActor(null);
    expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
    expect(panel().getByRole("link", { name: "Sign in" })).toBeVisible();
  });

  it("renders the Russian guest gate with canonical Russian return links and no request", async () => {
    const env = setup(null, "/ru/search?q=Cloudflare");
    fireEvent.click(await launcher());
    expect(panel().getByText(russianCommonValues.consultantGuestGate as string)).toBeVisible();
    expect(panel().getByRole("link", { name: russianCommonValues.signInGoogle as string })).toHaveAttribute("href",
      "/ru/sign-in?returnTo=%2Fru%2Fsearch%3Fq%3DCloudflare");
    expect(panel().getByRole("link", { name: russianCommonValues.signUp as string })).toHaveAttribute("href",
      "/ru/sign-up?returnTo=%2Fru%2Fsearch%3Fq%3DCloudflare");
    expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
    expect(env.transport).not.toHaveBeenCalled();
  });

  it("keeps narrow modal Tab at either edge inside its enabled controls", async () => {
    setup(actor, "/en/search", true);
    const trigger = await launcher();
    fireEvent.click(trigger);
    const first = panel().getByRole("button", { name: "Close" });
    const input = panel().getByRole("textbox");
    fireEvent.change(input, { target: { value: "question" } });
    const last = panel().getByRole("button", { name: "Send" });
    vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
      return this.closest(".consultant-panel") ? [{}] as unknown as DOMRectList : [] as unknown as DOMRectList;
    });
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: "Escape" });
    expect(trigger).toHaveFocus();
  });

  it("uses modal mode on small screens, returns focus, and shows the current locale", async () => {
    setup(null, "/he", true);
    const trigger = await launcher();
    expect(trigger).toHaveTextContent(hebrewCommonValues.consultantTitle as string);
    fireEvent.click(trigger);
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(show).not.toHaveBeenCalled();
    const element = document.querySelector(".consultant-panel");
    expect(element).toHaveAttribute("aria-modal", "true");
    expect(element).toHaveAttribute("dir", "rtl");
    fireEvent.keyDown(panel().getByRole("button", { name: hebrewCommonValues.consultantClose as string }), { key: "Escape" });
    expect(trigger).toHaveFocus();
  });

  it("shows local fallback after a failure and clears the whole session on a 401", async () => {
    const env = setup();
    env.transport.mockResolvedValueOnce(new Response("private error", { status: 503 }));
    fireEvent.click(await launcher());
    send("Where is help?");
    await waitFor(() => expect(panel().getByText(english.consultantUnavailable)).toBeVisible());
    expect(panel().getByRole("link", { name: "Search" })).toHaveAttribute("href", "/en/search");
    expect(panel().queryByText("private error")).not.toBeInTheDocument();
    env.transport.mockResolvedValueOnce(new Response(null, { status: 401 }));
    send("private question");
    await waitFor(() => expect(panel().getByRole("link", { name: "Sign in" })).toBeVisible());
    expect(panel().queryByText("private question")).not.toBeInTheDocument();
    expect(panel().queryByRole("textbox")).not.toBeInTheDocument();
    expect(env.transport).toHaveBeenCalledTimes(2);
  });

  it("clears a tab whose request reaches a different server actor", async () => {
    const env = setup();
    env.transport.mockResolvedValueOnce(new Response(null, { status: 409 }));
    fireEvent.click(await launcher());
    send("old actor's text");
    await waitFor(() => expect(panel().getByRole("link", { name: "Sign in" })).toBeVisible());
    expect(panel().queryByText("old actor's text")).not.toBeInTheDocument();
    expect(env.transport).toHaveBeenCalledTimes(1);
  });

  it("drops the consultation on a full page transition, even if the document is retained", async () => {
    const env = setup();
    const trigger = await launcher();
    fireEvent.click(trigger);
    fireEvent.change(panel().getByRole("textbox"), { target: { value: "private draft" } });
    act(() => { window.dispatchEvent(new Event("pagehide")); });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    await waitFor(() => expect(panel().getByRole("textbox")).toHaveValue(""));
    expect(env.transport).not.toHaveBeenCalled();
  });

  it("does not touch persistence APIs when opening, asking, closing or ending", async () => {
    const env = setup();
    env.transport.mockImplementation(async (_url, init) => reply(init));
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    const removeItem = vi.spyOn(Storage.prototype, "removeItem");
    fireEvent.click(await launcher());
    send("question");
    await waitFor(() => expect(panel().getByRole("link", { name: "Bookmarks" })).toBeVisible());
    fireEvent.click(panel().getByRole("button", { name: "Close" }));
    fireEvent.click(await launcher());
    fireEvent.click(panel().getByRole("button", { name: "Finish" }));
    expect(setItem).not.toHaveBeenCalled();
    expect(getItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
  });
});

it("does not reuse the selected-tag context across accounts in a retained native form", async () => {
  function Selection() {
    const selected = useConsultantEditorTags(["node", "streams"]);
    return <><input aria-label="Native tags" defaultValue="node" ref={selected.ref} onChange={selected.onChange} />
      <output aria-label="Bounded selected tags">{JSON.stringify(selected.tagIds ?? null)}</output></>;
  }
  const tree = (id: string) => <HeaderAuthProvider initialUser={{ id, name: id }}><Selection /></HeaderAuthProvider>;
  const view = render(tree("old-actor"));
  const field = view.getByLabelText("Native tags");
  await waitFor(() => expect(view.getByLabelText("Bounded selected tags")).toHaveTextContent('["node"]'));
  fireEvent.change(field, { target: { value: "private-old-selection" } });
  expect(view.getByLabelText("Bounded selected tags")).toHaveTextContent('[]');
  view.rerender(tree("new-actor"));
  await waitFor(() => expect(view.getByLabelText("Bounded selected tags")).toHaveTextContent("null"));
  fireEvent.change(field, { target: { value: "streams" } });
  expect(view.getByLabelText("Bounded selected tags")).toHaveTextContent('["streams"]');
});

it("never exposes new or private draft tags as selected public IDs", async () => {
  const publicKeys = ["node", "streams"];
  function Selection() {
    const selected = useConsultantEditorTags(publicKeys);
    return <><input aria-label="Draft tag names" ref={selected.ref} onChange={selected.onChange} />
      <output aria-label="Public selected IDs">{JSON.stringify(selected.tagIds ?? null)}</output></>;
  }
  const view = render(<HeaderAuthProvider initialUser={{ id: "actor", name: "Actor" }}><Selection /></HeaderAuthProvider>);
  const field = view.getByLabelText("Draft tag names");
  fireEvent.change(field, { target: { value: "NODE, PRIVATE_R3_DRAFT_TAG, streams" } });
  await waitFor(() => expect(view.getByLabelText("Public selected IDs")).toHaveTextContent('["node","streams"]'));
  expect(view.getByLabelText("Public selected IDs")).not.toHaveTextContent(/private/i);
});


it.each([
  { keys: undefined, draft: "", expected: [] },
  { keys: undefined, draft: "node", expected: null },
  { keys: [], draft: "private-new", expected: [] },
  { keys: ["node"], draft: "node, hidden-only, private-new", expected: ["node"] },
  { keys: ["node"], draft: Array.from({ length: 9 }, (_, i) => "tag-" + i).join(","), expected: null },
  { keys: ["node"], draft: "node, invalid/slash", expected: null },
  { keys: ["node"], draft: "x".repeat(1025), expected: null },
  { keys: Array.from({ length: 257 }, (_, i) => "tag-" + i), draft: "tag-0", expected: null },
])("distinguishes known empty public selection from unknown ($draft)", async ({ keys, draft, expected }) => {
  function Selection() {
    const selected = useConsultantEditorTags(keys);
    return <><input aria-label="Native selection" ref={selected.ref} onChange={selected.onChange} />
      <output aria-label="Public selection">{JSON.stringify(selected.tagIds ?? null)}</output></>;
  }
  const view = render(<HeaderAuthProvider initialUser={{ id: "actor", name: "Actor" }}><Selection /></HeaderAuthProvider>);
  fireEvent.change(view.getByLabelText("Native selection"), { target: { value: draft } });
  await waitFor(() => expect(view.getByLabelText("Public selection")).toHaveTextContent(JSON.stringify(expected)));
});

it("reconciles refreshed public taxonomy without reviving another actor's retained draft", async () => {
  function Selection({ keys }: { keys?: readonly string[] }) {
    const selected = useConsultantEditorTags(keys);
    return <><input aria-label="Native selection" defaultValue="node, private-new" ref={selected.ref} onChange={selected.onChange} />
      <output aria-label="Public selection">{JSON.stringify(selected.tagIds ?? null)}</output></>;
  }
  const tree = (id: string, keys?: readonly string[]) => <HeaderAuthProvider initialUser={{ id, name: id }}><Selection keys={keys} /></HeaderAuthProvider>;
  const view = render(tree("actor-a", ["node"]));
  await waitFor(() => expect(view.getByLabelText("Public selection")).toHaveTextContent('["node"]'));
  view.rerender(tree("actor-a", []));
  expect(view.getByLabelText("Public selection")).toHaveTextContent("[]");
  view.rerender(tree("actor-a"));
  expect(view.getByLabelText("Public selection")).toHaveTextContent("null");
  view.rerender(tree("actor-b", ["node"]));
  expect(view.getByLabelText("Public selection")).toHaveTextContent("null");
  view.rerender(tree("actor-a", ["node"]));
  expect(view.getByLabelText("Public selection")).toHaveTextContent("null");
});

it.each(["en", "ru", "he"])("shows safe replay markers in the current %s live region, with no implicit request", async locale => {
  const env = setup(actor, "/" + locale + "/search?q=Cloudflare");
  const messages = locale === "ru" ? flatten(russianCommonValues) : locale === "he" ? flatten(hebrewCommonValues) : english;
  const submit = (question: string) => {
    fireEvent.change(panel().getByRole("textbox"), { target: { value: question } });
    fireEvent.click(panel().getByRole("button", { name: messages.consultantSend }));
  };
  // Match the normal 200 local fallback returned by the timeout path.
  env.transport.mockImplementationOnce(async (_url, init) => {
    const request = JSON.parse(String(init?.body)) as ConsultantRequest;
    return Response.json({ catalogVersion: CONSULTANT_CATALOG_VERSION, consultationId: request.consultationId,
      turnId: request.turnId, kind: "fallback", cards: [
        { feature: "search", labelKey: "searchHeading", instructionKey: "searchIntro", href: "/" + locale + "/search" },
        { feature: "help", labelKey: "helpSolutionsHeading", instructionKey: "helpSolutionsIntro", href: "/" + locale + "/categories/help-solutions" },
      ] });
  })
    .mockResolvedValueOnce(Response.json({ status: "in-progress" }, { status: 202 }))
    .mockResolvedValueOnce(Response.json({ status: "completed" }, { status: 202 }));
  fireEvent.click(await launcher());
  submit("First question");
  await waitFor(() => expect(panel().getByText(messages.consultantFallback)).toBeVisible());
  expect(env.transport).toHaveBeenCalledTimes(1);
  submit("Explicit second question");
  await waitFor(() => expect(panel().getByText(messages.consultantReplayInProgress)).toBeVisible());
  expect(panel().getByRole("status")).toHaveTextContent(messages.consultantReplayInProgress);
  expect(panel().queryByText(messages.consultantUnavailable)).not.toBeInTheDocument();
  expect(env.transport).toHaveBeenCalledTimes(2);
  submit("Explicit third question");
  await waitFor(() => expect(panel().getByText(messages.consultantReplayCompleted)).toBeVisible());
  expect(panel().getByRole("status")).toHaveTextContent(messages.consultantReplayCompleted);
  expect(panel().queryByText(messages.consultantReplayInProgress)).not.toBeInTheDocument();
  expect(panel().queryByText(messages.consultantUnavailable)).not.toBeInTheDocument();
  expect(env.transport).toHaveBeenCalledTimes(3);
  const turns = env.transport.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as ConsultantRequest);
  expect(new Set(turns.map(turn => turn.consultationId)).size).toBe(1);
  expect(new Set(turns.map(turn => turn.turnId)).size).toBe(3);
  expect(turns[2].continuation).toBeUndefined();
});

it("never publishes an old replay marker after the canonical session changes", async () => {
  const env = setup();
  let resolve!: (response: Response) => void;
  env.transport.mockImplementationOnce(() => new Promise<Response>(done => { resolve = done; }));
  fireEvent.click(await launcher());
  send("Old session question");
  const pending = env.transport.mock.calls[0][1];
  env.setIdentity(actor, "replacement-session");
  await act(async () => { await env.router.revalidate(); });
  expect(pending?.signal?.aborted).toBe(true);
  await act(async () => { resolve(Response.json({ status: "completed" }, { status: 202 })); });
  expect(document.body.textContent).not.toContain(english.consultantReplayCompleted);
  expect(document.body.textContent).not.toContain("Old session question");
  expect(env.transport).toHaveBeenCalledTimes(1);
});
