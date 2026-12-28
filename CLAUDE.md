# CLAUDE.md

@AGENTS.md

## プロジェクト概要

**桃下村塾（とうかそんじゅく／TOUKA SONJUKU）公式サイト**。岡山大学を中心に2025年に発足したAI学生団体の公式Webサイト。
素の **HTML / CSS / JavaScript** で構成し、フレームワーク（React等）・npmパッケージ・バンドラは使わない。共通部品の結合だけをNode標準機能のみの `build.js` で行い、`dist/` に完成品を出力する。Cloudflare Pages が `main` をビルドし、`dist/` の中身を www.momoshita.jp で公開する（2026-12-29に確認。Render から移した日は記録なし）。

- **公開URL**: https://www.momoshita.jp
- **GitHub**: https://github.com/toukasonjuku/toukasonjuku-website（組織の旧名は `Toukasonjuku-AI`。2026-10-06にGitHub APIでリポジトリIDの一致を確認）
- **ホスティング**: Cloudflare Pages（プロジェクト `toukasonjuku-website`）。`www.momoshita.jp` は `toukasonjuku-website.pages.dev` へのCNAME、`momoshita.jp` は `www` へ301で転送。GitHubと連携していて、`main` へのマージで本番に自動で反映される（PR #6 のマージの31秒後にデプロイが自動で始まったことを、GitHubのチェックの記録で確認。PRのチェック欄にも「Cloudflare Pages」が出る）。ビルドの設定（Build command / 出力先）はダッシュボードでは未確認だが、`dist/` の中身が公開されていることは本番で確認済み（2026-12-29）
- **プレビュー**: `main` 以外のブランチは、pushするたびに `https://<ブランチ名の / を - にしたもの>.toukasonjuku-website.pages.dev` にプレビューが作られる（例: `feature/english` → `https://feature-english.toukasonjuku-website.pages.dev`）。**URLを知っていれば誰でも開ける**
- **旧ホスティング（Render）**: `toukasonjuku-website.onrender.com` には、更新の止まった古い1ページ版が残っている。開くと旧 `index.html` 冒頭のスクリプトで www.momoshita.jp へ移る。Renderのサービスを止めるか消すかは未定（りんの判断）。`src/partials/head.html` 冒頭の同じリダイレクトは、今の配信では動く場面がない
- **プロジェクト管理（タスク・議事録）**: [Notion「桃下村塾」データベース内プロジェクトページ](https://app.notion.com/p/3c0edf84e39e81149387d451475ce129) — **タスクの正はNotion**。2026-08-26以降Notion MCP接続済みでAIが直接読み書きする。ローカルの `docs/tasks.md`（タスクのミラー）にも同時に反映する。齟齬があればNotionを優先する
- **開発インターフェース**: 2026-08-26以降、cmux経由のCLIベースClaude Codeに移行

### 現状（2026-10-06時点）

マルチページ構成を本番公開済み（2026-10-06、PR #1）。トップ `/`（各詳細ページの要約）＋ `/philosophy/` `/origin/` `/mvv/` `/activities/` `/achievements/` `/future/`（OCS）`/news/`（＋記事 `/news/<slug>/`）。ヘッダー・フッターのメニュー項目と詳細ページを1対1で対応させ、**1ページには1つのテーマだけを書く**（2026-09-30確定）。**トップは詳細ページの要約なので、詳細ページの文言・項目を変えたらトップの該当セクションも合わせて直す**（2026-10-05確定）。

SEO: 各ページの `<!--meta-->` に説明文、`head.html` にOGP/Twitter Card/JSON-LD、`sitemap.xml` には公開する全ページを載せる。Google Search Consoleは2026-10-06に団体のGoogleアカウントで登録し直した（以前の登録アカウントは不明）。

構成・目的の詳細は [`docs/content-plan.md`](docs/content-plan.md)、作業スコープは [`docs/tasks.md`](docs/tasks.md) を参照。

## ローカル確認・デプロイ

```bash
node build.js                                   # src/ を組み立てて dist/ に出力（npm install不要）
python3 -m http.server 5173 --directory dist    # → http://localhost:5173/
```

`build.js` は `dist/` を毎回作り直すので、サーバーは `--directory dist` で起動する（`dist/` の中で起動すると、再ビルド後に古い内容が返ることがある）。lint/test/typecheckの仕組みはない（静的サイトのため）。

本番反映: 作業ブランチ → push（Cloudflare Pages がプレビューを作る）→ PR → `main` にマージ → Cloudflare Pages が自動でビルドして本番に公開（数分）。

## ファイル構成

```
.
├── index.html / style.css / script.js ← 旧1ページ版。本番では使っていない（dist/ に含まれず公開されない）。削除はりんの判断待ち
├── images/              ← 写真・ロゴ・図解。ページ別サブフォルダ（shared/ top/ philosophy/ activities/ achievements/ future/）。振り分けルールは content-plan.md「3.」
├── qr/                 ← サイトQRコード（qr-logo.png / qr-plain.png）
├── make_qr.py           ← QRコード再生成スクリプト（要 qrcode / pillow）
├── favicon.ico / favicon.png / favicon-96.png / apple-touch-icon.png / favicon.svg
├── robots.txt / sitemap.xml
├── README.md            ← 運用引き継ぎ用ドキュメント（編集手順・アカウント情報）
├── AGENTS.md            ← AIの自律範囲・承認ルール・git運用ルール・タスク管理方針（CLAUDE.mdから読み込み）
├── build.js             ← ビルドスクリプト（npm依存ゼロ・src/partials+src/pagesをdist/へ結合）
├── package.json         ← "scripts.build" のみ
├── src/
│   ├── partials/         ← head.html（両言語で共通）/ header.html / footer.html / seo.html（日本語）
│   │   └── en/           ← header.html / footer.html / seo.html（英語）
│   ├── pages/            ← ページごとの本文（先頭に<!--meta-->ブロック）。news/<slug>/ が記事
│   │   └── en/           ← 英語版のページ（日本語版と同じ道。/en/ 以下で公開。2026-12-28〜）
│   ├── style.css         ← デザイン（`:root` にデザイントークン）
│   └── script.js         ← ヘッダーの表示制御・ハンバーガーメニュー・スクロールreveal・スムーススクロール・先頭へ戻るボタン
└── docs/                ← 開発ドキュメント一式（詳細は下記）
    ├── tasks.md          ← タスク管理（Notionのミラー・タスクの正はNotion）
    ├── content-plan.md   ← マルチページ化の計画書（URL構成・ページ別コンテンツ・スケジュール等）
    ├── content-authoring.md ← ページ執筆のルール・チェックリスト（英語版の足し方も）
    ├── english-glossary.md ← 英語版の用語集（訳語と、その根拠・確認状況）
    ├── update-guide.md   ← 追加事項の更新の仕方（公開後の追加・修正の流れ、人とAIの分担）
    ├── worklog.md        ← 作業ログ（コミットごとに先頭へ追記・運用必須）
    └── prompts/          ← 実装着手用プロンプト（例: top-page-implementation.md）
```

`dist/` はビルド生成物（`.gitignore`対象）で、公開されるのはこの中身だけ。`docs/`・`CLAUDE.md`・`AGENTS.md`・`src/`・`README.md` 等は公開されない（2026-12-29、本番で確認）。なお `404.html` がないため、存在しないURL（`/docs/tasks.md` なども）を開くと、Cloudflare Pages はトップページを200で返す（ファイルの中身が出ているわけではない。Cloudflare Pages は、`404.html` がないとSPAとみなしてトップを返す仕様: https://developers.cloudflare.com/pages/configuration/serving-pages/ ）。旧Render（onrender.com）には、旧方式で公開されていたルート直下のファイル（`README.md`・`make_qr.py` 等）が今も残っていて開ける（秘密情報は含まない）。

### トップページ（`src/pages/index.html`）のセクション構成（`id` はナビと同期）

`#top`（Hero）→ `#about`（01 Philosophy）→ `#origin`（02 Origin）→ `#mvv`（03 MVV）→ `#activities`（04）→ `#achievements`（05）→ `#future`（06）→ `#news`（07 お知らせ）→ `#contact`（08）

仕様は `docs/content-plan.md`「5. トップページ構成」。ヘッダー/フッターのナビ（`src/partials/header.html` のPC・モバイル両方、`footer.html`）は各詳細ページ（`/philosophy/` `/origin/` `/mvv/` 等）へのリンクなので、セクションやページを追加・削除したら3箇所とも更新すること。英語版（`src/partials/en/` の同名ファイル、`src/pages/en/index.html`）も同じように直す。

## 技術スタック・重要な注意

- 素のHTML/CSS/JS。フレームワーク・npmパッケージなし。ビルドは `build.js`（Node標準機能のみ）
- フォント: Noto Serif JP / Cormorant Garamond / Noto Sans JP（CSS変数 `--f-jp` / `--f-en` / `--f-sans`）
- **キャッシュ対策**: 画像を同名のまま差し替えるとブラウザキャッシュが残るため、`images/○○.jpg?v=2` のようにクエリを付与する。CSS・JSの `?v=` は、`build.js` の `ASSET_VERSION` の1か所で管理している（2026-12-28〜。`head.html` の `style.css?v={{ASSET_VERSION}}` と `script.js` に入る）。CSSかJSを変えたらこの値を上げる。**値は必ず今より新しいものにする**（別作業が先に上げていることがあるので、変更前に現在値を確認する）
- **SEO/OGP**: ページごとのタイトル・descriptionは各ページ先頭の `<!--meta-->`、OGP・Twitter Card・JSON-LD・Search Consoleの確認タグは `src/partials/head.html`。書き方のルールは `docs/content-authoring.md`。ページを増減したら `sitemap.xml` も更新する

## デザイントークン（`style.css` の `:root`）

色・フォント・レイアウト基準値は2つの `:root` ブロックにまとめられている。**生のhexを個別要素に書かず、必ず変数経由で使う**。

| 変数 | 用途 |
|---|---|
| `--c-bg` / `--c-bg-soft` | 背景色 |
| `--c-ink` / `--c-ink-soft` / `--c-mute` | 本文・見出しの文字色 |
| `--c-peach` / `--c-peach-dk` / `--c-peach-lt` | 桃ピンクのアクセント色 |
| `--c-accent` | 強調色（濃い赤） |
| `--c-deep` | 見出しなどの濃い文字色 |
| `--c-line` | ボーダー・区切り線 |
| `--c-tech` / `--c-tech-mid` / `--c-tech-soft` / `--c-grid` / `--c-grid-strong` | 背景の方眼・回路グラフィック（紺〜銀）系 |
| `--max` / `--gutter` | コンテナ最大幅・左右余白 |
| `--ease` | 標準イージング |

## 運用ルール

- 運用アカウント（GitHub組織 `toukasonjuku`、Cloudflare Pages、Google Search Console、独自ドメイン等）の詳細は [README.md](README.md) §6 を参照
- お問い合わせ窓口: Email `toukasonjuku.ai@gmail.com` / Instagram [@toukasonjuku_ai](https://instagram.com/toukasonjuku_ai)
- QRコードのURLを変更した場合は `make_qr.py` 内の `URL` を書き換えて再実行する
- **AIの自律範囲・承認が必要な操作・git運用ルール・タスク管理の方針は [`AGENTS.md`](AGENTS.md) が正**（このファイルの冒頭で読み込んでいる）
