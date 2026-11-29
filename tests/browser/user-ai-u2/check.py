"""U2 acceptance: actual Chromium, built local Worker, native auth, disposable PG17.

A resized viewport models the space left by a keyboard; CDP page scale checks the
real visualViewport at 2x. Neither is a physical mobile keyboard/OS test.
"""
import argparse
import json
import os
import select
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote, urlparse
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verified_fixture import signup_verified_session

parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://127.0.0.1:4242")
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()
base = args.url.rstrip("/")
database = urlparse(os.environ["DATABASE_URL"])
assert os.environ.get("CI") == "true"
assert urlparse(base).hostname in ("localhost", "127.0.0.1")
assert database.hostname in ("localhost", "127.0.0.1")
assert database.path == "/vico_consultant_browser_test"
repo = Path(__file__).resolve().parents[3]
args.output.mkdir(parents=True, exist_ok=True)
fixture = subprocess.Popen(
    [shutil.which("node"), "--import", "tsx", str(Path(__file__).with_name("pg.mjs"))],
    cwd=repo, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1,
)
cases, page_errors, external = [], [], []


def rpc(payload):
    fixture.stdin.write(json.dumps(payload) + "\n")
    fixture.stdin.flush()
    assert select.select([fixture.stdout], [], [], 60)[0], "Consultant fixture timeout"
    response = json.loads(fixture.stdout.readline())
    assert "error" not in response, "Consultant fixture operation failed"
    return response["result"]


def sql(statement, params=None):
    return rpc({"operation": "sql", "sql": statement, "params": params or []})


def record(label):
    cases.append(label)
    print("CONSULTANT_CONNECTED " + label, flush=True)


def is_turn(request):
    return request.method == "POST" and urlparse(request.url).path.endswith("/consultant")


def panel(page):
    return page.locator("dialog.consultant-panel")


def launcher(page):
    return page.locator("button.consultant-launcher")


def question(page):
    return panel(page).locator("textarea")


def send_button(page):
    return panel(page).locator(".consultant-question-form button[type=submit]")


def document(page, path):
    response = page.goto(base + path, wait_until="networkidle")
    assert response and response.status == 200, ("document", path, response.status if response else None)


def open_panel(page, trigger=None):
    trigger = launcher(page) if trigger is None else trigger
    trigger.click()
    expect(panel(page)).to_have_count(1)
    expect(panel(page)).to_have_attribute("open", "")
    expect(panel(page)).to_be_visible()
    expect(trigger).to_have_attribute("aria-expanded", "true")


def close_panel(page):
    page.keyboard.press("Escape")
    expect(panel(page)).not_to_be_visible()
    expect(launcher(page)).to_have_attribute("aria-expanded", "false")


def send(page, text, expected_actor, context, status=200, locale="en"):
    question(page).fill(text)
    expect(send_button(page)).to_be_enabled()
    with page.expect_response(lambda response: is_turn(response.request)) as captured:
        send_button(page).click()
    response = captured.value
    assert response.status == status, ("Consultant status", response.status, status)
    assert urlparse(response.url).path == "/" + locale + "/consultant"
    cache = {value.strip() for value in response.headers.get("cache-control", "").split(",")}
    assert {"private", "no-store"} <= cache
    assert response.headers.get("referrer-policy") == "no-referrer"
    assert response.request.headers.get("x-vico-consultant-actor") == quote(expected_actor, safe="~!*'()")
    payload = response.request.post_data_json
    assert set(payload) <= {"consultationId", "turnId", "question", "page", "continuation"}
    assert payload["question"] == text and payload["page"] == context
    assert len(response.request.post_data.encode("utf-8")) <= 8192
    assert "RAW-EDITOR-" not in response.request.post_data
    data = response.json()
    if status == 200:
        assert data["consultationId"] == payload["consultationId"] and data["turnId"] == payload["turnId"]
        assert data["kind"] in ("navigation", "fallback") and 1 <= len(data["cards"]) <= 3
        for card in data["cards"]:
            assert card["href"].startswith("/" + locale + "/") or card["href"] == "/" + locale
        expect(panel(page).locator(".consultant-cards li")).to_have_count(len(data["cards"]))
        # The focused Send must not leave the keyboard outside the panel when
        # its native disabled state changes; do not focus it from the fixture.
        expect(question(page)).to_be_focused()
    return payload, data


