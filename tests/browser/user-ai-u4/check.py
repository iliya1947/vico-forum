"""U4 connected regression: real local Worker/PG and synthetic vectors only."""
import json
import os
from pathlib import Path
import select
import subprocess
import sys
from urllib.parse import quote, urlparse
from uuid import uuid4
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verified_fixture import signup_verified_session

base = "http://127.0.0.1:4242"
assert os.environ.get("CI") == "true"
database = urlparse(os.environ["DATABASE_URL"])
assert database.hostname in ("localhost", "127.0.0.1")
assert database.path == "/vico_user_ai_u4_browser_test"
root = Path(__file__).resolve().parents[3]
fixture = subprocess.Popen(
    ["node", "--import", "tsx", str(Path(__file__).with_name("pg.mjs"))],
    cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1,
)


def rpc(payload):
    fixture.stdin.write(json.dumps(payload) + "\n")
    fixture.stdin.flush()
    assert select.select([fixture.stdout], [], [], 60)[0], "U4 fixture timeout"
    response = json.loads(fixture.stdout.readline())
    assert "error" not in response, "U4 fixture operation failed"
    return response["result"]


def sql(query, params=None):
    return rpc({"operation": "sql", "sql": query, "params": params or []})


def related(request):
    return request.method == "POST" and urlparse(request.url).path.endswith("/search/related")


def ask(page, question):
    dialog = page.locator("dialog.consultant-panel")
    expect(dialog).to_be_visible()
    dialog.locator("textarea").fill(question)
    with page.expect_response(lambda response: response.request.method == "POST" and
                              urlparse(response.url).path.endswith("/consultant")) as observed:
        dialog.locator(".consultant-question-form button[type=submit]").click()
    response = observed.value
    assert response.status == 200
    assert "private" in response.headers.get("cache-control", "")
    data = response.json()
    expect(dialog.locator(".consultant-cards li")).to_have_count(len(data["cards"]))
    return data, json.loads(response.request.post_data)


