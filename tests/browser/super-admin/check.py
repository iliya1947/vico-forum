"""SA-01 connected Chromium/Worker/Better Auth/PostgreSQL17 acceptance.

Only disposable local *_test storage and synthetic Owner binding; not deployed acceptance.
"""
import argparse
import json
import os
from contextlib import contextmanager
from pathlib import Path
import shutil
import subprocess
import threading
import time
from urllib.parse import quote, urlparse
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright
import sys
from pathlib import Path as FixturePath
sys.path.insert(0, str(FixturePath(__file__).resolve().parents[1]))
from verified_fixture import signup_verified_session

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:4195")
parser.add_argument("--output", type=Path, required=True)
args = parser.parse_args()
base = args.url.rstrip("/")
db = os.environ.get("DATABASE_URL", "")
assert urlparse(base).hostname in ("localhost", "127.0.0.1")
assert urlparse(db).hostname in ("localhost", "127.0.0.1")
assert urlparse(db).path.endswith("_test")
repo = Path(__file__).resolve().parents[3]
node = shutil.which("node")
assert node
args.output.mkdir(parents=True, exist_ok=True)
owner_id = "sa01-synthetic-owner"
prefix = "sa01-" + uuid4().hex
records, page_errors, external = [], [], []


def sql(statement, params=None):
    js = """import pg from 'pg';
const input=JSON.parse(await new Promise(resolve=>{let text='';
process.stdin.on('data',chunk=>text+=chunk);
process.stdin.on('end',()=>resolve(text));}));
const client=new pg.Client({connectionString:process.env.DATABASE_URL});
await client.connect();
try{console.log(JSON.stringify((await client.query(input.statement,input.params)).rows));}
finally{await client.end();}"""
    result = subprocess.run(
        [node, "--input-type=module", "-e", js], cwd=repo,
        input=json.dumps({"statement": statement, "params": params or []}),
        text=True, capture_output=True, check=True,
    )
    return json.loads(result.stdout)


@contextmanager
def exclusive_lock(table, release_after=None):
    assert table in (
        "admin_history", "owner_events", "owner_attempt_patterns",
        "owner_monitor_observations",
    )
    js = """import pg from 'pg';
const client=new pg.Client({connectionString:process.env.DATABASE_URL});
await client.connect();await client.query('begin');
await client.query('lock table "'+process.argv[1]+'" in access exclusive mode');
console.log('LOCKED');
process.stdin.once('data',async()=>{await client.query('rollback');await client.end();});"""
    child = subprocess.Popen(
        [node, "--input-type=module", "-e", js, table], cwd=repo,
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        text=True, bufsize=1,
    )
    timer = None
    try:
        line = child.stdout.readline().strip()
        assert line == "LOCKED", (table, line, child.stderr.read())
        if release_after is not None:
            # Short-lived observation lock tests degraded recording, not a
            # long-running unavailable database. Release while HTTP is inflight.
            def release():
                if child.poll() is None:
                    child.stdin.write("release\n")
                    child.stdin.flush()
            timer = threading.Timer(release_after, release)
            timer.start()
        yield
    finally:
        if timer is not None:
            timer.join(timeout=15)
            assert not timer.is_alive(), "timed PostgreSQL lock was not released"
        if child.poll() is None:
            child.stdin.write("release\n")
            child.stdin.flush()
        child.stdin.close()
        child.wait(timeout=15)
        assert child.returncode == 0, (table, child.returncode, child.stderr.read())
        child.stdout.close()
        child.stderr.close()


def record(name, **facts):
    item = {"case": name, **facts}
    records.append(item)
    print("SA01_ACCEPTANCE " + json.dumps(item, ensure_ascii=False), flush=True)


def rows_until(statement, params=None, check=lambda rows: bool(rows), seconds=12):
    """Poll only local disposable database for eventual Worker waitUntil telemetry."""
    deadline = time.monotonic() + seconds
    rows = []
    while time.monotonic() < deadline:
        rows = sql(statement, params)
        if check(rows):
            return rows
        time.sleep(0.2)
    raise AssertionError(("expected persisted SA02 evidence", statement, rows))


def source_identity_in(path, source_id, origin, page, context):
    """The same source identity is a single row in original scoped/global History."""
    get(page, path)
    rows = page.locator('li[data-history-origin="' + origin + '"]')
    matches = rows.filter(has=page.locator("bdi", has_text=source_id))
    expect(matches).to_have_count(1)
    data = request(context, path + ".data")
    assert source_id in data.text(), (path, source_id)

