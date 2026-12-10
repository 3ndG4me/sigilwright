// A small preview server: node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
const root = new URL('..', import.meta.url).pathname, port = +process.argv[2] || 8137;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };
createServer((q, r) => {
  const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), file = join(root, p.endsWith('/') ? `${p}index.html` : p);
  let ok = file.startsWith(root) && !/\/\./.test(p); try { ok = ok && statSync(file).isFile(); } catch { ok = false; }
  if (!ok) { r.writeHead(404).end('Not found'); return; }
  r.writeHead(200, { 'content-type': TYPE[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); createReadStream(file).pipe(r);
}).listen(port, '127.0.0.1', () => console.log(`Sigilwright: http://127.0.0.1:${port}/`));
