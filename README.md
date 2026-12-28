# 桃下村塾 ／ TOUKA SONJUKU 公式サイト

岡山から、社会を変革する人材を育てる学生団体「桃下村塾」の公式Webサイト一式です。

- **公開URL**: https://www.momoshita.jp
- **GitHub**: https://github.com/toukasonjuku/toukasonjuku-website
- **ホスティング**: Cloudflare Pages

---

## 1. これは何か

HTML / CSS / JavaScript だけで作られた、トップ＋詳細ページのマルチページ構成のサイトです（2026-10-06公開）。
React などのフレームワークや npm のパッケージは使っていません。全ページ共通のヘッダー・フッターを1か所で管理するため、Node.js の標準機能だけで書いた小さなビルドスクリプト（`build.js`）で、ページの部品を組み立てて `dist/` に完成品を出力します。Cloudflare Pages はこの `dist/` の中身を公開しています。

| URL | ページ |
|---|---|
| `/` | トップ（各ページの要約） |
| `/philosophy/` `/origin/` `/mvv/` | 理念・成り立ち・MVV |
| `/activities/` `/achievements/` | 活動内容・実績 |
| `/future/` | 今後の展望（OKAYAMA CHALLENGERS SUMMIT） |
| `/news/` `/news/<記事名>/` | お知らせ一覧・記事 |

---

## 2. ファイル構成

```
.
├── src/
│   ├── pages/            ← ページごとの本文。編集するのは基本ここ
│   │   ├── index.html         （トップ）
│   │   ├── philosophy/index.html など （詳細ページ）
│   │   └── news/<記事名>/index.html   （お知らせ記事）
│   ├── partials/         ← 全ページ共通の部品（head.html / header.html / footer.html）
│   ├── style.css         ← デザイン（色・文字サイズ・レイアウト）
│   └── script.js         ← メニュー開閉、スクロール時の動きなど
├── images/               ← 写真・ロゴ・図解（ページ別のフォルダに分けて入れる）
├── build.js              ← src/ を組み立てて dist/ に出力するスクリプト
├── dist/                 ← build.js の出力（自動生成・Gitには入れない）
├── qr/ / make_qr.py      ← サイトのQRコードと、その再生成スクリプト
├── favicon.png 他 / robots.txt / sitemap.xml
├── docs/                 ← 開発用のドキュメント（計画書・作業ログ等。公開されない）
└── index.html / style.css / script.js ← 旧1ページ版。今は使っていない（公開されない）
```

各ページのファイル先頭にある `<!--meta ... -->` の部分が、そのページの検索結果用のタイトル・説明文です。

---

## 3. ローカルで確認する方法

Node.js が必要です（追加のインストールは不要）。このフォルダで次を実行します。

```bash
node build.js                                   # dist/ にサイトを組み立てる
python3 -m http.server 5173 --directory dist    # 確認用のサーバーを起動
```

ブラウザで `http://localhost:5173/` を開くと、編集中のサイトが見られます。ファイルを直したら、もう一度 `node build.js` を実行してから再読み込みしてください。

---

## 4. 変更を本番サイトに反映する方法

追加・修正の頼み方と、人とAIの分担は [`docs/update-guide.md`](docs/update-guide.md)（追加事項の更新の仕方）にまとめています。

`main` ブランチの内容がそのまま本番になります。直接 `main` にpushせず、作業用のブランチからPRを出してマージする運用にしています。

1. 作業用のブランチを作って編集・コミットし、GitHubにpushする
2. Cloudflare Pages が、そのブランチのプレビューを作る（`https://<ブランチ名の / を - にしたもの>.toukasonjuku-website.pages.dev`。PRの画面の「Cloudflare Pages」のチェックからも開けます）
3. GitHubでPRを作り、内容を確認してマージする
4. Cloudflare Pages が `main` の更新を検知し、サイトを組み立てて本番に公開する（数分。作業は不要）

プレビューのURLは、知っていれば誰でも開けます。まだ公開できない内容を渡す相手には気をつけてください。

