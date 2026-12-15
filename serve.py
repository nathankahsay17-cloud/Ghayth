"""Serve only the local Ghayth demo, including MP4 byte ranges for media seeking."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re

ROOT = Path(__file__).resolve().parent / "dist"
TYPES = {".js": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8",
         ".mp4": "video/mp4", ".vtt": "text/vtt", ".webp": "image/webp"}


def byte_range(header, size):
    """Return inclusive bounds for a single valid media range."""
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", header.strip())
    if not match or not any(match.groups()) or size < 1:
        raise ValueError
    start, end = match.groups()
    if not start:
        start, end = max(0, size - int(end)), size - 1
    else:
        start, end = int(start), min(size - 1, int(end)) if end else size - 1
    if start > end:
        raise ValueError
    return start, end


class Dashboard(BaseHTTPRequestHandler):
    def do_GET(self):
        self.serve(True)

    def do_HEAD(self):
        self.serve(False)

    def serve(self, send_body):
        try:
            relative = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
            path = (ROOT / relative).resolve()
            path.relative_to(ROOT)
            if not path.is_file():
                raise FileNotFoundError
            size = path.stat().st_size
            stream = path.open("rb")
        except (ValueError, OSError, RuntimeError):
            self.send_error(404)
            return

        with stream:
            start, end = 0, size - 1
            requested = self.headers.get("Range", "")
            if requested:
                try:
                    start, end = byte_range(requested, size)
                except ValueError:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
            self.send_response(206 if requested else 200)
            if requested:
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Type", TYPES.get(path.suffix.lower()) or guess_type(str(path))[0] or "application/octet-stream")
            self.send_header("Content-Length", str(end - start + 1))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            if not send_body:
                return
            stream.seek(start)
            left = end - start + 1
            try:
                while left:
                    chunk = stream.read(min(left, 65536))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass  # A video player cancelled its previous range after a seek.


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 4173), Dashboard) as server:
        print("Open http://127.0.0.1:4173/ in your browser. Press Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
