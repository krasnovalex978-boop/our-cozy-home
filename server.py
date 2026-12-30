#!/usr/bin/env python3
"""
Локальный сервер для «Наш Домик 3D» — отдаёт PWA и синхронизирует два телефона
в реальном времени через /api/state (с сохранением в data/rooms.json).
"""
import json
import os
import re
import socket
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DATA_FILE = DATA_DIR / "rooms.json"
LOCK = threading.Lock()


def sanitize_room(code: str) -> str:
    clean = re.sub(r"[^A-Z0-9_-]", "", (code or "HOME2").upper())[:16]
    return clean or "HOME2"


def load_rooms() -> dict:
    if not DATA_FILE.exists():
        return {}
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_rooms(rooms: dict) -> None:
    DATA_DIR.mkdir(exist_ok=True)
    tmp = DATA_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(rooms, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(DATA_FILE)


def merge_state(existing: dict | None, incoming: dict, patch: dict | None) -> dict:
    if not existing:
        return incoming
    merged = json.loads(json.dumps(existing))
    merged["updatedAt"] = max(int(existing.get("updatedAt", 0)), int(incoming.get("updatedAt", 0))) + 1

    if patch and isinstance(patch, dict):
        if isinstance(patch.get("bothCharacters"), dict):
            for r in ("him", "her"):
                if isinstance(patch["bothCharacters"].get(r), dict):
                    merged.setdefault("characters", {})[r] = patch["bothCharacters"][r]
        else:
            actor = patch.get("actor")
            if actor in ("him", "her") and isinstance(patch.get("character"), dict):
                merged.setdefault("characters", {})[actor] = patch["character"]
        for key in (
            "lighting", "plants", "notes", "feed",
            "tvPlaying", "tvMode", "tvReelIndex", "vinylPlaying", "sharedLinks",
            "candleLit", "floorLampOn", "bedLampOn", "mealType", "mealCustomName", "hasBouquet", "treeLightsOn", "gifts", "cat", "loveScore", "anniversaryDate", "lastCompliment", "lastEvent"
        ):
            if key in patch:
                merged[key] = patch[key]
    else:
        return incoming
    return merged


class CozyHomeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        if self.path.endswith(".webmanifest"):
            self.send_header("Content-Type", "application/manifest+json")
        super().end_headers()

    def _send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/state":
            qs = parse_qs(parsed.query)
            room = sanitize_room((qs.get("room") or ["HOME2"])[0])
            with LOCK:
                rooms = load_rooms()
                state = rooms.get(room)
            self._send_json({"roomCode": room, "state": state})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/state":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(min(length, 256_000))
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json({"error": "Invalid JSON"}, status=400)
            return

        qs = parse_qs(parsed.query)
        room = sanitize_room(payload.get("roomCode") or (qs.get("room") or ["HOME2"])[0])
        incoming = payload.get("state")
        patch = payload.get("patch")
        if not isinstance(incoming, dict):
            self._send_json({"error": "Missing state"}, status=400)
            return

        with LOCK:
            rooms = load_rooms()
            merged = merge_state(rooms.get(room), incoming, patch)
            rooms[room] = merged
            save_rooms(rooms)
        self._send_json({"roomCode": room, "state": merged})


def get_local_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), CozyHomeHandler)
    ip = get_local_ip()
    print(f"🏡 Наш Домик 3D запущен!")
    print(f"   На этом компьютере: http://localhost:{port}")
    print(f"   На iPhone / Android (в одной Wi-Fi сети): http://{ip}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
