# 開発に参加する

不具合の報告・提案・プルリクエストを歓迎します。

## 不具合の報告

[Issues](https://github.com/monou-jp/warekiinput/issues/new/choose) から報告してください。次の情報があると助かります。

- 入力した文字（例: `S64.1.8`）と、期待した結果・実際の結果
- 指定した `data-` 属性
- ブラウザと版

セキュリティに関わる問題は Issues に書かず、[SECURITY.md](SECURITY.md) の方法で連絡してください。

## 開発の始め方

Node.js 22 以降が必要です。

```sh
git clone https://github.com/monou-jp/warekiinput.git
cd warekiinput
npm install
npm test
npm run serve   # http://127.0.0.1:8080/examples/
```

## 変更するときの約束

- 編集するのは **`src/`** です。`dist/` と `docs/warekiinput*.js` は `npm run build` で作るので、直接編集しないでください。
- 変更したら `npm run build` を実行し、`dist/` の変更も一緒にコミットしてください（CI で一致を確認します）。
- 新しい書き方の読み取りや不具合の修正には、`test/` にテストを足してください。
- 依存ライブラリは増やさない方針です（開発用の `devDependencies` を除く）。
- 古いブラウザでも読み込めるよう、`src/warekiinput.js` は ES5 の書き方にそろえています。
- 画面に出す文字は `textContent` で入れ、`innerHTML` は使わないでください。
- 送信前に `npm run check` が通ることを確かめてください。

## 公開の手順（管理者向け）

1. `package.json` の `version`、`src/warekiinput.js` の見出しと `VERSION` をそろえて上げる
2. `npm run build` を実行し、表示された SRI の値で README の CDN の例を更新する
3. README・docs の CDN の URL の版を更新する
4. `CHANGELOG.md` を書く
5. `npm run check` を通してコミットし、`git tag vX.Y.Z` を付けて push する
6. タグを push すると、GitHub Actions がリリースを作り、`dist/` のファイルを添付する