try:
    assert select.select([fixture.stdout], [], [], 60)[0], "U4 fixture startup timeout"
    assert fixture.stdout.readline().strip() == "READY"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=["--no-sandbox"])
        external = []
        page_errors = []

        def make_context():
            ctx = browser.new_context(service_workers="block", viewport={"width": 1280, "height": 900})
            ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/")
                      else (external.append(urlparse(route.request.url).hostname), route.abort())[-1])
            return ctx

        signed = make_context()
        account = signup_verified_session(sql, signed.request, base, headers={"Origin": base},
            data={"name": "U4 fixture", "email": uuid4().hex + "@retrieval.test.invalid",
                  "password": "Retrieval-test-password-123456"})
        actor = account.json()["user"]["id"]
        seeded = rpc({"operation": "seed", "author": actor, "prefix": "u4-" + uuid4().hex})
        topics = seeded["topics"]
        links = {name: "/en/topics/" + topic["id"] for name, topic in topics.items()}

        guest = make_context()
        guest_calls = []
        guest.on("request", lambda request: guest_calls.append(request.url) if related(request) else None)
        g = guest.new_page()
        g.on("pageerror", lambda error: page_errors.append(type(error).__name__))
        g.goto(base + "/en/search?q=EPIPE")
        expect(g.locator('a[href="' + links["exact"] + '"]').first).to_be_visible()
        expect(g.locator('a[href="' + links["related"] + '"]')).to_have_count(0)
        g.wait_for_load_state("networkidle")
        assert not guest_calls
        guest.close()

        page = signed.new_page()
        page.on("pageerror", lambda error: page_errors.append(type(error).__name__))
        calls = []
        page.on("request", lambda request: calls.append(json.loads(request.post_data)) if related(request) else None)

        def search(term):
            with page.expect_response(lambda response: related(response.request)) as observed:
                page.goto(base + "/en/search?q=" + quote(term))
            response = observed.value
            assert response.status == 200
            assert "private" in response.headers.get("cache-control", "")
            assert "no-store" in response.headers.get("cache-control", "")
            assert json.loads(response.request.post_data) == {"query": term}
            return response.json()["cards"]

        # Native SSR does not expose semantic hits; hydration enhances it.
        html = signed.request.get(base + "/en/search?q=EPIPE").text()
        assert links["exact"] in html and links["related"] not in html
        cards = search("EPIPE")
        assert {card["id"] for card in cards} == {topics["related"]["id"], topics["help"]["id"]}
        assert all(card["reasonKey"] == "retrievalMatchSemantic" for card in cards)
        assert next(card for card in cards if card["id"] == topics["related"]["id"])["hasBestAnswer"] is True
        expect(page.locator('a[href="' + links["related"] + '"]').filter(has_text="Best answer")).to_be_visible()
        expect(page.locator('a[href="' + links["related"] + '"]').first).to_be_visible()
        expect(page.locator('a[href="' + links["exact"] + '"]').first).to_be_visible()
        before = len(calls)
        page.locator('input[name="q"]').fill("not submitted")
        expect(page.locator('a[href="' + links["related"] + '"]')).to_have_count(0)
        page.wait_for_load_state("networkidle")
        assert len(calls) == before
        for term in ("обрыв потока", "צינור שבור"):
            cards = search(term)
            assert {card["id"] for card in cards} == {topics[key]["id"] for key in ("exact", "related", "help")}
        assert search("fixture outage") == []
        assert search("EPIPE")
        page.locator(".search-heading .consultant-context-entry").click()
        data, payload = ask(page, "Find a topic about EPIPE")
        assert 1 <= len(data["cards"]) <= 3
        assert data["cards"][0]["href"] == links["exact"]
        assert data["moreHref"] == "/en/search?q=EPIPE"
        assert payload["page"] == {"kind": "search", "term": "EPIPE"}
        data, _ = ask(page, "Find more")
        assert data["moreHref"] == "/en/search?q=EPIPE"
        for question in ("Is there already a topic about EPIPE?", "Есть уже тема про EPIPE?", "יש כבר נושא על EPIPE?"):
            data, _ = ask(page, question)
            assert any(card["href"] == links["exact"] for card in data["cards"])
        data, _ = ask(page, "Find a topic about UNMATCHED_R2_778899")
        assert data["notice"] == "no-match" and data["cards"][0]["href"] == "/en/categories/help-solutions"
        data, _ = ask(page, "Какой раздел подходит для моего вопроса?")
        assert data["notice"] == "clarify" and data["clarification"] == "placement"
        data, payload = ask(page, "U4 retrieval acceptance section")
        assert payload["continuation"]["clarifyIntent"] == "placement"
        assert data["cards"][0]["href"] == "/en/sections/" + seeded["sectionId"]


        page.goto(base + "/en/categories/help-solutions")
        page.locator(".help-solutions-ask-toggle").click()
        form = page.locator("#help-question-create-form")
        form.locator('input[name="title"]').fill("EPIPE")
        form.locator(".help-similar-check").click()
        result = form.locator(".help-similar-results")
        expect(result.locator('a[href="' + links["help"] + '"]')).to_be_visible()
        expect(result.locator('a[href="' + links["related"] + '"]')).to_have_count(0)
        form.locator('input[name="title"]').fill("private unsent draft canary")
        expect(result.locator('a[href="' + links["help"] + '"]')).to_have_count(0)
        form.locator(".consultant-context-entry").click()
        data, payload = ask(page, "Suggest a title for EPIPE")
        assert any(card["labelKey"] == "retrievalSuggestedTitle" for card in data["cards"])
        assert "private unsent draft canary" not in json.dumps(payload)
        expect(form.locator('input[name="title"]')).to_have_value("private unsent draft canary")
        data, _ = ask(page, "Suggest tags for EPIPE")
        assert any(card["labelKey"] == "retrievalSuggestedTag" for card in data["cards"])
        data, _ = ask(page, "Which section for EPIPE")
        assert any(card["labelKey"] == "retrievalSuggestedSection" for card in data["cards"])
        # Keep a failed local attachment selection in each real editor; no file
        # data or metadata may become Consultant context. Native upload itself
        # is outside this retrieval fixture.
        page.route("**/api/attachments", lambda route: route.fulfill(status=503, body="Unavailable"))
        # Real native Help and Section entries forward only bounded selected tags.
        # The next opening through the floating launcher must also use changed tags.
        for destination, path, form_id, tag_id in (
            ("help", "/en/categories/help-solutions", "#help-question-create-form", "#help-question-tags"),
            ("section", "/en/sections/" + seeded["sectionId"], "#create-topic", "#create-topic-tags"),
        ):
            page.goto(base + path)
            if destination == "help":
                page.locator(".help-solutions-ask-toggle").click()
            editor = page.locator(form_id)
            editor.locator('input[name="title"]').fill("PRIVATE_R2_DRAFT_TITLE")
            visual = editor.locator('[contenteditable="true"]').first
            if visual.count() and visual.is_visible():
                visual.fill("PRIVATE_R2_DRAFT_BODY")
            else:
                editor.locator("textarea").first.fill("PRIVATE_R2_DRAFT_BODY")
            editor.locator('input[type="file"]').set_input_files({"name": "PRIVATE_R3_ATTACHMENT_FILENAME.txt",
                "mimeType": "text/plain", "buffer": b"PRIVATE_R3_ATTACHMENT_BYTES"})
            expect(editor.locator(".markdown-editor-attachment-list")).to_contain_text("PRIVATE_R3_ATTACHMENT_FILENAME.txt")
            editor.locator(tag_id).fill("NODE, node, PRIVATE_R3_DRAFT_TAG, hidden_r3_only_tag")
            editor.locator(".consultant-context-entry").click()
            data, payload = ask(page, "Suggest tags for EPIPE")
            assert payload["page"]["tagIds"] == ["node"]
            suggested = [card["resourceLabel"] for card in data["cards"] if card["labelKey"] == "retrievalSuggestedTag"]
            assert "node" not in suggested and "streams" in suggested
            assert not any(canary in json.dumps(payload).lower() for canary in ("private_r2_draft_title", "private_r2_draft_body", "private_r3_draft_tag", "hidden_r3_only_tag", "private_r3_attachment_filename", "private_r3_attachment_bytes"))
            page.keyboard.press("Escape")
            editor.locator(tag_id).fill("streams")
            page.locator("button.consultant-launcher").click()
            data, payload = ask(page, "Suggest tags for EPIPE")
            assert payload["page"]["tagIds"] == ["streams"]
            suggested = [card["resourceLabel"] for card in data["cards"] if card["labelKey"] == "retrievalSuggestedTag"]
            assert "streams" not in suggested and "node" in suggested
            assert not any(canary in json.dumps(payload).lower() for canary in ("private_r2_draft_title", "private_r2_draft_body", "private_r3_draft_tag", "hidden_r3_only_tag", "private_r3_attachment_filename", "private_r3_attachment_bytes"))
            page.keyboard.press("Escape")
            # A native-valid ten-tag selection exceeds only the AI hint cap.
            editor.locator(tag_id).fill(", ".join("selected" + str(i) for i in range(10)))
            page.locator("button.consultant-launcher").click()
            data, payload = ask(page, "Suggest tags for EPIPE")
            assert "tagIds" not in payload["page"]
            assert not any(card["labelKey"] == "retrievalSuggestedTag" for card in data["cards"])
            page.keyboard.press("Escape")

        # Nonempty categories remain browse intermediaries. Empty categories
        # lead to existing Help; follow the actual native creation/read-only UI.
        for create in (True, False):
            if create:
                sql("delete from authz_user_permission_overrides where user_id=$1 and permission_key='forum.topic.create'", [actor])
            else:
                sql("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.topic.create','deny')", [actor])
            for category in seeded["categories"]:
                page.goto(base + "/en/")
                page.locator("button.consultant-launcher").click()
                data, _ = ask(page, "Find a topic about " + category["name"])
                card = data["cards"][0]
                if category["count"]:
                    assert data["notice"] == "no-match-read"
                    assert card["labelKey"] == "categoryLabel"
                    assert card["instructionKey"] == "consultantCategoryBrowse"
                    assert card["href"] == "/en/categories/" + category["id"]
                else:
                    assert data["notice"] == ("no-match" if create else "no-match-read")
                    assert card["labelKey"] == "helpSolutionsHeading"
                    assert card["instructionKey"] == ("consultantPlacement" if create else "helpSolutionsIntro")
                    assert card["href"] == "/en/categories/help-solutions"
                page.locator('dialog.consultant-panel a[href="' + card["href"] + '"]').click()
                expect(page).to_have_url(base + card["href"])
                if category["count"]:
                    expect(page.locator("#create-topic, #help-question-create-form")).to_have_count(0)
                    for i in range(category["count"]):
                        expect(page.locator('a[href="/en/sections/' + category["id"] + '-child-' + str(i) + '"]').first).to_be_visible()
                elif create:
                    page.locator(".help-solutions-ask-toggle").click()
                    expect(page.locator("#help-question-create-form")).to_be_visible()
                else:
                    expect(page.locator(".help-solutions-ask-toggle, #help-question-create-form")).to_have_count(0)
        sql("delete from authz_user_permission_overrides where user_id=$1 and permission_key='forum.topic.create'", [actor])

        assert not external, "Unexpected browser egress"
        assert not page_errors, page_errors
        browser.close()
        print("PASS: U4 connected retrieval surfaces")
finally:
    fixture.stdin.close()
    fixture.wait(timeout=10)
