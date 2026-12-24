// 入力欄としての動き（jsdom で確認）
const test = require('node:test'), assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const SRC = readFileSync(join(__dirname, '../src/warekiinput.js'), 'utf8');

function page(body, config) {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body>' + body + '</body></html>', { runScripts: 'outside-only' });
  const w = dom.window;
  if (config) w.WAREKIINPUT_CONFIG = config;
  w.eval(SRC);
  return { w, d: w.document, data: (f) => Object.fromEntries(new w.FormData(f)) };
}
const type = (w, input, v) => { input.value = v; input.dispatchEvent(new w.Event('input', { bubbles: true })); };
const leave = (w, input) => input.dispatchEvent(new w.Event('blur'));

test('取り付けると隠し項目に ISO 形式で入り、表示は和暦になる', () => {
  const { w, d, data } = page('<form><input id="b" name="birth" data-warekiinput value="19850401"></form>');
  const b = d.getElementById('b');
  assert.equal(b.value, '昭和60年4月1日');
  assert.equal(b.hasAttribute('name'), false);
  assert.deepEqual(data(d.forms[0]), { birth: '1985-04-01' });
  assert.match(d.querySelector('.warekiinput-hint').textContent, /1985年4月1日（月）/);
  assert.ok(d.getElementById('warekiinput-css'));
  assert.equal(w.WarekiInput.mount(b), w.WarekiInput.mount(b), '二重に取り付けない');
});

test('入力中は書き換えず、欄を離れたら整える。誤りは離れてから出す', () => {
  const { w, d } = page('<input id="b" name="x" data-warekiinput>');
  const b = d.getElementById('b'), hint = d.querySelector('.warekiinput-hint');
  type(w, b, 'R8.12');
  assert.equal(b.value, 'R8.12'); assert.equal(hint.textContent, ''); assert.equal(b.getAttribute('aria-invalid'), null);
  leave(w, b);
  assert.equal(b.getAttribute('aria-invalid'), 'true'); assert.equal(hint.dataset.state, 'error'); assert.notEqual(b.validationMessage, '');
  type(w, b, 'R8.12.23'); leave(w, b);
  assert.equal(b.value, '令和8年12月23日'); assert.equal(b.getAttribute('aria-invalid'), null); assert.equal(b.validationMessage, '');
});

test('改元をまたぐ日付には「直す」ボタンが出て、押すと直る', () => {
  const { w, d } = page('<input id="b" data-warekiinput value="S64.1.8">');
  const btn = d.querySelector('.warekiinput-hint button');
  assert.ok(btn); assert.match(btn.getAttribute('aria-label'), /平成元年1月8日/);
  btn.click();
  assert.equal(d.getElementById('b').value, '平成元年1月8日');
});

test('ユーザーの入力は textContent で出し、HTML として解釈しない', () => {
  const { w, d } = page('<input id="b" data-warekiinput>');
  const b = d.getElementById('b');
  type(w, b, 'R<img src=x onerror=alert(1)>'); leave(w, b);
  assert.equal(d.querySelector('.warekiinput-hint img'), null);
});

test('warekiinput:change は値が変わったときだけ出る', () => {
  const { w, d } = page('<input id="b" data-warekiinput data-submit="code">');
  const b = d.getElementById('b'), got = [];
  b.addEventListener('warekiinput:change', (e) => got.push(e.detail));
  type(w, b, 'R8.12.23'); leave(w, b); leave(w, b);
  assert.equal(got.length, 1); assert.equal(got[0].iso, '2026-12-23'); assert.equal(got[0].value, '5081223');
});

test('↑↓キーで1日ずつ動き、範囲外には動かない', () => {
  const { w, d } = page('<input id="b" data-warekiinput data-format="iso" data-max="2026-12-24" value="2026-12-23">');
  const b = d.getElementById('b'), key = (k) => b.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, cancelable: true }));
  key('ArrowUp'); assert.equal(b.value, '2026-12-24');
  key('ArrowUp'); assert.equal(b.value, '2026-12-24');
  key('ArrowDown'); key('ArrowDown'); assert.equal(b.value, '2026-12-22');
});

