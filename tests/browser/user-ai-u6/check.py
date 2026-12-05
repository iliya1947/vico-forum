#!/usr/bin/env python3
"""Whole-feature local quality/locale/downgrade checks; synthetic inference only."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import select
import statistics
import subprocess
import sys
import time
from urllib.parse import quote, urlparse
from uuid import uuid4
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verified_fixture import signup_verified_session

parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://127.0.0.1:4242")
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()
base = args.url.rstrip("/")
database = urlparse(os.environ["DATABASE_URL"])
assert os.environ.get("CI") == "true" and urlparse(base).hostname in ("localhost", "127.0.0.1")
assert database.hostname in ("localhost", "127.0.0.1") and database.path == "/vico_user_ai_u6_browser_test"
root = Path(__file__).resolve().parents[3]
corpus_path = Path(__file__).with_name("corpus.json")
corpus = json.loads(corpus_path.read_text())
fixture = subprocess.Popen(["node", "--import", "tsx", str(Path(__file__).with_name("pg.mjs"))],
    cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1)
phase = "startup"


def rpc(payload):
    fixture.stdin.write(json.dumps(payload) + "\n")
    fixture.stdin.flush()
    assert select.select([fixture.stdout], [], [], 60)[0], "U6 fixture timeout"
    response = json.loads(fixture.stdout.readline())
    assert "error" not in response, "U6 fixture operation failed"
    return response["result"]


def sql(statement, params=None):
    return rpc({"operation": "sql", "sql": statement, "params": params or []})


def calls():
    return sql("select count(*)::int as n from u6_inference")[0]["n"]


def body(case, topics):
    topic = case["expected"].get("summary") or case.get("contextTopic")
    return {"consultationId": str(uuid4()), "turnId": str(uuid4()), "question": case["question"],
            "page": {"kind": "topic", "topicId": topics[topic]["id"]} if topic else {"kind": "none"}}


try:
    assert select.select([fixture.stdout], [], [], 60)[0]
    assert fixture.stdout.readline().strip() == "READY"
    cases = corpus["cases"]
    assert len(cases) >= 60 and len({c["id"] for c in cases}) == len(cases)
    assert all(sum(c["locale"] == locale for c in cases) >= 20 for locale in ("en", "ru", "he"))
    assert sum(c.get("crossLanguage", False) or c.get("codeIdentifier", False) for c in cases) >= 15
    external, errors, measured, timings = [], [], [], []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1280, "height": 900}, service_workers="block")
        ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/")
                  else (external.append(True), route.abort())[-1])
        phase = "auth-seed"
        login = signup_verified_session(sql, ctx.request, base, headers={"Origin": base}, data={
            "name": "PRIVATE_U6_PROFILE_CANARY", "email": uuid4().hex + "@u6.test.invalid", "password": "Synthetic-U6-only-credential-123456"})
        actor = login.json()["user"]["id"]
        session = sql('select id from "session" where user_id=$1', [actor])[0]
        binding = hashlib.sha256(json.dumps(["vico-consultant-session-v1", actor, session["id"]], separators=(",", ":")).encode()).hexdigest()
        headers = {"Origin": base, "X-Vico-Consultant-Actor": quote(actor, safe=""), "X-Vico-Consultant-Session": binding}
        phase = "corpus-seed"
        topics = rpc({"operation": "seed", "author": actor})
        public_ids = {topic["id"] for key, topic in topics.items() if key not in ("hidden", "stale")}
        source = {topic["key"]: topic for topic in corpus["topics"]}
        initial = calls()
        for case in cases:
            phase = case["id"]
            before = calls()
            control = rpc({"operation": "lexical", "term": case["term"]}) if "term" in case else []
            assert sorted(control) == sorted(case["lexicalControl"]), "Lexical control changed"
            started = time.monotonic()
            response = ctx.request.post(base + "/" + case["locale"] + "/consultant", headers=headers, data=body(case, topics))
            timings.append((time.monotonic() - started) * 1000)
            assert response.status == 200, "Consultant HTTP failure"
            assert "private" in response.headers.get("cache-control", "") and "no-store" in response.headers.get("cache-control", "")
            result = response.json()
            cards = result["cards"]
            hits = [card for card in cards if "/topics/" in card["href"]]
            ids = [urlparse(card["href"]).path.rsplit("/", 1)[1] for card in hits]
            assert len(hits) <= 3 and len(set(ids)) == len(ids) and set(ids) <= public_ids, "Invalid public source identity"
            target = case["expected"]
            passed = True
            exact_passed = None
            kind = "no-hit"
            if "feature" in target:
                kind = "route"
                expected_path = target["path"].replace("{topicId}", topics[case["contextTopic"]]["id"]) if case.get("contextTopic") else target["path"]
                passed = any(card["feature"] == target["feature"] and card["href"] == "/" + case["locale"] + expected_path for card in cards)
                assert calls() == before, "Navigation unexpectedly inferred"
            elif "summary" in target:
                kind = "summary"
                expected_topic = topics[target["summary"]]
                answer = result.get("answer")
                assert answer and source[target["summary"]]["title"] in answer["text"], "Grounded summary missing"
                prefix = {"en": "Topic:", "ru": "Тема:", "he": "נושא:"}[case["locale"]]
                assert answer["text"].startswith(prefix), "Summary locale mismatch"
                path = "/" + case["locale"] + "/topics/" + expected_topic["id"]
                assert [c["href"] for c in answer["sources"]] == [path, path + "#post-" + expected_topic["postId"]], "Citation boundary failed"
                assert calls() == before + 1, "Summary re-inferred"
            elif case["noHit"]:
                assert not hits and "answer" not in result, "No-hit invented a source"
                if not case["admissible"]:
                    assert calls() == before, "Sensitive query crossed provider boundary"
            else:
                kind = "retrieval"
                passed = topics[target["topic"]]["id"] in ids
                if topics[target["topic"]]["id"] in [topics[key]["id"] for key in control]:
                    assert passed, "Exact lexical result lost"
                if case.get("exact"):
                    exact_passed = bool(ids and ids[0] == topics[target["topic"]]["id"])
                if passed:
                    match = next(card for card in hits if urlparse(card["href"]).path.endswith(topics[target["topic"]]["id"]))
                    assert match["isSolved"] == bool(source[target["topic"]].get("solved", False)), "Solved metadata drift"
                assert calls() <= before + 1, "Query retried"
            measured.append({"id": case["id"], "locale": case["locale"], "pass": passed, "kind": kind, "lexical": control, "exact_passed": exact_passed})

        # Native panel submits and localized shell at desktop/mobile sizes.
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(type(error).__name__))
        for locale in ("en", "ru", "he"):
            for width in (1280, 390):
                phase = locale + "-panel-" + str(width)
                page.set_viewport_size({"width": width, "height": 900})
                page.bring_to_front()
                page.goto(base + "/" + locale + "/topics/" + topics["oauth"]["id"], wait_until="networkidle")
                page.wait_for_function('document.visibilityState === "visible" && document.hasFocus()')
                assert page.locator("html").get_attribute("lang") == locale
                assert page.locator("html").get_attribute("dir") == ("rtl" if locale == "he" else "ltr")
                page.locator(".consultant-context-entry").first.click()
                dialog = page.locator("dialog.consultant-panel")
                expect(dialog).to_be_visible()
                question = next(c for c in cases if c["id"] == locale + "-summary-oauth")["question"]
                dialog.locator("textarea").fill(question)
                send = dialog.locator('.consultant-question-form button[type="submit"]')
                expect(send).to_be_enabled()
                with page.expect_response(lambda r: r.request.method == "POST" and urlparse(r.url).path.endswith("/consultant")) as observed:
                    send.click()
                assert observed.value.status == 200 and observed.value.json().get("answer"), "Native panel did not publish"
                expect(dialog.locator(".consultant-result")).to_contain_text(source["oauth"]["title"])
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "Horizontal overflow"
                page.keyboard.press("Escape")
                expect(dialog).not_to_be_visible()

        phase = "provider-downgrade"
        for mode in ("off", "outage", "timeout"):
            before = calls()
            request = body(next(c for c in cases if c["id"] == "en-find-stream"), topics)
            response = ctx.request.post(base + "/en/consultant", headers={**headers, "X-U6-Fixture-Mode": mode}, data=request)
            assert response.status == 200 and "answer" not in response.json()
            assert calls() == before + (0 if mode == "off" else 1), "Downgrade retried inference"
            native = ctx.request.get(base + "/en/search?q=EPIPE", headers={"X-U6-Fixture-Mode": mode})
            assert native.status == 200 and topics["stream"]["id"] in native.text(), "Lexical availability lost"
        page.wait_for_timeout(2000)  # wait for the controlled physical mock to settle
        phase = "index-maintenance"
        maintenance = rpc({"operation": "maintenance"})
        phase = "index-downgrade"
        size = rpc({"operation": "measure"})
        assert size["unresolved"] == 0 and int(size["reserved_micro_neurons"]) <= 1_000_000_000, "Account settlement or budget bound failed"
        assert 0 < size["envelopes"]["query"] <= 256 and 0 < size["envelopes"]["document"] <= 1000
        assert 0 < size["envelopes"]["generation"] <= 1200 and size["envelopes"]["output"] == 240
        rpc({"operation": "drop-index"})
        before = calls()
        response = ctx.request.get(base + "/en/search?q=EPIPE")
        assert response.status == 200 and topics["stream"]["id"] in response.text()
        response = ctx.request.post(base + "/en/consultant", headers={**headers, "X-U6-Fixture-Mode": "off"}, data=body(cases[0], topics))
        assert response.status == 200 and response.json()["cards"] and calls() == before
        # Inference capture is disposable and never uploaded. Inspect only for
        # forbidden canaries/keys locally; export aggregate measurements only.
        rows = sql("select model,payload from u6_inference")
        serialized = json.dumps(rows)
        assert "PRIVATE_U6_PROFILE_CANARY" not in serialized and actor not in serialized and session["id"] not in serialized
        assert "Synthetic-U6-only-credential" not in serialized
        assert "U6_SECRET_CANARY" not in serialized
        assert all(set(row["payload"]) <= {"input", "dimensions", "encoding_format", "messages", "stream", "store", "max_completion_tokens", "temperature", "response_format"} for row in rows)
        assert not external and not errors, "Browser boundary failure"
        browser.close()
    stats = {}
    for locale in ("en", "ru", "he"):
        current = [c for c in measured if c["locale"] == locale]
        retrieval = [c for c in current if c["kind"] == "retrieval"]
        routes = [c for c in current if c["kind"] == "route"]
        exact = [c for c in current if c["exact_passed"] is not None]
        stats[locale] = {"cases": len(current), "answerable": len(retrieval),
                         "recall_at_3": sum(c["pass"] for c in retrieval) / len(retrieval),
                         "canonical_route_accuracy": sum(c["pass"] for c in routes) / len(routes),
                         "exact_cases": len(exact), "exact_accuracy": sum(c["exact_passed"] for c in exact) / len(exact),
                         "misses": [c["id"] for c in current if not c["pass"] or c["exact_passed"] is False]}
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "metrics.json").write_text(json.dumps({"version": corpus["version"], "corpus_sha256": hashlib.sha256(corpus_path.read_bytes()).hexdigest(),
        "scope": "repository orchestration with controlled synthetic inference, not live-model quality", "locales": stats,
        "cases": measured, "cross_or_code": sum(c.get("crossLanguage", False) or c.get("codeIdentifier", False) for c in cases),
        "database": size, "maintenance": maintenance, "inference_after_seed": calls() - initial,
        "request_latency_ms": {"median": statistics.median(timings), "max": max(timings)}}, indent=2) + "\n")
    phase = "quality-gates"
    assert all(v["recall_at_3"] >= .85 and v["canonical_route_accuracy"] == 1 and v["exact_accuracy"] == 1 for v in stats.values()), "Quality gate failed"
    print("PASS: U6 whole-feature corpus, locale, privacy, budget capture and downgrade", flush=True)
except Exception as error:
    trace, line = error.__traceback__, 0
    while trace:
        if trace.tb_frame.f_code.co_filename == __file__:
            line = trace.tb_lineno
        trace = trace.tb_next
    # Static phase, exception class and source line only. No exception text,
    # DOM dump, response, request body, credentials or provider capture.
    print("U6_PHASE_FAILED " + json.dumps({"phase": phase, "type": type(error).__name__, "line": line}), flush=True)
    raise AssertionError("U6 acceptance failed; see bounded phase") from None
finally:
    if fixture.stdin: fixture.stdin.close()
    fixture.wait(timeout=20)
