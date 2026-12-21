/* =========================================================
   トップの理念：ピラミッド（図1）と4場面の線画（図2）
   - どちらもスクロール量には連動させない。画面に入ったら一度だけ動く
   - ピラミッドの文言は HTML（.pyramid-layers）が正。ここではそれを読んで図の中に描く
   - 「視差効果を減らす」設定の人には、完成した状態をそのまま見せる
   ========================================================= */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v) => v * v * (3 - 2 * v);
  const outCubic = (v) => 1 - (1 - v) ** 3;
  const outQuint = (v) => 1 - (1 - v) ** 5;
  const ramp = (t, from, to) => clamp((t - from) / (to - from));
  const esc = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function onFirstView(el, threshold, run, rootMargin = '0px') {
    if (!('IntersectionObserver' in window)) { run(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); run(); }
    }, { threshold, rootMargin });
    io.observe(el);
  }

  /* ---------------- 図1：ピラミッド ---------------- */
  const VIEWS = ['what', 'where', 'why'];
  const FACE_VIEW = ['what', 'where', 'why', 'where']; // 90度ごとの面（4面目は2面目と同じ）
  const REST = -25;                                  // 斜め前から見た角度を「正面」とする
  const PITCH = .3;                                  // 少し上から見下ろす
  const FACES = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]];
  const box = (b, y0, t, y1) => [
    [b[0], y0, -b[2]], [b[1], y0, -b[2]], [b[1], y0, b[2]], [b[0], y0, b[2]],
    [t[0], y1, -t[2]], [t[1], y1, -t[2]], [t[1], y1, t[2]], [t[0], y1, t[2]],
  ];
  const SOLIDS = {
    base: box([-1.95, 1.95, 1.95], -.62, [-1.68, 1.68, 1.68], -.12),
    ai: box([-1.58, -.05, 1.58], 0, [-.9, -.05, .9], 1.12),
    tr: box([.05, 1.58, 1.58], 0, [.05, .9, .9], 1.12),
    cap: box([-.82, .82, .82], 1.24, [0, 0, 0], 2.4),
  };
  const LIGHT = (() => { const v = [-.5, .8, .55], n = Math.hypot(...v); return v.map((x) => x / n); })();

  // 組み上げの時間割（秒）。回りながら下から順に降りてきて、止まったら枝と文字が伸びる
  const INTRO = 3.4;
  const timeline = (t) => ({
    spin: outQuint(ramp(t, 0, 2.6)),
    base: outCubic(ramp(t, .1, .75)),
    ai: outCubic(ramp(t, .6, 1.3)),
    tr: outCubic(ramp(t, 1.05, 1.75)),
    cap: outCubic(ramp(t, 1.6, 2.35)),
    label: smooth(ramp(t, 2.2, 3.1)),
  });

  const hex = (h) => { const m = h.trim().replace('#', ''); return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16)); };
  const mixColor = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`;

  function readLayers(root) {
    const layers = {};
    root.querySelectorAll('.pyramid-layer').forEach((el) => {
      const key = { ai: 'ai', transferable: 'tr', base: 'base' }[el.dataset.layer];
      const views = {};
      el.querySelectorAll('dl > [data-view]').forEach((v) => {
        views[v.dataset.view] = [...v.querySelectorAll('dd')].map((dd) => dd.textContent.trim());
      });
      // 「なぜ」は一文なので、読点で2行に分ける
      if (views.why) views.why = views.why.join('').match(/[^、]+、?/g) || [];
      layers[key] = { title: el.querySelector('h4').textContent.trim(), views };
    });
    return layers;
  }

  function createPyramid(root) {
    const scene = root.querySelector('.pyramid-scene');
    const buttons = [...root.querySelectorAll('.pyramid-views button')];
    const goal = root.querySelector('.pyramid-goal');
    const layers = readLayers(root);
    const compact = window.matchMedia('(max-width: 900px)');
    const css = getComputedStyle(root);
    const color = (name) => hex(css.getPropertyValue(name));
    const palette = {
      base: [color('--phil-base'), color('--phil-base-dk')],
      ai: [color('--phil-ai'), color('--phil-ai-dk')],
      tr: [color('--phil-tr'), color('--phil-tr-dk')],
      cap: [color('--phil-cap'), color('--phil-cap-dk')],
    };
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('focusable', 'false');
    scene.append(svg);

    const state = { t: 0, yaw: REST - 225, tiltX: 0, tiltY: 0, aimX: 0, aimY: 0, view: 'what' };
    let introStart = null, turn = null, drag = null, frame = 0;

    function render() {
      const small = compact.matches;
      const W = small ? 360 : 1200, H = small ? 300 : 600;
      const cx = W / 2, cy = small ? 190 : 330, s = small ? 64 : 112;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const tl = timeline(state.t);
      const yaw = (state.yaw + state.tiltX * 7) * Math.PI / 180;
      const pitch = PITCH + state.tiltY * .07;
      const c = Math.cos(yaw), n = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const rot = ([x, y, z]) => [x * c + z * n, y, z * c - x * n];
      const proj = (q) => {
        const [x, y, z] = rot(q), k = 13 / (13 - z);
        return [cx + x * s * k, cy - (y * cp - z * sp) * s * k];
      };
      const f = (v) => v.toFixed(1);
      const pts = (list) => list.map((q) => proj(q).map(f).join()).join(' ');
      let out = '';

      // 床に落ちる影（土台が降りるほど濃くなる）
      if (tl.base > 0) {
        const r = 2.02, d = [.16, 0, .26];
        out += `<polygon class="shadow" opacity="${f(.05 * tl.base)}" points="${pts([[-r, -.62, -r], [r, -.62, -r], [r, -.62, r], [-r, -.62, r]].map(([x, y, z]) => [x + d[0], y, z + d[2]]))}"/>`;
      }

      const solid = (key) => {
        const on = tl[key];
        if (on <= 0) return;
        const v = SOLIDS[key].map(([x, y, z]) => [x, y + (1 - on) * 1.6, z]);
        const center = v.reduce((m, q) => m.map((t, i) => t + q[i] / 8), [0, 0, 0]);
        for (const face of FACES) {
          const q = face.map((i) => v[i]);
          const u = [0, 1, 2].map((i) => q[1][i] - q[0][i]);
          const w = [0, 1, 2].map((i) => q[3][i] - q[0][i]);
          let nv = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
          const len = Math.hypot(...nv);
          if (len < 1e-6) continue;
          const mid = [0, 1, 2].map((i) => q.reduce((t, r) => t + r[i], 0) / 4 - center[i]);
          if (nv[0] * mid[0] + nv[1] * mid[1] + nv[2] * mid[2] < 0) nv = nv.map((t) => -t);
          nv = rot(nv.map((t) => t / len));
          if (nv[1] * sp + nv[2] * cp <= 0) continue; // 裏を向いた面は描かない
          const lit = clamp(nv[0] * LIGHT[0] + nv[1] * LIGHT[1] + nv[2] * LIGHT[2]);
          const [light, dark] = palette[key];
          out += `<polygon points="${pts(q)}" fill="${mixColor(dark, light, .15 + lit * .85)}" stroke-width="${small ? 1.2 : 1.6}" opacity="${f(clamp(on * 1.6))}"/>`;
        }
      };

      // 完成形の輪郭を破線で予告しておく
      if (tl.cap < 1) {
        const tip = proj([0, 2.4, 0]);
        for (const [x, z] of [[-1.95, 1.95], [1.95, 1.95], [1.95, -1.95], [-1.95, -1.95]]) {
          const q = proj([x, -.62, z]);
          out += `<path class="guide" d="M${q.map(f)}L${tip.map(f)}" opacity="${f(1 - tl.cap)}"/>`;
        }
      }
      solid('base');
      (rot([-1, 0, 0])[2] < 0 ? ['ai', 'tr'] : ['tr', 'ai']).forEach(solid);
      solid('cap');

      goal.style.opacity = tl.cap.toFixed(3);

      // 回転の途中は文字を薄くし、90度ごとに面の文言へ切り替える
      const turnAt = (state.yaw - REST) / 90;
      const near = Math.round(turnAt);
      const view = FACE_VIEW[((near % 4) + 4) % 4];
      const clear = tl.label * clamp(1 - Math.abs(turnAt - near) * 3.2);
      if (view !== state.view && tl.label > 0) setView(view);

      if (!small) {
        const text = (x, y, value, size, cls, anchor, o) =>
          `<text x="${f(x)}" y="${f(y)}" font-size="${size}" class="${cls}" text-anchor="${anchor}" opacity="${f(o)}">${esc(value)}</text>`;
        for (const key of ['ai', 'tr']) {
          const L = layers[key];
          const items = L.views[view] || [];
          const mx = key === 'ai' ? -1.24 : 1.24;
          const side = rot([mx, 0, 0])[0] < 0 ? -1 : 1;
          const from = [-1.2, 0, 1.2].map((z) => proj([mx, .56, z])).sort((a, b) => side * (b[0] - a[0]))[0];
          const trunk = side < 0 ? 338 : 862, gap = 37, top = 240 - (items.length - 1) * gap / 2;
          const anchor = side < 0 ? 'end' : 'start', tx = trunk + side * 40;
          out += text(tx, top - 44, L.title, 25, `t-title t-${key}`, anchor, clear);
          items.forEach((item, i) => {
            const y = top + i * gap, ex = trunk + side * 26;
            out += `<path class="b-${key}" d="M${from.map(f)}C${f(from[0] + side * 60)},${f(from[1])} ${f(trunk - side * 40)},${f(y)} ${f(ex)},${f(y)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f(1 - clear)}"/>`;
            out += `<circle class="b-${key}" cx="${f(ex)}" cy="${f(y)}" r="${f(4 * clear)}"/>`;
            out += text(tx, y + 7, item, 20, 't-item', anchor, clear);
          });
        }
        const base = layers.base;
        out += text(cx, 545, `土台：${base.title}`, 25, 't-title', 'middle', clear);
        out += text(cx, 581, (base.views[view] || []).join(view === 'why' ? '' : '　／　'), 20, 't-item', 'middle', clear);
      }
      svg.innerHTML = out;
    }

    function setView(view) {
      state.view = view;
      root.dataset.view = view;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === view)));
    }

    function tick(now) {
      frame = 0;
      let busy = false;
      if (introStart !== null) {
        const t = (now - introStart) / 1000;
        state.t = Math.min(t, INTRO);
        if (!turn && !drag) state.yaw = REST - 225 * (1 - timeline(state.t).spin);
        if (t >= INTRO) introStart = null; else busy = true;
      }
      if (turn) {
        const k = clamp((now - turn.start) / turn.ms);
        state.yaw = turn.from + (turn.to - turn.from) * smooth(k);
        if (k >= 1) turn = null; else busy = true;
      }
      // マウスの位置に合わせて、わずかに傾く
      const dx = state.aimX - state.tiltX, dy = state.aimY - state.tiltY;
      if (Math.abs(dx) + Math.abs(dy) > .002) {
        state.tiltX += dx * .12; state.tiltY += dy * .12; busy = true;
      }
      render();
      if (busy) frame = requestAnimationFrame(tick);
    }
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

    function finishIntro() {
      if (introStart === null && state.t >= INTRO) return;
      introStart = null; state.t = INTRO;
      if (!turn && !drag) state.yaw = REST;
    }
    function turnTo(yaw) {
      finishIntro();
      if (reduced.matches) { state.yaw = yaw; turn = null; render(); return; }
      turn = { from: state.yaw, to: yaw, start: performance.now(), ms: 700 };
      wake();
    }

    buttons.forEach((b) => b.addEventListener('click', () => {
      const target = VIEWS.indexOf(b.dataset.to);
      // 今の向きから一番近い、その面の角度へ回す
      const now = (state.yaw - REST) / 90;
      let best = null;
      for (let k = Math.floor(now) - 4; k <= Math.ceil(now) + 4; k += 1) {
        if (FACE_VIEW[((k % 4) + 4) % 4] === VIEWS[target] && (best === null || Math.abs(k - now) < Math.abs(best - now))) best = k;
      }
      turnTo(REST + best * 90);
    }));

    svg.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      finishIntro(); turn = null;
      drag = { x: e.clientX, yaw: state.yaw, last: e.clientX, lastT: e.timeStamp, v: 0 };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      if (drag) {
        const scale = 1200 / svg.getBoundingClientRect().width;
        state.yaw = drag.yaw + (e.clientX - drag.x) * .42 * Math.min(scale, 2);
        const dt = Math.max(1, e.timeStamp - drag.lastT);
        drag.v = (e.clientX - drag.last) / dt; drag.last = e.clientX; drag.lastT = e.timeStamp;
        render();
      } else if (e.pointerType === 'mouse' && !reduced.matches) {
        const r = svg.getBoundingClientRect();
        state.aimX = clamp(((e.clientX - r.left) / r.width - .5) * 2, -1, 1);
        state.aimY = clamp(((e.clientY - r.top) / r.height - .5) * 2, -1, 1);
        wake();
      }
    });
    const release = () => {
      if (!drag) return;
      // はじいた勢いの分だけ先の面で止める
      const fling = clamp(drag.v * 180, -90, 90);
      drag = null;
      turnTo(REST + Math.round((state.yaw + fling - REST) / 90) * 90);
    };
    svg.addEventListener('lostpointercapture', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('pointerleave', () => { state.aimX = 0; state.aimY = 0; wake(); });
    compact.addEventListener('change', render);

    root.classList.add('is-live');
    root.querySelector('.pyramid-views').hidden = false;
    setView('what');
    if (reduced.matches) { state.t = INTRO; state.yaw = REST; render(); return; }
    goal.style.opacity = '0';
    render();
    onFirstView(svg, .45, () => { introStart = performance.now(); wake(); });
  }

  /* ---------------- 図2：4場面の線画 ---------------- */
  function createStory(root) {
    if (reduced.matches) return;
    root.classList.add('is-armed');
    const scenes = [...root.querySelectorAll('.story-scene')];
    // 描く前の絵は隠しているため、ブラウザの遅延読み込みが「見えていない」と判断して読み込まない。
    // 図が近づいたら、こちらから読み込みを始める
    onFirstView(root, 0, () => root.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }), '800px 0px');
    // 画像が届く前に描き始めると何も見えないので、読み込みを待ってから描く
    const draw = (list) => {
      const imgs = list.flatMap((scene) => [...scene.querySelectorAll('img')]);
      Promise.all(imgs.map((img) => (img.decode ? img.decode() : Promise.resolve()).catch(() => {})))
        .then(() => list.forEach((scene) => scene.classList.add('is-drawn')));
    };
    // PCでは4場面が1枚の絵としてつながっているので、まとめて左から描く。スマホは1場面ずつ
    if (window.matchMedia('(min-width: 761px)').matches) onFirstView(root, .35, () => draw(scenes));
    else scenes.forEach((scene) => onFirstView(scene, .35, () => draw([scene])));
  }

  document.querySelectorAll('[data-pyramid]').forEach(createPyramid);
  document.querySelectorAll('[data-story]').forEach(createStory);
})();
