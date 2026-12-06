"""Run:  python server.py   then open http://localhost:8000
All algorithms (max-heap, aging, linear search) run in Python. The browser only displays and sends clicks."""
import json, os, time, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from max_heap import MaxHeap, prio
from priority_aging import apply_aging
from membership import load_members, register_customer

HERE = os.path.dirname(os.path.abspath(__file__))
FILES = {"/": "index.html", "/index.html": "index.html", "/style.css": "style.css", "/client.js": "client.js"}
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript"}

heap = MaxHeap()                                        # <- capacity: edit MAX_CAPACITY in max_heap.py
records = load_members(os.path.join(HERE, "members.json"))
lock = threading.Lock()
S = {"counter": 0, "served": 0, "last": None, "aging": True, "log": []}


def now_ms(): return int(time.time() * 1000)

def log(msg, cls=""):
    S["log"].append({"t": time.strftime("%H:%M:%S"), "msg": msg, "cls": cls})
    del S["log"][:-60]

def ids(): return [c["id"] for c in heap.queue_order()]

def tick():
    """Apply aging to everyone waiting, then rebuild the heap (Part C -> Part A)."""
    if not S["aging"] or heap.is_empty():
        return
    before = ids()
    apply_aging(heap.toArray(), now_ms())
    heap.rebuild()
    if ids() != before:
        log("Aging changed the queue order.", "aging")

def view(c):
    return {"id": c["id"], "name": c["name"], "category": c["category"], "priority": c["priority"],
            "effPriority": prio(c), "arrivalOrder": c["arrivalOrder"], "joinedAt": c["joinedAt"]}

def next_id(): return f"C{S['counter'] + 1:03d}"

def add(name, category, mid, joined_at=None):
    arrival = S["counter"] + 1
    c, ver = register_customer(records, name, next_id(), category, mid, arrival, joined_at or now_ms())
    heap.insert(c)                                      # may raise OverflowError
    S["counter"] = arrival
    return c, ver


def state():
    tick()
    q = heap.queue_order()
    fans = sum(1 for c in q if c["category"] == "fan")
    return {"now": now_ms(), "heap": [view(c) for c in heap.toArray()], "queue": [view(c) for c in q],
            "stats": {"queue": len(q), "fan": fans, "regular": len(q) - fans, "served": S["served"]},
            "nowServing": view(S["last"]) if S["last"] else None, "nextId": next_id(), "aging": S["aging"],
            "capacity": heap.cap, "log": S["log"], "members": records}


def handle(path, b):
    try:
        if path == "/api/state":
            return 200, state()
        if path == "/api/join":
            tick()
            before = [view(x) for x in heap.toArray()]          # array before the operation (UI replays the trace on it)
            c, ver = add(b.get("name"), b.get("category"), b.get("membershipId"))
            log(f"{c['name']} joined as {'Fan Club' if c['category'] == 'fan' else 'Regular'} (arrival #{c['arrivalOrder']})")
            return 200, {"customer": view(c), "verification": ver, "trace": heap.trace, "before": before}
        if path == "/api/serve":
            tick()
            before = [view(x) for x in heap.toArray()]
            c = heap.extractMax()
            S["served"] += 1; S["last"] = c
            log(f"Served {c['name']} (eff. priority {prio(c):.1f}, waited {(now_ms() - c['joinedAt']) // 1000}s)", "serve")
            return 200, {"customer": view(c), "trace": heap.trace, "before": before}
        if path == "/api/peek":
            tick()
            return 200, {"customer": view(heap.peek())}
        if path == "/api/aging":
            S["aging"] = bool(b.get("enabled"))
            if not S["aging"]:
                for c in heap.toArray(): c.pop("effectivePriority", None)
                heap.rebuild()
            log("Priority aging " + ("ON" if S["aging"] else "OFF"), "aging")
            return 200, {"aging": S["aging"]}
        if path == "/api/demo":                         # Ben (regular) waited 60 s -> 2.2, beats new fans at 2.0
            tick()
            for name, cat, mid, ago in [("Ben", "regular", "", 60), ("Chloe", "regular", "", 20), ("Dara", "fan", "XO1001", 0),
                                        ("Eunbi", "fan", "XO1002", 0), ("Faiz", "regular", "", 0)]:
                add(name, cat, mid, now_ms() - ago * 1000)
            log("Loaded aging demo: Ben (Regular, 60s wait) outranks new Fan Club members.", "aging")
            return 200, {"ok": True}
    except OverflowError:
        return 409, {"error": "The waiting room is full."}
    except IndexError:
        return 409, {"error": "Nobody is waiting."}
    except ValueError as e:
        return 400, {"error": str(e)}
    return 404, {"error": "not found"}


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, data, ctype="application/json"):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(code); self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in FILES:
            name = FILES[path]
            with open(os.path.join(HERE, name), "rb") as f:
                return self._send(200, f.read(), TYPES[os.path.splitext(name)[1]])
        with lock:
            code, data = handle(path, {})
        self._send(code, data)

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(n) or b"{}")
        with lock:
            code, data = handle(self.path, body)
        self._send(code, data)

    def log_message(self, *a): pass


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"Open http://localhost:{port}   (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()