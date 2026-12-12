// 絵コンテの試作。ピラミッドはSVG、右図はベクター化した線画をスクロール量で描き出す。
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (v) => v * v * (3 - 2 * v);
  const REST = -25; // 斜めから見た角度を正面とする

  const LAYERS = {
    base: { title: '価値観・考え方', views: [
      ['自分から動く', '考え続ける', 'やり切る'],
      ['自分軸', 'サークルコラボ', '高校授業', '企画PJ'],
      ['選び、やり切ると決めるのは自分だから'],
    ] },
    ai: { title: 'AIスキル', views: [
      ['生成AI活用', '開発', 'データ活用', '出力を確かめる'],
      ['AI先生', 'ハッカソン', '開発PJ', '桃下道場（TEC）'],
      ['文系・理系を問わない、', 'これからの基礎教養だから'],
    ] },
    tr: { title: 'トランスファラブルスキル', views: [
      ['課題発見', '構造化', '提案', '対話・合意形成', '実行'],
      ['OCS', 'WS', 'プレゼン', 'ももした道場（ビジネス）'],
      ['答えを出しやすい時代ほど、', '何を問うかが問われるから'],
    ] },
  };

  const box = (b, y0, t, y1) => [
    [b[0], y0, -b[2]], [b[1], y0, -b[2]], [b[1], y0, b[2]], [b[0], y0, b[2]],
    [t[0], y1, -t[2]], [t[1], y1, -t[2]], [t[1], y1, t[2]], [t[0], y1, t[2]],
  ];
  const FACES = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]];
  const SOLIDS = {
    base: { v: box([-1.95, 1.95, 1.95], -.62, [-1.68, 1.68, 1.68], -.12), fill: '#f3ead6', shade: '#e5d8bb' },
    ai: { v: box([-1.58, -.05, 1.58], 0, [-.9, -.05, .9], 1.12), fill: '#f9e4e8', shade: '#eebcc5' },
    tr: { v: box([.05, 1.58, 1.58], 0, [.05, .9, .9], 1.12), fill: '#e6e9f1', shade: '#c3cada' },
    cap: { v: box([-.82, .82, .82], 1.24, [0, 0, 0], 2.4), fill: '#a83a4b', shade: '#8b1a2b' },
  };

  function pyramid(svg, { p = 4, yaw = REST, mobile = false }) {
    const W = mobile ? 360 : 1200, H = mobile ? 590 : 650;
    const cx = W / 2, cy = mobile ? 215 : 355, s = mobile ? 62 : 112;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const a = yaw * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), P = .3, cp = Math.cos(P), sp = Math.sin(P);
    const rot = ([x, y, z]) => [x * c + z * n, y, z * c - x * n];
    const proj = (q) => { const [x, y, z] = rot(q), k = 13 / (13 - z); return [cx + x * s * k, cy - (y * cp - z * sp) * s * k]; };
    const f = (v) => v.toFixed(1);
    const amt = { base: ease(clamp(p)), ai: ease(clamp(p - 1)), tr: ease(clamp(p - 2)), cap: ease(clamp(p - 3)) };
    let out = '';

    const solid = (key) => {
      const on = amt[key]; if (on <= 0) return;
      const { v, fill, shade } = SOLIDS[key];
      const lifted = v.map(([x, y, z]) => [x, y + (1 - on) * .9, z]);
      const center = lifted.reduce((m, q) => m.map((t, i) => t + q[i] / 8), [0, 0, 0]);
      for (const face of FACES) {
        const q = face.map((i) => lifted[i]);
        const u = [0, 1, 2].map((i) => q[1][i] - q[0][i]), w = [0, 1, 2].map((i) => q[3][i] - q[0][i]);
        let nv = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const mid = [0, 1, 2].map((i) => q.reduce((t, r) => t + r[i], 0) / 4 - center[i]);
        if (nv[0] * mid[0] + nv[1] * mid[1] + nv[2] * mid[2] < 0) nv = nv.map((t) => -t);
        const len = Math.hypot(...nv); if (len < 1e-6) continue;
        const r = rot(nv);
        if (r[1] * sp + r[2] * cp <= 0) continue;
        const lit = face === FACES[4] || r[0] / len < .25;
        out += `<polygon points="${q.map((t) => proj(t).map(f).join()).join(' ')}" fill="${lit ? fill : shade}" stroke="#1f2d55" stroke-width="${mobile ? 1.2 : 1.6}" stroke-linejoin="round" opacity="${f(on)}"/>`;
      }
    };

    // まだ積まれていない部分は、完成形を細い破線で予告する
    if (p < 4) {
      const tip = proj([0, 2.4, 0]);
      for (const [x, z] of [[-1.95, 1.95], [1.95, 1.95], [1.95, -1.95], [-1.95, -1.95]]) {
        const q = proj([x, -.62, z]);
        out += `<path d="M${q.map(f)}L${tip.map(f)}" stroke="#aab2c4" stroke-dasharray="3 6" fill="none"/>`;
      }
    }
    solid('base');
    (rot([-1, 0, 0])[2] < 0 ? ['ai', 'tr'] : ['tr', 'ai']).forEach(solid);
    solid('cap');

    // 面の切り替え。回転の途中では文字を薄くする
    const turn = (yaw - REST) / 90, near = Math.round(turn);
    const view = [0, 1, 2, 1][((near % 4) + 4) % 4];
    const clear = clamp(1 - Math.abs(turn - near) * 3.2);
    const text = (x, y, t, size, weight, anchor, color, o) => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" style="fill:${color}" opacity="${f(o)}">${t}</text>`;

    if (mobile) {
      const key = p <= 1 ? 'base' : p <= 2 ? 'ai' : p <= 3 ? 'tr' : 'cap';
      const o = amt[key] * clear;
      if (key === 'cap') {
        out += text(cx, 376, '社会を変革する人材', 25, 700, 'middle', '#8b1a2b', amt.cap);
        ['ai', 'tr', 'base'].forEach((k, i) => {
          out += text(cx, 418 + i * 62, LAYERS[k].title, 15, 700, 'middle', '#3a4a6e', o);
          out += text(cx, 441 + i * 62, LAYERS[k].views[view].join(view === 2 ? '' : '・'), 14, 500, 'middle', '#1a1614', o);
        });
      } else {
        const L = LAYERS[key], items = L.views[view];
        out += text(cx, 372, L.title, 23, 700, 'middle', '#8b1a2b', o);
        for (let i = 0; i < items.length; i += 2) out += text(cx, 408 + i * 14.5, items.slice(i, i + 2).join('　'), 16, 500, 'middle', '#1a1614', o);
      }
    } else {
      // 横に伸びる枝（AI／トランスファラブル）
      for (const key of ['ai', 'tr']) {
        const on = amt[key]; if (on <= 0) continue;
        const items = LAYERS[key].views[view], mx = key === 'ai' ? -1.24 : 1.24;
        const side = rot([mx, 0, 0])[0] < 0 ? -1 : 1;
        const pts = [-1.2, 1.2].map((z) => proj([mx, .56, z])).concat([proj([mx, .56, 0])]);
        const from = pts.sort((q, r) => side * (r[0] - q[0]))[0];
        const trunk = side < 0 ? 338 : 862, gap = 37, top = 262 - (items.length - 1) * gap / 2;
        const col = key === 'ai' ? '#c96b78' : '#5d6b8a', o = on * clear;
        const tx = trunk + side * 40, anchor = side < 0 ? 'end' : 'start';
        out += text(tx, top - 44, LAYERS[key].title, 25, 700, anchor, key === 'ai' ? '#8b1a2b' : '#3a4a6e', o);
        items.forEach((item, i) => {
          const y = top + i * gap, ex = trunk + side * 26;
          out += `<path d="M${from.map(f)}C${f(from[0] + side * 60)},${f(from[1])} ${f(trunk - side * 40)},${f(y)} ${f(ex)},${f(y)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f(1 - on)}" stroke="${col}" stroke-width="1.5" fill="none" opacity="${f(clear)}"/>`;
          out += `<circle cx="${f(ex)}" cy="${f(y)}" r="${f(4 * on)}" fill="${col}" opacity="${f(clear)}"/>` + text(tx, y + 7, item, 20, 500, anchor, '#1a1614', o);
        });
      }
      const o = amt.base * clear;
      out += text(cx, 596, '土台：価値観・考え方', 25, 700, 'middle', '#2a1d1f', o);
      out += text(cx, 632, LAYERS.base.views[view].join('　／　'), 20, 500, 'middle', '#1a1614', o);
      out += text(cx, 44, '社会を変革する人材', 32, 700, 'middle', '#8b1a2b', amt.cap);
    }
    svg.innerHTML = out;
  }

  // ---- 右図 ----
  const EDGES = [0, .223, .431, .722, 1];
  const CAPS = ['多角的に見て、<br>課題を見つける', '自分の価値観で、<br>解決策を考える', '仲間を巻き込み、<br>最後までやり切る', '一人ひとりが、<br>小さな変化を起こす'];
  // 隣の場面の吹き出しと机が重ならないよう、境目を少し斜めにする
  const wipe = (a, b) => {
    const at = (x, d) => `${(x <= 0 ? 0 : x >= 1 ? 1 : x + d) * 100}%`;
    return `polygon(${at(a, .009)} 0, ${at(b, .009)} 0, ${at(b, .009)} 55%, ${at(b, -.01)} 80%, ${at(b, -.01)} 100%, ${at(a, -.01)} 100%, ${at(a, -.01)} 80%, ${at(a, .009)} 55%)`;
  };
  function story(el, p) {
    if (!el.firstChild) {
      el.innerHTML = `<div class="st-art"><img class="ghost" src="story.svg" alt=""><img class="ink" src="story.svg" alt="視点を集めて課題を見つけ、解決策を考え、仲間とイベントを実行し、一人ひとりの線が街の灯りになるまでの線画">${[16.4, 36.2, 60.6, 83].map((y) => `<i class="st-light" style="left:90.4%;top:${y}%"></i>`).join('')}</div><div class="st-caps">${CAPS.map((t) => `<span>${t}</span>`).join('')}</div>`;
    }
    const i = Math.min(3, Math.floor(p)), x = EDGES[i] + (EDGES[i + 1] - EDGES[i]) * (p - i);
    el.querySelector('.ink').style.clipPath = wipe(0, x);
    el.querySelectorAll('.st-light').forEach((l, k) => l.style.setProperty('--on', clamp((p - 3.7 - k * .05) / .15)));
    el.querySelectorAll('.st-caps span').forEach((t, k) => t.style.setProperty('--on', clamp((p - k - .35) / .4)));
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function tween(from, to, ms, step) {
    if (reduced.matches) { step(to); return () => {}; }
    let id; const t0 = performance.now();
    const tick = (t) => { const k = clamp((t - t0) / ms); step(from + (to - from) * k); if (k < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }
  const $ = (id) => document.getElementById(id);

  // ---- 動く試作：左図 ----
  const live = $('pyLive'), narrow = matchMedia('(max-width: 720px)');
  const state = { p: 4, yaw: REST };
  let stopBuild = () => {}, stopTurn = () => {};
  const draw = () => {
    pyramid(live, { ...state, mobile: narrow.matches });
    const v = [0, 1, 2, 1][((Math.round((state.yaw - REST) / 90) % 4) + 4) % 4];
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.view === v)));
  };
  const setP = (p) => { state.p = p; $('pyScrub').value = p; draw(); };
  const turnTo = (yaw) => { stopTurn(); const a = state.yaw; stopTurn = tween(0, 1, 650, (k) => { state.yaw = a + (yaw - a) * ease(k); draw(); }); };
  $('pyPlay').onclick = () => { stopBuild(); stopBuild = tween(0, 4, 5200, setP); };
  $('pyScrub').oninput = (e) => { stopBuild(); setP(+e.target.value); };
  document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => turnTo(REST + 90 * b.dataset.view); });
  let drag = null;
  live.onpointerdown = (e) => { stopTurn(); drag = { x: e.clientX, yaw: state.yaw }; live.setPointerCapture(e.pointerId); };
  live.onpointermove = (e) => { if (drag) { state.yaw = drag.yaw + (e.clientX - drag.x) * .45; draw(); } };
  live.onlostpointercapture = () => { if (drag) { drag = null; turnTo(REST + 90 * Math.round((state.yaw - REST) / 90)); } };
  narrow.onchange = draw;
  draw();

  // ---- 動く試作：右図 ----
  let stopStory = () => {};
  const setS = (p) => { $('stScrub').value = p; story($('stLive'), p); };
  $('stPlay').onclick = () => { stopStory(); stopStory = tween(0, 4, 6000, setS); };
  $('stScrub').oninput = (e) => { stopStory(); setS(+e.target.value); };
  setS(4);

  // ---- コマ ----
  const addFrame = (parent, node, title, body) => {
    const el = document.createElement('article');
    el.className = 'sb-frame';
    el.innerHTML = `<div class="view"></div><h4>${title}</h4><p>${body}</p>`;
    el.firstChild.append(node); parent.append(el);
  };
  const pySvg = (o) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'py'); s.setAttribute('aria-hidden', 'true'); pyramid(s, o); return s; };
  [
    [{ p: 1 }, '1. 土台が置かれる', '罫線の上に、完成形の輪郭が破線で見えている。価値観・考え方の土台が最初に降りてくる。'],
    [{ p: 2 }, '2. AIスキルが載る', '左の塊が載ると同時に、枝が左へ伸び、具体的なスキルが一つずつ現れる。'],
    [{ p: 3 }, '3. トランスファラブルスキルが載る', '右の塊が載り、枝が右へ伸びる。二つの力がそろう。'],
    [{ p: 4 }, '4. 頂点が完成する', '赤い頂点が載り、「社会を変革する人材」の文字が現れる。'],
    [{ p: 4, yaw: REST + 90 }, '5. 横に回すと「どこで鍛えるか」', '枝の先が、スキルから実際の活動名に入れ替わる。'],
    [{ p: 4, yaw: REST + 180 }, '6. さらに回すと「なぜ必要か」', '理由を短い言葉で見せ、下の文章につなげる。'],
  ].forEach(([o, t, b]) => addFrame($('pyFrames'), pySvg(o), t, b));
  [
    ['1. 問いが生まれる', '仲間の視点が「？」に集まり、そこから線が伸び始める。'],
    ['2. 進む方向が決まる', '線が机の上の人物までつながり、考えの中の3本から1本が選ばれる。'],
    ['3. 仲間とやり切る', '線が仲間の輪に入り、テントやカレンダーが描かれてイベントが形になる。'],
    ['4. 変化が広がる', '線が一人ずつに分かれて街へ伸び、最後に四つの灯りがともる。'],
  ].forEach(([t, b], i) => { const d = document.createElement('div'); story(d, i + 1); addFrame($('stFrames'), d, t, b); });

  // ---- スマホ ----
  const phone = (node, title) => { const el = document.createElement('div'); el.className = 'phone'; el.append(node); if (title) el.insertAdjacentHTML('beforeend', `<h4>${title}</h4>`); $('phones').append(el); };
  [1, 2, 3, 4].forEach((p) => phone(pySvg({ p, mobile: true })));
  EDGES.slice(0, 4).forEach((edge, i) => {
    const x = Math.max(0, edge - .01), w = Math.min(1, EDGES[i + 1] + .01) - x, d = document.createElement('div');
    d.className = 'crop'; d.style.aspectRatio = String(w * 8640 / 3000); d.style.width = `${w / .311 * 100}%`; d.style.marginInline = 'auto';
    d.innerHTML = `<img src="story.svg" alt="" style="width:${100 / w}%;left:${-x / w * 100}%;top:0;clip-path:${wipe(edge, EDGES[i + 1])}">`;
    phone(d, CAPS[i]);
  });
})();
