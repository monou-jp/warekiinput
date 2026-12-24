# WarekiInput

**和暦でも西暦でも打てる日付入力欄**

[![CI](https://github.com/monou-jp/warekiinput/actions/workflows/ci.yml/badge.svg)](https://github.com/monou-jp/warekiinput/actions/workflows/ci.yml)
[![License: BSD-3-Clause](https://img.shields.io/badge/license-BSD--3--Clause-blue.svg)](LICENSE)

「R8.12.23」「S60/4/1」「19850401」のどれで打っても、同じ日付として受け取ります。
サーバには `2026-12-23` の形で送るので、受け取る側の変更はいりません。

![いろいろな書き方の入力が、すべて 2026-12-23 として送信される](docs/img/converge.svg)

- 紹介ページ・デモ: **https://monou-jp.github.io/warekiinput/**
- 依存ライブラリなし / 1ファイル（圧縮版 約13KB・gzip 約6KB）/ TypeScript 型定義つき

## 目次

- [こんなときに](#こんなときに)
- [画面の例](#画面の例)
- [すぐに試す](#すぐに試す)
- [導入のしかた](#導入のしかた)
- [指定できる項目](#指定できる項目)
- [JavaScript から使う](#javascript-から使う)
- [見た目の変更・CSP](#見た目の変更csp)
- [注意点](#注意点)
- [開発](#開発)
- [ライセンス](#ライセンス)

## こんなときに

- 生年月日を、和暦で打つ人と西暦で打つ人がいる
- 保険証や申請書の和暦を、そのまま打ち込みたい
- カレンダーで何十年も前までさかのぼるのが大変
- 「昭和64年1月8日」のような改元の境目の誤りを防ぎたい
- 「平成35年」と書かれた古い書類を扱う

## 画面の例

| 読み取れたとき | 改元の境目を越えたとき |
|---|---|
| ![昭和60年4月1日と表示され、下に西暦・曜日・満年齢が出ている](docs/img/screens/ok.png) | ![昭和64年1月8日は期間外と表示され、直すボタンがある](docs/img/screens/era-range.png) |
| **あいまいなとき** | **平成35年を換算**（`data-overflow="convert"`） |
| ![85/4/1 と入力すると、元号か西暦4桁を求める案内が出る](docs/img/screens/ambiguous.png) | ![平成35年3月31日が R5.3.31 に換算されている](docs/img/screens/convert.png) |

## すぐに試す

ブラウザで[紹介ページ](https://monou-jp.github.io/warekiinput/#demo)を開くと、その場で試せます。

手元で動かす場合（Node.js 22 以降）:

```sh
git clone https://github.com/monou-jp/warekiinput.git
cd warekiinput
npm install
npm run serve
```

`http://127.0.0.1:8080/examples/` にサンプルが開きます。フォームを送信すると、サーバが受け取った値をそのまま表示します。
ポートを変えるときは `PORT=3000 npm run serve`（Windows の PowerShell では `$env:PORT=3000; npm run serve`）。

`npm` を使わずに見るだけなら、`examples/basic.html` をブラウザで直接開いても動きます。

## 導入のしかた

### 1. ファイルを置く

[`dist/warekiinput.min.js`](dist/warekiinput.min.js) をダウンロードして、サイトの中に置きます（[Releases](https://github.com/monou-jp/warekiinput/releases) からも取得できます）。

### 2. 読み込んで、印を付ける

```html
<form action="/register" method="post">
  <label for="birth">生年月日</label>
  <input id="birth" name="birth" data-warekiinput data-age data-max="today" required>
  <button>送信</button>
</form>

<script src="/js/warekiinput.min.js" defer></script>
```

### 3. 送信された値を受け取る

サーバには `birth=1985-04-01` のように届きます。いつもどおり日付として受け取ってください。

### CDN

ファイルを置かずに jsDelivr から読み込むこともできます。版を固定し、`integrity` を付けて使ってください。

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/warekiinput@v1.1.0/dist/warekiinput.min.js"
        integrity="sha384-gWB+SV2WrLEWMAAZpllnLUvnlxrzHrKnJFWz5a4LtAmTfgJctwk0Mwldw+u7Vtiy"
        crossorigin="anonymous" defer></script>
```

業務システムや、外部に接続できない環境では、ファイルを置く方法を使ってください。

### npm（GitHub から）

```sh
npm install github:monou-jp/warekiinput#v1.1.0
```

```js
import WarekiInput from 'warekiinput';
WarekiInput.parse('R8.12.23').iso; // '2026-12-23'
```

## 読み取れる書き方

| 書き方 | 例 |
|---|---|
| 元号のローマ字 | `R8.12.23` `h1/1/8` `S60-4-1` `R081223` |
| 元号の漢字 | `令和8年12月23日` `平31.4.30` `令和元年5月1日` |
| 漢数字 | `令和八年十二月二十三日` `二〇二六年一二月二三日` `二千二十六年十二月二十三日` |
| 全角・空白入り | `Ｒ８．１２．２３` ` R8. 12. 23 ` |
| 西暦 | `2026-12-23` `2026/12/23` `2026年12月23日` `20261223` `2026/12/23(水)` |
| 7桁コード | `5081223`（先頭 1=明治 2=大正 3=昭和 4=平成 5=令和） |
| ことば | `今日` `本日` `昨日` `一昨日` `明日` `明後日`（ひらがなも可） |

あいまいな入力（`85/4/1`、`850401`）は勝手に決めず、元号か西暦4桁を付けるよう聞き返します。

## 指定できる項目

| 指定 | 既定値 | 内容 |
|---|---|---|
| `data-format` | `wareki` | 欄での表示。`wareki`（令和8年12月23日） `short`（R8.12.23） `slash`（2026/12/23） `kanji`（2026年12月23日） `iso`（2026-12-23） `code`（5081223） |
| `data-submit` | `iso` | 送信する値の形。上と同じものを選べる |
| `data-min` / `data-max` | なし | `2026-01-01` の形、`today`、または今日からの相対 `today-18y` `today+30d` `today-6m` |
| `data-overflow` | `suggest` | `convert`: 平成35年などを、そのまま正しい年に換算する |
| `data-no-year` | `error` | `current`: 月日だけの入力を今年とみなす |
| `data-age` | 出さない | 付けると満年齢を出す。`legal` で法律上の年齢（誕生日の前日に加算） |
| `data-picker` | `true` | `false` でカレンダーのボタンを出さない |
| `data-hint` | `true` | `false` で欄の下の補足を出さない |

ページ全体の既定値は、読み込む前に `window.WAREKIINPUT_CONFIG` で変えられます。

```html
<script>
  window.WAREKIINPUT_CONFIG = {
    format: 'short',    // 上の表の項目（キャメルケース: noYear など）
    autoInit: false,    // 自動で取り付けない（WarekiInput.init() を自分で呼ぶ）
    css: false,         // CSS を埋め込まない（dist/warekiinput.css を読み込む）
    nonce: '...',       // CSP の nonce
    pickerLabel: '📅'   // カレンダーボタンの文字
  };
</script>
```

## JavaScript から使う

```js
WarekiInput.parse('S60.4.1');              // { ok: true, iso: '1985-04-01', era: '昭和' }
WarekiInput.parse('S64.1.8');              // { ok: false, code: 'era-range', suggestion: '1989-01-08', message: '…' }
WarekiInput.parse('2008-12-24', { max: 'today-18y' });

WarekiInput.format('2026-12-23', 'short'); // 'R8.12.23'
WarekiInput.parts('2026-12-23');           // { era: '令和', key: 'R', year: 8, westernYear: 2026, month: 12, day: 23, weekday: '水' }
WarekiInput.age('1985-04-01');             // 満年齢
WarekiInput.age('2000-04-01', '2026-03-31', true); // 法律上の年齢 → 26
WarekiInput.resolveDate('today-18y');      // 18年前の今日（ISO 形式）

const field = WarekiInput.mount(input, { format: 'short' });
field.setValue('今日');
field.getValue();                          // '2026-12-23'
field.setOptions({ max: 'today' });
field.destroy();                           // 元の <input> に戻す

input.addEventListener('warekiinput:change', (e) => {
  console.log(e.detail.iso, e.detail.value, e.detail.result);
});
```

`parse` が失敗したときの `code`:

| code | 内容 |
|---|---|
| `empty` | 空 |
| `format` | 日付として読み取れない |
| `ambiguous` | 元号がなく、年が2桁などで決められない |
| `no-year` | 月日だけで年がない |
| `not-exist` | 2月30日など、存在しない日付 |
| `era-range` | 元号の期間外（`suggestion` に正しい候補） |
| `too-old` | 1873年1月1日より前 |
| `min` / `max` | 範囲外 |

型定義は [`dist/warekiinput.d.ts`](dist/warekiinput.d.ts) にあります。

## 見た目の変更・CSP

色は CSS 変数で変えられます。

```css
:root {
  --warekiinput-border: #8a95a3;
  --warekiinput-btn-bg: #fff;
  --warekiinput-btn-color: #1c2733;
  --warekiinput-hint: #44515f;
  --warekiinput-error: #b3261e;
}
```

Content-Security-Policy で `style-src` を制限しているページでは、`WAREKIINPUT_CONFIG = { css: false }` にして [`dist/warekiinput.css`](dist/warekiinput.css) を読み込むか、`nonce` を指定してください（[サンプル](examples/csp.html)）。

## 注意点

- 元の `name` は隠し項目（`type="hidden"`）に移します。JavaScript から値を取るときは、`warekiinput:change` か `FormData` を使ってください。
- `type="date"` の欄に付けると、和暦を打てるよう文字の欄に切り替えます（`destroy()` で戻ります）。
- **1873年（明治6年）1月1日より前には対応していません。** 旧暦のため、月日をそのまま西暦にできないためです。
- 改元の当日は、明治45年7月30日と大正元年7月30日のように、両方の書き方を受け付けます。
- 「今日」は日本時間で判断します。
- 満年齢は既定では誕生日の当日に加算します。法律上の年齢が必要なときは `data-age="legal"` を使ってください。
- 入力した内容を外部に送ることはありません。すべてブラウザの中で処理します。
- **サーバ側でも必ず日付のチェックを行ってください。** ブラウザ側のチェックは利用者の手助けのためのものです。

### 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
自動テストは Node.js（jsdom）で、画面の確認は Chromium 系ブラウザで行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## 開発

```sh
npm install
npm test          # テスト（解析処理 + jsdom での入力欄の動き）
npm run build     # src/ から dist/ と docs/ を作る
npm run check     # dist/ が src/ と一致しているか + テスト（CI と同じ）
npm run serve     # サンプルを http://127.0.0.1:8080/ で開く
```

### ファイルの配置

```
src/            元のソース（ここを編集する）
  warekiinput.js
  warekiinput.d.ts
dist/           配布用（npm run build で作る。直接編集しない）
  warekiinput.js / warekiinput.min.js / warekiinput.css / warekiinput.d.ts
docs/           GitHub Pages の紹介ページ（docs/warekiinput*.js は build で作る）
examples/       手元で試すためのサンプル
scripts/        build.mjs（ビルド） / serve.mjs（確認用サーバ）
test/           parse.test.js / dom.test.js
```

不具合の報告や提案は [Issues](https://github.com/monou-jp/warekiinput/issues) へ。詳しくは [CONTRIBUTING.md](CONTRIBUTING.md) を、セキュリティの問題は [SECURITY.md](SECURITY.md) をご覧ください。
変更の履歴は [CHANGELOG.md](CHANGELOG.md) にあります。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)

紹介ページのヘッダー写真: [Kelly Sikkema](https://unsplash.com/@kellysikkema) / [Unsplash](https://unsplash.com/photos/tax-forms-and-coffee-on-desk-8DEDp6S93Po)（Unsplash License）
