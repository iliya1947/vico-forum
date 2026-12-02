"""U5: built production Worker composition, real PG17/pgvector/Better Auth,
real public repositories and durable admission. Only inference is substituted.
No trace, raw payload, cookie or credential artifacts.
"""
import hashlib
import json
import os
from pathlib import Path
import select
import subprocess
import sys
import time
from urllib.parse import quote, urlparse
from uuid import uuid4
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verified_fixture import signup_verified_session

base = "http://127.0.0.1:4242"
assert os.environ.get("CI") == "true"
database = urlparse(os.environ["DATABASE_URL"])
assert database.hostname in ("localhost", "127.0.0.1")
assert database.path == "/vico_user_ai_u5_browser_test"
root = Path(__file__).resolve().parents[3]
fixture = subprocess.Popen(
    ["node", "--import", "tsx", str(Path(__file__).with_name("pg.mjs"))],
    cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1,
)
answer_text = "OAuth redirect URI matching prevents callback errors."
generation = "@cf/google/gemma-4-26b-a4b-it"
embedding = "@cf/google/embeddinggemma-2"
profile_canary = "PRIVATE_PROFILE_U5_CANARY"
draft_canary = "PRIVATE_UNSENT_EDITOR_BODY_U5_CANARY"


def rpc(payload):
    fixture.stdin.write(json.dumps(payload) + "\n")
    fixture.stdin.flush()
    assert select.select([fixture.stdout], [], [], 60)[0], "U5 fixture timeout"
    response = json.loads(fixture.stdout.readline())
    assert "error" not in response, "U5 disposable fixture operation failed"
    return response["result"]


def sql(query, params=None):
    return rpc({"operation": "sql", "sql": query, "params": params or []})


def poll(page, read, description, timeout=10):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        value = read()
        if value:
            return value
        # Sync Playwright dispatches our route handlers only while its event
        # loop runs. A blocking sleep can strand the very fetch being polled.
        page.wait_for_timeout(20)
    raise AssertionError(description)


def control(case, mode="valid"):
    sql("insert into u5_fixture_controls(case_id,mode) values($1,$2)", [case, mode])


def calls(case):
    return sql("select model,payload,returned_at from u5_fixture_inference where case_id=$1 order by id", [case])


def counts():
    return sql("""select
      (select count(*)::int from u5_fixture_inference) as inference,
      (select count(*)::int from workers_ai_budget) as accounts,
      (select count(*)::int from workers_ai_attempts) as attempts,
      (select coalesce(sum(calls),0)::int from workers_ai_budget) as calls,
      (select coalesce(sum(turns),0)::int from workers_ai_budget) as turns""")[0]


def request_body(topic=None, question="What is this topic about?", page=None, consultation=None):
    return {"consultationId": consultation or str(uuid4()), "turnId": str(uuid4()),
            "question": question, "page": page if page is not None else {"kind": "topic", "topicId": topic["id"]}}


def assert_answer(data, topic):
    answer = data.get("answer")
    assert answer and answer["text"] == answer_text, "Grounded model text missing"
    assert data["kind"] == "navigation"
    expected = ["/en/topics/" + topic["id"], "/en/topics/" + topic["id"] + "#post-" + topic["postId"]]
    assert [source["href"] for source in answer["sources"]] == expected, "Citations must be constructed by the server"
    assert all(source["label"] == topic["title"] for source in answer["sources"])


def assert_fallback(data):
    assert "answer" not in data, "Untrusted/stale model text published"
    assert data["cards"], "Ordinary local navigation fallback missing"


def assert_private(response):
    assert "private" in response.headers.get("cache-control", "")
    assert "no-store" in response.headers.get("cache-control", "")


