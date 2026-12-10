"""Serve the extracted Processes assets at NeoCloud's app mount."""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import re
from threading import Lock, Thread
from urllib.parse import urlsplit

MOUNT = "/apps/processes"


@contextmanager
def serve(public_dir, api):
    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return super().translate_path(path.removeprefix(MOUNT))

        def log_message(self, *_):
            pass

        def dispatch(self):
            path = urlsplit(self.path).path
            if self.command == "GET" and path in (MOUNT, f"{MOUNT}/"):
                # The installed app serves both forms directly.
                self.path = f"{MOUNT}/index.html"
                return super().do_GET()
            if path.startswith(f"{MOUNT}/api/"):
                size = int(self.headers.get("Content-Length", "0"))
                data = json.loads(self.rfile.read(size)) if size else None
                status, result = api.reply(self.command, path.removeprefix(MOUNT), data, self.headers)
                body = json.dumps(result).encode("utf-8") if result is not None else b""
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(body)
                return
            if self.command == "GET" and path.startswith(f"{MOUNT}/"):
                return super().do_GET()
            self.send_error(404)

        do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = dispatch

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=public_dir)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{MOUNT}"
        finally:
            server.shutdown()
            thread.join()



BOOT = "decafbad"
UID = 1000
SIGNALS = {"terminate": "SIGTERM", "force-terminate": "SIGKILL"}


def process(pid, start, name, *, managed, cpu):
    return {
        "id": f"{BOOT}-{pid}-{start}",
        "pid": pid,
        "ppid": 100,
        "name": name,
        "state": "S",
        "threads": 2,
        "start_ticks": start,
        "cpu_ticks": cpu,
        "rss_kb": 7168,
        "managed": managed,
        "label": name if managed else None,
    }


WORKER = process(247, 6400, "scope-worker", managed=True, cpu=113)
WATCHER = process(312, 6401, "scope-watcher", managed=False, cpu=7)
REPLACEMENT = process(247, 6429, "scope-replacement", managed=True, cpu=22)
MACHINE = {
    "boot_id": f"{BOOT}-2233-4455-aabb-ccddeeff1234",
    "kernel": "6.8.0-synthetic",
    "arch": "x86_64",
    "cpus": 8,
    "uptime_s": 1402.5,
    "load": [0.42, 0.21, 0.03],
    "mem_total_kb": 8388608,
    "mem_available_kb": 6291456,
    "scope": {"uid": UID, "answers_for": "the provider's own process tree (or its account, per process_scope)"},
}


class ScopedHost:
    """An in-memory contract fixture. PIDs only identify records in this dictionary."""

    def __init__(self):
        self.lock = Lock()
        self.rows = {row["id"]: row.copy() for row in (WORKER, WATCHER)}
        self.available = True
        self.requests = []

    def set_available(self, available):
        with self.lock:
            self.available = available

    def reuse_pid(self):
        with self.lock:
            del self.rows[WORKER["id"]]
            self.rows[REPLACEMENT["id"]] = REPLACEMENT.copy()

    def endings(self):
        with self.lock:
            return [request for request in self.requests if request[0] == "POST"]

    def reply(self, method, path, data, headers):
        with self.lock:
            if method == "POST" and (headers.get("X-Processes-Request") != "1"
                                     or headers.get("Sec-Fetch-Site") not in (None, "same-origin")):
                return 403, {"error": "Submit process actions from the Processes app.", "code": "wrong-origin"}
            self.requests.append((method, path, data, headers.get("X-Processes-Request") == "1"))
            if (method, path) == ("GET", "/api/health"):
                return 200, {"status": "ok"}
            if not self.available:
                return 503, {
                    "status": "unavailable",
                    "code": "process-provider-unavailable",
                    "error": "The host provider is not answering.",
                }
            if (method, path) == ("GET", "/api/machine"):
                return 200, MACHINE
            if (method, path) == ("GET", "/api/processes"):
                rows = sorted(self.rows.values(), key=lambda row: (-row["cpu_ticks"], row["pid"]))
                return 200, {"scope": {"uid": UID, "tree": True}, "boot_id": BOOT, "processes": rows}
            match = re.fullmatch(r"/api/processes/([0-9a-f]+-\d+-\d+)/(terminate|force-terminate)", path)
            if method != "POST" or not match:
                return 404, {"error": "Not found."}
            if data != {"confirm": True}:
                return 422, {"code": "confirm-required", "error": "Confirm the ending."}
            identity, action = match.groups()
            row = self.rows.get(identity)
            if row is None:
                return 409, {"error": "stale-identity", "detail": "that PID is one of ours but not with that start time"}
            if not row["managed"]:
                return 403, {"error": "not-managed", "detail": "this fixture is observe-only"}
            ended = action == "force-terminate"
            if ended:
                del self.rows[identity]
            return 200, {"id": identity, "signal": SIGNALS[action], "ended": ended, "exit": -9 if ended else None}