def no_store(response):
    cache = {value.strip().lower() for value in response.headers.get("cache-control", "").split(",")}
    assert {"private", "no-store"} <= cache, (response.url, response.status, response.headers)


def guarded(ctx):
    ctx.route("**/*", lambda route: route.continue_()
              if route.request.url.startswith(base + "/")
              else (external.append(route.request.url), route.abort())[-1])


def get(page, path, status=200, private=True):
    response = page.goto(base + path, wait_until="domcontentloaded")
    assert response and response.status == status, (path, getattr(response, "status", None), page.url)
    if private:
        no_store(response)
    return response


def request(ctx, path, status=200):
    response = ctx.request.get(base + path, timeout=30000)
    assert response.status == status, (path, response.status, response.text()[:300])
    no_store(response)
    return response


def data_path(path):
    return path.replace("?", ".data?", 1) if "?" in path else path + ".data"


def account(browser, name, ip):
    ctx = browser.new_context(
        viewport={"width": 1280, "height": 900},
        extra_http_headers={"cf-connecting-ip": ip},
        service_workers="block",
    )
    guarded(ctx)
    response = signup_verified_session(sql, ctx.request, base,
        headers={"Origin": base}, data={
            "name": "SA01 " + name, "email": prefix + "-" + name + "@test.invalid",
            "password": "synthetic-browser-password-123456",
        })
    assert response.status == 200, (name, response.status, response.text()[:300])
    page = ctx.new_page()
    page.set_default_timeout(30000)
    page.on("pageerror", lambda error: page_errors.append(str(error)))
    return ctx, page, response.json()["user"]["id"]


