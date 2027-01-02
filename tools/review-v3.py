"""Serve only the extracted, self-contained teacher preview on a fresh port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import webbrowser

root=Path(__file__).resolve().parents[1]


class Local(SimpleHTTPRequestHandler):
    def send_head(self):
        if self.headers.get('Host')!='127.0.0.1:'+str(self.server.server_port):
            self.send_error(403)
            return
        return super().send_head()

    def list_directory(self,path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',
                         "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self'; "
                         "frame-ancestors 'self'; form-action 'self'; object-src 'none'")
        super().end_headers()


if __name__=='__main__':
    if not (root/'docs/print-v3.pdf').is_file():
        raise SystemExit('Run tools/package-review-v3.py and unpack the review archive first.')
    with ThreadingHTTPServer(('127.0.0.1',0),lambda *a:Local(*a,directory=str(root))) as server:
        url='http://127.0.0.1:'+str(server.server_port)+'/docs/review-v3.html'
        print(url,'   Ctrl+C to stop',flush=True)
        if '--no-open' not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
