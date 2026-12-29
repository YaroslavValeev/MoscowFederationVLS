"""Serve the unchanged export or opt-in CSS overlay on localhost only."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse
import sys, io
ROOT=Path(__file__).resolve().parents[2]
PAGES={'index.html','team.html','m02-2027.html','m02-kak-smotret-zaezd.html','m02-kto-vyhodit-na-vodu.html'}
CSS=(Path(__file__).parent/'mobile-light-overlay.css').read_text()
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
    def do_GET(self):
        parts=urlparse(self.path).path.strip('/').split('/')
        if parts[0]=='compare' and len(parts)==3:
            width=int(parts[1]); name=parts[2]
            if width not in (360,390,430,1280) or name not in PAGES: return self.send_error(404)
            height={360:800,390:844,430:932,1280:800}[width]
            # No fake phone frames; actual viewport dimensions in local iframes.
            doc=f'<!doctype html><html lang="ru"><title>Сравнение</title><style>body{{font:16px Arial;margin:8px;background:#eee}}main{{display:flex;gap:10px;flex-wrap:wrap}}iframe{{border:1px solid #bbb;width:{width}px;height:{height}px;background:#fff}}h2{{font-size:16px;margin:0 0 5px}}</style><main><div><h2>До</h2><iframe title="До" src="/before/{name}"></iframe></div><div><h2>После</h2><iframe title="После" src="/after/{name}"></iframe></div></main>'
            return self._send(doc,'text/html; charset=utf-8')
        if len(parts)>0 and parts[0] in ('after','before'):
            mode=parts[0]
            name='/'.join(parts[1:]) or 'index.html'
            if name in PAGES:
                doc=(ROOT/'dist'/name).read_text()
                if mode=='after':
                    doc=doc.replace('</head>', '<style>'+CSS.replace('url("assets/','url("/assets/')+'</style></head>',1)
                # Relative URLs naturally resolve under /before or /after.
                self.path='/'+name
                return self._send(doc,'text/html; charset=utf-8')
            self.path='/'+name
        return super().do_GET()
    def _send(self,doc,content_type):
        d=doc.encode('utf8')
        self.send_response(200)
        self.send_header('Content-Type',content_type)
        self.send_header('Content-Length',str(len(d)))
        self.end_headers()
        self.wfile.write(d)
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 18271),Handler)
    print('Local CSS preview: http://127.0.0.1:'+str(server.server_port),flush=True)
    server.serve_forever()
