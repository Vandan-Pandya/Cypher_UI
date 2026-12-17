"""
CYPHER // JARVIS OS - LOCAL HTTP SERVER & BACKEND REVERSE PROXY
Serves the Cypher UI and proxies requests to the FastAPI backend (http://localhost:8000).
"""

import http.server
import socketserver
import os
import sys
import urllib.request
import urllib.error

PORT = 3000
BACKEND_URL = "http://localhost:8000"

class CypherHTTPHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Enable CORS for all local requests
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        # If requesting backend proxy /proxy/*
        if self.path.startswith('/proxy/'):
            target_path = self.path[len('/proxy'):]
            self.proxy_request('GET', target_path)
            return
        super().do_GET()

    def do_POST(self):
        if self.path.startswith('/proxy/'):
            target_path = self.path[len('/proxy'):]
            self.proxy_request('POST', target_path)
            return
        self.send_error(404, "Not Found")

    def proxy_request(self, method, target_path):
        target_url = f"{BACKEND_URL}{target_path}"
        try:
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length) if content_length > 0 else None
            
            headers = {k: v for k, v in self.headers.items() if k.lower() not in ['host']}
            req = urllib.request.Request(target_url, data=body, headers=headers, method=method)
            
            # Direct connection without system proxy
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            with opener.open(req, timeout=5) as response:
                self.send_response(response.status)
                for k, v in response.headers.items():
                    if k.lower() not in ['transfer-encoding', 'content-length']:
                        self.send_header(k, v)
                data = response.read()
                self.send_header('Content-Length', str(len(data)))
                self.end_headers()
                self.wfile.write(data)
        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            self.end_headers()
            self.wfile.write(e.read())
        except Exception as e:
            self.send_response(502)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"error": "FastAPI backend unreachable on port 8000"}')

def run_server():
    # Set directory to script folder
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    # Ensure correct MIME type for modern ES modules
    CypherHTTPHandler.extensions_map.update({
        '.js': 'application/javascript',
        '.mjs': 'application/javascript',
        '.css': 'text/css',
        '.html': 'text/html',
        '.json': 'application/json',
        '.svg': 'image/svg+xml',
    })

    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), CypherHTTPHandler) as httpd:
        print("=" * 60)
        print(f"  [CYPHER OS] Autonomous System Agent HUD Online")
        print(f"  Local UI URL:  http://localhost:{PORT}")
        print(f"  FastAPI Link:  {BACKEND_URL}")
        print("=" * 60)
        print("Press Ctrl+C to terminate server.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[CYPHER OS] Shutting down server gracefully...")
            httpd.shutdown()

if __name__ == '__main__':
    run_server()
