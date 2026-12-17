"""Loopback server for the static test build. Start with Python 3.9 or newer."""
import os
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer

root = Path(__file__).resolve().parent / "site"
if not (root / "index.html").is_file():
    sys.exit("Распакуй архив целиком. Рядом с play.py должна быть папка site.")
os.chdir(root)


class LocalSite(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript", ".js": "text/javascript", ".webp": "image/webp",
        ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg",
    }

    def end_headers(self):
        # The local URL stays the same across builds to preserve saved games.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1]) not in ("200", "304"):
            super().log_message(fmt, *args)


def main():
    with ThreadingHTTPServer(("127.0.0.1", 8611), LocalSite) as server:
        url = "http://127.0.0.1:8611/"
        print("Гримуар Мардиты 6.1.0-rc.2 • Локальная игра", url, flush=True)
        print("Для остановки нажми Ctrl+C или закрой окно.", flush=True)
        if "--no-browser" not in sys.argv:
            Timer(0.5, webbrowser.open, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    if sys.version_info < (3, 9):
        sys.exit("Для запуска нужен Python 3.9 или новее.")
    try:
        main()
    except OSError as error:
        sys.exit(f"Порт 8611 недоступен. Закрой предыдущий запуск игры и повтори. {error}")
