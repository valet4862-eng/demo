// Часы работы из 2ГИС: Пн–Пт 10:00–19:00, Сб и Вс выходной. Время — челябинское (UTC+5).
const HOURS = { 1: [10, 19], 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19] };
const DAYS = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];

function chelyabinskNow() {
  const now = new Date();
  return new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 5 * 3600000);
}

function updateStatus() {
  const now = chelyabinskNow();
  const day = now.getDay();
  const hour = now.getHours() + now.getMinutes() / 60;
  const status = document.getElementById('status');
  const text = document.getElementById('status-text');
  const today = HOURS[day];

  document.querySelectorAll('#hours tr').forEach(function (row) {
    row.classList.toggle('is-today', Number(row.dataset.day) === day);
  });

  if (today && hour >= today[0] && hour < today[1]) {
    status.className = 'status is-open';
    text.textContent = 'Открыто до ' + today[1] + ':00';
    return;
  }
  // Ищем ближайший рабочий день.
  for (let i = 0; i < 8; i++) {
    const d = (day + i) % 7;
    const h = HOURS[d];
    if (!h) continue;
    if (i === 0 && hour >= h[0]) continue;
    status.className = 'status is-closed';
    const when = i === 0 ? 'сегодня' : i === 1 ? 'завтра' : 'в ' + DAYS[d];
    text.textContent = 'Закрыто, откроется ' + when + ' в ' + h[0] + ':00';
    return;
  }
}

updateStatus();
setInterval(updateStatus, 60000);

// Цифры докручиваются от нуля (5,0 · 218 · 12 · 3).
const countObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) return;
    countObserver.unobserve(entry.target);
    const el = entry.target;
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.dec || '0', 10);
    const start = performance.now();
    (function tick(now) {
      const k = Math.min(1, (now - start) / 1600);
      const v = end * (1 - Math.pow(1 - k, 3));
      el.textContent = v.toFixed(dec).replace('.', ',');
      if (k < 1) requestAnimationFrame(tick);
    })(start);
  });
}, { threshold: 0.6 });
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('[data-count]').forEach(function (el) { countObserver.observe(el); });
}