def no_surface(page):
    expect(page.locator(".credential-page")).to_be_visible()
    expect(page.locator(".consultant-launcher, .consultant-launcher-space, .consultant-panel, .consultant-context-entry")).to_have_count(0)


def no_private_text(page, marker):
    assert marker not in page.locator("body").text_content()
    assert page.evaluate("""marker => !Array.from(document.querySelectorAll('input, textarea'))
        .some(element => element.value.includes(marker))""", marker)


def editor_canary(form, prefix):
    form.locator('input[name="title"]').fill("RAW-EDITOR-title-" + prefix)
    form.locator('input[name="tags"]').fill("RAW-EDITOR-tags-" + prefix)
    editor = form.locator(".markdown-editor")
    if editor.get_attribute("data-authoring") == "simple":
        editor.get_by_role("button", name="Advanced", exact=True).click()
    expect(editor).to_have_attribute("data-authoring", "advanced")
    editor.locator("textarea").fill("RAW-EDITOR-body-" + prefix)
    expect(editor.locator('input[type="hidden"][name="body"]')).to_have_value("RAW-EDITOR-body-" + prefix)


def controls_in_visual_viewport(page):
    # Test both actionable controls, not just the outer dialog bounding box.
    page.wait_for_function("""() => {
      const vv = window.visualViewport, panel = document.querySelector('.consultant-panel');
      if (!vv || !panel || !panel.matches(':modal')) return false;
      const inside = el => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 &&
          rect.left >= vv.offsetLeft - 2 && rect.right <= vv.offsetLeft + vv.width + 2 &&
          rect.top >= vv.offsetTop - 2 && rect.bottom <= vv.offsetTop + vv.height + 2;
      };
      return inside(panel.querySelector('textarea')) &&
        inside(panel.querySelector('.consultant-question-form button[type=submit]'));
    }""")
    # Playwright trial clicks check that the controls receive pointer events,
    # without submitting or changing the consultation.
    question(page).click(trial=True)
    send_button(page).click(trial=True)


