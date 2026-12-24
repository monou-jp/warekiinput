# 変更履歴

この形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) にならい、版番号は [Semantic Versioning](https://semver.org/lang/ja/) に従います。

## [1.1.0] - 2026-12-24

### 追加
- `data-min` / `data-max` に今日からの相対指定（`today-18y` `today+30d` `today-6m`）を追加
- `data-age="legal"`: 法律上の年齢（誕生日の前日に加算）を表示
- `WarekiInput.parts()` `WarekiInput.weekday()` `WarekiInput.resolveDate()` を追加
- 入力欄に `getValue()` `setOptions()` `destroy()` を追加
- `warekiinput:change` の `detail.value` に送信される値を追加
- `WAREKIINPUT_CONFIG` に `css: false`（CSS を埋め込まない）・`nonce`（CSP 対応）・`pickerLabel` を追加
- 配布物に `dist/warekiinput.css` と TypeScript 型定義 `dist/warekiinput.d.ts` を追加
- 色を CSS 変数（`--warekiinput-border` など）で変えられるようにした
- 漢数字の「千」「零」、「(水曜日)」のような曜日の書き方、「おととい」「あす」「あさって」を読めるようにした
- サンプル（`examples/`）、確認用サーバ（`npm run serve`）、jsdom による入力欄のテスト、GitHub Actions の CI

### 変更
- ファイルの配置を変更: ソースは `src/`、配布物は `dist/` に置く。CDN の URL は `…/dist/warekiinput.min.js` になる
- 6桁の数字だけの入力（`850401` など）を「あいまい」として聞き返すようにした（これまでは「読み取れません」）
- `type="date"` などの欄に付けたとき、文字の欄に切り替えるようにした

### 修正
- `disabled` / `readonly` / `form` を後から切り替えても、隠し項目とカレンダーボタンに反映されなかった
- カレンダーの選べる範囲が、ページを開いた日の `today` のまま変わらなかった
- `WarekiInput.format()` が `2026-02-30` のような存在しない日付でも文字列を返していた
- `WAREKIINPUT_CONFIG` の `__proto__` などのキーを取り込まないようにした
- 極端に長い入力（64文字超）は解析せずに「読み取れません」とするようにした
- ES モジュールの環境などで `this` が無いときに読み込みで失敗することがあった

## [1.0.0] - 2026-12-23

- 最初の公開

[1.1.0]: https://github.com/monou-jp/warekiinput/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/monou-jp/warekiinput/releases/tag/v1.0.0
