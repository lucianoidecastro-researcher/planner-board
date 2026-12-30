"""The server as run by Life.app: it answers only the app, and stops when the app does.
The app passes a new random key at each start; its window sends the key back as a cookie."""
import hmac, os, sys, threading
from http.cookies import SimpleCookie
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'site' / 'tools'))
import server

KEY = os.environ.pop('PLANNER_KEY')


class Handler(server.Handler):
    def known(self):
        try:
            c = SimpleCookie(self.headers.get('Cookie', '')).get('planner_key')
        except Exception:
            c = None
        return bool(c) and hmac.compare_digest(c.value.encode(), KEY.encode())

    def send_head(self):
        if not self.known():
            self.send_error(403)
            return None
        return super().send_head()

    def do_POST(self):
        return super().do_POST() if self.known() else self.send_error(403)


def stop_with_app():
    sys.stdin.buffer.read()   # returns when the app is gone, even after a crash
    os._exit(0)


httpd = server.ThreadingHTTPServer(('127.0.0.1', server.PORT), Handler)
threading.Thread(target=stop_with_app, daemon=True).start()
print('READY', flush=True)
httpd.serve_forever()
