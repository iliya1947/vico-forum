# Native default contexts cannot set service_workers="block" after attaching.
# Enforce the app-origin invariant without treating Chrome's own workers as
# forum workers. Keep the existing context route/request guard independently.
from urllib.parse import urlsplit
import json


SAFE_STARTUP_PAGES = frozenset({
    "about:blank", "chrome://newtab/", "chrome://newtab", "chrome://new-tab-page/",
    "chrome://new-tab-page-third-party/", "chrome-search://local-ntp/local-ntp.html",
})


def http_origin(url):
    try:
        parsed = urlsplit(url)
        if parsed.scheme in ("http", "https") and parsed.hostname:
            port = parsed.port if parsed.port is not None else (443 if parsed.scheme == "https" else 80)
            return parsed.scheme, parsed.hostname, port
    except ValueError:
        pass
    return None


class NativeContextIsolation:
    def __init__(self, context, base):
        self.context = context
        self.origin = http_origin(base)
        assert self.origin is not None, "Invalid native app origin"
        self.page = None
        self.app_loaded = False
        self.violations = set()
        context.on("serviceworker", self.observe_worker)
        context.on("response", self.observe_response)
        context.on("page", self.observe_page)
        for page in context.pages:
            self.observe_page(page)

    def fail(self, reason):
        if reason not in self.violations:
            self.violations.add(reason)
            # Fixed labels only: never emit worker URLs, page URLs or payloads.
            print("CONSULTANT_NATIVE_ISOLATION " + reason, flush=True)

    def assert_clean(self):
        assert not self.violations, "Native context isolation failed"

    def startup_kind(self, url):
        if url in SAFE_STARTUP_PAGES:
            return "safe-startup-page"
        origin = http_origin(url)
        if origin == self.origin:
            return "startup-app-page"
        if origin is not None:
            return "startup-external-http-page"
        return "startup-unrecognized-page"

    def inspect_page(self, page):
        if page is self.page:
            if http_origin(page.url) == self.origin:
                self.app_loaded = True
            elif self.app_loaded or page.url not in SAFE_STARTUP_PAGES:
                self.fail("unexpected-app-page-navigation")
            return
        kind = self.startup_kind(page.url)
        if kind != "safe-startup-page":
            self.fail(kind)
        if self.page is not None:
            self.fail("unexpected-additional-page")

    def observe_page(self, page):
        # A page can navigate between snapshots. Observe only its main frame;
        # subresource/iframe traffic still goes through the network guard.
        page.on("framenavigated", lambda frame: self.inspect_page(page) if frame == page.main_frame else None)
        self.inspect_page(page)

    def worker_kind(self, worker):
        origin = http_origin(worker.url)
        if origin == self.origin:
            return "app-service-worker"
        if origin is not None:
            return "non-app-http-worker"
        try:
            parsed = urlsplit(worker.url)
            if parsed.netloc and parsed.scheme in ("chrome", "chrome-extension", "chrome-untrusted", "chrome-search", "devtools"):
                return "browser-internal-worker"
        except ValueError:
            pass
        return "unclassified-service-worker"

    def observe_worker(self, worker):
        kind = self.worker_kind(worker)
        if kind in ("app-service-worker", "unclassified-service-worker"):
            self.fail(kind)

    def observe_response(self, response):
        if http_origin(response.url) == self.origin and response.from_service_worker:
            self.fail("app-response-from-service-worker")

    def check_workers(self):
        for worker in self.context.service_workers:
            self.observe_worker(worker)
        self.assert_clean()

    def check_startup(self):
        assert self.page is None, "Native app page already allocated"
        page_kinds = [self.startup_kind(page.url) for page in self.context.pages]
        worker_kinds = [self.worker_kind(worker) for worker in self.context.service_workers]
        # Report categories and counts, not origins or private content.
        print("CONSULTANT_NATIVE_STARTUP " + json.dumps({
            "pages": {kind: page_kinds.count(kind) for kind in sorted(set(page_kinds))},
            "workers": {kind: worker_kinds.count(kind) for kind in sorted(set(worker_kinds))},
        }), flush=True)
        for kind in page_kinds:
            if kind != "safe-startup-page":
                self.fail(kind)
        for kind in worker_kinds:
            if kind in ("app-service-worker", "unclassified-service-worker"):
                self.fail(kind)
        self.check_workers()

    def create_page(self):
        self.check_startup()
        page = self.context.new_page()
        # Recheck before closing any startup page. Keep the fresh test page
        # open so closing the last startup window cannot terminate Chrome.
        self.check_startup()
        for other in list(self.context.pages):
            if other is not page:
                self.inspect_page(other)
                self.assert_clean()
                other.close()
        if self.context.pages != [page]:
            self.fail("unexpected-startup-page-inventory")
        self.assert_clean()
        self.page = page
        return page

    def check_app_page(self, page):
        if page is not self.page or self.context.pages != [page] or http_origin(page.url) != self.origin:
            self.fail("unexpected-app-page-inventory")
        self.check_workers()
        self.app_loaded = True
        # getRegistrations covers inactive registrations too, not just workers
        # already running or controlling this document. Loopback is a secure
        # context; lack of the API is not evidence of an empty registry.
        state = page.evaluate("""async () => {
          const sw = navigator.serviceWorker;
          if (!sw) return {available: false};
          const registrations = await sw.getRegistrations();
          return {available: true, controlled: !!sw.controller,
            registrations: registrations.length};
        }""")
        if not state.get("available"):
            self.fail("app-service-worker-api-unavailable")
        elif state["controlled"]:
            self.fail("app-service-worker-controller")
        if state.get("registrations", 0):
            self.fail("app-service-worker-registration")
        self.check_workers()
