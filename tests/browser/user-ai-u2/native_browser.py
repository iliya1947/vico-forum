"""Disposable, non-focus-emulated Chrome under a real X11 window manager."""
from contextlib import contextmanager
import os
from pathlib import Path
import shutil
import signal
import subprocess
import tempfile
import time


def require_private_display():
    assert os.environ.get("CI") == "true"
    assert os.environ.get("VICO_U2_XVFB") == "1" and os.environ.get("DISPLAY", "").startswith(":")


def stop_process(process):
    # Each process was started in its own session. Stop only that disposable
    # process group, including Chrome children that may still own profile files.
    try:
        os.killpg(process.pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        pass
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    process.wait(timeout=10)


@contextmanager
def window_manager():
    require_private_display()
    assert shutil.which("openbox") and shutil.which("wmctrl"), "Native window manager unavailable"
    process = subprocess.Popen(["openbox", "--sm-disable"], stdout=subprocess.DEVNULL,
                               stderr=subprocess.DEVNULL, start_new_session=True)
    try:
        deadline = time.monotonic() + 10
        while True:
            if process.poll() is not None:
                raise RuntimeError("Openbox exited before readiness")
            result = subprocess.run(["wmctrl", "-m"], capture_output=True, text=True, timeout=2)
            if result.returncode == 0 and "Name: Openbox" in result.stdout:
                break
            if time.monotonic() >= deadline:
                raise RuntimeError("Openbox readiness timeout")
            time.sleep(0.05)  # Startup polling only, never a lifecycle assertion.
        yield
    finally:
        stop_process(process)


@contextmanager
def native_chrome_endpoint():
    require_private_display()
    executable = (os.environ.get("PLAYWRIGHT_EXECUTABLE") or shutil.which("google-chrome")
                  or shutil.which("google-chrome-stable"))
    assert executable, "Native Chrome executable unavailable"
    # A fresh disposable profile and loopback-only random CDP endpoint. Never
    # attach to a developer's browser or share a profile with another group.
    with tempfile.TemporaryDirectory(prefix="consultant-native-chrome-") as profile:
        process = subprocess.Popen([
            executable, "--user-data-dir=" + profile, "--remote-debugging-port=0",
            "--remote-debugging-address=127.0.0.1", "--ozone-platform=x11",
            "--no-sandbox", "--no-first-run", "--no-default-browser-check",
            "--disable-background-networking", "--disable-component-update",
            "--disable-default-apps", "--disable-sync", "--disable-dev-shm-usage",
            "--window-size=1280,900", "--no-startup-window",
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        try:
            port_file = Path(profile) / "DevToolsActivePort"
            deadline = time.monotonic() + 20
            while True:
                if process.poll() is not None:
                    raise RuntimeError("Native Chrome exited before CDP readiness")
                try:
                    lines = port_file.read_text(encoding="ascii").splitlines()
                except FileNotFoundError:
                    lines = []
                if (len(lines) == 2 and lines[0].isdigit() and 0 < int(lines[0]) < 65536
                        and lines[1].startswith("/devtools/browser/")):
                    break
                if time.monotonic() >= deadline:
                    raise RuntimeError("Native Chrome CDP readiness timeout")
                time.sleep(0.05)  # Startup polling only.
            yield "ws://127.0.0.1:" + lines[0] + lines[1]
        finally:
            stop_process(process)


@contextmanager
def native_chromium(playwright):
    # Playwright 1.62 enables focus emulation in ordinary Page sessions.
    # no_defaults (since 1.60) avoids enabling it in the existing default
    # context. Do not create an incognito BrowserContext on this connection.
    with window_manager(), native_chrome_endpoint() as endpoint:
        browser = playwright.chromium.connect_over_cdp(endpoint, no_defaults=True)
        try:
            # The fixture checks the actual startup page/worker inventory
            # by origin before any app navigation, not blanket emptiness.
            assert len(browser.contexts) == 1, "Expected one native default context"
            yield browser
        finally:
            browser.close()
