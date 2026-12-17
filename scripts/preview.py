"""Local preview only. The real membership API is not used."""
import http.server
import os
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent/'site'
os.chdir(ROOT)
class Preview(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path.startswith('/.netlify/functions/'):
   if self.path.split('?')[0]=='/.netlify/functions/paypal-direct':
    self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers()
    self.wfile.write(b'{"tier":"free","status":"free"}');return
   self.send_error(503,'Real membership API is disabled in local preview');return
  p=self.path.split('?')[0]
  if p!='/' and not p.endswith('/') and not Path('.'+p).exists() and Path('.'+p+'.html').exists():
   self.path=p+'.html'
  super().do_GET()
 def do_POST(self):
  self.send_error(503,'Payments and other mutations are disabled in local preview')
if __name__=='__main__':
 print('Local preview at http://127.0.0.1:8080 (no real payment).',flush=True)
 http.server.ThreadingHTTPServer(('127.0.0.1',8080),Preview).serve_forever()
