#!/usr/bin/env python3
"""Uruchamia analizator z PEŁNYM Stockfishem 19.

Przy pierwszym uruchomieniu pobiera silnik (pakiet npm "stockfish" 19.0.2,
ok. 160 MB do pobrania) z registry.npmjs.org, sprawdza jego sumę kontrolną
i zapisuje do folderu engine/. Potem włącza lokalny serwer (tylko na tym
komputerze) z nagłówkami COOP/COEP, dzięki którym silnik liczy na wielu
wątkach, i otwiera analizator w przeglądarce.

Wymaga tylko Pythona 3.8+ (bez dodatkowych bibliotek).
"""
import base64
import hashlib
import http.server
import io
import os
import socket
import sys
import tarfile
import threading
import urllib.request
import webbrowser

VERSION = "19.0.2"
TARBALL = f"https://registry.npmjs.org/stockfish/-/stockfish-{VERSION}.tgz"
FILES = ["stockfish-19.js", "stockfish-19.wasm", "stockfish-19-single.js", "stockfish-19-single.wasm"]

ROOT = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.join(ROOT, "engine")
PAGE = "analizator.html"


def fetch_integrity():
    import json
    with urllib.request.urlopen(f"https://registry.npmjs.org/stockfish/{VERSION}", timeout=60) as r:
        return json.load(r)["dist"]["integrity"]


def download_engine():
    if all(os.path.exists(os.path.join(ENGINE, f)) for f in FILES):
        return
    print("Pobieram pełny Stockfish 19 (tylko za pierwszym razem)…")
    integrity = fetch_integrity()
    algo, want = integrity.split("-", 1)
    buf = io.BytesIO()
    with urllib.request.urlopen(TARBALL, timeout=120) as r:
        total = int(r.headers.get("Content-Length") or 0)
        got = 0
        while True:
            chunk = r.read(1 << 20)
            if not chunk:
                break
            buf.write(chunk)
            got += len(chunk)
            if total:
                print(f"\r  {got / 1e6:5.1f} / {total / 1e6:.1f} MB", end="", flush=True)
    print()
    data = buf.getvalue()
    if base64.b64encode(hashlib.new(algo, data).digest()).decode() != want:
        sys.exit("Błąd: suma kontrolna pobranego silnika się nie zgadza. Spróbuj ponownie.")
    os.makedirs(ENGINE, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        for f in FILES + ["Copying.txt"]:
            member = tar.getmember("package/" + ("" if f == "Copying.txt" else "bin/") + f)
            with tar.extractfile(member) as src, open(os.path.join(ENGINE, f), "wb") as dst:
                dst.write(src.read())
    print("Silnik zapisany w folderze engine/.")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".wasm": "application/wasm", ".js": "application/javascript"}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        # Izolacja cross-origin = SharedArrayBuffer = wielowątkowy Stockfish.
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *a):
        pass


def free_port(start=8019):
    for p in range(start, start + 50):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", p)) != 0:
                return p
    return 0


def main():
    if not os.path.exists(os.path.join(ROOT, PAGE)):
        sys.exit(f"Brak pliku {PAGE}. Zbuduj go: python3 src/build.py")
    download_engine()
    port = free_port()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = f"http://127.0.0.1:{srv.server_address[1]}/{PAGE}"
    print(f"Analizator działa pod adresem: {url}")
    print("Zostaw to okno otwarte. Żeby zakończyć, zamknij je albo naciśnij Ctrl+C.")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
