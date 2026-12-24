// src/ から dist/ を作り、docs/ (GitHub Pages) にも同じものを置く
//   npm run build          … 作り直す
//   npm run build -- --check … dist/ と docs/ が src/ と一致しているかだけ確かめる（CI 用）
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { minify } from 'terser';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const read = (p) => readFileSync(join(root, p), 'utf8');
const pkg = JSON.parse(read('package.json'));
const src = read('src/warekiinput.js');

// 版番号のずれを防ぐ
const inCode = /var VERSION = '([^']+)'/.exec(src)?.[1];
const inHeader = /WarekiInput v(\S+)/.exec(src)?.[1];
if (inCode !== pkg.version || inHeader !== pkg.version) {
  console.error(`版番号が一致しません: package.json=${pkg.version} VERSION=${inCode} 見出し=${inHeader}`);
  process.exit(1);
}

const min = await minify(src, {
  compress: { passes: 2 },
  mangle: true,
  // 圧縮版は短い表示にする。全文は LICENSE と dist/warekiinput.js にある
  format: { comments: false, preamble: `/*! WarekiInput v${pkg.version} | (c) 2026 monou-jp (https://monou.jp) | BSD-3-Clause | https://github.com/monou-jp/warekiinput */` },
});

// css: false で使う人向けに、埋め込みと同じ CSS をファイルでも出す
const css = createRequire(import.meta.url)(join(root, 'src/warekiinput.js')).css;
const cssFile = `/*! WarekiInput v${pkg.version} | BSD-3-Clause | WAREKIINPUT_CONFIG = { css: false } のときに読み込んでください */\n` +
  css.replace(/}/g, '}\n');

const outputs = {
  'dist/warekiinput.js': src,
  'dist/warekiinput.min.js': min.code + '\n',
  'dist/warekiinput.css': cssFile,
  'dist/warekiinput.d.ts': read('src/warekiinput.d.ts'),
  'docs/warekiinput.js': src,
  'docs/warekiinput.min.js': min.code + '\n',
};

let stale = [];
for (const [path, body] of Object.entries(outputs)) {
  const full = join(root, path);
  const same = existsSync(full) && readFileSync(full, 'utf8') === body;
  if (check) { if (!same) stale.push(path); continue; }
  mkdirSync(dirname(full), { recursive: true });
  if (!same) writeFileSync(full, body);
  console.log(`${same ? '  ' : '✔ '}${path} (${Buffer.byteLength(body)} bytes)`);
}
if (check && stale.length) {
  console.error('次のファイルが src/ と一致しません。npm run build を実行してください:\n  ' + stale.join('\n  '));
  process.exit(1);
}
if (check) console.log('dist/ と docs/ は最新です');
else {
  const { createHash } = await import('node:crypto');
  const sri = 'sha384-' + createHash('sha384').update(min.code + '\n').digest('base64');
  console.log(`\nSRI (dist/warekiinput.min.js): ${sri}`);
}