try:
    assert select.select([fixture.stdout], [], [], 60)[0], "Consultant fixture startup timeout"
    assert fixture.stdout.readline().strip() == "READY", "Consultant fixture unavailable"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            executable_path=os.environ.get("PLAYWRIGHT_EXECUTABLE") or None,
            channel=None if os.environ.get("PLAYWRIGHT_EXECUTABLE") else "chrome",
            args=["--no-sandbox"],
        )
        contexts = []
        turns = []
        password = "Consultant-test-password-123456"

        def context(mobile=False):
            options = {"viewport": {"width": 390, "height": 844} if mobile else {"width": 1280, "height": 900},
                       "service_workers": "block",
                       "extra_http_headers": {"cf-connecting-ip": "192.0.2." + str(80 + len(contexts))}}
            if mobile:
                options.update(is_mobile=True, has_touch=True, device_scale_factor=1)
            current = browser.new_context(**options)
            contexts.append(current)
            current.route("**/*", lambda route: route.continue_()
                          if route.request.url.startswith(base + "/")
                          else (external.append(urlparse(route.request.url).hostname), route.abort())[-1])
            current.on("request", lambda req: turns.append(req.url) if is_turn(req) else None)
            return current

        def new_page(current):
            page = current.new_page()
            page.on("pageerror", lambda error: page_errors.append(type(error).__name__))
            return page

        def account(label, mobile=False):
            current = context(mobile)
            email = uuid4().hex + "@consultant.test.invalid"
            response = signup_verified_session(sql, current.request, base, headers={"Origin": base},
                data={"name": label, "email": email, "password": password})
            return current, response.json()["user"]["id"], email

        a, actor_a, email_a = account("Consultant actor A")
        _, actor_b, email_b = account("Consultant actor B")
        seed = rpc({"operation": "seed", "author": actor_a, "prefix": "consultant-" + uuid4().hex})
        topic = seed["topic"]["id"]
        section = seed["sectionId"]
        guest = context()
        g = new_page(guest)

        document(g, "/en/search?q=Consultant")
        expect(launcher(g)).to_have_text("Consultant")
        expect(panel(g).locator('a[href*="/sign-in?returnTo="]')).to_have_count(0)
        open_panel(g)
        expect(question(g)).to_have_count(0)
        expect(panel(g).get_by_text("Sign in or register to use the forum consultant.")).to_be_visible()
        expect(panel(g).get_by_role("link", name="Sign in")).to_have_attribute(
            "href", "/en/sign-in?returnTo=%2Fen%2Fsearch%3Fq%3DConsultant")
        expect(panel(g).get_by_role("link", name="Sign up")).to_have_attribute(
            "href", "/en/sign-up?returnTo=%2Fen%2Fsearch%3Fq%3DConsultant")
        panel(g).get_by_role("link", name="Sign in").click()
        expect(g).to_have_url(base + "/en/sign-in?returnTo=%2Fen%2Fsearch%3Fq%3DConsultant")
        no_surface(g)
        for route in ("sign-in", "sign-up", "forgot-password", "reset-password", "verify-email", "resend-verification"):
            document(g, "/en/" + route)
            no_surface(g)
            if route == "reset-password":
                expect(g.locator('a[href*="/sign-in?returnTo="]')).to_have_count(1)
        # Same framework route identities, not just the canonical lowercase URL.
        document(g, "/he/RESET-PASSWORD/")
        no_surface(g)
        expect(g.locator('a[href*="/sign-in?returnTo="]')).to_have_count(1)
        document(g, "/ru/search")
        expect(launcher(g)).to_have_text("Консультант")
        assert turns == [], "Opening/closing/navigation by a guest must never submit a turn"
        g.close()
        record("guest gate, native return links, CSR/SSR exclusion of all six credential routes, RU/HE aliases, zero turns")

        page = new_page(a)
        document(page, "/en/search?q=Consultant")
        open_panel(page)
        assert panel(page).evaluate("el => !el.matches(':modal')")
        expect(question(page)).to_be_focused()
        assert turns == []
        first, data = send(page, "Where are my bookmarks?", actor_a, {"kind": "none"})
        expect(panel(page).get_by_role("link", name="Bookmarks")).to_have_attribute("href", "/en/bookmarks")
        assert data["cards"][0]["feature"] == "bookmarks"
        question(page).fill("U2-UNSENT-DRAFT")
        close_panel(page)
        expect(launcher(page)).to_be_focused()
        open_panel(page)
        expect(question(page)).to_have_value("U2-UNSENT-DRAFT")
        expect(panel(page).get_by_text(first["question"], exact=True)).to_be_visible()
        expect(panel(page).get_by_role("link", name="Bookmarks")).to_be_visible()
        assert len(turns) == 1
        # Real Router links preserve the shell. Desktop remains nonmodal.
        page.locator('.site-primary-nav a[href="/en/tags"]').click()
        expect(page).to_have_url(base + "/en/tags")
        expect(question(page)).to_have_value("U2-UNSENT-DRAFT")
        expect(panel(page).locator(".consultant-cards")).to_have_count(0)
        page.locator(".language-switcher select").select_option("he")
        expect(page).to_have_url(base + "/he/tags")
        expect(page.locator("html")).to_have_attribute("dir", "rtl")
        expect(panel(page)).to_have_attribute("dir", "rtl")
        expect(question(page)).to_have_value("U2-UNSENT-DRAFT")
        expect(panel(page).get_by_text(first["question"], exact=True)).to_be_visible()
        second, _ = send(page, "איפה הסימניות שלי?", actor_a, {"kind": "none"}, locale="he")
        assert first["consultationId"] == second["consultationId"]
        assert first["turnId"] != second["turnId"]
        expect(panel(page).get_by_role("link", name="סימניות")).to_have_attribute("href", "/he/bookmarks")
        panel(page).get_by_role("button", name="סיום", exact=True).click()
        expect(panel(page)).not_to_be_visible()
        open_panel(page)
        expect(question(page)).to_have_value("")
        expect(panel(page).locator(".consultant-turns li")).to_have_count(0)
        third, _ = send(page, "איפה הסימניות שלי?", actor_a, {"kind": "none"}, locale="he")
        assert third["consultationId"] != first["consultationId"]
        assert page.evaluate("""() => ![localStorage, sessionStorage].some(store =>
          Object.entries(store).some(([key,value]) =>
            (key+value).includes('U2-UNSENT-DRAFT') || (key+value).includes('Where are my bookmarks?')))""")
        close_panel(page)
        fresh_tab = new_page(a)
        document(fresh_tab, "/en/search")
        open_panel(fresh_tab)
        expect(question(fresh_tab)).to_have_value("")
        expect(panel(fresh_tab).locator(".consultant-turns li")).to_have_count(0)
        new_tab_turn, _ = send(fresh_tab, "Where are my bookmarks?", actor_a, {"kind": "none"})
        assert new_tab_turn["consultationId"] != third["consultationId"]
        fresh_tab.close()
        page.reload(wait_until="networkidle")
        open_panel(page)
        expect(question(page)).to_have_value("")
        expect(panel(page).locator(".consultant-turns li")).to_have_count(0)
        question(page).fill("U2-REFLOW-DRAFT")
        # Effective CSS viewport of a 1280x900 window at 200% desktop zoom.
        # This is a layout reflow proxy, in addition to real mobile CDP scale.
        page.set_viewport_size({"width": 640, "height": 450})
        expect(panel(page)).to_have_attribute("aria-modal", "true")
        controls_in_visual_viewport(page)
        expect(question(page)).to_have_value("U2-REFLOW-DRAFT")
        page.set_viewport_size({"width": 1280, "height": 900})
        expect(panel(page)).not_to_have_attribute("aria-modal", "true")
        assert panel(page).evaluate("el => !el.matches(':modal')")
        expect(question(page)).to_have_value("U2-REFLOW-DRAFT")
        question(page).focus()
        close_panel(page)
        record("signed-in desktop, Close/Finish, route/locale continuity, new tab/reload reset, responsive reflow and focus")

        # Each real context entry uses a fresh document so no preceding turn can
        # accidentally contribute a continuation. No editor form is submitted.
        entries = [
            ("/en/search?q=Consultant", ".search-heading .consultant-context-entry",
             {"kind": "search", "term": "Consultant"}),
            ("/en/topics/" + topic, ".consultant-context-entry", {"kind": "topic", "topicId": topic}),
            ("/en/categories/help-solutions", ".help-solutions-heading .consultant-context-entry",
             {"kind": "category", "categoryId": "help-solutions"}),
            ("/en/sections/" + section, "#create-topic .consultant-context-entry",
             {"kind": "editor", "destination": "section", "sectionId": section}),
            ("/en/categories/help-solutions", "#help-question-create-form .consultant-context-entry",
             {"kind": "editor", "destination": "help"}),
        ]
        original_topics = sql("select count(*)::int as count from forum_topics")
        for path, selector, hint in entries:
            document(page, path)
            count = len(turns)
            form = None
            if hint["kind"] == "editor":
                if hint["destination"] == "help":
                    page.locator(".help-solutions-ask-toggle").click()
                    form = page.locator("#help-question-create-form")
                else:
                    form = page.locator("#create-topic")
                expect(form).to_be_visible()
                editor_canary(form, hint["destination"])
            trigger = page.locator(selector)
            expect(trigger).to_have_count(1)
            open_panel(page, trigger)
            assert len(turns) == count, "A context entry must not submit on opening"
            payload, _ = send(page, "Where are my bookmarks?", actor_a, hint)
            assert "continuation" not in payload and len(turns) == count + 1
            close_panel(page)
            expect(trigger).to_be_focused()
            if form is not None:
                expect(form.locator('input[name="title"]')).to_have_value("RAW-EDITOR-title-" + hint["destination"])
                expect(form.locator('input[type="hidden"][name="body"]')).to_have_value("RAW-EDITOR-body-" + hint["destination"])
        assert sql("select count(*)::int as count from forum_topics") == original_topics
        record("all five real context entries, exact typed POST, editor title/body/tags untouched, no publication")

        document(page, "/en/search")
        open_panel(page)
        send(page, "U2-LOGOUT-QUESTION bookmarks", actor_a, {"kind": "none"})
        question(page).fill("U2-LOGOUT-DRAFT")
        page.get_by_role("button", name="Sign out", exact=True).click()
        expect(panel(page).get_by_role("link", name="Sign in")).to_be_visible()
        expect(question(page)).to_have_count(0)
        no_private_text(page, "U2-LOGOUT-")
        panel(page).get_by_role("link", name="Sign in").click()
        no_surface(page)
        page.locator('.credential-form input[name="email"]').fill(email_a)
        page.locator('.credential-form input[name="password"]').fill(password)
        page.locator('.credential-form button[type="submit"]').click()
        expect(page).to_have_url(base + "/en/search")
        open_panel(page)
        expect(question(page)).to_have_value("")
        expect(panel(page).locator(".consultant-turns li")).to_have_count(0)
        no_private_text(page, "U2-LOGOUT-")
        close_panel(page)
        record("real sign-out, guest gate, native credential sign-in, no prior consultation")

        # Keep a live document for actor A while native API requests change the
        # browser context's cookies to B. No page navigation or mocked response.
        document(page, "/en/search")
        open_panel(page)
        before, _ = send(page, "U2-STALE-QUESTION bookmarks", actor_a, {"kind": "none"})
        question(page).fill("U2-STALE-DRAFT")
        out = a.request.post(base + "/api/auth/sign-out", headers={"Origin": base}, data={})
        assert out.status == 200
        switched = a.request.post(base + "/api/auth/sign-in/email", headers={"Origin": base},
                                  data={"email": email_b, "password": password})
        assert switched.status == 200 and switched.json()["user"]["id"] == actor_b
        rejected, error = send(page, "U2-STALE-DRAFT", actor_a, {"kind": "none"}, status=409)
        assert rejected["consultationId"] == before["consultationId"] and error == {"error": "account-changed"}
        # The decorative avatar contributes a visible initial to textContent,
        # but not to the link's accessible name. Also verify the actor's ID.
        expect(page.locator(".auth-user")).to_have_accessible_name("Consultant actor B")
        expect(page.locator(".auth-user")).to_have_attribute("href", "/en/users/" + quote(actor_b, safe=""))
        expect(question(page)).to_have_value("")
        no_private_text(page, "U2-STALE-")
        fresh, _ = send(page, "Where are my bookmarks?", actor_b, {"kind": "none"})
        assert fresh["consultationId"] != before["consultationId"]
        record("live cross-account cookie change, canonical 409, fresh actor B consultation")

        # Direct disposable DB session deletion models remote revocation; the
        # next turn must traverse real session lookup and return 401.
        revoked = sql("delete from session where user_id=$1 returning id", [actor_b])
        assert revoked, "No active B sessions to revoke"
        _, error = send(page, "U2-REVOKED-QUESTION", actor_b, {"kind": "none"}, status=401)
        assert error == {"error": "unauthenticated"}
        expect(panel(page).get_by_role("link", name="Sign in")).to_be_visible()
        expect(question(page)).to_have_count(0)
        no_private_text(page, "U2-REVOKED-")
        page.close()
        record("DB session revoked, actual 401, consultation cleared")

        mobile, mobile_actor, _ = account("Consultant mobile", mobile=True)
        m = new_page(mobile)
        document(m, "/he/search")
        expect(m.locator("html")).to_have_attribute("dir", "rtl")
        expect(launcher(m)).to_have_text("יועץ")
        box = launcher(m).bounding_box()
        assert box and 0 <= 390 - box["x"] - box["width"] <= 32, "RTL launcher not at physical right"
        open_panel(m)
        expect(panel(m)).to_have_attribute("aria-modal", "true")
        assert panel(m).evaluate("el => el.matches(':modal')")
        expect(question(m)).to_be_focused()
        question(m).fill("איפה הסימניות שלי?")
        # Actual native inertness and keyboard tab order; no JS focus shim.
        m.locator(".site-search").evaluate("el => el.focus()")
        expect(question(m)).to_be_focused()
        visited = set()
        for _ in range(8):
            m.keyboard.press("Tab")
            focus = m.evaluate("""() => {
              const current = document.activeElement, dialog = document.querySelector('.consultant-panel');
              return dialog.contains(current) ? current.tagName + ':' + current.textContent
                : current === document.body ? 'BROWSER' : 'BACKGROUND';
            }""")
            assert focus != "BACKGROUND", "Native modal let focus escape to page content"
            if focus != "BROWSER":
                visited.add(focus)
        assert len(visited) >= 2
        controls_in_visual_viewport(m)
        m.screenshot(path=str(args.output / "he-native-modal.png"))
        m.set_viewport_size({"width": 390, "height": 340})
        m.wait_for_function("visualViewport.height <= 340")
        controls_in_visual_viewport(m)
        m.screenshot(path=str(args.output / "he-keyboard-sized-viewport.png"))
        m.set_viewport_size({"width": 390, "height": 844})
        cdp = mobile.new_cdp_session(m)
        cdp.send("Emulation.setPageScaleFactor", {"pageScaleFactor": 2})
        m.wait_for_function("visualViewport.scale >= 1.99 && visualViewport.width < innerWidth")
        controls_in_visual_viewport(m)
        m.screenshot(path=str(args.output / "he-page-scale-2x.png"))
        cdp.send("Emulation.setPageScaleFactor", {"pageScaleFactor": 1})
        m.wait_for_function("visualViewport.scale <= 1.01")
        controls_in_visual_viewport(m)
        question(m).focus()
        close_panel(m)
        expect(launcher(m)).to_be_focused()
        open_panel(m)
        expect(question(m)).to_have_value("איפה הסימניות שלי?")
        send(m, "איפה הסימניות שלי?", mobile_actor, {"kind": "none"}, locale="he")
        expect(panel(m).get_by_role("link", name="סימניות")).to_have_attribute("href", "/he/bookmarks")
        record("RTL native modal, background inert, Tab/Escape/focus, reduced height and real CDP 2x visual viewport")
        assert not page_errors, "Uncaught browser error(s)"
        assert not external, "Unexpected external browser request(s)"
        browser.close()
finally:
    fixture.stdin.close()
    try:
        fixture.wait(timeout=15)
    except subprocess.TimeoutExpired:
        fixture.kill()
        fixture.wait()
    (args.output / "results.json").write_text(json.dumps(
        {"cases": cases, "pageErrorCount": len(page_errors), "externalRequestCount": len(external),
         "viewportNote": "Chromium resized viewport, 200% desktop CSS reflow proxy, and real CDP 2x page scale; no physical OS keyboard."},
        ensure_ascii=False, indent=2,
    ))
