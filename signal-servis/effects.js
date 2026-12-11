// Эффекты сайта. Идеи взяты из бесплатных библиотек reactbits.dev и magicui.design
// и переписаны на чистый JS. Список и описание — в inspiration/README.md.
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let mx = -9999, my = -9999, queued = false;
  const onFrame = [];

  // Один общий обработчик движения мыши: все эффекты пересчитываются раз за кадр.
  // Эти эффекты двигаются только вслед за курсором, поэтому работают и при «уменьшить движение».
  if (finePointer) {
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(tick); }
    }, { passive: true });
    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(tick); }
    }, { passive: true });
  }
  function tick() { queued = false; onFrame.forEach(function (fn) { fn(); }); }

  // 1. Variable Proximity (reactbits): буквы заголовков худеют рядом с курсором.
  //    Ширина каждой буквы закреплена, поэтому строки и абзацы под заголовком не сдвигаются.
  function splitLetters(root) {
    const out = [];
    (function walk(node) {
      Array.from(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (word) {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(word)); return; }
            const w = document.createElement('span'); w.className = 'pw';
            Array.from(word).forEach(function (ch) {
              const s = document.createElement('span'); s.className = 'px'; s.textContent = ch;
              w.appendChild(s); out.push(s);
            });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(root);
    return out;
  }
  if (finePointer) document.fonts.ready.then(function () {
    document.querySelectorAll('[data-prox]').forEach(function (title) {
      title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
      const base = parseInt(getComputedStyle(title).fontWeight, 10) || 500;
      const target = 100; // самая тонкая толщина шрифта
      const letters = splitLetters(title);
      // Замеряем ширину каждой буквы в обычной толщине и закрепляем её
      function lock() {
        letters.forEach(function (s) { s.style.width = ''; s.style.setProperty('--w', base); });
        const ws = letters.map(function (s) { return s.getBoundingClientRect().width; });
        letters.forEach(function (s, i) { s.style.width = ws[i] + 'px'; });
      }
      letters.forEach(function (s) { s.setAttribute('aria-hidden', 'true'); });
      lock();
      let rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(lock, 150); });
      const radius = 170;
      onFrame.push(function () {
        const box = title.getBoundingClientRect();
        if (box.bottom < -radius || box.top > innerHeight + radius) return;
        letters.forEach(function (s) {
          const r = s.getBoundingClientRect();
          const d = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
          const k = Math.max(0, 1 - d / radius);
          s.style.setProperty('--w', Math.round(base + (target - base) * k * k));
        });
      });
    });
  });

  // 2. Text Pressure (reactbits): огромное «СИГНАЛ» в подвале — буквы под курсором
  //    становятся жирными и вытягиваются вверх, остальные остаются тонкими.
  const big = document.querySelector('.bigword');
  if (big && finePointer) {
    const chars = Array.from(big.children);
    onFrame.push(function () {
      const box = big.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const near = my > box.top - 200 && my < box.bottom + 120;
      chars.forEach(function (s) {
        const r = s.getBoundingClientRect();
        const d = Math.abs(mx - (r.left + r.width / 2));
        const k = near ? Math.max(0, 1 - d / (box.width * 0.28)) : 0;
        s.style.setProperty('--w', Math.round(100 + 600 * k)); // у IBM Plex толщина от 100 до 700
        s.style.setProperty('--sy', (1 + 0.18 * k).toFixed(3));
      });
    });
  }
})();
