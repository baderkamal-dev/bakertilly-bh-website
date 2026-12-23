import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
const dir = join(import.meta.dirname, '..', 'dist'), port = process.env.PORT || 4173;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };
createServer(async (q, r) => {
  let p = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  if (p.endsWith(sep)) p += 'index.html';
  try { const b = await readFile(p); r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(b); }
  catch { r.writeHead(404, { 'content-type': types['.html'] }).end(await readFile(join(dir, '404.html'))); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
