# 夜更かし神社の社務所 おみくじ（静的HTML版）

YouTubeチャンネル「夜更かし神社の社務所」
（https://youtube.com/@yofukashi-jinja ）をテーマにしたおみくじアプリの、
サーバー不要の静的HTML版です。GitHub Pages などの静的ホスティングに
そのまま置いて公開できます。

## 配置

公開するルート（GitHub Pages なら公開対象フォルダの直下）に、
次の3点を同じ階層に置いてください。

```
index.html
assets/
  app.js
  app.css
  night-shrine.webp
videos.json   ← このzipには含まれていません（別途用意・自動更新されるもの）
```

- `index.html`、`assets/`、`videos.json` は必ず同じルートに置きます。
- 参照はすべて相対パス（`./assets/...`、`./videos.json`）なので、
  `https://<user>.github.io/<repo>/` のようなサブパス公開でも動きます。
- **`videos.json` はこのzipに含まれていません。** 動画一覧は自動更新の
  仕組みが別途維持する前提のため、HTML側の差し替えで上書きしないよう
  除外しています。更新時は `index.html` と `assets/` だけを差し替えて
  ください。
- `index.html` をファイルとして直接開く（`file://`）と、ブラウザの制限で
  `videos.json` を読み込めない場合があります。その場合もおみくじ自体は
  引けますが、おすすめ回はチャンネルリンク表示になります。動作確認は
  静的ホスティングかローカルサーバー経由で行ってください。

## videos.json の形

ページを開くたびに `./videos.json` を読み込みます。想定する形は次の通りです。

```json
{
  "channel": {
    "name": "夜更かし神社の社務所",
    "handle": "@yofukashi-jinja",
    "url": "https://youtube.com/@yofukashi-jinja"
  },
  "updatedAt": "2026-12-24T00:00:00+09:00",
  "videos": [
    { "position": 0, "title": "動画タイトル", "videoId": "xxxxxxxxxxx" }
  ]
}
```

- `videos` は新しい順（`position` の小さい順）に並べてください。
  おすすめ回は、選んだ願い事と引いた籤のランクに合うキーワードを
  タイトルに含む動画から選ばれます（タイトルに `AI Summarization` を
  含むものは除外されます）。
- 動画IDのキー名は `videoId` のほか `video_id`、`id` でも受け付けます。
- `updatedAt` があると、フッターに「動画一覧の最終更新」が表示されます。
- 読み込みに失敗した場合や動画が0件の場合は、おすすめ回の代わりに
  チャンネルへのリンクが表示されます。おみくじ自体は通常通り引けます。
- おすすめ回は `youtube-nocookie.com` の埋め込みプレーヤーで表示され、
  「YouTubeで観る」リンクも併記されます。

## 引いたおみくじの記録（御神籤帖）について

- 記録は各閲覧者のブラウザの **localStorage**
  （キー: `yofukashi-omikuji-history`、最大100件）にのみ保存されます。
  サーバーへ送信されることはありません。
- 記録はブラウザごと・オリジン（ドメイン）ごとに別々です。別の端末や
  ブラウザ、別のURLで開いても引き継がれません。ブラウザのサイトデータを
  消すと記録も消えます。

## source/ について（保守用）

`source/` には、この静的版の元になったクライアントソース
（React + TypeScript + Tailwind CSS v4）を同梱しています。

- `source/src/App.tsx` — 画面と抽選・おすすめ回・履歴のロジック
- `source/src/fortunes.ts` — 御神籤の文面（神託・項目別運勢・ラッキー要素）
- `source/src/theme.css` — 夜の社務所の配色とアニメーション
- `source/src/main.tsx`、`source/index.html` — エントリーポイント
- `source/build.mjs`、`source/package.json` — 再ビルド用

再ビルドする場合は Bun が必要です。

```sh
cd source
bun install
bun build.mjs   # ../assets/app.js と ../assets/app.css を生成します
```

`assets/night-shrine.webp`（ヒーロー画像）は再ビルドでは上書きされません。
文面や見た目を変えたら、`index.html` と `assets/` を差し替えてください
（`videos.json` はそのまま残します）。