try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            channel=os.environ.get("PLAYWRIGHT_CHANNEL", "chromium"),
            headless=True, args=["--no-sandbox"],
        )
        guest_ctx = browser.new_context(service_workers="block")
        guarded(guest_ctx)
        guest = guest_ctx.new_page()
        guest.on("pageerror", lambda error: page_errors.append(str(error)))
        endpoints = (
            "/en/super-admin", "/en/super-admin/monitoring",
            "/en/super-admin/monitoring/system",
            "/en/super-admin/monitoring/system/system.runtime/history",
            "/en/super-admin/events", "/en/super-admin/infrastructure",
        )
        for path in endpoints:
            request(guest_ctx, path, 401)
        request(guest_ctx, "/en/super-admin/events?before=invalid", 401)
        record("guest-denied-on-all-six-routes-before-cursor-parsing")

        owner_ctx, owner, original_id = account(browser, "owner", "203.0.113.71")
        admin_ctx, admin, admin_id = account(browser, "admin", "203.0.113.72")
        sql('insert into "user"(id,name,email) values($1,$2,$3)',
            [owner_id, "SA01 Bound Owner", prefix + "-bound@test.invalid"])
        assert sql('update "session" set user_id=$1 where user_id=$2 returning id',
                   [owner_id, original_id])
        sql("insert into authz_user_permission_overrides(user_id,permission_key,effect) "
            "values($1,'access.authorization.manage','allow')", [admin_id])
        for path in endpoints:
            request(admin_ctx, path, 403)
        request(admin_ctx, "/en/super-admin/events?before=invalid", 403)
        get(admin, "/en/admin")
        expect(admin.locator('a[href="/en/super-admin"]')).to_have_count(0)
        get(admin, "/en/users/" + admin_id, private=False)
        expect(admin.locator('a[href="/en/super-admin"]')).to_have_count(0)
        record("admin-with-authorization-access-still-denied-owner-surface")

        # D4.2: even malformed routes/cursors must reject before any private
        # source read on BOTH document and React Router .data requests.
        protected = (
            "/en/super-admin/monitoring/accounts",
            "/en/super-admin/monitoring/security",
            "/en/super-admin/monitoring/accounts/accounts.users/history",
            "/en/super-admin/monitoring/security/security.auth/history",
            "/en/super-admin/monitoring/accounts/security.auth/history",
            "/en/super-admin/events?before=malformed",
            "/en/super-admin/monitoring/security/security.auth/history?before=bad",
        )
        for path in protected:
            request(guest_ctx, path, 401)
            request(guest_ctx, data_path(path), 401)
            request(admin_ctx, path, 403)
            request(admin_ctx, data_path(path), 403)
        record("sa02-guest-and-non-owner-guard-before-cursor-and-scope-for-document-data")

        # D4.1: prove canonical Better Auth facts with original IDs across
        # stored PostgreSQL facts, current Monitoring, adjacent History and global log.
        admin_facts = rows_until(
            "select id,kind,entity_id,target_user_id from owner_events "
            "where source='auth' and target_user_id=$1 "
            "and kind in ('account.created','auth.methodLinked','auth.sessionCreated')",
            [admin_id], lambda rows: {
                "account.created", "auth.methodLinked", "auth.sessionCreated"
            } <= {row["kind"] for row in rows})
        for kind, table, key in (
            ("account.created", "user", "accounts.users"),
            ("auth.methodLinked", "account", "accounts.methods"),
            ("auth.sessionCreated", "session", "accounts.sessions"),
        ):
            matching = [row for row in admin_facts if row["kind"] == kind]
            assert len(matching) == 1, (kind, matching)
            fact = matching[0]
            persisted = sql('select id from "' + table + '" where id=$1', [fact["entity_id"]])
            assert len(persisted) == 1, (kind, fact)
            path = "/en/super-admin/monitoring/accounts/" + key + "/history"
            source_identity_in(path, fact["id"], "auth-event", owner, owner_ctx)
            source_identity_in("/en/super-admin/events", fact["id"], "auth-event", owner, owner_ctx)
        get(owner, "/en/super-admin/monitoring/accounts")
        assert admin_id not in owner.content(), "Accounts current must expose counts, not private account IDs"
        expect(owner.locator('[data-monitor-key="accounts.users"]')).to_have_count(1)
        expected_users = sql('select count(*)::text as total from "user"')[0]["total"]
        assert expected_users in owner.locator('[data-monitor-key="accounts.users"]').inner_text().replace(",", "")
        record("sa02-real-signup-and-method-session-facts-same-source-across-history")

        # One new canonical signed-in session and one real credential change;
        # do not synthesize either source event or create a second action backend.
        admin_email = prefix + "-admin@test.invalid"
        old_password = "synthetic-browser-password-123456"
        new_password = "sa02-real-new-password-123456"
        change = admin_ctx.request.post(base + "/api/auth/change-password",
            headers={"Origin": base}, data={
                "currentPassword": old_password, "newPassword": new_password,
                "revokeOtherSessions": False,
            })
        assert change.status == 200, (change.status, change.text()[:240])
        changed = rows_until(
            "select id,entity_id from owner_events where source='auth' "
            "and kind='auth.passwordChanged' and target_user_id=$1",
            [admin_id], lambda rows: len(rows) == 1)
        account_id = sql("select id from account where user_id=$1 and provider_id='credential'",
                         [admin_id])
        assert len(account_id) == 1 and changed[0]["entity_id"] == account_id[0]["id"]
        source_identity_in(
            "/en/super-admin/monitoring/accounts/accounts.methods/history",
            changed[0]["id"], "auth-event", owner, owner_ctx)
        source_identity_in(
            "/en/super-admin/events", changed[0]["id"], "auth-event", owner, owner_ctx)

        session_ctx = browser.new_context(
            user_agent="Mozilla/5.0 SA02-D4-second-session",
            extra_http_headers={"cf-connecting-ip": "203.0.113.74"},
            service_workers="block",
        )
        guarded(session_ctx)
        sign_in = session_ctx.request.post(base + "/api/auth/sign-in/email",
            headers={"Origin": base},
            data={"email":admin_email,"password":new_password})
        assert sign_in.status == 200, (sign_in.status, sign_in.text()[:240])
        second_sessions = sql('select id from "session" where user_id=$1 and user_agent like $2',
                              [admin_id, "%SA02-D4-second-session%"])
        assert len(second_sessions) == 1, second_sessions
        second_sid = second_sessions[0]["id"]
        signed = rows_until(
            "select id from owner_events where source='auth' "
            "and kind='auth.sessionCreated' and entity_id=$1",
            [second_sid], lambda rows: len(rows) == 1)
        source_identity_in("/en/super-admin/monitoring/accounts/accounts.sessions/history",
                           signed[0]["id"], "auth-event", owner, owner_ctx)

        # Existing Account & security revokes the other user's session by
        # server-owned ID resolution; tokens are never fed into the form or journal.
        get(admin, "/en/settings/account")
        forms = admin.locator('.settings-account-revoke-form').filter(
            has=admin.locator('input[name="sessionId"][value="' + second_sid + '"]'))
        expect(forms).to_have_count(1)
        forms.get_by_role("button", name="Sign out this other session").click()
        expect(forms).to_have_count(0)
        assert not sql('select id from "session" where id=$1', [second_sid])
        revoked = rows_until(
            "select id from owner_events where source='auth' "
            "and kind='auth.sessionDeleted' and entity_id=$1",
            [second_sid], lambda rows: len(rows) == 1)
        source_identity_in("/en/super-admin/monitoring/accounts/accounts.sessions/history",
                           revoked[0]["id"], "auth-event", owner, owner_ctx)
        source_identity_in("/en/super-admin/events",
                           revoked[0]["id"], "auth-event", owner, owner_ctx)
        assert session_ctx.request.get(base + "/en/settings/account").status == 401
        record("sa02-real-password-change-login-revoke-provenance")

        # Existing non-Owner access denials are coalesced by immutable original
        # ID: two more calls increase one group's count instead of making copies.
        access_query = (
            "select id,count::text as count from owner_attempt_patterns "
            "where surface='access' and operation='owner-guard' "
            "and actor_user_id=$1 and network_ip=$2::inet and http_status=403 "
            "order by admitted_at desc"
        )
        before_rows = rows_until(access_query,[admin_id,"203.0.113.72"])
        assert len(before_rows) == 1, before_rows
        before = before_rows[0]
        for _ in range(2):
            request(admin_ctx, "/en/super-admin/monitoring/security", 403)
        after = rows_until(access_query,[admin_id,"203.0.113.72"],
                           lambda rows: len(rows)==1 and
                           int(rows[0]["count"])>=int(before["count"])+2)
        assert after[0]["id"] == before["id"], (before,after)
        assert int(after[0]["count"]) == int(before["count"])+2, (before,after)
        source_identity_in("/en/super-admin/monitoring/security/security.access/history",
                           before["id"], "attempt-pattern", owner, owner_ctx)
        source_identity_in("/en/super-admin/events",
                           before["id"], "attempt-pattern", owner, owner_ctx)
        get(owner, "/en/super-admin/monitoring/security")
        access_card = owner.locator('[data-monitor-key="security.access"]')
        total = access_card.locator("dl > div").filter(
            has=owner.locator("dt", has_text="Saved attributed attempts, cumulative")
        ).locator("dd").inner_text().replace(",", "")
        assert int(total) >= int(after[0]["count"]), (total, after)
        record("sa02-real-owner-denial-coalesces-and-shares-one-history-source",
               first=before["count"], final=after[0]["count"])

        sign_out_admin = admin_ctx.request.post(base + "/api/auth/sign-out",
                                                headers={"Origin": base}, data={})
        assert sign_out_admin.status == 200, sign_out_admin.status
        assert admin_ctx.request.get(base + "/en/settings/account").status == 401
        assert not sql('select id from "session" where user_id=$1', [admin_id])
        record("sa02-real-admin-signout-revokes-session")
        session_ctx.close()

        get(owner, "/en/admin")
        expect(owner.locator('.admin-panel-nav a[href="/en/super-admin"]')).to_have_count(1)
        get(owner, "/en/users/" + owner_id, private=False)
        expect(owner.locator('a[href="/en/super-admin"]')).to_have_count(1)
        record("both-owner-entry-links-same-canonical-route")

        get(owner, "/en/super-admin")
        expect(owner.locator("[data-overview-area]")).to_have_count(13)
        expect(owner.locator('[data-overview-area="infrastructure"]')).to_have_attribute("data-status","placeholder")
        assert "PostgreSQL" in owner.content() or "postgresql" in owner.content()
        expect(owner.locator("[data-overview-area]")).to_have_count(13)
        expect(owner.locator('[data-overview-area="accounts"] h3 a[href="/en/super-admin/monitoring/accounts"]')).to_have_count(1)
        expect(owner.locator('[data-overview-area="security"] h3 a[href="/en/super-admin/monitoring/security"]')).to_have_count(1)
        expected_version = sql("select current_setting('server_version') as version")[0]["version"]
        assert expected_version in owner.content(), "System monitor must display real PG17 version"
        observed = sql("select id,monitor_key,source,quality from owner_monitor_observations "
            "where monitor_key like 'system.%' order by position")
        assert {x["monitor_key"] for x in observed} == {
            "system.runtime", "system.dependencies", "system.requests"}, observed
        assert len(observed) == 3, observed
        get(owner, "/en/super-admin/monitoring/system")
        assert len(sql("select id from owner_monitor_observations where monitor_key like 'system.%'")) == 3, "System refresh must deduplicate same state"
        assert owner.locator(".super-admin-monitor nav a").count() == 6
        record("real-system-read-and-three-deduplicated-history-samples",
               postgresVersion=expected_version)

        get(owner, "/en/super-admin/monitoring")
        expect(owner.locator('a[href="/en/super-admin/monitoring/system"]')).to_have_count(1)
        expect(owner.locator('a[href="/en/super-admin/monitoring/accounts"]')).to_have_count(1)
        expect(owner.locator('a[href="/en/super-admin/monitoring/security"]')).to_have_count(1)
        for area in ("forum", "administration", "moderation", "notifications", "background"):
            expect(owner.locator('a[href="/en/super-admin/monitoring/' + area + '"]')).to_have_count(1)
        assert owner.locator(".super-admin-pending-areas li").count() == 1
        for key in ("system.runtime", "system.dependencies", "system.requests"):
            path = "/en/super-admin/monitoring/system/" + key + "/history"
            get(owner, path)
            expect(owner.locator(".super-admin-timeline li")).to_have_count(1)
            assert "application" in owner.content() or "database" in owner.content()
            data_response = request(owner_ctx, path + ".data")
            sample_id = next(row["id"] for row in observed if row["monitor_key"] == key)
            assert sample_id in data_response.text(), ("observation source identity missing", key)
        for path, status in (
            ("/en/super-admin/events?before=invalid", 400),
            ("/en/super-admin/events?raw=1", 400),
            ("/en/super-admin/monitoring/system/system.runtime/history?before=bad", 400),
            ("/en/super-admin/monitoring/system/untrusted/history", 404),
        ):
            request(owner_ctx, path, status)
        record("adjacent-real-history-source-identity-and-strict-cursor-scope")

        # Only calendar-valid canonical cursors may reach the real PostgreSQL reader.
        suffix = "~system-event~123e4567-e89b-42d3-a456-426614174000"
        routes = (
            "/en/super-admin/events",
            "/en/super-admin/monitoring/system/system.runtime/history",
        )
        valid_query = "?before=" + quote("2026-02-28T00:00:00.000Z" + suffix, safe="")
        for path in routes:
            request(owner_ctx, path + valid_query, 200)
            request(owner_ctx, path + ".data" + valid_query, 200)
        for stamp in (
            "2026-02-31T00:00:00.000Z", "2025-02-29T00:00:00.000Z",
            "2026-12-31T24:00:00.000Z", "0000-01-01T00:00:00.000Z",
        ):
            query = "?before=" + quote(stamp + suffix, safe="")
            for path in routes:
                request(owner_ctx, path + query, 400)
                request(owner_ctx, path + ".data" + query, 400)
        record("invalid-calendar-cursors-private-400-on-global-scoped-document-and-data")

        response = owner_ctx.request.post(base + "/en/admin/authorization",
            headers={"Origin": base},
            form={"intent": "createRole", "slug": prefix, "displayName": "SA01 history producer"})
        assert response.status == 200, (response.status, response.text()[:300])
        history = sql("select id,action from admin_history where actor_id=$1 order by occurred_at desc", [owner_id])
        assert history, "canonical Admin mutation must emit authoritative domain History"
        get(owner, "/en/super-admin/events")
        event_data = request(owner_ctx, "/en/super-admin/events.data").text()
        assert history[0]["id"] in event_data, "global Event log must project native Admin History identity"
        for row in observed:
            assert row["id"] in event_data, "global Event log must share observation identity"
        record("real-admin-authoritative-event-and-one-shared-global-timeline")

        get(owner, "/en/super-admin/infrastructure")
        assert "Stage 6" in owner.content()
        assert "Under development" in owner.content()
        assert "Cloudflare, Neon, providers and secrets are not connected" in owner.content()
        record("infrastructure-stage6-placeholder-without-live-probes")

        for locale, direction in (("en", "ltr"), ("ru", "ltr"), ("he", "rtl")):
            for width in (320, 768, 1280):
                owner.set_viewport_size({"width": width, "height": 900})
                get(owner, "/" + locale + "/super-admin")
                assert owner.locator("html").get_attribute("dir") == direction
                assert owner.locator("html").get_attribute("lang") == locale
                current, total = owner.evaluate("[innerWidth, document.documentElement.scrollWidth]")
                assert total <= current + 1, (locale, width, total)
                expect(owner.locator("[data-overview-area]")).to_have_count(13)
                if width in (320, 1280):
                    owner.screenshot(path=str(args.output / (locale + "-" + str(width) + ".png")),
                                     full_page=True)
                    for area, monitor_count in (("accounts", 4), ("security", 3)):
                        get(owner, "/" + locale + "/super-admin/monitoring/" + area)
                        expect(owner.locator(".super-admin-monitor")).to_have_count(monitor_count)
                        assert owner.locator("html").get_attribute("dir") == direction
                        current, total = owner.evaluate(
                            "[innerWidth, document.documentElement.scrollWidth]")
                        assert total <= current + 1, (locale, width, area, total)
            record("localized-responsive-overview-and-sa02-current", locale=locale, direction=direction)
        owner.set_viewport_size({"width": 1280, "height": 900})
        get(owner, "/en/super-admin")
        account_summary = owner.locator('[data-overview-area="accounts"] h3 a')
        account_summary.focus()
        owner.keyboard.press("Enter")
        expect(owner).to_have_url(base + "/en/super-admin/monitoring/accounts")
        expect(owner.locator(".super-admin-monitor")).to_have_count(4)
        record("keyboard-owner-overview-accounts-summary-navigation")
        get(owner, "/en/super-admin")
        nav = owner.locator('.admin-panel-nav a[href="/en/super-admin/monitoring"]')
        nav.focus()
        owner.keyboard.press("Enter")
        expect(owner).to_have_url(base + "/en/super-admin/monitoring")
        record("native-keyboard-super-admin-navigation")

        # Real PostgreSQL query timeout in the shared native History reader.
        # The separately recorded 5xx system event must contain no request metadata.
        with exclusive_lock("admin_history"):
            unavailable = request(owner_ctx, "/en/super-admin/events", 503)
            assert "no-store" in unavailable.headers.get("cache-control", "")
        failure_events = rows_until(
            "select id,monitor_key,payload from owner_events where kind='system.requestFailed'",
            check=lambda rows: any(event["payload"].get("code") == "503" for event in rows))
        assert failure_events, "built Worker must record an actual 5xx result"
        assert all(event["monitor_key"] == "system.requests" for event in failure_events)
        assert all(set(event["payload"]) <= {"component", "code", "latencyMs"}
                   for event in failure_events)
        assert any(event["payload"]["code"] == "503" for event in failure_events)
        request(owner_ctx, "/en/super-admin/events.data")
        owner_event_data = request(owner_ctx, "/en/super-admin/events.data").text()
        assert failure_events[-1]["id"] in owner_event_data
        record("real-query-timeout-503-and-redacted-owner-5xx-event")

        # Current system-read outage is distinct from a fabricated healthy state.
        with exclusive_lock("owner_events"):
            request(owner_ctx, "/en/super-admin/monitoring/system", 503)
        record("postgres-unavailable-returns-private-503-not-false-health")


        # Exact Owner: only fixed area/monitor combinations and syntactically
        # valid queries reach the readers, for both response representations.
        for path in (
            "/en/super-admin/monitoring/accounts",
            "/en/super-admin/monitoring/security",
            "/en/super-admin/monitoring/accounts/accounts.users/history",
            "/en/super-admin/monitoring/security/security.auth/history",
            "/en/super-admin/monitoring/security/security.access/history",
            "/en/super-admin/events",
        ):
            request(owner_ctx, path)
            request(owner_ctx, data_path(path))
        for path, status in (
            ("/en/super-admin/monitoring/accounts?before=invalid", 400),
            ("/en/super-admin/monitoring/security?unexpected=1", 400),
            ("/en/super-admin/monitoring/accounts/accounts.users/history?before=invalid", 400),
            ("/en/super-admin/monitoring/security/security.auth/history?before=v1.invalid", 400),
            ("/en/super-admin/monitoring/security/security.access/history?unexpected=1", 400),
            ("/en/super-admin/monitoring/security/security.access/history?before=a&before=b", 400),
            ("/en/super-admin/events?before=a&before=b", 400),
            ("/en/super-admin/monitoring/accounts/security.auth/history", 404),
            ("/en/super-admin/monitoring/security/accounts.users/history", 404),
            ("/en/super-admin/monitoring/unknown/unknown.key/history", 404),
        ):
            request(owner_ctx, path, status)
            request(owner_ctx, data_path(path), status)
        record("sa02-owner-current-scoped-global-strict-document-data-400-404")

        # An Owner can read safe user/attempt identities but must never receive
        # canonical session tokens, password hashes or submitted passwords.
        session_secrets = [r["token"] for r in sql(
            'select token from "session" where user_id=$1', [owner_id])]
        password_secrets = [r["password"] for r in sql(
            "select password from account where user_id=$1 and provider_id='credential'",
            [admin_id])]
        assert session_secrets and password_secrets
        secrets = session_secrets + password_secrets + [
            "synthetic-browser-password-123456", "sa02-real-new-password-123456",
        ]
        for path in (
            "/en/super-admin", "/en/super-admin/monitoring/accounts",
            "/en/super-admin/monitoring/security",
            "/en/super-admin/monitoring/accounts/accounts.methods/history",
            "/en/super-admin/monitoring/security/security.access/history",
            "/en/super-admin/events",
        ):
            for suffix in (path, data_path(path)):
                body = request(owner_ctx, suffix).text()
                for secret in secrets:
                    assert secret not in body, ("private secret serialized", suffix)
        record("sa02-secret-free-current-overview-history-global-document-data")

        # Actual snapshot read under an exclusive source-table lock is an
        # unavailable database outcome (private 503), not fabricated zeroes.
        with exclusive_lock("owner_attempt_patterns"):
            for path in (
                "/en/super-admin/monitoring/accounts",
                "/en/super-admin/monitoring/security/security.access/history.data",
            ):
                failure = request(owner_ctx, path, 503)
                assert "unavailable" in failure.text().lower()
        # The same endpoints must recover after the original lock is released.
        for path in (
            "/en/super-admin/monitoring/accounts",
            "/en/super-admin/monitoring/security/security.access/history.data",
        ):
            request(owner_ctx, path, 200)
        record("sa02-read-outage-private-503-and-same-source-recovery")

        # Recorded samples are best-effort. A short lock on the *sample* table
        # must not convert measured current DB state into a hard 503.
        with exclusive_lock("owner_monitor_observations", release_after=3.0):
            degraded = request(owner_ctx, "/en/super-admin/monitoring/security.data")
            assert "recording" in degraded.text()
            assert "unavailable" in degraded.text(), degraded.text()[:250]
        recovered = request(owner_ctx, "/en/super-admin/monitoring/security.data")
        assert "recording" in recovered.text()
        get(owner, "/en/super-admin/monitoring/security")
        expect(owner.locator('[data-recording-state]')).to_have_attribute(
            "data-recording-state", "available")
        record("sa02-observation-storage-degraded-read-200-then-recovered")

        # Simulate request identity change using only disposable session rows:
        # exact Owner authority must be rechecked on every request, not cached.
        own = sql('select id from "session" where user_id=$1', [owner_id])
        assert len(own) == 1, own
        own_session = own[0]["id"]
        try:
            sql('update "session" set user_id=$1 where id=$2', [admin_id,own_session])
            request(owner_ctx, "/en/super-admin/monitoring/accounts", 403)
            request(owner_ctx, "/en/super-admin/monitoring/accounts.data", 403)
        finally:
            sql('update "session" set user_id=$1 where id=$2', [owner_id,own_session])
        request(owner_ctx, "/en/super-admin/monitoring/accounts", 200)
        record("sa02-owner-session-identity-switch-denied-and-restored")

        sign_out = owner_ctx.request.post(base + "/api/auth/sign-out",
                                         headers={"Origin": base}, data={})
        assert sign_out.status == 200, sign_out.status
        request(owner_ctx, "/en/super-admin/events", 401)
        record("revoked-better-auth-session-no-longer-reads-owner-events")

        assert not page_errors, page_errors
        assert not external, external
        record("no-browser-exceptions-or-external-network")
        for ctx in (owner_ctx, admin_ctx, guest_ctx):
            ctx.close()
        browser.close()
finally:
    (args.output / "results.json").write_text(
        json.dumps({"stage": "SA-01", "implementationHead": os.environ.get("IMPLEMENTATION_SHA"),
                    "cases": records, "pageErrors": page_errors,
                    "externalRequests": external}, indent=2, ensure_ascii=False))
