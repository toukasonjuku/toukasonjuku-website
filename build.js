// 桃下村塾サイト ビルドスクリプト
//
// src/pages/**/index.html（本文のみ）に src/partials/ の head・header・footer を
// 差し込んで、完成した静的HTMLを dist/ に生成する。npm依存なし・Node標準機能のみで動く。
//
// 日本語と英語の2言語に対応している（2026-12-28〜）。
//   日本語ページ: src/pages/<道>/index.html     → https://www.momoshita.jp/<道>/
//   英語ページ:   src/pages/en/<道>/index.html  → https://www.momoshita.jp/en/<道>/
// 同じ <道> のページどうしを「同じページの別の言語版」として扱い、
// ヘッダーの言語切り替え（JP / EN）と、検索エンジン向けの hreflang を自動でつなぐ。
// 片方の言語にしかないページは、切り替えるとその言語のトップページへ移る。
//
// 使い方: node build.js

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const SRC_PAGES = path.join(ROOT, "src", "pages");
const PARTIALS = path.join(ROOT, "src", "partials");
const DIST = path.join(ROOT, "dist");
const SITE = "https://www.momoshita.jp";

// CSS・JSを変えたら日付を上げる（ブラウザに古いファイルを使わせないため）
const ASSET_VERSION = "20261229";

// 言語ごとの設定。partials はその言語で使う head の言語別部分（seo.html）・header・footer の置き場所
const LANGS = {
  ja: { htmlLang: "ja", dir: "", partials: PARTIALS, ogLocale: "ja_JP" },
  en: { htmlLang: "en", dir: "en", partials: path.join(PARTIALS, "en"), ogLocale: "en_US" },
};
const DEFAULT_LANG = "ja";

// dist/ をクリーンな状態から作り直す
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const readPartial = (dir, name) => fs.readFileSync(path.join(dir, name), "utf8");
const headTemplate = readPartial(PARTIALS, "head.html");
const partialsByLang = {};
for (const [lang, conf] of Object.entries(LANGS)) {
  partialsByLang[lang] = {
    seo: readPartial(conf.partials, "seo.html"),
    header: readPartial(conf.partials, "header.html"),
    footer: readPartial(conf.partials, "footer.html"),
  };
}

// src/pages/**/index.html を再帰的に列挙する
function findPages(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findPages(full));
    } else if (entry.isFile() && entry.name === "index.html") {
      results.push(full);
    }
  }
  return results;
}

// ページ先頭の <!--meta ... --> ブロックを key: value として読み取る
function parseMeta(raw) {
  const match = raw.match(/^<!--meta\r?\n([\s\S]*?)-->\r?\n?/);
  if (!match) {
    throw new Error("ページ先頭に <!--meta ... --> ブロックが見つかりません");
  }
  const meta = {};
  for (const line of match[1].split("\n")) {
    if (!line.trim()) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  const body = raw.slice(match[0].length);
  return { meta, body };
}

function fillTemplate(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) {
      throw new Error(`テンプレート変数 {{${key}}} に対応する値がありません`);
    }
    return values[key];
  });
}

// ページの置き場所から、言語と「言語をのぞいた道」（例: "philosophy"、トップは ""）を割り出す
function pageInfo(pageFile) {
  const relDir = path.relative(SRC_PAGES, path.dirname(pageFile)).split(path.sep).join("/");
  for (const [lang, conf] of Object.entries(LANGS)) {
    if (!conf.dir) continue;
    if (relDir === conf.dir) return { lang, key: "", relDir };
    if (relDir.startsWith(conf.dir + "/")) return { lang, key: relDir.slice(conf.dir.length + 1), relDir };
  }
  return { lang: DEFAULT_LANG, key: relDir, relDir };
}

// サイト内の道（"/en/philosophy/" など）
function urlPath(lang, key) {
  const parts = [LANGS[lang].dir, key].filter(Boolean);
  return "/" + parts.map((p) => p + "/").join("");
}

const escapeAttr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// --- ページのビルド ---
const pageFiles = findPages(SRC_PAGES);
if (pageFiles.length === 0) {
  throw new Error(`src/pages 配下に index.html が見つかりません: ${SRC_PAGES}`);
}

