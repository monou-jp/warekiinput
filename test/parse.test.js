const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../src/warekiinput.js');
const iso = (s, o) => W.parse(s, o).iso, code = (s, o) => W.parse(s, o).code;

test('いろいろな書き方を読む', () => {
  for (const s of ['R8.12.23', 'r8/12/23', '令和8年12月23日', '令8-12-23', 'Ｒ８．１２．２３', 'R081223', '5081223', '20261223', '2026-12-23', '2026年12月23日(水)', '令和八年十二月二十三日', '二〇二六年一二月二三日', ' R8. 12. 23 ']) assert.equal(iso(s), '2026-12-23', s);
  assert.equal(iso('S60/4/1'), '1985-04-01'); assert.equal(iso('3600401'), '1985-04-01'); assert.equal(iso('令和元年5月1日'), '2019-05-01'); assert.equal(iso('R元.5.1'), '2019-05-01');
});
test('改元日の境目', () => {
  assert.equal(iso('S64.1.7'), '1989-01-07'); assert.equal(iso('H1.1.8'), '1989-01-08'); assert.equal(iso('H31.4.30'), '2019-04-30');
  assert.equal(iso('M45.7.30'), '1912-07-30'); assert.equal(iso('T1.7.30'), '1912-07-30'); assert.equal(iso('T15.12.25'), '1926-12-25'); assert.equal(iso('S1.12.25'), '1926-12-25');
  const r = W.parse('S64.1.8'); assert.equal(r.code, 'era-range'); assert.equal(r.suggestion, '1989-01-08'); assert.match(r.message, /平成元年1月8日/);
  assert.equal(code('R1.4.30'), 'era-range');
});
test('期間を過ぎた元号（平成35年など）', () => {
  assert.equal(code('H35.3.31'), 'era-range'); assert.equal(W.parse('H35.3.31').suggestion, '2023-03-31');
  assert.equal(iso('H35.3.31', { overflow: 'convert' }), '2023-03-31'); assert.equal(code('R1.4.30', { overflow: 'convert' }), 'era-range');
});
test('あいまい・誤りは勝手に決めない', () => {
  assert.equal(code('85/4/1'), 'ambiguous'); assert.equal(code('12/23'), 'no-year'); assert.equal(iso('12/23', { noYear: 'current', today: '2026-05-01' }), '2026-12-23');
  assert.equal(code('2026-02-29'), 'not-exist'); assert.equal(iso('2024-02-29'), '2024-02-29'); assert.equal(code('R0.1.1'), 'not-exist'); assert.equal(code('あ'), 'format'); assert.equal(code(''), 'empty'); assert.equal(code('M5.12.1'), 'too-old');
});
test('今日・昨日、範囲、書式、年齢', () => {
  assert.equal(iso('昨日', { today: '2026-01-01' }), '2025-12-31'); assert.equal(code('2026-12-24', { max: '2026-12-23' }), 'max'); assert.equal(code('2026-12-22', { min: '2026-12-23' }), 'min');
  const f = s => W.format('2019-05-01', s); assert.deepEqual([f('wareki'), f('short'), f('slash'), f('kanji'), f('code')], ['令和元年5月1日', 'R1.5.1', '2019/5/1', '2019年5月1日', '5010501']);
  assert.equal(W.age('2000-02-29', '2026-02-28'), 25); assert.equal(W.age('2000-02-29', '2026-03-01'), 26); assert.equal(W.age('1985-12-23', '2026-12-23'), 41);
});
test('全日付が往復で一致する（1873〜2050年）', () => {
  for (let t = Date.UTC(1873, 0, 1); t < Date.UTC(2050, 0, 1); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); for (const s of ['wareki', 'short', 'code', 'slash']) if (iso(W.format(d, s)) !== d) assert.fail(d + ' ' + s); }
});
test('漢数字（千・零）、曜日の書き方、長すぎる入力', () => {
  assert.equal(iso('二千二十六年十二月二十三日'), '2026-12-23'); assert.equal(iso('二〇二六年十二月二十三日'), '2026-12-23'); assert.equal(iso('平成三十一年四月三十日'), '2019-04-30');
  assert.equal(iso('2026/12/23(水曜日)'), '2026-12-23'); assert.equal(iso('2026/12/23（水曜）'), '2026-12-23');
  assert.equal(code('2'.repeat(100)), 'format'); assert.equal(code('R8.12.23' + ' '.repeat(80)), 'format');
  assert.equal(code('850401'), 'ambiguous'); assert.equal(code(null), 'empty'); assert.equal(code(undefined), 'empty'); assert.equal(iso(20261223), '2026-12-23');
});
test('相対日付（today±N）での範囲指定', () => {
  const T = '2026-12-23';
  assert.equal(W.resolveDate('today', T), T); assert.equal(W.resolveDate('today+7d', T), '2026-12-30'); assert.equal(W.resolveDate('today-18y', T), '2008-12-23');
  assert.equal(W.resolveDate('today-1m', '2026-03-31'), '2026-02-28'); assert.equal(W.resolveDate('today-18y', '2024-02-29'), '2006-02-28'); assert.equal(W.resolveDate('today+1m', '2026-12-15'), '2027-01-15');
  assert.equal(W.resolveDate('2026-02-30'), null); assert.equal(W.resolveDate('tomorrow'), null); assert.equal(W.resolveDate(''), null);
  assert.equal(code('2008-12-24', { max: 'today-18y', today: T }), 'max'); assert.equal(iso('2008-12-23', { max: 'today-18y', today: T }), '2008-12-23');
  assert.equal(code('2026-12-24', { max: 'today', today: T }), 'max'); assert.equal(iso('明日', { min: 'today', today: T }), '2026-12-24');
});
test('部品・曜日・法律上の年齢・不正な値', () => {
  assert.deepEqual(W.parts('2026-12-23'), { era: '令和', key: 'R', year: 8, westernYear: 2026, month: 12, day: 23, weekday: '水' });
  assert.equal(W.parts('1989-01-07').era, '昭和'); assert.equal(W.parts('2026-02-30'), null); assert.equal(W.weekday('2026-12-23'), '水');
  assert.equal(W.age('2000-04-01', '2026-03-31'), 25); assert.equal(W.age('2000-04-01', '2026-03-31', true), 26); assert.equal(W.age('2000-04-02', '2026-03-31', true), 25);
  assert.ok(Number.isNaN(W.age('x'))); assert.equal(W.format('2026-13-01', 'iso'), ''); assert.equal(W.format('2026-02-29'), ''); assert.equal(W.format(null), '');
});
test('設定の __proto__ で Object.prototype を汚さない', () => {
  W.parse('R8.12.23', JSON.parse('{"__proto__":{"polluted":1}}'));
  assert.equal({}.polluted, undefined);
});
test('圧縮版も同じ結果を返す', () => {
  const M = require('../dist/warekiinput.min.js');
  for (const s of ['R8.12.23', 'S64.1.8', '85/4/1', '令和元年5月1日', '二千二十六年十二月二十三日']) assert.deepEqual(M.parse(s), W.parse(s), s);
  assert.equal(M.version, require('../package.json').version);
});
