/* ---------- v4 · calm: colour themes ---------- */
const ACCENTS = [['crimson', '#C41E3A', 'قرمزي'], ['rose', '#C2547A', 'وردي'], ['plum', '#7B3F9E', 'بنفسجي'], ['navy', '#2C4F9E', 'كحلي'], ['teal', '#1F7A6C', 'أخضر']];

/* ---------- v4.1 · motion & touches ---------- */
let LASTKEY = '', LASTI = -1, LASTPR = null;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const CALM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function afterRender(r) {
  // same screen re-drawn (e.g. picking an answer) → no entrance animation
  const ses = r.v === 'session' && SES, key = location.hash + (ses ? ':' + SES.i : '');
  document.body.classList.toggle('same', key === LASTKEY);
  document.body.dataset.dir = ses && LASTI >= 0 && key !== LASTKEY ? (SES.i > LASTI ? 'fwd' : SES.i < LASTI ? 'back' : '') : '';
  LASTKEY = key; LASTI = ses ? SES.i : -1;
  // progress bar grows from where it was
  const pr = $('.ses-top .pr i');
  if (pr && LASTPR != null && !CALM()) { const w = pr.style.width; pr.style.transition = 'none'; pr.style.width = LASTPR; pr.offsetWidth; pr.style.transition = ''; pr.style.width = w; }
  LASTPR = pr ? pr.style.width : null;
  dress(r); polish(r); motion(r);
}
// ripple on buttons and answers
addEventListener('pointerdown', e => {
  if (CALM()) return;
  const b = e.target.closest('.btn, .opt:not([disabled]), .chip, .seg button, .tabbar a, .nav a'); if (!b) return;
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, dot = document.createElement('span');
  dot.className = 'rip'; dot.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
  b.style.overflow = 'hidden'; b.appendChild(dot); setTimeout(() => dot.remove(), 650);
}, { passive: true });
// header gets a shadow and tightens once you scroll
let SCR = false; // touch the page only when it really changes
addEventListener('scroll', () => { const s = scrollY > 10; if (s !== SCR || s !== document.body.classList.contains('scrolled')) { SCR = s; document.body.classList.toggle('scrolled', s); } }, { passive: true });

/* ---------- page headers: the colour and the disc of a station ---------- */
const PH_D = { sums: 'path', sum: 'path', bank: 'micro', review: 'phar', cards: 'para', mistakes: 'micro', saved: 'path', dash: 'phar', lab: 'micro', scope: 'path', duel: 'para', break: 'para' };
function dress(r) {
  const ph = $('#app .ph'); if (!ph || ph.dataset.k) return;
  ph.dataset.k = document.body.dataset.k || 'path';
  ph.insertAdjacentHTML('beforeend', `<img class="ph-disc" src="img/home/m_${ph.dataset.k}.webp" alt="" width="380" height="380" decoding="async">`);
}
