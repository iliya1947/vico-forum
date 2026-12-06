"""Local built Worker + real Better Auth + PG17 + Chromium.
No token-bearing traces, screenshot uploads, production or external Site."""
import base64
import hashlib
import hmac
import json
import threading
from time import monotonic, sleep
import uuid
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import os
import secrets
from pathlib import Path
from subprocess import DEVNULL, run as run_process
from urllib.parse import parse_qs, urlencode, urlparse
from jsonschema import Draft202012Validator
from playwright.sync_api import sync_playwright, expect

origin = "http://127.0.0.1:4242"
issuer = origin + "/api/auth"
resource = origin + "/mcp"
callback = origin + "/callback"
read, write = "forum.control.read", "forum.control.write"
db = urlparse(os.environ["DATABASE_URL"])
assert db.hostname in ("127.0.0.1", "localhost") and db.path == "/vico_forum_control_browser_test"
secret = os.environ["FORUM_CONTROL_FIXTURE_CLIENT_SECRET"]
password = os.environ["FORUM_CONTROL_FIXTURE_PASSWORD"]


# Disposable private GitHub API/webhook fixture. No network destination
# other than the two loopback ports is permitted here.
repo_path = "/repos/local-owner/private-inbox"
issue_path = repo_path + "/issues/7"
repository = {"id": 123, "private": True, "visibility": "private", "owner": {"id": 456}}
issue = {"id": 345, "number": 7, "state": "open"}
bot = {"id": 567, "type": "Bot"}
comments = []
deliveries = []
fixture_errors = []
fixture_lock = threading.Lock()
fail_next_installation_token = threading.Event()
failed_installation_token = threading.Event()
lose_next_write_request_ack = []
write_ack_faults = set()
lost_write_receipt_acks = set()
drop_next_delivery = []
dropped_deliveries = {}
actions_dispatches = []
actions_callbacks = []
runner_github_requests = 0
runner_oidc_requests = 0
lose_next_actions_ack = threading.Event()
held_actions_callbacks = []


def diagnostic(label):
    # Only fixed phase labels, integer HTTP statuses, and allowlisted states.
    # Never pass exception text, URLs, headers, identifiers, or response bodies.
    print("FORUM_CONTROL_DIAG " + label, flush=True)


def oauth_budget_command(*flags):
    script = Path(__file__).with_name("reset-introspection-budget.ts")
    command = ["node", "--import", "tsx", str(script), *flags]
    result = run_process(command, timeout=10, stdout=None if flags else DEVNULL, stderr=DEVNULL)
    assert result.returncode == 0, "Disposable fixture OAuth budget operation failed"


def reset_introspection_budget(*, include_token=False):
    # Keep the native limiter active within each scenario. Reset only the
    # exact disposable introspection path, plus token at independent scenario boundaries.
    if include_token:
        oauth_budget_command("--include-token")
    else:
        oauth_budget_command()


def safe_state(value, allowed):
    return value if isinstance(value, str) and value in allowed else "other"


def describe_mcp(reply):
    diagnostic("mcp-http-" + str(reply.status))
    if reply.status != 200:
        return
    try:
        body = reply.json()
        result = body.get("result")
        if not isinstance(result, dict):
            diagnostic("mcp-no-result")
            return
        if result.get("isError") is True:
            diagnostic("mcp-tool-error")
            return
        content = result.get("structuredContent")
        if not isinstance(content, dict):
            diagnostic("mcp-no-structured-content")
            return
        states = ("pending", "read-ok", "committed", "not-committed", "denied", "conflict", "stale", "unavailable", "outcome-unknown", "skipped")
        codes = ("registered", "accepted", "started", "receipt-unavailable", "receipt-unverified",
            "receipt-state-changed", "request-delivery-unconfirmed", "transport-unavailable",
            "request-budget-exhausted", "status-budget-exhausted", "status-unavailable",
            "projection-changed", "inspection-changed", "target-unavailable", "resource-unavailable",
            "canonical-reader-unavailable", "retained-projection-unavailable", "result-revalidation-unavailable",
            "overview", "overview-denied", "overview-unavailable", "result-unavailable",
            "delivery-expired", "request-id-conflict", "write-unconfirmed", "expired-attempt-unconfirmed",
            "topic-pin-changed", "topic-pin-already-set", "topic-pin-baseline-changed", "prepared-step-mismatch",
            "expired-attempt-closed", "write-rolled-back", "write-admission-denied",
            "previous-step-pending", "previous-step-failed", "task-step-in-progress", "not-dispatched", "task-progress-changed",
            "topic-closure-changed", "topic-closure-already-set", "topic-closure-baseline-changed",
            "topic-solution-changed", "topic-solution-already-set", "topic-solution-baseline-changed", "causal-help-answer-changed")
        if "status" in content:
            diagnostic("mcp-state-" + safe_state(content["status"], states))
        if "code" in content:
            diagnostic("mcp-code-" + safe_state(content["code"], codes))
        if "transport" in content:
            diagnostic("mcp-transport-" + safe_state(content["transport"],
                ("pending", "published", "unavailable", "outcome-unknown")))
    except Exception:
        diagnostic("mcp-diagnostic-unparseable")


def deliver(comment):
    raw = json.dumps({"action": "created", "repository": repository, "issue": issue,
        "sender": bot, "installation": {"id": 234}, "comment": comment}).encode()
    signature = "sha256=" + hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()
    webhook = Request(origin + "/api/forum-control/webhook", data=raw, headers={
        "Content-Type": "application/json", "X-GitHub-Event": "issue_comment",
        "X-GitHub-Delivery": str(uuid.uuid4()), "X-Hub-Signature-256": signature}, method="POST")
    diagnostic("webhook-send")
    try:
        with urlopen(webhook, timeout=4) as response:
            diagnostic("webhook-http-" + str(response.status))
            assert response.status == 202
    except HTTPError as error:
        diagnostic("webhook-http-" + str(error.code))
        raise
    except Exception:
        diagnostic("webhook-no-ack")
        raise


def action_callback(comment_id):
    global runner_oidc_requests
    try:
        # Exercise the hosted runner's read of the original App comment with
        # its own Issues:read credential, rather than reusing Python state.
        original = Request("http://127.0.0.1:4243" + repo_path + "/issues/comments/" + str(comment_id),
            headers={"Authorization": "Bearer local-runner-token", "Accept": "application/vnd.github+json"})
        with urlopen(original, timeout=10) as response:
            comment = json.loads(response.read())
        assert comment["issue_url"] == "https://api.github.com" + issue_path
        envelope = json.loads(comment["body"])
        assert set(envelope) == {"version", "kind", "requestId", "ref"} and envelope["kind"] == "request"
        with fixture_lock:
            runner_oidc_requests += 1
        token_request = Request(origin + "/_fixture/actions-token", data=b"{}", method="POST", headers={
            "Content-Type": "application/json", "X-Fixture-Secret": secret})
        with urlopen(token_request, timeout=10) as response:
            token = json.loads(response.read())["token"]
        rival = None
        if dropped_deliveries.get(envelope["requestId"]) == "race":
            rival = threading.Thread(target=deliver, args=(comment,), daemon=True)
            rival.start()
        callback_request = Request(origin + "/api/forum-control/actions", method="POST", headers={
            "Content-Type": "application/json", "Authorization": "Bearer " + token},
            data=json.dumps({"commentId": str(comment["id"]), "envelope": envelope}).encode())
        try:
            with urlopen(callback_request, timeout=10) as response:
                assert response.status == 202
        except HTTPError as error:
            assert error.code == 404 and rival is not None
        if rival:
            rival.join(timeout=10)
            assert not rival.is_alive()
        else:
            deliver(comment)  # duplicate late webhook after the Actions claim
        actions_callbacks.append(True)
    except Exception:
        fixture_errors.append(True)


