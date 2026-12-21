/* =========================================================
   トップの理念：4場面の線画（図2）
   - スクロール量には連動させない。画面に入ったら一度だけ描く
   - 「視差効果を減らす」設定の人には、完成した状態をそのまま見せる
   ========================================================= */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function onFirstView(el, threshold, run, rootMargin = '0px') {
    if (!('IntersectionObserver' in window)) { run(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); run(); }
    }, { threshold, rootMargin });
    io.observe(el);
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

  document.querySelectorAll('[data-story]').forEach(createStory);
})();
