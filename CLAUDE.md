# CLAUDE.md

@AGENTS.md

## プロジェクト概要

**桃下村塾（とうかそんじゅく／TOUKA SONJUKU）公式サイト**。岡山大学を中心に2025年に発足したAI学生団体の公式Webサイト。
ビルド不要の素の **HTML / CSS / JavaScript** のみで構成され、フレームワーク（React等）・npm・バンドラは一切使わない。ファイルを編集して `git push` するだけで Render が自動デプロイする。

- **公開URL**: https://www.momoshita.jp
- **GitHub**: https://github.com/toukasonjuku/toukasonjuku-website（`git remote -v`で確認した実際のリモート。README等の旧記載「Toukasonjuku-AI」は誤り）
- **ホスティング**: Render（Static Site・無料プラン）
- **旧URL**: `toukasonjuku-website.onrender.com` → `index.html` 冒頭のスクリプトで新ドメインへ自動リダイレクト
- **プロジェクト管理（タスク・議事録）**: [Notion「桃下村塾」データベース内プロジェクトページ](https://app.notion.com/p/3c0edf84e39e81149387d451475ce129) — **タスクの正はNotion**。2026-08-26以降Notion MCP接続済みでAIが直接読み書きする。ローカルの `docs/tasks.md`（タスクのミラー）にも同時に反映する。齟齬があればNotionを優先する
- **開発インターフェース**: 2026-08-26以降、cmux経由のCLIベースClaude Codeに移行

### 現状（2026-08時点）

1ページ構成（`index.html` / `style.css` / `script.js`）。SEO: Google Search Console登録済み・sitemap.xml送信済み・OGP/Twitter Card/JSON-LD記述済み。QRコード生成用Pythonスクリプト（`make_qr.py`）あり。

## 今後の方針：マルチページ化

**現在進行中の最重要タスク**: 1ページ構成 → マルチページ構成（`/` `/philosophy` `/origin` `/mvv` `/activities` `/achievements` `/future` `/news`）への構造変更。ヘッダー・フッターのメニュー項目と詳細ページを1対1で対応させ、**1ページには1つのテーマだけを書く**（2026-09-30確定）。デザインのトンマナは維持したまま、情報構造だけを変える。理想完成 **2026-09-18**、最終期限 **2026-09-28**。

詳細な構成・目的・スケジュールは [`docs/content-plan.md`](docs/content-plan.md)、作業スコープは [`docs/tasks.md`](docs/tasks.md) を参照。この方針が実装に反映され次第、CLAUDE.mdの「ファイル構成」「セクション構成」節も実態に合わせて更新すること。

## ローカル確認・デプロイ

```bash
py -m http.server 5173   # ローカルサーバー起動 → http://localhost:5173/
```

```bash
git add -A
git commit -m "変更内容のメモ"
git push                 # push後、Renderが自動検知して1〜2分で本番反映
```

`npm run build` 等のビルド工程は存在しない。lint/test/typecheckの仕組みもなし（静的サイトのため）。

## ファイル構成

```
.
├── index.html          ← ページ本体（文章・写真の指定・SEO/OGP/JSON-LDは全部ここ）
├── style.css           ← デザイン（色・文字サイズ・レイアウト）
├── script.js           ← ヘッダースクロール状態・ハンバーガーメニュー・スクロールreveal・スムーススクロール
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
│   ├── pages/            ← ページごとの本文（先頭に<!--meta-->ブロック）
│   │   └── en/           ← 英語版のページ（日本語版と同じ道。/en/ 以下で公開。2026-12-28〜）
│   ├── style.css / script.js
└── docs/                ← 開発ドキュメント一式（詳細は下記）
    ├── tasks.md          ← タスク管理（Notionのミラー・タスクの正はNotion）
    ├── content-plan.md   ← マルチページ化の計画書（URL構成・ページ別コンテンツ・スケジュール等）
    ├── content-authoring.md ← ページ執筆のルール・チェックリスト（英語版の足し方も）
    ├── english-glossary.md ← 英語版の用語集（訳語と、その根拠・確認状況）
    ├── worklog.md        ← 作業ログ（コミットごとに先頭へ追記・運用必須）
    └── prompts/          ← 実装着手用プロンプト（例: top-page-implementation.md）
```

`dist/` はビルド生成物（`.gitignore`対象）。現時点ではRenderはこのビルドを使っておらず、ルート直下の `index.html` / `style.css` / `script.js` がそのまま本番配信されている（Render設定切り替えについては `AGENTS.md` を参照）。

### トップページ（`src/pages/index.html`）のセクション構成（`id` はナビと同期）

`#top`（Hero）→ `#about`（01 Philosophy）→ `#origin`（02 Origin）→ `#mvv`（03 MVV）→ `#activities`（04）→ `#achievements`（05）→ `#future`（06）→ `#news`（07 お知らせ）→ `#contact`（08）

仕様は `docs/content-plan.md`「5. トップページ構成」。ヘッダー/フッターのナビ（`src/partials/header.html` のPC・モバイル両方、`footer.html`）は各詳細ページ（`/philosophy/` `/origin/` `/mvv/` 等）へのリンクなので、セクションやページを追加・削除したら3箇所とも更新すること。英語版（`src/partials/en/` の同名ファイル、`src/pages/en/index.html`）も同じように直す。

## 技術スタック・重要な注意

- 素のHTML/CSS/JS。フレームワーク・ビルドツール・パッケージ管理なし
- フォント: Noto Serif JP / Cormorant Garamond / Noto Sans JP（CSS変数 `--f-jp` / `--f-en` / `--f-sans`）
- **キャッシュ対策**: 画像を同名のまま差し替えるとブラウザキャッシュが残るため、`images/○○.jpg?v=2` のようにクエリを付与する。CSSも同様に `index.html` 側の `<link rel="stylesheet" href="style.css?v=YYYYMMDD">` の日付を更新する
- **SEO/OGP**: `index.html` の `<head>` にタイトル・description・OGP・Twitter Card・JSON-LD構造化データが集約されている。本文を大きく変更した際はここも揃えて更新する
- Google Search Console 登録済み（`sitemap.xml` 送信済み）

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

- 運用アカウント（GitHub組織 `Toukasonjuku-AI`、Render、Google Search Console、独自ドメイン等）の詳細は [README.md](README.md) §6 を参照
- お問い合わせ窓口: Email `toukasonjuku.ai@gmail.com` / Instagram [@toukasonjuku_ai](https://instagram.com/toukasonjuku_ai)
- QRコードのURLを変更した場合は `make_qr.py` 内の `URL` を書き換えて再実行する
- **AIの自律範囲・承認が必要な操作・git運用ルール・タスク管理の方針は [`AGENTS.md`](AGENTS.md) が正**（このファイルの冒頭で読み込んでいる）
