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
import traceback
from pathlib import Path
from urllib.parse import quote, urlparse
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verified_fixture import signup_verified_session
from native_browser import native_chromium
from native_isolation import NativeContextIsolation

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
cases, page_errors, external, group_results = [], [], [], []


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
    return response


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
    # 401/409 are status-only in the UI client. Its immediate canonical
    # revalidation can discard that response body; check the exact error DTO
    # in a separate real request after verifying the observable UI outcome.
    data = response.json() if status == 200 else None
    assert len(response.request.headers.get("x-vico-consultant-session", "")) == 64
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


def error_contract(current, actor, status, code):
    # An independent synthetic request, not a retry of the UI turn.
    payload = {"consultationId": str(uuid4()), "turnId": str(uuid4()),
               "question": "Synthetic error contract probe", "page": {"kind": "none"}}
    response = current.request.post(base + "/en/consultant", headers={
        "Origin": base, "Content-Type": "application/json",
        "X-Vico-Consultant-Actor": quote(actor, safe="~!*'()"),
        "X-Vico-Consultant-Session": "0" * 64,
    }, data=payload)
    assert response.status == status
    assert response.json() == {"error": code}
    assert {"private", "no-store"} <= {x.strip() for x in response.headers["cache-control"].split(",")}
    assert response.headers["referrer-policy"] == "no-referrer"


def no_surface(page):
    expect(page.locator(".credential-page")).to_be_visible()
    expect(page.locator(".consultant-launcher, .consultant-launcher-space, .consultant-panel, .consultant-context-entry")).to_have_count(0)


def no_private_text(page, marker):
    assert marker not in page.locator("body").text_content()
    assert page.evaluate("""marker => !Array.from(document.querySelectorAll('input, textarea'))
        .some(element => element.value.includes(marker))""", marker)


