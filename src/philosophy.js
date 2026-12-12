(() => {
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const mix = (from, to, amount) => from + (to - from) * amount;
  const ease = (value) => value * value * (3 - 2 * value);
  const ramp = (progress, start, end) => ease(clamp((progress - start) / (end - start)));

  function createPyramid(track, scheduleFrame) {
    const canvas = track.querySelector('.philosophy-canvas');
    const context = canvas.getContext('2d');
    const rotation = track.querySelector('.philosophy-rotate input');
    if (!context) {
      rotation.parentElement.hidden = true;
      return null;
    }
    track.classList.add('has-pyramid');

    const palette = {
      base: ['#744c65', '#b98285', '#d69b96', '#906378', '#eca99f'],
      ai: ['#4b3d68', '#846189', '#ac7192', '#634e77', '#d89caf'],
      transfer: ['#383e6b', '#666d9f', '#8c81b4', '#535680', '#beb2db'],
      cap: ['#a25f79', '#f2aa9e', '#ffd5bf', '#b77986', '#ffe4d1'],
    };
    const facetIndices = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]];
    const sceneAngles = [-.62, .63, -.75, -.46];
    let rotationOffset = 0;
    let size = { width: 0, height: 0, ratio: 1 };
    let invalid = true;
    let drag = null;

    function setRotation(degrees) {
      rotationOffset = clamp(degrees, -180, 180);
      rotation.value = rotationOffset;
      rotation.setAttribute('aria-valuetext', `${rotationOffset}度`);
      invalid = true;
      scheduleFrame();
    }

    rotation.addEventListener('input', () => setRotation(Number(rotation.value)));
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { x: event.clientX, y: event.clientY, start: rotationOffset, active: false };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!drag || !event.isPrimary) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) drag.active = true;
      if (drag.active) setRotation(drag.start + Math.round(dx * .75 / 5) * 5);
    });
    for (const event of ['lostpointercapture', 'pointercancel']) {
      canvas.addEventListener(event, () => { drag = null; });
    }

    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      size = { width, height, ratio };
      invalid = true;
      scheduleFrame();
    });
    resize.observe(canvas);

    function draw(progress, reduced) {
      const { width, height, ratio } = size;
      if (!width || !height) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const scene = clamp(progress * 3, 0, 2.999);
      const from = Math.floor(scene);
      const yaw = (reduced ? sceneAngles[3] : mix(sceneAngles[from], sceneAngles[from + 1], ease(scene - from)))
        + rotationOffset * Math.PI / 180;
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      const scale = Math.min(width / 7.6, height / 4.5);

      function project([x, y, z]) {
        const lateral = x * cos - z * sin;
        const forward = x * sin + z * cos;
        const depth = y * .33 + forward * .944;
        const perspective = scale * 12 / (12 - depth);
        return [width * .50 + lateral * perspective, height * .61 - (y * .944 - forward * .33) * perspective, depth];
      }

      function path(points, color, alpha, fill) {
        context.globalAlpha = alpha;
        context.beginPath();
        points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
        if (fill) {
          context.closePath();
          context.fillStyle = fill;
          context.fill();
        }
        context.strokeStyle = color;
        context.stroke();
        context.globalAlpha = 1;
      }

      function ring(radius, y, left = -1, right = 1) {
        return [[radius * left, y, -radius], [radius * right, y, -radius],
          [radius * right, y, radius], [radius * left, y, radius]];
      }

      const floor = project([0, -.61, 0]);
      const glow = context.createRadialGradient(floor[0], floor[1], 0, floor[0], floor[1], Math.min(width, height) * .48);
      glow.addColorStop(0, 'rgba(222,129,151,.19)');
      glow.addColorStop(1, 'rgba(222,129,151,0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
      context.lineWidth = 1;

      for (let line = -5; line <= 5; line += 1) {
        path([project([line, -.65, -5]), project([line, -.65, 5])], '#bda8c9', .13);
        path([project([-5, -.65, line]), project([5, -.65, line])], '#bda8c9', .13);
      }

      const upper = reduced ? 1 : ramp(progress, .72, .98);
      if (upper < 1) {
        const guide = ring(1.56, .06);
        const tip = project([0, 2.4, 0]);
        for (const vertex of guide) path([project(vertex), tip], '#f2b6bc', .19 * (1 - upper));
      }

      const faces = [];
      function addLayer(bottom, top, colors, amount, lift = 0) {
        if (amount <= 0) return;
        const points = [...bottom, ...top].map(([x, y, z]) => project([x, y + lift * (1 - amount), z]));
        facetIndices.forEach((facet, index) => {
          const corners = facet.map((vertex) => points[vertex]);
          const depth = corners.reduce((sum, point) => sum + point[2], 0) / corners.length;
          faces.push({ corners, depth, fill: colors[index], amount });
        });
      }

      const ai = reduced ? 1 : ramp(progress, .08, .32);
      const transfer = reduced ? 1 : ramp(progress, .33, .65);
      addLayer(ring(1.91, -.6), ring(1.70, -.15), palette.base, 1);
      addLayer(ring(1.56, -.015, -1, -.045), ring(.86, 1.13, -1, -.08), palette.ai, ai, .5);
      addLayer(ring(1.56, -.015, .045, 1), ring(.86, 1.13, .08, 1), palette.transfer, transfer, .5);
      addLayer(ring(.77, 1.26), ring(0, 2.41), palette.cap, upper, .8);

      function drawBranches(side, amount, color) {
        if (amount <= 0) return;
        const anchor = project([side * 1.15, .57, .63]);
        for (let index = 0; index < 4; index += 1) {
          const endX = width * (side < 0 ? .13 : .87) + side * (index % 2) * 13;
          const endY = height * (.31 + index * .108);
          const hingeX = mix(anchor[0], endX, .53);
          const hingeY = mix(anchor[1], endY, amount);
          const nodeX = mix(anchor[0], endX, amount);
          path([anchor, [mix(anchor[0], hingeX, amount), hingeY], [nodeX, hingeY]], color, .55 * amount);
          context.beginPath();
          context.arc(nodeX, hingeY, 2.65 * amount, 0, Math.PI * 2);
          context.fillStyle = color;
          context.fill();
        }
      }
      drawBranches(-1, ai, '#f3a9b9');
      drawBranches(1, transfer, '#c6b8f5');
      faces.sort((a, b) => a.depth - b.depth);
      for (const { corners, amount, fill } of faces) path(corners, 'rgba(255,231,222,.48)', amount, fill);
    }

    let lastProgress = -1;
    let lastReduced = false;
    return (progress, reduced) => {
      if (invalid || progress !== lastProgress || reduced !== lastReduced) {
        draw(progress, reduced);
        lastProgress = progress;
        lastReduced = reduced;
        invalid = false;
      }
    };
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tallViewport = window.matchMedia('(min-height: 640px)');
  const tracks = [];
  let frame = 0;

  function scheduleFrame() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  function update() {
    frame = 0;
    for (const track of tracks) {
      const rect = track.root.getBoundingClientRect();
      const sticky = track.root.classList.contains('is-scroll-driven');
      const travel = rect.height - track.card.offsetHeight;
      const top = sticky ? Number.parseFloat(getComputedStyle(track.card).top) : 0;
      const progress = sticky && travel > 0 ? clamp((top - rect.top) / travel) : track.manualStage / 3;
      const stage = Math.round(progress * 3);
      if (stage !== track.stage) {
        track.stage = stage;
        track.root.dataset.stage = stage;
        track.panels.forEach((panel, index) => { panel.hidden = index !== stage; });
        track.buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === stage)));
      }
      if (progress !== track.progress) {
        track.root.style.setProperty('--story-reveal', `${Math.min(110, 28 + progress * 88)}%`);
        track.progress = progress;
      }
      track.draw?.(progress, motion.matches);
    }
  }

  function setMode() {
    for (const track of tracks) {
      if (track.stage >= 0) track.manualStage = track.stage;
      track.root.classList.toggle('is-scroll-driven', !motion.matches && tallViewport.matches);
    }
    scheduleFrame();
  }

  for (const root of document.querySelectorAll('[data-philosophy-track]')) {
    const card = root.querySelector('.philosophy-card');
    const controls = root.querySelector('.philosophy-card-controls');
    const panels = Array.from(root.querySelectorAll('[data-philosophy-panel]'));
    const buttons = Array.from(controls.querySelectorAll('button'));
    const track = { root, card, panels, buttons, stage: -1, progress: -1, manualStage: 0 };
    tracks.push(track);
    root.classList.add('is-interactive');
    controls.hidden = false;
    if (root.dataset.philosophyTrack === 'pyramid') track.draw = createPyramid(root, scheduleFrame);

    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        track.manualStage = index;
        if (root.classList.contains('is-scroll-driven')) {
          const rect = root.getBoundingClientRect();
          const top = Number.parseFloat(getComputedStyle(card).top);
          const travel = rect.height - card.offsetHeight;
          window.scrollTo({ top: window.scrollY + rect.top - top + travel * index / 3, behavior: 'instant' });
        }
        scheduleFrame();
      });
    });
  }

  window.addEventListener('scroll', scheduleFrame, { passive: true });
  window.addEventListener('resize', scheduleFrame, { passive: true });
  motion.addEventListener('change', setMode);
  tallViewport.addEventListener('change', setMode);
  setMode();
})();