// 先に全ページを見て、どの道にどの言語版があるかを調べておく
const pages = pageFiles.map((file) => ({ file, ...pageInfo(file) }));
const langsByKey = new Map();
for (const p of pages) {
  if (!langsByKey.has(p.key)) langsByKey.set(p.key, new Set());
  langsByKey.get(p.key).add(p.lang);
}

const missing = {}; // 言語ごとの「この言語版がない道」
for (const [key, langs] of langsByKey) {
  for (const lang of Object.keys(LANGS)) {
    if (!langs.has(lang)) (missing[lang] ||= []).push(urlPath(DEFAULT_LANG, key));
  }
}

for (const page of pages) {
  const raw = fs.readFileSync(page.file, "utf8");
  const { meta, body } = parseMeta(raw);
  const { lang, key } = page;
  const available = langsByKey.get(key);

  // canonical の書き間違いを防ぐ（ファイルの置き場所から決まるURLと一致しているか）
  const expected = SITE + urlPath(lang, key);
  if (meta.canonical !== expected) {
    throw new Error(`${path.relative(ROOT, page.file)}: canonical が ${expected} になっていません（いま: ${meta.canonical || "なし"}）`);
  }

  // 言語切り替えの行き先。その言語版がなければ、その言語のトップページへ
  const switchUrl = {};
  for (const l of Object.keys(LANGS)) switchUrl[l] = available.has(l) ? urlPath(l, key) : urlPath(l, "");

  // 両方の言語版があるときだけ、検索エンジンに対応関係を伝える
  let alternates = "";
  if (available.size > 1) {
    const links = Object.keys(LANGS)
      .filter((l) => available.has(l))
      .map((l) => `<link rel="alternate" hreflang="${LANGS[l].htmlLang}" href="${SITE + urlPath(l, key)}" />`);
    links.push(`<link rel="alternate" hreflang="x-default" href="${SITE + urlPath(DEFAULT_LANG, key)}" />`);
    for (const l of Object.keys(LANGS)) {
      if (l !== lang && available.has(l)) links.push(`<meta property="og:locale:alternate" content="${LANGS[l].ogLocale}" />`);
    }
    alternates = links.join("\n");
  }

  const shared = { URL_JA: switchUrl.ja, URL_EN: switchUrl.en, ASSET_VERSION };
  const parts = partialsByLang[lang];
  const head = fillTemplate(headTemplate, {
    TITLE: meta.title || "",
    DESCRIPTION: escapeAttr(meta.description || ""),
    CANONICAL: meta.canonical,
    OG_TITLE: escapeAttr(meta.ogTitle || meta.title || ""),
    OG_DESCRIPTION: escapeAttr(meta.ogDescription || meta.description || ""),
    OG_LOCALE: LANGS[lang].ogLocale,
    ALTERNATES: alternates,
    SEO: parts.seo.trim(),
    ...shared,
  });

  const html = `<!DOCTYPE html>
<html lang="${LANGS[lang].htmlLang}">
<head>
${head}
</head>
<body>

${fillTemplate(parts.header, shared)}
${body}
${fillTemplate(parts.footer, shared)}
<script src="/script.js?v=${ASSET_VERSION}"></script>
</body>
</html>
`;

  const outDir = path.join(DIST, page.relDir);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
  console.log(`build: ${page.relDir ? page.relDir + "/" : ""}index.html`);
}

// --- 静的アセットのコピー ---
const staticCopies = [
  ["src/style.css", "style.css"],
  ["src/script.js", "script.js"],
  ["images", "images"],
  ["qr", "qr"],
  ["favicon.ico", "favicon.ico"],
  ["favicon.png", "favicon.png"],
  ["favicon-96.png", "favicon-96.png"],
  ["favicon.svg", "favicon.svg"],
  ["apple-touch-icon.png", "apple-touch-icon.png"],
  ["robots.txt", "robots.txt"],
  ["sitemap.xml", "sitemap.xml"],
];

for (const [from, to] of staticCopies) {
  const src = path.join(ROOT, from);
  const dest = path.join(DIST, to);
  if (!fs.existsSync(src)) {
    console.warn(`skip (見つかりません): ${from}`);
    continue;
  }
  fs.cpSync(src, dest, { recursive: true });
}

console.log(`\nビルド完了: ${pageFiles.length}ページ → dist/`);
for (const [lang, list] of Object.entries(missing)) {
  console.log(`※ ${lang} 版がないページ（言語を切り替えると ${lang} のトップへ移る）: ${list.join(" ")}`);
}