class GitHubFixture(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # Never print request bodies or authorization headers.

    def reply(self, code, data):
        raw = b"" if code == 204 else json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        # BaseHTTPRequestHandler closes its HTTP/1.0 connection after reply.
        # Explicitly tell workerd's pooled HTTP client not to reuse it.
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        global runner_github_requests
        try:
            path = urlparse(self.path).path
            runner = self.headers.get("Authorization") == "Bearer local-runner-token"
            if runner:
                assert path.startswith(repo_path + "/issues/comments/")
                with fixture_lock:
                    runner_github_requests += 1
            else:
                assert self.headers.get("Authorization") == "Bearer local-installation-token"
            if path == repo_path:
                diagnostic("github-repository")
                return self.reply(200, repository)
            if path == issue_path:
                diagnostic("github-inbox")
                return self.reply(200, issue)
            with fixture_lock:
                saved = list(comments)
            if path == issue_path + "/comments":
                diagnostic("github-find")
                params = parse_qs(urlparse(self.path).query)
                size = int(params.get("per_page", ["50"])[0])
                page = int(params.get("page", ["1"])[0])
                assert size == 50 and page in (1, 2)
                since = datetime.fromisoformat(params["since"][0])
                saved = [c for c in saved if datetime.fromisoformat(c["updated_at"]) >= since]
                return self.reply(200, saved[(page - 1) * size:page * size])
            for comment in saved:
                if path == repo_path + "/issues/comments/" + str(comment["id"]):
                    diagnostic("github-verify")
                    return self.reply(200, comment)
            raise AssertionError("Unknown local GitHub endpoint")
        except Exception:
            diagnostic("github-get-error")
            fixture_errors.append(True)
            self.reply(500, {})

    def do_POST(self):
        try:
            size = int(self.headers["Content-Length"])
            assert 0 < size < 4096
            data = json.loads(self.rfile.read(size))
            if self.path == "/app/installations/234/access_tokens":
                diagnostic("github-installation-token")
                assert self.headers.get("Authorization", "").startswith("Bearer ey")
                assert data == {"repository_ids": [123], "permissions": {"issues": "write", "actions": "write"}}
                if fail_next_installation_token.is_set():
                    fail_next_installation_token.clear()
                    failed_installation_token.set()
                    diagnostic("github-token-unavailable-before-delivery")
                    return self.reply(503, {})
                return self.reply(201, {"token": "local-installation-token",
                    "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
                    "permissions": {"issues": "write", "actions": "write", "metadata": "read"}, "repositories": [{"id": 123}]})
            if self.path == repo_path + "/actions/workflows/forum-control-recovery.yml/dispatches":
                assert self.headers.get("Authorization") == "Bearer local-installation-token"
                assert set(data) == {"ref", "inputs"} and data["ref"] == "main" and set(data["inputs"]) == {"comment_id"}
                with fixture_lock:
                    comment = next(c for c in comments if str(c["id"]) == data["inputs"]["comment_id"])
                    actions_dispatches.append(comment["id"])
                if lose_next_actions_ack.is_set():
                    lose_next_actions_ack.clear()
                    with fixture_lock:
                        held_actions_callbacks.append(comment["id"])
                    # GitHub accepted the job; the Worker loses its ACK. Keep
                    # the callback paused so status-only behavior is observable.
                    return self.reply(503, {})
                threading.Thread(target=action_callback, args=(comment["id"],), daemon=True).start()
                return self.reply(200, {"workflow_run_id": 1234, "run_url": "https://api.github.com" + repo_path + "/actions/runs/1234", "html_url": "https://github.com/local-owner/private-inbox/actions/runs/1234"})
            assert self.path == issue_path + "/comments"
            assert self.headers.get("Authorization") == "Bearer local-installation-token"
            assert set(data) == {"body"}
            envelope = json.loads(data["body"])
            assert set(envelope) == {"version", "kind", "ref", "requestId"}
            assert envelope["version"] == 1 and envelope["kind"] in ("request", "receipt")
            assert all(str(uuid.UUID(envelope[key])) == envelope[key] for key in ("ref", "requestId"))
            assert all(marker not in data["body"] for marker in ("stage-b-private-marker", "stage-d-private-title", "stage-d-private-body", "stage-d-topic"))
            with fixture_lock:
                comment = {"id": 1000 + len(comments), "body": data["body"], "user": bot,
                    "performed_via_github_app": {"id": 789}, "issue_url": "https://api.github.com" + issue_path,
                    "updated_at": datetime.now(timezone.utc).isoformat()}
                comments.append(comment)
                first_request = envelope["kind"] == "request" and not deliveries
                dropped = None
                if envelope["kind"] == "request" and drop_next_delivery:
                    dropped = drop_next_delivery.pop()
                    dropped_deliveries[envelope["requestId"]] = dropped
                write_request_fault = False
                write_receipt_fault = False
                if envelope["kind"] == "request":
                    deliveries.append(comment)
                    if lose_next_write_request_ack:
                        lose_next_write_request_ack.pop()
                        write_ack_faults.add(envelope["requestId"])
                        write_request_fault = True
                elif envelope["requestId"] in write_ack_faults and envelope["requestId"] not in lost_write_receipt_acks:
                    lost_write_receipt_acks.add(envelope["requestId"])
                    write_receipt_fault = True
            diagnostic("github-published-" + envelope["kind"])
            if envelope["kind"] == "request":
                if dropped is None:
                    deliver(comment)
                # The first request reached GitHub and its webhook, but its
                # POST acknowledgement is deliberately lost.
                if first_request:
                    diagnostic("github-lost-initial-post-ack")
                    return self.reply(502, {})
                if write_request_fault:
                    diagnostic("github-lost-write-request-ack")
                    return self.reply(502, {})
            if write_receipt_fault:
                diagnostic("github-lost-write-receipt-ack")
                return self.reply(502, {})
            return self.reply(201, comment)
        except Exception:
            diagnostic("github-post-error")
            fixture_errors.append(True)
            self.reply(500, {})


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=["--no-sandbox"])
        external = []
        diagnose = False
        # Independent confidential client: never share the Owner browser cookie jar.
        client = pw.request.new_context()
        def context():
            ctx = browser.new_context(service_workers="block")
            def guard(route):
                if route.request.url.startswith(origin + "/"):
                    route.continue_()
                else:
                    external.append(True)
                    route.abort()
            ctx.route("**/*", guard)
            return ctx

        def submit_login(page, user):
            page.get_by_label("Email").fill(user + "@example.test")
            page.get_by_label("Password").fill(password)
            page.get_by_role("button", name="Sign in").click()

        def login(ctx, user):
            page = ctx.new_page()
            page.goto(origin + "/login")
            submit_login(page, user)
            expect(page.get_by_role("status")).to_have_text("Signed in")
            assert any("session_token" in c["name"] for c in ctx.cookies())
            return page

        def authorize(page, scopes, approve=True, guest_user=None):
            verifier = secrets.token_urlsafe(32)
            state = secrets.token_hex(16)
            challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
            page.goto(issuer + "/oauth2/authorize?" + urlencode({
                "client_id": "fixture-site", "redirect_uri": callback, "response_type": "code",
                "scope": " ".join(scopes), "resource": resource, "state": state,
                "code_challenge": challenge, "code_challenge_method": "S256", "prompt": "consent",
            }))
            if guest_user:
                expect(page.get_by_role("heading", name="Local Owner login")).to_be_visible()
                assert "sig" in parse_qs(urlparse(page.url).query)
                submit_login(page, guest_user)
            expect(page.get_by_role("heading", name="Local forum control consent")).to_be_visible()
            page.get_by_role("button", name="Approve" if approve else "Deny").click()
            return verifier, state

        def form(endpoint, **fields):
            return client.post(issuer + "/oauth2/" + endpoint,
                form={"client_id": "fixture-site", "client_secret": secret, **fields}, max_redirects=0)

        def mint(page, scopes, guest_user=None):
            verifier, state = authorize(page, scopes, guest_user=guest_user)
            page.wait_for_url(callback + "?*")
            query = parse_qs(urlparse(page.url).query)
            assert query.get("state") == [state] and query.get("iss") == [issuer]
            reply = form("token", grant_type="authorization_code", code=query["code"][0],
                code_verifier=verifier, redirect_uri=callback, resource=resource)
            if diagnose:
                diagnostic("oauth-code-exchange-http-" + str(reply.status))
            assert reply.status == 200, "Native code exchange failed"
            data = reply.json()
            assert data["token_type"] == "Bearer"
            return data

        def mcp(token, method, params, timeout=30000, *, fail_poll=False, lose_initial=False, category_outage=False, retained_outage=False):
            reply = client.post(resource, headers={"Authorization": "Bearer " + token,
                "Accept": "application/json, text/event-stream", "MCP-Protocol-Version": "2025-11-25",
                **({"X-Fixture-Poll-Failure": secret} if fail_poll else {}),
                **({"X-Fixture-Initial-Response-Loss": secret} if lose_initial else {}),
                **({"X-Fixture-Category-Outage": secret} if category_outage else {}),
                **({"X-Fixture-Retained-Outage": secret} if retained_outage else {})},
                data={"jsonrpc": "2.0", "id": 1, "method": method, "params": params}, max_redirects=0,
                timeout=timeout)
            if diagnose:
                describe_mcp(reply)
            return reply

        def await_terminal(token, output, *, write=False, stage_b=False):
            # HTTP 202 acknowledges delivery, not execution. Allow the
            # deferred Worker task to finish and publish its receipt.
            # This is a local acceptance deadline, not a production SLA.
            deadline = monotonic() + 20
            while output["status"] == "pending":
                remaining = deadline - monotonic()
                if remaining <= 0:
                    diagnostic("terminal-status-timeout")
                    raise AssertionError("Terminal status deadline exceeded")
                sleep(min(1.0, remaining))
                remaining = deadline - monotonic()
                if remaining <= 0:
                    diagnostic("terminal-status-timeout")
                    raise AssertionError("Terminal status deadline exceeded")
                if stage_b:
                    diagnostic("stage-b-poll-status")
                status = mcp(token, "tools/call", {"name": "read_request_status",
                    "arguments": {"requestId": output["requestId"]}},
                    timeout=max(1, int(remaining * 1000))).json()["result"]["structuredContent"]
                if monotonic() >= deadline:
                    diagnostic("terminal-status-timeout")
                    raise AssertionError("Terminal status deadline exceeded")
                # This is failure to observe, not the original command's
                # terminal result. Continue only the same-ID status lookup.
                if status.get("code") == "status-unavailable" and "receipt" not in status:
                    continue
                if not write:
                    output = status.get("receipt", status)
                elif "receipt" in status:
                    output = status["receipt"]
                elif status["status"] != "pending":
                    output = {**output, "status": status["status"], "code": status["code"]}
            return output

        def observe_publication(token, name, arguments, *, category_outage=False, retained_outage=False):
            # Only existing receipt/task observation is retried. A task's
            # genuinely undispatched steps (and terminal errors) are not
            # publication delays and must reach the original assertions.
            assert name in ("read_request_status", "read_task_status")
            receipt_check_codes = ("receipt-unavailable", "receipt-unverified")
            transient_codes = (*receipt_check_codes, "receipt-state-changed")
            def needs_receipt_check(value, verified):
                return (value.get("status") == "pending" and value.get("code") in transient_codes
                    or not verified and value.get("status") == "unavailable" and value.get("code") in receipt_check_codes)
            def publication_pending(value):
                if value.get("code") == "status-unavailable" and "receipt" not in value:
                    return True
                if needs_receipt_check(value, "receipt" in value):
                    return True
                page = value.get("taskProgress", value)
                return any(needs_receipt_check(step, "requestId" in step)
                    for group in page.get("targets", []) for step in group["steps"])

            observation_tool, observation_args = name, arguments
            deadline = monotonic() + 20
            while True:
                remaining = deadline - monotonic()
                if remaining <= 0:
                    diagnostic("receipt-observation-timeout")
                    raise AssertionError("Receipt observation deadline exceeded")
                value = mcp(token, "tools/call", {"name": observation_tool, "arguments": observation_args},
                    timeout=max(1, int(remaining * 1000)), category_outage=category_outage,
                    retained_outage=retained_outage).json()["result"]["structuredContent"]
                if name == "read_task_status" and observation_tool == "read_request_status":
                    value = value.get("taskProgress", value.get("receipt", value))
                remaining = deadline - monotonic()
                if remaining <= 0:
                    diagnostic("receipt-observation-timeout")
                    raise AssertionError("Receipt observation deadline exceeded")
                initial_unknown = name == "read_task_status" and observation_tool == name and value.get("status") == "outcome-unknown"
                if not publication_pending(value) and not initial_unknown:
                    return value
                if name == "read_task_status" and observation_tool == name:
                    # Continue the already registered observation, not a new
                    # read request (and never another domain command).
                    observation_tool = "read_request_status"
                    observation_args = {"requestId": value["requestId"]}
                sleep(min(1.0, remaining))

        # Validate the complete actual catalog for both scope sets against
        # the exact pinned upstream MCP ListToolsResult schema, offline.
        catalog_schema = json.loads(Path(__file__).with_name("mcp-2025-11-25-list-tools.schema.json").read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(catalog_schema)
        catalog_validator = Draft202012Validator(catalog_schema)

        def listed_tools(bearer):
            reply = mcp(bearer, "tools/list", {})
            assert reply.status == 200
            result = reply.json()["result"]
            catalog_validator.validate(result)
            assert "nextCursor" not in result  # this fixture returns the complete catalog
            # Keep the stronger project boundary: every connected tool has a
            # declared output schema; do not publish unexpected descriptor fields.
            for tool in result["tools"]:
                assert set(tool) <= {"name", "title", "description", "inputSchema", "outputSchema", "annotations", "_meta"}
                assert "outputSchema" in tool
            return result["tools"]

        owner = context()
        page = owner.new_page()
        # Start from a guest authorize navigation and continue the signed
        # native OAuth query across the actual credential login.
        read_token = mint(page, [read], guest_user="fixture-owner")["access_token"]
        assert any("session_token" in c["name"] for c in owner.cookies())
        other = context()
        foreign = login(other, "fixture-nonowner")
        authorize(foreign, [read])
        expect(foreign.get_by_role("status")).to_have_text("Consent denied")
        authorize(page, [read], False)
        page.wait_for_url(callback + "?*")
        assert "code" not in parse_qs(urlparse(page.url).query)
        print("FORUM_CONTROL_BROWSER exact-owner-and-consent", flush=True)

        diagnose = True
        diagnostic("stage-b-list-tools")
        listed = listed_tools(read_token)
        tool_names = [x["name"] for x in listed]
        assert len(tool_names) == len(set(tool_names))
        assert {"read_admin_overview", "read_request_status", "read_owner_event_log", "read_complaint_review",
                "inspect_rename_category", "read_monitor_integrations", "prepare_task", "read_task_status"} <= set(tool_names)
        assert "pin_topic" not in tool_names
        args = {"taskId": "e8a018dd-8428-45d0-8a39-95a2f9bbab01", "targetIndex": 0, "stepIndex": 0}
        diagnostic("stage-b-read-only-denial")
        assert mcp(read_token, "tools/call", {"name": "pin_topic", "arguments": args}).json()["result"]["isError"]
        diagnostic("stage-b-mint-both-scopes")
        both = mint(page, [read, write, "offline_access"])
        diagnostic("stage-b-overview-call")
        overview = mcp(both["access_token"], "tools/call", {"name": "read_admin_overview"}).json()["result"]["structuredContent"]
        request_id = overview["requestId"]
        overview = await_terminal(both["access_token"], overview, stage_b=True)
        diagnostic("stage-b-receipt-status")
        assert overview["status"] == "read-ok", "Canonical overview receipt missing"
        diagnostic("stage-b-receipt-projection")
        projection = overview["result"]["projection"]
        assert overview["result"]["source"] == "web" and overview["result"]["coverage"] == "complete"
        assert projection["counts"]["categories"] >= 1 and projection["counts"]["sections"] >= 1
        diagnostic("stage-b-receipt-marker")
        assert any(event["targetLabel"] == "stage-b-private-marker" and event["action"] == "category.created"
            for event in projection["recent"])
        state = observe_publication(both["access_token"], "read_request_status", {"requestId": request_id})
        assert state["transport"] == "published" and state["receipt"] == overview
        diagnostic("stage-b-foreign-grant-denial")
        # Same Owner, different admitted grant: no previous projection.
        foreign_status = mcp(read_token, "tools/call", {"name": "read_request_status",
            "arguments": {"requestId": request_id}})
        assert foreign_status.status == 401 or foreign_status.json()["result"]["isError"]
        diagnostic("stage-b-github-envelope")
        with fixture_lock:
            matching = [json.loads(c["body"]) for c in comments if json.loads(c["body"])["requestId"] == request_id]
        assert {e["kind"] for e in matching} == {"request", "receipt"}
        assert len({e["ref"] for e in matching if e["kind"] == "request"}) == 1
        assert len({e["ref"] for e in matching if e["kind"] == "receipt"}) == 1
        with fixture_lock:
            original = next(c for c in deliveries if json.loads(c["body"])["requestId"] == request_id)
        # Redelivery after completion must not execute another read or change
        # the saved result. DB scenarios separately exercise concurrent claims.
        diagnostic("stage-b-redelivery")
        deliver(original)
        state = observe_publication(both["access_token"], "read_request_status", {"requestId": request_id})
        assert state["transport"] == "published" and state["receipt"] == overview
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER canonical-overview-through-github-receipt", flush=True)
        diagnose = False
        all_listed = listed_tools(both["access_token"])
        names = [x["name"] for x in all_listed]
        all_by_name = {tool["name"]: tool for tool in all_listed}
        assert all(all_by_name.get(tool["name"]) == tool for tool in listed)
        assert len(names) == len(set(names))
        assert {"pin_topic", "unpin_topic"} <= set(names)
        assert {"close_topic", "reopen_topic", "set_topic_solved", "set_best_answer", "correct_topic_title_locale", "correct_post_locale"} <= set(names)
        assert {"hide_topic", "restore_topic", "hide_post", "restore_post"} <= set(names)
        assert "set_help_solution_moderation" in names
        assert {"confirm_help_duplicate", "remove_help_duplicate", "resolve_help_duplicate_appeal"} <= set(names)
        assert "resolve_help_signal" in names
        assert {"create_category", "rename_category", "reorder_category", "create_section", "rename_section", "reorder_section", "reparent_section"} <= set(names)
        assert "move_topic" in names
        assert {"create_custom_role", "rename_custom_role", "delete_custom_role", "replace_role_grants", "assign_user_role",
            "set_user_permission_override", "create_measure", "change_measure", "lift_measure", "resolve_measure_appeal",
            "deactivate_account", "set_google_registration", "set_email_registration", "set_complaint_priority_override",
            "append_complaint_note", "decide_complaint", "resolve_complaint_appeal", "set_complaint_priority_weights"} <= set(names)
        # R5-03: reject known invalid arguments before the transport even
        # when the genuine-response-loss fixture is enabled. No request or
        # receipt may be delivered for any of these invalid inputs.
        with fixture_lock:
            invalid_before = (len(deliveries), len(comments))
        for name, invalid_input in [
            ("read_category", {}),
            ("read_complaint_review", {"caseId": "case", "reports": 0}),
            ("list_complaint_cases", {"page": 10002}),
            ("inspect_rename_category", {"categoryId": "category"}),
            ("inspect_set_help_solution_moderation", {"topicId": "topic", "status": "outdated", "outdatedReason": None}),
            ("prepare_task", {"mode": "single", "targets": []}),
            ("prepare_task", {"mode": "single", "targets": [{"steps": [args["taskId"]]}, {"steps": [args["taskId"]]}]}),
            ("read_task_status", {"taskId": "invalid"}),
        ]:
            reset_introspection_budget()
            invalid_reply = mcp(both["access_token"], "tools/call",
                {"name": name, "arguments": invalid_input}, lose_initial=True)
            assert invalid_reply.status == 200
            assert invalid_reply.json() == {"jsonrpc": "2.0", "id": 1,
                "error": {"code": -32602, "message": "Invalid tool arguments"}}
        with fixture_lock:
            assert (len(deliveries), len(comments)) == invalid_before
        reset_introspection_budget()
        missing = mcp(both["access_token"], "tools/call", {"name": "pin_topic", "arguments": args}).json()["result"]["structuredContent"]
        assert missing["status"] == "denied" and missing["code"] == "prepared-task-unavailable" and missing["taskId"] == args["taskId"]
        # Derive canonical reader coverage from the actual connected catalog.
        # Exclude only planning/status and inspections of registered writes.
        canonical_reader_names = set(tool_names) - {"prepare_task", "read_task_status", "read_request_status"} - {
            "inspect_" + name for name in set(names) - set(tool_names)}
        positive_readers = {"read_admin_overview"}

        def completed_tool(name, tool_args):
            token = both["access_token"]
            output = mcp(token, "tools/call", {"name": name, "arguments": tool_args}).json()["result"]["structuredContent"]
            output = await_terminal(token, output)
            assert output["status"] == "read-ok", "Verified receipt missing for " + name
            if name in canonical_reader_names:
                assert output["op"] == name
                assert isinstance(output["result"]["projection"], dict)
                positive_readers.add(name)
            return output

        def reader_projection(name, arguments):
            reset_introspection_budget()
            return completed_tool(name, arguments)["result"]["projection"]

        def assert_read_replay(original, arguments, expected, *, tool=None, code="projection-changed", category_outage=False, retained_outage=False):
            # Observe the same persisted read through both ordinary same-ID
            # request delivery and the separate status path.
            bearer = both["access_token"]
            reset_introspection_budget()
            response = client.post(origin + "/api/forum-control/request",
                headers={"Authorization": "Bearer " + bearer,
                    **({"X-Fixture-Category-Outage": secret} if category_outage else {}),
                    **({"X-Fixture-Retained-Outage": secret} if retained_outage else {})},
                data={"version": 1, "tool": tool or original["op"], "requestId": original["requestId"], "arguments": arguments},
                max_redirects=0)
            assert response.status == 200
            replay = response.json()
            reset_introspection_budget()
            status = observe_publication(bearer, "read_request_status", {"requestId": original["requestId"]},
                category_outage=category_outage, retained_outage=retained_outage)
            assert replay["requestId"] == status["requestId"] == original["requestId"]
            assert replay["status"] == status["status"] == expected
            if expected == "read-ok":
                assert replay == original and status["receipt"] == original
            else:
                assert replay["code"] == status["code"] == code
                Draft202012Validator(all_by_name[tool or original["op"]]["outputSchema"]).validate(replay)
                Draft202012Validator(all_by_name["read_request_status"]["outputSchema"]).validate(status)
                assert status["transport"] == "unavailable"
                assert all(field not in replay for field in ("result", "inspection", "task")) and "receipt" not in status

        # Stage B has drained. Interrupt the next read before GitHub can
        # create its request comment, then require the usual verified result.
        fail_next_installation_token.set()
        before = completed_tool("read_category", {"categoryId": "stage-b-category"})
        assert failed_installation_token.is_set()
        with fixture_lock:
            envelopes = [json.loads(c["body"]) for c in comments]
        recovered = [e for e in envelopes if e["requestId"] == before["requestId"]]
        assert sum(e["kind"] == "request" for e in recovered) == 1
        assert len({e["ref"] for e in recovered if e["kind"] == "receipt"}) == 1
        inspection_args = {"categoryId": "stage-b-category", "name": "stage-c-proposed-name"}
        inspection_receipt = completed_tool("inspect_rename_category", inspection_args)
        inspection = inspection_receipt["inspection"]
        assert inspection["target"] == {"kind": "category", "id": "stage-b-category"}
        assert any(item["name"] == "structureVersion" for item in inspection["preconditions"])
        preparation_args = {"mode": "single", "targets": [{"steps": [inspection["inspectionId"]]}]}
        preparation_receipt = completed_tool("prepare_task", preparation_args)
        manifest = preparation_receipt["task"]
        assert manifest["targets"][0]["steps"][0] == inspection
        page_args = {"taskId": manifest["taskId"]}
        page_receipt = completed_tool("read_task_status", page_args)
        saved = page_receipt["task"]
        assert saved == manifest
        after = completed_tool("read_category", {"categoryId": "stage-b-category"})
        assert after["result"]["projection"]["category"] == before["result"]["projection"]["category"]
        assert all("stage-c-proposed-name" not in c["body"] for c in comments)
        print("FORUM_CONTROL_BROWSER closed-read-preflight-immutable-task", flush=True)

        # A real native category-source failure while revalidating a
        # published receipt is unavailable, not proof of changed state.
        # Both observation routes withhold the payload and recover the
        # same immutable receipt after the source is available again.
        for name, args, original in [
            ("read_category", {"categoryId": "stage-b-category"}, after),
            ("inspect_rename_category", inspection_args, inspection_receipt),
            ("prepare_task", preparation_args, preparation_receipt),
            ("read_task_status", page_args, page_receipt),
        ]:
            assert_read_replay(original, args, "unavailable", tool=name, code="canonical-reader-unavailable",
                category_outage=True)
            assert_read_replay(original, args, "read-ok", tool=name)
        assert_read_replay(after, {"categoryId": "stage-b-category"}, "unavailable",
            code="retained-projection-unavailable", retained_outage=True)
        assert_read_replay(after, {"categoryId": "stage-b-category"}, "read-ok")
        print("FORUM_CONTROL_BROWSER r3-native-revalidation-outage-and-recovery", flush=True)

        # R2-06: make registration succeed while the real webhook is held.
        # Only the following in-process status poll fails; the original
        # request ID must survive MCP result serialization and recovery.
        def interrupted_read(bearer, name, args, expected_op=None, *, lose_initial=False):
            reset_introspection_budget()
            with fixture_lock:
                count_before = len(deliveries)
                drop_next_delivery.append("r2-poll")
            response = mcp(bearer, "tools/call", {"name": name, "arguments": args},
                fail_poll=not lose_initial, lose_initial=lose_initial)
            assert response.status == 200
            result = response.json()["result"]
            assert result["isError"] is False
            value = result["structuredContent"]
            expected = ("outcome-unknown", "transport-unavailable") if lose_initial else ("pending", "status-unavailable")
            assert (value["status"], value["code"]) == expected
            assert set(value) == ({"requestId", "status", "code", "op"} if expected_op else {"requestId", "status", "code"})
            if expected_op:
                assert value["op"] == expected_op
            Draft202012Validator(all_by_name[name]["outputSchema"]).validate(value)
            with fixture_lock:
                assert len(deliveries) == count_before + 1
                comment = deliveries[-1]
                assert json.loads(comment["body"])["requestId"] == value["requestId"]
            return value, comment

        for lose_initial in (False, True):
            for name, args, op, field in [
                ("read_category", {"categoryId": "stage-b-category"}, "read_category", "result"),
                ("inspect_rename_category", {"categoryId": "stage-b-category", "name": "R2 poll rename"}, "rename_category", "inspection"),
                ("prepare_task", {"mode": "single", "targets": [{"steps": [inspection["inspectionId"]]}]}, None, "task"),
                ("read_task_status", {"taskId": manifest["taskId"]}, None, "task"),
            ]:
                pending, held = interrupted_read(both["access_token"], name, args, op, lose_initial=lose_initial)
                # Prove the unknown outcome is recoverable via the original
                # ID, not by reissuing the reader or preparation. The webhook
                # is still held, so status must observe the registered row.
                state = mcp(both["access_token"], "tools/call", {"name": "read_request_status",
                    "arguments": {"requestId": pending["requestId"]}}).json()["result"]["structuredContent"]
                assert state["requestId"] == pending["requestId"] and state["status"] == "pending" and "receipt" not in state
                deliver(held)
                recovered = await_terminal(both["access_token"], state)
                assert recovered["requestId"] == pending["requestId"] and recovered["status"] == "read-ok"
                assert field in recovered
                Draft202012Validator(all_by_name[name]["outputSchema"]).validate(recovered)
                if name == "read_task_status":
                    assert recovered["task"] == manifest
                with fixture_lock:
                    assert sum(json.loads(c["body"])["requestId"] == pending["requestId"] for c in deliveries) == 1
        # Revocation is exercised at the existing grant-rotation boundary
        # below, with a genuinely published receipt rather than an empty row.
        print("FORUM_CONTROL_BROWSER r2-nonwrite-poll-correlation", flush=True)

        categories = reader_projection("list_categories", {"search": "stage-b-private-marker"})
        assert categories["total"] == 1 and categories["items"][0]["id"] == "stage-b-category"
        assert categories["items"][0]["name"] == "stage-b-private-marker"
        topics = reader_projection("list_section_topics", {"sectionId": "stage-b-section", "search": "stage-d-topic"})
        assert topics["section"]["id"] == "stage-b-section"
        assert any(t["id"] == "stage-d-topic" and t["sourceLocale"] == "en" for t in topics["topics"]["items"])
        found = reader_projection("search_topics", {"search": "stage-d-topic-private-title"})
        assert any(t["id"] == "stage-d-topic" and t["title"] == "stage-d-topic-private-title" for t in found["items"])
        destinations = reader_projection("list_structure_destinations", {"kind": "sections", "parent": "stage-b-category"})
        assert any(d["id"] == "stage-b-section" and d["category"]["id"] == "stage-b-category" for d in destinations["items"])
        revisions = reader_projection("read_post_revisions", {"topicId": "stage-d-topic", "postId": "stage-d-topic-first"})
        assert any(r["id"] == "stage-d-topic-body" and r["originalContent"] == "stage-d-topic-private-body"
            and r["sourceLocale"] == "en" for r in revisions["items"])
        hidden_topics = reader_projection("list_hidden_topics", {})
        assert any(t["id"] == "stage-f-move-hidden" and t["visibilityVersion"] == 1 for t in hidden_topics["items"])
        hidden_topic = reader_projection("inspect_hidden_topic", {"topicId": "stage-f-move-hidden"})
        assert hidden_topic["isHidden"] and hidden_topic["currentRevisionId"] == "stage-f-move-hidden-title"
        assert hidden_topic["lastEvent"]["action"] == "topic.hidden"
        hidden_posts = reader_projection("list_hidden_posts", {})
        assert any(p["id"] == "final-hidden-post" and p["topicId"] == "final-hidden-topic" and p["visibilityVersion"] == 1
            for p in hidden_posts["items"])
        hidden_args = {"topicId": "final-hidden-topic", "postId": "final-hidden-post"}
        hidden_revisions = reader_projection("read_hidden_post_revisions", hidden_args)
        assert any(r["id"] == "final-hidden-revision" and r["originalContent"] == "final-hidden-private-body"
            and r["sourceLocale"] == "en" for r in hidden_revisions["items"])
        hidden_asset = reader_projection("read_hidden_attachment", {**hidden_args, "attachmentId": "final-hidden-asset"})
        assert hidden_asset == {"id": "final-hidden-asset", "fileName": "hidden.txt", "byteSize": 4, "detectedType": "text",
            "path": "/en/admin/forum/topics/final-hidden-topic/posts/final-hidden-post/attachments/final-hidden-asset"}
        security = reader_projection("read_attention_security", {})
        assert any(e["fileName"] == "final-blocked.exe" and e["detectedType"] == "executable"
            and e["uploadedByUserId"] == "fixture-nonowner" and e["reason"] == "blocked-executable" for e in security["events"])
        print("FORUM_CONTROL_BROWSER final-positive-discovery-hidden-security-readers", flush=True)
        reset_introspection_budget()
        # Real Stage D write via native issued bearer, GitHub, durable step and
        # canonical writer. Never construct an effect directly in the fixture.
        diagnostic("stage-d-start")
        token = both["access_token"]
        topic = {"topicId": "stage-d-topic"}
        def prepare_pin(op):
            inspected = completed_tool("inspect_" + op, topic)["inspection"]
            assert inspected["target"] == {"kind": "topic", "id": topic["topicId"]}
            assert {"isPinned", "pinPosition", "locationVersion", "visibilityVersion"} <= {
                p["name"] for p in inspected["preconditions"]}
            saved = completed_tool("prepare_task", {"mode": "single",
                "targets": [{"steps": [inspected["inspectionId"]]}]})["task"]
            assert saved["targets"][0]["steps"][0] == inspected
            return {"taskId": saved["taskId"], "targetIndex": 0, "stepIndex": 0}
        def call_write(op, args):
            output = mcp(token, "tools/call", {"name": op, "arguments": args}).json()["result"]["structuredContent"]
            assert output["taskId"] == args["taskId"] and output["op"] == op
            return await_terminal(token, output, write=True)
        def pin_events():
            return [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
                if e["targetId"] == topic["topicId"] and e["action"] in ("topic.pinned", "topic.unpinned")]
        assert completed_tool("read_topic", topic)["result"]["projection"]["isPinned"] is False
        stale_pin = prepare_pin("pin_topic")
        pin = prepare_pin("pin_topic")
        pin_page_args = {"taskId": pin["taskId"]}
        reset_introspection_budget()
        pin_page_before = completed_tool("read_task_status", pin_page_args)
        assert pin_page_before["task"]["taskId"] == pin["taskId"]
        reset_introspection_budget()
        assert mcp(read_token, "tools/call", {"name": "pin_topic", "arguments": pin}).json()["result"]["isError"]
        def direct_write(bearer, op, fields):
            return client.post(origin + "/api/forum-control/request", headers={"Authorization": "Bearer " + bearer},
                data={"version": 1, "tool": op, "requestId": str(uuid.uuid4()), "arguments": fields}, max_redirects=0)
        assert direct_write(read_token, "pin_topic", pin).status == 401
        assert direct_write(token, "pin_topic", {**pin, "topicId": "forged-target"}).status == 400
        assert direct_write(token, "reactivate_account", pin).status == 400
        mismatch = call_write("unpin_topic", pin)
        assert mismatch["status"] == "conflict"
        with fixture_lock:
            lose_next_write_request_ack.append(True)
        receipt = call_write("pin_topic", pin)
        assert receipt["status"] == "committed" and receipt["changed"] is True
        assert receipt["target"] == {"kind": "topic", "id": topic["topicId"]}
        assert receipt["commandId"] == pin["taskId"]
        with fixture_lock:
            assert receipt["requestId"] in write_ack_faults and receipt["requestId"] in lost_write_receipt_acks
            original_write = next(c for c in deliveries if json.loads(c["body"])["requestId"] == receipt["requestId"])
        deliver(original_write)
        duplicate = call_write("pin_topic", pin)
        assert duplicate == receipt
        # A preparation observation remains that observation after dispatch:
        # its old native snapshot is stale, not a silently substituted page.
        assert_read_replay(pin_page_before, pin_page_args, "stale", tool="read_task_status", code="inspection-changed")
        task_state = observe_publication(token, "read_task_status", pin_page_args)
        assert task_state["requestId"] != pin_page_before["requestId"]
        assert task_state["transport"] == "published"
        assert task_state["targets"] == [{"targetIndex": 0, "status": "completed", "steps": [{"stepIndex": 0, "op": "pin_topic",
            "commandId": receipt["commandId"], "requestId": receipt["requestId"], "status": "committed", "code": receipt["code"], "changed": True}]}]
        assert completed_tool("read_topic", topic)["result"]["projection"]["isPinned"] is True
        events = pin_events()
        assert len(events) == 1 and events[0]["eventId"] == receipt["eventId"]
        reset_introspection_budget()
        # A changed snapshot is stale even when it asks for an already
        # satisfied postcondition. A new prepared no-op is admitted normally.
        stale = call_write("pin_topic", stale_pin)
        assert stale["status"] == "stale" and "changed" not in stale
        noop = call_write("pin_topic", prepare_pin("pin_topic"))
        assert noop["status"] == "committed" and noop["changed"] is False and "eventId" not in noop
        assert len(pin_events()) == 1
        unpin = call_write("unpin_topic", prepare_pin("unpin_topic"))
        assert unpin["status"] == "committed" and unpin["changed"] is True
        assert completed_tool("read_topic", topic)["result"]["projection"]["isPinned"] is False
        events = pin_events()
        assert [e["action"] for e in events] == ["topic.unpinned", "topic.pinned"]
        assert events[0]["eventId"] == unpin["eventId"]
        with fixture_lock:
            assert all("stage-d-topic" not in c["body"] for c in comments)
            envelopes = [json.loads(c["body"]) for c in comments if json.loads(c["body"])["requestId"] == receipt["requestId"]]
            assert {e["kind"] for e in envelopes} == {"request", "receipt"}
            assert len({e["ref"] for e in envelopes if e["kind"] == "request"}) == 1
            assert len({e["ref"] for e in envelopes if e["kind"] == "receipt"}) == 1
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-d-canonical-pin-unpin-durable-receipts", flush=True)
        # Stage E: a fresh real grant keeps the extended scenario inside
        # native token TTL. All inspections and effects below use MCP/Worker.
        reset_introspection_budget()
        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        a, b, c = "stage-e-topic-a", "stage-e-topic-b", "stage-e-topic-c"
        def prepare_group(mode, groups):
            targets = []
            for group in groups:
                inspections = [completed_tool("inspect_" + op, {"topicId": target} if isinstance(target, str) else target)["inspection"]
                    for op, target in group]
                targets.append({"steps": [i["inspectionId"] for i in inspections]})
            return completed_tool("prepare_task", {"mode": mode, "targets": targets})["task"]
        def coords(task, target, step):
            return {"taskId": task["taskId"], "targetIndex": target, "stepIndex": step}
        def progress(task, bearer=None):
            # Status pages are capped by the worst-case GitHub repair cost.
            # Reassemble by exact coordinates, including a target spanning pages.
            args = {"taskId": task["taskId"]}
            combined = None
            seen = set()
            observations = set()
            priority = {"not-required": 0, "published": 1, "unavailable": 2, "pending": 3, "outcome-unknown": 4}
            for _ in range(100):
                value = observe_publication(bearer or token, "read_task_status", args)
                assert value["taskId"] == task["taskId"]
                Draft202012Validator(all_by_name["read_task_status"]["outputSchema"]).validate(value)
                observation_id = value["requestId"]
                assert observation_id not in observations
                observations.add(observation_id)
                if combined is None:
                    # Each page is a separate observation. Compare the
                    # assembled task state without those per-page UUIDs.
                    combined = {k: v for k, v in value.items() if k != "requestId"}
                    combined["targets"] = []
                assert value["mode"] == combined["mode"] and value.get("coverage") == combined.get("coverage")
                if priority[value["transport"]] > priority[combined["transport"]]:
                    combined["transport"] = value["transport"]
                for group in value["targets"]:
                    for step in group["steps"]:
                        coordinate = (group["targetIndex"], step["stepIndex"])
                        assert coordinate not in seen
                        seen.add(coordinate)
                        if not combined["targets"] or combined["targets"][-1]["targetIndex"] != group["targetIndex"]:
                            combined["targets"].append({"targetIndex": group["targetIndex"], "status": group["status"], "steps": []})
                        combined["targets"][-1]["steps"].append(step)
                combined["nextCursor"] = value["nextCursor"]
                if not value["nextCursor"]:
                    return combined
                args["cursor"] = value["nextCursor"]
            raise AssertionError("Task status pagination did not terminate")
        def states(value):
            return [[step["status"] for step in group["steps"]] for group in value["targets"]]
        def is_pinned(target):
            return completed_tool("read_topic", {"topicId": target})["result"]["projection"]["isPinned"]
        def events_for(target):
            return [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
                if e["targetId"] == target and e["action"] in ("topic.pinned", "topic.unpinned")]
        compound = prepare_group("compound", [[("pin_topic", a), ("unpin_topic", a)]])
        assert compound["targets"][0]["steps"][1]["after"] == [0]
        out_of_order = call_write("unpin_topic", coords(compound, 0, 1))
        assert out_of_order["status"] == "conflict" and "commandId" not in out_of_order
        first = call_write("pin_topic", coords(compound, 0, 0))
        assert first["status"] == "committed" and first["changed"] is True
        with fixture_lock:
            deliveries_before_status = len(deliveries)
        mid = progress(compound)
        assert mid["mode"] == "compound" and states(mid) == [["committed", "not-dispatched"]]
        assert mid["transport"] == "published" and mid["targets"][0]["status"] == "awaiting-dispatch"
        assert mid["targets"][0]["steps"][1]["code"] == "not-dispatched"
        with fixture_lock:
            assert len(deliveries) == deliveries_before_status
        second = call_write("unpin_topic", coords(compound, 0, 1))
        assert second["status"] == "committed" and second["changed"] is True
        assert first["commandId"] != second["commandId"] and int(second["version"]) > int(first["version"])
        assert call_write("unpin_topic", coords(compound, 0, 1)) == second
        full = progress(compound)
        assert full["transport"] == "published" and states(full) == [["committed", "committed"]]
        assert full["targets"][0]["status"] == "completed"
        assert not is_pinned(a)
        assert [e["eventId"] for e in events_for(a)] == [second["eventId"], first["eventId"]]
        print("FORUM_CONTROL_BROWSER stage-e-causal-compound", flush=True)

        reset_introspection_budget()
        bulk = prepare_group("bulk", [
            [("pin_topic", a), ("pin_topic", b), ("unpin_topic", a)], [("pin_topic", c)]])
        assert call_write("pin_topic", coords(bulk, 1, 0))["status"] == "conflict"
        kept = call_write("pin_topic", coords(bulk, 0, 0))
        assert kept["status"] == "committed" and kept["changed"] is True
        # A separate real canonical operation invalidates the second snapshot.
        interference = prepare_group("single", [[("pin_topic", b)]])
        external_write = call_write("pin_topic", coords(interference, 0, 0))
        assert external_write["status"] == "committed" and external_write["changed"] is True
        stale = call_write("pin_topic", coords(bulk, 0, 1))
        assert stale["status"] == "stale" and "changed" not in stale
        skipped = call_write("unpin_topic", coords(bulk, 0, 2))
        assert skipped["status"] == "skipped" and "commandId" not in skipped
        assert call_write("pin_topic", coords(bulk, 2, 0))["status"] == "conflict"
        independent = call_write("pin_topic", coords(bulk, 1, 0))
        assert independent["status"] == "committed" and independent["changed"] is True
        reset_introspection_budget()
        with fixture_lock:
            deliveries_before_status = len(deliveries)
        summary = progress(bulk)
        assert summary["mode"] == "bulk" and summary["transport"] == "published"
        assert states(summary) == [["committed", "stale", "skipped"], ["committed"]]
        assert [group["status"] for group in summary["targets"]] == ["partial", "completed"]
        assert summary["targets"][0]["steps"][0]["commandId"] == kept["commandId"]
        assert summary["targets"][0]["steps"][2]["code"] == "previous-step-failed"
        assert summary["targets"][1]["steps"][0]["commandId"] == independent["commandId"]
        assert summary["nextCursor"] is None
        assert progress(bulk) == summary
        with fixture_lock:
            assert len(deliveries) == deliveries_before_status

        # R4-02: lose the initial task-progress response, recover that exact
        # observation (not a command or a newly issued read), and verify the
        # immutable task/cursor identity before and after pagination.
        reset_introspection_budget()
        first_args = {"taskId": bulk["taskId"]}
        lost = mcp(token, "tools/call", {"name": "read_task_status", "arguments": first_args},
            lose_initial=True).json()["result"]["structuredContent"]
        assert lost["status"] == "outcome-unknown" and lost["code"] == "transport-unavailable"
        Draft202012Validator(all_by_name["read_task_status"]["outputSchema"]).validate(lost)
        def recover_progress(observation_id, args):
            reset_introspection_budget()
            state = mcp(token, "tools/call", {"name": "read_request_status",
                "arguments": {"requestId": observation_id}}).json()["result"]["structuredContent"]
            Draft202012Validator(all_by_name["read_request_status"]["outputSchema"]).validate(state)
            assert state["requestId"] == observation_id and state["status"] == "read-ok"
            assert state["code"] == "task-progress" and "receipt" not in state
            value = state["taskProgress"]
            assert value["requestId"] == observation_id and value["taskId"] == args["taskId"]
            assert value["transport"] == state["transport"] == "published"
            Draft202012Validator(all_by_name["read_task_status"]["outputSchema"]).validate(value)
            reset_introspection_budget()
            replay = client.post(origin + "/api/forum-control/request", headers={"Authorization": "Bearer " + token},
                data={"version": 1, "tool": "read_task_status", "requestId": observation_id, "arguments": args})
            assert replay.status == 200 and replay.json() == value
            return value

        def reject_observation_conflict(observation_id, args):
            reset_introspection_budget()
            response = client.post(origin + "/api/forum-control/request", headers={"Authorization": "Bearer " + token},
                data={"version": 1, "tool": "read_task_status", "requestId": observation_id, "arguments": args})
            assert response.status == 200
            value = response.json()
            assert value == {"requestId": observation_id, "status": "conflict", "code": "request-id-conflict"}
            Draft202012Validator(all_by_name["read_task_status"]["outputSchema"]).validate(value)

        recovered_page = recover_progress(lost["requestId"], first_args)
        assert recovered_page["nextCursor"] is not None
        reject_observation_conflict(lost["requestId"], {"taskId": compound["taskId"]})
        next_args = {**first_args, "cursor": recovered_page["nextCursor"]}
        reject_observation_conflict(lost["requestId"], next_args)
        reset_introspection_budget()
        next_lost = mcp(token, "tools/call", {"name": "read_task_status", "arguments": next_args},
            lose_initial=True).json()["result"]["structuredContent"]
        assert next_lost["status"] == "outcome-unknown" and next_lost["requestId"] != lost["requestId"]
        next_page = recover_progress(next_lost["requestId"], next_args)
        assert next_page["nextCursor"] is None
        reject_observation_conflict(next_lost["requestId"], first_args)
        reset_introspection_budget()
        invalid_args = {**first_args, "cursor": "invalid-cursor"}
        invalid = mcp(token, "tools/call", {"name": "read_task_status", "arguments": invalid_args}).json()["result"]["structuredContent"]
        assert invalid["status"] == "conflict" and invalid["code"] == "invalid-task-cursor"
        Draft202012Validator(all_by_name["read_task_status"]["outputSchema"]).validate(invalid)
        reset_introspection_budget()
        invalid_status = mcp(token, "tools/call", {"name": "read_request_status",
            "arguments": {"requestId": invalid["requestId"]}}).json()["result"]["structuredContent"]
        assert invalid_status == {**invalid, "transport": "unavailable"}
        Draft202012Validator(all_by_name["read_request_status"]["outputSchema"]).validate(invalid_status)
        reset_introspection_budget()
        assert client.post(origin + "/api/forum-control/recover", headers={"Authorization": "Bearer " + token},
            data={"requestId": lost["requestId"]}).status == 409
        with fixture_lock:
            assert len(deliveries) == deliveries_before_status
            assert all(json.loads(item["body"])["requestId"] not in (lost["requestId"], next_lost["requestId"])
                for item in comments)
        print("FORUM_CONTROL_BROWSER r4-task-progress-observation-correlation", flush=True)
        reset_introspection_budget()
        assert is_pinned(a) and is_pinned(b) and is_pinned(c)
        assert [e["eventId"] for e in events_for(a)] == [kept["eventId"], second["eventId"], first["eventId"]]
        assert [e["eventId"] for e in events_for(b)] == [external_write["eventId"]]
        assert [e["eventId"] for e in events_for(c)] == [independent["eventId"]]
        assert all("stage-e-topic" not in item["body"] for item in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-e-bulk-partial-skipped-independent", flush=True)
        pending, held = interrupted_read(token, "read_category", {"categoryId": "stage-b-category"}, "read_category", lose_initial=True)
        state = mcp(token, "tools/call", {"name": "read_request_status",
            "arguments": {"requestId": pending["requestId"]}}).json()["result"]["structuredContent"]
        assert state["status"] == "pending" and state["requestId"] == pending["requestId"]
        deliver(held)
        published_before_revoke = await_terminal(token, state)
        assert published_before_revoke["requestId"] == pending["requestId"]
        assert published_before_revoke["status"] == "read-ok" and "result" in published_before_revoke
        reset_introspection_budget()
        rotated = form("token", grant_type="refresh_token", refresh_token=both["refresh_token"], resource=resource)
        assert rotated.status == 200, "Native refresh failed"
        next_token = rotated.json()
        assert next_token["refresh_token"] != both["refresh_token"]
        assert form("revoke", token=next_token["refresh_token"], token_type_hint="refresh_token").ok
        assert mcp(next_token["access_token"], "tools/list", {}).status == 401
        assert mcp(next_token["access_token"], "tools/call", {"name": "read_request_status",
            "arguments": {"requestId": request_id}}).status == 401
        assert mcp(next_token["access_token"], "tools/call", {"name": "read_request_status",
            "arguments": {"requestId": pending["requestId"]}}).status == 401
        assert form("token", grant_type="refresh_token", refresh_token=next_token["refresh_token"], resource=resource).status >= 400
        print("FORUM_CONTROL_BROWSER scoped-tools-refresh-revoke", flush=True)
        reset_introspection_budget()
        # Rebinding may see only existing retained receipts, not old prepared
        # arguments or undispatched/skipped private task entries.
        rebound = mint(page, [read])["access_token"]
        denied = mcp(rebound, "tools/call", {"name": "read_request_status", "arguments": {"requestId": pending["requestId"]}})
        assert denied.status == 401 or (denied.status == 200 and denied.json()["result"]["isError"] is True)
        retained = progress(bulk, rebound)
        assert retained["coverage"] == "receipts-only"
        assert states(retained) == [["committed", "stale"], ["committed"]]
        assert retained["targets"][0]["steps"][0]["commandId"] == kept["commandId"]
        # Two identical operations on distinct resources can be reconciled
        # from taskId alone, even with a new read-only Owner grant.
        for group, expected in [(retained["targets"][0], kept), (retained["targets"][1], independent)]:
            step = group["steps"][0]
            assert step["op"] == "pin_topic" and step["requestId"] == expected["requestId"]
            assert "args" not in step and "preconditions" not in step
            status = observe_publication(rebound, "read_request_status", {"requestId": step["requestId"]})
            assert status["receipt"]["target"] == expected["target"]
        assert kept["target"]["id"] != independent["target"]["id"]
        negative_step = retained["targets"][0]["steps"][1]
        assert negative_step["status"] == "stale" and negative_step["requestId"] == stale["requestId"]
        negative_status = observe_publication(rebound, "read_request_status", {"requestId": negative_step["requestId"]})
        Draft202012Validator(all_by_name["read_request_status"]["outputSchema"]).validate(negative_status)
        negative = negative_status["receipt"]
        assert negative["attemptedTarget"] == {"kind": "topic", "id": b}
        assert set(negative) == {"requestId", "taskId", "commandId", "op", "status", "code", "attemptedTarget"}
        Draft202012Validator(all_by_name["pin_topic"]["outputSchema"]).validate(negative)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-e-rebound-minimal-receipts", flush=True)

        reset_introspection_budget()
        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        mixed = prepare_group("compound", [[("close_topic", a), ("unpin_topic", a), ("reopen_topic", a)]])
        assert mixed["targets"][0]["steps"][1]["after"] == [0]
        assert mixed["targets"][0]["steps"][2]["after"] == [0, 1]
        receipts = []
        for index, op in enumerate(("close_topic", "unpin_topic", "reopen_topic")):
            result = call_write(op, coords(mixed, 0, index))
            assert result["status"] == "committed" and result["changed"] is True
            receipts.append(result)
        reset_introspection_budget()
        projection = completed_tool("read_topic", {"topicId": a})["result"]["projection"]
        assert projection["isClosed"] is False and projection["isPinned"] is False
        assert str(projection["closureVersion"]) == receipts[2]["version"]
        assert int(receipts[2]["version"]) == int(receipts[0]["version"]) + 1
        assert states(progress(mixed)) == [["committed", "committed", "committed"]]
        actual = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
            if e["eventId"] in {result["eventId"] for result in receipts}]
        assert [e["action"] for e in actual] == ["topic.reopened", "topic.unpinned", "topic.closed"]
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-mixed-topic-flags", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        solution_args = {"topicId": a, "postId": a + "-answer"}
        solution = prepare_group("compound", [[("set_best_answer", solution_args), ("set_topic_solved", a), ("pin_topic", a)]])
        assert solution["targets"][0]["steps"][1]["after"] == [0]
        answer = call_write("set_best_answer", coords(solution, 0, 0))
        solved = call_write("set_topic_solved", coords(solution, 0, 1))
        pinned = call_write("pin_topic", coords(solution, 0, 2))
        assert answer["status"] == solved["status"] == pinned["status"] == "committed"
        assert answer["changed"] and solved["changed"] and pinned["changed"]
        assert answer["supersededSignalIds"] == solved["supersededSignalIds"] == []
        assert int(solved["version"]) == int(answer["version"]) + 1
        assert call_write("set_best_answer", coords(solution, 0, 0)) == answer
        reset_introspection_budget()
        projection = completed_tool("read_topic", {"topicId": a})["result"]["projection"]
        assert projection["bestAnswerPostId"] == solution_args["postId"]
        assert projection["isSolved"] is True and projection["isPinned"] is True
        assert states(progress(solution)) == [["committed", "committed", "committed"]]
        noop_task = prepare_group("single", [[("set_best_answer", solution_args)]])
        noop = call_write("set_best_answer", coords(noop_task, 0, 0))
        assert noop["status"] == "committed" and noop["changed"] is False and "eventId" not in noop
        assert noop["version"] == solved["version"] and noop["supersededSignalIds"] == []
        reset_introspection_budget()
        actual = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
            if e["eventId"] in {answer["eventId"], solved["eventId"], pinned["eventId"]}]
        assert [e["action"] for e in actual] == ["topic.pinned", "topic.solved", "topic.bestAnswerChanged"]
        assert all("stage-f-private-answer" not in item["body"] for item in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-solution-causal", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        for inspection_name, inspection_args, expected in [
            ("inspect_correct_topic_title_locale", {"topicId": a, "sourceLocale": "und"}, "conflict"),
            ("inspect_correct_post_locale", {"topicId": b, "postId": a + "-answer", "sourceLocale": "ru"}, "denied"),
        ]:
            rejected = mcp(token, "tools/call", {"name": inspection_name,
                "arguments": inspection_args}).json()["result"]["structuredContent"]
            rejected = await_terminal(token, rejected)
            assert rejected["status"] == expected and "inspection" not in rejected
        reset_introspection_budget()
        title_args = {"topicId": a, "sourceLocale": "he"}
        post_args = {"topicId": a, "postId": a + "-answer", "sourceLocale": "ru"}
        locale_task = prepare_group("compound", [[("correct_topic_title_locale", title_args), ("correct_post_locale", post_args)]])
        assert locale_task["targets"][0]["steps"][1]["after"] == [0]
        title_receipt = call_write("correct_topic_title_locale", coords(locale_task, 0, 0))
        post_receipt = call_write("correct_post_locale", coords(locale_task, 0, 1))
        assert title_receipt["status"] == post_receipt["status"] == "committed"
        assert title_receipt["changed"] and post_receipt["changed"]
        assert title_receipt["target"] == {"kind": "topic", "id": a}
        assert post_receipt["target"] == {"kind": "post", "id": a + "-answer"}
        assert "version" not in title_receipt and "version" not in post_receipt
        assert call_write("correct_post_locale", coords(locale_task, 0, 1)) == post_receipt
        reset_introspection_budget()
        projection = completed_tool("read_topic", {"topicId": a})["result"]["projection"]
        assert projection["title"]["id"] == title_receipt["revisionId"]
        assert projection["title"]["sourceLocale"] == "he"
        assert projection["title"]["originalContent"] == a + "-private-title"
        corrected = next(p for p in projection["posts"] if p["id"] == a + "-answer")
        assert corrected["body"]["id"] == post_receipt["revisionId"]
        assert corrected["body"]["sourceLocale"] == "ru"
        assert corrected["body"]["originalContent"] == "stage-f-private-answer"
        assert states(progress(locale_task)) == [["committed", "committed"]]
        noop_task = prepare_group("single", [[("correct_post_locale", post_args)]])
        noop = call_write("correct_post_locale", coords(noop_task, 0, 0))
        assert noop["status"] == "committed" and noop["changed"] is False
        assert noop["revisionId"] == post_receipt["revisionId"] and "eventId" not in noop
        reset_introspection_budget()
        actual = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
            if e["eventId"] in {title_receipt["eventId"], post_receipt["eventId"]}]
        assert [e["action"] for e in actual] == ["post.sourceLocaleCorrected", "topic.sourceLocaleCorrected"]
        assert all("stage-f-private-answer" not in item["body"] for item in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-source-locale", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        topic_hide = {"topicId": a, "reason": "Temporary moderation"}
        post_hide = {"topicId": a, "postId": a + "-answer", "reason": "Individual moderation"}
        topic_restore = {"topicId": a, "reason": "Topic review complete"}
        post_restore = {"topicId": a, "postId": a + "-answer", "reason": "Post review complete"}
        # Both operations are individually valid now, but the first would
        # make the second impossible before an external change occurs.
        rejected_steps = []
        for op, args in [("hide_topic", topic_hide), ("close_topic", {"topicId": a})]:
            reset_introspection_budget()
            rejected_steps.append(completed_tool("inspect_" + op, args)["inspection"]["inspectionId"])
        reset_introspection_budget()
        rejected = await_terminal(token, mcp(token, "tools/call", {"name": "prepare_task", "arguments": {
            "mode": "compound", "targets": [{"steps": rejected_steps}]}}).json()["result"]["structuredContent"])
        assert rejected["status"] == "conflict" and rejected["code"] == "incompatible-task-sequence"
        assert "task" not in rejected
        reset_introspection_budget()
        visibility_task = prepare_group("compound", [[("hide_post", post_hide), ("hide_topic", topic_hide),
            ("restore_topic", topic_restore), ("restore_post", post_restore)]])
        assert visibility_task["targets"][0]["steps"][3]["after"] == [0, 1, 2]
        receipts = []
        for index, op in enumerate(("hide_post", "hide_topic", "restore_topic", "restore_post")):
            receipt = call_write(op, coords(visibility_task, 0, index))
            assert receipt["status"] == "committed" and receipt["changed"]
            assert receipt["target"] == {"kind": "post" if op.endswith("_post") else "topic",
                "id": a + "-answer" if op.endswith("_post") else a}
            receipts.append(receipt)
            if index == 1:
                reset_introspection_budget()
                hidden = completed_tool("inspect_hidden_post", {"topicId": a, "postId": a + "-answer"})["result"]["projection"]
                assert hidden["isHidden"] and hidden["topicHidden"]
                assert hidden["lastEvent"]["reason"] == post_hide["reason"]
                assert "originalContent" not in hidden and "body" not in hidden
            if index == 2:
                reset_introspection_budget()
                projection = completed_tool("read_topic", {"topicId": a})["result"]["projection"]
                tombstone = next(p for p in projection["posts"] if p["id"] == a + "-answer")
                assert tombstone["kind"] == "hidden" and "body" not in tombstone
        assert [r["version"] for r in receipts] == ["1", "1", "2", "2"]
        assert call_write("restore_post", coords(visibility_task, 0, 3)) == receipts[3]
        reset_introspection_budget()
        projection = completed_tool("read_topic", {"topicId": a})["result"]["projection"]
        restored = next(p for p in projection["posts"] if p["id"] == a + "-answer")
        assert restored["body"]["originalContent"] == "stage-f-private-answer"
        assert restored["body"]["id"] == post_receipt["revisionId"]
        assert states(progress(visibility_task)) == [["committed"] * 4]
        noop_task = prepare_group("single", [[("restore_post", post_restore)]])
        noop = call_write("restore_post", coords(noop_task, 0, 0))
        assert noop["status"] == "committed" and noop["changed"] is False and noop["version"] == "2" and "eventId" not in noop
        reset_introspection_budget()
        actual = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
            if e["eventId"] in {r["eventId"] for r in receipts}]
        assert [e["action"] for e in actual] == ["post.restored", "topic.restored", "topic.hidden", "post.hidden"]
        assert all("stage-f-private-answer" not in str(e) for e in actual)
        assert all("stage-f-private-answer" not in item["body"] for item in comments)
        assert not fixture_errors
        reset_introspection_budget()
        standalone_hide = prepare_group("single", [[("hide_post", post_hide)]])
        standalone_hidden = call_write("hide_post", coords(standalone_hide, 0, 0))
        assert standalone_hidden["status"] == "committed" and standalone_hidden["version"] == "3"
        reset_introspection_budget()
        standalone_restore = prepare_group("single", [[("restore_post", post_restore)]])
        baseline = {p["name"]: p["value"] for p in standalone_restore["targets"][0]["steps"][0]["preconditions"]}
        assert baseline["targetHidden"] is True and baseline["targetVisibilityVersion"] == 3
        standalone_restored = call_write("restore_post", coords(standalone_restore, 0, 0))
        assert standalone_restored["status"] == "committed" and standalone_restored["version"] == "4"
        reset_introspection_budget()
        rejected = mcp(token, "tools/call", {"name": "inspect_hide_post",
            "arguments": {"topicId": a, "postId": a + "-answer", "reason": " "}}).json()["result"]["structuredContent"]
        rejected = await_terminal(token, rejected)
        assert rejected["status"] == "conflict" and "inspection" not in rejected
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-visibility", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        help_id = "stage-f-help-moderation"
        moderation_args = [{"topicId": help_id, "status": status, "outdatedReason": reason}
            for status, reason in [("needs-review", None), ("outdated", "  Unsupported   release  "), (None, None)]]
        moderation_task = prepare_group("compound", [[("set_help_solution_moderation", args) for args in moderation_args]])
        baselines = [{p["name"]: p["value"] for p in step["preconditions"]} for step in moderation_task["targets"][0]["steps"]]
        needs = set(json.loads(baselines[0]["affectedSignalIds"]))
        both_signals = set(json.loads(baselines[1]["affectedSignalIds"]))
        assert len(needs) == 1 and len(both_signals) == 2 and needs < both_signals
        moderation_receipts = []
        reset_introspection_budget()
        for index in range(3):
            receipt = call_write("set_help_solution_moderation", coords(moderation_task, 0, index))
            assert receipt["status"] == "committed" and receipt["changed"] and receipt["target"] == {"kind": "topic", "id": help_id}
            assert set(receipt["supersededSignalIds"]) == [needs, both_signals - needs, set()][index]
            assert "eventId" in receipt
            moderation_receipts.append(receipt)
            reset_introspection_budget()
            projection = completed_tool("read_topic", {"topicId": help_id})["result"]["projection"]
            answer = next(p for p in projection["posts"] if p["id"] == help_id + "-answer")
            assert answer.get("solutionModerationStatus") == moderation_args[index]["status"]
            if index == 1:
                assert answer["solutionOutdatedReason"] == "Unsupported release"
        assert int(moderation_receipts[0]["version"]) < int(moderation_receipts[1]["version"]) < int(moderation_receipts[2]["version"])
        assert call_write("set_help_solution_moderation", coords(moderation_task, 0, 2)) == moderation_receipts[2]
        assert states(progress(moderation_task)) == [["committed"] * 3]
        reset_introspection_budget()
        noop_task = prepare_group("single", [[("set_help_solution_moderation", moderation_args[2])]])
        noop = call_write("set_help_solution_moderation", coords(noop_task, 0, 0))
        assert noop["status"] == "committed" and noop["changed"] is False and noop["supersededSignalIds"] == []
        assert noop["version"] == moderation_receipts[2]["version"] and "eventId" not in noop
        reset_introspection_budget()
        actual = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"]
            if e["eventId"] in {r["eventId"] for r in moderation_receipts}]
        assert len(actual) == 3 and all(e["action"] == "help.solutionModerationChanged" for e in actual)
        assert all("stage-f-private-help-signal" not in item["body"] and "stage-f-private-outdated-signal" not in item["body"] for item in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-help-moderation", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        duplicate_id = "stage-f-help-duplicate"
        duplicate_task = prepare_group("compound", [[("confirm_help_duplicate", {"topicId": duplicate_id, "originalTopicId": help_id}),
            ("close_topic", duplicate_id)]])
        duplicate_baseline = {p["name"]: p["value"] for p in duplicate_task["targets"][0]["steps"][0]["preconditions"]}
        assert duplicate_baseline["relationshipId"] is None
        affected = json.loads(duplicate_baseline["affectedSignalIds"])
        assert len(affected) == 1
        confirmed = call_write("confirm_help_duplicate", coords(duplicate_task, 0, 0))
        assert confirmed["status"] == "committed" and confirmed["changed"]
        assert confirmed["target"] == {"kind": "topic", "id": duplicate_id}
        assert confirmed["supersededSignalIds"] == affected and confirmed["appealId"] is None and confirmed["appealOutcome"] is None
        reset_introspection_budget()
        closed = call_write("close_topic", coords(duplicate_task, 0, 1))
        assert closed["status"] == "committed"
        projection = completed_tool("read_topic", {"topicId": duplicate_id})["result"]["projection"]
        assert projection["duplicateRelationshipId"] == confirmed["relationshipId"] and projection["duplicateOf"]["id"] == help_id
        assert projection["isClosed"] is True
        assert states(progress(duplicate_task)) == [["committed", "committed"]]
        reset_introspection_budget()
        removal_task = prepare_group("single", [[("remove_help_duplicate", duplicate_id)]])
        removed = call_write("remove_help_duplicate", coords(removal_task, 0, 0))
        assert removed["status"] == "committed" and removed["relationshipId"] == confirmed["relationshipId"]
        assert removed["appealId"] is None and removed["appealOutcome"] is None and removed["supersededSignalIds"] == []
        assert int(removed["version"]) > int(confirmed["version"])
        reset_introspection_budget()
        projection = completed_tool("read_topic", {"topicId": duplicate_id})["result"]["projection"]
        assert projection.get("duplicateRelationshipId") is None and projection["isClosed"] is True
        review_receipts = []
        for resolution in ("accepted", "rejected"):
            reset_introspection_budget()
            review_topic = "stage-f-help-appeal-" + resolution
            inspected = completed_tool("inspect_remove_help_duplicate", {"topicId": review_topic})["inspection"]
            baseline = {p["name"]: p["value"] for p in inspected["preconditions"]}
            appeal_id, relationship_id = baseline["pendingAppealId"], baseline["relationshipId"]
            assert appeal_id and relationship_id
            review_task = prepare_group("single", [[("resolve_help_duplicate_appeal", {"topicId": review_topic,
                "appealId": appeal_id, "resolution": resolution})]])
            reviewed = call_write("resolve_help_duplicate_appeal", coords(review_task, 0, 0))
            assert reviewed["status"] == "committed" and reviewed["target"] == {"kind": "help-duplicate-appeal", "id": appeal_id}
            assert reviewed["appealId"] == appeal_id and reviewed["appealOutcome"] == resolution
            assert reviewed["relationshipId"] == relationship_id and reviewed["supersededSignalIds"] == []
            assert call_write("resolve_help_duplicate_appeal", coords(review_task, 0, 0)) == reviewed
            review_receipts.append(reviewed)
            reset_introspection_budget()
            projection = completed_tool("read_topic", {"topicId": review_topic})["result"]["projection"]
            assert projection.get("duplicateRelationshipId") == (None if resolution == "accepted" else relationship_id)
            assert projection["duplicateDisputed"] is False
        reset_introspection_budget()
        appeal_removal_topic = "stage-f-help-remove-appeal"
        appeal_removal_task = prepare_group("single", [[("remove_help_duplicate", appeal_removal_topic)]])
        baseline = {p["name"]: p["value"] for p in appeal_removal_task["targets"][0]["steps"][0]["preconditions"]}
        appeal_removed = call_write("remove_help_duplicate", coords(appeal_removal_task, 0, 0))
        assert appeal_removed["status"] == "committed" and appeal_removed["appealId"] == baseline["pendingAppealId"]
        assert appeal_removed["relationshipId"] == baseline["relationshipId"] and appeal_removed["appealOutcome"] == "accepted"
        reset_introspection_budget()
        all_ids = {receipt["eventId"] for receipt in [confirmed, removed, *review_receipts, appeal_removed]}
        history = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"] if e["eventId"] in all_ids]
        assert {e["eventId"] for e in history} == all_ids
        assert [e["action"] for e in history] == ["help.duplicateRemoved", "help.duplicateAppealResolved",
            "help.duplicateAppealResolved", "help.duplicateRemoved", "help.duplicateConfirmed"]
        assert all("stage-f-private-duplicate-appeal" not in str(e) for e in history)
        assert all("stage-f-private-duplicate-appeal" not in item["body"] for item in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-help-duplicate", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        def pending_signals(group, target):
            projection = completed_tool("read_attention_signals", {"group": group})["result"]["projection"]
            return [item["id"] for item in projection["cases"] if item["topicId"] == target and item.get("kind") == group]
        details_id = "stage-f-signal-details"
        # M-02: retained Attention receipt must not disclose the now-hidden
        # target. Restore before the existing Help lifecycle scenario.
        signal_args = {"group": "needs-details"}
        signal_snapshot = completed_tool("read_attention_signals", signal_args)
        original_cases = signal_snapshot["result"]["projection"]["cases"]
        assert any(case["topicId"] == details_id and case["explanation"] == "stage-f-private-signal-review"
            for case in original_cases)
        assert_read_replay(signal_snapshot, signal_args, "read-ok")
        reset_introspection_budget()
        hide_details = prepare_group("single", [[("hide_topic", {"topicId": details_id, "reason": "Final freshness check"})]])
        assert call_write("hide_topic", coords(hide_details, 0, 0))["status"] == "committed"
        assert_read_replay(signal_snapshot, signal_args, "stale")
        reset_introspection_budget()
        current_signals = completed_tool("read_attention_signals", signal_args)["result"]["projection"]["cases"]
        assert all(case["topicId"] != details_id for case in current_signals)
        reset_introspection_budget()
        restore_details = prepare_group("single", [[("restore_topic", {"topicId": details_id, "reason": "Final freshness check complete"})]])
        assert call_write("restore_topic", coords(restore_details, 0, 0))["status"] == "committed"
        reset_introspection_budget()
        details = pending_signals("needs-details", details_id)
        assert len(details) == 2
        details_task = prepare_group("compound", [[("resolve_help_signal", {"topicId": details_id, "signalId": details[0], "resolution": "accepted"}),
            ("close_topic", details_id)]])
        details_receipt = call_write("resolve_help_signal", coords(details_task, 0, 0))
        assert details_receipt["status"] == "committed" and details_receipt["changed"]
        assert details_receipt["target"] == {"kind": "help-signal", "id": details[0]}
        assert details_receipt["signalKind"] == details_receipt["signalEffect"] == "needs-details"
        assert details_receipt["signalOutcome"] == "accepted" and details_receipt["supersededSignalIds"] == [details[1]]
        reset_introspection_budget()
        assert call_write("close_topic", coords(details_task, 0, 1))["status"] == "committed"
        assert states(progress(details_task)) == [["committed", "committed"]]
        assert completed_tool("read_topic", {"topicId": details_id})["result"]["projection"]["needsDetails"] is True
        assert pending_signals("needs-details", details_id) == []
        reset_introspection_budget()
        solution_id = "stage-f-signal-solution"
        needs = pending_signals("needs-review", solution_id)
        outdated = pending_signals("solution-outdated", solution_id)
        assert len(needs) == len(outdated) == 1
        # R2-01: native visibility controls apply to retained inspection,
        # preparation and preparation-page receipts, not only ordinary reads.
        protected_args = {"topicId": solution_id, "signalId": outdated[0], "resolution": "accepted"}
        protected_inspection = completed_tool("inspect_resolve_help_signal", protected_args)
        assert any(c["name"] == "signalReason" and c["value"] == "stage-f-private-signal-review"
            for c in protected_inspection["inspection"]["preconditions"])
        protected_prepare_args = {"mode": "single", "targets": [{"steps": [protected_inspection["inspection"]["inspectionId"]]}]}
        protected_prepare = completed_tool("prepare_task", protected_prepare_args)
        protected_page_args = {"taskId": protected_prepare["task"]["taskId"]}
        protected_page = completed_tool("read_task_status", protected_page_args)
        assert protected_page["task"] == protected_prepare["task"]
        protected_replays = [
            ("inspect_resolve_help_signal", protected_args, protected_inspection),
            ("prepare_task", protected_prepare_args, protected_prepare),
            ("read_task_status", protected_page_args, protected_page),
        ]
        for tool, args, original in protected_replays:
            assert_read_replay(original, args, "read-ok", tool=tool)
        reset_introspection_budget()
        hidden_solution = prepare_group("single", [[("hide_topic", {"topicId": solution_id, "reason": "Retained projection freshness"})]])
        assert call_write("hide_topic", coords(hidden_solution, 0, 0))["status"] == "committed"
        for tool, args, original in protected_replays:
            assert_read_replay(original, args, "denied", tool=tool, code="target-unavailable")
        reset_introspection_budget()
        denied_page = await_terminal(token, mcp(token, "tools/call",
            {"name": "read_task_status", "arguments": protected_page_args}).json()["result"]["structuredContent"])
        assert denied_page["status"] in ("denied", "stale") and "task" not in denied_page
        reset_introspection_budget()
        restored_solution = prepare_group("single", [[("restore_topic", {"topicId": solution_id, "reason": "Retained projection freshness complete"})]])
        assert call_write("restore_topic", coords(restored_solution, 0, 0))["status"] == "committed"
        reset_introspection_budget()
        solution_task = prepare_group("compound", [[("resolve_help_signal", {"topicId": solution_id, "signalId": needs[0], "resolution": "accepted"}),
            ("resolve_help_signal", {"topicId": solution_id, "signalId": outdated[0], "resolution": "accepted"})]])
        review_receipts = [details_receipt]
        reset_introspection_budget()
        for index, effect in enumerate(["needs-review", "outdated"]):
            reviewed = call_write("resolve_help_signal", coords(solution_task, 0, index))
            assert reviewed["status"] == "committed" and reviewed["signalOutcome"] == "accepted"
            assert reviewed["signalEffect"] == effect and reviewed["supersededSignalIds"] == []
            assert reviewed["relationshipId"] is None
            review_receipts.append(reviewed)
            projection = completed_tool("read_topic", {"topicId": solution_id})["result"]["projection"]
            answer = next(p for p in projection["posts"] if p["id"] == solution_id + "-answer")
            assert answer["solutionModerationStatus"] == effect
            if effect == "outdated":
                assert answer["solutionOutdatedReason"] == "stage-f-private-signal-review"
            reset_introspection_budget()
        assert int(review_receipts[-1]["version"]) > int(review_receipts[-2]["version"])
        assert states(progress(solution_task)) == [["committed", "committed"]]
        reset_introspection_budget()
        for target, group, requested, outcome, effect in [
            ("stage-f-signal-duplicate", "duplicate", "accepted", "accepted", "duplicate"),
            ("stage-f-signal-reject", "needs-details", "rejected", "rejected", "none"),
            ("stage-f-signal-retained", "needs-details", "accepted", "superseded", "none"),
        ]:
            ids = pending_signals(group, target)
            assert len(ids) == 1
            signal_task = prepare_group("single", [[("resolve_help_signal", {"topicId": target, "signalId": ids[0], "resolution": requested})]])
            baseline = {p["name"]: p["value"] for p in signal_task["targets"][0]["steps"][0]["preconditions"]}
            assert baseline["signalOutcome"] == outcome and baseline["signalEffect"] == effect
            reviewed = call_write("resolve_help_signal", coords(signal_task, 0, 0))
            assert reviewed["status"] == "committed" and reviewed["signalOutcome"] == outcome and reviewed["signalEffect"] == effect
            assert reviewed["target"] == {"kind": "help-signal", "id": ids[0]}
            assert reviewed["supersededSignalIds"] == (ids if outcome == "superseded" else [])
            assert call_write("resolve_help_signal", coords(signal_task, 0, 0)) == reviewed
            review_receipts.append(reviewed)
            reset_introspection_budget()
            projection = completed_tool("read_topic", {"topicId": target})["result"]["projection"]
            if effect == "duplicate":
                assert projection["duplicateOf"]["id"] == "stage-f-signal-original"
                assert projection["duplicateRelationshipId"] == reviewed["relationshipId"]
            else:
                assert reviewed["relationshipId"] is None and projection["needsDetails"] == (outcome == "superseded")
            assert pending_signals(group, target) == []
            reset_introspection_budget()
        ids = {receipt["eventId"] for receipt in review_receipts}
        actual = [e for e in completed_tool("read_admin_history", {})["result"]["projection"]["events"] if e["eventId"] in ids]
        assert {e["eventId"] for e in actual} == ids and all(e["action"] == "help.signalReviewed" for e in actual)
        assert all("stage-f-private-signal-review" not in str(e) and "stage-f-private-retained-signal" not in str(e) for e in actual)
        assert all("stage-f-private-signal-review" not in item["body"] and "stage-f-private-retained-signal" not in item["body"] for item in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-help-signal-review", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        def structure_write(op, args):
            task = prepare_group("single", [[(op, args)]])
            receipt = call_write(op, coords(task, 0, 0))
            assert receipt["status"] == "committed"
            assert call_write(op, coords(task, 0, 0)) == receipt
            reset_introspection_budget()
            return receipt
        category_task = prepare_group("compound", [[("create_category", {"name": "Stage F structure A"}),
            ("create_category", {"name": "Stage F structure B"})]])
        category_a = call_write("create_category", coords(category_task, 0, 0))
        assert category_a["status"] == "committed" and category_a["changed"]
        reset_introspection_budget()
        category_b = call_write("create_category", coords(category_task, 0, 1))
        assert category_b["status"] == "committed" and category_b["changed"]
        assert int(category_b["version"]) == int(category_a["version"]) + 1
        assert int(category_b["sortPosition"]) == int(category_a["sortPosition"]) + 1
        assert states(progress(category_task)) == [["committed", "committed"]]
        aid, bid = category_a["target"]["id"], category_b["target"]["id"]
        assert aid != bid and category_a["parentCategoryId"] is None
        reset_introspection_budget()
        cat_rename = structure_write("rename_category", {"categoryId": aid, "name": "  Stage F renamed category  "})
        cat_reorder = structure_write("reorder_category", {"categoryId": aid, "direction": "down"})
        assert cat_reorder["neighborId"] == bid and cat_reorder["sortPosition"] == category_b["sortPosition"]
        assert cat_reorder["neighborPosition"] == category_a["sortPosition"]
        category_read = completed_tool("read_category", {"categoryId": aid})["result"]["projection"]
        assert category_read["category"]["name"] == "Stage F renamed category"
        assert category_read["structureVersion"] == cat_reorder["version"]
        reset_introspection_budget()
        section_task = prepare_group("compound", [[("create_section", {"categoryId": aid, "name": "Stage F structure section A"}),
            ("create_section", {"categoryId": aid, "name": "Stage F structure section B"})]])
        sa = call_write("create_section", coords(section_task, 0, 0))
        assert sa["status"] == "committed" and sa["parentCategoryId"] == aid and sa["sortPosition"] == "0"
        reset_introspection_budget()
        sb = call_write("create_section", coords(section_task, 0, 1))
        assert sb["status"] == "committed" and sb["parentCategoryId"] == aid and sb["sortPosition"] == "1"
        assert sa["target"]["id"] != sb["target"]["id"]
        sid = sa["target"]["id"]
        reset_introspection_budget()
        section_rename = structure_write("rename_section", {"sectionId": sid, "name": "Stage F renamed section"})
        section_reorder = structure_write("reorder_section", {"sectionId": sid, "direction": "down"})
        assert section_reorder["neighborId"] == sb["target"]["id"]
        assert section_reorder["sortPosition"] == "1" and section_reorder["neighborPosition"] == "0"
        moved_section = structure_write("reparent_section", {"sectionId": sid, "targetCategoryId": bid})
        assert moved_section["parentCategoryId"] == bid and moved_section["target"]["id"] == sid
        assert moved_section["sortPosition"] == "0"
        section_read = completed_tool("read_section", {"sectionId": sid})["result"]["projection"]
        assert section_read["category"]["id"] == bid and section_read["name"] == "Stage F renamed section"
        assert section_read["structureVersion"] == moved_section["version"]
        reset_introspection_budget()
        no_op = structure_write("reparent_section", {"sectionId": sid, "targetCategoryId": bid})
        assert no_op["changed"] is False and no_op["version"] == moved_section["version"] and "eventId" not in no_op
        boundary = structure_write("reorder_section", {"sectionId": sid, "direction": "up"})
        assert boundary["changed"] is False and boundary["neighborId"] is None and "eventId" not in boundary
        reserved = mcp(token, "tools/call", {"name": "inspect_rename_category", "arguments": {"categoryId": "help-solutions", "name": "Forbidden"}}).json()["result"]["structuredContent"]
        reserved = await_terminal(token, reserved)
        assert reserved["status"] == "denied"
        reset_introspection_budget()
        receipts = [category_a, category_b, cat_rename, cat_reorder, sa, sb, section_rename, section_reorder, moved_section]
        ids = {receipt["eventId"] for receipt in receipts}
        actual = [event for event in completed_tool("read_admin_history", {})["result"]["projection"]["events"] if event["eventId"] in ids]
        assert {event["eventId"] for event in actual} == ids
        assert [event["action"] for event in actual] == ["section.moved", "section.reordered", "section.renamed",
            "section.created", "section.created", "category.reordered", "category.renamed", "category.created", "category.created"]
        assert all("Stage F structure" not in item["body"] and "Stage F renamed" not in item["body"] for item in comments)
        assert not fixture_errors
        # The public inspection and duplicate check must use the same name
        # as the native writer, including whitespace normalization.
        for op, fields in [("create_category", {}), ("rename_category", {"categoryId": aid}),
                ("create_section", {"categoryId": aid}), ("rename_section", {"sectionId": sid})]:
            duplicate_steps = []
            for name in ("R3 canonical name", "  R3 canonical name  "):
                reset_introspection_budget()
                inspected = completed_tool("inspect_" + op, {**fields, "name": name})["inspection"]
                assert inspected["args"]["name"] == "R3 canonical name"
                duplicate_steps.append(inspected["inspectionId"])
            reset_introspection_budget()
            rejected = await_terminal(token, mcp(token, "tools/call", {"name": "prepare_task", "arguments": {
                "mode": "compound", "targets": [{"steps": duplicate_steps}]}}).json()["result"]["structuredContent"])
            assert rejected["status"] == "conflict" and rejected["code"] == "duplicate-task-step"
            assert "task" not in rejected
        print("FORUM_CONTROL_BROWSER stage-f-native-structure", flush=True)
        reset_introspection_budget()

        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        visible_topic = "stage-f-move-visible"
        hidden_topic = "stage-f-move-hidden"
        destination = sb["target"]["id"]
        original = completed_tool("read_topic", {"topicId": visible_topic})["result"]["projection"]
        move_task = prepare_group("compound", [[("reparent_section", {"sectionId": destination, "targetCategoryId": bid}),
            ("move_topic", {"topicId": visible_topic, "targetSectionId": destination}),
            ("close_topic", visible_topic)]])
        assert move_task["targets"][0]["steps"][1]["after"] == [0]
        assert move_task["targets"][0]["steps"][2]["after"] == [1]
        reset_introspection_budget()
        reparented = call_write("reparent_section", coords(move_task, 0, 0))
        assert reparented["status"] == "committed" and reparented["parentCategoryId"] == bid
        reset_introspection_budget()
        moved = call_write("move_topic", coords(move_task, 0, 1))
        assert moved["status"] == "committed" and moved["target"] == {"kind":"topic","id":visible_topic}
        assert moved["changed"] and moved["version"] == "1" and moved["structureVersion"] == reparented["version"]
        assert moved["oldSectionId"] == "stage-b-section" and moved["currentSectionId"] == destination
        assert moved["targetCategoryId"] == bid and moved["isHidden"] is False
        assert call_write("move_topic", coords(move_task, 0, 1)) == moved
        reset_introspection_budget()
        assert call_write("close_topic", coords(move_task, 0, 2))["status"] == "committed"
        assert states(progress(move_task)) == [["committed","committed","committed"]]
        current = completed_tool("read_topic", {"topicId":visible_topic})["result"]["projection"]
        assert current["sectionId"] == destination and current["isClosed"] is True
        assert current["title"] == original["title"] and current["posts"] == original["posts"]
        reset_introspection_budget()
        noop_task = prepare_group("single", [[("move_topic", {"topicId":visible_topic,"targetSectionId":destination})]])
        noop = call_write("move_topic", coords(noop_task,0,0))
        assert noop["status"] == "committed" and noop["changed"] is False and noop["version"] == moved["version"]
        assert noop["structureVersion"] == moved["structureVersion"] and "eventId" not in noop
        reset_introspection_budget()
        context = completed_tool("read_topic_move_context", {"topicId":hidden_topic})["result"]["projection"]
        assert context["isHidden"] is True and context["currentSection"]["id"] == "stage-b-section"
        assert "title" not in context and "posts" not in context and "authorName" not in context
        hidden_task = prepare_group("compound", [[("move_topic", {"topicId":hidden_topic,"targetSectionId":sid}),
            ("restore_topic", {"topicId":hidden_topic,"reason":"Stage F restore after Move"})]])
        prepared = {p["name"]:p["value"] for p in hidden_task["targets"][0]["steps"][0]["preconditions"]}
        assert prepared["isHidden"] is True and prepared["visibilityVersion"] == 1
        assert not ({"title","titleRevisionId","authorName","body"} & set(prepared))
        reset_introspection_budget()
        hidden_moved = call_write("move_topic", coords(hidden_task,0,0))
        assert hidden_moved["status"] == "committed" and hidden_moved["isHidden"] is True
        assert hidden_moved["currentSectionId"] == sid and hidden_moved["version"] == "1"
        assert "moveVisibility" not in hidden_moved and "title" not in hidden_moved
        reset_introspection_budget()
        context = completed_tool("read_topic_move_context", {"topicId":hidden_topic})["result"]["projection"]
        assert context["isHidden"] is True and context["currentSection"]["id"] == sid
        restored = call_write("restore_topic",coords(hidden_task,0,1))
        assert restored["status"] == "committed"
        reset_introspection_budget()
        current = completed_tool("read_topic", {"topicId":hidden_topic})["result"]["projection"]
        assert current["sectionId"] == sid and current["visibilityVersion"] == 2
        history = completed_tool("read_admin_history", {})["result"]["projection"]["events"]
        ids = {moved["eventId"],hidden_moved["eventId"]}
        actual = [e for e in history if e["eventId"] in ids]
        assert {e["eventId"] for e in actual} == ids and all(e["action"] == "topic.moved" for e in actual)
        assert all(e["targetLabel"] == "topic:" + e["targetId"] for e in actual)
        assert all("stage-f-private-move-reason" not in c["body"] and "stage-f-move-hidden-private-title" not in c["body"] for c in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-f-native-topic-move", flush=True)
        reset_introspection_budget()

        # M-03: two ordinary topics share the structure read baseline, not
        # a structure mutation. The existing compound checks above retain
        # the write -> Move causal edge and exact native CAS.
        def move_group(topic_id, section_id):
            return [("move_topic", {"topicId": topic_id, "targetSectionId": section_id})]

        def bulk_moves(first_destination, second_destination):
            reset_introspection_budget()
            return prepare_group("bulk", [move_group(visible_topic, first_destination),
                move_group(hidden_topic, second_destination)])

        def execute_bulk_move(task, index):
            reset_introspection_budget()
            return call_write("move_topic", coords(task, index, 0))

        independent_moves = bulk_moves("stage-b-section", "stage-b-section")
        first_move = execute_bulk_move(independent_moves, 0)
        second_move = execute_bulk_move(independent_moves, 1)
        for result, topic_id in [(first_move, visible_topic), (second_move, hidden_topic)]:
            assert result["status"] == "committed" and result["changed"] is True
            assert result["target"] == {"kind": "topic", "id": topic_id}
            assert result["currentSectionId"] == "stage-b-section"
        assert first_move["structureVersion"] == second_move["structureVersion"]
        reset_introspection_budget()
        assert states(progress(independent_moves)) == [["committed"], ["committed"]]

        stale_one = bulk_moves(destination, sid)
        reset_introspection_budget()
        intervening = structure_write("move_topic", {"topicId": visible_topic, "targetSectionId": sid})
        assert intervening["changed"] is True
        assert execute_bulk_move(stale_one, 0)["status"] == "stale"
        independent = execute_bulk_move(stale_one, 1)
        assert independent["status"] == "committed" and independent["changed"] is True
        assert independent["currentSectionId"] == sid
        reset_introspection_budget()
        assert states(progress(stale_one)) == [["stale"], ["committed"]]

        stale_structure = bulk_moves("stage-b-section", "stage-b-section")
        reset_introspection_budget()
        changed_structure = structure_write("rename_category", {"categoryId": bid, "name": "Final correction Move baseline"})
        assert changed_structure["changed"] is True
        assert execute_bulk_move(stale_structure, 0)["status"] == "stale"
        assert execute_bulk_move(stale_structure, 1)["status"] == "stale"
        reset_introspection_budget()
        assert states(progress(stale_structure)) == [["stale"], ["stale"]]
        for topic_id in (visible_topic, hidden_topic):
            reset_introspection_budget()
            actual_move_context = completed_tool("read_topic_move_context", {"topicId": topic_id})["result"]["projection"]
            assert actual_move_context["currentSection"]["id"] == sid
            assert actual_move_context["structureVersion"] == changed_structure["version"]
        print("FORUM_CONTROL_BROWSER final-independent-moves", flush=True)
        reset_introspection_budget()

        # Stage G: the real OAuth/MCP/GitHub route and native web actions
        # observe the same domain state and original History identities.
        both = mint(page, [read, write, "offline_access"])
        token = both["access_token"]
        g_target = "fixture-nonowner"
        def g_refresh():
            nonlocal both, token
            refreshed = form("token", grant_type="refresh_token", refresh_token=both["refresh_token"], resource=resource)
            assert refreshed.status == 200, "Stage G native refresh failed"
            both = refreshed.json()
            token = both["access_token"]
        def g_assert_public_step(step):
            names = {condition["name"] for condition in step["preconditions"]}
            assert names and not names.intersection({"facts", "accountCommand", "authorizationPosition", "targetAuthorization", "updatedAt", "issuerFloor"})
            assert "dependencies" not in step
        def g_prepare(op, fields):
            prepared = prepare_group("single", [[(op, fields)]])
            g_assert_public_step(prepared["targets"][0]["steps"][0])
            return prepared
        def g_write(op, fields):
            prepared = g_prepare(op, fields)
            result = call_write(op, coords(prepared, 0, 0))
            assert result["status"] == "committed", "Stage G canonical command failed"
            assert "accountPosition" not in result and "facts" not in result
            return result, prepared
        def web_post(path, fields, actor_context=owner):
            return actor_context.request.post(origin + path, headers={"Origin": origin,
                "Content-Type": "application/x-www-form-urlencoded"}, data=urlencode(fields, doseq=True), max_redirects=0)
        def web_auth(intent, **fields):
            response = web_post("/en/admin/authorization", {"intent": intent, **fields})
            assert response.status == 200, "Canonical authorization web action failed"
        def g_auth_state():
            return completed_tool("read_user_authorization", {"userId": g_target})["result"]["projection"]
        # Stage H shares this fresh native OAuth session. No direct fixture
        # mutation endpoint replaces a Complaint web writer or MCP command.
        def h_read(name, fields):
            reset_introspection_budget()
            receipt = completed_tool(name, fields)
            if name in ("list_complaint_cases", "list_resolved_complaints", "read_complaint_history",
                        "list_pending_complaint_appeals", "read_complaint_review", "read_complaint_appeal"):
                Draft202012Validator(all_by_name[name]["outputSchema"]).validate(receipt)
            return receipt["result"]["projection"]
        def h_prepare(mode, groups):
            reset_introspection_budget()
            prepared = prepare_group(mode, groups)
            for target in prepared["targets"]:
                for step in target["steps"]:
                    names = {p["name"] for p in step["preconditions"]}
                    assert not names.intersection({"appeals", "reasons", "targetId", "recipientCount", "objectKey"})
            return prepared
        def h_call(op, prepared, target=0, step=0):
            reset_introspection_budget()
            result = call_write(op, coords(prepared, target, step))
            assert "objectKey" not in result and "reporterId" not in result and "reasoning" not in result
            return result
        # R5-02: actual protected read paths publish the same one-based
        # page number that can be submitted again. Totals are independent
        # of page contents (including an empty next page).
        def h_paged_read(name, fields, collection):
            first = h_read(name, fields)
            assert first["page"] == 1 and first["pageLimitReached"] is False
            repeated = h_read(name, {**fields, "page": first["page"]})
            following = h_read(name, {**fields, "page": first["page"] + 1})
            assert repeated["page"] == 1 and following["page"] == 2
            assert repeated["total"] == following["total"] == first["total"]
            ids = [item["id"] for item in first[collection]]
            assert [item["id"] for item in repeated[collection]] == ids
            assert not set(ids).intersection(item["id"] for item in following[collection])
            assert bool(following[collection]) == first["hasMore"]
            return first

        def h_review_pages(name, fields):
            def case(value):
                return value["caseReview"] if name == "read_complaint_appeal" else value
            keys = ("reports", "notes", "evidence", "context")
            first = h_read(name, fields)
            pages = case(first)
            assert all(pages[key]["page"] == 1 and pages[key]["pageLimitReached"] is False for key in keys)
            repeated = case(h_read(name, {**fields, **{key: pages[key]["page"] for key in keys}}))
            following = case(h_read(name, {**fields, **{key: pages[key]["page"] + 1 for key in keys}}))
            for key in keys:
                p, same, next_page = pages[key], repeated[key], following[key]
                assert same["page"] == 1 and next_page["page"] == 2
                assert same["total"] == next_page["total"] == p["total"]
                ids = [item["id"] for item in p["items"]]
                assert [item["id"] for item in same["items"]] == ids
                assert not set(ids).intersection(item["id"] for item in next_page["items"])
                assert bool(next_page["items"]) == p["hasMore"]
            return first

        queue = h_paged_read("list_complaint_cases", {}, "cases")["cases"]
        h_cases = {c["topicId"]: c["id"] for c in queue}
        ha, hb, hw = (h_cases[k] for k in ["stage-h-case-a", "stage-h-case-b", "stage-h-web"])
        settings = h_read("read_complaint_priority_settings", {})
        chain = [("set_complaint_priority_weights", {"weights": settings["weights"]}),
            ("set_complaint_priority_override", {"caseId": ha, "priority": None}),
            ("append_complaint_note", {"caseId": ha, "body": " stage-h-private-note "}),
            ("decide_complaint", {"caseId": ha, "outcome": "confirmed", "reasoning": " stage-h-private-decision "}),
            ("append_complaint_note", {"caseId": ha, "body": "stage-h-private-resolved-note"})]
        prepared = h_prepare("compound", [chain])
        assert prepared["targets"][0]["steps"][2]["args"]["body"] == "stage-h-private-note"
        h_results = []
        for index, (op, _) in enumerate(chain):
            result = h_call(op, prepared, step=index)
            assert result["status"] == "committed" and result["changed"] is True
            assert result["notificationCount"] == (2 if op == "decide_complaint" else 0)
            if op == "set_complaint_priority_weights":
                assert result["version"] == str(settings["version"] + 1) and "eventId" not in result
            else:
                assert isinstance(result["eventId"], str)
            h_results.append(result)
            assert h_call(op, prepared, step=index) == result
        review = h_review_pages("read_complaint_review", {"caseId": ha})
        assert review["state"] == "resolved" and review["decision"]["id"] == h_results[3]["decisionId"]
        assert [n["body"] for n in review["notes"]["items"]] == ["stage-h-private-note", "stage-h-private-resolved-note"]
        initial_decision = review["decision"]
        full_context = h_read("read_complaint_context", {"caseId": ha, "postId": "stage-h-case-a-post"})
        assert full_context["id"] == "stage-h-case-a-post" and full_context["topicId"] == "stage-h-case-a"
        assert full_context["source"]["revisionId"] == "stage-h-case-a-revision"
        assert full_context["source"]["originalContent"] == "stage-h-case-a-private-evidence"
        resolved_cases = h_paged_read("list_resolved_complaints", {}, "cases")
        assert any(c["id"] == ha and c["outcome"] == "confirmed" and c["sourceLocale"] == "en" for c in resolved_cases["cases"])
        response = web_post("/en/complaints/" + ha + "/result", {"intent": "appeal", "decisionId": initial_decision["id"],
            "operationId": str(uuid.uuid4()), "argument": "stage-h-private-appeal"}, other)
        assert response.status == 200
        appeal = next(a for a in h_paged_read("list_pending_complaint_appeals", {}, "appeals")["appeals"] if a["caseId"] == ha)
        appeal_review = h_review_pages("read_complaint_appeal", {"caseId": ha, "appealId": appeal["id"]})
        assert appeal_review["appeal"]["id"] == appeal["id"]
        appeal_context = h_read("read_complaint_appeal_context", {"caseId": ha, "appealId": appeal["id"], "postId": "stage-h-case-a-post"})
        assert appeal_context == full_context
        appeal_evidence = h_read("read_complaint_appeal_evidence", {"caseId": ha, "appealId": appeal["id"], "attachmentId": "stage-h-evidence-a"})
        assert appeal_evidence["id"] == "stage-h-evidence-a" and appeal_evidence["fileName"] == "evidence.txt"
        assert appeal_evidence["byteSize"] == 4 and appeal_evidence["path"].endswith("/appeals/" + appeal["id"] + "/evidence/stage-h-evidence-a")
        assert "objectKey" not in appeal_evidence
        appeal_task = h_prepare("single", [[("resolve_complaint_appeal", {"caseId": ha, "appealId": appeal["id"],
            "outcome": "overturned", "reasoning": "stage-h-private-appeal-result"})]])
        resolved = h_call("resolve_complaint_appeal", appeal_task)
        assert resolved["status"] == "committed" and resolved["appealOutcome"] == "overturned" and resolved["effectiveOutcome"] == "not-confirmed"
        assert resolved["version"] == str(review["version"]) and resolved["notificationCount"] == 2
        assert h_call("resolve_complaint_appeal", appeal_task) == resolved
        assert h_read("read_complaint_review", {"caseId": ha})["decision"] == initial_decision
        complaint_history = h_paged_read("read_complaint_history", {"caseId": ha}, "events")
        assert any(e["kind"] == "noted" and e["noteBody"] == "stage-h-private-note" for e in complaint_history["events"])
        assert any(e["kind"] == "decided" and e["decisionOutcome"] == "confirmed" for e in complaint_history["events"])
        assert any(e["kind"] == "appeal-resolved" and e["appealOutcome"] == "overturned" for e in complaint_history["events"])
        evidence = h_read("read_complaint_evidence", {"caseId": ha, "attachmentId": "stage-h-evidence-a"})
        assert evidence["fileName"] == "evidence.txt" and "stage-h-private-key" not in json.dumps(evidence)
        reset_introspection_budget()
        denied_asset = mcp(token, "tools/call", {"name": "read_complaint_evidence", "arguments": {"caseId": ha, "attachmentId": "stage-h-foreign-evidence"}}).json()["result"]["structuredContent"]
        assert await_terminal(token, denied_asset)["status"] == "denied"
        denied_web = other.request.get(origin + evidence["path"], max_redirects=0)
        assert denied_web.status in [403, 404] and "stage-h-private-key" not in denied_web.text()
        print("FORUM_CONTROL_BROWSER stage-h-native-compound-decisions-appeal-evidence-replay", flush=True)

        # Every H web command executes its real route against an independent
        # Case. Equal-value priority/weights keep the native version increments.
        for _ in range(2):
            state = h_read("read_complaint_triage", {"caseId": hw})
            assert web_post("/en/attention/complaints/" + hw, {"operationId": str(uuid.uuid4()), "expectedVersion": state["version"], "priority": "2"}).status == 200
            assert h_read("read_complaint_triage", {"caseId": hw})["version"] == state["version"] + 1
        assert web_post("/en/attention/complaints/" + hw + "/review", {"intent": "note", "operationId": str(uuid.uuid4()), "body": " stage-h-private-web-note "}).status == 200
        state = h_read("read_complaint_review", {"caseId": hw})
        assert state["notes"]["items"][0]["body"] == "stage-h-private-web-note"
        assert web_post("/en/attention/complaints/" + hw + "/review", {"intent": "decision", "operationId": str(uuid.uuid4()), "expectedVersion": state["version"], "outcome": "not-confirmed", "reasoning": "stage-h-private-web-decision"}).status == 200
        web_decision = h_read("read_complaint_review", {"caseId": hw})["decision"]
        assert web_post("/en/complaints/" + hw + "/result", {"intent": "appeal", "operationId": str(uuid.uuid4()), "decisionId": web_decision["id"], "argument": "stage-h-private-web-appeal"}).status == 200
        web_appeal = next(a for a in h_read("list_pending_complaint_appeals", {})["appeals"] if a["caseId"] == hw)
        assert web_post("/en/attention/complaints/" + hw + "/appeals/" + web_appeal["id"], {"intent": "resolve", "operationId": str(uuid.uuid4()), "outcome": "upheld", "reasoning": "stage-h-private-web-review"}).status == 200
        assert h_read("read_complaint_appeal", {"caseId": hw, "appealId": web_appeal["id"]})["appeal"]["outcome"] == "upheld"
        settings = h_read("read_complaint_priority_settings", {})
        assert web_post("/en/attention/complaints/settings", {"expectedVersion": settings["version"], **settings["weights"]}).status == 200
        assert h_read("read_complaint_priority_settings", {})["version"] == settings["version"] + 1
        bulk = h_prepare("bulk", [[("append_complaint_note", {"caseId": hb, "body": "stage-h-must-not-append"}),
            ("decide_complaint", {"caseId": hb, "outcome": "confirmed", "reasoning": "stage-h-must-not-decide"})],
            [("append_complaint_note", {"caseId": ha, "body": "stage-h-independent-note"})]])
        assert web_post("/en/attention/complaints/" + hb + "/review", {"intent": "note", "operationId": str(uuid.uuid4()), "body": "stage-h-intervening-note"}).status == 200
        assert h_call("append_complaint_note", bulk)["status"] == "stale"
        assert h_call("decide_complaint", bulk, step=1)["status"] == "skipped"
        assert h_call("append_complaint_note", bulk, target=1)["status"] == "committed"
        assert all("stage-h-private" not in c["body"] for c in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-h-native-web-parity-stale-independent-bulk", flush=True)
        reset_introspection_budget()
        def cost_snapshot():
            value = client.get(origin + "/_fixture/cost", headers={"X-Fixture-Secret": secret}).json()
            assert set(value) == {"pg_query_calls", "outer_ingress", "logical_ingress", "in_process_ingress",
                "github", "jwks", "fixture_pg_query_calls", "fixture_outer_ingress"}
            assert all(isinstance(v, int) and v >= 0 for v in value.values())
            with fixture_lock:
                value["runner_github"] = runner_github_requests
                value["runner_oidc"] = runner_oidc_requests
                value["github"] += runner_github_requests
            return value
        def measured(label, work):
            reset_introspection_budget()
            before = cost_snapshot()
            start = monotonic()
            result = work()
            elapsed = int((monotonic() - start) * 1000)
            after = cost_snapshot()
            counts = {k: after[k] - before[k] for k in before}
            assert all(v >= 0 for v in counts.values())
            assert counts["pg_query_calls"] > 0 and counts["outer_ingress"] > 0 and counts["github"] > 0
            assert 0 < counts["in_process_ingress"] <= counts["logical_ingress"]
            # Outer fetches and logical calls overlap. PG counts driver calls, not server statements.
            # GitHub and runner OIDC are separate fixture observations. Wall time includes fixture overhead.
            print("FORUM_CONTROL_COST " + label + " " + " ".join(k + "=" + str(v) for k, v in counts.items()) + " fixture_wall_ms=" + str(elapsed), flush=True)
            return result
        measured("ordinary-read", lambda: completed_tool("read_topic", {"topicId": "stage-i-topic"}))
        full_page = measured("full-read-page", lambda: completed_tool("list_users", {"search": "stage-i-cost-"}))
        assert len(full_page["result"]["projection"]["items"]) == 25 and full_page["result"]["nextCursor"]
        # Stage I: lost webhook → one explicit reserve; Actions and the late
        # primary webhook share the same claim and published native receipt.
        reset_introspection_budget()
        drop_next_delivery.append("actions-only")
        reserve_read = completed_tool("read_admin_overview", {})
        assert reserve_read["status"] == "read-ok"
        assert len(actions_dispatches) == 1
        i_task = h_prepare("single", [[("pin_topic", {"topicId": "stage-i-topic"})]])
        reset_introspection_budget()
        drop_next_delivery.append("race")
        reserved_write = measured("recovered-write-dispatch", lambda: call_write("pin_topic", coords(i_task, 0, 0)))
        assert reserved_write["status"] == "committed" and reserved_write["changed"] is True
        assert runner_github_requests == 2 and runner_oidc_requests == 2
        assert len(actions_dispatches) == 2 and len(set(actions_dispatches)) == 2
        reset_introspection_budget()
        assert call_write("pin_topic", coords(i_task, 0, 0)) == reserved_write
        assert len(actions_dispatches) == 2
        history = h_read("read_admin_history", {})["events"]
        assert len([e for e in history if e["eventId"] == reserved_write["eventId"]]) == 1
        with fixture_lock:
            pending_comment = next(c for c in comments if json.loads(c["body"])["requestId"] == reserved_write["requestId"] and json.loads(c["body"])["kind"] == "request")
        callback_body = {"commentId": str(pending_comment["id"]), "envelope": json.loads(pending_comment["body"])}
        for overrides in [{"repository_id": "999"}, {"workflow_sha": "b" * 40}, {"event_name": "pull_request"}, {"aud": "other"}]:
            issued = client.post(origin + "/_fixture/actions-token", headers={"X-Fixture-Secret": secret}, data={"overrides": overrides}).json()
            assert client.post(origin + "/api/forum-control/actions", headers={"Authorization": "Bearer " + issued["token"]}, data=callback_body).status == 403
        reset_introspection_budget()
        assert client.post(origin + "/api/forum-control/recover", headers={"Authorization": "Bearer " + token}, data={"requestId": reserved_write["requestId"]}).status == 409
        assert len(actions_dispatches) == 2 and not fixture_errors
        def complete_goal():
            prepared = h_prepare("single", [[("set_complaint_priority_override", {"caseId": hb, "priority": 3})]])
            result = h_call("set_complaint_priority_override", prepared)
            assert result["status"] == "committed"
            return result
        measured("full-single-goal", complete_goal)
        # R3-04: a genuinely lost initial write response retains its own ID.
        # Use a new preparation of the already pinned topic, so delivery is
        # a native no-op without changing the later mixed-family scenario.
        pending_task = h_prepare("single", [[("pin_topic", {"topicId": "stage-i-topic"})]])
        reset_introspection_budget()
        with fixture_lock:
            before_delivery = len(deliveries)
            drop_next_delivery.append("r3-held-write")
        unknown = mcp(token, "tools/call", {"name": "pin_topic", "arguments": coords(pending_task, 0, 0)},
            lose_initial=True).json()["result"]["structuredContent"]
        assert unknown["status"] == "outcome-unknown" and unknown["code"] == "transport-unavailable"
        assert unknown["taskId"] == pending_task["taskId"]
        Draft202012Validator(all_by_name["pin_topic"]["outputSchema"]).validate(unknown)
        with fixture_lock:
            assert len(deliveries) == before_delivery + 1
            held_write = deliveries[-1]
            assert json.loads(held_write["body"])["requestId"] == unknown["requestId"]

        # Limit 0 hits the static gate; limit 1 is already exhausted by
        # the preceding ordinary requests and hits the durable debit gate.
        for limit in (0, 1):
            reset_introspection_budget()
            assert client.post(origin + "/_fixture/budget", headers={"X-Fixture-Secret": secret}, data={"limit": limit}).status == 204
            try:
                with fixture_lock:
                    before = (len(deliveries), len(comments), len(actions_dispatches))
                blocked_id = str(uuid.uuid4())
                blocked = client.post(origin + "/api/forum-control/request", headers={"Authorization": "Bearer " + token},
                    data={"version": 1, "tool": "read_admin_overview", "requestId": blocked_id, "arguments": {}})
                assert blocked.status == 429
                assert client.post(origin + "/api/forum-control/status", headers={"Authorization": "Bearer " + token},
                    data={"requestId": unknown["requestId"]}).status == 429
                refused_ids = [blocked_id]
                for name, fields in [
                    ("read_admin_overview", {}),
                    ("read_category", {"categoryId": "stage-b-category"}),
                    ("inspect_rename_category", {"categoryId": "stage-b-category", "name": "Budget refused"}),
                    ("prepare_task", {"mode": "single", "targets": [{"steps": [inspection["inspectionId"]]}]}),
                    ("read_task_status", {"taskId": manifest["taskId"]}),
                    ("read_task_status", {"taskId": pending_task["taskId"]}),
                    ("read_task_status", {"taskId": i_task["taskId"]}),
                    ("pin_topic", coords(pending_task, 0, 0)),
                ]:
                    reset_introspection_budget()
                    result = mcp(token, "tools/call", {"name": name, "arguments": fields}).json()["result"]
                    assert result["isError"] is False
                    value = result["structuredContent"]
                    assert value["status"] == "unavailable" and value["code"] == "request-budget-exhausted"
                    assert all(key not in value for key in ("commandId", "result", "inspection", "task", "target", "changed"))
                    Draft202012Validator(all_by_name[name]["outputSchema"]).validate(value)
                    refused_ids.append(value["requestId"])
                assert len(set(refused_ids)) == len(refused_ids)
                for request_id in refused_ids:
                    assert client.post(origin + "/_fixture/recovery-state", headers={"X-Fixture-Secret": secret},
                        data={"requestId": request_id}).status == 404
                reset_introspection_budget()
                unavailable_status = mcp(token, "tools/call", {"name": "read_request_status",
                    "arguments": {"requestId": unknown["requestId"]}}).json()["result"]["structuredContent"]
                assert unavailable_status == {"requestId": unknown["requestId"], "transport": "unavailable",
                    "status": "unavailable", "code": "status-budget-exhausted"}
                Draft202012Validator(all_by_name["read_request_status"]["outputSchema"]).validate(unavailable_status)
                with fixture_lock:
                    assert (len(deliveries), len(comments), len(actions_dispatches)) == before
            finally:
                assert client.post(origin + "/_fixture/budget", headers={"X-Fixture-Secret": secret}, data={"limit": 10000}).status == 204
        reset_introspection_budget()
        state = mcp(token, "tools/call", {"name": "read_request_status", "arguments": {"requestId": unknown["requestId"]}}).json()["result"]["structuredContent"]
        assert state["requestId"] == unknown["requestId"] and state["status"] == "pending"
        deliver(held_write)
        recovered = await_terminal(token, state, write=True)
        assert recovered["requestId"] == unknown["requestId"] and recovered["status"] == "committed" and recovered["changed"] is False
        Draft202012Validator(all_by_name["pin_topic"]["outputSchema"]).validate(recovered)
        with fixture_lock:
            assert sum(json.loads(item["body"])["requestId"] == unknown["requestId"] for item in deliveries) == 1
        print("FORUM_CONTROL_BROWSER r3-proven-budget-refusal-versus-lost-response", flush=True)
        def measured_bulk():
            # Include inspections, task preparation and each observed terminal receipt.
            # This is one small local sample, not CPU, billing or maximum-scope evidence.
            mixed = h_prepare("bulk", [[("unpin_topic", {"topicId": "stage-i-topic"}),
                ("close_topic", {"topicId": "stage-i-topic"})], [("append_complaint_note", {"caseId": ha, "body": "stage-i-private-bulk-note"})]])
            results = []
            for ti, group in enumerate(mixed["targets"]):
                for si, step in enumerate(group["steps"]):
                    results.append(h_call(step["op"], mixed, ti, si))
            assert all(r["status"] == "committed" for r in results)
            return results
        measured("mixed-family-bulk-goal", measured_bulk)
        assert all("stage-i-private" not in c["body"] for c in comments)
        def recovery_state(request_id):
            response = client.post(origin + "/_fixture/recovery-state", headers={"X-Fixture-Secret": secret}, data={"requestId": request_id})
            assert response.status == 200
            value = response.json()
            assert set(value) == {"reserved", "started", "finished", "recoveries"}
            return value
        def register_unstarted(op, prepared):
            request_id = str(uuid.uuid4())
            response = client.post(origin + "/api/forum-control/request", headers={"Authorization": "Bearer " + token},
                data={"version": 1, "tool": op, "requestId": request_id, "arguments": coords(prepared, 0, 0)})
            assert response.status == 200
            result = response.json()
            assert result["requestId"] == request_id and result["status"] == "pending" and result["code"] == "registered"
            return result

        # F04: GitHub records one dispatch but loses its ACK. Hold its callback
        # until repeated recovery and plain status prove no second dispatch.
        ack_task = h_prepare("single", [[("pin_topic", {"topicId": "stage-i-ack-topic"})]])
        reset_introspection_budget()
        drop_next_delivery.append("hold-ack")
        ack = register_unstarted("pin_topic", ack_task)
        sleep(2.2)
        before_ack = recovery_state(ack["requestId"])
        dispatches_before_ack = len(actions_dispatches)
        lose_next_actions_ack.set()
        first = client.post(origin + "/api/forum-control/recover", headers={"Authorization": "Bearer " + token}, data={"requestId": ack["requestId"]})
        assert first.status == 503 and not lose_next_actions_ack.is_set()
        reserved_state = recovery_state(ack["requestId"])
        assert reserved_state == {"reserved": True, "started": False, "finished": False, "recoveries": before_ack["recoveries"] + 1}
        assert len(actions_dispatches) == dispatches_before_ack + 1
        for _ in range(2):
            status = client.post(origin + "/api/forum-control/status", headers={"Authorization": "Bearer " + token}, data={"requestId": ack["requestId"]})
            assert status.status == 200 and status.json()["status"] == "pending" and status.json()["code"] == "registered"
            assert len(actions_dispatches) == dispatches_before_ack + 1
            assert client.post(origin + "/api/forum-control/recover", headers={"Authorization": "Bearer " + token}, data={"requestId": ack["requestId"]}).status == 409
            assert len(actions_dispatches) == dispatches_before_ack + 1
            assert recovery_state(ack["requestId"]) == reserved_state
        with fixture_lock:
            assert len(held_actions_callbacks) == 1
            held_id = held_actions_callbacks.pop()
        threading.Thread(target=action_callback, args=(held_id,), daemon=True).start()
        ack_result = await_terminal(token, {**ack, "status": "pending"}, write=True)
        assert ack_result["status"] == "committed" and ack_result["changed"] is True
        assert call_write("pin_topic", coords(ack_task, 0, 0)) == ack_result
        assert len(actions_dispatches) == dispatches_before_ack + 1
        assert recovery_state(ack["requestId"])["recoveries"] == reserved_state["recoveries"]
        assert len([e for e in h_read("read_admin_history", {})["events"] if e["eventId"] == ack_result["eventId"]]) == 1
        print("FORUM_CONTROL_BROWSER stage-i-dispatch-ack-status-only-once", flush=True)

        end = monotonic() + 5
        while len(actions_callbacks) < 3 and monotonic() < end:
            sleep(0.05)
        assert len(actions_callbacks) == 3 and not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-i-oidc-reserve-webhook-race-once", flush=True)
        reset_introspection_budget()
        creation = completed_tool("inspect_create_custom_role", {"slug": "stage-g-role", "displayName": "Stage G role A"})["inspection"]
        role_ref = {"createdBy": creation["inspectionId"]}
        auth_ops = [("rename_custom_role", {"roleId": role_ref, "displayName": "Stage G role B"}),
            ("replace_role_grants", {"roleId": role_ref, "permissions": ["forum.reply.create"]}),
            ("assign_user_role", {"userId": g_target, "roleId": role_ref}),
            ("set_user_permission_override", {"userId": g_target, "permission": "forum.topic.pin", "effect": "allow"})]
        auth_steps = [creation] + [completed_tool("inspect_" + op, fields)["inspection"] for op, fields in auth_ops]
        for step in auth_steps:
            g_assert_public_step(step)
        group = completed_tool("prepare_task", {"mode": "compound", "targets": [{"steps": [step["inspectionId"] for step in auth_steps]}]})["task"]
        assert group["targets"][0]["steps"][1]["args"]["roleId"] == role_ref
        assert group["targets"][0]["steps"][1]["after"] == [0]
        # Separate read-only preparation and confirmed dispatch budgets in
        # the disposable fixture; each phase keeps the real limiter enabled.
        reset_introspection_budget()
        assert call_write("rename_custom_role", coords(group, 0, 1))["status"] == "conflict"
        created = call_write("create_custom_role", coords(group, 0, 0))
        assert created["status"] == "committed"
        g_role = created["target"]["id"]
        assert g_role == created["commandId"] and g_role != creation["inspectionId"]
        assert created["changed"] and created["target"]["kind"] == "role"
        occupied = mcp(token, "tools/call", {"name": "inspect_create_custom_role",
            "arguments": {"slug": "stage-g-role", "displayName": "Occupied slug"}}).json()["result"]["structuredContent"]
        occupied = await_terminal(token, occupied)
        assert occupied["status"] == "conflict" and occupied["code"] == "role-slug-in-use" and "inspection" not in occupied
        auth_receipts = [call_write(op, coords(group, 0, i + 1)) for i, (op, _) in enumerate(auth_ops)]
        assert all(r["status"] == "committed" and r["changed"] for r in auth_receipts)
        assert call_write("set_user_permission_override", coords(group, 0, 4)) == auth_receipts[3]
        assert auth_receipts[0]["target"]["id"] == auth_receipts[1]["target"]["id"] == g_role
        reset_introspection_budget()
        assert states(progress(group)) == [["committed"] * 5]
        state = g_auth_state()
        assert state["role"]["id"] == g_role and state["grants"] == ["forum.reply.create"]
        exact_role = reader_projection("read_role", {"roleId": g_role})
        assert exact_role["id"] == g_role and exact_role["slug"] == "stage-g-role"
        assert exact_role["grants"] == ["forum.reply.create"]
        assert {"permission": "forum.topic.pin", "effect": "allow"} in state["overrides"]
        reset_introspection_budget()
        # Web writer remains live; an A→B→A cycle invalidates a frozen task.
        frozen = g_prepare("rename_custom_role", {"roleId": g_role, "displayName": "Final stale name"})
        web_auth("renameRole", roleId=g_role, displayName="Temporary web name")
        web_auth("renameRole", roleId=g_role, displayName="Stage G role B")
        assert call_write("rename_custom_role", coords(frozen, 0, 0))["status"] == "stale"
        noop, noop_task = g_write("rename_custom_role", {"roleId": g_role, "displayName": "Stage G role B"})
        assert noop["changed"] is False and "eventId" not in noop
        assert call_write("rename_custom_role", coords(noop_task, 0, 0)) == noop
        reset_introspection_budget()
        for effect in ("deny", None):
            value, _ = g_write("set_user_permission_override", {"userId": g_target, "permission": "forum.topic.pin", "effect": effect})
            assert value["changed"]
        assert not any(x["permission"] == "forum.topic.pin" for x in g_auth_state()["overrides"])
        reset_introspection_budget()
        # Exercise the remaining real authorization form actions, not a
        # synthetic fixture writer. Equal-state result/History comparison
        # for all thirteen operations is in the isolated PG parity matrix.
        web_auth("createRole", slug="stage-g-web-role", displayName="  Web role A  ")
        web_roles = completed_tool("read_authorization_settings", {})["result"]["projection"]["roles"]
        web_created_role = next(r for r in web_roles if r["slug"] == "stage-g-web-role")
        assert web_created_role["displayName"] == "Web role A"
        web_role = web_created_role["id"]
        web_auth("renameRole", roleId=web_role, displayName="Web role B")
        web_auth("roleGrants", roleId=web_role, permission=["forum.reply.create"])
        web_auth("assignRole", userId=g_target, roleId=web_role)
        web_auth("override", userId=g_target, permission="forum.topic.pin", effect="allow")
        web_state = g_auth_state()
        assert web_state["role"]["id"] == web_role and web_state["grants"] == ["forum.reply.create"]
        assert {"permission": "forum.topic.pin", "effect": "allow"} in web_state["overrides"]
        web_auth("override", userId=g_target, permission="forum.topic.pin", effect="inherit")
        web_auth("assignRole", userId=g_target, roleId=g_role)
        web_auth("deleteRole", roleId=web_role)
        assert all(r["id"] != web_role for r in completed_tool("read_authorization_settings", {})["result"]["projection"]["roles"])
        reset_introspection_budget()
        rename_args = {"roleId": g_role, "displayName": "Stage G role C"}
        causal_measure_args = {"userId": g_target, "reason": "Causal role then measure",
            "restrictions": ["replies.create"], "expiresAt": None}
        auth_result = completed_tool("inspect_rename_custom_role", rename_args)
        auth_inspection = auth_result["inspection"]
        measure_inspection = completed_tool("inspect_create_measure", causal_measure_args)["inspection"]
        g_assert_public_step(auth_inspection)
        g_assert_public_step(measure_inspection)
        inspected_status = observe_publication(token, "read_request_status", {"requestId": auth_result["requestId"]})
        assert inspected_status["receipt"]["inspection"] == auth_inspection
        for pair in [(auth_inspection, measure_inspection), (measure_inspection, auth_inspection)]:
            bulk_args = {"mode": "bulk", "targets": [{"steps": [i["inspectionId"]]} for i in pair]}
            rejected = mcp(token, "tools/call", {"name": "prepare_task",
                "arguments": bulk_args}).json()["result"]["structuredContent"]
            rejected = await_terminal(token, rejected)
            assert rejected["status"] == "conflict" and rejected["code"] == "dependent-bulk-targets"
        reset_introspection_budget()
        causal = completed_tool("prepare_task", {"mode": "compound", "targets": [{"steps": [
            auth_inspection["inspectionId"], measure_inspection["inspectionId"]]}]})["task"]
        assert causal["targets"][0]["steps"][1]["after"] == [0]
        for step in causal["targets"][0]["steps"]:
            g_assert_public_step(step)
        assert completed_tool("read_task_status", {"taskId": causal["taskId"]})["task"] == causal
        renamed = call_write("rename_custom_role", coords(causal, 0, 0))
        measured = call_write("create_measure", coords(causal, 0, 1))
        assert renamed["status"] == measured["status"] == "committed" and renamed["changed"] and measured["changed"]
        assert states(progress(causal)) == [["committed", "committed"]]
        assert g_auth_state()["role"]["id"] == g_role
        reset_introspection_budget()
        g_write("lift_measure", {"measureId": measured["target"]["id"], "reason": "Causal scenario cleanup"})
        reset_introspection_budget()
        # Protected system roles and assigned custom role deletion are denied
        # during inspection, before creating an executable task.
        for op, fields in [("delete_custom_role", {"roleId": "builtin-user"}),
                ("delete_custom_role", {"roleId": g_role}), ("deactivate_account", {"userId": "fixture-owner"}),
                ("create_measure", {"userId": "fixture-owner", "restrictions": ["replies.create"], "expiresAt": None, "reason": "Denied self"})]:
            result = mcp(token, "tools/call", {"name": "inspect_" + op, "arguments": fields}).json()["result"]["structuredContent"]
            result = await_terminal(token, result)
            assert result["status"] in ("denied", "stale") and "inspection" not in result
        web_auth("assignRole", userId=g_target, roleId="builtin-user")
        removed, _ = g_write("delete_custom_role", {"roleId": g_role})
        assert removed["changed"]
        assert web_post("/en/admin/authorization", {"intent": "createRole", "slug": "denied-foreign", "displayName": "Denied"}, other).status == 403
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-g-native-authorization-causal-web-aba", flush=True)
        reset_introspection_budget()
        g_refresh()

        before = completed_tool("read_registration_settings", {})["result"]["projection"]
        group = prepare_group("compound", [[
            ("set_google_registration", {"enabled": not before["googleRegistrationEnabled"]}),
            ("set_email_registration", {"enabled": not before["emailRegistrationEnabled"]})]])
        first = call_write("set_google_registration", coords(group, 0, 0))
        second = call_write("set_email_registration", coords(group, 0, 1))
        assert first["status"] == second["status"] == "committed"
        current = completed_tool("read_registration_settings", {})["result"]["projection"]
        assert current == {"googleRegistrationEnabled": not before["googleRegistrationEnabled"],
            "emailRegistrationEnabled": not before["emailRegistrationEnabled"], "version": before["version"] + 2}
        reset_introspection_budget()
        registration_history = completed_tool("read_admin_history", {})
        Draft202012Validator(all_by_name["read_admin_history"]["outputSchema"]).validate(registration_history)
        registration_events = {e["eventId"]: e for e in registration_history["result"]["projection"]["events"]}
        intermediate = {**before, "googleRegistrationEnabled": current["googleRegistrationEnabled"], "version": before["version"] + 1}
        assert registration_events[first["eventId"]]["context"] == {"before": before, "after": intermediate}
        assert registration_events[second["eventId"]]["context"] == {"before": intermediate, "after": current}
        reset_introspection_budget()
        frozen = g_prepare("set_google_registration", {"enabled": current["googleRegistrationEnabled"]})
        def web_registration(settings):
            fields = {"expectedVersion": str(settings["version"])}
            for key in ("googleRegistrationEnabled", "emailRegistrationEnabled"):
                if settings[key]: fields[key] = "on"
            response = web_post("/en/settings/forum", fields)
            assert response.status == 200
        web_registration({**current, "googleRegistrationEnabled": not current["googleRegistrationEnabled"]})
        web_registration({**current, "version": current["version"] + 1})
        assert call_write("set_google_registration", coords(frozen, 0, 0))["status"] == "stale"
        reset_introspection_budget()
        # Restore eligibility through explicit prepared commands; both false
        # was a valid intermediate state and existing sessions stayed valid.
        for op in ("set_google_registration", "set_email_registration"):
            g_write(op, {"enabled": True})
        reset_introspection_budget()
        flags = completed_tool("read_registration_settings", {})["result"]["projection"]
        web_registration({**flags, "emailRegistrationEnabled": False})
        web_registration({**flags, "version": flags["version"] + 1})
        assert completed_tool("read_registration_settings", {})["result"]["projection"] == {**flags, "version": flags["version"] + 2}
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-g-native-registration-causal-web-aba", flush=True)
        reset_introspection_budget()
        g_refresh()

        web_measure_id = str(uuid.uuid4())
        web_created = web_post("/en/admin/measures", {"intent": "create", "measureId": web_measure_id,
            "targetId": g_target, "reason": "Web parity create", "restriction": "replies.create", "expiresAt": ""})
        assert web_created.status in (302, 303) and web_created.headers["location"].endswith("/admin/measures/" + web_measure_id)
        web_appeal_id = str(uuid.uuid4())
        assert web_post("/en/account/measures/" + web_measure_id, {"intent": "appeal", "appealId": web_appeal_id,
            "body": "Web parity appeal"}, other).status == 200
        assert web_post("/en/admin/measures/" + web_measure_id, {"intent": "review", "operationId": str(uuid.uuid4()),
            "expectedVersion": "1", "appealId": web_appeal_id, "outcome": "accepted", "remedy": "change",
            "explanation": "Web parity review", "restriction": "topics.create", "expiresAt": ""}).status == 200
        assert web_post("/en/admin/measures/" + web_measure_id, {"intent": "lift", "operationId": str(uuid.uuid4()),
            "expectedVersion": "2", "reason": "Web parity lift"}).status == 200
        web_detail = completed_tool("read_measure", {"measureId": web_measure_id})["result"]["projection"]
        assert web_detail["status"] == "lifted" and web_detail["version"] == 3
        reset_introspection_budget()
        create_args = {"userId": g_target, "reason": "stage-g-private-measure-reason", "restrictions": ["replies.create"], "expiresAt": None}
        creation = completed_tool("inspect_create_measure", {**create_args, "reason": "Planned measure"})["inspection"]
        measure_ref = {"createdBy": creation["inspectionId"]}
        change = completed_tool("inspect_change_measure", {"measureId": measure_ref, "restrictions": ["topics.create"],
            "expiresAt": None, "reason": "Planned change"})["inspection"]
        lift = completed_tool("inspect_lift_measure", {"measureId": measure_ref, "reason": "Planned lift"})["inspection"]
        planned = completed_tool("prepare_task", {"mode": "compound", "targets": [{"steps": [creation["inspectionId"], change["inspectionId"], lift["inspectionId"]]}]})["task"]
        assert planned["targets"][0]["steps"][2]["after"] == [0, 1]
        assert planned["targets"][0]["steps"][2]["args"]["measureId"] == measure_ref
        reset_introspection_budget()
        created_measure = call_write("create_measure", coords(planned, 0, 0))
        changed_measure = call_write("change_measure", coords(planned, 0, 1))
        lifted_measure = call_write("lift_measure", coords(planned, 0, 2))
        assert all(r["status"] == "committed" and r["changed"] for r in (created_measure, changed_measure, lifted_measure))
        assert [r["version"] for r in (created_measure, changed_measure, lifted_measure)] == ["1", "2", "3"]
        assert created_measure["target"] == changed_measure["target"] == lifted_measure["target"]
        assert created_measure["target"]["id"] == created_measure["commandId"] != creation["inspectionId"]
        assert call_write("lift_measure", coords(planned, 0, 2)) == lifted_measure
        assert states(progress(planned)) == [["committed"] * 3]
        reset_introspection_budget()
        measure, measure_task = g_write("create_measure", create_args)
        assert call_write("create_measure", coords(measure_task, 0, 0)) == measure
        measure_id = measure["target"]["id"]
        overlap, _ = g_write("create_measure", {**create_args, "reason": "Independent overlapping measure"})
        overlap_id = overlap["target"]["id"]
        assert overlap_id != measure_id
        reset_introspection_budget()
        frozen = g_prepare("change_measure", {"measureId": measure_id, "restrictions": ["topics.create"], "expiresAt": None, "reason": "Stale"})
        for version, restriction in [(1, "topics.create"), (2, "replies.create")]:
            response = web_post("/en/admin/measures/" + measure_id, {"intent": "change", "operationId": str(uuid.uuid4()),
                "expectedVersion": str(version), "reason": "Canonical web cycle", "restriction": restriction, "expiresAt": ""})
            assert response.status == 200
        assert call_write("change_measure", coords(frozen, 0, 0))["status"] == "stale"
        # New appeal has an independent identity even if version is unchanged.
        frozen_lift = g_prepare("lift_measure", {"measureId": measure_id, "reason": "Explained before appeal"})
        appeal_id = str(uuid.uuid4())
        response = web_post("/en/account/measures/" + measure_id, {"intent": "appeal", "appealId": appeal_id,
            "body": "stage-g-private-measure-appeal"}, other)
        assert response.status == 200
        assert call_write("lift_measure", coords(frozen_lift, 0, 0))["status"] == "stale"
        pending_measures = reader_projection("list_measures", {})
        assert any(a["id"] == appeal_id and a["measureId"] == measure_id and a["targetUserId"] == g_target
            for a in pending_measures["appeals"])
        user_measures = reader_projection("read_user_measures", {"userId": g_target})
        assert user_measures["id"] == g_target
        assert any(m["id"] == measure_id and m["status"] == "active" and m["pendingAppeal"] for m in user_measures["measures"])
        reset_introspection_budget()
        group = prepare_group("compound", [[
            ("change_measure", {"measureId": measure_id, "restrictions": ["topics.create"], "expiresAt": None, "reason": "Canonical change"}),
            ("lift_measure", {"measureId": measure_id, "reason": "Canonical lift with pending appeal"})]])
        changed = call_write("change_measure", coords(group, 0, 0))
        lifted = call_write("lift_measure", coords(group, 0, 1))
        assert changed["status"] == lifted["status"] == "committed"
        assert changed["version"] == "4" and lifted["version"] == "5"
        assert lifted["appealId"] == appeal_id and lifted["appealOutcome"] == "moot"
        assert call_write("lift_measure", coords(group, 0, 1)) == lifted
        detail = completed_tool("read_measure", {"measureId": overlap_id})["result"]["projection"]
        assert detail["status"] == "active" and detail["version"] == 1
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-g-native-measures-overlap-web-aba-appeal-stale", flush=True)
        reset_introspection_budget()
        g_refresh()

        for outcome, remedy in [("rejected", None), ("accepted", "change"), ("accepted", "lift")]:
            detail = completed_tool("read_measure", {"measureId": overlap_id})["result"]["projection"]
            appeal_id = str(uuid.uuid4())
            assert web_post("/en/account/measures/" + overlap_id, {"intent": "appeal", "appealId": appeal_id,
                "body": "stage-g-private-review-appeal"}, other).status == 200
            args = {"measureId": overlap_id, "appealId": appeal_id, "outcome": outcome,
                "explanation": "stage-g-private-review-explanation", "remedy": remedy,
                "restrictions": ["topics.create"] if remedy == "change" else None, "expiresAt": None}
            value, saved = g_write("resolve_measure_appeal", args)
            assert value["appealId"] == appeal_id and value["appealOutcome"] == outcome
            assert int(value["version"]) == detail["version"] + (1 if outcome == "accepted" else 0)
            assert call_write("resolve_measure_appeal", coords(saved, 0, 0)) == value
            reset_introspection_budget()
        history = completed_tool("read_admin_history", {})["result"]["projection"]["events"]
        assert any(e["eventId"] == value["eventId"] and e["action"] == "measure.appealResolved" for e in history)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-g-native-measure-appeal-outcomes-replay", flush=True)
        reset_introspection_budget()
        g_refresh()

        # M-04: traverse the native cursor across 17 posts. The first page
        # contains three large bodies and must preserve every post/revision ID
        # and locale even after the shared text allowance is exhausted.
        budget_args = {"topicId": "final-projection-topic"}
        budget_cursor = None
        seen_posts = []
        first_budget_page = True
        while True:
            reset_introspection_budget()
            fields = {**budget_args, **({"cursor": budget_cursor} if budget_cursor else {})}
            page_result = completed_tool("read_topic", fields)["result"]
            posts = page_result["projection"]["posts"]
            assert posts and len(posts) <= 15
            if first_budget_page:
                assert page_result["coverage"] == "partial" and page_result["nextCursor"]
                assert len(posts) == 15  # descriptive budget does not discard addressable posts
                assert len(posts[0]["body"]["originalContent"]) <= 9000
                assert sum(len(post["body"]["originalContent"]) for post in posts) < 27000
            for post in posts:
                assert post["id"] and post["id"] not in seen_posts
                assert post["body"]["id"] == post["id"] + "-revision"
                assert post["body"]["sourceLocale"] == "en"
                seen_posts.append(post["id"])
            budget_cursor = page_result["nextCursor"]
            first_budget_page = False
            if budget_cursor is None:
                break
        assert seen_posts == ["final-projection-topic-" + str(i).zfill(2) for i in range(17)]

        # M-04: force the structural byte ceiling, not the text allowance.
        # Each ID is valid within the reader contract (<=2048 characters).
        # Fifteen posts' mandatory post/revision/parent/attachment IDs alone
        # exceed 65536 bytes. The native smaller page must not skip any.
        structural_topic = "final-structural-topic"
        def structural_post(i):
            return "final-structural-post-" + str(i).zfill(2) + "x" * 1176
        def structural_asset(i):
            return "final-structural-asset-" + str(i).zfill(2) + "y" * 1175
        expected_ids = [structural_post(i) for i in range(17)]
        assert sum(len(structural_post(i)) + len(structural_post(i) + "-revision")
            + (len(structural_post(0)) if i else 0) + len(structural_asset(i))
            for i in range(15)) > 65536
        structural_cursor = None
        structural_seen = []
        structural_page_sizes = []
        while True:
            reset_introspection_budget()
            args = {"topicId": structural_topic, **({"cursor": structural_cursor} if structural_cursor else {})}
            result = completed_tool("read_topic", args)["result"]
            posts = result["projection"]["posts"]
            assert posts and len(posts) <= 15 and result["coverage"] == "complete"
            assert len(json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode("utf-8")) <= 65536
            structural_page_sizes.append(len(posts))
            for post in posts:
                i = len(structural_seen)
                assert i < len(expected_ids)
                assert post["id"] == expected_ids[i]
                assert post["parentPostId"] == (expected_ids[0] if i else None)
                assert post["body"]["id"] == expected_ids[i] + "-revision"
                assert post["body"]["sourceLocale"] == "en"
                assert post["body"]["originalContent"] == "Structural post " + str(i)
                assert post["attachments"] == [{"id": structural_asset(i), "fileName": "structural.txt", "byteSize": 4, "detectedType": "text"}]
                structural_seen.append(post["id"])
            structural_cursor = result["nextCursor"]
            if structural_cursor is None:
                break
            assert len(structural_seen) < len(expected_ids)
        assert structural_page_sizes == [7, 10]
        assert structural_seen == expected_ids

        # FC-F01: read actual published 0/1/200/401/0 attachment posts.
        # Check the emitted full MCP output, not just the catalog envelope.
        attachment_topic = "fc-f01-topic"
        attachment_counts = [0, 1, 200, 401, 0]
        expected_attachment_pages = [[(0, 0), (1, 1)], [(2, 200)], [(3, 200)], [(3, 200)], [(3, 1), (4, 0)]]
        attachment_validator = Draft202012Validator(all_by_name["read_topic"]["outputSchema"])
        Draft202012Validator.check_schema(all_by_name["read_topic"]["outputSchema"])
        attachment_seen = [[] for _ in attachment_counts]
        attachment_cursor = None
        attachment_cursors = set()
        attachment_pages = []
        first_split = None
        first_split_args = None
        first_split_cursor = None
        for page_index, expected_page in enumerate(expected_attachment_pages):
            reset_introspection_budget()
            fields = {"topicId": attachment_topic, **({"cursor": attachment_cursor} if attachment_cursor else {})}
            receipt = completed_tool("read_topic", fields)
            attachment_validator.validate(receipt)
            result = receipt["result"]
            assert result["coverage"] == "complete" and result["projection"]["id"] == attachment_topic
            assert len(json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode("utf-8")) <= 65536
            posts = result["projection"]["posts"]
            assert len(posts) == len(expected_page)
            actual_page = []
            for post, (p, count) in zip(posts, expected_page):
                assert post["id"] == attachment_topic + "-" + str(p)
                assert post["parentPostId"] == (attachment_topic + "-0" if p else None)
                assert post["body"] == {"id": post["id"] + "-revision", "originalContent": "Attachment paging post " + str(p), "sourceLocale": "en"}
                assert len(post["attachments"]) == count
                actual_page.append((p, len(post["attachments"])))
                for asset in post["attachments"]:
                    i = len(attachment_seen[p])
                    expected_id = "fca00000-0000-4000-8000-" + format(p * 1000 + i, "012x")
                    assert asset == {"id": expected_id, "fileName": "file-" + str(i + 1) + ".txt", "byteSize": 4, "detectedType": "text"}
                    attachment_seen[p].append(asset["id"])
            attachment_pages.append(actual_page)
            attachment_cursor = result["nextCursor"]
            if page_index == 2:
                first_split, first_split_args, first_split_cursor = receipt, fields, attachment_cursor
                assert_read_replay(first_split, first_split_args, "read-ok")
            if page_index < len(expected_attachment_pages) - 1:
                assert attachment_cursor and attachment_cursor not in attachment_cursors
                attachment_cursors.add(attachment_cursor)
            else:
                assert attachment_cursor is None
        assert attachment_pages == expected_attachment_pages
        assert [len(ids) for ids in attachment_seen] == attachment_counts
        assert len(set(asset for ids in attachment_seen for asset in ids)) == sum(attachment_counts)
        assert first_split_cursor and first_split and first_split_args
        # An old continuation must not reveal newly hidden attachments.
        reset_introspection_budget()
        hide_attachment = prepare_group("single", [[("hide_post", {"topicId": attachment_topic,
            "postId": attachment_topic + "-3", "reason": "FC-F01 continuation privacy"})]])
        assert call_write("hide_post", coords(hide_attachment, 0, 0))["status"] == "committed"
        # The original ordinary post page remains readable, but its projection changed.
        assert_read_replay(first_split, first_split_args, "stale", code="projection-changed")
        reset_introspection_budget()
        denied = mcp(both["access_token"], "tools/call", {"name": "read_topic", "arguments":
            {"topicId": attachment_topic, "cursor": first_split_cursor}}).json()["result"]["structuredContent"]
        denied = await_terminal(both["access_token"], denied)
        assert denied["status"] == "denied" and denied["code"] == "resource-unavailable" and "result" not in denied
        attachment_validator.validate(denied)
        reset_introspection_budget()
        restore_attachment = prepare_group("single", [[("restore_post", {"topicId": attachment_topic,
            "postId": attachment_topic + "-3", "reason": "FC-F01 continuation privacy complete"})]])
        assert call_write("restore_post", coords(restore_attachment, 0, 0))["status"] == "committed"
        reset_introspection_budget()
        # Hide/Restore ABA cannot revive the old attachment continuation.
        denied = mcp(both["access_token"], "tools/call", {"name": "read_topic", "arguments":
            {"topicId": attachment_topic, "cursor": first_split_cursor}}).json()["result"]["structuredContent"]
        denied = await_terminal(both["access_token"], denied)
        assert denied["status"] == "denied" and denied["code"] == "resource-unavailable" and "result" not in denied
        attachment_validator.validate(denied)
        assert all("fc-f01-private-object-" not in item["body"] for item in comments)
        print("FORUM_CONTROL_BROWSER fc-f01-native-attachment-continuation-and-privacy", flush=True)

        # M-04 same-class: traverse all 208 fixture signals in mixed Attention.
        # A page of 50 topic groups previously could overflow 200 cases.
        mixed_cursor = None
        mixed_seen_ids = set()
        mixed_seen_markers = set()
        mixed_expected = {("final-mixed-topic-" + str(i), "final-mixed-" + str(i) + "-" + str(j))
            for i in range(8) for j in range(26)}
        while True:
            reset_introspection_budget()
            mixed_args = {"group": "mixed", **({"cursor": mixed_cursor} if mixed_cursor else {})}
            mixed_result = completed_tool("read_attention_signals", mixed_args)["result"]
            mixed_cases = mixed_result["projection"]["cases"]
            assert mixed_result["coverage"] == "complete"
            assert mixed_cases and len(mixed_cases) <= 50
            for case in mixed_cases:
                assert case["id"] and case["id"] not in mixed_seen_ids
                mixed_seen_ids.add(case["id"])
                if case["topicId"].startswith("final-mixed-topic-"):
                    assert case["kind"] == "needs-details" and case["type"] == "signal"
                    marker = (case["topicId"], case["explanation"])
                    assert marker in mixed_expected and marker not in mixed_seen_markers
                    mixed_seen_markers.add(marker)
            mixed_cursor = mixed_result["nextCursor"]
            assert bool(mixed_cursor) == mixed_result["projection"]["hasMore"]
            if mixed_cursor is None:
                break
            assert len(mixed_seen_ids) < 300
        assert mixed_seen_markers == mixed_expected

        # M-05: walk the complete role keyset, including the 201st added
        # role. Compare each native grant, not just response status/count.
        role_cursor = None
        seen_roles = {}
        while True:
            reset_introspection_budget()
            role_result = completed_tool("read_authorization_settings",
                {"cursor": role_cursor} if role_cursor else {})["result"]
            roles = role_result["projection"]["roles"]
            assert roles and len(roles) <= 25
            assert role_result["coverage"] == "complete"
            for role in roles:
                assert role["id"] and role["id"] not in seen_roles
                seen_roles[role["id"]] = role
            role_cursor = role_result["nextCursor"]
            if role_cursor is None:
                break
            assert len(seen_roles) < 300
        for i in range(201):
            suffix = str(i).zfill(3)
            role = seen_roles["final-role-" + suffix]
            assert role["slug"] == "zz-final-role-" + suffix
            assert role["displayName"] == "Final role " + str(i)
            assert role["isSystem"] is False
            assert role["grants"] == ["forum.topic.pin" if i % 2 == 0 else "forum.reply.create"]
        assert sum(role["isSystem"] for role in seen_roles.values()) == 3
        print("FORUM_CONTROL_BROWSER final-read-addressability-and-role-pagination", flush=True)
        reset_introspection_budget()

        # Two canonical lifecycle entries: ordinary web command and MCP. Both
        # preserve immutable event identity/retention; repeat reads never mutate.
        # M-02: existing list receipt must lose the old identity when the
        # canonical web lifecycle operation deactivates its target.
        user_args = {"search": "stage-g-web-target"}
        user_snapshot = completed_tool("list_users", user_args)
        old_user = next(user for user in user_snapshot["result"]["projection"]["items"] if user["id"] == "stage-g-web-target")
        assert old_user["name"] == "stage-g-web-target"
        assert_read_replay(user_snapshot, user_args, "read-ok")
        web_operation = str(uuid.uuid4())
        response = web_post("/en/users/stage-g-web-target/owner/deactivate", {"intent": "deactivate", "expectedActorId": "fixture-owner",
            "targetUserId": "stage-g-web-target", "operationId": web_operation})
        assert response.status == 200 and response.json()["changed"] is True
        assert_read_replay(user_snapshot, user_args, "stale")
        reset_introspection_budget()
        now_user = next(user for user in completed_tool("list_users", user_args)["result"]["projection"]["items"]
            if user["id"] == "stage-g-web-target")
        assert now_user["name"] == "Deleted user"
        repeated = web_post("/en/users/stage-g-web-target/owner/deactivate", {"intent": "deactivate", "expectedActorId": "fixture-owner",
            "targetUserId": "stage-g-web-target", "operationId": web_operation})
        assert repeated.status == 200 and repeated.json()["changed"] is False
        assert repeated.json()["eventId"] == response.json()["eventId"]
        deactivated, saved = g_write("deactivate_account", {"userId": g_target})
        assert deactivated["changed"] and deactivated["target"] == {"kind": "user", "id": g_target}
        assert call_write("deactivate_account", coords(saved, 0, 0)) == deactivated
        private_receipt = completed_tool("read_owner_user_private_profile", {"userId": g_target})
        Draft202012Validator(all_by_name["read_owner_user_private_profile"]["outputSchema"]).validate(private_receipt)
        private = private_receipt["result"]["projection"]
        account_event = next(e for e in private["history"]["entries"]
            if e["origin"] == "account-event" and e["id"] == deactivated["eventId"])
        assert account_event["values"]["targetUserId"] == g_target
        assert account_event["values"]["state"] == "deactivated"
        assert account_event["values"]["retainAtLeastUntil"] == deactivated["retainAtLeastUntil"]
        assert private["lifecycle"]["status"] == "deactivated"
        assert private["lifecycle"]["deactivatedAt"] == deactivated["deactivatedAt"]
        assert private["lifecycle"]["retainAtLeastUntil"] == deactivated["retainAtLeastUntil"]
        public = completed_tool("read_user_profile", {"userId": g_target})["result"]["projection"]
        assert public["identityKind"] == "deleted" and g_target not in public.get("name", "")
        retained_topic = completed_tool("read_topic", {"topicId": "stage-d-topic"})["result"]["projection"]
        assert retained_topic["id"] == "stage-d-topic" and retained_topic["posts"]
        assert all("stage-g-private" not in c["body"] and "stage-g-role" not in c["body"] for c in comments)
        assert not fixture_errors
        print("FORUM_CONTROL_BROWSER stage-g-native-account-lifecycle-web-parity-retention", flush=True)
        # Independent Stage-I scope scenario: the inherited A-H path above
        # keeps its original 20 token requests. Start a fresh disposable token
        # bucket for this scenario's mint + downscoped refresh (two requests).
        # The real native limiter stays active throughout the scenario.
        reset_introspection_budget(include_token=True)
        # F03: a downscoped native refresh preserves the original grant. A
        # status read proves ownership of the *unfinished* write, while the
        # recovery endpoint must independently require bearer write scope.
        saved_both, saved_token = both, token
        try:
            both = mint(page, [read, write, "offline_access"])
            token = both["access_token"]
            scoped_task = h_prepare("single", [[("pin_topic", {"topicId": "stage-i-scope-topic"})]])
            reset_introspection_budget()
            drop_next_delivery.append("scope-only")
            scoped = register_unstarted("pin_topic", scoped_task)
            narrowed = form("token", grant_type="refresh_token", refresh_token=both["refresh_token"],
                resource=resource, scope=read + " offline_access")
            assert narrowed.status == 200
            read_bearer = narrowed.json()["access_token"]
            claims = form("introspect", token=read_bearer, token_type_hint="access_token").json()
            assert claims["active"] is True and read in claims["scope"].split() and write not in claims["scope"].split()
            observed = client.post(origin + "/api/forum-control/status", headers={"Authorization": "Bearer " + read_bearer},
                data={"requestId": scoped["requestId"]})
            assert observed.status == 200 and observed.json()["code"] == "registered"
            sleep(2.2)
            before_scope = recovery_state(scoped["requestId"])
            assert before_scope["reserved"] is False and before_scope["started"] is False
            dispatched_before_scope = len(actions_dispatches)
            assert client.post(origin + "/api/forum-control/recover", headers={"Authorization": "Bearer " + read_bearer},
                data={"requestId": scoped["requestId"]}).status == 401
            assert len(actions_dispatches) == dispatched_before_scope
            assert recovery_state(scoped["requestId"]) == before_scope
        finally:
            both, token = saved_both, saved_token
        print("FORUM_CONTROL_BROWSER stage-i-recovery-requires-original-write-scope", flush=True)

        # M-07: isolated read-only native OAuth grant for the monitoring
        # suite; retain honest partial/placeholder semantics.
        reset_introspection_budget(include_token=True)
        saved_both = both
        both = mint(page, [read])
        try:
            def monitor(area, key, field, predicate, source="web"):
                reset_introspection_budget()
                receipt = completed_tool("read_monitor_" + area, {})
                result = receipt["result"]
                assert result["source"] == source and result["coverage"] in ("complete", "partial")
                projection = result["projection"]
                assert projection["area"] == area
                if area in ("localization", "data", "files", "integrations"):
                    Draft202012Validator(all_by_name["read_monitor_" + area]["outputSchema"]).validate(receipt)
                if area in ("localization", "data"):
                    monitors = {m["key"]: m for m in projection["monitors"]}
                    assert len(monitors) == len(projection["monitors"])
                    degraded = any(m["recording"] == "unavailable" for m in monitors.values())
                    if area == "localization":
                        assert set(monitors) == {"localization.registry", "localization.ui", "localization.content", "localization.budget"}
                        coverage = projection["detailCoverage"]
                        assert set(coverage) == {"locales", "bundles", "budgetWindows"}
                        for name, detail in coverage.items():
                            assert 0 <= detail["returnedCount"] == len(projection[name]) <= detail["nativeCount"]
                            degraded |= detail["returnedCount"] < detail["nativeCount"]
                        degraded |= monitors["localization.budget"]["values"]["windowsTruncated"] is True
                        assert predicate(monitors[key]["values"][field])
                    else:
                        assert set(monitors) == {"data.application", "data.compatibility", "data.retention"}
                        assert projection["compiledExpectedMigration"] and projection["deployedMigration"] == "unchecked"
                        for item in monitors.values():
                            summary, checks = item["summary"], item["checks"]
                            assert summary["checks"] == len(checks)
                            assert summary["checks"] == summary["successful"] + summary["incompatible"] + summary["unavailable"]
                            degraded |= any(check["status"] not in ("measured", "compatible")
                                or check["aggregateMismatch"] or check["omittedEntries"] > 0 for check in checks)
                        assert predicate(monitors[key]["summary"][field])
                    if degraded:
                        assert result["coverage"] == "partial"
                    return

                if area in ("files", "integrations"):
                    slots = projection["storageSamples"]
                    assert set(slots) == {
                        "storage:" + operation + ":" + outcome
                        for operation in ("reserve", "put", "get", "delete", "listReservations")
                        for outcome in ("returned", "declined", "threw")
                        if outcome != "declined" or operation in ("reserve", "put", "get")
                    }
                    for scope, sample in slots.items():
                        if sample is not None:
                            _, operation, outcome = scope.split(":")
                            assert set(sample) == {"id", "observedAt", "ageMs", "value"}
                            assert set(sample["value"]) == {"operation", "resultClass", "category", "phase", "callReturnedAt", "durationMs"}
                            assert sample["value"]["operation"] == operation and sample["value"]["resultClass"] == outcome

                values = {m["path"]: m["value"] for m in projection["measures"]}
                if key == "background.translation":
                    assert values[area + ".monitorKey"] == key
                    assert predicate(values[area + ".values." + field])
                else:
                    prefixes = [path[:-len(".key")] for path, value in values.items()
                        if path.endswith(".key") and value == key]
                    assert len(prefixes) == 1, "Missing measured monitor " + key
                    assert predicate(values[prefixes[0] + ".values." + field])

            monitor("system", "system.runtime", "state", lambda v: v == "serving")
            monitor("accounts", "accounts.users", "total", lambda v: int(v) >= 29)
            monitor("security", "security.attachments", "total", lambda v: int(v) >= 1)
            monitor("forum", "forum.structure", "topics", lambda v: int(v) >= 17)
            monitor("localization", "localization.registry", "registryHealthy", lambda v: v is True, "combined")
            monitor("notifications", "notifications.inbox", "total", lambda v: int(v) >= 2)
            monitor("files", "files.assets", "assets", lambda v: int(v) >= 3)
            monitor("administration", "administration.authorization", "roles", lambda v: int(v) >= 201)
            monitor("moderation", "moderation.complaints", "cases", lambda v: int(v) >= 3)
            monitor("background", "background.translation", "pending", lambda v: isinstance(v, str) and v.isdigit())
            monitor("data", "data.application", "checks", lambda v: isinstance(v, int) and v > 0, "combined")
            monitor("integrations", "integrations.database", "webBindingPresent", lambda v: v is True)
            reset_introspection_budget()
            infrastructure = completed_tool("read_monitor_infrastructure", {})["result"]
            assert infrastructure["source"] == "placeholder" and infrastructure["coverage"] == "partial"
            assert infrastructure["projection"] == {"area": "infrastructure", "state": "placeholder", "measures": []}
            reset_introspection_budget()
            super_receipt = completed_tool("read_super_admin_overview", {})
            Draft202012Validator(all_by_name["read_super_admin_overview"]["outputSchema"]).validate(super_receipt)
            super_overview = super_receipt["result"]
            assert super_overview["source"] == "combined" and super_overview["coverage"] in ("complete", "partial")
            overview_projection = super_overview["projection"]
            assert isinstance(overview_projection["recentUnavailable"], bool)
            assert isinstance(overview_projection["sampleCoverageUnavailable"], bool)
            if overview_projection["recentUnavailable"] or overview_projection["sampleCoverageUnavailable"]:
                assert super_overview["coverage"] == "partial"
            assert "recent" not in overview_projection and "samples" not in overview_projection
            areas = {a["area"]: a for a in overview_projection["areas"]}
            assert set(areas) == {"system", "accounts", "security", "forum", "localization", "notifications", "files",
                "administration", "moderation", "background", "data", "integrations", "infrastructure"}
            assert areas["infrastructure"]["status"] == "placeholder"
            assert any(a["connection"] == "web-database" and a["status"] == "measured" for a in areas["forum"]["sources"])
            assert any(a["connection"] == "application" and a["status"] == "measured" for a in areas["integrations"]["sources"])

            filters = {"origin": "admin-history", "kind": "category.created"}
            scoped_history = reader_projection("read_owner_history", {**filters, "monitor": "forum.structure"})
            assert scoped_history["entries"]
            assert all(e["origin"] == "admin-history" and e["kind"] == "category.created"
                and "forum.structure" in e["monitorKeys"] for e in scoped_history["entries"])
            event_log = reader_projection("read_owner_event_log", filters)
            assert event_log["entries"]
            assert {e["id"]: e["values"] for e in scoped_history["entries"]} == {e["id"]: e["values"] for e in event_log["entries"]}
            for receipt in (category_a, category_b):
                creation = next(e for e in scoped_history["entries"] if e["id"] == receipt["eventId"])
                assert creation["values"]["beforeExists"] is False
                assert creation["values"]["afterName"]
                assert creation["values"]["afterSortPosition"]
            reset_introspection_budget()
            sample_receipt = completed_tool("read_owner_history", {"monitor": "system.requests", "origin": "system-observation"})
            Draft202012Validator(all_by_name["read_owner_history"]["outputSchema"]).validate(sample_receipt)
            samples = sample_receipt["result"]["projection"]["entries"]
            assert samples and all("count" in e["values"] for e in samples)
        finally:
            both = saved_both
        assert positive_readers == canonical_reader_names, "Missing positive canonical reads: " + ", ".join(sorted(canonical_reader_names - positive_readers))
        assert not fixture_errors
        assert all("final-hidden-private" not in c["body"] and "final-blocked.exe" not in c["body"] for c in comments)
        print("FORUM_CONTROL_BROWSER final-positive-canonical-readers-" + str(len(positive_readers)), flush=True)

        # Independent final scenario: its mint and rejected refresh use a fresh
        # native token bucket after the isolated Stage-I scope scenario's two
        # requests. No Stage-I token request is charged to inherited scenarios.
        reset_introspection_budget(include_token=True)

        diagnostic("final-session-mint-start")
        diagnose = True
        live = mint(page, [read, write, "offline_access"])
        diagnose = False
        oauth_budget_command("--verify-token")
        assert isinstance(live["refresh_token"], str) and live["refresh_token"]
        assert mcp(live["access_token"], "tools/list", {}).status == 200
        diagnostic("final-session-mint-ok")

        diagnostic("final-session-sign-out-start")
        signed_out = owner.request.post(issuer + "/sign-out", headers={"Origin": origin}, data={}, max_redirects=0)
        diagnostic("final-session-sign-out-http-" + str(signed_out.status))
        assert signed_out.status == 200 and signed_out.json()["success"] is True
        diagnostic("final-session-sign-out-ok")

        diagnostic("final-session-old-access-start")
        old_access = mcp(live["access_token"], "tools/list", {})
        diagnostic("final-session-old-access-http-" + str(old_access.status))
        assert old_access.status == 401
        diagnostic("final-session-old-access-ok")

        diagnostic("final-session-replacement-start")
        login(owner, "fixture-owner")
        replacement_access = mcp(live["access_token"], "tools/list", {})
        diagnostic("final-session-replacement-old-access-http-" + str(replacement_access.status))
        assert replacement_access.status == 401
        diagnostic("final-session-replacement-ok")

        diagnostic("final-session-old-refresh-start")
        old_refresh = form("token", grant_type="refresh_token", refresh_token=live["refresh_token"], resource=resource)
        diagnostic("final-session-old-refresh-http-" + str(old_refresh.status))
        assert old_refresh.status == 400 and old_refresh.json()["error"] == "invalid_grant"
        diagnostic("final-session-old-refresh-ok")

        diagnostic("final-session-no-external-start")
        assert not external
        diagnostic("final-session-no-external-ok")
        print("FORUM_CONTROL_BROWSER original-session-termination", flush=True)
        client.dispose()
        browser.close()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 4243), GitHubFixture)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        run()
    except Exception:
        # Avoid Playwright assertion details containing callback code or cookies.
        raise SystemExit("Local OAuth/GitHub Chromium acceptance failed") from None
    finally:
        server.shutdown()
        server.server_close()