test('disabled を後から切り替えると、隠し項目とボタンも合わせる', async () => {
  const { w, d, data } = page('<form><input id="b" name="x" data-warekiinput value="2026-12-23"></form>');
  const b = d.getElementById('b');
  b.disabled = true;
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(d.querySelector('.warekiinput-btn').disabled, true);
  assert.deepEqual(data(d.forms[0]), {});
  b.disabled = false; b.readOnly = true;
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(d.querySelector('.warekiinput-btn').disabled, true);
  assert.deepEqual(data(d.forms[0]), { x: '2026-12-23' });
});

test('form 属性・type="date"・data-picker/hint="false"', () => {
  const { d } = page('<form id="f"></form><input id="b" type="date" name="x" form="f" data-warekiinput data-picker="false" data-hint="false" value="2026-12-23">');
  const b = d.getElementById('b');
  assert.equal(b.type, 'text');
  assert.equal(d.querySelector('.warekiinput-btn'), null); assert.equal(d.querySelector('.warekiinput-hint'), null);
  assert.equal(d.querySelector('input[type=hidden]').getAttribute('form'), 'f');
  assert.equal(d.getElementById('f').elements.namedItem('x').value, '2026-12-23');
});

test('destroy で元に戻る', () => {
  const { w, d } = page('<form><input id="b" type="date" name="x" aria-describedby="note" data-warekiinput value="2026-12-23"></form>');
  const b = d.getElementById('b'), f = w.WarekiInput.mount(b);
  assert.equal(f.getValue(), '2026-12-23');
  f.destroy();
  assert.equal(d.querySelector('.warekiinput'), null);
  assert.equal(b.getAttribute('name'), 'x'); assert.equal(b.getAttribute('type'), 'date'); assert.equal(b.getAttribute('aria-describedby'), 'note');
  assert.equal(b.value, '2026-12-23'); assert.equal(b.parentNode, d.forms[0]); assert.equal(b.__warekiinput, undefined);
  assert.notEqual(w.WarekiInput.mount(b), f, '取り付け直せる');
});

test('フォームのリセットで最初の値に戻る', async () => {
  const { w, d, data } = page('<form><input id="b" name="x" data-warekiinput value="R8.12.23"></form>');
  const b = d.getElementById('b');
  type(w, b, 'R1.5.1'); leave(w, b);
  d.forms[0].reset();
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(data(d.forms[0]), { x: '2026-12-23' });
});

test('後から追加した欄にも自動で取り付ける', async () => {
  const { w, d } = page('<div id="box"></div>');
  d.getElementById('box').innerHTML = '<input id="n" data-warekiinput value="H1.1.8">';
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(d.getElementById('n').value, '平成元年1月8日');
});

test('設定: autoInit / css / nonce / 法律上の年齢 / setOptions', () => {
  let p = page('<input id="b" data-warekiinput value="R8.12.23">', { autoInit: false });
  assert.equal(p.d.getElementById('b').value, 'R8.12.23');
  p = page('<input id="b" data-warekiinput>', { css: false });
  assert.equal(p.d.getElementById('warekiinput-css'), null);
  p = page('<input id="b" data-warekiinput>', { nonce: 'abc123' });
  assert.equal(p.d.getElementById('warekiinput-css').getAttribute('nonce'), 'abc123');
  p = page('<input id="b" data-warekiinput data-age="legal" value="2000-01-01">');
  assert.match(p.d.querySelector('.warekiinput-hint').textContent, /満\d+歳/);
  const f = p.w.WarekiInput.mount(p.d.getElementById('b'));
  f.setOptions({ format: 'short' });
  assert.equal(p.d.getElementById('b').value, 'H12.1.1');
});
