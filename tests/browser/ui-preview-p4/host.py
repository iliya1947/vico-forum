"""Serve only the built artifact under a Pages-like project subpath.

No SPA fallback, application endpoints, proxy, database or Worker.
"""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit


class ArtifactHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if not path.startswith("/preview-sandbox/"):
            self.send_error(404)
            return
        self.path = self.path.removeprefix("/preview-sandbox")
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            # A real navigation/actor reset may abandon static module reads.
            pass

    def log_message(self, *_args):
        pass


@contextmanager
def artifact_host(directory):
    directory = Path(directory).resolve(strict=True)
    assert (directory / "index.html").is_file(), directory
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(ArtifactHandler, directory=str(directory)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/preview-sandbox/"
    finally:
        server.shutdown()
        thread.join()
        server.server_close()
