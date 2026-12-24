// 手元で動きを確かめるための簡単なサーバ（依存なし）
//   npm run serve            → http://127.0.0.1:8080/examples/
//   PORT=3000 npm run serve
// 自分のパソコンの中だけで使うものです。公開サーバとしては使わないでください。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json',
  '.ts': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
const allowed = ['docs', 'dist', 'examples', 'src'];

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  // フォームの送信先: 受け取った値をそのまま見せる（サーバ側の受け取り方の確認用）
  if (url.pathname === '/echo') {
    const show = (body) => {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(Object.fromEntries(new URLSearchParams(body)), null, 2));
    };
    if (req.method === 'POST') { let b = ''; req.on('data', (c) => { b += c; if (b.length > 1e5) req.destroy(); }); req.on('end', () => show(b)); return; }
    return show(url.search.slice(1));
  }
  if (url.pathname === '/') { res.writeHead(302, { Location: '/examples/' }); return res.end(); }

  let path;
  try { path = normalize(join(root, decodeURIComponent(url.pathname))); } catch { res.writeHead(400); return res.end(); }
  // 決めたフォルダの外は見せない
  if (!allowed.some((d) => path === join(root, d) || path.startsWith(join(root, d) + sep))) { res.writeHead(404); return res.end('Not Found'); }
  try {
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not Found'); }
}).listen(port, '127.0.0.1', () => {
  console.log(`サンプル:       http://127.0.0.1:${port}/examples/`);
  console.log(`紹介ページ:     http://127.0.0.1:${port}/docs/`);
  console.log('止めるときは Ctrl+C');
});