def editor_canary(form, prefix):
    form.locator('input[name="title"]').fill("RAW-EDITOR-title-" + prefix)
    # Only explicitly selected public tag keys are allowed context. Raw
    # title/body stay local and keep the independent canary assertions.
    form.locator('input[name="tags"]').fill("u2-context-tag")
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
        def launch_browser(headless):
            return pw.chromium.launch(
                headless=headless,
                executable_path=os.environ.get("PLAYWRIGHT_EXECUTABLE") or None,
                channel=None if os.environ.get("PLAYWRIGHT_EXECUTABLE") else "chrome",
                args=["--no-sandbox"],
            )

        browser = launch_browser(headless=True)
        contexts = []
        native_guards = {}
        turns = []
        password = "Consultant-test-password-123456"

        def context(mobile=False, browser_instance=None):
            options = {"viewport": {"width": 390, "height": 844} if mobile else {"width": 1280, "height": 900},
                       "service_workers": "block",
                       "extra_http_headers": {"cf-connecting-ip": "192.0.2." + str(80 + len(contexts))}}
            if mobile:
                options.update(is_mobile=True, has_touch=True, device_scale_factor=1)
            if browser_instance is None:
                current = browser.new_context(**options)
            else:
                # CDP no_defaults applies only to the existing default context.
                # Observe app-origin isolation, not blanket context emptiness.
                assert not mobile and len(browser_instance.contexts) == 1
                current = browser_instance.contexts[0]
                native_guards[current] = NativeContextIsolation(current, base)
            contexts.append(current)
            current.route("**/*", lambda route: route.continue_()
                          if route.request.url.startswith(base + "/")
                          else (external.append(urlparse(route.request.url).hostname), route.abort())[-1])
            current.on("request", lambda req: turns.append(req.url) if is_turn(req) else None)
            if browser_instance is not None:
                native_guards[current].check_startup()
                current.set_extra_http_headers(options["extra_http_headers"])
            return current

        def new_page(current):
            page = current.new_page()
            page.on("pageerror", lambda error: page_errors.append(type(error).__name__))
            return page

        def account(label, mobile=False, browser_instance=None):
            current = context(mobile, browser_instance)
            email = uuid4().hex + "@consultant.test.invalid"
            response = signup_verified_session(sql, current.request, base, headers={"Origin": base},
                data={"name": label, "email": email, "password": password})
            return current, response.json()["user"]["id"], email

        def guest_en():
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

        def guest_localized(locale, title, sign_in, sign_up, gate):
            g = new_page(context())
            document(g, "/" + locale + "/search?q=Consultant")
            expect(launcher(g)).to_have_text(title)
            open_panel(g)
            expect(panel(g).get_by_text(gate)).to_be_visible()
            expect(question(g)).to_have_count(0)
            return_to = quote("/" + locale + "/search?q=Consultant", safe="")
            expect(panel(g).get_by_role("link", name=sign_in)).to_have_attribute(
                "href", "/" + locale + "/sign-in?returnTo=" + return_to)
            expect(panel(g).get_by_role("link", name=sign_up)).to_have_attribute(
                "href", "/" + locale + "/sign-up?returnTo=" + return_to)
            panel(g).get_by_role("link", name=sign_in).click()
            no_surface(g)
            for route in ("sign-in", "sign-up", "forgot-password", "reset-password", "verify-email", "resend-verification"):
                document(g, "/" + locale + "/" + route)
                no_surface(g)
                if route == "reset-password":
                    expect(g.locator('a[href*="/sign-in?returnTo="]')).to_have_count(1)
            assert not turns
            record("localized guest gate/credential isolation " + locale)

        def desktop_lifecycle():
            a, actor_a, _ = account("Consultant desktop")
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

        def context_entries():
            a, actor_a, _ = account("Consultant contexts")
            seed = rpc({"operation": "seed", "author": actor_a, "prefix": "consultant-" + uuid4().hex})
            topic, section = seed["topic"]["id"], seed["sectionId"]
            page = new_page(a)
            # Each real context entry uses a fresh document so no preceding turn can
            # accidentally contribute a continuation. No editor form is submitted.
            entries = [
                ("/en/search?q=Consultant", ".search-heading .consultant-context-entry",
                 {"kind": "search", "term": "Consultant"}),
                ("/en/topics/" + topic, ".consultant-context-entry", {"kind": "topic", "topicId": topic}),
                ("/en/categories/help-solutions", ".help-solutions-heading .consultant-context-entry",
                 {"kind": "category", "categoryId": "help-solutions"}),
                ("/en/sections/" + section, "#create-topic .consultant-context-entry",
                 {"kind": "editor", "destination": "section", "sectionId": section, "tagIds": ["u2-context-tag"]}),
                ("/en/categories/help-solutions", "#help-question-create-form .consultant-context-entry",
                 {"kind": "editor", "destination": "help", "tagIds": ["u2-context-tag"]}),
            ]
            sql("insert into forum_tags(key,name) values('u2-context-tag','U2 context tag') on conflict(key) do nothing")
            sql("insert into forum_topic_tags(topic_id,tag_key) values($1,'u2-context-tag') on conflict do nothing", [topic])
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

        def continuity_chain():
            a, actor_a, _ = account("Consultant continuity")
            seed = rpc({"operation": "seed", "author": actor_a, "prefix": "consultant-" + uuid4().hex})
            topic = seed["topic"]["id"]
            page = new_page(a)
            document(page, "/en/search?q=Consultant")
            open_panel(page, page.locator(".search-heading .consultant-context-entry"))
            first, _ = send(page, "Where are my bookmarks?", actor_a, {"kind": "search", "term": "Consultant"})
            question(page).fill("CONTINUITY-DRAFT")
            page.locator('.search-result-card[href="/en/topics/' + topic + '"]').click()
            expect(page).to_have_url(base + "/en/topics/" + topic)
            expect(question(page)).to_have_value("CONTINUITY-DRAFT")
            page.locator(".consultant-context-entry").click()
            expect(question(page)).to_have_value("CONTINUITY-DRAFT")
            second, data = send(page, "Where is Help?", actor_a, {"kind": "topic", "topicId": topic})
            assert second["consultationId"] == first["consultationId"]
            assert any(card["feature"] == "help" for card in data["cards"])
            panel(page).locator('a[href="/en/categories/help-solutions"]').click()
            expect(page).to_have_url(base + "/en/categories/help-solutions")
            expect(panel(page).get_by_text(first["question"], exact=True)).to_be_visible()
            question(page).fill("CONTINUITY-EDITOR-DRAFT")
            page.locator(".help-solutions-ask-toggle").click()
            page.locator("#help-question-create-form .consultant-context-entry").click()
            expect(question(page)).to_have_value("CONTINUITY-EDITOR-DRAFT")
            third, _ = send(page, "Where are my bookmarks?", actor_a, {"kind": "editor", "destination": "help", "tagIds": []})
            assert third["consultationId"] == first["consultationId"]
            question(page).fill("CONTINUITY-SETTINGS-DRAFT")
            page.locator(".auth-settings-link").click()
            expect(page).to_have_url(base + "/en/settings")
            expect(question(page)).to_have_value("CONTINUITY-SETTINGS-DRAFT")
            page.locator(".language-switcher select").select_option("he")
            expect(page).to_have_url(base + "/he/settings")
            expect(panel(page)).to_have_attribute("dir", "rtl")
            expect(question(page)).to_have_value("CONTINUITY-SETTINGS-DRAFT")
            expect(panel(page).get_by_text(second["question"], exact=True)).to_be_visible()
            fourth, _ = send(page, "איפה הסימניות שלי?", actor_a, {"kind": "none"}, locale="he")
            assert fourth["consultationId"] == first["consultationId"]
            assert len({first["turnId"], second["turnId"], third["turnId"], fourth["turnId"]}) == 4
            record("one consultation through Search, topic, Help, Editor, Settings and locale")

        def logout_local():
            a, actor_a, email_a = account("Consultant logout")
            page = new_page(a)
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

        def stale_409():
            a, actor_a, _ = account("Consultant actor A")
            _, actor_b, email_b = account("Consultant actor B")
            page = new_page(a)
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
            rejected, _ = send(page, "U2-STALE-DRAFT", actor_a, {"kind": "none"}, status=409)
            assert rejected["consultationId"] == before["consultationId"]
            # The decorative avatar contributes a visible initial to textContent,
            # but not to the link's accessible name. Also verify the actor's ID.
            expect(page.locator(".auth-user")).to_have_accessible_name("Consultant actor B")
            expect(page.locator(".auth-user")).to_have_attribute("href", "/en/users/" + quote(actor_b, safe=""))
            expect(question(page)).to_have_value("")
            no_private_text(page, "U2-STALE-")
            error_contract(a, actor_a, 409, "account-changed")
            fresh, _ = send(page, "Where are my bookmarks?", actor_b, {"kind": "none"})
            assert fresh["consultationId"] != before["consultationId"]
            record("live cross-account cookie change, canonical 409, fresh actor B consultation")

        def revoked_401():
            a, actor_a, _ = account("Consultant revoked")
            page = new_page(a)
            document(page, "/en/search")
            open_panel(page)
            send(page, "U2-REVOKED-PREVIOUS bookmarks", actor_a, {"kind": "none"})
            question(page).fill("U2-REVOKED-DRAFT")
            # Direct disposable DB session deletion models remote revocation; the
            # next turn must traverse real session lookup and return 401.
            revoked = sql("delete from session where user_id=$1 returning id", [actor_a])
            assert revoked, "No active fixture sessions to revoke"
            _, _ = send(page, "U2-REVOKED-QUESTION", actor_a, {"kind": "none"}, status=401)
            expect(panel(page).get_by_role("link", name="Sign in")).to_be_visible()
            expect(question(page)).to_have_count(0)
            no_private_text(page, "U2-REVOKED-")
            error_contract(a, actor_a, 401, "unauthenticated")
            page.close()
            record("DB session revoked, actual 401, consultation cleared")

        def prepare_auth_pair(current, popup=False):
            # Auth notification coverage uses Playwright's independently active
            # pages; no focus or visibility precondition is imposed on either page.
            page = new_page(current)
            document(page, "/en/search")
            features = "popup,width=900,height=800" if popup else ""
            with page.expect_popup() as captured:
                page.evaluate("features => void window.open('/en/search', '_blank', features)", features)
            other = captured.value
            other.on("pageerror", lambda error: page_errors.append(type(error).__name__))
            document(other, "/en/search")
            original_cdp, other_cdp = current.new_cdp_session(page), current.new_cdp_session(other)
            try:
                original_window = original_cdp.send("Browser.getWindowForTarget")["windowId"]
                other_window = other_cdp.send("Browser.getWindowForTarget")["windowId"]
                assert (original_window != other_window) == popup, "Unexpected Chromium tab/window topology"
            finally:
                original_cdp.detach()
                other_cdp.detach()
            return page, other


        def observe_refresh(page):
            # Passive evidence only. The probe receives the real production channel
            # message, listens for trusted browser lifecycle events, and observes DOM
            # gate transitions. It never sends a message or alters any app state.
            page.evaluate("""() => {
              const probe = {auth: 0, badAuth: 0, blur: 0, focus: 0, hidden: 0,
                visible: 0, untrusted: 0, gates: 0, unsafe: 0};
              window.__u2RefreshProbe = probe;
              const channel = new BroadcastChannel('vico-auth-session-changed-v1');
              channel.addEventListener('message', event => {
                if (event.isTrusted && event.data === 'changed') probe.auth++;
                else probe.badAuth++;
              });
              for (const type of ['blur', 'focus']) window.addEventListener(type, event => {
                if (event.isTrusted) probe[type]++;
                else probe.untrusted++;
              });
              document.addEventListener('visibilitychange', event => {
                if (event.isTrusted) probe[document.visibilityState === 'hidden' ? 'hidden' : 'visible']++;
                else probe.untrusted++;
              });
              const dialog = document.querySelector('dialog.consultant-panel');
              let previous = false;
              const observer = new MutationObserver(() => {
                const closed = !!dialog.querySelector('[data-consultant-refreshing]');
                if (closed && !previous) probe.gates++;
                if (closed && (dialog.querySelector('textarea, .consultant-question-form button[type=submit], .consultant-turns li, .consultant-cards') ||
                    dialog.textContent.includes('CROSS-PRIVATE-'))) probe.unsafe++;
                previous = closed;
              });
              observer.observe(dialog, {childList: true, subtree: true, attributes: true, characterData: true});
              window.addEventListener('pagehide', () => { channel.close(); observer.disconnect(); }, {once: true});
            }""")


        def refresh_probe(page):
            result = page.evaluate("window.__u2RefreshProbe")
            assert result["badAuth"] == 0 and result["untrusted"] == 0 and result["unsafe"] == 0
            return result


        def expect_auth_signal(page, messages, previous_gates):
            page.wait_for_function("count => window.__u2RefreshProbe.auth >= count", arg=messages)
            page.wait_for_function("count => window.__u2RefreshProbe.gates > count", arg=previous_gates)
            result = refresh_probe(page)
            assert result["auth"] == messages, "Unexpected number of native auth notifications"
            return result["gates"]


        def search_refresh(response):
            return (response.request.method == "GET" and response.url.startswith(base + "/")
                    and urlparse(response.url).path == "/en/search.data")


        def check_refresh(response, authenticated):
            assert response.status == 200, "Canonical search loader revalidation failed"
            if authenticated:
                cache = {value.strip() for value in response.headers.get("cache-control", "").split(",")}
                assert {"private", "no-store"} <= cache


        def send_with_binding(page, text, actor):
            with page.expect_request(is_turn) as captured:
                payload, data = send(page, text, actor, {"kind": "none"})
            binding = captured.value.headers["x-vico-consultant-session"]
            assert len(binding) == 64
            return payload, data, binding


        def prepare_native_page(current):
            guard = native_guards[current]
            page = guard.create_page()
            page.on("pageerror", lambda error: page_errors.append(type(error).__name__))
            page.set_viewport_size({"width": 1280, "height": 900})
            response = document(page, "/en/search")
            guard.observe_response(response)
            guard.check_app_page(page)
            cdp = current.new_cdp_session(page)
            window_id = cdp.send("Browser.getWindowForTarget")["windowId"]
            return page, cdp, window_id


        def private_gate(page):
            expect(panel(page).locator("[data-consultant-refreshing]")).to_be_visible()
            expect(question(page)).to_have_count(0)
            expect(send_button(page)).to_have_count(0)
            expect(panel(page).locator(".consultant-turns li, .consultant-cards")).to_have_count(0)


        def background_original(page, cdp, window_id):
            # Real native minimization under Openbox, not tab activation or a DOM shim.
            # Hidden documents can throttle animation frames; use interval polling.
            cdp.send("Browser.setWindowBounds", {"windowId": window_id, "bounds": {"windowState": "minimized"}})
            page.wait_for_function("window.__u2RefreshProbe.hidden > 0 && document.visibilityState === 'hidden'", polling=50)
            private_gate(page)
            result = refresh_probe(page)
            assert result["auth"] == 0 and result["gates"] > 0


        def return_to_original(page, cdp, window_id):
            assert page.evaluate("document.visibilityState === 'hidden'")
            private_gate(page)
            before = refresh_probe(page)
            assert before["auth"] == 0
            with page.expect_response(search_refresh) as captured:
                cdp.send("Browser.setWindowBounds", {"windowId": window_id, "bounds": {"windowState": "normal"}})
                page.wait_for_function("count => window.__u2RefreshProbe.visible > count && document.visibilityState === 'visible'",
                                       arg=before["visible"], polling=50)
            check_refresh(captured.value, authenticated=True)
            assert refresh_probe(page)["auth"] == 0

        def sign_out_other(other):
            other.get_by_role("button", name="Sign out", exact=True).click()
            expect(other.locator(".auth-user")).to_have_count(0)
            expect(other.locator("a.auth-sign-in")).to_be_visible()

        def sign_in_other(other, email, actor):
            other.locator("a.auth-sign-in").click()
            no_surface(other)
            other.locator('.credential-form input[name="email"]').fill(email)
            other.locator('.credential-form input[name="password"]').fill(password)
            other.locator('.credential-form button[type="submit"]').click()
            expect(other).to_have_url(base + "/en/search")
            expect(other.locator(".auth-user")).to_have_attribute("href", "/en/users/" + quote(actor, safe=""))

        def cross_context(mode):
            a, actor_a, email_a = account("Consultant cross-context A")
            actor_b, email_b = actor_a, email_a
            if mode == "switch":
                _, actor_b, email_b = account("Consultant cross-context B")
            page, other = prepare_auth_pair(a, popup=mode == "switch")
            open_panel(page)
            first, _, binding_a = send_with_binding(page, "CROSS-PRIVATE-QUESTION bookmarks", actor_a)
            question(page).fill("CROSS-PRIVATE-DRAFT")
            count = len(turns)
            observe_refresh(page)
            with page.expect_response(search_refresh) as captured:
                sign_out_other(other)
                gates = expect_auth_signal(page, 1, 0)
                expect(page.locator(".auth-user")).to_have_count(0)
                expect(panel(page).get_by_role("link", name="Sign in")).to_be_visible()
                expect(question(page)).to_have_count(0)
                expect(send_button(page)).to_have_count(0)
                no_private_text(page, "CROSS-PRIVATE-")
            check_refresh(captured.value, authenticated=False)
            assert len(turns) == count, "Auth refresh must not issue a Consultant turn"
            if mode != "logout":
                # Observe the actual second notification and canonical session, not
                # merely the guest gate produced by the first notification.
                with page.expect_response(search_refresh) as captured:
                    sign_in_other(other, email_b, actor_b)
                    expect_auth_signal(page, 2, gates)
                    expect(page.locator(".auth-user")).to_have_attribute("href", "/en/users/" + quote(actor_b, safe=""))
                    expect(question(page)).to_have_value("")
                    expect(panel(page).locator(".consultant-turns li, .consultant-cards")).to_have_count(0)
                    no_private_text(page, "CROSS-PRIVATE-")
                check_refresh(captured.value, authenticated=True)
                assert len(turns) == count, "Auth refresh must not issue a Consultant turn"
                next_turn, _, binding_b = send_with_binding(page, "Where are my bookmarks?", actor_b)
                assert next_turn["consultationId"] != first["consultationId"]
                assert binding_b != binding_a, "New native session must have a different binding"
            record("real shared-cookie auth notification, canonical refresh and no stale text or POST: " + mode)


        def same_session_return(native_browser):
            a, actor_a, _ = account("Consultant same active session", browser_instance=native_browser)
            page, cdp, window_id = prepare_native_page(a)
            open_panel(page)
            first, _, binding = send_with_binding(page, "CROSS-PRIVATE-QUESTION bookmarks", actor_a)
            question(page).fill("CROSS-PRIVATE-DRAFT")
            count = len(turns)
            native_guards[a].check_app_page(page)
            observe_refresh(page)
            background_original(page, cdp, window_id)
            no_private_text(page, "CROSS-PRIVATE-")
            return_to_original(page, cdp, window_id)
            expect(question(page)).to_have_value("CROSS-PRIVATE-DRAFT")
            expect(panel(page).get_by_text(first["question"], exact=True)).to_be_visible()
            expect(panel(page).locator(".consultant-cards")).to_have_count(0)
            assert len(turns) == count, "Lifecycle refresh must not issue a Consultant turn"
            native_guards[a].check_app_page(page)
            next_turn, _, next_binding = send_with_binding(page, "Where are my bookmarks?", actor_a)
            assert next_turn["consultationId"] == first["consultationId"]
            assert next_binding == binding
            cdp.detach()
            record("native OS hide/restore, same canonical binding and preserved consultation")


        def permission_downgrade(native_browser):
            a, actor_a, _ = account("Consultant temporary administrator", browser_instance=native_browser)
            sql("insert into authz_user_permission_overrides(user_id, permission_key, effect) "
                "values($1,'admin.history.read','allow')", [actor_a])
            page, cdp, window_id = prepare_native_page(a)
            open_panel(page)
            first, data, binding = send_with_binding(page, "Where is admin history?", actor_a)
            assert any(card["feature"] == "admin-history" for card in data["cards"])
            expect(panel(page).locator('a[href="/en/admin/history"]')).to_be_visible()
            question(page).fill("DOWNGRADE-DRAFT")
            count = len(turns)
            native_guards[a].check_app_page(page)
            observe_refresh(page)
            background_original(page, cdp, window_id)
            expect(panel(page).locator('a[href="/en/admin/history"]')).to_have_count(0)
            changed = sql("update authz_user_permission_overrides set effect='deny' "
                          "where user_id=$1 and permission_key='admin.history.read' returning effect", [actor_a])
            assert changed == [{"effect": "deny"}]
            private_gate(page)
            return_to_original(page, cdp, window_id)
            expect(question(page)).to_have_value("DOWNGRADE-DRAFT")
            expect(panel(page).get_by_text(first["question"], exact=True)).to_be_visible()
            expect(page.locator(".auth-admin-link")).to_have_count(0)
            expect(panel(page).locator('a[href="/en/admin/history"]')).to_have_count(0)
            assert len(turns) == count
            native_guards[a].check_app_page(page)
            second, data, next_binding = send_with_binding(page, "Where is admin history?", actor_a)
            assert second["consultationId"] == first["consultationId"]
            assert next_binding == binding
            assert all(card["feature"] != "admin-history" and not card["href"].startswith("/en/admin")
                       for card in data["cards"])
            cdp.detach()
            record("native OS hide/restore, same-session permission downgrade removes old cards before next turn")

        def mobile_rtl():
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

        def run_group(label, scenario, native_focus=False):
            start_contexts = len(contexts)
            start_errors, start_external = len(page_errors), len(external)
            turns.clear()
            errors = []
            native_context = None
            print("CONSULTANT_GROUP_START " + label, flush=True)
            try:
                # Keep ordinary scenarios on their existing headless browser.
                # Native Chrome startup/lifecycle failures remain group-local.
                if native_focus:
                    with native_chromium(pw) as native_browser:
                        native_context = native_browser.contexts[0]
                        scenario(native_browser)
                        guard = native_guards[native_context]
                        guard.check_app_page(guard.page)
                else:
                    scenario()
            except Exception as error:
                # Keep exact failing source locations, not response bodies,
                # session tokens or browser console/request dumps.
                sources = {Path(__file__).resolve(), Path(__file__).with_name("native_browser.py").resolve(),
                           Path(__file__).with_name("native_isolation.py").resolve()}
                frames = [f for f in traceback.extract_tb(error.__traceback__) if Path(f.filename).resolve() in sources]
                errors.append({"kind": type(error).__name__, "frames": [
                    {"file": Path(f.filename).name, "function": f.name, "line": f.lineno} for f in frames]})
            finally:
                for current in contexts[start_contexts:]:
                    # The native helper owns the default context and process.
                    if current is native_context:
                        continue
                    try:
                        current.close()
                    except Exception as error:
                        errors.append({"kind": "context-cleanup-" + type(error).__name__})
                guard = native_guards.pop(native_context, None)
                if guard is not None and guard.violations:
                    errors.append({"kind": "native-isolation", "reasons": sorted(guard.violations)})
                if len(page_errors) != start_errors:
                    errors.append({"kind": "page-error", "count": len(page_errors) - start_errors})
                if len(external) != start_external:
                    errors.append({"kind": "external-request", "count": len(external) - start_external})
                group_results.append({"group": label, "pass": not errors, "errors": errors})
                print("CONSULTANT_GROUP_RESULT " + json.dumps(group_results[-1]), flush=True)

        scenarios = [
            ("guest-en", guest_en),
            ("guest-ru", lambda: guest_localized("ru", "Консультант", "Войти", "Регистрация",
                "Войдите или зарегистрируйтесь, чтобы воспользоваться консультантом форума.")),
            ("guest-he", lambda: guest_localized("he", "יועץ", "כניסה", "הרשמה",
                "היכנסו או הירשמו כדי להשתמש ביועץ הפורום.")),
            ("desktop-lifecycle", desktop_lifecycle),
            ("context-entries", context_entries),
            ("continuity-chain", continuity_chain),
            ("logout-local", logout_local),
            ("stale-409", stale_409),
            ("revoked-401", revoked_401),
            ("cross-context-logout", lambda: cross_context("logout")),
            ("cross-context-switch", lambda: cross_context("switch")),
            ("cross-context-same-actor-relogin", lambda: cross_context("relogin")),
            ("cross-context-same-session", same_session_return, True),
            ("permission-downgrade", permission_downgrade, True),
            ("mobile-rtl-viewport", mobile_rtl),
        ]
        for scenario in scenarios:
            run_group(*scenario)
        browser.close()
        assert [result["group"] for result in group_results] == [scenario[0] for scenario in scenarios]
        failed = [result["group"] for result in group_results if not result["pass"]]
        assert not failed, "Independent Consultant acceptance failures: " + ", ".join(failed)
finally:
    fixture.stdin.close()
    try:
        fixture.wait(timeout=15)
    except subprocess.TimeoutExpired:
        fixture.kill()
        fixture.wait()
    (args.output / "results.json").write_text(json.dumps(
        {"cases": cases, "groups": group_results, "pageErrorCount": len(page_errors), "externalRequestCount": len(external),
         "viewportNote": "Chromium resized viewport, 200% desktop CSS reflow proxy, and real CDP 2x page scale; no physical OS keyboard."},
        ensure_ascii=False, indent=2,
    ))