Cloudflare Pages のビルドの設定は変えないでください。出力先が `dist` 以外になると、`docs/` などの内部のファイルが公開されるおそれがあります（ビルドコマンドの設定値は、ダッシュボードでは未確認）。

表示がおかしくなったときは、Cloudflare Pages のダッシュボードの Deployments から前の本番デプロイを選んで **Rollback** すると元に戻せます（Cloudflare の公式ドキュメント: https://developers.cloudflare.com/pages/configuration/rollbacks/ ）。

---

## 5. よくある編集作業

### 文章を変えたい
`src/pages/` の該当ページを書き換えます。トップは各ページの要約なので、詳細ページの文言を変えたときはトップ（`src/pages/index.html`）の同じ箇所も合わせて直してください。

### お知らせを追加したい
`src/pages/news/<英語の記事名>/index.html` を作り、`src/pages/news/index.html`（一覧）とトップのお知らせ欄に1行追加します。`sitemap.xml` にもURLを追加してください。

### 写真を差し替えたい
1. 新しい写真を `images/` のページ別フォルダに入れる
2. ページの `<img src="/images/○○/△△.jpg">` を新しいファイル名に変える

**注意**: 同じファイル名のまま中身だけ差し替えると、ブラウザが古い写真を表示し続けることがあります。その場合は `△△.jpg?v=2` のように末尾に `?v=数字` を付けてください（変えるたびに数字を増やす）。

### 色やデザインを変えたい
`src/style.css` の冒頭の `:root { }` で、サイト全体の色をまとめて管理しています。

| 変数名 | 用途 |
|---|---|
| `--c-peach` / `--c-peach-dk` | 桃ピンクのアクセント色 |
| `--c-deep` | 見出しなどの濃い文字色 |
| `--c-tech` / `--c-tech-mid` | 背景の方眼・回路グラフィックの紺色 |

CSSやJSを編集したときは、`build.js` の `ASSET_VERSION`（日付）を新しくすると、閲覧者に確実に新しいデザインが届きます。

---

## 6. 運用まわりのアカウント情報

| サービス | 用途 | アカウント・状態 |
|---|---|---|
| GitHub | ソースコード管理 | 組織 `toukasonjuku`（旧名 `Toukasonjuku-AI`） |
| Cloudflare Pages | サイトの公開・自動デプロイ・プレビュー | プロジェクト `toukasonjuku-website`。アカウントの持ち主は未確認 |
| Render（旧） | 以前の公開先 | `toukasonjuku-website.onrender.com` に、更新の止まった古い1ページ版が残っている。止めるか消すかは未定 |
| Google Search Console | 検索結果の管理・順位確認 | 2026-10-06、団体のGoogleアカウントで `https://www.momoshita.jp/` を登録し直した。以前の登録アカウントは不明 |
| 独自ドメイン | www.momoshita.jp | 取得済み・Cloudflare Pages に接続済み（`www` は `toukasonjuku-website.pages.dev` へのCNAME。`momoshita.jp` は `www` へ転送） |

パスワードなどの秘密情報は、このファイルにもNotionにも書かないでください。

### SEOについて
検索結果に出るタイトル・説明文は各ページ先頭の `<!--meta-->` に、SNSでシェアしたときのサムネイル（OGP）と構造化データ（JSON-LD）は `src/partials/head.html` にあります。ページを増やしたら `sitemap.xml` にも追加してください。

---

## 7. QRコードについて

`qr/` フォルダに、サイトへアクセスできるQRコードが2種類入っています。

- `qr-logo.png` … 中央に桃ロゴ入り（チラシ・ポスター向け）
- `qr-plain.png` … シンプルな黒のみ（小さく印刷する場合向け）

印刷するときは**2cm四方以上**を目安にしてください。
URLが変わった場合は `make_qr.py` の中の `URL` を書き換えて実行すれば作り直せます（`pip install qrcode pillow` が必要）。

---

## 8. お問い合わせ

- Email: toukasonjuku.ai@gmail.com
- Instagram: [@toukasonjuku_ai](https://instagram.com/toukasonjuku_ai)
