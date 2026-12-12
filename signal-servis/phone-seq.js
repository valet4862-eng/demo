// Телефон на первом экране: 240 кадров, отрендеренных в Blender (Cycles).
// Прокрутка листает кадры: телефон (модель iPhone 17 Pro с Sketchfab) делает оборот, раскрывается на две половинки, детали разлетаются.
const N = 240;
const canvas = document.getElementById('phone-canvas');
const stage = document.querySelector('.stage');
const labelsBox = document.getElementById('phone-labels');
const g = canvas.getContext('2d');
const frames = new Array(N);
const state = { f: 0 };
let labels = null;
let rect = { x: 0, y: 0, s: 0 };

function src(i) { return 'assets/phone/f' + String(i + 1).padStart(3, '0') + '.webp'; }

function load(i) {
  if (frames[i]) return frames[i];
  const img = new Image();
  img.decoding = 'async';
  img.src = src(i);
  // Распаковываем кадр заранее, в фоне — иначе браузер делает это прямо во время прокрутки и она дёргается
  img.addEventListener('load', function () { if (img.decode) img.decode().catch(function () {}); }, { once: true });
  img.onload = function () { if (Math.round(state.f) === i) draw(); };
  frames[i] = img;
  return img;
}

// Сначала первый кадр, затем остальные по порядку — чтобы прокрутка не дёргалась.
load(0).onload = function () { draw(); stage.classList.add('is-ready'); };
// Грузим по 6 кадров одновременно — 240 кадров успевают подгрузиться, пока человек смотрит первый экран.
let next = 1;
function preload() {
  if (next >= N) return;
  const img = load(next++);
  img.addEventListener('load', preload, { once: true });
  img.addEventListener('error', preload, { once: true });
}
for (let k = 0; k < 6; k++) preload();

fetch('assets/phone/labels.json').then(function (r) { return r.json(); }).then(function (data) {
  labels = Object.keys(data.parts).map(function (k) {
    const el = document.createElement('span');
    el.className = 'plabel';
    el.textContent = data.parts[k].label;
    labelsBox.appendChild(el);
    return { el: el, xy: data.parts[k].xy };
  });
  draw();
}).catch(function () {});

function layout() {
  const dpr = Math.min(window.devicePixelRatio, 1.5);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingQuality = 'medium';
  // Телефон всегда по центру, текст — по краям.
  if (w >= 1000) {
    const s = Math.min(w * 0.62, h * 1.12);
    rect = { x: w / 2 - s / 2, y: h * 0.52 - s / 2, s: s };
  } else {
    const s = Math.min(w * 1.02, h * 0.62);
    rect = { x: w / 2 - s / 2, y: h * 0.56 - s / 2, s: s };
  }
  draw();
}

function nearestLoaded(i) {
  for (let d = 0; d < N; d++) {
    const a = frames[i - d], b = frames[i + d];
    if (a && a.complete && a.naturalWidth) return a;
    if (b && b.complete && b.naturalWidth) return b;
  }
  return null;
}

function draw() {
  const i = Math.max(0, Math.min(N - 1, Math.round(state.f)));
  const img = nearestLoaded(i);
  // Чистим весь холст в реальных пикселях, чтобы старые кадры не оставляли следов
  const dpr = canvas.width / Math.max(1, canvas.clientWidth);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingQuality = 'medium';
  if (img) g.drawImage(img, rect.x, rect.y, rect.s, rect.s);
  if (!labels) return;
  // Подписи появляются, когда телефон разобран.
  const op = Math.max(0, Math.min(1, (state.f - 196) / 20));
  labels.forEach(function (l) {
    const p = l.xy[i];
    l.el.style.opacity = op.toFixed(2);
    l.el.style.transform = 'translate(' + (rect.x + p[0] * rect.s).toFixed(1) + 'px,' + (rect.y + p[1] * rect.s).toFixed(1) + 'px)';
  });
}

// Рисуем не чаще раза за кадр экрана и только когда кадр телефона сменился
let shown = -1, queued = false;
function requestDraw() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(function () {
    queued = false;
    const i = Math.round(state.f);
    if (i === shown) return;
    shown = i;
    draw();
  });
}

window.addEventListener('resize', function () { shown = -1; layout(); });
layout();

gsap.registerPlugin(ScrollTrigger);
const tl = gsap.timeline({
  scrollTrigger: { trigger: stage, start: 'top top', end: '+=280%', scrub: 1, pin: true },
  defaults: { ease: 'none' },
});
tl.to(state, { f: N - 1, duration: 1, onUpdate: requestDraw }, 0)
  .to('.stage__intro', { opacity: 0, y: -30, duration: 0.12 }, 0.06)
  .fromTo('.stage__outro', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.12 }, 0.86);