def submit_consultant(page, question):
    # Observe only bounded phases of the actual native submit. Never dump
    # request headers, body, URL params, console text or the panel contents.
    phases = []
    def mark(phase):
        if len(phases) < 24:
            phases.append(phase)

    def is_turn(request):
        return request.method == "POST" and request.url == base + "/en/consultant"

    def dispatched(request):
        if is_turn(request):
            mark("request-dispatched")

    def failed(request):
        if is_turn(request):
            mark("request-aborted" if request.failure == "net::ERR_ABORTED" else "request-failed")

    def responded(response):
        if is_turn(response.request):
            mark("response-" + str(response.status))

    page.on("request", dispatched)
    page.on("requestfailed", failed)
    page.on("response", responded)
    try:
        dialog = page.locator("dialog.consultant-panel")
        expect(dialog).to_have_attribute("open", "")
        expect(dialog).to_be_visible()
        expect(dialog.locator(".consultant-context-note")).to_be_visible()
        mark("panel-context-ready")
        field = dialog.locator("textarea")
        expect(field).to_be_editable()
        field.fill(question)
        mark("draft-entered")
        button = dialog.locator(".consultant-question-form button[type=submit]")
        expect(button).to_be_enabled()
        mark("send-enabled")
        with page.expect_response(lambda response: is_turn(response.request)) as observed:
            mark("click-start")
            try:
                button.click()
            except Exception:
                mark("click-failed")
                raise
            mark("click-returned")
        return observed.value
    except Exception:
        try:
            snapshot = page.evaluate("""() => ({
                focused: document.hasFocus(),
                visible: document.visibilityState === "visible",
                refreshing: !!document.querySelector("[data-consultant-refreshing]"),
                form: !!document.querySelector(".consultant-question-form"),
                enabled: !!document.querySelector(".consultant-question-form button[type=submit]:enabled")
            })""")
        except Exception:
            snapshot = {"snapshotUnavailable": True}
        print("U5_UI_PHASE " + json.dumps({"phases": phases, "state": snapshot}), flush=True)
        raise AssertionError("U5 Consultant submit did not return; see bounded phase summary") from None
    finally:
        page.remove_listener("request", dispatched)
        page.remove_listener("requestfailed", failed)
        page.remove_listener("response", responded)


