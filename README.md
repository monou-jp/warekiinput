# WarekiInput

**和暦でも西暦でも打てる日付入力欄**

「R8.12.23」「S60/4/1」「19850401」のどれで打っても、同じ日付として受け取ります。サーバには 2026-12-23 の形で送るので、受け取る側の変更はいりません。

![読み取れたとき](docs/img/ok.png)

## こんなときに

- 生年月日を、和暦で打つ人と西暦で打つ人がいる
- 保険証や申請書の和暦を、そのまま打ち込みたい
- カレンダーで何十年も前までさかのぼるのが大変
- 「平成35年」と書かれた古い書類を扱う

## デモ・マニュアル

[https://monou-jp.github.io/warekiinput/](https://monou-jp.github.io/warekiinput/)

手元で確認する場合は、`docs/index.html` をブラウザで開いてください。

## 特徴

- 和暦・西暦・漢数字・全角・7桁コード（5081223）を読める
- 改元日の境目を確認し、昭和64年1月8日のような日付は正しい候補を出す
- 「平成35年」のような期間外の年は、エラーか換算かを選べる
- 「85/4/1」のようなあいまいな入力は、勝手に決めずに聞き返す
- 曜日・西暦と和暦・満年齢を、欄の下に表示
- カレンダーからも選べる。↑↓キーで1日ずつ動かせる
- 「今日」「昨日」も使える
- 依存ライブラリなし、1ファイル（圧縮版は約10KB）

## 使い方の流れ

![使い方の流れ](docs/img/flow.svg)

## 使い方

```html
<input name="birth" data-warekiinput data-age data-max="today" value="1985-04-01">

<script src="warekiinput.js" defer></script>
<!-- 送信される値: birth=1985-04-01 -->
```

圧縮版を使う場合は、`warekiinput.min.js` に読み替えてください。

CDN から読み込む場合:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/warekiinput@1.0.0/warekiinput.min.js" defer></script>
```

## 画面の例

### 存在しない日付のとき

![存在しない日付のとき](docs/img/error.png)

## 指定できる項目

| 指定 | 既定値 | 内容 |
|---|---|---|
| `data-format` | `wareki` | 欄での表示。`wareki`（令和8年12月23日） `short`（R8.12.23） `slash` `kanji` `iso` `code` |
| `data-submit` | `iso` | 送信する形。上と同じものを選べる |
| `data-min` / `data-max` | なし | `2026-01-01` の形か `today` |
| `data-overflow` | `suggest` | `convert`: 平成35年などを、そのまま正しい年に換算する |
| `data-no-year` | `error` | `current`: 月日だけの入力を今年とみなす |
| `data-age` | `false` | 満年齢を出す |
| `data-picker` / `data-hint` | `true` | `false` でカレンダーのボタン・補足を出さない |

## JavaScript から使う

```js
WarekiInput.parse('S60.4.1');              // { ok: true, iso: '1985-04-01', era: '昭和' }
WarekiInput.parse('S64.1.8');              // { ok: false, code: 'era-range', suggestion: '1989-01-08', ... }
WarekiInput.format('2026-12-23', 'short'); // 'R8.12.23'
WarekiInput.age('1985-04-01');             // 満年齢

input.addEventListener('warekiinput:change', e => console.log(e.detail.iso));
WarekiInput.mount(input).setValue('2026-12-23');
```

7桁コードの先頭は、1=明治、2=大正、3=昭和、4=平成、5=令和です。

## 注意点

- 元の `name` は隠し項目に移します。JavaScriptから値を取るときは、`warekiinput:change` か `FormData` を使ってください。
- **1873年（明治6年）1月1日より前には対応していません。** 旧暦のため、月日をそのまま西暦にできないためです。
- 改元の当日は、明治45年7月30日と大正元年7月30日のように、両方の書き方を受け付けます。
- 満年齢は誕生日の当日に加算します。法律上の年齢計算（前日の終わりに加算）が必要な手続きでは、別に確認してください。
- サーバ側でも日付のチェックを行ってください。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## テスト

```
npm test
```

Node.js 18 以降で動きます。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
