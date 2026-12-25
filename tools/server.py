#!/usr/bin/env python3
"""Opens the planner on this Mac at http://localhost:8792 and keeps the private data file in step with it.
Only this computer can reach it."""
import json, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote
sys.path.insert(0, str(Path(__file__).resolve().parent))
import planner_data

PORT = int(os.environ.get('PLANNER_PORT', 8792))
SITE = str(Path(__file__).resolve().parent.parent)
HOSTS = {f'localhost:{PORT}', f'127.0.0.1:{PORT}'}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=SITE, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):
        pass

    def send_head(self):
        # Refuse other host names (a web page could point one at this computer) and hidden files.
        if self.headers.get('Host') not in HOSTS or '/.' in unquote(self.path):
            self.send_error(404)
            return None
        return super().send_head()

    def do_POST(self):
        host = self.headers.get('Host')
        if (host not in HOSTS or self.headers.get('Origin') != 'http://' + host
                or self.headers.get('X-Planner') != '1' or self.path not in ('/api/sync', '/api/version')):
            return self.send_error(403)
        try:
            out = {}
            if self.path == '/api/sync':
                size = int(self.headers.get('Content-Length') or 0)
                if size > 100_000_000:
                    return self.send_error(413)
                out['data'] = planner_data.merge(json.loads(self.rfile.read(size)))
            out['version'] = planner_data.version()
        except (ValueError, OSError) as e:
            print('Could not sync:', e, file=sys.stderr)
            return self.send_error(500, 'Could not read or write the data file')
        body = json.dumps(out, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    print(f'Planner: http://localhost:{PORT}\nData file: {planner_data.FILE}\nLeave this window open. Ctrl+C stops it.', flush=True)
    try:
        ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
