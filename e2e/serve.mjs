// dist を GitHub Pages と同じ「サブディレクトリ配下」(/netatlas/) で配信するテスト用の静的サーバー。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const base = '/netatlas/';

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith(base)) { res.writeHead(404).end('Not Found'); return; }
  let rel = normalize(decodeURIComponent(url.pathname.slice(base.length))) || 'index.html';
  if (rel === '.' || rel.endsWith('/')) rel = 'index.html';
  if (rel.startsWith('..')) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(join(root, rel));
    res.writeHead(200, { 'Content-Type': types[extname(rel)] ?? 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end('Not Found'); }
}).listen(4173, () => console.log('http://localhost:4173/netatlas/'));
