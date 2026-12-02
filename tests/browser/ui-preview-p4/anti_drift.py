"""One-off anti-drift experiment in an isolated, disposable checkout.

Only shared product files change in that checkout. Never commit or push the
experiment. Rebuild the unchanged preview and exercise the changed behavior.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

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
                         '    route("p4-drift", "routes/p4-drift.tsx"),\n    route("*", "routes/not-found.ts"),')
            (checkout / "app/routes/p4-drift.tsx").write_text('''import { Form, Link, useActionData, useLoaderData } from "react-router";
export function loader() { return { message: "P4 ordinary route loader" }; }
export async function action({ request }: { request: Request }) {
  const form = await request.formData();
  return { result: "P4 ordinary route action " + form.get("proof") };
}
export default function DriftRoute() {
  const loaded = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return <main><h1>{loaded.message}</h1><Link to="../topics/p0-preview-topic">P4 relative return</Link>
    <Form method="post"><input name="proof" defaultValue="from actual form"/><button>Run P4 action</button></Form>
    {result && <p role="status">{result.result}</p>}</main>;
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
                         '  if (intent === "setTopicWatch") {',
                         '  if (intent === "setTopicWatch") {\n    return data({ operation: "topicWatch", error: "forbidden" }, { status: 403 });')
            changed = subprocess.check_output(["git", "diff", "--name-only"], cwd=checkout, text=True).splitlines()
            assert sorted(changed) == sorted(["app/routes.ts", "app/forum/topic-watch-control.tsx",
                                              "app/forum/views.tsx", "app/forum/actions.server.ts"]), changed
            # Product route added above is untracked; neither generated route
            # manifest/module list nor preview screens/adapters are edited.
            subprocess.run(["node", "node_modules/vite/bin/vite.js", "build", "--config",
                            "app/ui-preview/p3/vite.config.ts"], cwd=checkout, check=True,
                           stdout=subprocess.DEVNULL)
            with artifact_host(checkout / "dist/ui-preview-p3") as base, sync_playwright() as playwright:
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
                    assert "P0_ACTION_SERVER_RESULT routes/topic 403 null" in acceptance.logs, acceptance.logs[-15:]
                    page.locator("a.topic-message-profile-link").first.click()
                    acceptance.path("/en/p4-drift")
                    expect(page.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    page.get_by_role("button", name="Run P4 action").click()
                    expect(page.get_by_role("status")).to_have_text("P4 ordinary route action from actual form")
                    page.get_by_role("link", name="P4 relative return").click()
                    acceptance.path("/en/topics/p0-preview-topic")
                    expect(page.locator("main.topic-shell")).to_be_visible()
                    acceptance.open("/he/p4-drift", actor="guest", width=390)
                    expect(page.locator("html")).to_have_attribute("dir", "rtl")
                    expect(page.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    page.reload(wait_until="domcontentloaded")
                    expect(page.get_by_role("heading", name="P4 ordinary route loader")).to_be_visible()
                    acceptance.finish("shared-button-link-handler-new-route-without-preview-edits")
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
