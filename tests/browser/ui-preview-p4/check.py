"""P4 Chromium acceptance against a release artifact, with no backend.

Run after ui-preview:build. Every UI transition uses real controls; the
init script only observes native resources and transport cleanup.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit

from playwright.sync_api import expect, sync_playwright

from host import artifact_host

expect.set_options(timeout=15000)

TOPIC = "/en/topics/p0-preview-topic"
INIT = """(() => {
  if (!['http:', 'https:'].includes(location.protocol)) return;
  const originalFetch = window.fetch;
  const originalXHR = window.XMLHttpRequest;
  const create = URL.createObjectURL.bind(URL);
  const revoke = URL.revokeObjectURL.bind(URL);
  const live = new Set();
  const created = [];
  const timeout = window.setTimeout.bind(window);
  const clear = window.clearTimeout.bind(window);
  const pendingDelays = new Set();
  let nextDelay;
  window.setTimeout = (callback, delay, ...args) => {
    const id = timeout((...values) => { pendingDelays.delete(id); callback(...values); }, delay, ...args);
    // The selected delayed-upload capability has one 250ms timer. Observe its
    // admission without replacing the callback, duration, result or signal.
    if (delay === 250 && nextDelay) {
      pendingDelays.add(id); const resolve = nextDelay; nextDelay = null; resolve();
    }
    return id;
  };
  window.clearTimeout = id => { pendingDelays.delete(id); clear(id); };
  URL.createObjectURL = blob => {
    const value = create(blob); live.add(value); created.push(value); return value;
  };
  URL.revokeObjectURL = value => { live.delete(value); revoke(value); };
  window.__p4 = {
    live, created, pendingDelays, originalFetch, originalXHR,
    delayStarted: () => new Promise(resolve => { nextDelay = resolve; }),
    fetchRestored: () => window.fetch === originalFetch,
    xhrRestored: () => window.XMLHttpRequest === originalXHR,
  };
  localStorage.setItem('p4-unrelated-key', 'preserved');
})()"""


class Acceptance:
    def __init__(self, browser, base, source=None):
        self.source = source
        self.base = base
        self.context = browser.new_context(service_workers="block", accept_downloads=True,
                                           permissions=["clipboard-read", "clipboard-write"])
        self.context.add_init_script(INIT)
        # Date only: do not freeze timers used by auth, UI and upload delays.
        self.context.add_init_script("""{
          const OriginalDate = Date;
          window.Date = class extends OriginalDate {
            constructor(...args) { super(...(args.length ? args : ['2026-12-03T00:00:00Z'])); }
            static now() { return new OriginalDate('2026-12-03T00:00:00Z').getTime(); }
          };
        }""")
        self.errors = []
        self.network = []
        self.logs = []
        self.completed = []
        self.context.route("**/*", self.allow_artifact_only)
        self.context.route_web_socket("**/*", self.block_socket)
        self.context.on("page", self.observe)
        self.page = self.context.new_page()
        self.page.set_default_timeout(15000)

    def observe(self, page):
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        page.on("console", lambda msg: self.logs.append(msg.text))

    def block_socket(self, socket):
        self.network.append({"method": "WEBSOCKET", "url": socket.url})
        socket.close()

    def allow_artifact_only(self, route):
        request = route.request
        url = urlsplit(request.url)
        base = urlsplit(self.base)
        # No locale/API paths, CDN, external provider or WebSocket may escape
        # the in-process runtime, even when a server could return a fallback.
        allowed = (url.scheme, url.netloc) == (base.scheme, base.netloc) and (
            url.path == base.path or url.path == base.path + "index.html"
            or url.path.startswith(base.path + "assets/")) and request.method == "GET"
        if allowed:
            route.continue_()
        else:
            self.network.append({"method": request.method, "url": request.url})
            route.abort()

    def open(self, path=TOPIC, actor="member", scenario="baseline", width=1440, height=960):
        self.page.set_viewport_size({"width": width, "height": height})
        response = self.page.goto(self.base + "?" + urlencode(
            {"embed": "1", "path": path, "actor": actor, "scenario": scenario}),
            wait_until="domcontentloaded")
        assert response and response.status == 200
        expect(self.page.locator("#root")).to_have_attribute("data-status", "router-mounted")
        expect(self.page.locator("main")).to_be_visible()

    def assert_build_key(self, url, page=None):
        page = page or self.page
        script = page.locator('script[type="module"][src]').first.get_attribute('src')
        key = urlsplit(script).path.rsplit('/', 1)[-1]
        assert key.endswith('.js') and '-' in key, script
        assert parse_qs(urlsplit(url).query, keep_blank_values=True).get('build') == [key], url

    def path(self, path, page=None):
        page = page or self.page
        page.wait_for_function("expected => new URLSearchParams(location.search).get('path') === expected", arg=path)
        assert urlsplit(page.url).path == urlsplit(self.base).path, page.url
        self.assert_build_key(page.url, page)

    def finish(self, name):
        assert not self.errors, self.errors
        assert not self.network, self.network
        self.completed.append(name)
        print("P4_CASE " + name, flush=True)

    def navigation(self):
        initial = TOPIC + "?source=p4#post-p0-first-post"
        self.open(initial)
        expect(self.page.locator("html")).to_have_attribute("lang", "en")
        expect(self.page.locator("html")).to_have_attribute("dir", "ltr")
        self.page.reload(wait_until="domcontentloaded")
        expect(self.page.locator("main.topic-shell")).to_be_visible()
        self.path(initial)
        profile = self.page.locator("a.topic-message-profile-link").first
        self.assert_build_key(profile.get_attribute("href"))
        target = parse_qs(urlsplit(profile.get_attribute("href")).query)["path"][0]
        assert target == "/en/users/sample-author"
        with self.context.expect_page() as event:
            profile.click(button="middle")
        tab = event.value
        expect(tab.locator("main")).to_contain_text("Preview author")
        self.path(target, tab)
        tab.close()
        profile.click()
        self.path(target)
        expect(self.page.locator("main")).to_contain_text("Preview author")
        # Resolve relative HTTP in the virtual route, including generated 405.
        for method in ("GET", "POST"):
            result = self.page.evaluate("""async method => {
              const absolute = await fetch('/en/mentions?q=', {method});
              const relative = await fetch('../mentions?q=', {method});
              const xhr = await new Promise((resolve, reject) => {
                const request = new XMLHttpRequest();
                request.open(method, '../mentions?q=');
                request.onload = () => resolve(request.status);
                request.onerror = () => reject(new Error('Unexpected XHR transport failure'));
                request.send();
              });
              return [absolute.status, relative.status, xhr,
                await absolute.text() === await relative.text()];
            }""", method)
            expected = 200 if method == "GET" else 405
            assert result == [expected, expected, expected, True], result
        self.page.go_back()
        self.path(initial)
        expect(self.page.locator("main.topic-shell")).to_be_visible()
        self.page.go_forward()
        self.path(target)
        expect(self.page.locator("main")).to_contain_text("Preview author")
        # A virtual hash is inside the Pages query, not the document fragment.
        # Check an actual below-the-fold permanent message, including reload.
        anchor = "/en/topics/preview-review-topic#post-preview-review-reply"
        self.open(anchor, height=550)
        target_post = self.page.locator("#post-preview-review-reply")
        expect(target_post).to_be_in_viewport()
        self.page.reload(wait_until="domcontentloaded")
        expect(target_post).to_be_in_viewport()
        self.path(anchor)
        author = target_post.locator("a.topic-message-profile-link").first
        author.scroll_into_view_if_needed()
        position = self.page.evaluate("scrollY")
        assert position > 0, position
        profile_path = parse_qs(urlsplit(author.get_attribute("href")).query)["path"][0]
        author.click()
        self.path(profile_path)
        expect(self.page.locator("main.profile-shell")).to_be_visible()
        self.page.wait_for_function("scrollY === 0")
        self.page.go_back()
        self.path(anchor)
        expect(target_post).to_be_in_viewport()
        self.page.wait_for_function("y => Math.abs(scrollY - y) <= 2", arg=position)
        self.page.go_forward()
        self.path(profile_path)
        expect(self.page.locator("main.profile-shell")).to_be_visible()
        self.page.wait_for_function("scrollY === 0")
        self.finish("pages-deep-link-refresh-new-tab-back-forward")

    def cached_document_history(self):
        # Do not intercept requests in this context: use the real BFCache path
        # and observe network instead. Both documents are valid artifact URLs.
        context = self.context.browser.new_context(service_workers="block")
        try:
            context.add_init_script("window.__restoredFromCache = false; addEventListener('pageshow', e => { window.__restoredFromCache = e.persisted; });")
            def observe_cached_page(page):
                self.observe(page)
                # Keep the BFCache context passive, but still fail on sockets.
                page.on("websocket", lambda socket: self.network.append(
                    {"method": "WEBSOCKET", "url": socket.url}))
            context.on("page", observe_cached_page)

            def observe_request(request):
                url, base = urlsplit(request.url), urlsplit(self.base)
                # Blob URLs resolve browser-local bytes, not HTTP requests to
                # their embedded creator origin. Exempt only local GET blobs.
                if url.scheme == "blob" and request.method == "GET":
                    creator = urlsplit(url.path)
                    if (creator.scheme, creator.netloc) == (base.scheme, base.netloc):
                        return
                if ((url.scheme, url.netloc) != (base.scheme, base.netloc)
                    or not (url.path == base.path or url.path.startswith(base.path + "assets/"))
                    or request.method != "GET"):
                    self.network.append({"method": request.method, "url": request.url})
            context.on("request", observe_request)
            page = context.new_page()
            first = self.base + "?" + urlencode({"embed":"1","actor":"member","scenario":"baseline","path":TOPIC})
            second = self.base + "?" + urlencode({"embed":"1","actor":"guest","scenario":"baseline","path":"/en"})
            page.goto(first)
            expect(page.locator("main.topic-shell")).to_be_visible()
            page.goto(second)
            expect(page.locator("main")).to_be_visible()
            page.go_back(wait_until="commit")
            page.wait_for_function("window.__restoredFromCache === true")
            self.path(TOPIC, page)
            expect(page.locator("main.topic-shell")).to_be_visible()
            # A restored DOM alone does not establish that the runtime still
            # handles real actions. Exercise the original Watch form after POP.
            watch = page.locator(".topic-watch-control button[type=submit]")
            expect(watch).to_be_enabled()
            initial_watch = watch.get_attribute("aria-pressed")
            assert initial_watch in ("true", "false"), initial_watch
            watch.click()
            expect(watch).to_have_attribute("aria-pressed", "false" if initial_watch == "true" else "true")
            expect(watch).to_be_enabled()
            page.go_forward(wait_until="commit")
            page.wait_for_function("window.__restoredFromCache === true")
            self.path("/en", page)
            expect(page.locator("main")).to_be_visible()
            assert not self.errors, self.errors
            assert not self.network, self.network
        finally:
            context.close()
        self.finish("inter-document-bfcache-restores-live-runtime")

    def locale_mobile(self):
        for locale, width, direction in [("en", 1440, "ltr"), ("ru", 390, "ltr"), ("he", 390, "rtl")]:
            self.open(f"/{locale}/topics/p0-preview-topic", width=width)
            expect(self.page.locator("main.topic-shell")).to_be_visible()
            expect(self.page.locator("html")).to_have_attribute("lang", locale)
            expect(self.page.locator("html")).to_have_attribute("dir", direction)
            # Exercise the actual localized fetcher form, independent of label.
            watch = self.page.locator(".topic-watch-control button[type=submit]")
            expect(watch).to_have_attribute("aria-pressed", "true")
            watch.click()
            expect(watch).to_have_attribute("aria-pressed", "false")
            expect(watch).to_be_enabled()
            assert self.page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (locale, width)
        self.finish("en-ru-he-mobile-rtl-real-watch-form")

    def redirect_aliases(self):
        cases = [
            ("member", "/en/posts/preview-review-post/edit",
             "/en/topics/preview-review-topic?editPost=preview-review-post#post-preview-review-post"),
            ("owner", "/en/admin/users/p0-preview-user", "/en/users/p0-preview-user"),
        ]
        for actor, alias, destination in cases:
            self.open(actor=actor)
            form = self.page.locator("form.topic-reply-form")
            form.locator("textarea#reply-body").fill("[Open guarded alias](" + alias + ")")
            form.get_by_role("button", name="Post reply", exact=True).click()
            link = self.page.locator("li[id^=post-]").last.get_by_role("link", name="Open guarded alias", exact=True)
            expect(link).to_be_visible()
            href = link.get_attribute("href")
            assert urlsplit(href).path == urlsplit(self.base).path, href
            assert parse_qs(urlsplit(href).query)["path"] == [alias], href
            self.assert_build_key(href)
            # Native click and middle-click both open a Pages-safe new document.
            for button in ["left", "middle"]:
                with self.context.expect_page() as event:
                    link.click(button=button)
                tab = event.value
                self.path(destination, tab)
                expect(tab.locator("main")).to_be_visible()
                tab.close()
            # Copy/paste uses the exact authored link's public href.
            copied = self.context.new_page()
            response = copied.goto(urljoin(self.base, href))
            assert response and response.status == 200
            self.path(destination, copied)
            expect(copied.locator("main")).to_be_visible()
            copied.close()
        self.finish("guarded-redirect-alias-click-copy-new-tab")

    def editor_attachments(self):
        self.open()
        form = self.page.locator("form.topic-reply-form")
        form.get_by_role("button", name="Advanced", exact=True).click()
        source = form.locator("textarea#reply-body")
        body = "P4 actual editor **bold**\n\n```js\nconst p4 = 1;\n```"
        search_path = '/en/search?q=p4'
        body += '\n\n[Search forum](' + search_path + ')'
        source.fill(body)
        # Browser keyboard handling, focus, source-preserving mode switches.
        source.focus()
        expect(source).to_be_focused()
        form.get_by_role("button", name="Simple", exact=True).click()
        form.get_by_role("button", name="Advanced", exact=True).click()
        expect(source).to_have_value(body)
        form.locator(".markdown-editor-preview-menu summary").click()
        form.get_by_role("button", name="Split", exact=True).click()
        expect(form.locator(".markdown-editor")).to_have_attribute("data-mode", "split")
        expect(form.locator(".markdown-editor-preview")).to_contain_text("const p4 = 1;")
        form.get_by_role("button", name="Full screen", exact=True).click()
        expect(form.get_by_role("dialog")).to_be_visible()
        source.press("Escape")
        expect(form.get_by_role("dialog")).to_have_count(0)
        original_image = self.page.locator("img[alt='p0-preview-swatch.png']").first
        expect(original_image).to_be_visible()
        original_url = original_image.get_attribute("src")
        for index in range(2):
            name = f"removed-{index}.txt"
            form.locator("input[type=file]").set_input_files(
                {"name":name, "mimeType":"text/plain", "buffer":b"Removed draft"})
            row = form.locator(".markdown-editor-attachment.is-stored")
            expect(row).to_have_count(1)
            draft_download = row.locator(f"a[download='{name}']")
            draft_preview = row.get_by_role("link", name="Preview", exact=True)
            expect(draft_download).to_be_visible()
            expect(draft_preview).to_be_visible()
            draft_urls = [draft_download.get_attribute("href"), draft_preview.get_attribute("href")]
            assert self.page.evaluate("urls => urls.every(url => __p4.live.has(url))", draft_urls)
            row.get_by_role("button", name="Remove", exact=True).click()
            expect(row).to_have_count(0)
            self.page.wait_for_function("urls => urls.every(url => !__p4.live.has(url))", arg=draft_urls)
            assert self.page.evaluate("url => __p4.live.has(url)", original_url)
        # Real XHR upload through the original editor, then real publication.
        form.locator("input[type=file]").set_input_files(
            {"name": "p4-note.txt", "mimeType": "text/plain", "buffer": b"P4 native text attachment\n"})
        expect(form.locator(".markdown-editor-attachment-list")).to_contain_text("p4-note.txt")
        expect(form.locator("input[name=editorAttachmentIds]")).not_to_have_value("[]")
        pending_download = form.locator("a[download='p4-note.txt']")
        pending_preview = form.locator(".markdown-editor-attachment.is-stored").get_by_role("link", name="Preview", exact=True)
        expect(pending_download).to_be_visible()
        expect(pending_preview).to_be_visible()
        completed_urls = [pending_download.get_attribute("href"), pending_preview.get_attribute("href")]
        form.get_by_role("button", name="Post reply", exact=True).click()
        reply = self.page.locator("li[id^=post-]:not(#post-p0-first-post)").last
        expect(reply).to_contain_text("P4 actual editor")
        self.page.wait_for_function("urls => urls.every(url => !__p4.live.has(url))", arg=completed_urls)
        search_link = reply.get_by_role("link", name="Search forum", exact=True)
        expect(search_link).to_be_visible()
        self.assert_build_key(search_link.get_attribute("href"))
        with self.context.expect_page() as event:
            search_link.click(button="middle")
        search_tab = event.value
        self.path(search_path, search_tab)
        expect(search_tab.locator("main")).to_be_visible()
        search_tab.close()
        expect(reply).to_contain_text("p4-note.txt")
        reply.get_by_role("button", name="Copy code", exact=True).click()
        assert self.page.evaluate("navigator.clipboard.readText()") == "const p4 = 1;"
        reply.locator("button.topic-message-copy-link").click()
        copied = self.page.evaluate("navigator.clipboard.readText()")
        self.assert_build_key(copied)
        assert urlsplit(copied).path == urlsplit(self.base).path
        assert parse_qs(urlsplit(copied).query)["path"] == parse_qs(urlsplit(self.page.url).query)["path"]
        assert "#post-" in parse_qs(urlsplit(self.page.url).query)["path"][0]
        download = reply.locator("a[download='p4-note.txt']")
        with self.page.expect_download() as event:
            download.click()
        assert Path(event.value.path()).read_bytes() == b"P4 native text attachment\n"
        assert event.value.suggested_filename == "p4-note.txt"
        text = reply.get_by_role("link", name="Preview", exact=True)
        with self.context.expect_page() as event:
            text.click()
        tab = event.value
        expect(tab.locator("body")).to_contain_text("P4 native text attachment")
        assert tab.url.startswith("blob:")
        tab.close()
        image = self.page.locator("img[alt='p0-preview-swatch.png']").first
        image.scroll_into_view_if_needed()
        expect(image).to_have_js_property("naturalWidth", 2)
        assert image.get_attribute("src").startswith("blob:")
        self.finish("editor-modes-keyboard-upload-publish-image-text-download")

    def auth_private_owner(self):
        self.open("/en/bookmarks", actor="guest")
        expect(self.page.get_by_role("heading", name="Sign in required")).to_be_visible()
        expect(self.page.locator("main")).not_to_contain_text("P0 shared forum topic")
        self.open("/en/sign-in", actor="guest")
        self.page.locator("input[type=email]").fill("p0-preview-user@preview.invalid")
        self.page.locator("input[type=password]").fill("Preview-Member-2026!")
        self.page.get_by_role("button", name="Sign in with email", exact=True).click()
        expect(self.page.get_by_role("button", name="Sign out", exact=True)).to_be_visible()
        self.page.get_by_role("link", name="Bookmarks", exact=True).click()
        expect(self.page.locator("main")).to_contain_text("P0 shared forum topic")
        self.page.get_by_role("button", name="Sign out", exact=True).click()
        expect(self.page.get_by_role("button", name="Sign out", exact=True)).to_have_count(0)
        self.page.reload(wait_until="domcontentloaded")
        expect(self.page.get_by_role("button", name="Sign out", exact=True)).to_have_count(0)
        self.open("/en/super-admin", actor="member")
        expect(self.page.get_by_role("heading", name="Access denied")).to_be_visible()
        expect(self.page.get_by_role("heading", name="Overview", exact=True)).to_have_count(0)
        self.open("/en/super-admin", actor="owner")
        expect(self.page.locator("main")).to_contain_text("Overview")
        self.page.get_by_role("link", name="Infrastructure", exact=True).first.click()
        self.path("/en/super-admin/infrastructure")
        expect(self.page.locator("main")).to_contain_text("Under development")
        self.open("/en/settings/privacy", actor="member")
        checkbox = self.page.locator("input[type=checkbox]")
        expect(checkbox).not_to_be_checked()
        checkbox.check()
        self.page.get_by_role("button", name="Save privacy setting", exact=True).click()
        expect(self.page.get_by_role("status")).to_contain_text("Online visibility saved.")
        expect(checkbox).to_be_checked()
        self.open(TOPIC, actor="inactive")
        expect(self.page.locator("main.topic-shell")).to_be_visible()
        expect(self.page.locator("form.topic-reply-form")).to_have_count(0)
        self.finish("canonical-auth-private-settings-owner-inactive")

    def complaints(self):
        self.open()
        self.page.get_by_role("button", name="Report topic title", exact=True).click()
        report = self.page.locator("form.complaint-form")
        report.locator("select[name=reason]").select_option("other")
        report.locator("textarea[name=explanation]").fill("P4 actual report submission")
        report.get_by_role("button", name="Submit report", exact=True).click()
        expect(self.page.locator(".complaint-confirmation")).to_have_text("Your report has been received.")
        self.open("/en/attention/complaints/preview-case-open/review", actor="owner")
        note = self.page.locator("form").filter(has=self.page.locator("input[name=intent][value=note]"))
        note.locator("textarea").fill("P4 real Chromium reviewer note")
        note.get_by_role("button", name="Save note", exact=True).click()
        expect(self.page.locator("main")).to_contain_text("P4 real Chromium reviewer note")
        decision = self.page.locator("form").filter(has=self.page.locator("input[name=intent][value=decision]"))
        decision.get_by_role("button", name="Accept updated case version", exact=True).click()
        decision.locator("select[name=outcome]").select_option("not-confirmed")
        decision.locator("textarea[name=reasoning]").fill("P4 browser decision through original action")
        decision.get_by_role("button", name="Resolve case", exact=True).click()
        expect(self.page.locator("main")).to_contain_text("P4 browser decision through original action")
        self.finish("complaint-submit-review-note-decision")

    def faults_and_cleanup(self):
        self.open(scenario="attachment-bucket-unavailable")
        form = self.page.locator("form.topic-reply-form")
        form.locator("input[type=file]").set_input_files(
            {"name": "p4-fault.txt", "mimeType": "text/plain", "buffer": b"fault"})
        expect(form.locator(".markdown-editor-attachment-list")).to_contain_text("unavailable")
        self.open(scenario="attachment-delayed")
        # Wait for the real delayed capability to start, then dispose before it
        # can commit. The init observer preserves the actual timer and signal.
        self.page.evaluate("""() => {
          __p4.savedFetch = window.fetch;
          const send = XMLHttpRequest.prototype.send;
          __p4.completion = new Promise(resolve => {
            XMLHttpRequest.prototype.send = function(body) {
              this.addEventListener('abort', () => resolve('abort'));
              this.addEventListener('load', () => resolve('load:' + this.status));
              this.addEventListener('error', () => resolve('error'));
              return send.call(this, body);
            };
          });
          void __p4.delayStarted().then(() => {
            __p4.pendingAtDispose = __p4.pendingDelays.size;
            window.dispatchEvent(new Event('pagehide'));
          });
        }""")
        self.page.locator("form.topic-reply-form input[type=file]").set_input_files(
            {"name": "pending.txt", "mimeType": "text/plain", "buffer": b"pending bytes"})
        result = self.page.evaluate("""async () => {
          let watchdog;
          const outcome = await Promise.race([__p4.completion, new Promise((_, reject) => {
            watchdog = setTimeout(() => reject(new Error('P4 upload did not terminate')), 10000);
          })]).finally(() => clearTimeout(watchdog));
          let retained;
          try { await __p4.savedFetch('/api/auth/get-session'); retained = 'unexpected success'; }
          catch (e) { retained = e.message; }
          return {outcome, retained, pending: __p4.pendingAtDispose, timers: __p4.pendingDelays.size, live: __p4.live.size,
            created: __p4.created.length, fetch: __p4.fetchRestored(), xhr: __p4.xhrRestored(),
            unrelated: localStorage.getItem('p4-unrelated-key'), roots: document.querySelector('#root').childElementCount};
        }""")
        assert result["outcome"] == "abort", result
        assert result["pending"] == 1 and result["timers"] == 0, result
        assert "disposed" in result["retained"], result
        assert result["live"] == 0 and result["created"] > 0, result
        assert result["fetch"] and result["xhr"] and result["roots"] == 0, result
        assert result["unrelated"] == "preserved"
        # Same browser origin, fresh instance/actor: private Owner state and
        # abandoned upload must not survive the iframe/page replacement.
        self.open("/en/settings/account", actor="guest")
        expect(self.page.locator("main")).not_to_contain_text("Preview member")
        self.open(actor="member")
        expect(self.page.locator(".markdown-editor-attachment-list")).to_have_count(0)
        expect(self.page.locator("li[id^=post-]:not(#post-p0-first-post)")).to_have_count(0)
        self.finish("fault-pending-xhr-abort-dispose-blob-cleanup-actor-reset")

    def controller(self):
        fields = {"path":"/ru?view=list#forum-content","actor":"member","scenario":"baseline"}
        invalid = [
            urlencode(fields) + "&embed=0&embed=1",
            urlencode(fields) + "&build=old.js&build=other.js",
            urlencode(fields) + "&embed=1&actor=guest",
        ]
        for query in invalid:
            self.page.goto(self.base + "?" + query)
            expect(self.page.locator("#root")).to_have_attribute("data-status", "boot-failed")
            expect(self.page.get_by_role("alert")).to_contain_text("Cannot open UI preview")
            expect(self.page.locator("iframe")).to_have_count(0)
        self.page.goto(self.base + "?" + urlencode(fields))
        home_frame = self.page.frame_locator("iframe")
        expect(home_frame.locator("html")).to_have_attribute("lang","ru")
        expect(self.page.get_by_label("Locale", exact=True)).to_have_value("ru")
        self.page.get_by_label("Locale", exact=True).select_option("he")
        expect(home_frame.locator("html")).to_have_attribute("lang","he")
        expect(self.page.get_by_label("Forum path",exact=True)).to_have_value("/he?view=list#forum-content")
        self.page.goto(self.base)
        expect(self.page.locator('[data-source-sha]')).to_have_text(self.source['sourceSha'])
        self.assert_build_key(self.page.locator('iframe').get_attribute('src'))
        frame = self.page.frame_locator('iframe')
        expect(frame.locator('#root')).to_have_attribute('data-status', 'router-mounted')
        self.page.get_by_label('Forum path', exact=True).fill(TOPIC + '?page=1#post-p0-first-post')
        self.page.get_by_role('button', name='Go', exact=True).click()
        expect(frame.locator('#post-p0-first-post')).to_be_visible()
        expect(self.page.get_by_label('Forum path', exact=True)).to_have_value(TOPIC + '?page=1#post-p0-first-post')
        self.page.get_by_label('Theme', exact=True).select_option('dark')
        expect(frame.locator('html')).to_have_attribute('data-theme', 'dark')
        frame.locator('.theme-toggle').click()
        expect(frame.locator('html')).to_have_attribute('data-theme', 'light')
        expect(self.page.get_by_label('Theme', exact=True)).to_have_value('light')
        self.page.get_by_label('Viewport', exact=True).select_option('mobile')
        assert self.page.locator('iframe').bounding_box()['width'] == 390
        self.page.get_by_label('Locale', exact=True).select_option('he')
        expect(frame.locator('html')).to_have_attribute('lang', 'he')
        expect(frame.locator('html')).to_have_attribute('dir', 'rtl')
        expect(frame.locator('html')).to_have_attribute('data-theme', 'light')
        share = self.page.get_by_role('link', name='Share current preview').get_attribute('href')
        self.assert_build_key(share)
        # A saved URL from a previous build must still restore path/query/hash and
        # identity, while the new controller issues the current bundle's iframe key.
        stale = urlsplit(share)
        fields = parse_qs(stale.query)
        fields['build'] = ['index-obsolete.js']
        self.page.goto(stale._replace(query=urlencode(fields, doseq=True)).geturl())
        expect(self.page.frame_locator('iframe').locator('html')).to_have_attribute('lang', 'he')
        self.assert_build_key(self.page.locator('iframe').get_attribute('src'))
        expect(self.page.get_by_label('Forum path', exact=True)).to_have_value(
            '/he/topics/p0-preview-topic?page=1#post-p0-first-post')
        self.page.reload(wait_until='domcontentloaded')
        expect(self.page.frame_locator('iframe').locator('html')).to_have_attribute('lang', 'he')
        self.assert_build_key(self.page.url)
        self.assert_build_key(self.page.locator('iframe').get_attribute('src'))
        self.page.get_by_label('Locale', exact=True).select_option('en')
        self.page.get_by_label('Actor', exact=True).select_option('owner')
        expect(frame.locator('main')).to_contain_text('P0 shared forum topic')
        # The shipped baseline, not a test-only expanded fixture, must expose
        # the real Admin Users cursor navigation from the ordinary controller.
        self.page.get_by_label("Forum path", exact=True).fill("/en/admin/users")
        self.page.get_by_role("button", name="Go", exact=True).click()
        expect(frame.locator("#admin-users-heading")).to_be_visible()
        rows = frame.locator(".admin-forum-objects h3")
        expect(rows).to_have_count(25)
        first_names = rows.all_text_contents()
        frame.locator(".admin-forum-paging a").click()
        expect(rows).to_have_count(2)
        assert rows.all_text_contents() == ["Sample participant 20", "Sample participant 21"]
        assert not set(rows.all_text_contents()).intersection(first_names)
        frame.locator(".admin-forum-paging a").click()
        expect(rows).to_have_count(25)
        assert rows.all_text_contents() == first_names
        self.page.get_by_label("Forum path", exact=True).fill(TOPIC)
        self.page.get_by_role("button", name="Go", exact=True).click()
        expect(frame.locator("main.topic-shell")).to_be_visible()
        # The controller itself must trigger disposal, before replacing the frame.
        self.page.get_by_label('Scenario', exact=True).select_option('attachment-delayed')
        expect(frame.locator('.markdown-editor')).to_be_visible()
        old = self.page.locator('iframe').element_handle().content_frame()
        old.evaluate("""() => {
          const probe = window.__p4;
          probe.pending = probe.delayStarted();
          window.addEventListener('pagehide', () => {
            parent.__p5Disposed = {fetch:probe.fetchRestored(), xhr:probe.xhrRestored(),
              live:probe.live.size, timers:probe.pendingDelays.size,
              unrelated:localStorage.getItem('p4-unrelated-key')};
          });
        }""")
        frame.locator('input[type=file]').set_input_files({'name':'abandoned.txt', 'mimeType':'text/plain', 'buffer':b'abandon'})
        old.evaluate('() => __p4.pending')
        self.page.get_by_role('button', name='Reset', exact=True).click()
        assert self.page.evaluate('() => __p5Disposed') == {
            'fetch':True, 'xhr':True, 'live':0, 'timers':0, 'unrelated':'preserved'}
        expect(frame.locator('.markdown-editor-attachment-list')).to_have_count(0)
        self.page.get_by_label('Actor', exact=True).select_option('guest')
        expect(frame.locator('#root')).to_have_attribute('data-status', 'router-mounted')
        self.page.get_by_label('Forum path', exact=True).fill('/en/settings/account')
        self.page.get_by_role('button', name='Go', exact=True).click()
        expect(frame.locator('main')).to_contain_text('401')
        self.assert_build_key(self.page.locator('iframe').get_attribute('src'))
        # Use the shipped synthetic mail control and the original recovery UI.
        self.page.get_by_label("Scenario", exact=True).select_option("mail-accepted")
        expect(frame.locator("#root")).to_have_attribute("data-status", "router-mounted")
        self.page.get_by_label("Forum path", exact=True).fill("/en/forgot-password")
        self.page.get_by_role("button", name="Go", exact=True).click()
        expect(frame.locator("#forgot-password-heading")).to_be_visible()
        frame.locator("input[name=email]").fill("p0-preview-user@preview.invalid")
        frame.get_by_role("button", name="Send a recovery link", exact=True).click()
        expect(frame.locator(".credential-page [role=status]")).to_contain_text("check your email")
        self.page.get_by_text("Preview auth mail (synthetic)", exact=True).click()
        recovery = self.page.get_by_role("button", name="Open password reset link", exact=True)
        expect(recovery).to_be_visible()
        recovery.click()
        expect(frame.locator("#reset-password-heading")).to_be_visible()
        expect(frame.locator("input[name=newPassword]")).to_be_visible()
        canonical = "/en/reset-password?returnTo=%2Fen"
        expect(self.page.get_by_label("Forum path", exact=True)).to_have_value(canonical)
        share = self.page.get_by_role("link", name="Share current preview").get_attribute("href")
        assert parse_qs(urlsplit(share).query)["path"] == [canonical]
        iframe = self.page.locator("iframe").element_handle().content_frame()
        assert parse_qs(urlsplit(iframe.url).query)["path"] == [canonical]
        frame.locator("input[name=newPassword]").fill("Synthetic-fixture-recovery!")
        frame.get_by_role("button", name="Reset password", exact=True).click()
        expect(frame.locator(".credential-page [role=status]")).to_have_text("Password changed.")
        self.page.get_by_role("button", name="Reset", exact=True).click()
        expect(self.page.get_by_role("button", name="Open password reset link", exact=True)).to_have_count(0)
        # All mail transitions below use only the real controller buttons
        # and shared product forms, in the same live runtime for each flow.
        def go(path):
            self.page.get_by_label("Forum path", exact=True).fill(path)
            self.page.get_by_role("button", name="Go", exact=True).click()

        def open_mail(label):
            button = self.page.get_by_role("button", name=label, exact=True)
            summary = self.page.get_by_text("Preview auth mail (synthetic)", exact=True)
            if summary.locator("..").get_attribute("open") is None:
                summary.click()
            expect(button).to_be_visible()
            button.click()

        def assert_clean_path(path):
            expect(self.page.get_by_label("Forum path", exact=True)).to_have_value(path)
            share = self.page.get_by_role("link", name="Share current preview")
            self.page.wait_for_function("""path => {
                const href = document.querySelector('a[href*="path="][href*="scenario="]');
                return href && new URL(href.href).searchParams.get('path') === path;
            }""", arg=path)
            assert parse_qs(urlsplit(share.get_attribute("href")).query)["path"] == [path]
            embedded = self.page.locator("iframe").element_handle().content_frame()
            assert parse_qs(urlsplit(embedded.url).query)["path"] == [path]

        # Registration mail, then the actual verification page's resend
        # navigation and replacement mail; verify and sign in without reset.
        go("/en/sign-up")
        form = frame.locator("form.credential-form")
        expect(form.locator("input[name=name]")).to_be_visible()
        address = "p4-mail-flow@preview.invalid"
        password = "Synthetic-fixture-registration!"
        form.locator("input[name=name]").fill("P4 mail fixture")
        form.locator("input[name=email]").fill(address)
        form.locator("input[name=password]").fill(password)
        form.get_by_role("button", name="Create account", exact=True).click()
        expect(frame.locator(".credential-page [role=status]")).to_be_visible()
        open_mail("Open email verification link")
        expect(frame.get_by_role("button", name="Confirm email", exact=True)).to_be_visible()
        assert_clean_path("/en/verify-email?returnTo=%2Fen")
        frame.get_by_role("link", name="Request another confirmation link", exact=True).click()
        expect(frame.locator("#resend-heading")).to_be_visible()
        form = frame.locator("form.credential-form")
        form.locator("input[name=email]").fill(address)
        form.get_by_role("button", name="Request another confirmation link", exact=True).click()
        expect(frame.locator(".credential-page [role=status]")).to_be_visible()
        open_mail("Open email verification link")
        confirm = frame.get_by_role("button", name="Confirm email", exact=True)
        expect(confirm).to_be_visible()
        assert_clean_path("/en/verify-email?returnTo=%2Fen")
        confirm.click()
        expect(frame.locator(".credential-page [role=status]")).to_have_text("Email confirmed. Sign in to continue.")
        frame.get_by_role("link", name="Continue to sign in", exact=True).click()
        form = frame.locator("form.credential-form")
        form.locator("input[name=email]").fill(address)
        form.locator("input[name=password]").fill(password)
        form.get_by_role("button", name="Sign in with email", exact=True).click()
        expect(frame.get_by_role("button", name="Sign out", exact=True)).to_be_visible()

        # Google-only existing Owner fixture. No restart between credential
        # creation and both confirmation phases of the same account.
        self.page.get_by_label("Actor", exact=True).select_option("owner")
        expect(frame.locator("#root")).to_have_attribute("data-status", "router-mounted")
        go("/en/settings/account")
        methods = frame.locator('section[aria-labelledby="settings-account-methods"]')
        methods.get_by_role("button", name="Send a recovery link", exact=True).click()
        expect(methods.get_by_role("status")).to_contain_text("Check your email")
        open_mail("Open password creation link")
        create = methods.locator("form")
        expect(create.locator("input[name=newPassword]")).to_be_visible()
        assert_clean_path("/en/settings/account?returnTo=%2Fen")
        create.locator("input[name=newPassword]").fill("Synthetic-fixture-owner!")
        create.get_by_role("button", name="Add a password", exact=True).click()
        expect(methods.get_by_role("status")).to_have_text("Password changed.")
        expect(frame.locator("#settings-current-password")).to_be_visible()
        account = frame.locator('section[aria-labelledby="account-email-heading"]')
        updated = "p4-owner-new@preview.invalid"
        account.locator("input[name=newEmail]").fill(updated)
        account.get_by_role("button", name="Request email change", exact=True).click()
        expect(account).to_contain_text("Awaiting confirmation of your current address")
        open_mail("Open old email confirmation link")
        expect(account.get_by_role("button", name="Confirm email change", exact=True)).to_be_visible()
        assert_clean_path("/en/settings/account?returnTo=%2Fen")
        account.get_by_role("button", name="Confirm email change", exact=True).click()
        expect(account).to_contain_text("Awaiting verification of the new address")
        expect(account.locator("bdi").first).to_have_text("preview-owner@preview.invalid")
        open_mail("Open new email verification link")
        expect(account.get_by_role("button", name="Confirm email change", exact=True)).to_be_visible()
        assert_clean_path("/en/settings/account?returnTo=%2Fen")
        account.get_by_role("button", name="Confirm email change", exact=True).click()
        expect(account.locator("bdi").first).to_have_text(updated)
        expect(account).not_to_contain_text("Awaiting verification of the new address")
        expect(frame.get_by_role("button", name="Sign out", exact=True)).to_be_visible()
        self.page.get_by_role("button", name="Reset", exact=True).click()
        expect(self.page.get_by_role("button", name="Open new email verification link", exact=True)).to_have_count(0)
        self.finish('controller-build-key-share-source-locale-theme-viewport-reset-pending-actor')

    def run(self):
        try:
            self.navigation()
            self.cached_document_history()
            self.locale_mobile()
            self.editor_attachments()
            self.redirect_aliases()
            self.auth_private_owner()
            self.complaints()
            self.faults_and_cleanup()
            if self.source is not None:
                self.controller()
            return {"cases": self.completed, "page_errors": self.errors, "unexpected_network": self.network}
        except BaseException:
            print("P4_FAILURE " + json.dumps({"url": self.page.url, "cases": self.completed,
                  "errors": self.errors, "network": self.network, "logs": self.logs[-20:],
                  "body": self.page.locator("body").inner_text()[-10000:]}, ensure_ascii=False), flush=True)
            raise
        finally:
            self.context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--artifact", default="dist/ui-preview")
    parser.add_argument("--browser", help="Optional installed Chromium executable; default is Chrome channel")
    args = parser.parse_args()
    with artifact_host(args.artifact) as base, sync_playwright() as playwright:
        options = {"executable_path": args.browser} if args.browser else {"channel": "chrome"}
        browser = playwright.chromium.launch(**options, headless=True, args=["--no-sandbox"],
                                            ignore_default_args=["--disable-back-forward-cache"])
        try:
            print("P4_ACCEPTANCE " + json.dumps(Acceptance(browser, base, json.loads((Path(args.artifact) / "source.json").read_text())).run()), flush=True)
        finally:
            browser.close()