try:
    assert select.select([fixture.stdout], [], [], 60)[0], "U5 fixture startup timeout"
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
        email = uuid4().hex + "@private-profile-u5.test.invalid"
        password = "U5-private-credential-canary-123456"
        login = signup_verified_session(sql, signed.request, base, headers={"Origin": base},
            data={"name": profile_canary, "email": email, "password": password})
        actor = login.json()["user"]["id"]
        moderator = "u5-fixture-moderator"
        sql('insert into "user"(id,name,email) values($1,$2,$3)', [moderator, "Moderator", "moderator@u5.test.invalid"])
        sql("insert into authz_user_roles(user_id,role_id) values($1,'builtin-moderator')", [moderator])
        sessions = sql('select id,token from "session" where user_id=$1', [actor])
        assert len(sessions) == 1
        session = sessions[0]
        binding = hashlib.sha256(json.dumps(["vico-consultant-session-v1", actor, session["id"]],
            ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
        seeded = rpc({"operation": "seed", "author": actor, "prefix": "u5-" + uuid4().hex})
        topics = seeded["topics"]
        link = lambda name: "/en/topics/" + topics[name]["id"]

        def headers(case="default", config="valid"):
            return {"Origin": base, "Content-Type": "application/json",
                    "X-Vico-Consultant-Actor": quote(actor, safe=""), "X-Vico-Consultant-Session": binding,
                    "X-U5-Fixture-Case": case, "X-U5-Fixture-Config": config}

        def post(body, case="default", config="valid", expected=200):
            response = signed.request.post(base + "/en/consultant", headers=headers(case, config), data=body)
            assert response.status == expected, ("unexpected consultant HTTP status", response.status, expected)
            assert_private(response)
            return response.json()

        # Real guest, signed-in GET/SSR and disabled/invalid production config.
        empty = counts()
        assert empty == {"inference": 0, "accounts": 0, "attempts": 0, "calls": 0, "turns": 0}
        guest = make_context()
        g = guest.new_page()
        g.on("pageerror", lambda error: page_errors.append(type(error).__name__))
        guest_calls = []
        guest.on("request", lambda req: guest_calls.append(1) if req.method == "POST" and
                 urlparse(req.url).path.endswith("/search/related") else None)
        g.goto(base + "/en/search?q=VICOEXACTMARKER")
        expect(g.locator('a[href="' + link("main") + '"]').first).to_be_visible()
        g.wait_for_load_state("networkidle")
        assert not guest_calls
        denied = guest.request.post(base + "/en/consultant", headers={"Origin": base}, data=request_body(topics["main"]))
        assert denied.status == 401
        guest.close()
        assert signed.request.get(base + "/en/consultant").status == 405
        assert signed.request.get(base + link("main")).status == 200
        ssr = signed.request.get(base + "/en/search?q=VICOEXACTMARKER")
        assert ssr.status == 200 and link("main") in ssr.text()
        for config in ("off", "missing-policy", "invalid-policy", "missing-approval", "bad-approval",
                       "missing-identity", "equal-keys", "consultant-off"):
            result = post(request_body(topics["main"]), config=config, expected=503 if config == "consultant-off" else 200)
            if config != "consultant-off":
                assert_fallback(result)
        for config in ("off", "invalid-policy", "missing-identity"):
            disabled_page = signed.new_page()
            disabled_page.set_extra_http_headers({"X-U5-Fixture-Config": config})
            related_posts = []
            disabled_page.on("request", lambda req: related_posts.append(1) if req.method == "POST" and
                             urlparse(req.url).path.endswith("/search/related") else None)
            disabled_page.goto(base + "/en/search?q=VICOEXACTMARKER")
            expect(disabled_page.locator('a[href="' + link("main") + '"]').first).to_be_visible()
            disabled_page.wait_for_load_state("networkidle")
            assert not related_posts, "Disabled or invalid configuration advertised Search inference"
            disabled_page.close()
        assert counts() == empty, "Guest/GET/off/invalid configuration made admission or inference calls"

        # Seed current vectors through the production index, provider and
        # accounting store (not direct fake ready rows in the derived index).
        ids = [topic["id"] for topic in topics.values()]
        assert set(rpc({"operation": "index", "ids": ids})) == set(ids)
        assert len(calls("index")) == len(ids) and all(row["model"] == embedding for row in calls("index"))
        assert counts()["calls"] == len(ids)

        # Current-topic explanation through the actual browser panel.
        page = signed.new_page()
        page.on("pageerror", lambda error: page_errors.append(type(error).__name__))
        control("ui-grounded")
        page.set_extra_http_headers({"X-U5-Fixture-Case": "ui-grounded"})
        # Match the accepted U2 document readiness boundary before opening
        # the panel. Do not bypass its real focus/session refresh lifecycle.
        page.bring_to_front()
        document = page.goto(base + link("main"), wait_until="networkidle")
        assert document and document.status == 200
        page.wait_for_function('document.visibilityState === "visible" && document.hasFocus()')
        page.locator(".consultant-context-entry").first.click()
        dialog = page.locator("dialog.consultant-panel")
        response = submit_consultant(page, "What is this topic about?")
        assert response.status == 200
        assert_private(response)
        assert_answer(response.json(), topics["main"])
        expect(dialog.locator(".consultant-result").get_by_text(answer_text, exact=True)).to_be_visible()
        expect(dialog.locator('a[href="' + link("main") + '#post-' + topics["main"]["postId"] + '"]')).to_be_visible()
        assert len(calls("ui-grounded")) == 1
        payload = calls("ui-grounded")[0]["payload"]
        assert calls("ui-grounded")[0]["model"] == generation
        assert payload["stream"] is False and payload["store"] is False and payload["max_completion_tokens"] == 240
        assert "tools" not in payload and "tool_choice" not in payload
        assert set(json.loads(payload["messages"][1]["content"])) == {"locale", "question", "evidence"}
        assert all(set(item) == {"id", "text"} for item in json.loads(payload["messages"][1]["content"])["evidence"])
        page.goto(base + link("main"))

        # Valid config must advertise the Search POST affordance on a signed-in
        # GET without itself reserving anything. Real pgvector results enrich
        # the exact native lexical hit rather than replacing it.
        control("ui-search")
        page.set_extra_http_headers({"X-U5-Fixture-Case": "ui-search"})
        with page.expect_response(lambda response: response.request.method == "POST" and
                                  urlparse(response.url).path.endswith("/search/related")) as observed:
            page.goto(base + "/en/search?q=VICOEXACTMARKER")
        response = observed.value
        assert response.status == 200
        assert_private(response)
        related = response.json()["cards"]
        assert topics["related"]["id"] in [card["id"] for card in related]
        expect(page.locator('a[href="' + link("main") + '"]').first).to_be_visible()
        expect(page.locator('a[href="' + link("related") + '"]').first).to_be_visible()
        assert len(calls("ui-search")) == 1
        assert calls("ui-search")[0]["payload"] == {"input": ["task: search result | query: VICOEXACTMARKER"],
                                                    "dimensions": 256, "encoding_format": "float"}
        page.set_extra_http_headers({})
        page.goto(base + link("main"))

        for mode in ("bad-source", "bad-url", "malformed", "throw"):
            control(mode, mode)
            data = post(request_body(topics["main"]), mode)
            assert_fallback(data)
            assert "untrusted.invalid" not in json.dumps(data)
            assert len(calls(mode)) == 1, "Invalid output must not cause retry"

        # Actual browser fetches pause only the physical inference promise;
        # mutations occur after its captured input and before release.
        def start(body, case, config="valid", endpoint="/en/consultant"):
            request_headers = headers(case, config)
            request_headers.pop("Origin")
            page.evaluate("""({endpoint, body, headers}) => {
              window.u5Pending = fetch(endpoint, {method:"POST",credentials:"same-origin",
                headers,body:JSON.stringify(body)}).then(async r => ({status:r.status,body:await r.json()}));
            }""", {"endpoint": endpoint, "body": body, "headers": request_headers})
            poll(page, lambda: calls(case), "Physical mock call not reached")

        def finish(expected=200):
            response = page.evaluate("() => window.u5Pending")
            assert response["status"] == expected, ("unexpected paused HTTP status", response["status"], expected)
            return response["body"]

        def release(case, quick=False):
            sql("update u5_fixture_controls set released=true where case_id=$1", [case])
            poll(page, lambda: [row for row in calls(case) if row["returned_at"] is not None], "Physical mock call did not settle")
            if quick:
                assert sql("""select extract(epoch from returned_at-started_at)*1000 < 1000 as timely
                              from u5_fixture_inference where case_id=$1""", [case]) == [{"timely": True}], \
                    "Mutation scenario missed the inference deadline"

        # Positive pause control prevents a broken/missing gate from turning
        # every hide/edit/session test into a vacuous timeout success.
        control("pause-control", "pause")
        start(request_body(topics["main"]), "pause-control")
        release("pause-control", quick=True)
        assert_answer(finish(), topics["main"])

        for operation in ("hide", "edit"):
            case = operation + "-race"
            control(case, "pause")
            # Establish the exact same source is eligible before mutation.
            baseline = post(request_body(topics[operation]))
            assert_answer(baseline, topics[operation])
            start(request_body(topics[operation]), case)
            rpc({"operation": operation, "topic": topics[operation], "author": actor, "moderator": moderator})
            release(case, quick=True)
            assert_fallback(finish())
            assert len(calls(case)) == 1
            if operation == "hide":
                assert sql("select is_hidden from forum_topics where id=$1", [topics[operation]["id"]]) == [{"is_hidden": True}]
            else:
                row = sql("select current_revision_id from forum_posts where id=$1", [topics[operation]["postId"]])[0]
                assert row["current_revision_id"] != topics[operation]["bodyRevisionId"]

        before = counts()
        assert_fallback(post(request_body(topics["hide"])))
        assert counts() == before, "Already hidden evidence reached admission/inference"

        # Explicit Editor request, then authoritative permission revoke during
        # its admitted query. The prior cached disclosure must not win.
        editor_page = {"kind": "editor", "destination": "section", "sectionId": seeded["sectionId"], "tagIds": []}
        control("editor-before")
        editable = request_body(question="Suggest tags for OAuth", page=editor_page)
        assert any(card["labelKey"] == "retrievalSuggestedTag" for card in post(editable, "editor-before")["cards"])
        assert len(calls("editor-before")) == 1
        control("editor-revoke", "pause")
        start(request_body(question="Suggest tags for OAuth", page=editor_page), "editor-revoke")
        sql("insert into authz_user_permission_overrides(user_id,permission_key,effect) values($1,'forum.topic.create','deny')", [actor])
        release("editor-revoke", quick=True)
        assert not any(card["labelKey"].startswith("retrievalSuggested") for card in finish()["cards"])
        sql("delete from authz_user_permission_overrides where user_id=$1 and permission_key='forum.topic.create'", [actor])

        # U5-F01/F02: physical generation remains unresolved beyond the UX
        # timeout. A new credential must not mint a second turn/replay key.
        control("timeout", "pause")
        consultation = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        first = request_body(topics["main"], consultation=consultation)
        first["turnId"] = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
        start(first, "timeout")
        assert_fallback(finish())
        assert len(calls("timeout")) == 1 and calls("timeout")[0]["returned_at"] is None
        unknown = sql("""select purpose,finish_requested_at,completed_at
                         from workers_ai_attempts where completed_at is null order by purpose""")
        assert [row["purpose"] for row in unknown] == ["generation", "turn"]
        assert unknown[1]["finish_requested_at"] is not None
        before = counts()
        next_turn = request_body(topics["main"], consultation=consultation)
        next_turn["turnId"] = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
        assert post(next_turn, config="rotated", expected=202) == {"status": "in-progress"}
        assert post(first, config="rotated", expected=202) == {"status": "in-progress"}
        # UUID hex case is a presentation alias, never a fresh turn namespace.
        alias_first = {**first, "consultationId": consultation.upper(), "turnId": first["turnId"].upper()}
        alias_next = {**next_turn, "consultationId": consultation.upper(), "turnId": next_turn["turnId"].upper()}
        assert post(alias_first, config="rotated", expected=202) == {"status": "in-progress"}
        assert post(alias_next, config="rotated", expected=202) == {"status": "in-progress"}
        local_replay = {**first, "question": "Where are my bookmarks?", "page": {"kind": "none"}}
        assert post(local_replay, config="rotated", expected=202) == {"status": "in-progress"}
        assert post({**local_replay, "turnId": str(uuid4())}, config="rotated", expected=202) == {"status": "in-progress"}
        assert counts() == before, "Rotation or a changed intent bypassed the pending turn gate"
        release("timeout")
        poll(page, lambda: not sql("select 1 from workers_ai_attempts where completed_at is null"), "Unknown turn was not closed after actual settlement")
        assert post(first, config="rotated", expected=202) == {"status": "completed"}
        assert post(alias_first, config="rotated", expected=202) == {"status": "completed"}
        assert post(local_replay, config="rotated", expected=202) == {"status": "completed"}
        assert counts() == before
        control("resumed")
        assert_answer(post(next_turn, "resumed", "rotated"), topics["main"])
        assert len(calls("resumed")) == 1 and counts()["calls"] == before["calls"] + 1
        before = counts()
        assert_fallback(post(request_body(topics["main"]), config="wrong-identity"))
        assert counts() == before, "Unreconciled identity key replacement admitted a new namespace"
        assert_fallback(post(request_body(topics["main"]), config="rotated-quota"))
        assert counts()["calls"] == before["calls"] and counts()["inference"] == before["inference"]
        assert len(sql("select distinct account_key,identity_key_proof from workers_ai_budget")) == 1

        # Direct retrieval timeout: no fabricated related hits, native lexical
        # remains visible. The background direct-turn bookkeeping is kept alive.
        control("search-timeout", "pause")
        page.set_extra_http_headers({"X-U5-Fixture-Case": "search-timeout"})
        with page.expect_response(lambda response: response.request.method == "POST" and
                                  urlparse(response.url).path.endswith("/search/related")) as observed:
            page.goto(base + "/en/search?q=VICOTIMEOUTMARKER")
        response = observed.value
        assert response.status == 200 and response.json()["cards"] == []
        expect(page.locator('a[href="' + link("main") + '"]').first).to_be_visible()
        assert len(calls("search-timeout")) == 1 and calls("search-timeout")[0]["returned_at"] is None
        poll(page, lambda: sql("select 1 from workers_ai_attempts where purpose='turn' and completed_at is null and finish_requested_at is not null"),
             "Direct retrieval request-finish was lost after outer deadline")
        before = counts()
        blocked = signed.request.post(base + "/en/search/related", headers=headers(config="rotated"), data={"query": "VICOTIMEOUTMARKER"})
        assert blocked.status == 200 and blocked.json()["cards"] == []
        assert counts() == before
        control("search-independent")
        independent = signed.request.post(base + "/en/search/related",
                                          headers=headers("search-independent", "rotated"), data={"query": "OAuth"})
        assert independent.status == 200
        assert len(calls("search-independent")) == 1
        assert counts()["calls"] == before["calls"] + 1
        assert calls("search-timeout")[0]["returned_at"] is None
        # Search and Help deliberately share the same normalized embedding
        # identity, not one actor-wide busy state. Use the real Help action
        # with the same request/session correlation as the interactive form.
        def help_lookup(title, case):
            form_headers = headers(case, "rotated")
            form_headers.pop("Content-Type")
            return signed.request.post(base + "/en/categories/help-solutions", headers=form_headers, form={
                "intent": "checkSimilarHelpQuestions", "title": title, "body": "", "tags": "",
                "editorActorId": actor, "retrievalRequestId": str(uuid4()),
                "retrievalSessionBinding": binding,
            })

        before_cross = counts()
        control("help-cross-same")
        same_help = help_lookup(" VICOTIMEOUTMARKER ", "help-cross-same")
        assert same_help.status == 200, "Same-query Help must retain its native fallback"
        assert not calls("help-cross-same") and counts() == before_cross
        assert calls("search-timeout")[0]["returned_at"] is None

        # A different Help title must reach inference while the original Search
        # query remains unresolved. Keep it physically pending to test reverse
        # dedupe (Help -> Search) without a wall-clock minute-boundary race.
        cross_query = "U5HELPCROSSSURFACEMARKER"
        control("help-cross-independent", "pause")
        other_help = help_lookup(cross_query, "help-cross-independent")
        assert other_help.status == 200
        captured_help = calls("help-cross-independent")
        assert len(captured_help) == 1 and captured_help[0]["model"] == embedding
        assert captured_help[0]["payload"]["input"] == ["task: search result | query: " + cross_query]
        assert captured_help[0]["returned_at"] is None
        assert calls("search-timeout")[0]["returned_at"] is None
        after_cross = counts()
        assert after_cross["calls"] == before_cross["calls"] + 1
        assert after_cross["turns"] == before_cross["turns"] + 1
        assert after_cross["attempts"] == before_cross["attempts"] + 2
        assert after_cross["inference"] == before_cross["inference"] + 1
        control("search-cross-same")
        reverse = signed.request.post(base + "/en/search/related",
                                      headers=headers("search-cross-same", "rotated"), data={"query": cross_query})
        assert reverse.status == 200 and reverse.json()["cards"] == []
        assert not calls("search-cross-same") and counts() == after_cross
        assert captured_help[0]["returned_at"] is None and calls("help-cross-independent")[0]["returned_at"] is None
        release("help-cross-independent")
        release("search-timeout")
        poll(page, lambda: not sql("select 1 from workers_ai_attempts where completed_at is null"), "Direct retrieval turn did not settle")
        page.goto(base + link("main"))

        # Sensitive explicitly submitted terms are locally rejected, without
        # counting the secret itself as an admitted provider attempt.
        before = counts()
        for query in ("api_key=U5_SECRET_CANARY", "private-pii-u5@example.invalid"):
            response = signed.request.post(base + "/en/search/related", headers=headers(), data={"query": query})
            assert response.status == 400
        assert counts() == before

        # Real Help similar form may read draft body locally; provider payload
        # must be title-only. The user does not submit the body to Consultant.
        control("help-ui")
        page.set_extra_http_headers({"X-U5-Fixture-Case": "help-ui"})
        page.goto(base + "/en/categories/help-solutions")
        page.locator(".help-solutions-ask-toggle").click()
        form = page.locator("#help-question-create-form")
        form.locator('input[name="title"]').fill("HELPSEMANTICMARKER")
        editor = form.locator(".markdown-editor")
        if editor.get_attribute("data-authoring") == "simple":
            editor.get_by_role("button", name="Advanced", exact=True).click()
        expect(editor).to_have_attribute("data-authoring", "advanced")
        editor.locator("textarea").fill(draft_canary)
        expect(editor.locator('input[type="hidden"][name="body"]')).to_have_value(draft_canary)
        form.locator(".help-similar-check").click()
        expect(form.locator('.help-similar-results a[href="' + link("help") + '"]')).to_be_visible()
        assert len(calls("help-ui")) == 1
        assert calls("help-ui")[0]["payload"]["input"] == ["task: search result | query: HELPSEMANTICMARKER"]
        control("editor-ui")
        page.set_extra_http_headers({"X-U5-Fixture-Case": "editor-ui"})
        form.locator(".consultant-context-entry").click()
        response = submit_consultant(page, "Suggest tags for OAuth")
        assert response.status == 200 and any(card["labelKey"] == "retrievalSuggestedTag" for card in response.json()["cards"])
        assert draft_canary not in response.request.post_data
        expect(form.locator('input[name="body"]')).to_have_value(draft_canary)
        assert len(calls("editor-ui")) == 1

        # Exact original persisted session is revoked during inference.
        page.set_extra_http_headers({})
        page.goto(base + link("main"))
        control("session-revoke", "pause")
        start(request_body(topics["main"]), "session-revoke")
        sql('delete from "session" where id=$1 and user_id=$2', [session["id"], actor])
        release("session-revoke", quick=True)
        assert finish(expected=401) == {"error": "unauthenticated"}
        assert len(calls("session-revoke")) == 1
        all_payloads = json.dumps(sql("select payload from u5_fixture_inference"), ensure_ascii=False)
        # Positive canaries exist in real data, but never cross the inference seam.
        canaries = [actor, profile_canary, email, password, session["id"], session["token"], draft_canary,
                    "U5_SECRET_CANARY", "private-pii-u5@example.invalid",
                    seeded["attachment"]["id"], seeded["attachment"]["fileName"], seeded["attachment"]["objectKey"],
                    "synthetic-u5-browser-stable-identity-key-only", "synthetic-u5-browser-approval-credential-only",
                    "synthetic-u5-browser-rotated-approval-credential-only"]
        for value in canaries:
            assert value not in all_payloads, "Private canary crossed inference boundary"
        accounting = json.dumps(sql("select * from workers_ai_attempts"))
        for value in canaries + [consultation, first["turnId"], "VICOEXACTMARKER", answer_text]:
            assert value not in accounting, "Raw identity/text leaked into durable admission"
        assert not external, "Unexpected browser egress"
        assert not page_errors, "Browser page errors"
        signed.close()
        browser.close()
        print("PASS: U5 connected production-composition, privacy, currentness, admission and replay")
finally:
    fixture.stdin.close()
    fixture.wait(timeout=10)
