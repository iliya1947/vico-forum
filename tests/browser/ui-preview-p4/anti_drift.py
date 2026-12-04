"""One-off anti-drift experiment in an isolated, disposable checkout.

Only shared product files change in that checkout. Never commit or push the
experiment. Rebuild the unchanged preview and exercise the changed behavior.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import parse_qs, urlencode, urlsplit

from playwright.sync_api import expect, sync_playwright

from check import Acceptance
from host import artifact_host


def replace_once(path, old, new):
    text = path.read_text()
    assert text.count(old) == 1, (str(path), text.count(old))
    path.write_text(text.replace(old, new))


def run(repo, browser_path):
    with tempfile.TemporaryDirectory(prefix="vico-p4-drift-") as temp:
        checkout = Path(temp) / "checkout"
        subprocess.run(["git", "worktree", "add", "--detach", str(checkout), "HEAD"], cwd=repo, check=True)
        try:
            # Use the project's already installed dependencies, without a new
            # package platform or lockfile. CI installs them before this run.
            (checkout / "node_modules").symlink_to((repo / "node_modules").resolve(), target_is_directory=True)
            replace_once(checkout / "app/routes.ts",
                         '    route("*", "routes/not-found.ts"),',
                         '    route("p4-drift/:step?", "routes/p4-drift.tsx"),\n    route("*", "routes/not-found.ts"),')
            # Ordinary shared metadata, not a preview-specific meta implementation.
            with (checkout / "app/root.tsx").open("a") as root:
                root.write('\nexport const meta = () => [{ name: "p4-root-meta", content: "shared parent" }];\n')
            (checkout / "app/routes/p4-drift.tsx").write_text('''import { memo, useEffect } from "react";
import { Form, Link, isRouteErrorResponse, useActionData, useLoaderData, useLocation, useRouteError, type MetaFunction } from "react-router";
import { browserAddress } from "../browser-address";
export const meta: MetaFunction = ({ matches, loaderData, error }) => [
  ...matches.flatMap(match => match.meta),
  { title: error ? "P4 shared error metadata" : (loaderData as { title: string }).title },
];
export const middleware = [async ({ params }: { params: Record<string, string | undefined> }, next: () => Promise<Response>) => {
  if (params.step === "error") return new Response("Scheduled maintenance", { status: 503 });
  return next();
}];
export async function loader({ params }: { params: Record<string, string | undefined> }) {
  if (params.step === "b") {
    console.info("P4_DRIFT_PENDING", params.step);
    await new Promise(resolve => setTimeout(resolve, 500));
    console.info("P4_DRIFT_SETTLED", params.step);
  }
  if (params.step === "missing") throw new Response("Missing drift route", { status: 404 });
  return { message: "P4 ordinary route loader", step: params.step ?? "base", title: "P4 shared metadata" };
}
export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  return { result: "P4 ordinary route action " + form.get("proof") };
}
export default memo(function DriftRoute() {
  const loaded = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const location = useLocation();
  useEffect(() => {
    const address = browserAddress();
    const current = address.read();
    if (current.hash === "#p4-scrub") address.replace(current.pathname + current.search);
  }, [location]);
  return <main><h1>{loaded.message}</h1><p data-p4-step={loaded.step}>{loaded.step}</p>
    <Link to="../topics/p0-preview-topic">P4 relative return</Link>
    <Link to="/en/p4-drift/a#first">Step A</Link>
    <Link to="/en/p4-drift/b?delay=1#middle">Step B</Link>
    <Link to="/en/p4-drift/c#last">Step C</Link>
    <Link to="/en/p4-drift/error">Early middleware error</Link>
    <Link to="/en/p4-drift/missing">Loader error</Link>
    <Form method="post"><input name="proof" defaultValue="from actual form"/><button>Run P4 action</button></Form>
    {result && <p role="status">{result.result}</p>}</main>;
});
export function ErrorBoundary() {
  const error = useRouteError();
  return <main role="alert">{isRouteErrorResponse(error) ? error.status + " " + error.data : "Unexpected error"}</main>;
}
''')
            replace_once(checkout / "app/forum/topic-watch-control.tsx",
                         '<button type="submit" disabled={blocked} aria-pressed={isWatching}>',
                         '<button data-p4-shared-button="changed" type="submit" disabled={blocked} aria-pressed={isWatching}>')
            replace_once(checkout / "app/forum/topic-watch-control.tsx",
                         '{t(pending ? "topicWatchUpdating" : isWatching ? "topicUnwatch" : "topicWatch")}',
                         '{"P4 shared watch button"}')
            replace_once(checkout / "app/forum/views.tsx",
                         'className="topic-message-profile-link" to={forumProfilePath(locale, post.authorId)}',
                         'className="topic-message-profile-link" to={"/" + locale + "/p4-drift"}')
            replace_once(checkout / "app/forum/actions.server.ts",
                         '  if (watchIntent) {',
                         '  if (watchIntent) {\n    return data({ operation: "topicWatch", error: "forbidden" }, { status: 403 });')
            changed = subprocess.check_output(["git", "diff", "--name-only"], cwd=checkout, text=True).splitlines()
            assert sorted(changed) == sorted(["app/routes.ts", "app/root.tsx", "app/forum/topic-watch-control.tsx",
                                              "app/forum/views.tsx", "app/forum/actions.server.ts"]), changed
            # Product route added above is untracked; neither generated route
            # manifest/module list nor preview screens/adapters are edited.
            subprocess.run(["node", "node_modules/vite/bin/vite.js", "build", "--config",
                            "app/ui-preview/vite.config.ts"], cwd=checkout, check=True,
                           stdout=subprocess.DEVNULL)
            with artifact_host(checkout / "dist/ui-preview") as base, sync_playwright() as playwright:
                options = {"executable_path": browser_path} if browser_path else {"channel": "chrome"}
                browser = playwright.chromium.launch(**options, headless=True, args=["--no-sandbox"])
                try:
                    acceptance = Acceptance(browser, base)
                    page = acceptance.page
                    acceptance.open()
                    button = page.locator("button[data-p4-shared-button=changed]")
                    expect(button).to_be_visible()
                    expect(button).to_have_text("P4 shared watch button")
                    button.click()
                    expect(page.locator(".topic-watch-control [role=alert]")).to_be_visible()
                    assert "P0_ACTION_SERVER_RESULT routes/topic 403 forbidden" in acceptance.logs, acceptance.logs[-15:]
                    page.locator("a.topic-message-profile-link").first.click()
                    acceptance.path("/en/p4-drift")
                    expect(page.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    expect(page).to_have_title("P4 shared metadata")
                    expect(page.locator('meta[name="p4-root-meta"]').first).to_have_attribute("content", "shared parent")
                    page.get_by_role("button", name="Run P4 action").click()
                    expect(page.get_by_role("status")).to_have_text("P4 ordinary route action from actual form")
                    page.get_by_role("link", name="P4 relative return").click()
                    acceptance.path("/en/topics/p0-preview-topic")
                    expect(page.locator("main.topic-shell")).to_be_visible()
                    acceptance.open("/he/p4-drift", actor="guest", width=390)
                    expect(page.locator("html")).to_have_attribute("dir", "rtl")
                    expect(page.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    expect(page).to_have_title("P4 shared metadata")
                    page.reload(wait_until="domcontentloaded")
                    expect(page.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    expect(page).to_have_title("P4 shared metadata")
                    # A memo screen must never become a local HTTP resource.
                    assert page.evaluate("""async () => {
                      try { await fetch('/he/p4-drift'); return false; }
                      catch (error) { return String(error).includes('not a resource route'); }
                    }""")
                    for direction in ["back", "forward"]:
                        acceptance.open("/en/p4-drift/a#first")
                        page.get_by_role("link", name="Step B", exact=True).click()
                        expect(page.locator("[data-p4-step]")).to_have_text("b")
                        page.get_by_role("link", name="Step C", exact=True).click()
                        expect(page.locator("[data-p4-step]")).to_have_text("c")
                        with page.expect_console_message(predicate=lambda msg: msg.text == "P4_DRIFT_PENDING b"):
                            page.evaluate("history.back()")
                        with page.expect_console_message(predicate=lambda msg: msg.text == "P4_DRIFT_SETTLED b"):
                            page.evaluate("history." + direction + "()")
                        latest = "a#first" if direction == "back" else "c#last"
                        acceptance.path("/en/p4-drift/" + latest)
                        expect(page.locator("[data-p4-step]")).to_have_text(latest[0])
                        # Confirm the neighboring entry was not overwritten.
                        page.evaluate("history." + ("forward" if direction == "back" else "back") + "()")
                        expect(page.locator("[data-p4-step]")).to_have_text("b")
                        acceptance.path("/en/p4-drift/b?delay=1#middle")
                    acceptance.open("/en/p4-drift/a")
                    page.get_by_role("link", name="Early middleware error", exact=True).click()
                    acceptance.path("/en/p4-drift/error")
                    expect(page.get_by_role("alert")).to_have_text("503 Scheduled maintenance")
                    expect(page).to_have_title("P4 shared error metadata")
                    acceptance.open("/en/p4-drift/missing")
                    expect(page.get_by_role("alert")).to_have_text("404 Missing drift route")
                    expect(page).to_have_title("P4 shared error metadata")
                    page.reload(wait_until="domcontentloaded")
                    expect(page.get_by_role("alert")).to_have_text("404 Missing drift route")
                    expect(page).to_have_title("P4 shared error metadata")
                    acceptance.open("/en/p4-drift/a")
                    page.get_by_role("link", name="Loader error", exact=True).click()
                    expect(page.get_by_role("alert")).to_have_text("404 Missing drift route")
                    expect(page).to_have_title("P4 shared error metadata")
                    # Exercise the real controller with a shared address replacement,
                    # not an adapter-specific operation or a direct embedded entry.
                    canonical = "/en/p4-drift?view=sample"
                    page.goto(base + "?" + urlencode({"actor": "member", "scenario": "baseline",
                        "path": canonical + "#p4-scrub"}))
                    frame = page.frame_locator("iframe")
                    expect(frame.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    expect(page.get_by_label("Forum path", exact=True)).to_have_value(canonical)
                    page.wait_for_function("p => new URLSearchParams(location.search).get('path') === p", arg=canonical)
                    iframe = page.locator("iframe").element_handle().content_frame()
                    assert parse_qs(urlsplit(iframe.url).query)["path"] == [canonical]
                    share = page.get_by_role("link", name="Share current preview").get_attribute("href")
                    assert parse_qs(urlsplit(share).query)["path"] == [canonical]
                    frame.get_by_role("button", name="Run P4 action").click()
                    expect(frame.get_by_role("status")).to_have_text("P4 ordinary route action from actual form")
                    expect(page.get_by_label("Forum path", exact=True)).to_have_value(canonical)
                    page.goto(share)
                    expect(page.get_by_label("Forum path", exact=True)).to_have_value(canonical)
                    expect(frame.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    frame.get_by_role("link", name="Step A", exact=True).click()
                    expect(page.get_by_label("Forum path", exact=True)).to_have_value("/en/p4-drift/a#first")
                    acceptance.finish("shared-route-meta-middleware-overlapping-history-without-preview-edits")
                    acceptance.context.close()
                    print("P4_ANTI_DRIFT " + json.dumps({"changed_product_files": changed,
                          "new_route": "app/routes/p4-drift.tsx", "preview_edits": 0}), flush=True)
                finally:
                    browser.close()
        finally:
            subprocess.run(["git", "worktree", "remove", "--force", str(checkout)], cwd=repo, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--browser")
    args = parser.parse_args()
    repo = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
    run(repo, args.browser)
