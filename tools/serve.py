#!/usr/bin/env python3
"""Local preview that behaves like GitHub Pages: unknown paths (such as
/u/{username} invites) get 404.html with a 404 status.

    python3 tools/serve.py [port]     # default 8899
"""
import http.server, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8899

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def send_error(self, code, *a, **k):
        if code == 404:
            body = open(os.path.join(ROOT, '404.html'), 'rb').read()
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().send_error(code, *a, **k)

http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
