/* passcode check, written by tools/passcode.py; null = open to everyone */
const LOCK = null;

'use strict';
/* Shift!‎ · v3 · made by Mohamed Ellayet */
const D = window.MMR;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now(), DAY = 864e5;
const today = (t = now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const AR_NUM = n => n; // keep western digits like the original
const qn = n => n === 1 ? 'سؤال' : n === 2 ? 'سؤالين' : n <= 10 ? 'أسئلة' : 'سؤال';
const nq = n => n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالين' : `${n} ${qn(n)}`;

const SUBJ = Object.fromEntries(D.subjects.map(s => [s.id, s]));
const LEC = Object.fromEntries(D.lectures.map(l => [l.id, l]));
const SUM = Object.fromEntries(D.sums.map(s => [s.id, s]));
const CLOSED = g => (D.closed || []).includes(g); // groups hidden while they are reviewed: saved answers stay in S and come back with them
const Q = D.questions.filter(q => !CLOSED(LEC[q.lec].g)), QI = Object.fromEntries(Q.map(q => [q.id, q]));
const LECS = D.lectures.filter(l => !CLOSED(l.g)), SOONB = '<em class="soon">قريباً</em>';
const byLec = Object.fromEntries(D.lectures.map(l => [l.id, []])); Q.forEach(q => byLec[q.lec].push(q.id));
const lecsOf = s => D.lectures.filter(l => l.s === s);
const idsOfS = s => Q.filter(q => LEC[q.lec].s === s).map(q => q.id);
const SRC = { final: 'End & Final', azza: 'Dr. Azza', week: 'Weekly', prac: 'Practical' };
const GRP = { final: 'الفاينال', prac: 'العملي' }; // lecture groups

/* ---------- state ---------- */
const KEY = 'mmr-v3';
const blank = () => ({ a: {}, srs: {}, flag: {}, note: {}, days: {}, time: {}, read: {}, chk: {}, lab: {}, osce: [], last: null, lastSum: null, duels: {}, istg: { total: 0, cur: 0, trees: 0, days: {}, phr: 0 },
  set: { theme: 'auto', goal: 40, shuffle: true, exam: '', fs: 1, conf: true } });
let S = blank();
try { const raw = localStorage.getItem(KEY) || localStorage.getItem('mmr-v1'); if (raw) { const o = JSON.parse(raw); S = Object.assign(blank(), o); S.set = Object.assign(blank().set, o.set || {}); S.istg = Object.assign(blank().istg, o.istg || {}); } } catch (e) {}
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 150); syncSoon(); };

/* Short-run review built for the 10 days before the exam:
   wrong / "مش عارف" → back in review right away · guessed → after 12 hours
   right in review → box up: 1 → 2 → 3 → 5 days · nothing is pushed past the day before the exam */
const EXAMS = [{ d: '2027-01-10', n: 'امتحان العملي', g: 'prac' }, { d: '2027-01-18', n: 'الفاينال', g: 'final' }];
const isoDay = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const ownExam = () => S.set.exam && S.set.exam >= isoDay() ? S.set.exam : ''; // a date the student set; ignored once it's past
const nextExam = () => EXAMS.find(e => e.d >= isoDay()) || EXAMS[EXAMS.length - 1];
const examDay = () => ownExam() || nextExam().d;
const examName = () => ownExam() ? 'الامتحان' : nextExam().n;
const examOf = id => { const e = QI[id] && EXAMS.find(x => x.g === LEC[QI[id].lec].g); return ownExam() || (e ? e.d : examDay()); };
const BOX = [0, 0, 1, 2, 3, 5]; // days, by box
const lastCall = id => new Date(examOf(id) + 'T08:00').getTime() - DAY; // morning of the day before
const capD = (d, id) => { const c = lastCall(id); return c > now() ? Math.min(d, c) : d; };
function schedule(id, g) { // 0 wrong · 1 guess/hard · 2 good · 3 easy
  if (!S.srs[id] && g >= 2) return; // right first time → no need to review it
  const r = S.srs[id] || { b: 0, d: 0 };
  if (g === 0) { r.b = 1; r.d = now(); }
  else if (g === 1) { r.b = Math.max(1, r.b); r.d = now() + DAY / 2; }
  else { r.b = Math.min(5, r.b + (g === 3 ? 2 : 1)); r.d = now() + BOX[r.b] * DAY; }
  r.d = capD(r.d, id); S.srs[id] = r; save();
}
Object.keys(S.srs).forEach(id => { if (!QI[id]) return; const r = S.srs[id]; r.d = capD(r.d, id); }); // pull old long gaps (7, 16, 35 days) back inside the exam window
const due = () => Object.keys(S.srs).filter(id => QI[id] && S.srs[id].d <= now());
function record(id, res, pick) {
  S.a[id] = { r: res, t: now(), p: pick, n: ((S.a[id] && S.a[id].n) || 0) + 1 };
  const d = today(); S.days[d] = (S.days[d] || 0) + 1;
  schedule(id, res === 'ok' ? 2 : res === 'g' ? 1 : 0);
  S.last = { lec: QI[id].lec, t: now() }; save();
}
const st = id => S.a[id] ? S.a[id].r : '';
function agg(ids) {
  let ok = 0, bad = 0, g = 0; ids.forEach(id => { const r = st(id); if (r === 'ok') ok++; else if (r === 'bad') bad++; else if (r === 'g') g++; });
  const done = ok + bad + g; return { n: ids.length, ok, bad, g, done, acc: pct(ok, done), mast: pct(ok, ids.length) };
}
function streak() { let n = 0, t = now(); if (!S.days[today(t)]) t -= DAY; while (S.days[today(t)]) { n++; t -= DAY; } return n; }
const mistakes = () => Q.filter(q => ['bad', 'g'].includes(st(q.id))).map(q => q.id);

/* ---------- icons ---------- */
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/><path d="M8 7h8M8 11h6"/>',
  qs: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  review: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  mist: '<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  dash: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', play: '<path d="M7 4.5v15l12-7.5z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', star: '<path d="m12 3 2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.8z"/>',
  fire: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  cards: '<rect x="3" y="6" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>', arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>', chevL: '<path d="m15 6-6 6 6 6"/>', chevR: '<path d="m9 6 6 6-6 6"/>',
  speaker: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>', note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>', pause: '<path d="M8 5v14M16 5v14"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', exam: '<path d="M9 4h6M9 4a2 2 0 0 0-2 2v0H5v15h14V6h-2a2 2 0 0 0-2-2"/><path d="m9 13 2 2 4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', text: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>', bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', leaf: '<path d="M5 19c0-8.5 5.5-14 15-15-.5 9.5-6.5 15-15 15z"/><path d="M5 19 14 10"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
};
const ic = (n, sw = 2) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

function applyTheme() {
  const t = S.set.theme; const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.setProperty('--fs', S.set.fs || 1);
  document.documentElement.dataset.accent = S.set.accent || 'crimson';
}
const isDark = () => document.documentElement.dataset.theme === 'dark';
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.set.theme === 'auto') applyTheme(); });

/* ---------- shell ---------- */
const LOGO = '<svg class="lg" viewBox="0 0 40 40" aria-hidden="true"><path d="M7 21.5h5.6l3.2-9 5 15.5 3.1-6.5H33M28.4 16.9 33 21.5l-4.6 4.6"/></svg>';
const NAV = [['', 'الرئيسية', 'home'], ['sums', 'الملخصات والتأكيدات', 'book'], ['bank', 'بنك الأسئلة', 'qs'], ['review', 'المراجعة', 'review'], ['mistakes', 'غلطاتي', 'mist'], ['dash', 'الداشبورد', 'dash']];
const TABS = [['', 'الرئيسية', 'home'], ['sums', 'الملخصات', 'book'], ['bank', 'الأسئلة', 'qs'], ['review', 'المراجعة', 'review'], ['more', 'المزيد', 'more']];
function shell() {
  document.body.insertAdjacentHTML('afterbegin', `
  <header class="top"><div class="top-in">
    <a class="brand" href="#/" aria-label="Shift!‎"><span class="mark">${LOGO}</span><span><b>Shift!‎</b><small>Foundation 2 · العملي والفاينال</small></span></a>
    <nav class="nav" id="nav"></nav>
    <div class="tools"><button class="tbtn" id="b-sync" aria-label="حسابك">${ic('user')}</button><button class="tbtn" id="b-brk" title="استراحة استغفار">${ic('leaf')}</button><button class="tbtn" id="b-search" title="بحث (Ctrl K)">${ic('search')}</button><button class="tbtn" id="b-theme" title="الثيم">${ic('moon')}</button></div>
  </div><div class="readbar"><i id="rbar"></i></div></header>
  <div class="amb" aria-hidden="true"><i></i><i></i></div>
  <main id="app"></main>
  <footer class="foot"><span class="mark sm">${LOGO}</span><span class="disp">Shift!‎</span><span>Foundation 2 · ${Q.length} سؤال · ${D.sums.length} ملخص</span><span class="by">Made with <i class="hrt">♥</i> by <b>Mohamed Ellayet</b></span></footer>
  <nav class="tabbar" id="tabbar"></nav>`);
  $('#b-search').onclick = palette; $('#b-sync').onclick = syncUI; $('#b-brk').onclick = () => go('#/break');
  $('#b-theme').onclick = () => themeFlip(() => { S.set.theme = isDark() ? 'light' : 'dark'; save(); applyTheme(); paintNav(); $('#b-theme').classList.remove('spin'); void $('#b-theme').offsetWidth; $('#b-theme').classList.add('spin'); });
}
function paintNav() {
  const r = route().v; const dn = due().length, mi = mistakes().length;
  const on = k => r === k || (k === 'sums' && r === 'sum') || (k === 'bank' && ['bank', 'session', 'results', 'lab', 'scope', 'osce'].includes(r)) || (k === 'review' && r === 'cards') || (k === 'more' && ['more', 'settings', 'saved', 'mistakes', 'dash', 'break'].includes(r));
  const cnt = k => k === 'review' && dn ? `<span class="cnt">${dn}</span>` : k === 'mistakes' && mi ? `<span class="cnt">${mi}</span>` : '';
  $('#nav').innerHTML = NAV.map(([k, t, i]) => `<a href="#/${k}" class="${(r === k || (k === 'sums' && r === 'sum') || (k === 'bank' && ['session', 'results'].includes(r)) || (k === 'review' && r === 'cards')) ? 'on' : ''}">${ic(i)}<span>${t}</span>${cnt(k)}</a>`).join('');
  $('#tabbar').innerHTML = TABS.map(([k, t, i]) => `<a href="#/${k}" class="${on(k) ? 'on' : ''}">${ic(i)}<span>${t}</span>${cnt(k)}</a>`).join('');
  $('#b-theme').innerHTML = ic(isDark() ? 'sun' : 'moon');
}
function toast(m) { $$('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2700); }
function route() { const h = (location.hash || '#/').slice(2); const [path, qs] = h.split('?'); const p = path.split('/').filter(Boolean); return { v: p[0] || '', p: p.slice(1), q: new URLSearchParams(qs || '') }; }
const go = h => { if (location.hash === h) render(); else location.hash = h; };
let SES = null, cleanup = [];
const app = () => $('#app');
function render() {
  cleanup.forEach(f => f()); cleanup = [];
  const r = route();
  const V = { '': vHome, sums: vSums, sum: vSum, bank: vBank, session: vSession, results: vResults, review: vReview, cards: vCards, mistakes: vMistakes, saved: vSaved, dash: vDash, settings: vSettings, more: vMore, break: vBreak, duel: vDuel, lobby: vLobby, lab: vLab, osce: vOsce, scope: vScope, visitors: vVisitors };
  if (r.v !== 'session' && SES && !SES.finished && SES.mode !== 'exam') SES = SES; // keep practice resumable
  document.body.classList.toggle('in-session', r.v === 'session' || r.v === 'cards' || (r.v === 'osce' && r.p[0] === 'run'));
  document.body.classList.toggle('home', !V[r.v] || !r.v); document.body.classList.toggle('scrolled', false); document.body.dataset.k = V[r.v] && r.v ? (r.v === 'sum' && SUM[r.p[0]] ? SUM[r.p[0]].s : r.v === 'bank' && SUBJ[r.p[0]] ? r.p[0] : PH_D[r.v] || (r.v === 'session' && SES && SES.ids && QI[SES.ids[SES.i]] ? LEC[QI[SES.ids[SES.i]].lec].s : 'path')) : SHIFTS[SHI]; document.body.classList.toggle('plain', ['session', 'osce', 'sum', 'lab', 'scope', 'cards'].includes(r.v));
  $('#rbar').style.width = '0';
  (V[r.v] || vHome)(r);
  paintNav(); afterRender(r);
  if (!r.q.get('keep')) window.scrollTo({ top: 0 });
}
const view = (html, cls = '') => { app().innerHTML = `<div class="view ${cls}">${html}</div>`; return app().firstElementChild; };
const ring = (p, c = 'var(--crimson)', label, cls = '') => `<div class="ring ${cls}" style="--p:${p};--c:${c}"><b>${label == null ? p + '%' : label}</b></div>`;
const stack = a => `<div class="bar"><i style="width:${pct(a.ok, a.n)}%;background:var(--ok)"></i><i style="width:${pct(a.g, a.n)}%;background:var(--guess)"></i><i style="width:${pct(a.bad, a.n)}%;background:var(--bad)"></i></div>`;
const legend = () => `<div class="legend"><span><i style="background:var(--ok)"></i>صح</span><span><i style="background:var(--guess)"></i>تخمين</span><span><i style="background:var(--bad)"></i>غلط</span><span><i style="background:var(--paper-2)"></i>لسه</span></div>`;
const lecName = l => `${SUBJ[l.s].short} · ${l.label}`;
const sumRead = id => { const s = SUM[id]; const r = S.read[id] || {}; return pct(s.secs.filter((x, i) => r[i]).length, s.secs.length); };
const sumsOfS = s => D.sums.filter(x => x.s === s);
const words = s => s.secs.reduce((n, x) => n + x.blocks.map(b => JSON.stringify(b)).join(' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length * .85, 0);

/* ---------- sync between devices ----------
   One private code per person. Progress is always saved on the device first; the server only holds a merged copy.
   Every merge is three-way (last synced copy · this device · server), so answers from both devices are kept
   and counters (daily questions, trees…) add up instead of overwriting each other. */
const SYNC_URL = 'https://mmr-sync.support46.workers.dev/v1', SKEY = 'mmr-sync', ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const clone = o => JSON.parse(JSON.stringify(o));
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { if (v[k] !== undefined) o[k] = canon(v[k]); return o; }, {}) : v;
const same = (x, y) => JSON.stringify(canon(x)) === JSON.stringify(canon(y));
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);

function mergeState(base, L, R, wipe, treeN) {
  const b0 = base || {}, first = !base;
  // two devices that already share identical answers were copied from each other → don't add their counters twice
  const twin = first && Object.keys(L.a || {}).some(k => R.a && R.a[k] && R.a[k].t && R.a[k].t === L.a[k].t);
  const cnt = (b, l, r) => { b = +b || 0; l = +l || 0; r = +r || 0; if (first) return twin ? Math.max(l, r) : l + r; return Math.max(0, r + (wipe ? l - b : Math.max(0, l - b))); };
  const cmap = (b, l, r) => { const o = {}; b = b || {}; l = l || {}; r = r || {}; new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => { const v = cnt(b[k], l[k], r[k]); if (v) o[k] = v; }); return o; };
  const map = (b, l, r, both, del) => {
    const o = {}; b = b || {}; l = l || {}; r = r || {};
    new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => {
      const inL = k in l, inR = k in r, inB = k in b;
      if (inL && inR) o[k] = same(l[k], r[k]) ? r[k] : both(b[k], l[k], r[k], k);
      else if (inL) { if (!(inB && same(l[k], b[k]))) o[k] = l[k]; }          // gone on the server: only drop it if untouched here
      else if (!(inB && (del || wipe) && same(r[k], b[k]))) o[k] = r[k];      // missing here: never treat as a delete unless it was meant
    });
    return o;
  };
  const pick = (b, l, r) => same(l, b) ? r : same(r, b) ? l : l;
  const flags = (b, l, r) => map(b, l, r, (b1, l1, r1) => same(l1, b1) ? r1 : same(r1, b1) ? l1 : l1 || r1);
  const later = (l, r, f = 't') => !l ? r : !r ? l : (l[f] || 0) > (r[f] || 0) ? l : r;
  const at = (s, k) => (s.a && s.a[k] && s.a[k].t) || 0;
  const M = {};
  // anything not listed below: whichever side changed
  new Set([...Object.keys(L), ...Object.keys(R)]).forEach(k => { M[k] = !(k in R) ? L[k] : !(k in L) ? R[k] : pick(b0[k], L[k], R[k]); });
  M.a = map(b0.a, L.a, R.a, (b, l, r) => { const w = Object.assign({}, later(l, r)), n = cnt(b && b.n, l.n, r.n); if (n) w.n = n; return w; });
  M.srs = map(b0.srs, L.srs, R.srs, (b, l, r, k) => same(l, b) ? r : same(r, b) ? l : at(L, k) !== at(R, k) ? (at(L, k) > at(R, k) ? l : r) : l.d < r.d ? l : r);
  M.flag = map(b0.flag, L.flag, R.flag, (b, l, r) => l || r, true);
  M.note = map(b0.note, L.note, R.note, (b, l, r) => same(l, b) ? r : same(r, b) ? l : l.includes(r) ? l : r.includes(l) ? r : r + '\n' + l, true);
  M.lab = map(b0.lab, L.lab, R.lab, (b, l, r) => later(l, r));
  { const by = {}; [...(wipe ? [] : R.osce || []), ...(L.osce || [])].forEach(x => { by[x.t] = x; }); M.osce = Object.values(by).sort((a, b) => a.t - b.t).slice(-20); }
  M.days = cmap(b0.days, L.days, R.days); M.time = cmap(b0.time, L.time, R.time);
  M.read = map(b0.read, L.read, R.read, flags); M.chk = map(b0.chk, L.chk, R.chk, flags);
  M.duels = map(b0.duels, L.duels, R.duels, (b, l, r) => { const w = later(l, r, 'at'), x = w === l ? r : l; return Object.assign({}, x, w, { me: w.me && w.me.m ? w.me : x.me && x.me.m ? x.me : w.me || x.me, opp: w.opp || x.opp || null }); });
  M.last = wipe ? L.last : later(L.last, R.last); M.lastSum = wipe ? L.lastSum : later(L.lastSum, R.lastSum);
  const bi = b0.istg || {}, li = L.istg || {}, ri = R.istg || {}, N = treeN || 33, sum = x => (+x.trees || 0) * N + (+x.cur || 0), T = cnt(sum(bi), sum(li), sum(ri));
  M.istg = { total: cnt(bi.total, li.total, ri.total), trees: Math.floor(T / N), cur: T % N, days: cmap(bi.days, li.days, ri.days), phr: (first ? li.phr || ri.phr : pick(bi.phr, li.phr, ri.phr)) || 0 };
  const dset = blank().set, ls = L.set || {}, rs = R.set || {}, bs = b0.set || dset; M.set = {};
  new Set([...Object.keys(ls), ...Object.keys(rs)]).forEach(k => { M.set[k] = !(k in rs) ? ls[k] : !(k in ls) ? rs[k] : pick(bs[k], ls[k], rs[k]); });
  return M;
}

/* --- plumbing --- */
const SY = { on: false, st: 'idle', busy: false, again: false, t: null };
const sRec = () => { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } };
const sPut = r => localStorage.setItem(SKEY, JSON.stringify(r));
const flush = () => { clearTimeout(saveT); localStorage.setItem(KEY, JSON.stringify(S)); };
const upState = () => { const o = clone(S); delete o.set.theme; delete o.set.fs; delete o.$p; return o; }; // theme + text size stay per device
// write into the live objects (open screens hold references to them)
function fill(t, s) { Object.keys(t).forEach(k => { if (!(k in s)) delete t[k]; }); Object.keys(s).forEach(k => { if (isObj(t[k]) && isObj(s[k])) fill(t[k], s[k]); else t[k] = s[k]; }); }
function adopt(m) { const st = { theme: S.set.theme, fs: S.set.fs }; m = clone(m); delete m.$p; m.set = Object.assign(m.set || {}, st); fill(S, m); }
const fmtCode = c => 'MMR-' + c.match(/.{4}/g).join('-');
const syRead = s => { let c = String(s).toUpperCase().replace(/[^0-9A-Z]/g, ''); if (c.length > 12 && c.startsWith('MMR')) c = c.slice(3); c = c.replace(/O/g, '0').replace(/[IL]/g, '1'); return c.length === 12 && [...c].every(x => ABC.includes(x)) ? c : ''; };
const newCode = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => ABC[b & 31]).join('');
async function api(method, code, rev, body) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch(SYNC_URL, { method, body, signal: ac.signal, cache: 'no-store', keepalive: !!body && body.length < 20000, headers: Object.assign({ Authorization: 'Bearer ' + code, 'X-Rev': String(rev || 0) }, body ? { 'Content-Type': 'application/json' } : {}) });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  } catch (e) { return { s: 0, j: {} }; } finally { clearTimeout(t); }
}
function setSt(s) { SY.st = s; const b = $('#b-sync'); if (b) { b.dataset.st = SY.on ? s : 'off'; b.title = !SY.on ? 'اعمل حساب أو ادخل' : s === 'ok' ? 'حسابك · تقدّمك محفوظ' : s === 'err' ? 'مستني النت' : 'بيتحفظ…'; } const m = $('#sy-st'); if (m) m.innerHTML = syLine(); }
function absorb(rec, j) { // server copy → merge into this device
  const hit = (rec.pend || []).slice().reverse().find(p => (j.data.$p || []).includes(p.id));
  const before = upState(), m = mergeState(hit ? hit.data : rec.base, before, j.data, rec.wipe, TREE_N);
  adopt(m); rec.base = j.data; rec.rev = j.rev; rec.pend = []; rec.old = []; flush(); sPut(rec);
  if (!same(before, upState())) redraw();
}
function redraw() {
  applyTheme(); paintNav(); const v = route().v;
  if (['', 'sums', 'bank', 'review', 'mistakes', 'saved', 'dash', 'more'].includes(v) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { const y = scrollY; render(); scrollTo(0, y); }
}
async function syncRun(pull) {
  for (let i = 0; i < 6; i++) {
    let rec = sRec(); if (!rec) { SY.on = false; return 'off'; }
    const strip = o => { if (!o) return o; const c = Object.assign({}, o); delete c.$p; return c; };
    if (pull || (rec.pend || []).length) {
      const r = await api('GET', rec.code, rec.rev); rec = sRec(); if (!rec) return 'off';
      if (r.s === 404 && rec.rev) { rec.rev = 0; rec.base = null; rec.pend = []; sPut(rec); pull = false; continue; } // server copy gone → put ours back
      if (r.s !== 200 && r.s !== 404) return 'err';
      pull = false;
      if (r.j.data) { absorb(rec, r.j); continue; }
      rec.old = (rec.pend || []).slice(-1); rec.pend = []; sPut(rec); // that upload never landed (as far as we can see)
    }
    const snap = upState();
    if (rec.rev && same(snap, strip(rec.base)) && !rec.wipe) { rec.t = now(); sPut(rec); return 'ok'; }
    const id = newCode(); snap.$p = [...((rec.base && rec.base.$p) || []), id].slice(-12);
    const wz = rec.wipe, old = rec.old || []; rec.pend = [...old, { id, data: snap }]; flush(); sPut(rec);
    const r = await api('PUT', rec.code, rec.rev, JSON.stringify(snap)); rec = sRec(); if (!rec) return 'off';
    if (r.s === 200) { rec.base = snap; rec.rev = r.j.rev; rec.pend = []; rec.old = []; if (rec.wipe === wz) rec.wipe = 0; rec.t = now(); sPut(rec); if (same(upState(), strip(snap))) return 'ok'; continue; }
    if (r.s === 409) { absorb(rec, r.j); continue; }
    if (r.s === 404) { rec.rev = 0; rec.base = null; rec.pend = []; sPut(rec); continue; }
    return 'err';
  }
  return 'err';
}
async function syncNow(pull = true) {
  if (!SY.on) return 'off';
  if (S.istg.cur >= TREE_N) return syncSoon(4000); // a tree is being planted right now
  if (SY.busy) { SY.again = true; return SY.p; }
  clearTimeout(SY.t); SY.busy = true; setSt('busy');
  const job = () => syncRun(pull).catch(() => 'err');
  SY.p = navigator.locks ? navigator.locks.request('mmr-sync', job) : job();
  const res = await SY.p; SY.busy = false; setSt(res === 'ok' ? 'ok' : res === 'off' ? 'off' : 'err');
  if (SY.again) { SY.again = false; syncSoon(1500); } else if (res === 'err') syncSoon(30000);
  return res;
}
function syncSoon(ms = 6000) { if (!SY.on) return; clearTimeout(SY.t); SY.t = setTimeout(() => syncNow(false), ms); }
async function syncStart(code, join) { // join: the code must already exist
  let j = null;
  if (join) { const r = await api('GET', code, 0); if (r.s === 404) return 'none'; if (r.s !== 200) return 'err'; j = r.j; }
  flush(); localStorage.setItem('mmr-backup', JSON.stringify({ t: now(), s: S })); // this device exactly as it was
  let old = null; try { old = JSON.parse(localStorage.getItem('mmr-sync-old') || 'null'); } catch (e) {}
  const rec = old && old.code === code ? old : { code, rev: 0, base: null, pend: [], t: 0 };
  if (j) absorb(rec, j); else sPut(rec);
  SY.on = true; const res = await syncNow(false);
  if (res !== 'ok' && !join) { localStorage.removeItem(SKEY); SY.on = false; setSt('off'); return 'err'; }
  return 'ok';
}
function syncStop() { const r = sRec(); if (r) localStorage.setItem('mmr-sync-old', JSON.stringify(r)); localStorage.removeItem(SKEY); SY.on = false; clearTimeout(SY.t); setSt('off'); }
function syncWipe() { const r = sRec(); if (r) { r.wipe = now(); sPut(r); } }
function syncBoot() {
  SY.on = !!sRec(); setSt(SY.on ? 'busy' : 'off'); if (SY.on) syncNow(true);
  document.addEventListener('visibilitychange', () => { if (!SY.on) return; if (document.hidden) { flush(); syncNow(false); } else syncNow(true); });
  addEventListener('online', () => syncNow(true));
  addEventListener('storage', e => { // another tab on this device saved
    if (e.key === SKEY) { SY.on = !!sRec(); setSt(SY.on ? SY.st : 'off'); }
    if (e.key === KEY && e.newValue && document.hidden) try { const o = JSON.parse(e.newValue); fill(S, o); } catch (x) {}
  });
  setInterval(() => { if (SY.on && !document.hidden) syncNow(true); }, 120000);
}

/* --- account: a username and password that open the same private code on any device ---
   The password never leaves the device. Two keys come out of it: one is sent as proof, the other locks the code before it is stored. */
const TRYK = 'mmr-acc-try';
const lat = s => String(s).normalize('NFKC').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, d => d.charCodeAt(0) & 15); // Arabic and Latin digits are the same key on different keyboards
const acName = s => lat(s).replace(/[\u064B-\u065F\u0640]/g, '').trim().toLowerCase().normalize('NFKC').toLowerCase();
const b64 = u => btoa(String.fromCharCode(...u)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function acKeys(name, pw) {
  const te = new TextEncoder(), k = await crypto.subtle.importKey('raw', te.encode(lat(pw)), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('shift:' + name), iterations: 300000 }, k, 512));
  return { key: [...b.slice(0, 32)].map(x => x.toString(16).padStart(2, '0')).join(''), lock: await crypto.subtle.importKey('raw', b.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
const acBox = async (lock, code) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(new Uint8Array([...iv, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, lock, new TextEncoder().encode(code)))])); };
const acOpen = async (lock, box) => { const u = un64(box); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, lock, u.slice(12))); };
async function acApi(body, code) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
  try { const r = await fetch(SYNC_URL + '/user', { method: 'POST', cache: 'no-store', signal: ac.signal, body: JSON.stringify(body), headers: Object.assign({ 'Content-Type': 'application/json' }, code ? { Authorization: 'Bearer ' + code } : {}) }); return { s: r.status, j: await r.json().catch(() => ({})) }; } catch (e) { return { s: 0, j: {} }; } finally { clearTimeout(t); }
}
const setName = name => { const r = sRec(); if (r) { r.name = name; sPut(r); } };
const acErr = r => r.j.e === 'taken' ? 'الاسم ده محجوز. لو هو بتاعك ادخل من “عندي حساب”، أو جرّب اسم تاني.' : r.j.e === 'bad' ? 'الاسم أو الباسورد غلط.' : r.j.e === 'wait' ? `محاولات كتير غلط. جرّب تاني بعد ${r.j.m} دقيقة.` : r.s === 429 ? 'استنى دقيقة وجرّب تاني.' : r.s ? 'حصلت مشكلة عندنا. جرّب تاني.' : 'مقدرناش نوصل للنت. جرّب تاني.';
async function acNew(name, pw) { // '' = done, otherwise what went wrong
  const rec = sRec(); let tr = null; try { tr = JSON.parse(localStorage.getItem(TRYK)); } catch (e) {}
  const code = rec ? rec.code : tr && tr.name === name ? tr.code : newCode(); // same code again if the last answer got lost
  localStorage.setItem(TRYK, JSON.stringify({ name, code }));
  const k = await acKeys(name, pw), r = await acApi({ op: 'new', name, key: k.key, box: await acBox(k.lock, code) }, code);
  if (r.j.e === 'has') { setName(r.j.name); return `التقدّم ده عليه حساب بالفعل، اسمه ${r.j.name}.`; }
  if (r.s !== 200) return acErr(r);
  if (!rec && await syncStart(code, false) !== 'ok') { sPut({ code, rev: 0, base: null, pend: [], t: 0 }); SY.on = true; setSt('err'); syncSoon(5000); } // the account exists; the progress follows as soon as it can
  setName(name); localStorage.removeItem(TRYK); return '';
}
async function acIn(name, pw) { // → { code } or { err }
  const k = await acKeys(name, pw), r = await acApi({ op: 'in', name, key: k.key }); if (r.s !== 200) return { err: acErr(r) };
  try { return { code: await acOpen(k.lock, r.j.box) }; } catch (e) { return { err: 'حصلت مشكلة في فتح الحساب. جرّب تاني.' }; }
}
async function acSet(pw) { const rec = sRec(), k = await acKeys(rec.name, pw), r = await acApi({ op: 'set', name: rec.name, key: k.key, box: await acBox(k.lock, rec.code) }, rec.code); return r.s === 200 ? '' : acErr(r); }
const clearLocal = () => { const st = { theme: S.set.theme, fs: S.set.fs, accent: S.set.accent }, b = blank(); Object.assign(b.set, st); fill(S, clone(b)); SES = null; OS = null; flush(); };
const hasLocal = () => Object.keys(S.a).length || Object.keys(S.lab || {}).length || (S.osce || []).length || Object.keys(S.note).length;
const foreign = code => { let o = null; try { o = JSON.parse(localStorage.getItem('mmr-sync-old')); } catch (e) {} return !sRec() && hasLocal() && !(o && o.code === code); }; // progress on this device that isn't part of that account yet
async function acJoin(code, name, keep) { // keep: add this device's progress to the account
  const cur = sRec(); if (cur && cur.code === code) { if (name) setName(name); return ''; }
  const snap = clone(S); if (!keep) { localStorage.setItem('mmr-backup-old', JSON.stringify({ t: now(), s: snap })); clearLocal(); localStorage.removeItem('mmr-sync-old'); }
  let r = await syncStart(code, true); if (r === 'none' && name) r = await syncStart(code, false); // account made, first upload never arrived
  if (r !== 'ok') { if (!keep) { fill(S, snap); flush(); } return r === 'none' ? 'الكود ده مش موجود. راجعه حرف حرف.' : 'مقدرناش نوصل للنت. جرّب تاني.'; }
  if (name) setName(name); return '';
}

/* --- screens --- */
const ago = t => { const m = Math.round((now() - t) / 60000); return m < 1 ? 'دلوقتي' : m === 1 ? 'من دقيقة' : m < 60 ? `من ${m} دقيقة` : m < 1440 ? `من ${Math.round(m / 60)} ساعة` : `من ${Math.round(m / 1440)} يوم`; };
const syLine = () => { const r = sRec() || {}; return SY.st === 'busy' ? '<i class="dot w"></i>بيتحفظ…' : SY.st === 'err' ? `<i class="dot e"></i>مش قادر يوصل للنت. تقدّمك محفوظ هنا وهيترفع لوحده${r.t ? ' · آخر مرة ' + ago(r.t) : ''}` : `<i class="dot k"></i>تقدّمك محفوظ · آخر مرة ${r.t ? ago(r.t) : '—'}`; };
function syncUI(e, first) {
  if ($('.sy')) return;
  modal('<div class="sy" id="sy"></div>', m => {
    const box = $('#sy', m); box.parentElement.setAttribute('role', 'dialog'); box.parentElement.setAttribute('aria-label', 'حسابك');
    const art = `<div class="sy-art" aria-hidden="true"><span class="sy-d a"><svg viewBox="0 0 60 44"><rect x="2" y="2" width="56" height="40" rx="6"/><path d="M14 16h22M14 24h30"/></svg></span><svg class="sy-ln" viewBox="0 0 90 30"><path pathLength="100" d="M2 15C25 -4 65 34 88 15"/></svg><span class="sy-d b"><svg viewBox="0 0 30 50"><rect x="2" y="2" width="26" height="46" rx="6"/><path d="M9 14h12M9 22h9"/></svg></span></div>`;
    const alive = () => box.isConnected, busy = b => { $$('button,input', box).forEach(x => x.disabled = b); box.classList.toggle('wait', b); }, err = t => { busy(false); const e = $('#sy-e', box); if (e) e.textContent = t; };
    const pwF = (id, ac, lb) => `<label class="ac-l" for="${id}">${lb}</label><span class="ac-p"><input id="${id}" type="password" dir="ltr" autocomplete="${ac}" autocapitalize="none" spellcheck="false" maxlength="100"><button type="button" class="ac-eye" aria-label="اظهر الباسورد" aria-pressed="false">${ic('eye')}</button></span>`;
    const eyes = () => $$('.ac-eye', box).forEach(b => b.onclick = () => { const i = b.previousElementSibling, on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); });
    const pwBad = (p, n) => p.length < 6 ? 'الباسورد لازم 6 حروف أو أرقام على الأقل.' : lat(p).toLowerCase() === n || /^(.)\1+$/.test(p) || '01234567890'.includes(lat(p)) || '9876543210'.includes(lat(p)) || /^(password|qwerty)/i.test(p) ? 'الباسورد ده سهل يتخمّن. اختار حاجة تانية.' : '';
    const nameBad = n => /^[\p{L}\p{N}._-]{3,20}$/u.test(n) ? '' : 'اسم المستخدم من 3 لـ 20 حرف أو رقم، من غير مسافات.';
    const nameF = `<label class="ac-l" for="ac-n">اسم المستخدم</label><input id="ac-n" dir="auto" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24">`;
    const read = () => ({ n: acName($('#ac-n', box).value), p: $('#ac-pw', box).value });
    const make = async e => { e.preventDefault(); const { n, p } = read(), bad = nameBad(n) || pwBad(p, n); if (bad) return err(bad); busy(true); $('#sy-e').textContent = ''; const r = await acNew(n, p); if (!alive()) return; if (r) { if ((sRec() || {}).name) { inside(); toast(r); } else err(r); return; } inside(true); };
    const enter = async (code, name) => { // logged in: what about progress that is already on this device?
      const done = async keep => { busy(true); const r = await acJoin(code, name, keep); if (!alive()) return; if (r) return err(r); render(); inside(); toast('أهلاً بيك! تقدّمك رجع'); };
      if (!foreign(code)) return done(true);
      const n = Object.keys(S.a).length;
      box.innerHTML = `${art}<h3>على الجهاز ده فيه تقدّم</h3><p class="muted">${n ? `${nq(n)} محلولين هنا` : 'فيه تقدّم متسجل هنا'} ومش مضافين لحسابك. لو إنت اللي حليتهم، ضيفهم. لو حد تاني كان بيستخدم الجهاز، سيبهم.</p><button class="btn pri sy-w" id="ac-y">أيوه بتوعي، ضيفهم</button><button class="btn sy-w" id="ac-x">لأ، هات تقدّم حسابي بس</button><p class="sy-e" id="sy-e" role="alert"></p>`;
      $('#ac-y').onclick = () => done(true); $('#ac-x').onclick = () => done(false);
    };
    const outside = mode => {
      const isNew = mode !== 'in';
      box.innerHTML = `${art}<h3>${isNew ? 'اعمل حسابك' : 'ادخل على حسابك'}</h3><p class="muted">${isNew ? 'مرة واحدة بس، وتقدّمك يمشي معاك على أي جهاز. من غير إيميل.' : 'نفس الاسم والباسورد اللي عملتهم على جهازك التاني.'}</p>
        <div class="seg ac-t"><button type="button" data-m="new" class="${isNew ? 'on' : ''}" aria-pressed="${isNew}">حساب جديد</button><button type="button" data-m="in" class="${isNew ? '' : 'on'}" aria-pressed="${!isNew}">عندي حساب</button></div>
        <form id="ac-f" class="ac-f" novalidate>${nameF}${pwF('ac-pw', isNew ? 'new-password' : 'current-password', 'الباسورد')}<p class="sy-e" id="sy-e" role="alert"></p><button class="btn pri sy-w" id="ac-go">${isNew ? 'اعمل الحساب' : 'دخول'}</button></form>
        ${isNew ? '<p class="muted sy-n">مفيش إيميل نبعتلك عليه الباسورد، فاحفظه كويس. ومتستخدمش باسورد حساب مهم.</p>' : `<details class="ac-d"><summary>نسيت الباسورد، أو معاك كود مزامنة؟</summary><p class="muted">لو فيه جهاز لسه داخل بحسابك، افتح الشاشة دي عليه واعمل باسورد جديد. أو اكتب كود الاسترجاع هنا:</p><form id="sy-f" class="sy-f"><input id="sy-in" dir="ltr" placeholder="MMR-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="كود الاسترجاع"><button class="btn" id="sy-go">ادخل</button></form></details>`}`;
      eyes(); $$('.ac-t button', box).forEach(b => b.onclick = () => { const n = $('#ac-n').value; outside(b.dataset.m); $('#ac-n').value = n; $('#ac-n').focus(); });
      $('#ac-f').onsubmit = isNew ? make : async e => { e.preventDefault(); const { n, p } = read(); if (nameBad(n) || !p) return err(nameBad(n) || 'اكتب الباسورد.'); busy(true); $('#sy-e').textContent = ''; const r = await acIn(n, p); if (!alive()) return; if (r.err) return err(r.err); enter(r.code, n); };
      if (!isNew) $('#sy-f').onsubmit = async e => { e.preventDefault(); const c = syRead($('#sy-in').value); if (!c) return err('الكود 12 حرف ورقم بعد MMR.'); busy(true); const r = await api('GET', c, 0); if (!alive()) return; if (r.s !== 200) return err(r.s === 404 ? 'الكود ده مش موجود. راجعه حرف حرف.' : 'مقدرناش نوصل للنت. جرّب تاني.'); const w = await acApi({ op: 'who' }, c); if (!alive()) return; enter(c, w.j.name || ''); };
    };
    const codeD = () => `<details class="ac-d"><summary>كود الاسترجاع</summary><p class="muted">بيدخّلك لو نسيت الباسورد. أي حد معاه الكود يقدر يفتح تقدّمك، فمتبعتوش لحد.</p><button class="sy-code" id="sy-cp" dir="ltr" aria-label="انسخ الكود"><b>${fmtCode(sRec().code)}</b></button></details>`;
    const codeOn = () => { const c = fmtCode(sRec().code); $('#sy-cp').onclick = () => { const ok = () => { toast('الكود اتنسخ'); $('#sy-cp') && $('#sy-cp').classList.add('ok'); }, no = () => toast('انسخه بإيدك: ' + c); navigator.clipboard ? navigator.clipboard.writeText(c).then(ok, no) : no(); }; };
    const inside = fresh => {
      const n = (sRec() || {}).name; if (!sRec()) return outside('in'); if (!n) return upgrade();
      box.innerHTML = `<span class="ac-av" aria-hidden="true">${esc([...n][0].toUpperCase())}</span><h3 dir="auto">${esc(n)}</h3><p class="muted">${fresh ? 'حسابك جاهز! ادخل بنفس الاسم والباسورد على أي جهاز وهتلاقي تقدّمك.' : 'تقدّمك بيتحفظ لوحده على كل جهاز داخل بحسابك.'}</p><p class="sy-s" id="sy-st">${syLine()}</p>
        <button class="btn pri sy-w" data-close>${fresh ? 'يلا نذاكر' : 'تمام'}</button>
        <details class="ac-d"><summary>غيّر الباسورد</summary><form id="ac-c" class="ac-f"><input type="text" autocomplete="username" value="${esc(n)}" hidden>${pwF('ac-np', 'new-password', 'الباسورد الجديد')}<p class="sy-e" id="sy-e" role="alert"></p><button class="btn sy-w">احفظ الباسورد الجديد</button></form></details>${codeD()}
        <button class="btn ghost sm" id="ac-out">اخرج من الحساب</button>`;
      eyes(); codeOn(); $('#ac-out').onclick = leave;
      $('#ac-c').onsubmit = async e => { e.preventDefault(); const p = $('#ac-np').value, bad = pwBad(p, n); if (bad) return err(bad); busy(true); const r = await acSet(p); if (!alive()) return; if (r) return err(r); inside(); toast('الباسورد اتغيّر'); };
    };
    const upgrade = () => { // synced with a code from before accounts
      box.innerHTML = `${art}<h3>اعمل اسم وباسورد بدل الكود</h3><p class="muted">تقدّمك زي ما هو. بس بعد كده تدخل من أي جهاز باسم وباسورد، من غير كود.</p>
        <form id="ac-f" class="ac-f" novalidate>${nameF}${pwF('ac-pw', 'new-password', 'الباسورد')}<p class="sy-e" id="sy-e" role="alert"></p><button class="btn pri sy-w">اعمل الحساب</button></form><p class="sy-s" id="sy-st">${syLine()}</p>${codeD()}<button class="btn ghost sm" id="ac-out">وقّف الحفظ على الجهاز ده</button>`;
      eyes(); codeOn(); $('#ac-f').onsubmit = make; $('#ac-out').onclick = leave;
      acApi({ op: 'who' }, sRec().code).then(r => { if (r.j.name && sRec() && !sRec().name) { setName(r.j.name); if (alive() && $('#ac-f') && !$('#ac-n').value && !$('#ac-pw').value) inside(); } }); // the account may have been made on another device
    };
    const leave = async () => {
      busy(true); const ok = await syncNow(true) === 'ok', n = (sRec() || {}).name; if (!alive()) return; box.classList.remove('wait');
      box.innerHTML = `<h3>${n ? 'تخرج من الحساب؟' : 'توقّف الحفظ؟'}</h3><p class="muted">${ok ? (n ? 'كل تقدّمك محفوظ في حسابك، وهيرجع أول ما تدخل تاني.' : 'تقدّمك محفوظ على الكود. انسخه الأول عشان تقدر ترجعله.') : 'النت مش واصل، فآخر تقدّم ليك ممكن يكون لسه مترفعش. سيبه على الجهاز أو جرّب تاني لما النت يرجع.'}</p>
        <button class="btn pri sy-w" id="ac-k">اخرج وسيب تقدّمي على الجهاز</button>${ok && n ? '<button class="btn sy-w" id="ac-w">ده مش جهازي، اخرج وامسح تقدّمي منه</button>' : ''}<button class="btn ghost sm" id="ac-b">رجوع</button>`;
      $('#ac-b').onclick = () => inside();
      $('#ac-k').onclick = () => { syncStop(); m.remove(); toast('خرجت. تقدّمك لسه على الجهاز ده.'); render(); };
      if ($('#ac-w')) $('#ac-w').onclick = () => { syncStop(); ['mmr-sync-old', 'mmr-backup', 'mmr-backup-old'].forEach(k => localStorage.removeItem(k)); clearLocal(); m.remove(); toast('خرجت، والجهاز بقى فاضي.'); go('#/'); render(); };
    };
    sRec() ? inside() : outside(first || 'new');
  });
}

/* --- pointer to the account button: shown once, then once more a day later if there is still no account --- */
const TIPK = 'mmr-login-tip';
const tipGet = () => { let v = null; try { v = JSON.parse(localStorage.getItem(TIPK)); } catch (e) {} return v || { n: 0, t: 0 }; };
const tipSet = v => { try { localStorage.setItem(TIPK, JSON.stringify(v)); } catch (e) {} };
const tipDue = () => { const v = tipGet(); return v.n === 0 || (v.n === 1 && now() - v.t >= DAY); };
function syncTip() {
  if (SY.on || !tipDue() || $('.sytip')) return;
  if (['session', 'cards', 'duel', 'lobby', 'break', 'osce', 'lab', 'scope'].includes(route().v) || $('.ov') || ($('#sh') && scrollY < innerHeight * .4) || document.hidden) return void setTimeout(syncTip, 2500); // never interrupt solving, never cover the entrance
  const b = $('#b-sync'), t = document.createElement('div');
  t.className = 'sytip'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'اعمل حساب');
  t.innerHTML = `<b>احفظ تقدّمك بحساب</b><p>اسم مستخدم وباسورد، وتكمّل من أي جهاز. من غير إيميل.</p><div class="row"><button class="btn sm pri" data-y>اعمل حساب</button><button class="btn sm ghost" data-n>مش دلوقتي</button></div>`;
  const place = () => { const r = b.getBoundingClientRect(), w = t.offsetWidth, c = r.left + r.width / 2, x = Math.max(12, Math.min(document.documentElement.clientWidth - w - 12, c - w / 2)); t.style.left = x + 'px'; t.style.top = r.bottom + 12 + 'px'; t.style.setProperty('--ax', c - x + 'px'); };
  const close = e => { tipSet({ n: e === true || (e && e.currentTarget === b) ? 2 : tipGet().n + 1, t: now() }); b.classList.remove('hint'); t.classList.add('out'); setTimeout(() => t.remove(), 220); removeEventListener('resize', place); removeEventListener('hashchange', nav); b.removeEventListener('click', close); };
  const nav = () => { if (!location.hash || location.hash === '#/') { t.remove(); b.classList.remove('hint'); removeEventListener('resize', place); removeEventListener('hashchange', nav); b.removeEventListener('click', close); setTimeout(syncTip, 2500); return; } if (['session', 'cards', 'duel', 'lobby', 'break', 'osce', 'lab', 'scope'].includes(route().v)) close(); };
  document.body.appendChild(t); place(); b.classList.add('hint');
  $('[data-y]', t).onclick = () => { close(true); syncUI(); }; $('[data-n]', t).onclick = close;
  b.addEventListener('click', close); addEventListener('resize', place); addEventListener('hashchange', nav);
}

/* ---------- home ----------
   The dot of the "!" is a station: a plate, a parasite, a slide, a tablet. On Shift! the bar hits it, it rolls away,
   the next one drops in and its colour spreads from where it lands. Only transform and opacity move, and after one
   full round everything is still, so the page costs nothing while it is being read. */
const SHIFTS = ['micro', 'para', 'path', 'phar'];
const SH_AR = { micro: 'مايكرو', para: 'باراسايت', path: 'باثولوجي', phar: 'فارما' };
const dayW = d => d === 1 ? 'يوم' : d === 2 ? 'يومين' : d <= 10 ? 'أيام' : 'يوم';
const heroPic = k => `<picture><source media="(max-width:760px)" srcset="img/home/bgp-${k}.webp"><img src="img/home/bg-${k}.webp" alt="" draggable="false" decoding="async"></picture>`;
let SHI = 0; // the station the home page is standing at

const shWord = () => `<h1 class="sh-w" aria-label="Shift!"><span aria-hidden="true">${[...'SHIFT!'].map((c, i) => `<i${c === '!' ? ' class="ex"' : ''} style="--i:${i}"><b>${c}</b></i>`).join('')}</span></h1>`;
function heroHtml(dl, wdl) {
  return `<section class="sh" id="sh" data-k="${SHIFTS[SHI]}">
    <div class="sh-bg" aria-hidden="true">${SHIFTS.map((k, i) => `<i data-b="${k}"${i === SHI ? ' class="on"' : ''}>${i === SHI ? heroPic(k) : ''}</i>`).join('')}</div><div class="sh-dust" aria-hidden="true"><i></i></div>
    <div class="sh-in">
      ${shWord()}
      <div class="sh-b"><button class="sh-d" id="sh-d" aria-label="Shift! المحطة اللي بعدها">${SHIFTS.map((k, i) => `<img src="img/home/${k}.webp" alt="" width="760" height="760" draggable="false"${i === SHI ? ' class="on"' : ''}${i === SHI ? ' fetchpriority="high"' : ''}>`).join('')}<span class="sh-n" aria-hidden="true">${ic('arrowL')}</span></button></div>
      <div class="sh-c">${dl >= 0 ? `<b>${dl || '!'}</b><span>${dl ? `${dayW(dl)} على ${examName()}` : `${examName()} النهارده`}<small>${esc(wdl)}</small></span>` : ''}</div>
      <div class="sh-i"><a class="btn sh-go" href="#/osce">${ic('play')} ابدأ امتحان العملي</a><a class="btn sh-g2" id="sh-g" href="#/bank/${SHIFTS[SHI]}"></a></div>
    </div>
    <div class="sh-t" role="group" aria-label="المحطات">${D.subjects.map((s, i) => `<button data-i="${i}" aria-pressed="${i === SHI}" aria-label="${esc(s.name)}"><img src="img/home/s_${s.id}.webp" alt="" width="44" height="44"><span><b>${esc(s.name)}</b><b class="sm">${esc(s.code)}</b><small>${nq(idsOfS(s.id).length)}</small></span><i></i></button>`).join('')}</div>
  </section>`;
}
function heroOn() {
  const el = $('#sh'), disc = $('#sh-d'), im = $$('img', disc), bar = $('.sh-w .ex', el), bgs = $$('.sh-bg i', el), tb = $$('.sh-t button', el), calm = CALM();
  let busy = false, left = 4, tm = 0, seen = true, dead = false;
  const label = () => { const k = SHIFTS[SHI]; $('#sh-g').href = '#/bank/' + k; $('#sh-g').innerHTML = `${ic('qs')} حل ${SH_AR[k]}`; tb.forEach((b, i) => b.setAttribute('aria-pressed', i === SHI)); };
  const need = k => { const b = bgs.find(x => x.dataset.b === k); if (!b.firstChild) b.innerHTML = heroPic(k); return $('img', b).decode().catch(() => {}); }; // fetched and unpacked ahead of time
  const plain = b => { b.classList.remove('top', 'warm'); b.removeAttribute('style'); const i = $('img', b); if (i) i.removeAttribute('style'); };
  /* the colour opens out of the disc. The round window grows while the picture inside shrinks by the same amount, so the
     picture stands still and only transforms move: the graphics chip does all of it and nothing is redrawn on the way */
  const land = k => {
    const nb = bgs.find(x => x.dataset.b === k), pic = $('img', nb), box = nb.parentNode;
    const settle = () => { if (dead) return; el.dataset.k = k; bgs.forEach(x => { if (x !== nb) { x.classList.remove('on'); plain(x); } }); nb.classList.remove('top', 'warm'); tint(); };
    nb.classList.add('on'); if (calm || !pic) return settle();
    const W = box.clientWidth, H = box.clientHeight, a = box.getBoundingClientRect(), z = a.width / W, d = disc.getBoundingClientRect(), x = (d.left - a.left + d.width / 2) / z, y = (d.top - a.top + d.height / 2) / z, R = Math.ceil(Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 4);
    nb.style.cssText = `inset:auto;left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:50%`; pic.style.cssText = `inset:auto;left:${R - x}px;top:${R - y}px;width:${W}px;height:${H}px;transform-origin:${x}px ${y}px`;
    nb.classList.add('top'); nb.classList.remove('warm');
    const s0 = d.width * .3 / z / R, N = 110, out = [], inn = []; for (let i = 0; i <= N; i++) { const t = i / N, q = 1 - Math.pow(1 - t, 3), v = s0 + (1 - s0) * (t < .25 ? q * (.55 + 1.8 * t) : q); out.push({ transform: `scale(${v})` }); inn.push({ transform: `scale(${1 / v})` }); }
    const t = { duration: 760 }, an = nb.animate(out, t); pic.animate(inn, t); an.onfinish = an.oncancel = settle;
    $$('.sh-w b', el).forEach((c, i) => c.animate([{ transform: 'none' }, { transform: `translateY(-${7 - i * .6}%)`, offset: .3 }, { transform: 'none' }], { duration: 420, delay: (5 - i) * 34, easing: 'cubic-bezier(.3,.7,.3,1)' }));
  };
  // the pages below take the new colour once the movement is over
  let tt = 0; const tint = () => { clearTimeout(tt); tt = setTimeout(() => { if (!dead) document.body.dataset.k = SHIFTS[SHI]; }, 260); };
  const drop = (img, k, wait = 0) => { // falls, touches, settles
    const h = disc.getBoundingClientRect().bottom + 40; img.classList.add('on');
    const fall = img.animate([{ transform: `translateY(${-h}px) rotate(-70deg)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(0) rotate(4deg)', offset: .56, easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: 'translateY(-7%) rotate(2deg)', offset: .76, easing: 'cubic-bezier(.6,0,.8,.5)' }, { transform: 'none' }], { duration: 760, delay: wait, fill: 'backwards' });
    // the colour waits for the disc itself, not for a clock, so a slow phone never shows it early
    const hit = () => { if (dead) return; if ((fall.currentTime ?? 1e9) >= wait + 760 * .55 || fall.playState === 'finished') land(k); else setTimeout(hit, 16); }; setTimeout(hit, wait + 380);
  };
  const shift = (to, user) => {
    if (busy || to === SHI || dead) return; const old = im[SHI], nx = im[to], k = SHIFTS[to]; SHI = to; if (user) left = 0; label();
    if (calm) { old.classList.remove('on'); nx.classList.add('on'); need(k); land(k); return; }
    busy = true; el.classList.add('mv');
    const d = disc.getBoundingClientRect(), far = innerWidth - d.left + 30, turn = far / (d.width / 2) * 57.3;
    const low = d.top > bar.getBoundingClientRect().bottom - 30; // the "!" winds up and knocks the disc: sideways on a laptop, downwards on a phone
    bar.animate(low ? [{ transform: 'none', easing: 'cubic-bezier(.3,0,.7,1)' }, { transform: 'translateY(-13%)', offset: .5, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'translateY(9%)', offset: .74, easing: 'ease-out' }, { transform: 'none' }] : [{ transform: 'none', easing: 'cubic-bezier(.3,0,.7,1)' }, { transform: 'rotate(-13deg)', offset: .48, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'rotate(15deg)', offset: .72, easing: 'ease-out' }, { transform: 'none' }], { duration: 460 });
    const out = old.animate([{ transform: 'none' }, { transform: `translateX(${far}px) rotate(${turn}deg)` }], { duration: 620, delay: 300, easing: 'cubic-bezier(.45,.05,.8,.6)', fill: 'forwards' });
    out.onfinish = () => { old.classList.remove('on'); out.cancel(); };
    Promise.all([nx.decode().catch(() => {}), need(k)]).then(() => { if (dead) return; bgs.find(x => x.dataset.b === k).classList.add('warm'); drop(nx, k, 380); });
    setTimeout(() => { busy = false; plan(); }, 1250); setTimeout(() => el.classList.remove('mv'), 1900);
  };
  const plan = () => { clearTimeout(tm); el.classList.remove('run'); if (dead || calm || left <= 0 || !seen || document.hidden || $('.ov')) return; void el.offsetWidth; el.classList.add('run'); tm = setTimeout(() => { if ($('.ov')) return plan(); left--; shift((SHI + 1) % 4); }, 4600); };
  disc.onclick = () => shift((SHI + 1) % 4, true); tb.forEach((b, i) => b.onclick = () => shift(i, true)); label();
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; el.classList.toggle('live', seen); if (seen) plan(); else { clearTimeout(tm); el.classList.remove('run'); } }, { threshold: .45 }), vis = () => plan();
  document.addEventListener('visibilitychange', vis);
  const fit = () => { if (!busy) bgs.forEach(plain); }; addEventListener('resize', fit);
  // the first time in: black room, the word comes up, the plate lands and the lights come on
  let first = !calm && !document.hidden; try { first = first && !sessionStorage.getItem('mmr-intro'); sessionStorage.setItem('mmr-intro', '1'); } catch (e) {}
  const pre = $('#pre'), was = pre ? Math.max(0, 420 - (performance.now() - (window.PRE0 || 0))) : 0;
  if (first) { el.dataset.k = 'off'; bgs.forEach(x => x.classList.remove('on')); busy = true; el.classList.add('in1'); if (pre) el.classList.add('noup'); const go1 = () => { if (dead) return; drop(im[SHI], SHIFTS[SHI], was + (pre ? 60 : 380)); setTimeout(() => { busy = false; el.classList.add('up'); io.observe(el); }, was + 1000); }; im[SHI].classList.remove('on'); Promise.all([im[SHI].decode(), need(SHIFTS[SHI])]).then(go1, go1); } else { el.classList.add('up'); io.observe(el); }
  // everything below the entrance is fetched and unpacked while nothing else is happening, so the first scroll is smooth
  const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
  setTimeout(() => idle(async () => { for (const k of SHIFTS) { if (dead) return; await need(k); } const u = [...$$('.hm img').map(i => { i.loading = 'eager'; return i; }), ...SHIFTS.map(k => { const i = new Image(); i.src = `img/home/bgs-${k}.webp`; return i; })]; for (const i of u) { if (dead) return; try { await i.decode(); } catch (e) {} } }), first ? 1900 : 700);
  cleanup.push(() => { dead = true; clearTimeout(tm); io.disconnect(); document.removeEventListener('visibilitychange', vis); removeEventListener('resize', fit); clearTimeout(tt); });
}

function vHome() {
  const mi = mistakes().length;
  const ex = new Date(examDay() + 'T00:00'), t0 = new Date(); t0.setHours(0, 0, 0, 0); const dl = Math.round((ex - t0) / DAY), wdl = ex.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
  const last = S.last && LEC[S.last.lec], ls = S.lastSum && SUM[S.lastSum.id], nG = g => Q.filter(q => LEC[q.lec].g === g).length;
  const weak = D.lectures.map(l => ({ l, a: agg(byLec[l.id] || []) })).filter(x => x.a.done >= 4).sort((x, y) => x.a.acc - y.a.acc).slice(0, 4);
  const cont = [];
  if (ls) cont.push(`<a class="hm-row" data-k="${ls.s}" href="#/sum/${ls.id}?keep=1">${ic('book')}<span><b>كمّل قراية</b><small><bdi>${esc(SUBJ[ls.s].short)} · ${esc(ls.lab)}</bdi> · ${sumRead(ls.id)}%</small></span>${ic('arrowL')}</a>`);
  if (last && byLec[last.id].length) cont.push(`<a class="hm-row" data-k="${last.s}" href="#/bank/${last.s}">${ic('qs')}<span><b>كمّل حل</b><small><bdi>${esc(lecName(last))}</bdi> · ${agg(byLec[last.id]).done} من ${byLec[last.id].length}</small></span>${ic('arrowL')}</a>`);
  view(`${heroHtml(dl, wdl)}
  ${pulseHtml()}
  <div class="hm">
  ${cont.length ? `<div class="hm-rows two">${cont.join('')}</div>` : ''}

  <h2 class="hm-h">المعمل</h2>
  <div class="hm-lab">
    <a class="hl plates" href="#/lab"><span class="hl-t"><b>أطباق المايكرو 3D</b><small>${STN.length} طبق من ملف العملي. لفّها، افتح الغطا، وشوفها على النور.</small></span><span class="hl-p" aria-hidden="true"><img src="img/home/msa.webp" alt="" width="420" height="420" loading="lazy" decoding="async"><img src="img/home/gold.webp" alt="" width="420" height="420" loading="lazy" decoding="async"><img src="img/home/disc.webp" alt="" width="420" height="420" loading="lazy" decoding="async"></span></a>
    <a class="hl scope" href="#/scope"><img src="img/mic/far.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><span class="hl-t"><b>المايكروسكوب</b><small>سلايدات الباثو اللي نزلت، زي ما هتشوفها في اللجنة.</small></span></a>
  </div>

  <h2 class="hm-h">المواد</h2>
  <div class="hm-sj">${D.subjects.map(s => { const ids = idsOfS(s.id), a = agg(ids), sm = sumsOfS(s.id), p = pct(a.done, ids.length); return `
    <div class="sj" data-k="${s.id}"><a class="sj-a" href="#/bank/${s.id}"><b>${esc(s.code)}</b><span>${SH_AR[s.id]} · ${nq(ids.length)}</span><img src="img/home/m_${s.id}.webp" alt="" width="300" height="300" loading="lazy" decoding="async"></a>
      <div class="sj-p"><i><u style="width:${p}%"></u></i><small>${a.done ? `حليت ${a.done} · دقتك ${a.acc}%` : 'لسه مبدأتش'}</small></div>
      <div class="sj-l"><a href="#/bank/${s.id}">${ic('play')} حل</a><a href="#/sums?s=${s.id}">${ic('book')} ${sm.length > 1 ? 'الملخصات' : 'الملخص'}</a></div></div>`; }).join('')}</div>

  <div class="hm-2">
    <section><h2 class="hm-h">الأسئلة والملخصات</h2><div class="hm-rows">
      <a class="hm-row" data-k="micro" href="#/bank?g=prac">${ic('eye')}<span><b>أسئلة العملي</b><small>${nq(nG('prac'))} بالصور</small></span>${ic('arrowL')}</a>
      <a class="hm-row" data-k="path" href="#/bank?g=final">${ic('exam')}<span><b>أسئلة الفاينال</b><small>${CLOSED('final') ? 'بنراجعها على ملفات الكلية' : nq(nG('final'))}</small></span>${CLOSED('final') ? SOONB : ic('arrowL')}</a>
      <a class="hm-row" data-k="para" href="#/sums">${ic('book')}<span><b>الملخصات</b><small>${D.sums.length} ملخص بتنبيهات الدكاترة</small></span>${ic('arrowL')}</a>
      <a class="hm-row" data-k="phar" href="#/mistakes">${ic('mist')}<span><b>غلطاتي</b><small>${mi ? `${nq(mi)} مستنيينك` : 'لسه مفيش غلطات'}</small></span>${ic('arrowL')}</a></div></section>
    <section>${weak.length ? `<h2 class="hm-h">أضعف المحاضرات عندك</h2><div class="hm-rows">${weak.map(({ l, a }) => `<a class="hm-row" href="#/bank/${l.s}?l=${l.id}" data-s="${l.s}"><span class="badge">${esc(l.badge)}</span><span><b class="ltr">${esc(l.title)}</b><small>${esc(lecName(l))} · حليت ${a.done}</small></span>${ring(a.acc, a.acc < 50 ? 'var(--bad)' : a.acc < 75 ? 'var(--guess)' : 'var(--ok)', a.acc + '%', 'sm')}</a>`).join('')}</div>` : `<h2 class="hm-h">جرّب كمان</h2><div class="hm-rows">
      <a class="hm-row" data-k="path" href="#/bank?mode=exam">${ic('timer')}<span><b>امتحان تجريبي</b><small>بوقت، زي الامتحان بالظبط</small></span>${ic('arrowL')}</a>
      <a class="hm-row" data-k="para" href="#/cards">${ic('cards')}<span><b>كروت سريعة</b><small>اقلب الكارت وقيّم نفسك</small></span>${ic('arrowL')}</a>
      <a class="hm-row" data-k="micro" href="#/duel">${ic('duel')}<span><b>تحدّى صاحبك</b><small>ابعتله كود وتحلّوا نفس الأسئلة</small></span>${ic('arrowL')}</a>
      <a class="hm-row" data-k="phar" href="#" data-pomo>${ic('clock')}<span><b>تايمر 25 دقيقة</b><small>ركّز 25 وريّح 5</small></span>${ic('arrowL')}</a></div>`}</section>
  </div>
  ${weak.length ? `<div class="hm-more"><a class="btn" href="#/bank?mode=exam">${ic('timer')} امتحان تجريبي</a><a class="btn" href="#/cards">${ic('cards')} كروت سريعة</a><a class="btn" href="#/duel">${ic('duel')} تحدّى صاحبك</a><a class="btn" href="#" data-pomo>${ic('clock')} تايمر 25 دقيقة</a></div>` : ''}
  ${(() => { const [d, src] = DUAS[Math.floor(now() / DAY) % DUAS.length]; return `<div class="hm-dua"><p>${d}</p><small>${src}</small><a class="btn sm" href="#/break">${ic('leaf')} استراحة استغفار</a></div>`; })()}
  </div>`);
  $$('[data-pomo]').forEach(b => b.onclick = e => { e.preventDefault(); pomo(); });
  heroOn(); pulseOn(); const pre = $('#pre'); if (pre) pre.remove();
  countUp(app());
}

/* ---------- the pulse: your days as a heartbeat ----------
   One beat per day, as tall as the questions solved that day. A light runs along the line and redraws it.
   The moving parts are plain sliding layers, and they stop whenever the panel is off the screen. */
function pulseHtml(head = true) {
  const all = agg(Q.map(q => q.id)), td = S.days[today()] || 0, goal = S.set.goal || 40, sk = streak(), dn = due().length, p = pct(all.done, Q.length);
  const say = !all.done ? 'كل يوم تذاكر فيه بيعلّي النبضة بتاعته. ابدأ بأول سؤال.' : td >= goal ? 'خلّصت هدف النهارده. النبض في السما!' : td ? `فاضل ${nq(goal - td)} وتخلّص هدف النهارده.` : 'لسه محلتش حاجة النهارده. سؤال واحد يرجّع النبض.';
  return `<section class="pl" aria-label="تقدمك"><div class="pl-in">
    <div class="pl-h"><div>${head ? '<h2>نبض مذاكرتك</h2>' : ''}<p>${say}</p></div>
      <div class="pl-n"><span><b>${td}<i>/${goal}</i></b>النهارده</span><span><b>${p}%</b>من البنك</span><span><b>${all.acc}%</b>دقتك</span><span><b>${sk}</b>ستريك</span></div></div>
    <div class="pl-e" role="img" aria-label="عدد الأسئلة اللي حليتها كل يوم في الأيام اللي فاتت"></div>
    <div class="pl-s">${D.subjects.map(s => { const ids = idsOfS(s.id), a = agg(ids), q = pct(a.done, ids.length); return `<a class="pt" data-k="${s.id}" data-p="${q}" href="#/bank/${s.id}"><b>${esc(s.code)}</b><span class="pt-l"><i style="transform:scaleX(${q / 100})"></i><img src="img/home/s_${s.id}.webp" alt="" width="132" height="132" decoding="async" style="left:${q}%"></span><em>${q}%</em></a>`; }).join('')}</div>
    ${dn ? `<a class="btn pl-d" href="#/cards?due=1">${ic('review') || ic('cards')} راجع ${nq(dn)} مستنيينك</a>` : ''}
  </div></section>`;
}
function pulseOn() {
  const el = $('.pl'), box = el && $('.pl-e', el); if (!box) return; const calm = CALM(); let run = [], seen = false, rolled = false, W0 = 0;
  const draw = () => {
    const W = box.clientWidth; if (!W || W === W0) return; W0 = W; run.forEach(a => a.cancel()); run = [];
    const H = 132, n = W < 640 ? 7 : 14, step = W / n, base = 92, goal = S.set.goal || 40, v = W < 640 ? .8 : 1;
    const days = [...Array(n)].map((_, i) => { const t = now() - (n - 1 - i) * DAY; return { n: S.days[today(t)] || 0, d: i === n - 1 ? 'النهارده' : new Date(t).toLocaleDateString('ar-EG', { weekday: 'short' }) }; });
    const P = [[0, base]], fresh = days.every(d => !d.n); // nobody's first look should be a flat line
    days.forEach((d, i) => { const x = step * (i + .5), k = d.n ? .42 + .58 * Math.min(1, d.n / goal)  : fresh ? .55 : .2, u = Math.min(step / 62, 1.25) * v; // p wave, spike, dip, t wave
      [[-26, 0], [-21, -7 * k], [-16, 0], [-9, 0], [-6, 8 * k], [0, -74 * k], [6, 26 * k], [10, 0], [17, 0], [23, -12 * k], [29, 0]].forEach(([a, b]) => P.push([x + a * u, base + b])); });
    P.push([W, base]);
    const dd = 'M' + P.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), svg = c => `<svg class="${c}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path class="gl" d="${dd}"/><path d="${dd}"/></svg>`;
    box.innerHTML = `${svg('e0')}<div class="e-w"><div class="e-i">${svg('e1')}</div></div><u></u><div class="e-d">${days.map(d => `<span${d.n ? ' class="on"' : ''}><b>${d.n || ''}</b>${d.d}</span>`).join('')}</div>`;
    if (calm) { box.classList.add('still'); return; }
    const T = Math.max(5200, W * 6), o = { duration: T, iterations: Infinity };
    run = [$('.e-w', box).animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], o), $('.e-i', box).animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], o),
      $('u', box).animate(P.map(q => ({ transform: `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`, offset: Math.min(1, q[0] / W) })), o)];
    if (!seen) run.forEach(a => a.pause());
  };
  const roll = () => { // each disc rolls along its track to where you have reached
    if (rolled || calm) return; rolled = true;
    $$('.pt', el).forEach((t, i) => { const im = $('img', t), l = $('.pt-l', t).clientWidth * t.dataset.p / 100, go = { duration: 900 + t.dataset.p * 6, delay: i * 90, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' };
      im.animate([{ transform: `translateX(${-l - 50}px) rotate(${-(l + 50) / (im.clientWidth / 2) * 57.3}deg)` }, { transform: 'none' }], go); $('i', t).animate([{ transform: 'scaleX(0)' }, { transform: `scaleX(${t.dataset.p / 100})` }], go); });
  };
  const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run.forEach(a => seen ? a.play() : a.pause()); if (seen) roll(); }, { threshold: .15 });
  const ro = new ResizeObserver(draw); ro.observe(box); io.observe(el);
  cleanup.push(() => { io.disconnect(); ro.disconnect(); run.forEach(a => a.cancel()); });
}

/* ---------- summaries: library ---------- */
const mins = s => Math.max(3, Math.round(words(s) / 120));
function vSums(r) {
  const card = s => { const p = sumRead(s.id), n = /^Lec (.+)/.exec(s.lab); return `
    <a class="card sumc sc3" data-s="${s.s}" data-k="${s.s}" href="#/sum/${s.id}">
      <span class="cv" style="background-image:url(img/home/c_${s.id}.webp)"><b>${n ? `<small>Lecture</small>${esc(n[1])}` : esc(s.lab)}</b>${s.extra ? '<em>مش في المحاضرات</em>' : ''}</span>
      <span class="cb"><span class="t">${s.title}</span>
        <span class="ft"><span class="sm-m">${ic('clock')} ${mins(s)} دقيقة</span><span class="sm-m">${p === 100 ? `${ic('check')} خلصته` : p ? `قريت ${p}%` : `${s.secs.length} أقسام`}</span><span class="sm-go">${p === 100 ? 'راجع' : p ? 'كمّل' : 'اقرا'} ${ic('arrowL')}</span></span></span>
      <span class="sm-pr" style="--p:${p}%"></span>
    </a>`; };
  view(`
  <div class="ph"><div><span class="eyebrow">Summaries · ${D.sums.length} guides</span><h1>الملخصات والتأكيدات</h1><p>ملخصات لكل المحاضرات وتنبيهات الدكاترة داخل المحاضرة.</p></div></div>
  <div class="lib-jump">${D.subjects.map(s => `<a href="#/sums?s=${s.id}" data-s="${s.id}">${emb(s.id, 'xs')}<span>${esc(s.name)}</span><b>${sumsOfS(s.id).length}</b></a>`).join('')}</div>
  ${D.subjects.map(s => { const list = sumsOfS(s.id); return `
  <section class="lib-s" id="s-${s.id}" data-s="${s.id}">
    <div class="lib-h lh2" data-k="${s.id}"><img class="lh-disc" src="img/home/m_${s.id}.webp" alt="" width="150" height="150" loading="lazy" decoding="async"><div class="lh-t"><h2>${esc(s.name)}</h2><p>${list.length ? `${list.length} ${list.length > 2 ? 'ملخصات' : 'ملخص'}${s.id === 'phar' ? ' · دليل الدكتورة لمحاضرات 1–4' : ''}` : 'جاي قريب'}</p></div><a class="btn sm lh-b" href="#/bank/${s.id}">${ic('play')} حل أسئلته</a></div>
    <div class="grid sgrid" data-n="${list.length}">${list.length ? list.map(card).join('') : `<div class="card sumc soon" data-s="${s.id}"><div class="lb"><span class="disp">Lec 1–3</span></div><div class="t">Microbiology study guide</div><div class="muted" style="font-size:14px">ملخص المايكرو لسه هيتضاف. لحد ما ييجي، تقدر تحل أسئلة المايكرو من بنك الأسئلة.</div><div class="ft"><a class="btn sm" href="#/bank/micro">${ic('play')} أسئلة المايكرو</a></div></div>`}</div>
  </section>`; }).join('')}`);
  const s = r.q.get('s'); if (s && $('#s-' + s)) setTimeout(() => $('#s-' + s).scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}

/* ---------- summaries: reader ---------- */
const AR_RE = /[؀-ۿ]/;
const dirOf = h => { const t = String(h).replace(/<[^>]+>/g, '').replace(/[^A-Za-z؀-ۿ]/g, ''); return AR_RE.test(t[0] || '') ? 'rtl' : 'ltr'; };
const pills = m => (m || []).map(x => `<span class="pill ${/^Doctor|^Psycho|^Physi/.test(x) ? 'doc' : /^Low/.test(x) ? 'low' : /^Enumerate/.test(x) ? 'enum' : ''}">${esc(x)}</span>`).join('');
function rich(h) { // text with \n, "- " bullets and "1. " numbers
  const lines = String(h).split('\n'); let out = '', ul = null;
  const flush = () => { if (ul) { out += `<ul>${ul.join('')}</ul>`; ul = null; } };
  lines.forEach(l => {
    let m;
    if ((m = l.match(/^- (.*)/))) { (ul = ul || []).push(`<li>${m[1]}</li>`); }
    else if ((m = l.match(/^(\d+)\. (.*)/))) { (ul = ul || []).push(`<li class="num"><span class="nm">${m[1]}</span>${m[2]}</li>`); }
    else { flush(); if (l.trim()) out += `<p dir="${dirOf(l)}">${l.replace(/\*(.+?)\*/g, '<i>$1</i>')}</p>`; }
  });
  flush(); return out;
}
const frac = (a, b) => `<span class="frac"><span>${esc(a)}</span><span>${esc(b)}</span></span>`;
function formula(f) {
  if (!f) return '';
  if (f.length === 3) return `<div class="formula"><i>${esc(f[0])}</i><span>=</span>${frac(f[1], f[2])}</div>`;
  return `<div class="formula"><i>${esc(f[0])}</i><span>=</span>${frac(f[1], f[2])}<span>=</span>${frac(f[3], f[4])}</div>`;
}
let HN = 0;
function blk(b) {
  switch (b.t) {
    case 'h3': return `<h3 id="h${++HN}" data-toc="${esc(String(b.h).replace(/<[^>]+>/g, ''))}">${b.h}${b.star ? ' <span class="st">★</span>' : ''} ${pills(b.meta)}</h3>`;
    case 'h4': return `<h4>${b.h}</h4>`;
    case 'p': return rich(b.h);
    case 'list': return `<ul>${b.items.map(it => { const num = /^\d+[.)]$|^[a-z][.)]$/i.test(it.mk); return `<li class="l${Math.min(2, it.lv)} ${num ? 'num' : ''}" dir="${dirOf(it.h)}">${num ? `<span class="nm">${esc(it.mk.replace(/[.)]$/, ''))}</span>` : ''}${it.h}</li>`; }).join('')}</ul>`;
    case 'steps': return `<ol class="steps">${b.items.map((it, i) => `<li><span class="nm">${i + 1}</span><div class="tx">${it.h}</div></li>`).join('')}</ol>`;
    case 'table': { const rows = b.rows, head = !b.nohead; return `<div class="tw ${b.must ? 'must' : ''} ${b.low ? 'low' : ''} ${b.nohead ? 'nohead' : ''}">${b.cap ? `<div class="cap">${b.must ? '<span class="pill" style="background:var(--crimson);color:#fff;border:0">MUST MEMORIZE · <span class="ar" style="font-family:var(--f-ar)">احفظوه صم</span></span>' : ''}${b.cap} ${pills(b.meta)}</div>` : ''}<table>${head ? `<thead><tr>${rows[0].map(c => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.slice(head ? 1 : 0).map(r => `<tr>${r.map(c => `<td dir="${dirOf(c)}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>${b.foot ? `<div class="foot">${b.foot}</div>` : ''}</div>`; }
    case 'alert': { const m = String(b.h).match(/^(?:<b>)?(DOCTOR[’']S EXAM ALERT[^:<]*)(?:<\/b>)?\s*:?\s*([\s\S]*)$/i); const label = b.tag ? esc(b.tag) : m ? esc(m[1]) : "Doctor's exam alert"; const body = m && !b.tag ? m[2] : b.h;
      return `<div class="quote" dir="${dirOf(body)}"><span class="sp-ic">${ic('speaker')}</span><div><small class="ltr" style="text-align:inherit;font-family:var(--f-en);letter-spacing:.8px;text-transform:uppercase;font-size:11.5px">${label}</small>${body}</div></div>`; }
    case 'quote': return `<div class="quote"><span class="sp-ic">${ic('speaker')}</span><div><small>د. منار / الدكتورة قالت بالنص</small>${b.h.replace(/(?<![&\w])([A-Za-z][A-Za-z0-9\-,.:/ ]*[A-Za-z0-9])(?!;)/g, '<span class="lt">$1</span>')}</div></div>`;
    case 'trick': return `<div class="box trick" dir="${dirOf(b.h)}"><span class="tg">MCQ trap · <span class="ar">تركة امتحان</span></span><div class="bd">${rich(b.h)}</div></div>`;
    case 'must': return `<div class="box must"><span class="tg">Must memorize · <span class="ar">احفظوه صم</span></span>${b.b != null ? `<h5>${b.h} ${pills(b.meta)}</h5>${formula(b.formula)}<div class="bd">${rich(b.b)}</div>` : `<div class="bd" dir="${dirOf(b.h)}">${rich(b.h)}</div>`}</div>`;
    case 'x': return `<div class="box x"><span class="tg">Skipped · <span class="ar">مش مطلوب</span></span><div class="bd">${rich(b.h)}</div></div>`;
    case 'note': return `<div class="box note ${(b.meta || []).some(m => /^Low/.test(m)) ? 'low' : ''}"><h5>${b.h} ${pills(b.meta)}</h5>${b.eq ? `<div class="eqline">${esc(b.eq)}</div>` : ''}<div class="bd">${rich(b.b || '')}</div>${b.pies ? `<div class="pies">${b.pies.map(([a, s, f]) => `<div>${pie(f)}<b>${esc(a)}</b><small>${esc(s)}</small></div>`).join('')}</div>` : ''}</div>`;
    case 'cards': return `<div class="cards" style="--cols:${b.cols || 2}">${b.items.map(c => `<div class="dc ${(c.meta || []).some(m => /^Low/.test(m)) ? 'low' : ''}">${c.n ? `<span class="nb">${esc(c.n)}</span>` : ''}<h5>${c.h}</h5>${c.meta && c.meta.length ? `<div class="pills">${pills(c.meta)}</div>` : ''}<div class="bd">${rich(c.b)}</div></div>`).join('')}</div>`;
    case 'vs': return `<div class="vs"><span>${b.a}</span><i>vs</i><span>${b.b}</span></div>`;
    case 'qhead': return `<div class="qhead"><span class="tg">${esc(b.tag)}</span>${pills(b.meta)}<p>${b.h}</p></div>`;
    case 'check': return `<div class="checks">${b.items.map(([t, s], i) => `<label><input type="checkbox" data-ck="${i}"><span>${t}</span><em>${['', 'Must Memorize', 'Essay Questions', 'MCQ Tricky Points'][s]}</em></label>`).join('')}</div>`;
    case 'flow': return `<div class="dia"><div class="dia-t">Flow</div><div class="flow">${b.parts.map((p, i) => (i ? `<span class="ar">${ic('arrowR', 2.2)}</span>` : '') + `<div class="nd">${p}</div>`).join('')}</div></div>`;
    case 'converge': return `<div class="dia"><div class="dia-t">Mechanism</div><div class="cv"><div class="in"><div class="nd">${b.a}</div><div class="nd">${b.b}</div></div><div class="lk">${ic('arrowR', 2.2)}</div><div class="nd mid">${b.mid}</div><div class="lk">${ic('arrowR', 2.2)}<span>${b.edge}</span></div><div class="nd out">${b.out}</div></div></div>`;
    case 'cycle': return `<div class="dia"><div class="dia-t">${b.title ? esc(String(b.title).replace(/<[^>]+>/g, '')) : 'Life cycle'}</div><div class="cyc">${b.nodes.map(n => `<div class="nd">${n}</div>`).join('')}<div class="back"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>back to 1 · the cycle repeats</div></div>${b.branches && b.branches.length ? `<div class="branch">${b.branches.map(x => `<div><b>Branch</b>${Array.isArray(x) ? x.join(' → ') : x}</div>`).join('')}</div>` : ''}</div>`;
    case 'dia': return `<div class="dia">${(DIA[b.name] || (() => ''))()}${b.cap ? `<p class="cap">${b.cap}</p>` : ''}</div>`;
    default: return b.h ? rich(b.h) : '';
  }
}
const tocText = h => { const c = h.cloneNode(true); c.querySelectorAll('.pill,.st').forEach(x => x.remove()); return c.textContent.trim(); };
function vSum(r) {
  const s = SUM[r.p[0]]; if (!s) return go('#/sums');
  S.lastSum = { id: s.id, t: now() }; save(); HN = 0;
  const rd = S.read[s.id] = S.read[s.id] || {};
  const secs = s.secs.map((x, i) => {
    const body = x.blocks.map(blk).join('');
    return `<section class="rsec kind-${x.kind}" id="sec${i}" data-i="${i}">
      <div class="rsec-h"><span class="n">${String(i + 1).padStart(2, '0')}</span><div style="min-width:0"><h2>${esc(x.name)}</h2>${x.ar ? `<div class="ar">${esc(x.ar)}</div>` : ''}${x.sub ? `<p>${x.sub}</p>` : ''}</div><button class="done ${rd[i] ? 'on' : ''}" data-done="${i}">${ic('check')}<span>${rd[i] ? 'خلصته' : 'علّم إني خلصته'}</span></button></div>
      <div class="sb">${body}</div></section>`;
  }).join('');
  const lecs = (s.lecs || []).filter(id => byLec[id]); const nQ = lecs.reduce((n, id) => n + byLec[id].length, 0);
  const el = view(`
  <div class="secnav" id="secnav">${s.secs.map((x, i) => `<a class="chip" href="#sec${i}" data-go="${i}">${String(i + 1).padStart(2, '0')} · ${esc(x.ar || x.name)}</a>`).join('')}</div>
  <div class="reader" data-s="${s.s}">
    <aside class="toc" id="toc"><span class="eyebrow">On this page</span></aside>
    <article>
      <header class="rhead"><span class="wm-e">${embSvg(s.s)}</span>
        <div class="crumb"><a href="#/sums">الملخصات والتأكيدات</a><span>›</span><span class="ltr">${esc(SUBJ[s.s].name)} · ${esc(s.lab)}</span></div>
        <h1>${s.title}</h1>
        ${s.intro ? `<p class="muted ltr" style="margin:0">${s.intro}</p>` : ''}
        <div class="meta"><span>${s.secs.length} أقسام</span><span>${mins(s)} دقيقة قراية</span><span id="rp">${sumRead(s.id)}% خلصته</span>${s.credit ? `<span class="ltr">${esc(s.credit)}</span>` : ''}${s.extra ? '<span style="color:var(--guess)">Extra: مش في محاضراتك، اقراه لو عندك وقت</span>' : ''}</div>
        <div class="rtools">
          ${nQ ? `<a class="btn sm pri" href="#" id="r-prac">${ic('play')} حل أسئلتها (${nQ})</a>` : ''}
          <button class="btn sm" id="fs-m" title="صغّر الخط">${ic('text')} A−</button><button class="btn sm" id="fs-p" title="كبّر الخط">A+</button>
          <button class="btn sm" id="r-print">${ic('print')} اطبع</button>
        </div>
      </header>
      ${secs}
      <div class="endcta"><div><h3>خلصت القراية؟</h3><p>${nQ ? `ثبّت المعلومة: حل ${nq(nQ)} من نفس المحاضرة.` : 'ارجع للملخصات واختار اللي بعده.'}</p></div>${nQ ? `<a class="btn pri" href="#" id="r-prac2">${ic('play')} ابدأ حل</a>` : `<a class="btn" href="#/sums">الملخصات</a>`}</div>
    </article>
  </div>`);
  // checklist state
  const ck = S.chk[s.id] = S.chk[s.id] || {};
  $$('[data-ck]', el).forEach(c => { c.checked = !!ck[c.dataset.ck]; c.onchange = () => { ck[c.dataset.ck] = c.checked; save(); }; });
  // toc
  const toc = $('#toc');
  toc.innerHTML += s.secs.map((x, i) => `<a class="s" href="#" data-go="${i}">${String(i + 1).padStart(2, '0')} · ${esc(x.ar || x.name)}</a>` + $$(`#sec${i} h3`, el).map(h => `<a class="h" href="#" data-h="${h.id}">${esc(tocText(h))}</a>`).join('')).join('');
  $$('[data-go]', el).forEach(a => a.onclick = e => { e.preventDefault(); $('#sec' + a.dataset.go).scrollIntoView({ behavior: 'smooth' }); });
  $$('[data-h]', el).forEach(a => a.onclick = e => { e.preventDefault(); $('#' + a.dataset.h).scrollIntoView({ behavior: 'smooth' }); });
  $$('[data-done]', el).forEach(b => b.onclick = () => { const i = b.dataset.done; rd[i] = !rd[i]; save(); b.classList.toggle('on', rd[i]); b.querySelector('span').textContent = rd[i] ? 'خلصته' : 'علّم إني خلصته'; $('#rp').textContent = sumRead(s.id) + '% خلصته'; if (rd[i] && sumRead(s.id) === 100) { confetti(); toast('خلصت الملخص كله! 👏'); } });
  const prac = e => { e.preventDefault(); start(lecs.flatMap(id => byLec[id]), { title: `${SUBJ[s.s].short} · ${s.lab}` }); };
  ['#r-prac', '#r-prac2'].forEach(k => { const b = $(k); if (b) b.onclick = prac; });
  $('#fs-m').onclick = () => { S.set.fs = Math.max(.85, +(S.set.fs - .05).toFixed(2)); save(); applyTheme(); };
  $('#fs-p').onclick = () => { S.set.fs = Math.min(1.3, +(S.set.fs + .05).toFixed(2)); save(); applyTheme(); };
  $('#r-print').onclick = () => print();
  // scroll progress + scrollspy
  const heads = $$('.sb h3, .rsec', el); const links = $$('#toc a', el);
  const onScroll = () => {
    const art = $('article', el); const tot = art.offsetHeight - innerHeight + 200; const y = scrollY - art.offsetTop + 100;
    let cur = null; for (const h of heads) { if (h.getBoundingClientRect().top >= 140) break; cur = h; } // read first, write after
    $('#rbar').style.width = Math.max(0, Math.min(100, y / tot * 100)) + '%';
    if (cur === at) return; at = cur;
    links.forEach(a => a.classList.toggle('on', !!cur && (a.dataset.h === cur.id || (cur.classList.contains('rsec') && a.dataset.go === cur.dataset.i))));
  };
  let at = 0, fr = 0; const tick = () => { if (!fr) fr = requestAnimationFrame(() => { fr = 0; if (el.isConnected) onScroll(); }); };
  addEventListener('scroll', tick, { passive: true }); cleanup.push(() => removeEventListener('scroll', tick)); requestAnimationFrame(() => { if (el.isConnected) onScroll(); });
  // highlight search term
  const w = r.q.get('q');
  if (w && w.length > 1) {
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); let first = null;
    const walk = n => { if (n.nodeType === 3) { if (re.test(n.data)) { const sp = document.createElement('span'); sp.innerHTML = esc(n.data).replace(re, m => `<mark>${m}</mark>`); n.replaceWith(sp); first = first || sp; } re.lastIndex = 0; } else if (n.nodeType === 1 && !/SCRIPT|STYLE|SVG/i.test(n.tagName)) [...n.childNodes].forEach(walk); };
    $$('.sb', el).forEach(walk);
    if (first) setTimeout(() => first.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  }
}

/* ---------- redrawn diagrams (pharmacology) ---------- */
const sv = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" role="img" style="max-width:${Math.round(w * 1.2)}px;margin:0 auto" font-family="IBM Plex Sans, Segoe UI, sans-serif">${inner}</svg>`;
const C = { ink: 'var(--ink)', mut: 'var(--muted)', ln: 'var(--line-2)', s: 'var(--s)', a: 'var(--crimson)', ok: 'var(--ok)', v: 'var(--violet)', g: 'var(--guess)', card: 'var(--card)', soft: 'var(--s-soft)', p2: 'var(--paper-2)' };
const tx = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 11}" font-weight="${o.w || 500}" fill="${o.c || C.mut}" text-anchor="${o.a || 'start'}"${o.i ? ' font-style="italic" font-family="Instrument Serif, Georgia, serif"' : ''}>${esc(t)}</text>`;
function sigPath(x0, y0, w, h, x50, k, top, n = 60) { const pts = []; for (let i = 0; i <= n; i++) { const x = i / n; const y = top / (1 + Math.exp(-(x - x50) / k)); pts.push(`${(x0 + x * w).toFixed(1)},${(y0 - y * h).toFixed(1)}`); } return 'M' + pts.join('L'); }
function axes(x0, y0, w, h, xl, yl) { return `<path d="M${x0} ${y0 - h - 6}V${y0}H${x0 + w + 6}" fill="none" stroke="${C.ln}" stroke-width="1.5"/><path d="M${x0 + w + 6} ${y0}l-6-3.5v7z M${x0} ${y0 - h - 6}l-3.5 6h7z" fill="${C.ln}"/>${tx(x0 + w / 2, y0 + 30, xl, { a: 'middle' })}<text x="${x0 - 34}" y="${y0 - h / 2}" font-size="11" fill="${C.mut}" text-anchor="middle" transform="rotate(-90 ${x0 - 34} ${y0 - h / 2})">${esc(yl)}</text>`; }
const grid = (x0, y0, w, h, ys) => ys.map(v => `<path d="M${x0} ${y0 - v * h}H${x0 + w}" stroke="${C.ln}" stroke-dasharray="3 5" opacity=".7"/>`).join('');
function pie(f) { if (f >= 1) return `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="var(--s)" opacity=".85"/></svg>`; const a = f * 2 * Math.PI; const x = 32 + 28 * Math.sin(a), y = 32 - 28 * Math.cos(a); return `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="var(--paper-2)" stroke="var(--line-2)"/><path d="M32 32V4A28 28 0 ${f > .5 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}z" fill="var(--s)" opacity=".85"/></svg>`; }
function membrane(x, y, w) { let d = ''; for (let i = x + 5; i < x + w; i += 9) d += `<circle cx="${i}" cy="${y}" r="3"/><circle cx="${i}" cy="${y + 16}" r="3"/>`; return `<rect x="${x}" y="${y}" width="${w}" height="16" fill="${C.p2}"/><g fill="${C.ln}">${d}</g>`; }
const DIA = {
  receptors4() {
    const P = (i, name1, name2, ex, inner) => { const x = i * 178; return `<g transform="translate(${x},0)"><rect x="2" y="2" width="168" height="236" rx="16" fill="${C.card}" stroke="${C.ln}"/>${tx(16, 26, '0' + (i + 1), { s: 15, i: 1, c: C.ink })}${tx(156, 28, 'outside', { a: 'end', s: 9.5 })}${membrane(10, 88, 152)}${tx(16, 152, 'inside cell', { s: 9.5 })}${inner}${tx(16, 176, name1, { s: 12.5, w: 700, c: C.ink })}${tx(16, 192, name2, { s: 12.5, w: 700, c: C.ink })}<rect x="14" y="204" width="144" height="22" rx="11" fill="${C.soft}"/>${tx(86, 219, ex, { a: 'middle', s: 10.5, w: 600, c: C.s })}</g>`; };
    const lig = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="${C.a}" opacity=".9"/>`;
    return sv(710, 240,
      P(0, 'Ligand-gated', 'ion channels', 'Cholinergic nicotinic', `<rect x="62" y="70" width="18" height="52" rx="8" fill="${C.soft}" stroke="${C.s}" stroke-width="1.6"/><rect x="92" y="70" width="18" height="52" rx="8" fill="${C.soft}" stroke="${C.s}" stroke-width="1.6"/>${lig(86, 58)}<path d="M86 70v62" stroke="${C.ink}" stroke-dasharray="3 4" stroke-width="1.4"/><path d="M86 138l-4-7h8z" fill="${C.ink}"/>${tx(96, 140, 'ions', { s: 9.5 })}`) +
      P(1, 'G protein-coupled', 'receptors (GPCR)', 'α & β adrenoceptors', `<path d="M42 74c0 60 10 60 10 0s10-60 10 0 10 60 10 0 10-60 10 0 10 60 10 0 10-60 10 0 10 60 10 0" fill="none" stroke="${C.s}" stroke-width="3" stroke-linecap="round"/>${lig(52, 60)}<ellipse cx="120" cy="134" rx="15" ry="10" fill="${C.v}" opacity=".85"/>${tx(120, 138, 'G', { a: 'middle', s: 10, w: 700, c: '#fff' })}`) +
      P(2, 'Enzyme-linked', 'receptors', 'Insulin receptors', `<rect x="64" y="56" width="44" height="18" rx="5" fill="${C.soft}" stroke="${C.s}" stroke-width="1.6"/><rect x="80" y="72" width="12" height="52" fill="${C.soft}" stroke="${C.s}" stroke-width="1.6"/><rect x="62" y="120" width="48" height="18" rx="5" fill="${C.g}" opacity=".85"/>${tx(86, 133, 'enzyme', { a: 'middle', s: 9.5, w: 700, c: '#fff' })}${lig(86, 50)}`) +
      P(3, 'Intracellular', 'receptors', 'Steroid receptors', `${lig(54, 56)}<path d="M58 62Q80 96 102 126" fill="none" stroke="${C.ink}" stroke-dasharray="3 4" stroke-width="1.4"/><circle cx="112" cy="132" r="17" fill="none" stroke="${C.s}" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M103 132q4-7 9 0t9 0" fill="none" stroke="${C.s}" stroke-width="1.6"/>${tx(112, 160, 'lipid-soluble ligand', { a: 'middle', s: 8.5 })}`));
  },
  graded() {
    const x0 = 56, y0 = 210, w = 420, h = 170;
    return sv(520, 250, `${grid(x0, y0, w, h, [.5, 1])}${axes(x0, y0, w, h, 'log [drug]', '% of maximal effect')}${tx(x0 - 8, y0 - h + 4, '100', { a: 'end' })}${tx(x0 - 8, y0 - h / 2 + 4, '50', { a: 'end' })}
      <path d="${sigPath(x0, y0, w, h, .32, .07, 1)}" fill="none" stroke="${C.s}" stroke-width="3"/>
      <path d="${sigPath(x0, y0, w, h, .56, .07, 1)}" fill="none" stroke="${C.ink}" stroke-width="2.2" opacity=".55"/>
      <path d="${sigPath(x0, y0, w, h, .56, .07, .52)}" fill="none" stroke="${C.a}" stroke-width="2.6"/>
      <path d="M${x0 + .32 * w} ${y0 - h / 2}V${y0}M${x0 + .56 * w} ${y0 - h / 2}V${y0}" stroke="${C.mut}" stroke-dasharray="3 4"/>
      <circle cx="${x0 + .32 * w}" cy="${y0 - h / 2}" r="4" fill="${C.s}"/><circle cx="${x0 + .56 * w}" cy="${y0 - h / 2}" r="4" fill="${C.ink}" opacity=".6"/>
      ${tx(x0 + .32 * w, y0 + 15, 'EC50 A', { a: 'middle', s: 10, w: 700, c: C.s })}${tx(x0 + .56 * w, y0 + 15, 'EC50 B', { a: 'middle', s: 10, w: 700 })}
      ${tx(x0 + .12 * w, y0 - h + 28, 'Drug A', { w: 700, c: C.s })}${tx(x0 + .62 * w, y0 - h + 34, 'Drug B', { w: 700 })}${tx(x0 + .76 * w, y0 - h * .44, 'Partial agonist', { w: 700, c: C.a })}
      ${tx(x0 + w, y0 - h - 10, 'Emax (efficacy)', { a: 'end', w: 700, c: C.ink })}<path d="M${x0} ${y0 - h}H${x0 + w}" stroke="${C.ink}" stroke-dasharray="6 4" opacity=".45"/>`);
  },
  quantal() {
    const x0 = 56, y0 = 210, w = 420, h = 170, e = .3, l = .66;
    return sv(520, 250, `${grid(x0, y0, w, h, [.5, 1])}${axes(x0, y0, w, h, 'log dose', '% of subjects responding')}${tx(x0 - 8, y0 - h + 4, '100', { a: 'end' })}${tx(x0 - 8, y0 - h / 2 + 4, '50', { a: 'end' })}
      <path d="${sigPath(x0, y0, w, h, e, .065, 1)}" fill="none" stroke="${C.ok}" stroke-width="3"/><path d="${sigPath(x0, y0, w, h, l, .065, 1)}" fill="none" stroke="${C.a}" stroke-width="3"/>
      <path d="M${x0 + e * w} ${y0 - h / 2}V${y0}M${x0 + l * w} ${y0 - h / 2}V${y0}" stroke="${C.mut}" stroke-dasharray="3 4"/>
      <circle cx="${x0 + e * w}" cy="${y0 - h / 2}" r="4.5" fill="${C.ok}"/><circle cx="${x0 + l * w}" cy="${y0 - h / 2}" r="4.5" fill="${C.a}"/>
      <path d="M${x0 + e * w} ${y0 - h / 2 - 22}V${y0 - h / 2 - 30}H${x0 + l * w}V${y0 - h / 2 - 22}" fill="none" stroke="${C.ink}" stroke-width="1.4"/>
      <rect x="${x0 + (e + l) / 2 * w - 62}" y="${y0 - h / 2 - 48}" width="124" height="22" rx="11" fill="${C.ink}"/>${tx(x0 + (e + l) / 2 * w, y0 - h / 2 - 33, 'TI = LD50 / ED50', { a: 'middle', s: 11, w: 700, c: 'var(--paper)' })}
      ${tx(x0 + e * w, y0 + 15, 'ED50', { a: 'middle', s: 10.5, w: 700, c: C.ok })}${tx(x0 + l * w, y0 + 15, 'LD50', { a: 'middle', s: 10.5, w: 700, c: C.a })}
      ${tx(x0 + .05 * w, y0 - h + 26, 'Therapeutic effect', { w: 700, c: C.ok })}${tx(x0 + .86 * w, y0 - h * .38, 'Death', { w: 700, c: C.a })}`);
  },
  antag() {
    const one = (ox, title, sub, shift) => { const x0 = ox + 40, y0 = 190, w = 250, h = 120; return `${tx(ox + 10, 22, title, { s: 13, w: 700, c: C.ink })}${tx(ox + 10, 40, sub, { s: 10.5 })}${axes(x0, y0, w, h, 'log [agonist]', 'effect')}
      <path d="${sigPath(x0, y0, w, h, .3, .07, 1)}" fill="none" stroke="${C.s}" stroke-width="2.6"/>${tx(x0 + 8, y0 - h + 4, 'agonist alone', { s: 10 })}
      ${shift === 'r' ? `<path d="${sigPath(x0, y0, w, h, .62, .07, 1)}" fill="none" stroke="${C.a}" stroke-width="2.6"/><path d="M${x0 + .36 * w} ${y0 - h * .55}H${x0 + .55 * w}" stroke="${C.ink}" stroke-width="1.8"/><path d="M${x0 + .57 * w} ${y0 - h * .55}l-8-4.5v9z" fill="${C.ink}"/>${tx(x0 + w, y0 - h * .22, '+ antagonist', { a: 'end', s: 10, w: 700, c: C.a })}`
        : `<path d="${sigPath(x0, y0, w, h, .3, .07, .55)}" fill="none" stroke="${C.a}" stroke-width="2.6"/><path d="M${x0 + .8 * w} ${y0 - h + 8}V${y0 - h * .58}" stroke="${C.ink}" stroke-width="1.8"/><path d="M${x0 + .8 * w} ${y0 - h * .55}l-4.5-8h9z" fill="${C.ink}"/>${tx(x0 + w, y0 - h * .36, '+ antagonist', { a: 'end', s: 10, w: 700, c: C.a })}`}`; };
    return sv(660, 230, one(0, 'Competitive antagonist', 'curve shifts RIGHT → ↓ potency (EC50 ↑), same Emax', 'r') + one(340, 'Non-competitive antagonist', 'curve shifts DOWN → ↓ efficacy (Emax ↓)', 'd'));
  },
  interact() {
    const sq = (x, y, c, dash) => `<rect x="${x}" y="${y}" width="22" height="22" rx="5" fill="${dash ? 'none' : c}" stroke="${dash ? C.ink : 'none'}" stroke-width="1.4" ${dash ? 'stroke-dasharray="3 3"' : ''}/>`;
    const P = (i, t, l, r, res, eq, note) => { const x = i * 222; let g = `<rect x="${x + 2}" y="2" width="210" height="136" rx="14" fill="${C.card}" stroke="${C.ln}"/>${tx(x + 16, 26, t, { s: 12, w: 700, c: C.ink })}`; let cx = x + 16; const y = 48;
      g += sq(cx, y, C.soft) + tx(cx + 30, y + 16, '+', { s: 13 }); cx += 42; g += r ? sq(cx, y, C.soft) : sq(cx, y, 0, 1); cx += 30; g += tx(cx, y + 16, '=', { s: 13 }); cx += 14;
      for (let k = 0; k < res; k++) { g += sq(cx, y, C.a); cx += 26; } g += tx(x + 198, 124, eq, { a: 'end', s: 20, i: 1, c: C.ink }) + tx(x + 16, 96, note, { s: 10 }); return g; };
    return sv(664, 140, P(0, 'Summation (addition)', 1, 1, 2, '1 + 1 = 2', 'half dose of each') + P(1, 'Synergism', 1, 1, 3, '1 + 1 = 3', 'more than the sum') + P(2, 'Potentiation', 1, 0, 2, '1 + 0 = 2', 'e.g. barbiturates + salicylates'));
  },
  bioavail() {
    const bar = (y, t, f, lab, big) => `${tx(0, y - 8, t, { s: 11.5, w: 700, c: C.ink })}<rect x="0" y="${y}" width="380" height="24" rx="12" fill="${C.p2}"/><rect x="0" y="${y}" width="${380 * f}" height="24" rx="12" fill="${C.s}" opacity="${f < 1 ? .75 : .95}"/>${tx(12, y + 16, lab, { s: 10.5, w: 600, c: '#fff' })}${tx(470, y + 19, big, { a: 'end', s: 22, i: 1, c: C.ink })}`;
    return sv(480, 120, bar(22, 'IV 100 mg', 1, '100 mg reach circulation unchanged', '100%') + bar(82, 'Oral 100 mg', .7, '70 mg absorbed unchanged', '70%') + tx(380, 120, '30 mg lost', { a: 'end', s: 9.5 }));
  },
  perfusion() {
    const c = (x, y, t, hi) => `<circle cx="${x}" cy="${y}" r="27" fill="${hi ? C.soft : 'none'}" stroke="${hi ? C.s : C.ln}" stroke-width="1.6" ${hi ? '' : 'stroke-dasharray="4 3"'}/>${tx(x, y + 4, t, { a: 'middle', s: 10.5, w: 700, c: C.ink })}`;
    return sv(470, 200, `${tx(0, 14, 'HIGH perfusion · drug arrives first', { s: 10.5, w: 700, c: C.s })}${c(30, 50, 'Heart', 1)}${c(94, 50, 'Kidney', 1)}${c(158, 50, 'Liver', 1)}${c(222, 50, 'Brain', 1)}
      ${tx(0, 112, 'LOW perfusion · redistributed later', { s: 10.5, w: 700 })}${c(30, 150, 'Viscera')}${c(94, 150, 'Skin')}${c(158, 150, 'Fat')}
      <path d="M330 18V176" stroke="${C.a}" stroke-width="2"/><path d="M330 182l-5-9h10z" fill="${C.a}"/>${tx(346, 30, 'brain · liver · kidney', { s: 10.5, w: 700, c: C.ink })}${tx(346, 100, '> skeletal muscle', { s: 10.5, w: 600, c: C.ink })}${tx(346, 170, '> adipose tissue', { s: 10.5, w: 600, c: C.ink })}`);
  },
  binding() {
    return sv(480, 150, `<path d="M40 70c0-34 40-46 80-40s60 10 64 40-24 52-70 50-74-16-74-50z" fill="${C.soft}" stroke="${C.s}" stroke-width="1.6"/>${tx(112, 64, 'Albumin', { a: 'middle', s: 12, w: 700, c: C.ink })}
      ${[[70, 52], [150, 50], [86, 96], [146, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${C.g}"/>`).join('')}${tx(112, 138, 'BOUND = inactive · reservoir', { a: 'middle', s: 10.5, w: 700, c: C.ink })}
      <path d="M220 62h60M280 62l-7-4v8z M280 80h-60M220 80l7-4v8z" stroke="${C.ink}" stroke-width="1.6" fill="${C.ink}"/>${tx(250, 100, 'equilibrium', { a: 'middle', s: 9.5 })}
      ${[[330, 40], [372, 64], [350, 92], [410, 44], [420, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${C.a}"/>`).join('')}${tx(376, 126, 'FREE = active', { a: 'middle', s: 11, w: 700, c: C.a })}${tx(376, 142, 'distributes, acts, eliminated', { a: 'middle', s: 9.5 })}`);
  },
  vd() {
    return sv(480, 170, `<rect x="30" y="20" width="84" height="130" rx="42" fill="${C.bad || 'var(--bad-soft)'}" style="fill:var(--bad-soft)" stroke="var(--bad)" stroke-width="1.6"/>${tx(72, 90, 'blood', { a: 'middle', s: 11, w: 700, c: C.ink })}
      <path d="M150 52l58-30M196 16l26 14-6 10-26-14z" fill="none" stroke="${C.mut}" stroke-width="1.6"/>
      ${tx(240, 54, 'plasma concentration', { s: 10 })}${tx(240, 72, 'Cp = 50 mg/L', { s: 13, w: 700, c: C.ink })}
      <rect x="240" y="88" width="210" height="52" rx="12" fill="${C.soft}" stroke="${C.s}"/>${tx(345, 108, 'Vd = Q / Cp = 1000 / 50', { a: 'middle', s: 11.5, w: 700, c: C.ink })}${tx(345, 131, '= 20 L', { a: 'middle', s: 19, i: 1, c: C.s })}
      ${tx(150, 164, 'total drug in body Q = 1000 mg', { s: 10 })}`);
  },
  phases() {
    const row = (y, items, ex) => { let x = 0, g = ''; items.forEach((it, i) => { const w = it[2] || 120; g += `<rect x="${x}" y="${y}" width="${w}" height="46" rx="23" fill="${it[3] || C.card}" stroke="${it[4] || C.ln}" stroke-width="1.5"/>${tx(x + w / 2, y + 20, it[0], { a: 'middle', s: 11, w: 700, c: C.ink })}${tx(x + w / 2, y + 35, it[1], { a: 'middle', s: 8.8 })}`; x += w; if (i < items.length - 1) { g += `<path d="M${x + 4} ${y + 23}h18" stroke="${ex ? C.a : C.s}" stroke-width="1.8"/><path d="M${x + 24} ${y + 23}l-7-4v8z" fill="${ex ? C.a : C.s}"/>`; x += 28; } }); return g; };
    return sv(700, 180, tx(0, 14, 'USUAL ORDER', { s: 10, w: 700, c: C.s }) + row(24, [['Drug', 'after absorption', 100], ['Phase I (non-synthetic)', 'oxidation (CYP450) · reduction · hydrolysis', 190, C.soft, C.s], ['Phase II (synthetic)', 'conjugation by transferases', 170, C.soft, C.s], ['Excreted', 'polar metabolite', 100]]) +
      tx(0, 104, 'THE EXCEPTION · ISONIAZID (phase II first)', { s: 10, w: 700, c: C.a }) + row(114, [['Isoniazid', '', 100, 'var(--crimson-soft)', C.a], ['Acetylation', 'Phase II · FIRST', 140, 'var(--gold)', 'var(--gold-line)'], ['Acetyl isoniazid', '', 140], ['Hydrolysis → isonicotinic acid', 'Phase I · SECOND', 196]], 1));
  },
  adme() {
    const b = (x, y, w, t, s, hl) => `<rect x="${x}" y="${y}" width="${w}" height="50" rx="14" fill="${hl ? C.soft : C.card}" stroke="${hl ? C.s : C.ln}" stroke-width="1.6"/>${tx(x + w / 2, y + 22, t, { a: 'middle', s: 12, w: 700, c: C.ink })}${s ? tx(x + w / 2, y + 38, s, { a: 'middle', s: 9.5 }) : ''}`;
    const ar = (x1, x2, y, l) => `<path d="M${x1} ${y}H${x2 - 6}" stroke="${C.s}" stroke-width="1.8"/><path d="M${x2} ${y}l-8-4.5v9z" fill="${C.s}"/>${tx((x1 + x2) / 2, y - 8, l, { a: 'middle', s: 9.5, w: 700 })}`;
    return sv(700, 190, `${b(0, 60, 120, 'Dose', 'site of administration')}${ar(124, 216, 85, 'ABSORPTION')}${b(220, 60, 170, 'Systemic circulation', 'free drug ⇄ bound drug', 1)}${ar(394, 486, 85, 'DISTRIBUTION')}${b(490, 60, 120, 'Tissues', 'site of action')}${ar(614, 636, 85, '')}<rect x="640" y="60" width="58" height="50" rx="14" fill="var(--crimson-soft)" stroke="${C.a}" stroke-width="1.6"/>${tx(669, 90, 'Effect', { a: 'middle', s: 11.5, w: 700, c: C.ink })}
      <path d="M60 56V20H305V52" fill="none" stroke="${C.a}" stroke-width="1.5" stroke-dasharray="5 4"/><path d="M305 58l-4.5-8h9z" fill="${C.a}"/>${tx(318, 26, 'IV injection: no absorption step (bypasses it)', { s: 10, w: 600, c: C.a })}
      <path d="M305 114v22" stroke="${C.ink}" stroke-width="1.6"/><path d="M305 142l-4.5-8h9z" fill="${C.ink}"/><rect x="170" y="146" width="270" height="34" rx="12" fill="${C.p2}"/>${tx(305, 168, 'Elimination: metabolism (liver) + excretion (kidney)', { a: 'middle', s: 11, w: 700, c: C.ink })}`);
  },
  halflife() {
    const x0 = 50, y0 = 180, w = 400, h = 140; const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * 4.6; pts.push(`${(x0 + t / 4.6 * w).toFixed(1)},${(y0 - Math.pow(.5, t) * h).toFixed(1)}`); }
    const mk = [[0, '100%'], [1, '50%'], [2, '25%'], [3, '12.5%'], [4, '6.25%']].map(([t, l]) => { const x = x0 + t / 4.6 * w, y = y0 - Math.pow(.5, t) * h; return `<circle cx="${x}" cy="${y}" r="4.5" fill="${C.card}" stroke="${C.a}" stroke-width="2"/>${tx(x + 8, y - 8, l, { s: 10.5, w: 700, c: C.ink })}${tx(x, y0 + 15, String(t), { a: 'middle', s: 10 })}`; }).join('');
    return sv(480, 220, `${axes(x0, y0, w, h, 'time (number of half-lives)', 'plasma conc. %')}<path d="M${pts.join('L')}" fill="none" stroke="${C.a}" stroke-width="3"/>${mk}${tx(x0 + w, y0 - h, 'each t½ removes 50%', { a: 'end', s: 10.5, w: 700, c: C.a })}`);
  },
  css() {
    const x0 = 50, y0 = 180, w = 400, h = 140; const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * 5; pts.push(`${(x0 + t / 5 * w).toFixed(1)},${(y0 - (1 - Math.pow(.5, t)) * h).toFixed(1)}`); }
    const mk = [[1, '50%'], [2, '75%'], [3, '87.5%*'], [4, '~95%']].map(([t, l]) => { const x = x0 + t / 5 * w, y = y0 - (1 - Math.pow(.5, t)) * h; return `<circle cx="${x}" cy="${y}" r="4.5" fill="${C.card}" stroke="${C.s}" stroke-width="2"/>${tx(x - 6, y - 10, l, { a: 'end', s: 10.5, w: 700, c: C.ink })}`; }).join('');
    return sv(480, 220, `${axes(x0, y0, w, h, 'time (number of half-lives)', '% of Css')}<path d="M${x0} ${y0 - h}H${x0 + w}" stroke="${C.ink}" stroke-dasharray="6 4" opacity=".5"/>${tx(x0 + 6, y0 - h - 8, 'Css (absorption = elimination)', { s: 10.5, w: 700, c: C.ink })}<path d="M${pts.join('L')}" fill="none" stroke="${C.s}" stroke-width="3"/>${mk}${[0, 1, 2, 3, 4, 5].map(t => tx(x0 + t / 5 * w, y0 + 15, String(t), { a: 'middle', s: 10 })).join('')}`);
  },
};

/* ---------- question bank ---------- */
function start(ids, opt = {}) {
  ids = ids.filter(id => QI[id]); if (!ids.length) return toast('مفيش أسئلة بالاختيارات دي');
  if (opt.shuffle !== false && (opt.shuffle || S.set.shuffle)) ids = shuffle(ids);
  if (opt.n) ids = ids.slice(0, opt.n);
  SES = { ids, i: 0, ans: {}, conf: {}, elim: {}, mode: opt.mode || 'practice', title: opt.title || 'جلسة حل', t0: now(), limit: opt.mode === 'exam' ? Math.max(5, ids.length) * 72 : 0, finished: false, qt: now(), duel: opt.duel || null };
  go('#/session');
}
const B = { lecs: new Set(), type: 'all', status: 'all', n: 20, mode: 'practice', shuffle: true, g: CLOSED('final') ? 'prac' : 'final' };
// written answers: compare questions show their table, the rest a list with the label in bold
const maHtml = q => q.tbl ? `<div class="tw matb"><table><thead><tr>${q.tbl.h.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.tbl.r.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : `<ul style="margin:0;padding-left:18px">${(q.ma || []).map(m => `<li>${esc(m).replace(/^([^:;.]{2,48}): /, '<b>$1:</b> ')}</li>`).join('')}</ul>`;
const full = q => q.w ? null : q.ma ? q : QI[q.of] || null; // the file's whole answer behind a choice question
function vBank(r) {
  const sid = SUBJ[r.p[0]] ? r.p[0] : (S.last && LEC[S.last.lec] ? LEC[S.last.lec].s : 'micro');
  const pre = r.q.get('l'); if (r.q.get('mode') === 'exam') B.mode = 'exam'; if (GRP[r.q.get('g')]) B.g = r.q.get('g'); if (pre && LEC[pre]) B.g = LEC[pre].g;
  if (pre && LEC[pre] && !CLOSED(B.g)) { B.lecs = new Set([pre]); } else if (!B.lecs.size || r.q.get('g')) B.lecs = new Set(lecsOf(sid).filter(l => CLOSED(B.g) ? !CLOSED(l.g) : l.g === B.g).map(l => l.id));
  const s = SUBJ[sid];
  const gl = lecsOf(sid).filter(l => l.g === B.g), gids = gl.flatMap(l => byLec[l.id]);
  const rows = gl.map(l => { if (CLOSED(l.g)) return `<div class="card lecr lr2 shutl" data-s="${l.s}"><span class="badge lr-b"><small>${l.badge[0] === 'L' ? 'LEC' : 'ANS'}</small>${esc(l.badge.replace(/^[LPA]/, ''))}</span><div style="min-width:0"><div class="t"><span class="en">${esc(l.title)}</span></div></div><div class="acts">${SOONB}</div></div>`; const ids = byLec[l.id] || [], a = agg(ids), w = ids.filter(id => QI[id].w).length, left = ids.filter(id => !st(id)).length, mi = ids.filter(id => ['bad', 'g'].includes(st(id))).length; return `
    <div class="card lecr lr2" data-s="${l.s}" id="r-${l.id}" ${pre === l.id ? 'style="outline:2px solid var(--s)"' : ''}>
      <span class="badge lr-b"><small>${l.g === 'prac' ? 'LAB' : l.badge[0] === 'L' ? 'LEC' : 'ANS'}</small>${esc(l.badge.replace(/^[LPA]/, ''))}</span>
      <div style="min-width:0"><div class="t"><span class="en">${esc(l.title)}</span></div><div class="s lr-s"><span>${ic('qs')}<b>${ids.length}</b> سؤال</span>${w ? `<span>${ic('note')}<b>${w}</b> Written</span>` : ''}<span>${ic('target')}دقتك <b>${a.acc}%</b></span></div></div>
      <div class="pg lr-pg">${ring(pct(a.done, ids.length), 'var(--s)', pct(a.done, ids.length) + '%', 'sm')}<div style="flex:1;min-width:0">${stack(a)}<div class="li-s" style="margin-top:6px">حليت ${a.done} من ${ids.length}</div></div></div>
      <div class="acts"><button class="btn sm pri" data-go="${l.id}">${ic('play')} ابدأ</button>${left && left < ids.length ? `<button class="btn sm" data-left="${l.id}">اللي لسه (${left})</button>` : ''}${mi ? `<button class="btn sm" data-mi="${l.id}" style="color:var(--bad)">الغلط (${mi})</button>` : ''}</div>
    </div>`; }).join('');
  const shut = CLOSED(B.g) ? `<div class="card shut">${ic('note')}<div><h3>أسئلة الفاينال بتتراجع</h3><p>بنراجعها على ملفات الكلية وراجعة قريباً. اللي حليته محفوظ زي ما هو.</p></div></div>` : '';
  const seg = (k, opts) => `<div class="seg" data-k="${k}">${opts.map(([v, t]) => `<button data-v="${v}" class="${B[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const el = view(`
  <div class="ph"><div><span class="eyebrow">Question bank · ${Q.length} questions</span><h1>بنك الأسئلة</h1><p>${CLOSED('final') ? 'أسئلة العملي بصور السلايدات والعينات. أسئلة الفاينال بتتراجع وراجعة قريباً.' : 'أسئلة العملي بصور السلايدات والعينات، وأسئلة الفاينال والإند موديول.'} اختار القسم والمحاضرة وابدأ، أو اعمل امتحان على مزاجك من الجنب.</p></div></div>
  <div class="subtabs">${D.subjects.map(x => `<a href="#/bank/${x.id}" data-s="${x.id}" class="${x.id === sid ? 'on' : ''}">${emb(x.id, 'xs')}<span class="disp">${esc(x.code)}</span>${esc(x.name)}<span class="li-s" style="color:inherit;opacity:.75">${idsOfS(x.id).length}</span></a>`).join('')}</div>
  <div class="bq">
    <div><div class="bq-h" data-s="${sid}">${emb(sid)}<div style="flex:1;min-width:0"><h2>${esc(s.name)}</h2><small>${shut ? `${GRP[B.g]} · ${gl.length} محاضرات` : `${GRP[B.g]} · ${gl.length} ${B.g === 'prac' ? 'أجزاء' : 'محاضرات'} · ${nq(gids.length)}`}</small></div>${legend()}</div>
      <div class="gsw">${Object.keys(GRP).map(g => `<button data-g="${g}" class="${B.g === g ? 'on' : ''}">${ic(g === 'prac' ? 'eye' : 'exam')}<span><b>${GRP[g]}</b><small>${CLOSED(g) ? SOONB : nq(lecsOf(sid).filter(l => l.g === g).reduce((n, l) => n + byLec[l.id].length, 0))}</small></span></button>`).join('')}</div>${sid === 'micro' && B.g === 'prac' ? `<a class="card stat labc" href="#/lab"><div class="bigico" style="background:var(--micro-soft);color:var(--micro)">${ic('eye')}</div><div style="flex:1;min-width:0"><h3>معمل المايكرو 3D</h3><p>الأطباق والأنابيب قدامك، لفّها وجاوب عليها</p></div>${ic('chevL')}</a>` : ['path', 'para'].includes(sid) && B.g === 'prac' ? `<a class="card stat labc" href="#/scope"><div class="bigico" style="background:var(--${sid}-soft);color:var(--${sid})">${ic('target')}</div><div style="flex:1;min-width:0"><h3>المايكروسكوب</h3><p>سلايدات حقيقية، ظبط الفوكس وقول دي إيه</p></div>${ic('chevL')}</a>` : ''}${shut}<div class="lecs">${rows}</div></div>
    <aside class="card builder bd2" id="bld">
      <div class="bd-h">${tile('sparkle', 'var(--crimson)')}<div><h3>اعمل جلسة على مزاجك</h3><div class="li-s">اختار المحاضرات والإعدادات وابدأ</div></div></div>
      <div class="field"><div class="row" style="flex-wrap:wrap;gap:6px"><span class="lb bd-l">${ic('book')} المحاضرات</span><span class="sp"></span><button class="btn xs ghost" id="b-all">الكل</button>${Object.keys(GRP).map(g => `<button class="btn xs ghost" data-bg="${g}" ${CLOSED(g) ? 'disabled title="قريباً"' : ''}>${GRP[g]}</button>`).join('')}<button class="btn xs ghost" id="b-none">ولا حاجة</button></div>
        ${D.subjects.map(x => `<div class="lecpick" data-s="${x.id}" style="margin-top:8px"><span class="lp-s">${esc(x.short)}</span>${lecsOf(x.id).map(l => `<button data-l="${l.id}" ${CLOSED(l.g) ? 'disabled title="قريباً"' : ''} class="${B.lecs.has(l.id) ? 'on' : ''}">${esc(l.badge)}</button>`).join('')}</div>`).join('')}</div>
      <div class="field"><span class="lb bd-l">${ic('text')} النوع</span>${seg('type', [['all', 'الكل'], ['mcq', 'MCQ'], ['w', 'Written']])}</div>
      <div class="field"><span class="lb bd-l">${ic('flag')} الأسئلة</span>${seg('status', [['all', 'الكل'], ['new', 'اللي لسه'], ['wrong', 'الغلط والتخمين'], ['flag', 'المحفوظة']])}</div>
      <div class="field"><span class="lb bd-l">${ic('target')} العدد <b id="b-n" class="ltr bd-n"></b></span><input type="range" class="range" id="b-range" min="5" max="100" step="5"></div>
      <div class="field"><span class="lb bd-l">${ic('clock')} الطريقة</span>${seg('mode', [['practice', 'تدريب (تشوف الإجابة على طول)'], ['exam', 'امتحان بوقت']])}</div>
      <label class="toggle"><input type="checkbox" id="b-sh" ${B.shuffle ? 'checked' : ''}>ترتيب عشوائي</label>
      <button class="btn pri" style="width:100%;margin-top:12px" id="b-go">${ic('play')} <span id="b-cnt"></span></button>
    </aside>
  </div>`);
  const pool = () => Q.filter(q => B.lecs.has(q.lec) && (B.type === 'all' || (B.type === 'w' ? q.w : !q.w)) &&
    (B.status === 'all' || (B.status === 'new' ? !st(q.id) : B.status === 'wrong' ? ['bad', 'g'].includes(st(q.id)) : S.flag[q.id]))).map(q => q.id);
  const upd = () => { const n = pool().length; const rg = $('#b-range'); rg.max = Math.max(5, Math.ceil(n / 5) * 5); if (+rg.value > +rg.max) rg.value = rg.max; const k = Math.min(+rg.value, n);
    $('#b-n').textContent = n ? `${k} من ${n}` : '0'; $('#b-cnt').textContent = n ? `${B.mode === 'exam' ? 'ابدأ الامتحان' : 'ابدأ'} · ${nq(k)}` : 'مفيش أسئلة'; $('#b-go').disabled = !n; };
  $('#b-range').value = B.n; $('#b-range').oninput = e => { B.n = +e.target.value; upd(); };
  $$('.seg', el).forEach(sg => sg.onclick = e => { const b = e.target.closest('button'); if (!b) return; B[sg.dataset.k] = b.dataset.v; $$('button', sg).forEach(x => x.classList.toggle('on', x === b)); upd(); });
  $$('.lecpick button', el).forEach(b => b.onclick = () => { const id = b.dataset.l; B.lecs.has(id) ? B.lecs.delete(id) : B.lecs.add(id); b.classList.toggle('on'); upd(); });
  $('#b-all').onclick = () => { LECS.forEach(l => B.lecs.add(l.id)); $$('.lecpick button:not(:disabled)', el).forEach(b => b.classList.add('on')); upd(); };
  $$('[data-bg]', el).forEach(b => b.onclick = () => { B.lecs = new Set(D.lectures.filter(l => l.g === b.dataset.bg).map(l => l.id)); $$('.lecpick button', el).forEach(x => x.classList.toggle('on', B.lecs.has(x.dataset.l))); upd(); });
  $$('[data-g]', el).forEach(b => b.onclick = () => { if (B.g !== b.dataset.g) go(`#/bank/${sid}?g=${b.dataset.g}`); });
  $('#b-none').onclick = () => { B.lecs.clear(); $$('.lecpick button', el).forEach(b => b.classList.remove('on')); upd(); };
  $('#b-sh').onchange = e => B.shuffle = e.target.checked;
  $('#b-go').onclick = () => { const p = pool(); start(p, { n: Math.min(B.n, p.length), mode: B.mode, shuffle: B.shuffle, title: B.mode === 'exam' ? 'امتحان تجريبي' : 'جلسة مخصوصة' }); };
  $$('[data-go]', el).forEach(b => b.onclick = () => { const l = LEC[b.dataset.go]; start(byLec[l.id], { title: lecName(l) }); });
  $$('[data-left]', el).forEach(b => b.onclick = () => { const l = LEC[b.dataset.left]; start(byLec[l.id].filter(id => !st(id)), { title: lecName(l) + ' · اللي لسه' }); });
  $$('[data-mi]', el).forEach(b => b.onclick = () => { const l = LEC[b.dataset.mi]; start(byLec[l.id].filter(id => ['bad', 'g'].includes(st(id))), { title: lecName(l) + ' · الغلط' }); });
  upd();
  if (pre) setTimeout(() => { const x = $('#r-' + pre); x && x.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
}

/* ---------- session ---------- */
function optOrder(q) {
  if (!SES.ord) SES.ord = {};
  if (!SES.ord[q.id]) { const fixed = !S.set.shuffle || q.o.some(o => /all of the above|none of the above|both|a and b|b and c|a & b|all the above|all of them|none of these|^[a-e] ?(and|&) ?[a-e]/i.test(o.t)); SES.ord[q.id] = fixed ? q.o.map(o => o.l) : shuffle(q.o.map(o => o.l)); }
  return SES.ord[q.id].map(L => q.o.find(o => o.l === L));
}
function vSession() {
  const s = SES; if (!s) return go('#/bank'); if (s.finished) return go('#/results');
  const id = s.ids[s.i], q = QI[id], l = LEC[q.lec], exam = s.mode === 'exam';
  if (!q.w && s.ans[id] && s.ans[id].pick === undefined) delete s.ans[id]; // answered in writing before it became a choice question
  const a = s.ans[id], answered = !!a && !exam && (!q.w || a.res);
  const opts = q.w ? [] : optOrder(q); const multi = q.a && q.a.length > 1;
  const disp = L => { const k = opts.findIndex(o => o.l === L); return k < 0 ? L : 'ABCDEFG'[k]; };
  let body = '';
  if (!q.w) {
    body = `<div class="opts">${opts.map((o, k) => { const L = 'ABCDEFG'[k]; let cls = ''; const picked = a && a.pick.includes(o.l);
      if (answered) cls = q.a.includes(o.l) ? 'ok' : picked ? 'bad' : 'dim'; else if (picked) cls = 'sel';
      if (s.elim[id] && s.elim[id][o.l] && !answered) cls += ' elim';
      const mk = answered ? (q.a.includes(o.l) ? `<span class="mk" style="color:var(--ok)">${ic('check', 2.6)}</span>` : picked ? `<span class="mk" style="color:var(--bad)">${ic('x', 2.6)}</span>` : '') : '';
      return `<button class="opt ${cls}" data-o="${o.l}" ${answered ? 'disabled' : ''}><span class="L">${L}</span><span class="tx">${esc(o.t)}</span>${mk}${!answered && !exam ? `<span class="x" data-el="${o.l}" title="استبعد">${ic('x')}</span>` : ''}</button>`; }).join('')}</div>`;
  } else {
    const shown = a && a.shown;
    body = `${!shown ? `<textarea class="wrin" id="wr" placeholder="جاوب في دماغك أو اكتب هنا الأول (اختياري)…">${esc((a && a.txt) || '')}</textarea>` : ''}
      ${shown ? `<div class="eyebrow" style="margin:4px 0 8px">Model answer · الإجابة النموذجية</div><div class="model">${maHtml(q)}</div>${a.txt ? `<div class="li-s" style="margin-top:10px">إجابتك:</div><div class="model" style="opacity:.8;white-space:pre-line">${esc(a.txt)}</div>` : ''}
        ${!a.res ? `<div class="li-s" style="margin-top:14px">قارن بالإجابة النموذجية وقيّم نفسك:</div><div class="selfg"><button class="btn" data-sg="ok" style="color:var(--ok)">${ic('check')} عرفتها كلها</button><button class="btn" data-sg="g" style="color:var(--guess)">عرفت جزء</button><button class="btn" data-sg="bad" style="color:var(--bad)">${ic('x')} معرفتهاش</button></div>` : ''}` : ''}`;
  }
  let fb = '';
  if (answered && !q.w) {
    const r = a.res; const right = q.a.split('').map(L => `${disp(L)}. ${q.o.find(o => o.l === L).t}`).join(' · ');
    fb = `<div class="fb ${r}"><h4>${r === 'ok' ? `${ic('check', 2.6)} صح!${a.combo >= 3 ? `<span class="combo">🔥 ${a.combo} صح ورا بعض</span>` : ''}` : r === 'g' ? `${ic('check', 2.6)} صح، بس كنت بتخمّن` : a.idk ? `${ic('qs', 2.4)} ولا يهمك، دي الإجابة` : `${ic('x', 2.6)} غلط`}</h4>${r !== 'ok' ? `<div class="li-s">${r === 'g' ? 'هيرجعلك في المراجعة عشان تثبّته.' : a.idk ? 'اتضاف للمراجعة وهيظهرلك تاني على طول. الإجابة الصح:' : 'الإجابة الصح:'}</div>` : ''}${r === 'bad' ? `<div class="x" style="font-weight:600;color:var(--ink)">${esc(right)}</div>` : ''}${q.x ? `<div class="x">${esc(q.x)}</div>` : ''}${q.ai ? `<div class="ai">${ic('sparkle')} الإجابة دي مقترحة من Claude، مش من الكي الرسمي. راجعها على المحاضرة.</div>` : ''}${full(q) ? `<details class="fbd"><summary>كل اللي في الملف عن الموضوع ده</summary><div class="model">${maHtml(full(q))}</div></details>` : ''}</div>`;
  }
  const done = s.ids.filter(x => s.ans[x] && (exam || !QI[x].w || s.ans[x].res)).length;
  const el = view(`<div class="ses" data-s="${l.s}">
    <div class="ses-top"><button class="btn sm ghost" id="s-quit">${ic('x')} ${exam ? 'إنهاء' : 'خروج'}</button><div class="pr"><i style="width:${pct(done, s.ids.length)}%"></i></div><span class="n">${s.i + 1} / ${s.ids.length}</span>${exam ? '<span class="tmr" id="tmr"></span>' : ''}</div>
    <div class="card qcard">
      <div class="qmeta"><span class="badge">${esc(SUBJ[l.s].short)} ${esc(l.badge)}</span><span class="pill src">${esc(SRC[q.src] || q.src)}</span>${q.tag && q.tag !== 'Weekly Qs' && q.tag !== SRC[q.src] ? `<span class="pill">${esc(q.tag)}</span>` : ''}${q.doc ? '<span class="pill doc">الدكتورة قالت عليه</span>' : ''}${q.w ? '<span class="pill">Written</span>' : multi ? '<span class="pill">اختار أكتر من إجابة</span>' : ''}<span class="sp"></span>
        <button class="btn xs ghost" id="s-flag" style="${S.flag[id] ? 'color:#E0A800' : ''}">${ic('bookmark')}${S.flag[id] ? 'محفوظ' : 'احفظ'}</button><button class="btn xs ghost" id="s-note">${ic('note')}ملاحظة</button></div>
      <p class="qtext">${esc(q.q)}</p>
      ${q.pics ? `<div class="qpics">${q.pics.map(p => `<img src="${p}" alt="figure" loading="lazy">`).join('')}</div>` : ''}
      ${body}
      ${!q.w && !answered ? `<div class="qbar">${S.set.conf && !exam ? `<button class="guess ${s.conf[id] ? 'on' : ''}" id="s-g">${ic('sparkle')} بخمّن</button>` : ''}${!exam ? `<button class="idk" id="s-idk">${ic('qs')} مش عارف</button>` : ''}${multi && !exam ? `<button class="btn sm pri" id="s-sub" ${a && a.pick ? '' : 'disabled'}>جاوب</button>` : ''}</div>` : ''}
      ${q.w && !(a && a.shown) ? `<div class="qbar"><button class="btn pri" id="s-show">${ic('eye')} شوف الإجابة النموذجية</button>${!exam ? `<button class="idk" id="s-idk">${ic('qs')} مش عارف</button>` : ''}</div>` : ''}
      ${fb}
      <div class="notebox" id="nb" ${S.note[id] ? '' : 'hidden'}><textarea id="nt" placeholder="اكتب ملاحظتك على السؤال ده…">${esc(S.note[id] || '')}</textarea></div>
    </div>
    <div class="nav-q"><button class="btn" id="s-prev" ${s.i ? '' : 'disabled'}>${ic('chevR')} السابق</button><span class="sp"></span>${s.i === s.ids.length - 1 ? `<button class="btn pri" id="s-end">${ic('check')} خلصت · شوف النتيجة</button>` : `<button class="btn ${answered || exam ? 'pri' : ''}" id="s-next">التالي ${ic('chevL')}</button>`}</div>
    ${exam ? `<div class="qgrid">${s.ids.map((x, k) => `<button data-j="${k}" class="${s.ans[x] ? 'a' : ''} ${k === s.i ? 'cur' : ''} ${S.flag[x] ? 'fl' : ''}">${k + 1}</button>`).join('')}</div>` : ''}
    <div class="keys"><span><span class="kbd">1</span>–<span class="kbd">5</span> اختار</span><span><span class="kbd">G</span> بخمّن</span><span><span class="kbd">0</span> مش عارف</span><span><span class="kbd">Enter</span> التالي</span><span><span class="kbd">←</span><span class="kbd">→</span> تنقّل</span><span><span class="kbd">F</span> احفظ</span></div>
  </div>`);
  const answer = pick => {
    if (exam) { s.ans[id] = { pick }; save(); return render(); }
    const res = q.a.split('').sort().join('') === pick.split('').sort().join('') ? (s.conf[id] ? 'g' : 'ok') : 'bad';
    s.combo = res === 'ok' ? (s.combo || 0) + 1 : 0; s.ans[id] = { pick, res, combo: s.combo }; S.time[today()] = (S.time[today()] || 0) + Math.min(180, (now() - s.qt) / 1000); record(id, res, pick);
    if (res === 'ok' && Object.values(s.ans).filter(x => x.res === 'ok').length % 10 === 0) confetti(40); else if (s.combo && s.combo % 5 === 0) confetti(24);
    render();
  };
  $$('.opt', el).forEach(b => b.onclick = e => {
    if (e.target.closest('[data-el]')) { const L = e.target.closest('[data-el]').dataset.el; s.elim[id] = s.elim[id] || {}; s.elim[id][L] = !s.elim[id][L]; return render(); }
    const L = b.dataset.o;
    if (multi) { const cur = (a && a.pick) || ''; const np = cur.includes(L) ? cur.replace(L, '') : cur + L; s.ans[id] = { pick: np }; if (exam) save(); render(); }
    else answer(L);
  });
  $$('.opt', el).forEach(b => b.oncontextmenu = e => { if (answered || exam) return; e.preventDefault(); const L = b.dataset.o; s.elim[id] = s.elim[id] || {}; s.elim[id][L] = !s.elim[id][L]; render(); });
  const sub = $('#s-sub'); if (sub) sub.onclick = () => answer(s.ans[id].pick);
  const g = $('#s-g'); if (g) g.onclick = () => { s.conf[id] = !s.conf[id]; g.classList.toggle('on'); };
  const idk = $('#s-idk'); if (idk) idk.onclick = () => { s.ans[id] = q.w ? { shown: 1, txt: ($('#wr') || {}).value || '', res: 'bad', idk: 1 } : { pick: '', res: 'bad', idk: 1 }; record(id, 'bad', ''); S.time[today()] = (S.time[today()] || 0) + Math.min(180, (now() - s.qt) / 1000); render(); };
  const sh = $('#s-show'); if (sh) sh.onclick = () => { s.ans[id] = { shown: 1, txt: ($('#wr') || {}).value || '' }; render(); };
  $$('[data-sg]', el).forEach(b => b.onclick = () => { const res = b.dataset.sg; s.ans[id].res = res; if (!exam) { record(id, res); S.time[today()] = (S.time[today()] || 0) + Math.min(300, (now() - s.qt) / 1000); } render(); });
  const wr = $('#wr'); if (wr) wr.oninput = () => { s.ans[id] = Object.assign(s.ans[id] || {}, { txt: wr.value }); };
  $('#s-flag').onclick = () => { S.flag[id] = !S.flag[id]; if (!S.flag[id]) delete S.flag[id]; save(); toast(S.flag[id] ? 'اتحفظ في المحفوظة' : 'اتشال من المحفوظة'); render(); };
  $('#s-note').onclick = () => { const nb = $('#nb'); nb.hidden = !nb.hidden; if (!nb.hidden) $('#nt').focus(); };
  $('#nt').oninput = e => { const v = e.target.value.trim(); if (v) S.note[id] = e.target.value; else delete S.note[id]; save(); };
  const mv = d => { const j = s.i + d; if (j < 0 || j >= s.ids.length) return; s.i = j; s.qt = now(); render(); };
  $('#s-prev').onclick = () => mv(-1);
  const nx = $('#s-next'); if (nx) nx.onclick = () => mv(1);
  const en = $('#s-end'); if (en) en.onclick = () => finish();
  $('#s-quit').onclick = () => { if (exam) finish(); else { if (Object.keys(s.ans).length) finish(true); else { SES = null; go('#/bank'); } } };
  $$('[data-j]', el).forEach(b => b.onclick = () => { s.i = +b.dataset.j; render(); });
  $$('.qpics img', el).forEach(im => im.onclick = () => lightbox(im.src));
  const key = e => {
    if (/TEXTAREA|INPUT/.test(document.activeElement.tagName)) return;
    const k = e.key.toLowerCase();
    if (/^[1-7]$/.test(k) && !q.w && !answered) { const o = opts[+k - 1]; if (o) $(`.opt[data-o="${o.l}"]`).click(); }
    else if (/^[a-g]$/.test(k) && k !== 'f' && k !== 'g' && !q.w && !answered) { const o = opts['abcdefg'.indexOf(k)]; if (o) $(`.opt[data-o="${o.l}"]`).click(); }
    else if ((k === '0' || k === '?') && $('#s-idk')) $('#s-idk').click();
    else if (k === 'g' && $('#s-g')) $('#s-g').click();
    else if (k === 'f') $('#s-flag').click();
    else if (k === 'enter') { if ($('#s-sub') && !$('#s-sub').disabled) $('#s-sub').click(); else if (q.w && $('#s-show')) $('#s-show').click(); else if (nx) nx.click(); else if (en) en.click(); }
    else if (e.key === 'ArrowLeft') mv(1); else if (e.key === 'ArrowRight') mv(-1);
    else if (k === 'escape') $('#s-quit').click();
  };
  addEventListener('keydown', key); cleanup.push(() => removeEventListener('keydown', key));
  if (exam) { const t = setInterval(tick, 1000); tick(); cleanup.push(() => clearInterval(t)); }
}
function tick() {
  const s = SES, el = $('#tmr'); if (!s || !el) return;
  const left = Math.max(0, s.limit - Math.floor((now() - s.t0) / 1000));
  el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('low', left < 60);
  if (!left) { toast('الوقت خلص!'); finish(true); }
}
function finish(force) {
  const s = SES; if (!s) return;
  const left = s.ids.filter(id => !s.ans[id]).length;
  if (!force && left) return modal(`<h3>لسه ${nq(left)} من غير إجابة</h3><p class="muted">تخلّص وتشوف النتيجة برضه؟</p><div class="row" style="margin-top:12px"><button class="btn pri" id="mfin">${ic('check')} أيوه خلّص</button><span class="sp"></span><button class="btn ghost" data-close>أكمّل حل</button></div>`, m => { $('#mfin', m).onclick = () => { m.remove(); finish(true); }; });
  if (s.mode === 'exam') s.ids.forEach(id => { const a = s.ans[id], q = QI[id]; if (!a || q.w) return; a.res = q.a.split('').sort().join('') === (a.pick || '').split('').sort().join('') ? 'ok' : 'bad'; record(id, a.res, a.pick); });
  s.finished = true; s.t1 = now(); if (s.mode === 'exam') S.time[today()] = (S.time[today()] || 0) + (s.t1 - s.t0) / 1000; save();
  go('#/results');
}
function vResults() {
  const s = SES; if (!s || !s.finished) return go('#/bank');
  const rs = s.ids.map(id => (s.ans[id] && s.ans[id].res) || 'skip');
  const ok = rs.filter(r => r === 'ok').length, g = rs.filter(r => r === 'g').length, bad = rs.filter(r => r === 'bad').length, sk = rs.filter(r => r === 'skip').length;
  const score = pct(ok + g, s.ids.length);
  if (score >= 80) setTimeout(() => confetti(), 300);
  const per = {}; s.ids.forEach((id, k) => { const L = QI[id].lec; per[L] = per[L] || { n: 0, ok: 0 }; per[L].n++; if (['ok', 'g'].includes(rs[k])) per[L].ok++; });
  const msg = score >= 85 ? 'عاش! مستوى ممتاز' : score >= 70 ? 'شغل حلو، كمّل' : score >= 50 ? 'قربت، راجع الغلط' : 'متقلقش، راجع الملخص وارجع تاني';
  const mins = Math.max(1, Math.round((s.t1 - s.t0) / 6e4));
  const el = view(`
  ${s.duel ? duelCard(s, rs) : ''}
  <div class="card pad-l res-hero">${ring(score, score >= 70 ? 'var(--ok)' : score >= 50 ? 'var(--guess)' : 'var(--bad)', score + '%')}
    <div style="flex:1;min-width:220px"><span class="eyebrow">${esc(s.mode === 'exam' ? 'Mock exam' : 'Practice')} · ${esc(s.title)}</span><h1>${score >= 70 ? 'Well done' : 'Keep going'}</h1><p style="margin:6px 0 0;font-weight:700">${msg}</p>
      <div class="legend" style="margin-top:10px"><span><i style="background:var(--ok)"></i>صح ${ok}</span><span><i style="background:var(--guess)"></i>تخمين ${g}</span><span><i style="background:var(--bad)"></i>غلط ${bad}</span>${sk ? `<span><i style="background:var(--paper-2)"></i>سبتهم ${sk}</span>` : ''}<span>${ic('clock')} ${mins} دقيقة</span></div></div>
    <div class="row" style="flex-wrap:wrap"><button class="btn pri" id="r-wrong" ${bad + g ? '' : 'disabled'}>${ic('review')} حل الغلط تاني</button><button class="btn" id="r-again">${ic('shuffle')} نفس الجلسة</button><a class="btn ghost" href="#/bank">بنك الأسئلة</a></div>
  </div>
  ${Object.keys(per).length > 1 ? `<div class="card" style="margin-top:16px"><h3 style="font-size:16px;margin-bottom:8px">حسب المحاضرة</h3>${Object.entries(per).map(([L, v]) => `<div class="acc-row" data-s="${LEC[L].s}"><span>${esc(lecName(LEC[L]))}</span><div class="bar"><i style="width:${pct(v.ok, v.n)}%;background:var(--s)"></i></div><span>${v.ok}/${v.n}</span></div>`).join('')}</div>` : ''}
  <div class="row" style="margin:24px 0 10px"><h3 style="font-size:17px">راجع إجاباتك</h3><span class="sp"></span><div class="seg" id="rf"><button data-v="all" class="on">الكل</button><button data-v="bad">الغلط</button><button data-v="g">التخمين</button></div></div>
  <div class="rlist" id="rl"></div>`);
  const paint = f => { $('#rl').innerHTML = s.ids.map((id, k) => [id, k]).filter(([id, k]) => f === 'all' || rs[k] === f).map(([id, k]) => { const q = QI[id], a = s.ans[id], r = rs[k];
    const right = q.w ? (q.ma || []).join(' · ') : q.a.split('').map(L => `${L}. ${(q.o.find(o => o.l === L) || {}).t}`).join(' · ');
    const yours = a && a.pick && !q.w && r === 'bad' ? `<div class="a" style="color:var(--bad)">Yours: ${esc(a.pick.split('').map(L => (q.o.find(o => o.l === L) || {}).t).join(' · '))}</div>` : '';
    return `<div class="card ritem"><span class="dot" style="background:${r === 'ok' ? 'var(--ok)' : r === 'g' ? 'var(--guess)' : r === 'bad' ? 'var(--bad)' : 'var(--new)'}">${k + 1}</span><div style="flex:1;min-width:0"><div class="q">${esc(q.q)}</div>${yours}<div class="a"><b style="color:var(--ok)">✓</b> ${esc(right)}</div>${q.x ? `<div class="a">${esc(q.x)}</div>` : ''}</div><button class="btn xs ghost" data-fl="${id}" style="${S.flag[id] ? 'color:#E0A800' : ''}">${ic('bookmark')}</button></div>`; }).join('') || '<p class="muted">مفيش حاجة هنا.</p>';
    $$('[data-fl]').forEach(b => b.onclick = () => { const id = b.dataset.fl; S.flag[id] = !S.flag[id]; if (!S.flag[id]) delete S.flag[id]; save(); b.style.color = S.flag[id] ? '#E0A800' : ''; toast(S.flag[id] ? 'اتحفظ' : 'اتشال'); }); };
  $('#rf').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('#rf button').forEach(x => x.classList.toggle('on', x === b)); paint(b.dataset.v); };
  paint('all'); if (s.duel) duelWire(s);
  $('#r-wrong').onclick = () => start(s.ids.filter((id, k) => ['bad', 'g'].includes(rs[k])), { title: s.title + ' · الغلط', mode: 'practice' });
  $('#r-again').onclick = () => start(s.ids, { title: s.title, mode: s.mode });
}

/* ---------- smart review ---------- */
const RV0 = `<div class="rv0"><div><b>1</b><h3>حل أسئلة عادي</h3><p>من بنك الأسئلة أو امتحان تجريبي.</p></div><div><b>2</b><h3>اللي تغلط فيه ينزل هنا</h3><p>ومعاه اللي خمّنته أو قلت عليه “مش عارف”.</p></div><div><b>3</b><h3>يرجعلك في ميعاده</h3><p>كل ما تجاوبه صح، يبعد أكتر.</p></div></div><div class="rv0-a"><a class="btn pri" href="#/bank">${ic('play')} ابدأ حل</a><a class="btn" href="#/cards">${ic('cards')} الكروت</a></div>`;
function vReview() {
  const d = due(), tracked = Object.keys(S.srs).filter(id => QI[id]).length;
  const boxes = [1, 2, 3, 4, 5].map(b => Object.keys(S.srs).filter(id => QI[id] && S.srs[id].b === b).length);
  const soon = Object.keys(S.srs).filter(id => QI[id] && S.srs[id].d > now() && S.srs[id].d < now() + DAY).length;
  view(`
  <div class="ph"><div><span class="eyebrow">Spaced review</span><h1>المراجعة الذكية</h1><p>أي سؤال تغلط فيه أو تقول عليه “مش عارف” بيظهر هنا على طول. لما تحله صح في المراجعة بيبعد شوية (يوم ← يومين ← 3 ← 5)، والسؤال اللي خمّنته بيرجع بعد 12 ساعة. ومفيش سؤال بيتأجل بعد يوم ${esc(new Date(lastCall()).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }))}، يعني آخر يوم قبل الامتحان تقدر تراجع كل حاجة.</p></div></div>
  <div class="grid g3">
    <div class="card stat"><div class="bigico" style="background:var(--crimson-soft);color:var(--crimson)">${ic('review')}</div><div><h3 style="font-size:28px;font-family:var(--f-disp);font-weight:400">${d.length}</h3><p>مستنيين دلوقتي</p></div></div>
    <div class="card stat"><div class="bigico" style="background:var(--guess-soft);color:var(--guess)">${ic('clock')}</div><div><h3 style="font-size:28px;font-family:var(--f-disp);font-weight:400">${soon}</h3><p>هييجوا خلال 24 ساعة</p></div></div>
    <div class="card stat"><div class="bigico" style="background:var(--ok-soft);color:var(--ok)">${ic('target')}</div><div><h3 style="font-size:28px;font-family:var(--f-disp);font-weight:400">${tracked}</h3><p>سؤال في المراجعة</p></div></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:12px"><h3 style="font-size:16px">الصناديق</h3><span class="sp"></span><span class="li-s">كل ما السؤال يعلى، بيرجعلك بعد مدة أطول</span></div>
    <div class="boxes bx">${boxes.map((n, i) => `<div><b>${n}</b><small>Box ${i + 1} · ${i ? BOX[i + 1] + 'd' : 'now'}</small></div>`).join('')}</div></div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3 style="font-size:16px">راجع بالأسئلة</h3><p class="muted" style="margin:6px 0 14px">نفس شكل الحل العادي، بالاختيارات.</p><button class="btn pri" id="rv-q" ${d.length ? '' : 'disabled'}>${ic('play')} ابدأ ${d.length ? `(${d.length})` : ''}</button></div>
    <div class="card"><h3 style="font-size:16px">راجع بالكروت</h3><p class="muted" style="margin:6px 0 14px">شوف السؤال، افتكر الإجابة، اقلب الكارت وقيّم نفسك.</p><a class="btn" href="#/cards?due=1" ${d.length ? '' : 'style="pointer-events:none;opacity:.45"'}>${ic('cards')} الكروت</a> <a class="btn ghost" href="#/cards">كروت لمحاضرة معيّنة</a></div>
  </div>`);
  if (!tracked) { $('#app .view, #app').querySelectorAll('.grid, .card').forEach(x => x.remove()); $('#app .ph').insertAdjacentHTML('afterend', RV0); return; }
  $('#rv-q').onclick = () => start(d, { title: 'المراجعة الذكية', shuffle: true });
}

/* ---------- flashcards ---------- */
let FC = null;
function vCards(r) {
  const lid = r.q.get('l'), dueOnly = r.q.get('due');
  if (!lid && !dueOnly) {
    view(`<div class="ph"><div><span class="eyebrow">Flashcards</span><h1>الكروت</h1><p>اختار محاضرة. هتشوف السؤال، تفتكر الإجابة، تقلب الكارت، وتقيّم نفسك. التقييم بيظبط المراجعة الذكية لوحده.</p></div></div>
      ${D.subjects.map(s => `<div class="lib-s" data-s="${s.id}"><div class="lib-h lh2" data-k="${s.id}"><img class="lh-disc" src="img/home/m_${s.id}.webp" alt="" width="150" height="150" loading="lazy" decoding="async"><div class="lh-t"><h2>${esc(s.name)}</h2><p>${idsOfS(s.id).length} كارت</p></div></div><div class="grid g3 dks">${lecsOf(s.id).map(l => `<a class="dk${CLOSED(l.g) ? ' off' : ''}" data-k="${l.s}" ${CLOSED(l.g) ? 'aria-disabled="true"' : `href="#/cards?l=${l.id}"`}><b>${esc(l.badge)}</b><span><span class="ltr">${esc(l.title)}</span><small>${CLOSED(l.g) ? SOONB : `${byLec[l.id].length} كارت`}</small></span></a>`).join('')}</div></div>`).join('')}`);
    return;
  }
  const fkey = (lid || '') + (dueOnly || '');
  if (!FC || FC.key !== fkey) { const ids = dueOnly ? due() : shuffle(byLec[lid] || []); if (!ids.length) { toast('مفيش كروت مستنية'); return go('#/review'); } FC = { key: fkey, ids: shuffle(ids), i: 0, flip: false, n: [0, 0, 0, 0] }; }
  const f = FC;
  if (f.i >= f.ids.length) {
    view(`<div class="card pad-l empty"><div class="bigico" style="background:var(--ok-soft);color:var(--ok)">${ic('check')}</div><h3>خلصت ${f.ids.length} كارت 👏</h3><p>معرفتهاش ${f.n[0]} · صعبة ${f.n[1]} · كويس ${f.n[2]} · سهلة ${f.n[3]}</p><div class="row" style="justify-content:center"><button class="btn pri" id="fc-again">${ic('shuffle')} تاني</button><a class="btn" href="#/review">المراجعة</a></div></div>`);
    $('#fc-again').onclick = () => { FC = null; render(); }; return confetti();
  }
  const q = QI[f.ids[f.i]], l = LEC[q.lec];
  const back = q.w ? maHtml(q) : `<div style="font-size:19px;font-weight:600;color:var(--ok)">${esc(q.a.split('').map(L => (q.o.find(o => o.l === L) || {}).t).join(' · '))}</div>${q.x ? `<p class="muted" style="margin-top:12px">${esc(q.x)}</p>` : ''}`;
  const el = view(`<div class="flash" data-s="${l.s}">
    <div class="ses-top"><a class="btn sm ghost" href="#/review">${ic('x')} خروج</a><div class="pr"><i style="width:${pct(f.i, f.ids.length)}%"></i></div><span class="n">${f.i + 1} / ${f.ids.length}</span></div>
    <div class="fc ${f.flip ? 'flip' : ''}" id="fc">
      <div class="face"><div class="qmeta"><span class="badge">${esc(SUBJ[l.s].short)} ${esc(l.badge)}</span></div><p class="qtext">${esc(q.q)}</p>${q.pics ? `<div class="qpics">${q.pics.map(p => `<img src="${p}" alt="">`).join('')}</div>` : ''}${!q.w ? `<ul class="ltr" style="color:var(--muted);font-size:14px;margin:0;padding-left:18px">${q.o.map(o => `<li>${esc(o.t)}</li>`).join('')}</ul>` : ''}<div class="hint">دوس أو Space عشان تقلب</div></div>
      <div class="face back"><div class="eyebrow" style="margin-bottom:12px">Answer · الإجابة</div><div class="ltr" style="font-family:var(--f-en)">${back}</div><div class="hint">قيّم نفسك تحت</div></div>
    </div>
    <div class="rate" ${f.flip ? '' : 'style="visibility:hidden"'}><button class="btn" data-r="0" style="color:var(--bad)">معرفتهاش<small>10m</small></button><button class="btn" data-r="1" style="color:var(--guess)">صعبة<small>1d</small></button><button class="btn" data-r="2" style="color:var(--ok)">كويس<small>3d+</small></button><button class="btn" data-r="3" style="color:var(--violet)">سهلة<small>7d+</small></button></div>
  </div>`);
  const flip = () => { f.flip = !f.flip; $('#fc').classList.toggle('flip', f.flip); $('.rate').style.visibility = f.flip ? 'visible' : 'hidden'; };
  $('#fc').onclick = flip;
  const rate = g => { const id = f.ids[f.i]; f.n[g]++; schedule(id, g); S.a[id] = S.a[id] || { r: g >= 2 ? 'ok' : g === 1 ? 'g' : 'bad', t: now() }; S.days[today()] = (S.days[today()] || 0) + 1; save(); f.i++; f.flip = false; render(); };
  $$('[data-r]', el).forEach(b => b.onclick = () => rate(+b.dataset.r));
  const key = e => { if (e.key === ' ') { e.preventDefault(); flip(); } else if (f.flip && /^[1-4]$/.test(e.key)) rate(+e.key - 1); };
  addEventListener('keydown', key); cleanup.push(() => removeEventListener('keydown', key));
}

/* ---------- lists ---------- */
function listView(title, eb, sub, ids, empty, btn) {
  const groups = {}; ids.forEach(id => (groups[QI[id].lec] = groups[QI[id].lec] || []).push(id));
  const el = view(`<div class="ph"><div><span class="eyebrow">${eb}</span><h1>${title}</h1><p>${sub}</p></div><span class="sp"></span>${ids.length ? `<button class="btn pri" id="l-go">${ic('play')} ${btn} (${ids.length})</button>` : ''}</div>
    ${ids.length ? Object.entries(groups).map(([L, list]) => `<div class="card" style="margin-bottom:14px;padding:12px" data-s="${LEC[L].s}"><div class="row" style="padding:6px 8px 10px"><span class="badge" style="min-width:auto;height:30px;font-size:14px;border-radius:9px">${esc(SUBJ[LEC[L].s].short)} ${esc(LEC[L].badge)}</span><span class="li-t ltr">${esc(LEC[L].title)}</span><span class="sp"></span><button class="btn xs" data-g="${L}">${ic('play')} حلهم</button></div>
      ${list.map(id => `<div class="qli"><span class="st-dot ${st(id)}"></span><div class="q">${esc(QI[id].q)}${S.note[id] ? `<div class="li-s" style="margin-top:4px">📝 ${esc(S.note[id])}</div>` : ''}</div></div>`).join('')}</div>`).join('')
      : `<div class="card empty"><div class="bigico">${ic('check')}</div><h3>${empty[0]}</h3><p>${empty[1]}</p><a class="btn pri" href="#/bank">${ic('play')} ابدأ حل</a></div>`}`);
  const b = $('#l-go'); if (b) b.onclick = () => start(ids, { title });
  $$('[data-g]', el).forEach(x => x.onclick = () => start(groups[x.dataset.g], { title }));
}
const vMistakes = () => listView('غلطاتي', 'Mistakes', 'أي سؤال غلطت فيه أو خمّنته بيروح هنا. حله صح من غير تخمين ويطلع لوحده.', mistakes(), ['مفيش غلطات', 'لما تغلط أو تخمّن في سؤال هيظهر هنا عشان ترجعله.'], 'إعادة الغلط');
const vSaved = () => listView('محفوظاتك', 'Saved', 'الأسئلة اللي حفظتها عشان ترجعلها.', Q.filter(q => S.flag[q.id]).map(q => q.id), ['مفيش أسئلة محفوظة', 'دوس “احفظ” على أي سؤال وهتلاقيه هنا.'], 'حلهم');

/* ---------- dashboard ---------- */
function heat() {
  const cells = [], end = new Date(), st0 = new Date(end - (17 * 7 - 1 + end.getDay()) * DAY);
  for (let t = +st0; t <= +end; t += DAY) { const n = S.days[today(t)] || 0; cells.push(`<i data-l="${n ? n < 10 ? 1 : n < 25 ? 2 : n < 50 ? 3 : 4 : 0}" title="${today(t)}: ${n}"></i>`); }
  return `<div class="heat">${cells.join('')}</div>`;
}
function vDash() {
  const all = agg(Q.map(q => q.id)), mins = Math.round(Object.values(S.time).reduce((a, b) => a + b, 0) / 60);
  const l7 = [...Array(7)].map((_, i) => { const t = now() - (6 - i) * DAY; return { d: new Date(t).toLocaleDateString('ar-EG', { weekday: 'short' }), n: S.days[today(t)] || 0 }; }); const mx = Math.max(10, ...l7.map(x => x.n));
  const sumsDone = D.sums.filter(s => sumRead(s.id) === 100).length;
  view(`<div class="ph"><div><span class="eyebrow">Dashboard</span><h1>الداشبورد</h1><p>دقتك في كل مادة ومحاضرة، وأيام مذاكرتك. ركّز على الأحمر.</p></div></div>
  ${pulseHtml(false)}
  <div class="grid g4">
    <div class="card kpi"><b>${all.done}</b><small>سؤال حليتهم من ${Q.length}</small></div>
    <div class="card kpi"><b>${all.acc}%</b><small>دقتك</small></div>
    <div class="card kpi"><b>${streak()}</b><small>ستريك</small></div>
    <div class="card kpi"><b>${sumsDone}/${D.sums.length}</b><small>ملخصات خلصتها · ${mins} دقيقة حل</small></div>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3 style="font-size:16px;margin-bottom:14px">آخر 7 أيام</h3><div class="bars7">${l7.map(x => `<div><b>${x.n || ''}</b><i style="height:${x.n / mx * 100}%"></i><small>${x.d}</small></div>`).join('')}</div></div>
    <div class="card"><h3 style="font-size:16px;margin-bottom:14px">آخر 4 شهور</h3>${heat()}<div class="legend" style="margin-top:10px"><span>أقل</span>${[0, 1, 2, 3, 4].map(l => `<span class="heat" style="display:inline-grid;grid-template-rows:13px"><i data-l="${l}"></i></span>`).join('')}<span>أكتر</span></div></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:8px"><h3 style="font-size:16px">حسب المحاضرة</h3><span class="sp"></span>${legend()}</div>
    ${D.subjects.map(s => `<div style="margin-top:14px" data-s="${s.id}"><div class="row"><span class="disp" style="color:var(--s);font-size:18px">${esc(s.code)}</span><span class="li-s">دقتك ${agg(idsOfS(s.id)).acc}%</span></div>${lecsOf(s.id).map(l => { const a = agg(byLec[l.id]); return `<a class="acc-row" href="#/bank/${s.id}?l=${l.id}" style="grid-template-columns:200px minmax(0,1fr) 60px"><span class="ltr" style="text-align:right">${esc(l.label)} · ${esc(l.title.length > 22 ? l.title.slice(0, 21) + '…' : l.title)}</span>${stack(a)}<span>${CLOSED(l.g) ? SOONB : a.done ? a.acc + '%' : '—'}</span></a>`; }).join('')}</div>`).join('')}
  </div>`);
  pulseOn();
}

/* ---------- settings / more ---------- */
function vMore() {
  const it = (h, i, c, t, s, id = '') => `<a class="card stat mi" href="${h}" style="--t:${TC[c]}"${id ? ` id="${id}"` : ''}>${tile(i, c)}<div style="flex:1;min-width:0"><h3>${t}</h3><p>${s}</p></div><span class="mi-go">${ic('chevL')}</span></a>`;
  view(`<div class="ph"><div><span class="eyebrow">More</span><h1>المزيد</h1></div></div><div class="grid g2">
    ${it('#/osce', 'exam', 'orange', 'امتحان العملي', 'بنظام الكلية الرسمي')}${it('#/lab', 'eye', 'violet', 'أطباق المايكرو 3D', `${STN.length} طبق`)}${it('#/scope', 'target', 'red', 'المايكروسكوب', SOON.length ? `${SCP.path.length} سلايدات باثو، والباقي قريباً` : 'سلايدات الباثو والبارا')}
    ${it('#/mistakes', 'mist', 'red', 'غلطاتي', `${nq(mistakes().length)}`)}${it('#/saved', 'bookmark', 'gold', 'المحفوظة', `${Object.keys(S.flag).filter(id => QI[id]).length} محفوظ`)}
    ${it('#/dash', 'dash', 'blue', 'الداشبورد', 'دقتك وأيام مذاكرتك')}${it('#/cards', 'cards', 'violet', 'الكروت', 'راجع بسرعة')}
    ${it('#/duel', 'duel', 'orange', 'تحدّى صاحبك', 'تحلّوا نفس الأسئلة مع بعض')}${it('#/settings', 'gear', 'slate', 'الإعدادات', 'الثيم، اللون، الهدف، ميعاد الامتحان')}
    ${it('#', 'user', 'indigo', 'حسابك', SY.on ? esc((sRec() || {}).name || 'تقدّمك بيتحفظ') : 'كمّل من أي جهاز', 'm-sync')}${it('#/break', 'leaf', 'green', 'استراحة استغفار', `${S.istg.trees} شجرة في حديقتك · ${S.istg.total} استغفار`)}${it('#', 'timer', 'teal', 'تايمر مذاكرة', '25 دقيقة تركيز', 'm-pomo')}
  </div>`);
  $('#m-sync').onclick = e => { e.preventDefault(); syncUI(); };
  $('#m-pomo').onclick = e => { e.preventDefault(); pomo(); };
}
function vSettings() {
  const t = S.set.theme;
  const el = view(`<div class="ph"><div><span class="eyebrow">Settings</span><h1>الإعدادات</h1></div></div>
  <div class="card set-card">
    <div class="set-row"><div style="flex:1"><h4>حسابك</h4><p>${SY.on ? ((sRec() || {}).name ? `داخل باسم ${esc(sRec().name)}` : 'تقدّمك بيتحفظ بكود. تقدر تعمل اسم وباسورد بداله.') : 'اسم مستخدم وباسورد، وتقدّمك معاك على أي جهاز'}</p></div><button class="btn sm ${SY.on ? '' : 'pri'}" id="st-sy">${SY.on ? 'افتح' : 'حساب جديد أو دخول'}</button></div>
    <div class="set-row"><div style="flex:1"><h4>الثيم</h4><p>فاتح، غامق، أو زي الجهاز</p></div><div class="seg" id="st-th"><button data-v="light" class="${t === 'light' ? 'on' : ''}">الفاتح</button><button data-v="dark" class="${t === 'dark' ? 'on' : ''}">الغامق</button><button data-v="auto" class="${t === 'auto' ? 'on' : ''}">تلقائي</button></div></div>
    <div class="set-row"><div style="flex:1"><h4>لون الموقع</h4><p>اختار اللون اللي يريّح عينك</p></div><div class="swatches" id="st-ac">${ACCENTS.map(([v, c, l]) => `<button data-v="${v}" title="${l}" aria-label="${l}" style="--sw:${c}" class="${(S.set.accent || 'crimson') === v ? 'on' : ''}"></button>`).join('')}</div></div>
    <div class="set-row"><div style="flex:1"><h4>هدفك اليومي</h4><p>عدد الأسئلة اللي عايز تحلها كل يوم</p></div><input type="number" id="st-goal" min="5" max="300" step="5" value="${S.set.goal}" style="width:90px"></div>
    <div class="set-row"><div style="flex:1"><h4>ميعاد الامتحان</h4><p>هيظهرلك عدّاد في الرئيسية، والمراجعة بتتظبط عليه (المتسجّل: العملي 10 يناير، الفاينال 18 يناير)</p></div><input type="date" id="st-exam" value="${examDay()}"></div>
    <div class="set-row"><div style="flex:1"><h4>ترتيب الاختيارات عشوائي</h4><p>عشان متحفظش مكان الإجابة</p></div><label class="toggle"><input type="checkbox" id="st-sh" ${S.set.shuffle ? 'checked' : ''}></label></div>
    <div class="set-row"><div style="flex:1"><h4>زرار “بخمّن”</h4><p>لو خمّنت وطلعت صح، السؤال يرجعلك في المراجعة</p></div><label class="toggle"><input type="checkbox" id="st-cf" ${S.set.conf ? 'checked' : ''}></label></div>
    <div class="set-row"><div style="flex:1"><h4>حجم الخط</h4><p>للأسئلة والملخصات</p></div><div class="seg" id="st-fs">${[[.9, 'صغير'], [1, 'عادي'], [1.1, 'كبير'], [1.2, 'أكبر']].map(([v, l]) => `<button data-v="${v}" class="${+S.set.fs === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="set-row"><div style="flex:1"><h4>نسخة احتياطية يدوية</h4><p>انسخ تقدّمك كله كنص واحتفظ بيه عندك.</p></div><button class="btn sm" id="st-exp">${ic('download')} انسخ الكود</button><button class="btn sm" id="st-imp">حط كود</button></div>
    <div class="set-row"><div style="flex:1"><h4 style="color:var(--bad)">امسح كل تقدّمي</h4><p>مفيش رجوع بعدها</p></div><button class="btn sm" id="st-rst" style="color:var(--bad)">${ic('trash')} امسح</button></div>
  </div>
  <p class="muted" style="margin-top:18px;font-size:13px">Shift!‎ · Foundation 2 · Made by Mohamed Ellayet</p>`);
  $('#st-sy').onclick = syncUI;
  $('#st-th').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.set.theme = b.dataset.v; save(); applyTheme(); render(); };
  $('#st-ac').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.set.accent = b.dataset.v; save(); applyTheme(); render(); };
  $('#st-fs').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.set.fs = +b.dataset.v; save(); applyTheme(); render(); };
  $('#st-goal').onchange = e => { S.set.goal = Math.max(5, +e.target.value || 40); save(); toast('اتحفظ'); };
  $('#st-exam').onchange = e => { S.set.exam = e.target.value; save(); toast('اتحفظ'); };
  $('#st-sh').onchange = e => { S.set.shuffle = e.target.checked; save(); };
  $('#st-cf').onchange = e => { S.set.conf = e.target.checked; save(); };
  $('#st-rst').onclick = () => modal(`<h3>متأكد؟</h3><p class="muted">كل تقدّمك هيتمسح${SY.on ? ' من كل أجهزتك' : ''} ومفيش رجوع.</p><div class="row" style="margin-top:12px"><button class="btn pri" id="mrs">${ic('trash')} امسح</button><span class="sp"></span><button class="btn ghost" data-close>إلغاء</button></div>`, m => { $('#mrs', m).onclick = () => { const set = S.set; S = blank(); S.set = set; syncWipe(); save(); m.remove(); toast('اتمسح تقدّمك'); render(); }; });
  $('#st-exp').onclick = () => modal(`<h3>كود التقدّم</h3><p class="muted">انسخه وحطه في الجهاز التاني من نفس الصفحة.</p><textarea readonly id="mx">${esc(btoa(unescape(encodeURIComponent(JSON.stringify(S)))))}</textarea><div class="row" style="margin-top:12px"><button class="btn pri" id="mcp">انسخ</button><span class="sp"></span><button class="btn ghost" data-close>تمام</button></div>`, m => { $('#mcp', m).onclick = () => { $('#mx', m).select(); navigator.clipboard ? navigator.clipboard.writeText($('#mx', m).value).then(() => toast('اتنسخ')) : document.execCommand('copy'); }; });
  $('#st-imp').onclick = () => modal(`<h3>حط الكود هنا</h3><textarea id="mx" placeholder="…"></textarea><div class="row" style="margin-top:12px"><button class="btn pri" id="mok">استرجع</button><span class="sp"></span><button class="btn ghost" data-close>إلغاء</button></div>`, m => { $('#mok', m).onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($('#mx', m).value.trim())))); S = Object.assign(blank(), o); S.set = Object.assign(blank().set, o.set || {}); save(); applyTheme(); m.remove(); toast('تقدّمك رجع'); render(); } catch (e) { toast('الكود ده مش شغال. اتأكد إنك نسخته كله.'); } }; });
}
function modal(html, init) { const ov = document.createElement('div'); ov.className = 'ov'; ov.style.alignItems = 'center'; ov.innerHTML = `<div class="modal">${html}</div>`; ov.onclick = e => { if (e.target === ov || e.target.closest('[data-close]')) ov.remove(); }; document.body.appendChild(ov); init && init(ov); }

/* ---------- search palette ---------- */
const btxt = b => typeof b === 'string' ? b : Array.isArray(b) ? b.map(btxt).join(' ') : b && typeof b === 'object' ? Object.entries(b).filter(([k]) => !['t', 'n', 'cols', 'lv', 'mk', 'name', 'meta', 'kind'].includes(k)).map(([, v]) => btxt(v)).join(' ') : '';
const SIDX = D.sums.flatMap(s => s.secs.flatMap((x, i) => x.blocks.map(b => ({ s, i, t: btxt(b).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim() }))));
function palette() {
  if ($('.pal')) return;
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="pal"><div class="in">${ic('search')}<input id="pq" placeholder="دوّر في الأسئلة والملخصات… (بالإنجليزي أو العربي)" autocomplete="off"><span class="kbd">Esc</span></div><div class="res" id="pr"></div></div>`;
  document.body.appendChild(ov);
  const inp = $('#pq'); let sel = 0, items = [];
  const close = () => { ov.remove(); removeEventListener('hashchange', close); };
  addEventListener('hashchange', close);
  ov.onclick = e => { if (e.target === ov) close(); };
  const hl = (t, w) => { const s = esc(t); return w ? s.replace(new RegExp('(' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>') : s; };
  const snip = (t, w) => { const i = t.toLowerCase().indexOf(w.toLowerCase()); return i < 0 ? t.slice(0, 120) : (i > 50 ? '…' : '') + t.slice(Math.max(0, i - 50), i + 90) + '…'; };
  const draw = () => {
    const w = inp.value.trim(); items = [];
    const acts = [['ابدأ المراجعة الذكية', '#/review', 'review'], ['امتحان تجريبي', '#/bank?mode=exam', 'exam'], ['الملخصات والتأكيدات', '#/sums', 'book'], ['غلطاتي', '#/mistakes', 'mist'], ['الكروت', '#/cards', 'cards'], ['الإعدادات', '#/settings', 'gear']];
    let h = '';
    const ac = acts.filter(a => !w || a[0].includes(w)); if (ac.length && w.length < 3) { h += `<div class="grp">Go to</div>`; ac.forEach(a => { items.push({ h: a[1] }); h += `<div class="it" data-k="${items.length - 1}">${ic(a[2])}<div><div style="font-weight:800">${a[0]}</div></div></div>`; }); }
    if (w.length >= 2) {
      const lw = w.toLowerCase(); const seen = new Set();
      const sm = SIDX.filter(x => x.t.toLowerCase().includes(lw) && !seen.has(x.s.id + x.i) && seen.add(x.s.id + x.i)).slice(0, 6);
      if (sm.length) { h += `<div class="grp">Summaries · الملخصات</div>`; sm.forEach(x => { items.push({ h: `#/sum/${x.s.id}?q=${encodeURIComponent(w)}` }); h += `<div class="it" data-k="${items.length - 1}" data-s="${x.s.s}"><span class="badge" style="min-width:auto;height:28px;font-size:13px;border-radius:8px">${esc(SUBJ[x.s.s].short)}</span><div style="min-width:0"><div class="q">${hl(snip(x.t, w), w)}</div><div class="s">${esc(x.s.lab)} · ${esc(x.s.secs[x.i].name)}</div></div></div>`; }); }
      const qs = Q.filter(q => (q.q + ' ' + (q.o || []).map(o => o.t).join(' ') + ' ' + (q.ma || []).join(' ') + ' ' + (q.x || '')).toLowerCase().includes(lw)).slice(0, 25);
      h += `<div class="grp">Questions · ${qs.length >= 25 ? '25+' : qs.length}</div>`;
      qs.forEach(q => { items.push({ q: q.id }); h += `<div class="it" data-k="${items.length - 1}" data-s="${LEC[q.lec].s}"><span class="st-dot ${st(q.id)}"></span><div style="min-width:0"><div class="q">${hl(q.q.length > 150 ? q.q.slice(0, 150) + '…' : q.q, w)}</div><div class="s">${esc(lecName(LEC[q.lec]))}</div></div></div>`; });
      if (!qs.length && !sm.length) h += `<p class="muted" style="padding:10px 12px">مفيش نتايج. جرّب كلمة تانية.</p>`;
    }
    $('#pr').innerHTML = h; sel = 0; mark();
    $$('#pr .it').forEach(x => { x.onclick = () => pick(+x.dataset.k); x.onmouseenter = () => { sel = +x.dataset.k; mark(); }; });
  };
  const mark = () => $$('#pr .it').forEach(x => x.classList.toggle('on', +x.dataset.k === sel));
  const pick = k => { const it = items[k]; if (!it) return; close(); if (it.h) go(it.h); else start([it.q], { title: 'سؤال من البحث', shuffle: false }); };
  inp.oninput = draw;
  inp.onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); mark(); e.preventDefault(); $('#pr .it.on') && $('#pr .it.on').scrollIntoView({ block: 'nearest' }); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); mark(); e.preventDefault(); $('#pr .it.on') && $('#pr .it.on').scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') pick(sel); else if (e.key === 'Escape') close(); };
  draw(); setTimeout(() => inp.focus(), 20);
}
function lightbox(src) { const ov = document.createElement('div'); ov.className = 'ov lightbox'; ov.innerHTML = `<img src="${src}" alt="">`; ov.onclick = () => ov.remove(); document.body.appendChild(ov); }

/* ---------- confetti & focus timer ---------- */
function confetti(n = 110) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const x = c.getContext('2d'), cols = ['#C41E3A', '#FFD54A', '#0F7A55', '#5B3CC4', '#0F6E78', '#fff'];
  const P = [...Array(n)].map(() => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4, r: Math.random() * 7 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  let f = 0; (function loop() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .35; p.vx *= .99; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++f < 140) requestAnimationFrame(loop); else c.remove(); })();
}
let PM = null;
function pomo() {
  if (PM) return toast('التايمر شغال');
  PM = { end: now() + 25 * 6e4, brk: false, paused: 0 };
  const el = document.createElement('div'); el.className = 'pomo'; document.body.appendChild(el);
  const paint = () => { if (!PM) return; const left = Math.max(0, Math.round((PM.paused ? PM.paused : PM.end - now()) / 1000)); const l = left;
    el.innerHTML = `<span>${PM.brk ? 'راحة' : 'ركّز'}</span><b>${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}</b>${PM.brk ? `<a href="#/break" class="pm-l" title="استراحة استغفار">${ic('leaf')}</a>` : ''}<button id="pm-p" title="وقّف">${ic(PM.paused ? 'play' : 'pause')}</button><button id="pm-x" title="اقفل">${ic('x')}</button>`;
    $('#pm-p', el).onclick = () => { if (PM.paused) { PM.end = now() + PM.paused; PM.paused = 0; } else PM.paused = PM.end - now(); paint(); };
    $('#pm-x', el).onclick = () => { clearInterval(PM.t); PM = null; el.remove(); };
    if (!PM.paused && left === 0) { PM.brk = !PM.brk; PM.end = now() + (PM.brk ? 5 : 25) * 6e4; toast(PM.brk ? 'خد 5 دقايق راحة · جرّب استراحة الاستغفار 🌿' : 'يلا نرجع نركّز'); try { new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=').play(); } catch (e) {} } };
  PM.t = setInterval(paint, 1000); paint(); toast('بدأنا: 25 دقيقة تركيز');
}


/* ---------- subject emblems ---------- */
const EMB = {
  // rod bacterium with pili and a flagellum, plus cocci
  micro: `<g transform="rotate(-32 32 30)"><path d="M49 30c3.5 0 3.5-5 7-5s3.5 5 7 5" class="ln"/><path d="M17 22.5l-2-4.5M25 21.5V17M33 21.5V17M41 22.5l2-4.5M17 37.5l-2 4.5M25 38.5V43M33 38.5V43M41 37.5l2 4.5" class="ln th"/><rect x="13" y="22" width="36" height="16" rx="8" class="bd"/><path d="M20.5 30c2.5-3.5 5 3.5 7.5 0s5 3.5 7.5 0 5 3.5 7 0" class="ln th"/></g><circle cx="44" cy="51" r="5" class="bd"/><circle cx="54" cy="53" r="3.6" class="bd"/><circle cx="53" cy="43" r="2.2" class="sd"/>`,
  // trematode: oral + ventral sucker, forked gut, testes, eggs
  para: `<path d="M32 5C45 13 48 33 41 50c-3 7-15 7-18 0C16 33 19 13 32 5z" class="bd"/><path d="M32 16.6v3M32 19.6c-6 3-7 15-5 28M32 19.6c6 3 7 15 5 28" class="ln th"/><circle cx="32" cy="13" r="3.4" class="sf"/><circle cx="32" cy="26" r="4.2" class="sf"/><circle cx="29.5" cy="38" r="2.5" class="sd"/><circle cx="34.5" cy="43.5" r="2.5" class="sd"/><ellipse cx="54" cy="50" rx="4.2" ry="2.7" class="bd th" transform="rotate(-20 54 50)"/><ellipse cx="10.5" cy="45" rx="3.4" ry="2.2" class="bd th" transform="rotate(25 10.5 45)"/>`,
  // cell: membrane, nucleus + nucleolus, mitochondrion, vesicles
  path: `<path d="M32 7c12 0 24 8 25 22 1 15-10 27-25 27S7 46 7 32 19 7 32 7z" class="bd"/><circle cx="28" cy="29" r="10" class="sf"/><circle cx="31" cy="26.5" r="3" class="sd"/><g transform="rotate(-30 45 43)"><ellipse cx="45" cy="43" rx="7" ry="3.6" class="ln"/><path d="M40.5 44.2l1.8-2.6 1.8 2.6 1.8-2.6 1.8 2.6 1.8-2.6" class="ln th"/></g><circle cx="15.5" cy="44" r="2" class="sd"/><circle cx="21" cy="49.5" r="1.6" class="sd"/><circle cx="45" cy="19" r="2.2" class="sd"/><circle cx="50.5" cy="27" r="1.5" class="sd"/>`,
  // capsule + scored tablet
  phar: `<g transform="rotate(-40 34 28)"><path d="M34 19H20a9 9 0 0 0 0 18h14z" class="sd"/><path d="M34 19h14a9 9 0 0 1 0 18H34z" class="bd"/><path d="M17.5 24h9" class="hl"/></g><circle cx="49" cy="50" r="8.5" class="bd"/><path d="M43 44l12 12" class="ln th"/><circle cx="11" cy="14" r="2.2" class="sd"/><circle cx="19" cy="8.5" r="1.5" class="sd"/>`,
};
const embSvg = id => `<svg viewBox="0 0 64 64" aria-hidden="true">${EMB[id] || ''}</svg>`;
const emb = (id, cls = '') => `<span class="emb ${cls}" data-s="${id}">${embSvg(id)}</span>`;

/* ---------- istighfar break ---------- */
const PHR = ['أستغفر الله', 'أستغفر الله وأتوب إليه', 'رب اغفر لي وتب عليّ'];
const TREE_N = 33, BREAK_MS = 5 * 6e4;
let BR = null, PREVH = '#/';
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// v4.6 tree: a rounded crown that fills in blob by blob while the whole tree grows, fruit at the end, glow when complete
const TPAL = [['#2E7D4F', '#43A562', '#7CCB72', '#E5484D'], ['#2F7A5A', '#4CAF7D', '#8FD694', '#FF8FB1'], ['#3D7A2E', '#5FA83F', '#A6D66A', '#FFA53D'], ['#246B5E', '#3C9A7E', '#7FD0B0', '#F06292']];
const CROWN = [[100, 100, 26, 1], [76, 108, 20, 0], [124, 106, 21, 0], [100, 76, 24, 1], [80, 84, 20, 2], [121, 82, 21, 1], [62, 98, 16, 0], [139, 96, 16, 0], [100, 56, 18, 2], [84, 62, 16, 1], [117, 62, 16, 2], [68, 118, 14, 0], [133, 120, 14, 0], [100, 120, 18, 2]];
const FRUIT = [[84, 92], [117, 96], [100, 70], [70, 106], [131, 110], [92, 118], [112, 58], [87, 63]];
const SPARK = [[38, 70], [166, 82], [58, 34], [146, 30], [30, 128], [172, 140]];
function treeSvg(cur, seed, fresh) {
  const dark = isDark(), bark = dark ? '#B07C52' : '#7A4E2D', P = TPAL[seed % TPAL.length], id = 'tp' + (seed % TPAL.length);
  const p = Math.min(1, cur / TREE_N), full = cur >= TREE_N;
  let g = '';
  if (cur === 0) g = `<ellipse cx="100" cy="186" rx="7" ry="5" fill="${bark}" class="${fresh ? 'nw' : ''}"/><path d="M100 181c0-4 2-6 4-7" stroke="${P[1]}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  else if (p < .15) {
    const k = p / .15, h = 14 + k * 30, s = .55 + k * .5;
    g = `<path d="M100 188C100 ${188 - h * .5} 99 ${188 - h * .8} 100 ${188 - h}" stroke="${P[0]}" stroke-width="${2.6 + k}" fill="none" stroke-linecap="round"/>
      <path d="M100 ${188 - h}c-4-6-12-7-17-3 4 5 12 6 17 3z" fill="${P[2]}" style="transform-origin:100px ${188 - h}px;transform:scale(${s})" class="${fresh ? 'nw' : ''}"/>
      <path d="M100 ${188 - h}c4-6 12-7 17-3-4 5-12 6-17 3z" fill="${P[1]}" style="transform-origin:100px ${188 - h}px;transform:scale(${s})"/>`;
  } else {
    const q = (p - .15) / .7, sc = (.55 + .45 * Math.min(1, q)).toFixed(3);
    const nb = Math.max(1, Math.min(CROWN.length, Math.ceil(q * CROWN.length)));
    const prevNb = Math.max(1, Math.min(CROWN.length, Math.ceil(((cur - 1) / TREE_N - .15) / .7 * CROWN.length)));
    const nf = p >= .85 ? Math.min(FRUIT.length, Math.ceil((p - .85) / .15 * FRUIT.length)) : 0;
    const prevNf = (cur - 1) / TREE_N >= .85 ? Math.min(FRUIT.length, Math.ceil(((cur - 1) / TREE_N - .85) / .15 * FRUIT.length)) : 0;
    g = `<g style="transform-origin:100px 188px;transform:scale(${sc})">
      <path d="M90 189c4-3 5-8 5-16 0-16 1-30-1-44h12c-2 14-1 28-1 44 0 8 1 13 5 16z" fill="${bark}"/>
      <g stroke="${bark}" fill="none" stroke-linecap="round"><path d="M98 142Q86 126 72 118" stroke-width="5"/><path d="M102 138Q114 122 128 114" stroke-width="5"/><path d="M100 132Q99 112 100 92" stroke-width="5.5"/><path d="M97 152Q84 146 70 140" stroke-width="3.5"/></g>
      ${CROWN.slice(0, nb).map(([x, y, r, t], i) => `<g class="${fresh && i >= prevNb - 0 && i === nb - 1 && nb !== prevNb ? 'nw' : ''}"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-${t})"/><circle cx="${x - r * .32}" cy="${y - r * .34}" r="${(r * .42).toFixed(1)}" fill="#fff" opacity=".13"/></g>`).join('')}
      ${FRUIT.slice(0, nf).map(([x, y], i) => `<g class="${fresh && i === nf - 1 && nf !== prevNf ? 'nw' : ''}"><circle cx="${x}" cy="${y}" r="4.6" fill="${P[3]}"/><circle cx="${x - 1.5}" cy="${y - 1.6}" r="1.4" fill="#fff" opacity=".75"/></g>`).join('')}
    </g>`;
  }
  const sky = dark ? ['#1B2A3A', '#141B24'] : ['#E6F4FF', '#F7FBF4'];
  return `<svg viewBox="0 0 200 206" class="tree-svg${full ? ' full' : ''}" role="img" aria-label="شجرة الاستغفار">
    <defs><radialGradient id="sky" cx="50%" cy="38%" r="62%"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}" stop-opacity="0"/></radialGradient>
      ${[0, 1, 2].map(t => `<radialGradient id="${id}-${t}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${P[Math.min(2, t + 1)]}"/><stop offset="1" stop-color="${P[t]}"/></radialGradient>`).join('')}
      <radialGradient id="halo"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs>
    <circle cx="100" cy="104" r="98" fill="url(#sky)"/>
    ${dark ? '<circle cx="158" cy="40" r="11" fill="#F4E7B8"/><circle cx="163" cy="36" r="10" fill="#1B2A3A"/>' : '<circle cx="158" cy="40" r="12" fill="#FFD54A" opacity=".85"/>'}
    ${full ? `<circle class="t-halo" cx="100" cy="92" r="92" fill="url(#halo)"/>${SPARK.map(([x, y], i) => `<path class="t-sp" style="animation-delay:${i * .25}s" d="M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#FFD54A"/>`).join('')}` : ''}
    <ellipse cx="100" cy="190" rx="74" ry="10" fill="${dark ? '#2B3A22' : '#CFE7B6'}"/><ellipse cx="100" cy="189" rx="30" ry="5" fill="${dark ? '#4A3424' : '#B98E62'}" opacity=".55"/>
    <path d="M44 189c1-5 2-6 4-8M50 190c0-4 1-6 3-7M150 189c-1-5-2-6-4-8M156 190c0-4-1-6-3-7" stroke="${P[1]}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${full ? `<g><circle cx="58" cy="186" r="2.6" fill="${P[3]}"/><circle cx="144" cy="187" r="2.6" fill="#FFD54A"/><circle cx="66" cy="190" r="2" fill="#fff"/><circle cx="136" cy="191" r="2" fill="${P[3]}"/></g>` : ''}
    ${g}</svg>`;
}
const miniTree = (i = 0) => { const P = TPAL[(typeof i === 'number' ? i : 0) % TPAL.length]; return `<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M10.8 25.5c.8-.6 1-1.6 1-3V17h1.4v5.5c0 1.4.2 2.4 1 3z" fill="#8B5E3C"/><circle cx="12" cy="10" r="7.5" fill="${P[1]}"/><circle cx="7.5" cy="13" r="4.5" fill="${P[0]}"/><circle cx="16.5" cy="13.5" r="4.5" fill="${P[0]}"/><circle cx="10" cy="7.5" r="3" fill="${P[2]}" opacity=".7"/><circle cx="14.5" cy="9.5" r="1.3" fill="${P[3]}"/><circle cx="8.5" cy="12.5" r="1.2" fill="${P[3]}"/></svg>`; };

function vBreak() {
  const g = S.istg;
  while (g.cur >= TREE_N) { g.cur -= TREE_N; g.trees++; save(); }
  if (!BR || BR.done) BR = { end: now() + BREAK_MS, n: 0, from: PREVH && !/^#\/break/.test(PREVH) ? PREVH : '#/', done: false };
  const phr = S.istg.phr || 0;
  const el = view(`
  <div class="ph"><div><span class="eyebrow">Istighfar break · 5 min</span><h1>استراحة استغفار</h1><p>ريّح عينك من المذاكرة 5 دقايق. كل ما تستغفر الشجرة بتكبر، ولما توصل ${TREE_N} بتتزرع في حديقتك وتبدأ شجرة جديدة.</p></div></div>
  <div class="brk">
    <div class="card brk-main">
      <div class="brk-top">
        <div class="brk-tm"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="tr"/><circle cx="22" cy="22" r="19" class="pg" id="bt-r" pathLength="100"/></svg><div><b id="bt">5:00</b><small>الوقت الباقي</small></div></div>
        <div class="brk-cnt"><b id="bc">${g.cur}</b><small>من ${TREE_N} للشجرة دي</small></div>
      </div>
      <div class="tree" id="tree">${treeSvg(g.cur, g.trees, false)}</div>
      <div class="tbar"><i id="tbar" style="width:${g.cur / TREE_N * 100}%"></i></div>
      <button class="tap" id="tap"><span id="tphr">${PHR[phr]}</span><small>دوس هنا أو Space</small></button>
      <div class="seg phr" id="phr">${PHR.map((p, i) => `<button data-v="${i}" class="${i === phr ? 'on' : ''}">${p}</button>`).join('')}</div>
    </div>
    <div class="brk-side">
      <div class="card verse"><p>﴿فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا﴾</p><small>سورة نوح · آية 10</small></div>
      <div class="card"><div class="row" style="margin-bottom:10px"><h3 style="font-size:16px">حديقتك</h3><span class="sp"></span><span class="pill" id="g-n">${g.trees} ${g.trees === 1 ? 'tree' : 'trees'}</span></div>
        <div class="garden" id="garden"></div>
        <div class="gstats"><div><b id="gs-s">${BR.n}</b><small>الاستراحة دي</small></div><div><b id="gs-d">${g.days[today()] || 0}</b><small>النهارده</small></div><div><b id="gs-t">${g.total}</b><small>كله</small></div></div>
      </div>
      <details class="card sayyid"><summary><span>سيد الاستغفار</span>${ic('chevL')}</summary><p>اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء لك بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت.</p><small>رواه البخاري</small></details>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" id="b-re">${ic('review')} ابدأ الـ5 دقايق من الأول</button><a class="btn sm ghost" href="${BR.from}">${ic('arrowR')} ارجع للمذاكرة</a></div>
    </div>
  </div>`, 'brk-v');
  const garden = () => { const n = g.trees, show = Math.min(n, 36), C = ['#3FA86B', '#5DBB63', '#2E8B57', '#76C043'];
    $('#garden').innerHTML = (n ? Array.from({ length: show }, (_, i) => `<span class="gt">${miniTree(i)}</span>`).join('') + (n > show ? `<span class="more">+${n - show}</span>` : '') : '')
      + `<span class="gt cur" title="الشجرة اللي بتكبر دلوقتي" style="--g:${g.cur / TREE_N}">${miniTree(g.trees)}</span>`
      + (n ? '' : `<p class="muted" style="margin:6px 0 0;font-size:13px;width:100%">لسه مفيش شجر. أول ${TREE_N} استغفار هيزرعوا أول شجرة.</p>`); };
  garden();
  let lock = false;
  const paint = fresh => { $('#tree').innerHTML = treeSvg(g.cur, g.trees, fresh); $('#bc').textContent = g.cur; $('#tbar').style.width = (g.cur / TREE_N * 100) + '%';
    $('#gs-s').textContent = BR.n; $('#gs-d').textContent = g.days[today()] || 0; $('#gs-t').textContent = g.total; $('#g-n').textContent = `${g.trees} ${g.trees === 1 ? 'tree' : 'trees'}`; garden(); };
  const plus = () => { const b = $('#tap'); const s = document.createElement('span'); s.className = 'plus1'; s.textContent = '+1'; s.style.left = (30 + Math.random() * 40) + '%'; b.appendChild(s); setTimeout(() => s.remove(), 900); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); };
  const tap = () => {
    if (lock) return;
    g.cur++; g.total++; BR.n++; const d = today(); g.days[d] = (g.days[d] || 0) + 1;
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
    plus();
    if (g.cur >= TREE_N) {
      lock = true; paint(true); $('#tree').classList.add('done');
      $('#tree').insertAdjacentHTML('beforeend', `<div class="t-msg"><b>🌳 شجرة كملت!</b><small>اتزرعت في حديقتك · ${g.trees + 1} لحد دلوقتي</small></div>`);
      confetti(80);
      setTimeout(() => { g.cur = 0; g.trees++; save(); $('#tree') && ($('#tree').classList.remove('done'), paint(true)); lock = false; }, 2800);
    } else paint(true);
    save();
  };
  $('#tap').onclick = tap;
  $('#tree').onclick = tap;
  $('#phr').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.istg.phr = +b.dataset.v; save(); $$('#phr button').forEach(x => x.classList.toggle('on', x === b)); $('#tphr').textContent = PHR[+b.dataset.v]; };
  $('#b-re').onclick = () => { BR.end = now() + BREAK_MS; BR.done = false; tick(); toast('بدأنا 5 دقايق جداد'); };
  const key = e => { if ((e.code === 'Space' || e.key === 'Enter') && !/INPUT|TEXTAREA|BUTTON|SUMMARY/.test(document.activeElement.tagName) && !$('.ov')) { e.preventDefault(); tap(); } };
  addEventListener('keydown', key);
  const tick = () => {
    if (!$('#bt')) return;
    const left = Math.max(0, BR.end - now()), s = Math.ceil(left / 1000);
    $('#bt').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('#bt-r').style.strokeDashoffset = 100 - left / BREAK_MS * 100;
    if (left <= 0 && !BR.done) { BR.done = true; finish(); }
  };
  const finish = () => modal(`<div style="text-align:center"><div style="width:110px;margin:0 auto 6px">${treeSvg(Math.max(g.cur, 1), g.trees, false)}</div><h3 style="font-size:22px">خلصت الـ5 دقايق 🌿</h3><p class="muted">استغفرت <b style="color:var(--ink)">${BR.n}</b> مرة في الاستراحة دي. ربنا يتقبل ويفتح عليك.</p>
    <div class="row" style="justify-content:center;gap:8px;margin-top:14px"><a class="btn pri" href="${BR.from}" data-close>${ic('play')} ارجع للمذاكرة</a><button class="btn" id="mk">كمّل 5 دقايق كمان</button></div></div>`,
    m => { $('#mk', m).onclick = () => { BR.end = now() + BREAK_MS; BR.done = false; m.remove(); }; });
  const iv = setInterval(tick, 500); tick();
  cleanup.push(() => { clearInterval(iv); removeEventListener('keydown', key); });
}

/* ---------- small touches ---------- */
const DUAS = [
  ['اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحزن إذا شئت سهلاً', 'دعاء قبل المذاكرة'],
  ['﴿رَبِّ اشْرَحْ لِي صَدْرِي، وَيَسِّرْ لِي أَمْرِي﴾', 'سورة طه · 25–26'],
  ['﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾', 'سورة طه · 114'],
];
function countUp(root) {
  $$('[data-count]', root).forEach(b => { const to = +b.dataset.count; if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = performance.now(), dur = 900;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); }; b.textContent = '0'; requestAnimationFrame(step); });
}
function topBtn() {
  const b = document.createElement('button'); b.className = 'totop'; b.title = 'لفوق'; b.innerHTML = ic('up') + '<svg class="tp" viewBox="0 0 44 44" aria-hidden="true"><rect x="1.5" y="1.5" width="41" height="41" rx="13" pathLength="100"/></svg>'; b.onclick = () => scrollTo({ top: 0, behavior: 'smooth' }); document.body.appendChild(b);
  let raf = 0; addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const on = scrollY > 900 && !document.body.classList.contains('in-session'); if (on !== b.classList.contains('on')) b.classList.toggle('on', on); if (!on) return; const mx = document.documentElement.scrollHeight - innerHeight; b.style.setProperty('--sp', mx > 0 ? Math.min(100, scrollY / mx * 100).toFixed(1) : 0); }); }, { passive: true });
}

/* ---------- challenge a friend ----------
   1. Host makes an invite code BEFORE anyone answers: name + the 10 questions (5-char hash each) + a start time.
   2. Both phones wait in the lobby and open the same 10 questions at that minute (no server: each phone's own clock).
   3. When done, each sends a result code (name, questions, which were right, time); pasting the other's shows who won. */
I.duel = '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="m5 14 4 4"/><path d="m7 17-3 3"/><path d="m3 19 2 2"/>';
I.copy = I.copy || '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>';
I.send = I.send || '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>';
const DUEL_N = 10;
const hid = id => { let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 60466176).toString(36).padStart(5, '0'); };
let HID = null;
const byHid = h => { if (!HID) { HID = {}; Q.forEach(q => { HID[hid(q.id)] = q.id; }); } return HID[h]; };
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
const fmtT = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
const hhmm = ms => new Date(ms).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
const nOk = m => (m.match(/1/g) || []).length;
const played = d => !!(d && d.me && d.me.m);

/* codes */
const inviteCode = d => ['MMR', b64e(d.me.n || '?'), d.ids.map(hid).join(''), Math.round((d.st || 0) / 1000).toString(36), 'i'].join('.');
const resultCode = d => ['MMR', b64e(d.me.n || '?'), d.ids.map(hid).join(''), parseInt('1' + d.me.m, 2).toString(36), Math.round(d.me.t).toString(36), 'r'].join('.');
function readCode(txt) {
  txt = String(txt || '');
  const hs = s => { const a = s.toLowerCase().match(/.{5}/g) || []; return a.length && a.length * 5 === s.length ? a : null; };
  try {
    let m = txt.match(/MMR\.([\w-]+)\.([0-9a-z]+)\.([0-9a-z]+)\.([0-9a-z]+)\.([rc])\b/i);
    if (m) { const h = hs(m[2]), mm = parseInt(m[3], 36).toString(2).slice(1); if (!h || mm.length !== h.length) return null;
      return { kind: 'r', n: b64d(m[1]).slice(0, 24), ids: h.map(byHid), key: h.join(''), m: mm, t: parseInt(m[4], 36) }; }
    m = txt.match(/MMR\.([\w-]+)\.([0-9a-z]+)\.([0-9a-z]+)\.i\b/i);
    if (m) { const h = hs(m[2]); if (!h) return null;
      return { kind: 'i', n: b64d(m[1]).slice(0, 24), ids: h.map(byHid), key: h.join(''), st: parseInt(m[3], 36) * 1000 }; }
  } catch (e) {}
  return null;
}
const inviteMsg = d => `تعالى نتحدّى في Shift!‎ 🔥 ${DUEL_N} أسئلة${d.scope ? ` (${d.scope})` : ''}، يلا نحلهم سوا!\nافتح الموقع ← تحدّى صاحبك ← الصق الرسالة دي وابدأ على طول:\n${inviteCode(d)}`;
const resultMsg = d => `خلّصت التحدي في Shift!‎: جبت ${nOk(d.me.m)}/${d.me.m.length} في ${fmtT(d.me.t)} 🔥\nالصق الرسالة دي في صفحة "تحدّى صاحبك" وشوف مين كسب:\n${resultCode(d)}`;

function copyTxt(t) {
  const fb = () => { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); toast(ok ? 'اتنسخت ✓ ابعتها لصاحبك' : 'حدد الكود وانسخه بإيدك'); };
  try { navigator.clipboard.writeText(t).then(() => toast('اتنسخت ✓ ابعتها لصاحبك'), fb); } catch (e) { fb(); }
}
const codeBox = (code, lead) => `${lead ? `<p class="dc-lead">${lead}</p>` : ''}<div class="code-box"><code dir="ltr">${esc(code)}</code><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-dcopy>${ic('copy')} انسخ الرسالة</button>${navigator.share ? `<button class="btn" data-dshare>${ic('send')} ابعت</button>` : ''}</div></div>`;
function wireCode(root, msg) {
  $$('[data-dcopy]', root).forEach(b => b.onclick = () => copyTxt(msg));
  $$('[data-dshare]', root).forEach(b => b.onclick = () => navigator.share({ text: msg }).catch(() => {}));
}
const pasteBox = lead => `<div class="pastebox"><label>${lead}</label><div class="row" style="gap:8px;align-items:stretch"><textarea data-paste rows="2" dir="ltr" placeholder="MMR.…"></textarea><button class="btn pri" data-pgo>${ic('duel')} قارن</button></div></div>`;
function wirePaste(root) { $$('[data-pgo]', root).forEach(b => b.onclick = () => handleCode(($('[data-paste]', root) || {}).value)); }

function verdict(d) {
  const a = nOk(d.me.m), b = nOk(d.opp.m);
  if (a !== b) return a > b ? ['win', 'كسبت 🏆'] : ['lose', 'المرة الجاية'];
  if (Math.abs(d.me.t - d.opp.t) >= 2) return d.me.t < d.opp.t ? ['win', 'تعادل، بس انت أسرع ⚡'] : ['lose', 'تعادل، بس هو أسرع'];
  return ['tie', 'تعادل 🤝'];
}
function duelVs(d) {
  const [k, v] = verdict(d), row = (m, lbl) => `<div class="dl"><span>${lbl}</span>${m.split('').map((c, i) => `<i class="${c === '1' ? 'y' : 'n'}">${i + 1}</i>`).join('')}</div>`;
  return `<div class="vsbox ${k}"><div class="pl me"><small>انت</small><b>${nOk(d.me.m)}<em>/${d.me.m.length}</em></b><span>${ic('clock')} ${fmtT(d.me.t)}</span></div>
    <div class="vsm"><span class="vs-b">VS</span><strong>${v}</strong></div>
    <div class="pl"><small>${esc(d.opp.n)}</small><b>${nOk(d.opp.m)}<em>/${d.opp.m.length}</em></b><span>${ic('clock')} ${fmtT(d.opp.t)}</span></div></div>
    <div class="dlines">${row(d.me.m, 'انت')}${row(d.opp.m, esc(d.opp.n))}</div>`;
}

function needName(lead, cb) {
  if (S.set.nm) return cb();
  modal(`<h3>${lead}</h3><p class="muted">اكتب اسمك عشان يظهر لصاحبك في النتيجة:</p><div class="field" style="margin-top:12px"><input id="g-nm" maxlength="24" placeholder="اسمك"></div><div class="row"><button class="btn pri" id="g-go">${ic('duel')} تمام</button><span class="sp"></span><button class="btn ghost" data-close>مش دلوقتي</button></div>`,
    m => { const i = $('#g-nm', m); i.focus(); const ok = () => { const v = i.value.trim(); if (!v) return i.focus(); S.set.nm = v; save(); m.remove(); cb(); }; $('#g-go', m).onclick = ok; i.onkeydown = e => { if (e.key === 'Enter') ok(); }; });
}
/* one entry point for every pasted code: invite → lobby, friend's result → comparison */
function handleCode(txt) {
  const c = readCode(txt); if (!c) return toast('الكود مش كامل، انسخ الرسالة كلها تاني');
  if (c.ids.some(x => !x)) return toast('الكود ده من نسخة تانية من الموقع');
  const d = S.duels[c.key];
  if (c.kind === 'i') {
    if (played(d)) return duelModal(d);
    if (d) return d.role === 'host' ? go('#/lobby/' + c.key) : beginDuel(d);
    return needName(`${esc(c.n)} بيتحدّاك 🔥`, () => { S.duels[c.key] = { key: c.key, ids: c.ids, scope: '', role: 'guest', at: now(), st: c.st, host: c.n, me: { n: S.set.nm }, opp: null }; save(); beginDuel(S.duels[c.key]); });
  }
  if (played(d)) {
    if (c.n === d.me.n && c.m === d.me.m && c.t === Math.round(d.me.t)) return toast('ده الكود بتاعك انت، ابعته لصاحبك');
    d.opp = { n: c.n, m: c.m, t: c.t }; d.at = now(); save();
    if (location.hash.startsWith('#/results') || location.hash.startsWith('#/duel')) render();
    return duelModal(d);
  }
  // friend already finished and you haven't played yet
  needName(`${esc(c.n)} خلّص وجاب ${nOk(c.m)}/${c.m.length} 🔥`, () => {
    S.duels[c.key] = Object.assign(d || { key: c.key, ids: c.ids, scope: '', role: 'guest', at: now(), st: 0, host: c.n, me: { n: S.set.nm } }, { opp: { n: c.n, m: c.m, t: c.t } }); save();
    toast('صاحبك خلّص، دورك دلوقتي'); beginDuel(S.duels[c.key]);
  });
}

/* ready page: the code exists before anyone answers; each of you starts whenever you like */
function beginDuel(d) { if (d.ids.some(id => !QI[id])) return toast('أسئلة التحدي ده بتتراجع دلوقتي، اعمل تحدي جديد'); start(d.ids, { mode: 'exam', shuffle: false, title: d.role === 'guest' && d.host ? 'تحدّي ' + d.host : 'تحدّي صاحبك', duel: { key: d.key } }); }
function vLobby(r) {
  const d = S.duels[r.p[0]]; if (!d) return go('#/duel');
  if (played(d)) { go('#/duel'); return setTimeout(() => duelModal(d), 50); }
  const host = d.role === 'host', other = host ? 'صاحبك' : esc(d.host || 'صاحبك');
  view(`
  <div class="card pad-l lobby">
    <span class="eyebrow">Challenge${d.scope ? ' · ' + esc(d.scope) : ''} · ${DUEL_N} questions</span>
    <div class="lb-pl"><div><span class="av">${esc((d.me.n || 'ا').slice(0, 1))}</span><b>انت</b></div><span class="vs-b">VS</span><div><span class="av o">${esc((host ? '؟' : d.host || '؟').slice(0, 1))}</span><b>${other}</b></div></div>
    ${d.opp ? `<p class="lb-s">${esc(d.opp.n)} خلّص وجاب <b>${nOk(d.opp.m)}/${d.opp.m.length}</b>. حل انت وشوف مين كسب.</p>` : ''}
  </div>
  ${host ? `<div class="card duel-card" id="lb-inv" style="margin-top:16px"><div class="dc-top"><span class="dc-ic">${ic('send')}</span><div><span class="eyebrow">Step 1</span><h3>ابعت الرسالة دي لصاحبك</h3></div></div>${codeBox(inviteCode(d), 'صاحبك يلصقها ويبدأ على طول. مش لازم حد يستنى التاني، ولو عايزين تحلّوا في نفس الوقت ابدأوا سوا.')}</div>` : ''}
  <div class="card duel-card" style="margin-top:16px"><div class="dc-top"><span class="dc-ic">${ic('play')}</span><div><span class="eyebrow">${host ? 'Step 2' : 'Ready'}</span><h3>ابدأ وقت ما تحب</h3></div></div>
    <p class="dc-lead">${DUEL_N} أسئلة اختيار بوقت ${Math.round(DUEL_N * 72 / 60)} دقيقة، والإجابات بتظهر في الآخر. لما تخلّص هتاخد كود نتيجتك تبعته لصاحبك وتلصق نتيجته.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="lb-go">${ic('play')} ابدأ الأسئلة</button><a class="btn ghost" href="#/duel">بعدين</a></div></div>`);
  if (host) wireCode($('#lb-inv'), inviteMsg(d));
  $('#lb-go').onclick = () => beginDuel(d);
}

/* results page */
function duelSave(s, rs) {
  const d = S.duels[s.duel.key]; if (!d) return null;
  if (!s.duel.saved) { d.me = { n: S.set.nm || d.me.n || 'انت', m: rs.map(r => r === 'ok' ? '1' : '0').join(''), t: (s.t1 - s.t0) / 1000 }; d.at = now(); s.duel.saved = 1; save(); }
  return d;
}
function duelCard(s, rs) {
  const d = duelSave(s, rs); if (!d) return '';
  if (!d.opp) return `<div class="card duel-card" id="dcard"><div class="dc-top"><span class="dc-ic">${ic('duel')}</span><div><span class="eyebrow">Challenge</span><h3>جبت ${nOk(d.me.m)}/${d.me.m.length} في ${fmtT(d.me.t)}</h3></div></div>
    ${codeBox(resultCode(d), 'ابعت نتيجتك لصاحبك، ولما يبعتلك نتيجته الصقها هنا تحت:')}${pasteBox('نتيجة صاحبك')}</div>`;
  return `<div class="card duel-card" id="dcard"><div class="dc-top"><span class="dc-ic">${ic('duel')}</span><div><span class="eyebrow">Challenge</span><h3>انت ضد ${esc(d.opp.n)}</h3></div></div>${duelVs(d)}${codeBox(resultCode(d), `ابعت نتيجتك لـ ${esc(d.opp.n)} عشان يشوف المقارنة عنده كمان:`)}</div>`;
}
function duelWire(s) { const d = S.duels[s.duel.key], el = $('#dcard'); if (!d || !el) return; wireCode(el, resultMsg(d)); wirePaste(el); if (d.opp && verdict(d)[0] === 'win') setTimeout(() => confetti(), 500); }
function duelModal(d) {
  if (!played(d)) return go('#/lobby/' + d.key);
  modal(`<h3 style="margin-bottom:12px">${d.opp ? 'نتيجة التحدي' : `جبت ${nOk(d.me.m)}/${d.me.m.length}، مستنيين ${d.role === 'guest' && d.host ? esc(d.host) : 'صاحبك'}`}</h3>
    ${d.opp ? duelVs(d) : codeBox(resultCode(d), 'ابعت نتيجتك لصاحبك:') + pasteBox('نتيجة صاحبك')}
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn" id="d-redo">${ic('review')} شوف الأسئلة</button><span class="sp"></span><button class="btn ghost" data-close>تمام</button></div>`,
  m => { wireCode(m, resultMsg(d)); $$('[data-pgo]', m).forEach(b => b.onclick = () => { const v = $('[data-paste]', m).value; m.remove(); handleCode(v); }); $('#d-redo', m).onclick = () => { m.remove(); start(d.ids, { title: 'أسئلة التحدي', shuffle: false }); }; if (d.opp && verdict(d)[0] === 'win') confetti(); });
}

/* main page */
function vDuel() {
  const scopes = `<option value="all">كل المواد</option>${D.subjects.map(s => `<optgroup label="${esc(s.name)}"><option value="s:${s.id}">${esc(s.name)} · كل المحاضرات</option>${lecsOf(s.id).filter(l => l.g === 'final' || CLOSED('final') && byLec[l.id].filter(id => !QI[id].w && (QI[id].o || []).length > 1).length >= DUEL_N).map(l => `<option value="l:${l.id}" ${CLOSED(l.g) ? 'disabled' : ''}>${esc(lecName(l))} · ${esc(l.title)}${CLOSED(l.g) ? ' (قريباً)' : ''}</option>`).join('')}</optgroup>`).join('')}`;
  const past = Object.values(S.duels).sort((a, b) => b.at - a.at).slice(0, 8);
  const row = d => {
    const v = played(d) && d.opp ? verdict(d) : null, other = d.opp ? d.opp.n : d.role === 'guest' ? d.host : '';
    const [ico, t, sc] = v ? [v[0] === 'win' ? '🏆' : v[0] === 'tie' ? '🤝' : '💪', `انت ضد ${esc(other)}`, `${nOk(d.me.m)}<small> ضد </small>${nOk(d.opp.m)}`]
      : played(d) ? ['⏳', `مستني نتيجة ${other ? esc(other) : 'صاحبك'}`, `${nOk(d.me.m)}/${d.me.m.length}`]
      : ['🕒', 'لسه محلّتش', ''];
    return `<button class="card dp ${v ? v[0] : 'wait'}" data-k="${d.key}"><span class="dp-r">${ico}</span><div style="flex:1;min-width:0;text-align:right"><div class="li-t">${t}</div><div class="li-s">${d.scope ? esc(d.scope) + ' · ' : ''}${new Date(d.at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' })}</div></div><b class="dp-s">${sc}</b></button>`;
  };
  const el = view(`
  <div class="card pad-l duel-hero"><div style="flex:1;min-width:240px"><span class="eyebrow">Challenge a friend</span><h1>تحدّى صاحبك</h1>
    <p>اعمل كود وابعته لصاحبك قبل ما تبدأ، وكل واحد يحل نفس الـ ${DUEL_N} أسئلة على طول، من غير ما حد يستنى التاني. اللي يجيب أكتر يكسب، ولو تعادلتوا يكسب الأسرع.</p>
    <ol class="dsteps"><li><b>1</b>اعمل الكود</li><li><b>2</b>ابعته لصاحبك</li><li><b>3</b>تحلّوا سوا</li><li><b>4</b>بدّلوا النتايج</li></ol></div>
    <span class="dh-ic" aria-hidden="true">${ic('duel', 1.6)}</span></div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card dform"><h3>${ic('play')} اعمل تحدي جديد</h3>
      <div class="field"><label for="d-nm">اسمك (هيظهر لصاحبك)</label><input id="d-nm" maxlength="24" value="${esc(S.set.nm || '')}" placeholder="مثلاً: محمد" autocomplete="nickname"></div>
      <div class="field"><label for="d-sc">الأسئلة من</label><select id="d-sc">${scopes}</select></div>
      
      <button class="btn pri" id="d-go">${ic('duel')} اعمل الكود</button><p class="muted" style="font-size:12.5px;margin:10px 0 0">${DUEL_N} أسئلة اختيار، ${Math.round(DUEL_N * 72 / 60)} دقيقة، والإجابات بتظهر في الآخر بس.</p></div>
    <div class="card dform"><h3>${ic('send')} صاحبك بعتلك كود؟</h3>
      <div class="field"><label for="d-code">الصق الرسالة هنا</label><textarea id="d-code" rows="4" dir="ltr" placeholder="MMR.…"></textarea></div>
      <button class="btn pri" id="d-in">${ic('duel')} يلا</button><p class="muted" style="font-size:12.5px;margin:10px 0 0">لو ده تحدي: هتبدأ الأسئلة على طول. لو دي نتيجته: هتظهرلك المقارنة.</p></div>
  </div>
  ${past.length ? `<div class="sec-t"><h2>تحدّياتك</h2><span class="eyebrow">${past.length} recent</span></div><div class="dpast">${past.map(row).join('')}</div>` : ''}`);
  $('#d-go').onclick = () => {
    const nm = $('#d-nm').value.trim(); if (!nm) { toast('اكتب اسمك الأول'); return $('#d-nm').focus(); }
    S.set.nm = nm;
    const v = $('#d-sc').value, pool = Q.filter(q => !q.w && q.o && q.o.length > 1 && (v === 'all' || (v[0] === 's' ? LEC[q.lec].s === v.slice(2) : q.lec === v.slice(2)))).map(q => q.id);
    if (pool.length < DUEL_N) return toast('الأسئلة هنا قليلة، اختار نطاق أكبر');
    const ids = shuffle(pool).slice(0, DUEL_N), key = ids.map(hid).join('');
    S.duels[key] = { key, ids, scope: $('#d-sc').selectedOptions[0].textContent.trim(), role: 'host', at: now(), st: 0, me: { n: nm }, opp: null }; save();
    go('#/lobby/' + key);
  };
  $('#d-in').onclick = () => handleCode($('#d-code').value);
  $$('.dp', el).forEach(b => b.onclick = () => duelModal(S.duels[b.dataset.k]));
}

/* ---------- 3D specimens ----------
   A small WebGL2 ray tracer, no library. Light bends through the plastic, glass and liquid, a lab room is
   reflected in every wet surface, and the picture keeps refining while the specimen is still.
   Growth is computed as a real height map (domes, not dots) after what the college photos show. */
const rnd3 = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PLU = .966; // agar radius; the maps cover this square

/* ---- growth maps: colour, height, and a mask (above 0 = growth, below 0 = medium cleared by hemolysis or a drug) ---- */
const mkNZ = () => { const R = rnd3(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = R() * 2 - 1; return a; }, NZ = mkNZ();
function nz(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (j & 255) << 8, b = (j + 1 & 255) << 8, k = i & 255, l = i + 1 & 255; return (NZ[a + k] * (1 - f) + NZ[a + l] * f) * (1 - g) + (NZ[b + k] * (1 - f) + NZ[b + l] * f) * g; }
/* distance to the nearest of many scattered points: what thousands of touching colonies look like */
const sst = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function plateMap(N, base, seed, plan) { // plan: only work out what lies where, paint nothing
  const s = N / 2048, A = plan ? 1 : N * N, col = new Uint8ClampedArray(A * 4), hm = new Float32Array(A * 2), m = 1024; let T0 = seed | 0, keepT = 0, dry = !!plan; const R = () => { T0 = T0 + 0x6D2B79F5 | 0; let t = Math.imul(T0 ^ T0 >>> 15, 1 | T0); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  if (!plan) for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const v = 1 + .03 * nz(x / s / 210 + seed, y / s / 210) + .016 * nz(x / s / 7, y / s / 7 + seed) + .02 * nz(x / s / 2.3 + seed, y / s / 2.3);
    col[i] = base[0] * v; col[i + 1] = base[1] * v; col[i + 2] = base[2] * v; col[i + 3] = 255;
  }
  const P = {
    N, s, col, hm, R, m, over: [],
    /* flat things lying on the agar (paper, strips): height only; the print goes on the canvas in `over` */
    slab(cx, cy, w, h, ang, H) { if (dry) return; const c = Math.cos(ang), n = Math.sin(ang), B = Math.hypot(w, h) / 2 + 3; for (let j = Math.max(0, (cy - B) * s | 0); j < Math.min(N, (cy + B) * s); j++) for (let i = Math.max(0, (cx - B) * s | 0); i < Math.min(N, (cx + B) * s); i++) { const x = i / s - cx, y = j / s - cy, u = Math.abs(x * c + y * n) - w / 2, v = Math.abs(-x * n + y * c) - h / 2, d = Math.max(u, v); if (d < 0) { const q = (j * N + i) * 2; hm[q] = H * Math.min(1, -d / 3); hm[q + 1] = 1; } } },
  };
  return P;
}
/* each plate: [colour, opacity of the medium, growth shine 0 wet to 1 matte, seed, paint, photo relief]
   with a relief number the inside is the college photo itself, flattened by tools/plates.py; the number is how tall the growth stands */
const PLATES = {
  nutrient: [[204, 186, 134], .5, .1, 1],
  blood: [[196, 8, 12], .97, .1, 2],
  choc: [[96, 52, 44], .98, .25, 3],
  tcbs: [[26, 128, 66], .55, .1, 4],
  mac: [[146, 98, 114], .78, .15, 5],
  gamma: [[200, 14, 22], .97, .1, 6, 0, .012],
  beta: [[170, 28, 6], .95, .2, 7, 0, .010],
  alpha: [[178, 30, 8], .97, .6, 8, 0, .003],
  msa: [[150, 120, 20], .95, .45, 9, 0, .003],
  gold: [[96, 96, 78], .85, .3, 10, 0, .012],
  neiss: [[112, 58, 24], .98, .06, 11, 0, .008],
  candida: [[124, 114, 58], .88, .6, 12, 0, .017],
  disc: [[92, 104, 74], .97, .6, 13, 0, .006],
  etest: [[110, 14, 14], .96, .5, 14, 0, .006],
  cat: [[92, 112, 98], .92, .25, 15, 0, .016],
  oxi: [[196, 190, 200], .55, .6, 16, p => {
    p.slab(850, 770, 1260, 210, .72, .012);
    p.over.push(g => { g.save(); g.translate(850, 770); g.rotate(.72); g.fillStyle = '#FAF8F2'; g.fillRect(-630, -105, 1260, 210); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(120,110,90,${p.R() * .06})`; g.fillRect(-630 + p.R() * 1240, -105 + p.R() * 206, 3 + p.R() * 16, 1.5); } g.restore();
      for (let i = 0; i < 260; i++) { const a = p.R() * 6.283, d = p.R() * 92, x = 1180 + Math.cos(a) * d * 1.2, y = 1052 + Math.sin(a) * d * .8, r = 5 + p.R() * 24 * (1 - d / 110), k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(66,28,150,.62)'); k.addColorStop(1, 'rgba(84,44,170,0)'); g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  }],
};
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const GL_COMMON = `#version 300 es
precision highp float;precision highp sampler2D;out vec4 O;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* the lab room, baked once into a picture that every surface reflects */
const FS_ENV = GL_COMMON + `uniform vec2 uRes;
float bx(vec2 p,vec2 s,float e){vec2 d=abs(p)-s;return smoothstep(e,-e,max(d.x,d.y));}
void main(){vec2 u=gl_FragCoord.xy/uRes;float a=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));
  vec3 S=vec3(70.,d.y>0.?36.:20.,90.),q=S/max(abs(d),1e-4);float t=min(q.x,min(q.y,q.z));vec3 p=d*t,c;
  if(t==q.y&&d.y>0.){c=vec3(.50,.51,.50);vec2 g=abs(fract(p.xz/14.)-.5);c*=1.-.25*smoothstep(.485,.495,max(g.x,g.y));
    for(int i=0;i<4;i++){vec2 k=vec2(i<2?-24.:24.,(i&1)==0?-50.:30.);vec2 r=p.xz-k;float b=bx(r,vec2(17.,5.),.4);c=mix(c,vec3(6.2,6.4,6.3)*(.82+.18*smoothstep(.0,.8,abs(sin(r.y*1.2)))),b);c*=1.-.5*(bx(r,vec2(18.2,6.2),.4)-b);}}
  else if(t==q.y){c=vec3(.10,.105,.11);}
  else if(t==q.z&&d.z<0.){ // window wall
    c=vec3(.42,.42,.40);vec2 w=p.xy-vec2(-14.,14.);float o=bx(w,vec2(38.,14.),.3);float m=bx(vec2(mod(w.x+38.,19.)-9.5,w.y),vec2(8.9,13.4),.25);m*=1.-bx(vec2(w.x,w.y-3.),vec2(40.,.5),.2);
    vec3 sky=mix(vec3(5.2,5.6,6.),vec3(3.6,4.6,6.4),smoothstep(-6.,14.,w.y));float tr=-7.+7.*ns(vec2(p.x*.11,2.))+2.5*ns(vec2(p.x*.7,5.));sky=mix(sky,vec3(.55,.75,.42)*(.6+.9*ns(p.xy*.8)),smoothstep(.8,-.8,w.y-tr));
    c=mix(c,mix(vec3(.6),sky,m),o);}
  else if(t==q.z){ // shelves with bottles
    c=vec3(.30,.27,.23);float y=p.y+8.,r=floor(y/11.),fy=mod(y,11.);float k=floor(p.x/4.2),fx=mod(p.x,4.2)-2.1;float hh=5.+3.5*h2(vec2(k,r));
    if(p.y<30.){vec3 b=mix(vec3(.62,.50,.28),vec3(.24,.10,.04),h2(vec2(k,r+7.)));b=mix(b,vec3(.75,.76,.74),step(.6,h2(vec2(k+3.,r))));float s=bx(vec2(fx,fy-hh*.5-.6),vec2(1.5,hh*.5),.15)*step(.15,h2(vec2(k,r+2.)));
      c=mix(vec3(.13,.11,.09),b*(.6+.5*smoothstep(1.4,-.8,fx)),s);c=mix(c,vec3(.85,.83,.78),bx(vec2(fx,fy-hh*.45),vec2(1.45,.9),.1)*s*.9);c=mix(c,vec3(.55,.42,.28),step(fy,.7));}}
  else{ // side walls, cupboards
    c=vec3(.52,.53,.52);vec2 g=vec2(mod(p.z,22.)-11.,p.y-14.);float k=bx(g,vec2(10.6,10.),.15);c=mix(c*.75,vec3(.66,.67,.66),k);c=mix(c,vec3(.2),bx(g-vec2(8.6,-6.),vec2(.3,1.6),.1));if(d.x>0.){c*=.72;float o=bx(p.zy-vec2(26.,9.),vec2(11.,17.),.3);float m=bx(vec2(mod(p.z-15.,11.)-5.5,p.y-9.),vec2(5.1,16.4),.2);c=mix(c,mix(vec3(.5),vec3(5.4,5.7,6.),m),o);}else{c=mix(c,vec3(4.2,4.1,3.8),bx(p.zy-vec2(38.,6.),vec2(4.,20.),.3));}}
  if(p.y<0.&&d.y<0.&&t!=q.y)c=mix(c,vec3(.16,.165,.17),.75);
  O=vec4(c,1.);}`;
/* pieces shared by the two scenes */
const GL_SCENE = GL_COMMON + `
uniform int uZ;
#define ZERO min(uZ,0)
uniform vec2 uRes,uJ,uL;uniform vec3 uCam;uniform float uBack,uAp;uniform sampler2D uE;
const vec3 K=vec3(-.449,.725,-.522);const vec3 KC=vec3(1.75,1.70,1.60);
vec3 env(vec3 d,float l){vec3 c=textureLod(uE,vec2(atan(d.x,d.z)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5),l).rgb;return c;}
vec3 amb(vec3 n){return mix(vec3(.30,.30,.31),vec3(.92,.95,1.),n.y*.5+.5);}
float fres(float c,float n1,float n2){float g=n2/n1;g=g*g-1.+c*c;if(g<=0.)return 1.;g=sqrt(g);float a=(g-c)/(g+c),b=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*a*a*(1.+b*b);}
float rb(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
bool cyl(vec3 ro,vec3 rd,vec2 c,float r,float y0,float y1,out float a,out float b){vec2 o=ro.xz-c;float A=max(dot(rd.xz,rd.xz),1e-7),B=dot(o,rd.xz),D=B*B-A*(dot(o,o)-r*r);if(D<0.){a=1e5;b=-1.;return false;}D=sqrt(D);
  float u=(y0-ro.y)/rd.y,v=(y1-ro.y)/rd.y;a=max(max((-B-D)/A,min(u,v)),0.);b=min((-B+D)/A,max(u,v));if(b<=a){a=1e5;b=-1.;return false;}return true;}
vec3 slate(vec3 p){float l=length(p.xz);float n=ns(p.xz*85.),m=ns(p.xz*210.+7.);vec3 c=vec3(.040,.046,.053)*(.88+.16*ns(p.xz*2.3)+.10*n);c=mix(c,vec3(.15,.16,.17),smoothstep(.88,.96,m)*.45);c*=1.-.35*smoothstep(.8,.93,ns(p.xz*130.+31.));return c;}
vec3 benchLit(vec3 p,vec3 rd,float sh,float ao){vec3 c=slate(p)*(amb(vec3(0,1,0))*ao+KC*.725*sh);vec3 n=normalize(vec3(ns(p.xz*160.)-.5,24.,ns(p.xz*160.+9.)-.5));float f=.022+.45*pow(1.-max(-rd.y,0.),5.);c+=f*env(reflect(rd,n),4.2)*ao;return c;}
vec3 tone(vec3 x){return x;}
void camera(vec3 tg,out vec3 ro,out vec3 rd){vec2 uv=(gl_FragCoord.xy+uJ-.5*uRes)/min(uRes.x,uRes.y);ro=tg+uCam;vec3 f=normalize(-uCam),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);rd=normalize(f+.80*(uv.x*r+uv.y*u));
  float fd=length(uCam)*.93;vec3 q=ro+rd*fd/dot(rd,f);ro+=(uL.x*r+uL.y*u)*uAp;rd=normalize(q-ro);if(abs(rd.y)<1e-4)rd.y=1e-4;}
`;
const FS_PLATE = GL_SCENE + `
uniform float uLid,uOp,uMat,uPx;uniform vec3 uBase;uniform sampler2D uC,uH;
const float A=.155,RA=.966,HM=.05;vec2 lc;float ly;
float sdB(vec3 p){vec2 q=vec2(length(p.xz),p.y);return smn(rb(q,vec2(0.,.016),vec2(1.,.013),.006),rb(q,vec2(.985,.152),vec2(.015,.149),.011),.012);}
float sdL(vec3 p){p.xz-=lc;vec2 q=vec2(length(p.xz),p.y-ly);float d=smn(rb(q,vec2(0.,.334),vec2(1.052,.012),.008),rb(q,vec2(1.037,.236),vec2(.014,.108),.009),.014);return smn(d,rb(q,vec2(.93,.349),vec2(.013,.011),.007),.008);}
float map(vec3 p){return min(sdB(p),sdL(p));}
vec3 nrm(vec3 p){vec3 n=vec3(0.);for(int i=ZERO;i<4;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*map(p+e*.0011);}return normalize(n);}
float hgt(vec2 x,float l){float r=length(x);return textureLod(uH,x/RA*.5+.5,l).r+.026*exp(-max(RA-r,0.)/.013);}
vec3 lightBox(vec3 p){return vec3(2.05,2.02,1.95)*(1.-.10*length(p.xz));}
vec3 bench(vec3 p,vec3 rd){
  vec2 s=-K.xz/K.y;float l=length(p.xz),l1=length(p.xz-s*.13),l2=length(p.xz-s*.27);
  float sh=1.-.86*smoothstep(1.05,.90,l1);sh*=1.-.30*smoothstep(1.10,1.0,l2)*(1.-uLid);
  float side=smoothstep(-.1,.8,dot(normalize(p.xz),normalize(s)));sh+=side*(.75*exp(-abs(l2-1.10)*34.)+.35*exp(-abs(l2-1.0)*60.));
  float ao=1.-.62*exp(-max(l-1.,0.)*7.);
  if(uLid>.01){float h=max(ly+.33,.05),L=length(p.xz-lc-s*h),w=.03+h*.12;sh*=1.-.22*smoothstep(1.05+w,1.05-w,L);sh*=1.-.35*exp(-abs(L-1.04)/w)*.8;sh+=.5*exp(-abs(L-.93)/(w*.8))*.5;ao*=1.-.35*exp(-max(length(p.xz-lc)-1.05,0.)*9.)*exp(-ly*8.);}
  vec3 c=benchLit(p,rd,sh,ao);c+=uBase*uBase*.10*(1.-uOp*.5)*smoothstep(1.35,.95,l1)*step(1.,l);
  vec3 r=reflect(rd,vec3(0,1,0));float a,b;if(cyl(p,r,vec2(0.),1.,.0,.3,a,b))c=mix(c,uBase*uBase*.25,.10*exp(-a*2.));
  return mix(c,lightBox(p),uBack);}
vec3 sideCol(vec3 p,vec3 rd){float y=clamp(p.y/A,0.,1.);vec3 c=uBase;vec3 n=normalize(vec3(p.x,0.,p.z));vec3 a=c*(amb(n)*.62+KC*max(dot(n,K),0.)*.5)*(.55+.55*y*y);a+=c*c*.5*(1.-uOp);return mix(a,pow(c,vec3(1.1))*1.9*(1.-.35*uOp),uBack);}
vec3 agar(vec3 p,vec3 rd,float dist){
  float l=clamp(log2(dist*uPx*1060./max(-rd.y,.25)*.7),0.,6.);vec2 u=p.xz/RA*.5+.5;vec3 c=textureLod(uC,u,l).rgb;float m=textureLod(uH,u,l).g,g=max(m,0.),cl=max(-m,0.);
  float e=max(1.3,exp2(l))/1060.;vec2 d=vec2(hgt(p.xz+vec2(e,0),l)-hgt(p.xz-vec2(e,0),l),hgt(p.xz+vec2(0,e),l)-hgt(p.xz-vec2(0,e),l))/(2.*e);
  d+=vec2(sin(p.x*4.1+p.z*2.3),sin(p.z*3.7-p.x*1.9+2.))*.0035*(1.-g)+(vec2(ns(p.xz*240.),ns(p.xz*240.+5.))-.5)*mix(.002,.12*uMat,g);
  vec3 n=normalize(vec3(-d.x,1.,-d.y));
  float sh=1.,h0=p.y;for(int i=1;i<=9;i++){float s=float(i*i)*.0011+.0012;vec3 q=p+K*s;if(length(q.xz)>RA)break;sh=min(sh,1.-smoothstep(0.,.0045+s*.10,A+hgt(q.xz,l)-q.y));}
  vec3 sn=normalize(mix(n,vec3(0,1,0),mix(.55,.12,g)));float df=max(dot(sn,K),0.);
  float occ=1.-.35*smoothstep(.0,.03,hgt(p.xz,l+3.5)-hgt(p.xz,l))*(1.-g*.5);float r=length(p.xz);
  vec3 lit=amb(sn)*occ*.82+KC*df*mix(sh,1.,.22*(1.-g));vec3 a=c*lit*.56;
  a+=c*c*(1.-abs(dot(n,-rd)))*.28*g*sh; // light leaking through the thin rim of a colony
  float op=mix(mix(uOp,uOp*.94,cl),1.,g);vec3 pn=vec3(0,1,0);vec3 bg=slate(p-rd*(A/rd.y))*1.35;float len=.125/max(-rd.y,.3);a=mix(bg*pow(c,vec3(.55+len*3.)),a,op);
  a*=1.-.30*smoothstep(.90,.966,r);a+=c*.10*exp(-max(RA-r,0.)/.012);
  vec3 rf=reflect(rd,n);rf.y=abs(rf.y);float F=mix(.022,.034,g);F+=(1.-F)*pow(1.-max(dot(-rd,n),0.),5.)*.85;
  vec3 sp=env(rf,mix(1.6,mix(1.,5.,uMat),g));sp*=mix(.62,1.,g);a=mix(a,sp,F*mix(1.,.62,uMat*g)*mix(.45,1.,sh));float hk=max(dot(rf,K),0.);a+=KC*sh*g*mix(1.6*pow(hk,260.)+.05*pow(hk,18.),.035*pow(hk,7.),smoothstep(.2,.7,uMat));
  vec3 t=pow(c,vec3(1.15))*2.3*mix(.98,.40,uOp);t=mix(t,t*vec3(1.75,1.6,1.4)+.06,cl);t*=mix(vec3(1.),vec3(.44,.36,.29),g*(.75+.25*n.y));t+=sp*F*.25;
  return mix(a,t,uBack);}
/* the growth is a real relief: walk along the ray until it meets a dome */
bool relief(vec3 ro,vec3 rd,float lim,out float th){
  float a,b;if(!cyl(ro,rd,vec2(0.),RA,A-.002,A+HM,a,b)||a>lim)return false;if(rd.y>0.&&ro.y>A+HM)return false;
  float st=(b-a)/30.,t=a,pv=a;for(int i=0;i<31;i++){vec3 p=ro+rd*t;if(p.y<A+hgt(p.xz,0.)){float lo=pv,hi=t;for(int k=0;k<6;k++){float m=.5*(lo+hi);vec3 q=ro+rd*m;if(q.y<A+hgt(q.xz,0.))hi=m;else lo=m;}th=hi;return true;}pv=t;t+=st;}
  return false;}
void main(){
  lc=mix(vec2(0.),vec2(1.42,-1.62),smoothstep(0.,1.,uLid));ly=sin(3.1416*uLid)*.85-.127*uLid;
  vec3 ro,rd;camera(vec3(0.,.1,0.),ro,rd);vec3 C=vec3(0.),T=vec3(1.);bool in_=false;float dist=0.;bool done=false;
  for(int i=0;i<12;i++){
    float a,b,a2,b2;cyl(ro,rd,vec2(0.),1.004,-.001,.306,a,b);cyl(ro,rd,lc,1.058,ly+.12,ly+.366,a2,b2);
    float t=min(a,a2),e=max(b,b2);bool hit=false;
    if(e>0.)for(int k=0;k<52;k++){if(t>e)break;float d=abs(map(ro+rd*t));if(d<.0005){hit=true;break;}t+=max(d*.96,.0007);if(t>b&&t<a2&&a2<1e4)t=a2;if(t>b2&&t<a&&a<1e4)t=a;}
    float tg=hit?t:1e5,to;
    if(!in_){
      if(relief(ro,rd,tg,to)&&to<tg){C+=T*agar(ro+rd*to,rd,dist+to);done=true;break;}
      if(!hit){ if(rd.y<0.){float tb=-ro.y/rd.y;vec3 p=ro+rd*tb;float l=length(p.xz);vec3 c=bench(p,rd);c=mix(c,env(normalize(vec3(rd.x,.02,rd.z)),4.),smoothstep(7.,17.,l)*(1.-uBack));C+=T*c;}else C+=T*mix(env(rd,3.4),vec3(1.6),uBack*.8);done=true;break;}
    }
    if(!hit){C+=T*bench(ro,rd);done=true;break;}
    vec3 p=ro+rd*t;dist+=t;float r=length(p.xz);
    vec3 n=nrm(p);if(dot(n,rd)>0.)n=-n;
    if(in_&&r<.9715&&p.y>.02&&p.y<A+.02&&sdB(p)<.002){C+=T*sideCol(p,rd);done=true;break;} // agar touching the wall
    vec2 q=p.xz-lc;float lr=length(q);
    if(abs(n.y)>.9&&p.y-ly>.3){ n=normalize(n+vec3(sin(q.x*3.1+q.y*1.7),0.,sin(q.y*2.7-q.x*1.3+1.))*.0035);}
    float n1=in_?1.55:1.,n2=in_?1.:1.55,cs=max(dot(-rd,n),0.),F=fres(cs,n1,n2);
    if(F<1.){vec3 rf=reflect(rd,n);if(!in_){vec3 ev=env(rf,.4);if(rf.y<0.)ev=mix(slate(p)*1.1,ev,.3);C+=T*F*ev*mix(1.,.35,uBack);}else C+=T*F*.35*env(rf,2.)*mix(1.,.35,uBack);T*=1.-F;rd=normalize(refract(rd,n,n1/n2));if(!in_)T*=vec3(.985,.99,.992);in_=!in_;ro=p-n*.0016;}
    else{rd=reflect(rd,n);ro=p+n*.0016;}
    if(abs(rd.y)<1e-4)rd.y=1e-4;
    if(max(T.x,max(T.y,T.z))<.02){done=true;break;}
  }
  if(!done)C+=T*mix(env(rd,3.),vec3(1.2),uBack)*.6;
  O=vec4(min(C,vec3(24.)),1.);}`;
const FS_OUT = `#version 300 es
precision highp float;uniform sampler2D uT;uniform vec2 uRes;uniform float uBack;out vec4 O;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uT,u).rgb*.80;vec2 v=u-.5;c*=1.-.55*dot(v,v)*(1.-uBack);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));O=vec4(c+(h2(gl_FragCoord.xy)-.5)/255.,1.);}`;

let GL3 = null; // one canvas and one context, moved between stations
function gl3() {
  if (GL3) return GL3.bad ? null : GL3;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { GL3 = { bad: 1 }; return null; }
  gl.getExtension('OES_texture_float_linear');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const progs = {}, wait = {}, par = gl.getExtension('KHR_parallel_shader_compile');
  const srcOf = k => { if (k === 'env') return FS_ENV; if (k === 'out') return FS_OUT; return FS_PLATE; };
  const begin = k => {
    if (progs[k] || wait[k]) return;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, srcOf(k));
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); wait[k] = { p, f };
  };
  const ready = k => { begin(k); return !!progs[k] || !par || gl.getProgramParameter(wait[k].p, par.COMPLETION_STATUS_KHR); };
  const prog = k => {
    if (progs[k]) return progs[k]; begin(k); const { p, f } = wait[k];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(k, gl.getShaderInfoLog(f), gl.getProgramInfoLog(p)); return null; }
    const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i).name; U[u] = gl.getUniformLocation(p, u); }
    return progs[k] = { p, U };
  };
  const tex = (unit, min, mag = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const tC = tex(0, gl.LINEAR_MIPMAP_LINEAR), tH = tex(1, gl.LINEAR_MIPMAP_LINEAR), tE = tex(2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT), tA = tex(3, gl.LINEAR), fb = gl.createFramebuffer();
  const into = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); };
  const G = { cv, gl, prog, begin, ready, into, tC, tH, tA, aw: 0, ah: 0, key: null };
  G.size = (w, h) => { if (G.aw === w && G.ah === h) return; G.aw = w; G.ah = h; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tA); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); };
  const e = prog('env'); if (!e || !prog('out')) { GL3 = { bad: 1 }; return null; }
  gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1024, 512, 0, gl.RGBA, gl.HALF_FLOAT, null); into(tE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { GL3 = { bad: 1 }; return null; }
  gl.viewport(0, 0, 1024, 512); gl.useProgram(e.p); gl.uniform2f(e.U.uRes, 1024, 512); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.generateMipmap(gl.TEXTURE_2D);
  cv.addEventListener('webglcontextlost', x => { x.preventDefault(); GL3 = null; });
  return GL3 = G;
}
const lin3 = c => c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
/* Plates are painted in the background so the page never freezes; the result of the last few is kept. */
const PAINT = new Map(); let PW = null;
const plateN = () => Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory || 8) < 4 ? 1536 : 2048;
function plateWorker() {
  if (PW) return PW; const src = `const rnd3=${rnd3},mkNZ=${mkNZ},NZ=mkNZ(),sst=${sst};${nz}\n${relief}\n${plateMap}\nconst F={${Object.keys(PLATES).filter(k => PLATES[k][4]).map(k => `${k}:${PLATES[k][4]}`).join(',')}};onmessage=e=>{const {key,N,base,seed,px,H}=e.data;if(px){const hm=relief(px,N,H);postMessage({key,hm},[hm.buffer]);return}const p=plateMap(N,base,seed);if(F[key])F[key](p);postMessage({key,col:p.col,hm:p.hm},[p.col.buffer,p.hm.buffer])}`;
  const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); PW = { w, wait: {} };
  w.onmessage = e => { const f = PW.wait[e.data.key]; delete PW.wait[e.data.key]; if (f) f[0](e.data); }; w.onerror = () => { const all = Object.values(PW.wait); PW.wait = {}; PW.dead = 1; all.forEach(f => f[1]()); };
  return PW;
}
/* photo plates: red is height, green growth, blue cleared agar. Smoothing takes the 8-bit steps out of the slopes */
function relief(px, N, H) {
  const n = N * N, hm = new Float32Array(n * 2), a = new Float32Array(n), b = new Float32Array(n), r = N > 1800 ? 2 : 1, w = 1 / (2 * r + 1); for (let i = 0; i < n; i++) a[i] = px[i * 4];
  for (let t = 0; t < 2; t++) for (const [p, q, st, ln] of [[a, b, 1, N], [b, a, N, 1]]) for (let l = 0; l < N; l++) { const o = l * ln; let v = p[o] * (r + 1); for (let k = 0; k < r; k++) v += p[o + k * st]; for (let k = 0; k < N; k++) { v += p[o + Math.min(N - 1, k + r) * st] - (k ? p[o + Math.max(0, k - r - 1) * st] : p[o]); q[o + k * st] = v * w; } }
  for (let i = 0; i < n; i++) { const g = px[i * 4 + 1] / 255, c = px[i * 4 + 2] / 255; hm[i * 2] = a[i] / 160 * H; hm[i * 2 + 1] = g > .12 ? g : -c; }
  return hm;
}
const photoPx = async (src, N) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; c.width = c.height = 0; return d; };
function paintPlate(key) {
  if (PAINT.has(key)) return PAINT.get(key);
  const [base, , , seed, paint, H] = PLATES[key], N = plateN();
  const send = (m, move) => new Promise((ok, no) => { try { const P = plateWorker(); if (P.dead) return no(); P.wait[key] = [ok, no]; P.w.postMessage(Object.assign({ key, N, base, seed }, m), move); } catch (x) { no(); } });
  const job = H ? Promise.all([photoPx(`img/3d/${key}.webp`, N), photoPx(`img/3d/${key}_h.webp`, N)]).then(([col, px]) => send({ px, H }).catch(() => ({ hm: relief(px, N, H) })).then(m => ({ N, s: N / 2048, col, hm: m.hm, over: [] })))
    : send({}).catch(() => { const p = plateMap(N, base, seed); if (paint) paint(p); return { col: p.col, hm: p.hm }; }).then(m => { const p = plateMap(N, base, seed, 1); if (paint) paint(p); return { N, s: p.s, col: m.col, hm: m.hm, over: p.over }; });
  job.catch(() => PAINT.delete(key)); // no signal: try again next time
  PAINT.set(key, job); while (PAINT.size > 2) PAINT.delete(PAINT.keys().next().value);
  return job;
}
function loadPlate(G, p) {
  const { gl } = G, N = p.N, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.putImageData(new ImageData(p.col, N, N), 0, 0); g.scale(p.s, p.s); p.over.forEach(f => f(g));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.tH); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, N, N, 0, gl.RG, gl.FLOAT, p.hm); gl.generateMipmap(gl.TEXTURE_2D);
  c.width = c.height = 0;
}
/* mount a specimen in `box`; returns controls, or null when the device can't draw it */
function specimen(box, key) {
  const G = gl3(); if (!G) return null;
  const { cv, gl } = G, out = G.prog('out'), pk = 'plate'; let pr = null, U, map = null;
  const setup = () => {
    pr = G.prog(pk); if (!pr) return false; U = pr.U; gl.useProgram(pr.p); gl.uniform1i(U.uE, 2);
    const P = PLATES[key]; if (G.key !== key) { while (gl.getError()) { if (gl.isContextLost()) return false; } loadPlate(G, map); G.key = key; if (gl.getError()) { G.key = null; return false; } } // if the card refuses the picture, show the real photo, never the previous plate
      gl.uniform1i(U.uC, 0); gl.uniform1i(U.uH, 1); gl.uniform3fv(U.uBase, lin3(P[0])); gl.uniform1f(U.uOp, P[1]); gl.uniform1f(U.uMat, P[2]);
    return true;
  };
  const lim = { p: [.16, 1.54], d: [.95, 4.8] };
  const home = { y: PLATES[key][5] ? 0 : .5, // photo plates open the same way round as the picture
    p: .98, d: 2.62 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now3 = Object.assign({ lid: 0, back: 0 }, home, calm ? {} : { y: home.y - .7, p: home.p + .22, d: home.d + .6 }), to = Object.assign({ lid: 0, back: 0 }, home);
  let raf = 0, dead = false, n = 0, last = 0, slow = 16, sc = G.sc || .7; const MAX = 56;
  const draw = still => {
    const w = Math.max(1, Math.round(box.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.max(1, Math.round(w * box.clientHeight / Math.max(1, box.clientWidth)));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; n = 0; }
    const q = still ? 1 : sc, W = Math.max(1, Math.round(w * q)), H = Math.max(1, Math.round(h * q)); if (G.aw !== W || G.ah !== H) n = 0;
    G.size(W, H); G.into(G.tA); gl.viewport(0, 0, W, H); gl.useProgram(pr.p);
    const i = n % MAX, a = 6.283 * halton(i, 5), r = Math.sqrt(halton(i, 7));
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uJ, i ? halton(i, 2) - .5 : 0, i ? halton(i, 3) - .5 : 0); gl.uniform2f(U.uL, i ? r * Math.cos(a) : 0, i ? r * Math.sin(a) : 0); gl.uniform1f(U.uAp, .0075 * now3.d);
    gl.uniform3f(U.uCam, now3.d * Math.cos(now3.p) * Math.sin(now3.y), now3.d * Math.sin(now3.p), now3.d * Math.cos(now3.p) * Math.cos(now3.y)); gl.uniform1f(U.uBack, now3.back);
    gl.uniform1f(U.uLid, now3.lid); gl.uniform1f(U.uPx, .8 / Math.min(W, H));
    if (n) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (n + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); n++;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(out.p); gl.activeTexture(gl.TEXTURE3); gl.uniform1i(out.U.uT, 3); gl.uniform2f(out.U.uRes, w, h); gl.uniform1f(out.U.uBack, now3.back); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /* moving: one quick picture at a size the device can keep up with; still: keep adding samples */
  const tick = t => {
    raf = 0; if (dead || !pr) return; let mv = 0; for (const k in to) { const e = to[k] - now3[k]; if (Math.abs(e) > .0012) { now3[k] += calm ? e : e * (k === 'lid' ? .085 : .17); mv = 1; } else if (e) { now3[k] = to[k]; mv = 1; } }
    if (mv) { if (last && t - last < 400) { slow = slow * .8 + (t - last) * .2; if (slow > 42 && sc > .5) { sc *= .88; slow = 30; } else if (slow < 20 && sc < 1) sc = Math.min(1, sc * 1.03); G.sc = sc; } last = t; n = 0; } else last = 0;
    draw(!mv); if (mv || n < MAX) raf = requestAnimationFrame(tick);
  };
  const kick = () => { n = 0; if (!raf && !dead && pr) raf = requestAnimationFrame(tick); };
  const cl = (v, [a, b]) => Math.max(a, Math.min(b, v)), move = o => { for (const k in o) to[k] = o[k]; to.p = cl(to.p, lim.p); to.d = cl(to.d, lim.d); kick(); };
  const pts = new Map(); let gap = 0;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) gap = dist(); box.classList.add('grab'); };
  cv.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const g = dist(); if (gap) move({ d: to.d * gap / g }); gap = g; } else if (pts.size === 1) move({ y: to.y - dx * .009, p: to.p + dy * .007 }); };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; if (!pts.size) box.classList.remove('grab'); };
  cv.onwheel = e => { e.preventDefault(); move({ d: to.d * Math.exp(e.deltaY * .0012) }); };
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'عينة 3D، لفّها بالأسهم');
  cv.onkeydown = e => { const m = { ArrowLeft: { y: to.y + .25 }, ArrowRight: { y: to.y - .25 }, ArrowUp: { p: to.p + .15 }, ArrowDown: { p: to.p - .15 }, '+': { d: to.d * .88 }, '=': { d: to.d * .88 }, '-': { d: to.d * 1.13 } }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); move(m); } };
  cv.style.opacity = 0; box.prepend(cv); const ro = new ResizeObserver(kick); ro.observe(box);
  const V = { move, to, home, done: () => n >= MAX, shot: k => { cancelAnimationFrame(raf); raf = 0; Object.assign(now3, to); n = 0; for (let i = 0; i < (k || MAX); i++) draw(true); return cv; }, fail: null, zoom: k => move({ d: to.d * k }), lid: on => move({ lid: on ? 1 : 0 }), back: on => move(on ? { back: 1, p: 1.5, d: 2.6 } : { back: 0, p: home.p, d: home.d }), reset: () => move(Object.assign({}, home)), off: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); box.classList.remove('wait'); } };
  if (G.key !== key) paintPlate(key).then(m => { map = m; }, () => { if (!dead && V.fail) V.fail(); });
  G.begin(pk); box.classList.add('wait'); const start = () => { if (dead) return; if (!G.ready(pk) || (!map && G.key !== key)) { setTimeout(start, 40); return; } box.classList.remove('wait'); if (!setup()) { if (V.fail) V.fail(); return; } cv.style.opacity = 1; kick(); }; setTimeout(start, 40); // let the page appear first
  return V;
}

/* ---------- Micro lab: stations with a specimen and its questions ----------
   Every question and answer here is from the college Micro practical revision. Nothing else goes in. */
const MT = ['Simple medium', 'Enriched medium', 'Selective medium', 'Selective & differential medium', 'Anaerobic medium'];
const tyQ = i => ['What type of medium is it?', MT[i], MT.filter((x, k) => k !== i)];
const nmQ = (n, ...w) => ['Name this medium.', n, w];
const AUT = ['How is it sterilized?', 'Autoclaving', ['Flaming', 'Dry heat (hot air oven)', 'Filtration']];
const LABG = { media: 'الميديا', growth: 'نمو البكتيريا', test: 'الاختبارات' };
const STALL = [
  ['peptone', 'media', 'Peptone water', ['ml2_1_p15_peptone'], [nmQ('Peptone water', 'Lowenstein-Jensen (L-J)', 'Robertson cooked meat', 'Löffler’s serum'), tyQ(0), ['What is it used for?', 'As a base for other media', ['To show the type of hemolysis', 'Isolation of diphtheria', 'Isolation of Vibrio cholerae']], AUT]],
  ['broth', 'media', 'Nutrient broth', ['ml2_1_p16_nut_broth'], [nmQ('Nutrient broth', 'Lowenstein-Jensen (L-J)', 'Robertson cooked meat', 'Löffler’s serum'), tyQ(0), ['What is it used for?', 'Culture of bacteria', ['To show the type of hemolysis', 'Isolation of Vibrio cholerae', 'Isolation of diphtheria']], AUT]],
  ['nutrient', 'media', 'Nutrient agar', ['ml2_1_p17_nut_agar'], [nmQ('Nutrient agar', 'Blood agar', 'MacConkey’s agar', 'Chocolate agar'), tyQ(0), ['What are its uses?', 'Base for other media, and it can show pigment production', ['Shows the type of hemolysis', 'Isolation of the Enterobacteriaceae family', 'Culture of M. tuberculosis']], AUT]],
  ['blood', 'media', 'Blood agar', ['ml2_1_p18_blood_agar'], [nmQ('Blood agar', 'Chocolate agar', 'MacConkey’s agar', 'Mannitol salt agar'), tyQ(1), ['What is its composition?', 'Nutrient agar, then add blood', ['Heated blood agar', '3 parts serum + 1 part glucose broth']], ['What is it used for?', 'To show the type of bacterial hemolysis', ['Isolation of Vibrio cholerae', 'Isolation of diphtheria', 'Culture of M. tuberculosis']], ['How is it sterilized?', 'Autoclave the nutrient agar, then add the blood', ['Add the blood, then autoclave everything', 'Flaming', 'Filtration']]]],
  ['choc', 'media', 'Chocolate agar', ['ml2_1_p20_choc_agar'], [nmQ('Chocolate agar', 'Blood agar', 'Nutrient agar', 'MacConkey’s agar'), tyQ(1), ['What is its composition?', 'Heated blood agar', ['Nutrient agar, then add blood (not heated)', '3 parts serum + 1 part glucose broth']], ['What is it used for?', 'Growth of organisms that need more nutrition', ['Isolation of the Enterobacteriaceae family', 'Isolation of Vibrio cholerae', 'Culture of M. tuberculosis']], AUT]],
  ['loffler', 'media', 'Löffler’s serum', ['ml2_1_p21_loffler'], [nmQ('Löffler’s serum', 'Lowenstein-Jensen (L-J)', 'Nutrient broth', 'Robertson cooked meat'), tyQ(1), ['Which organism is it used to isolate?', 'Diphtheria', ['Vibrio cholerae', 'M. tuberculosis', 'Enterobacteriaceae family']], ['Why this medium for that organism?', 'It needs serum in the medium', ['It needs an alkaline pH', 'It needs bile salts', 'It needs malachite green']], ['What is its composition?', '3 parts serum + 1 part glucose broth', ['1 part serum + 3 parts glucose broth', 'Heated blood agar', 'Nutrient agar, then add blood']]]],
  ['lj', 'media', 'Lowenstein-Jensen (L-J)', ['ml2_1_p22_lj1', 'ml2_1_p22_lj2'], [nmQ('Lowenstein-Jensen (L-J)', 'TCBS', 'Löffler’s serum', 'Robertson cooked meat'), tyQ(2), ['Which organism is cultured on it?', 'M. tuberculosis', ['Vibrio cholerae', 'Diphtheria', 'Neisseria']], ['Why is it selective?', 'Malachite green', ['Bile salts', 'Alkaline pH', 'Neutral red']], ['What does that substance do?', 'Inhibits all bacteria except M. tuberculosis', ['Shows sugar fermentation', 'Shows the type of hemolysis', 'Inhibits M. tuberculosis only']]]],
  ['tcbs', 'media', 'TCBS', ['ml2_1_p23_tcbs'], [nmQ('TCBS', 'MacConkey’s agar', 'Lowenstein-Jensen (L-J)', 'Mannitol salt agar'), ['What does TCBS stand for?', 'Thiosulfate Citrate Bile Salt', ['Tetanus Culture Blood Serum', 'Thiosulfate Catalase Blood Sucrose']], tyQ(3), ['Which organism is it used to isolate?', 'Vibrio cholerae', ['Diphtheria', 'M. tuberculosis', 'Neisseria']], ['According to the file, why is it selective?', 'Alkaline pH', ['Malachite green', 'Mannitol', 'Neutral red']], ['What is the test sugar?', 'Sucrose', ['Lactose', 'Mannitol', 'Glucose']], ['What is the indicator?', 'Bromothymol', ['Neutral red', 'Crystal violet', 'Malachite green']], AUT]],
  ['mac', 'media', 'MacConkey’s agar', ['ml2_1_p24_macconkey'], [nmQ('MacConkey’s agar', 'Blood agar', 'TCBS', 'Chocolate agar'), tyQ(3), ['What is it used to isolate?', 'Enterobacteriaceae family', ['Vibrio cholerae', 'Diphtheria', 'M. tuberculosis']], ['Why is it selective?', 'Bile salts', ['Alkaline pH', 'Malachite green', 'Blood']], ['What is the test sugar?', 'Lactose', ['Sucrose', 'Mannitol', 'Glucose']], ['What is the indicator?', 'Neutral red', ['Bromothymol', 'Malachite green', 'Crystal violet']], AUT]],
  ['rcm', 'media', 'Robertson cooked meat', ['ml2_1_p26_rcm'], [nmQ('Robertson cooked meat', 'Nutrient broth', 'Peptone water', 'Löffler’s serum'), tyQ(4), ['Which organism from your file is cultured on it?', 'Cl. tetani', ['Neisseria', 'Candida albicans', 'M. tuberculosis']], AUT]],
  ['jar', 'media', 'Anaerobic gas pak jar', ['ml2_1_p27_gasjar'], [['Name this apparatus.', 'Anaerobic gas pak jar', ['Autoclave', 'Hot air oven', 'Plasma sterilizer']], ['What is it used for?', 'Anaerobic culture and microaerophilic bacteria', ['Sterilization by dry heat', 'Sterilization by steam above 100', 'Culture of obligate aerobes']]]],
  ['gamma', 'growth', 'Blood agar · γ-hemolysis', ['ml2_1_p32_gamma1', 'ml2_1_p32_gamma2'], [nmQ('Blood agar', 'Chocolate agar', 'MacConkey’s agar', 'Mannitol salt agar'), ['Which type of hemolysis is this?', 'Gamma (γ)', ['Alpha (α)', 'Beta (β)']], ['What does this reaction mean?', 'No hemolysis', ['Complete hemolysis', 'Incomplete (green) hemolysis']], ['Which organisms give this reaction?', 'Staph. epidermidis and S. saprophyticus', ['Staph. aureus and Str. pyogenes', 'Pneumococci and Strept. viridans']]]],
  ['beta', 'growth', 'Blood agar · β-hemolysis', ['ml2_1_p33_beta1', 'ml2_1_p33_beta2'], [nmQ('Blood agar', 'Chocolate agar', 'MacConkey’s agar', 'Nutrient agar'), ['Which type of hemolysis is this?', 'Beta (β)', ['Alpha (α)', 'Gamma (γ)']], ['What does this reaction mean?', 'Complete hemolysis', ['No hemolysis', 'Incomplete (green) hemolysis']], ['Which organisms give this reaction?', 'Staph. aureus, Str. pyogenes and Str. agalactiae', ['Staph. epidermidis and S. saprophyticus', 'Pneumococci and Strept. viridans']]]],
  ['alpha', 'growth', 'Blood agar · α-hemolysis', ['ml2_2_p04_alpha_hem'], [nmQ('Blood agar', 'Chocolate agar', 'MacConkey’s agar', 'TCBS'), ['Which type of hemolysis is this?', 'Alpha (α)', ['Beta (β)', 'Gamma (γ)']], ['What does this reaction mean?', 'Incomplete (green) hemolysis around the colonies', ['Complete hemolysis', 'No hemolysis']], ['Which organisms give this reaction?', 'Pneumococci and Strept. viridans', ['Staph. epidermidis and S. saprophyticus', 'Staph. aureus and Str. pyogenes']]]],
  ['msa', 'growth', 'Mannitol salt agar · Staph. aureus', ['ml2_1_p34_msa_pos1', 'ml2_1_p34_msa_pos2'], [nmQ('Mannitol salt agar', 'MacConkey’s agar', 'Nutrient agar', 'TCBS'), tyQ(3), ['Which organism is this?', 'Staph. aureus', ['Neisseria', 'Candida albicans', 'Str. pyogenes']], ['Describe the reaction and its cause.', 'Yellow colonies due to mannitol fermentation', ['Golden yellow colonies due to endopigment', 'Yellow colonies due to sucrose fermentation', 'Green zones due to incomplete hemolysis']]]],
  ['gold', 'growth', 'Nutrient agar · endopigment', ['ml2_1_p35_endopigment'], [nmQ('Nutrient agar', 'Mannitol salt agar', 'Blood agar', 'Chocolate agar'), ['Which organism is this?', 'Staph. aureus', ['Staph. epidermidis', 'Neisseria', 'Str. pyogenes']], ['Describe the reaction.', 'Golden yellow colonies (endopigment)', ['Yellow colonies due to mannitol fermentation', 'Complete hemolysis', 'Large soft cream-colored colonies']], tyQ(0)]],
  ['neiss', 'growth', 'Chocolate agar · Neisseria', ['ml2_2_p06_neisseria_choc'], [nmQ('Chocolate agar', 'Blood agar', 'Nutrient agar', 'MacConkey’s agar'), ['Which organism from your file is cultured on it?', 'Neisseria', ['Vibrio cholerae', 'M. tuberculosis', 'Cl. tetani']], ['Why this medium for that organism?', 'It is fastidious and needs nutrition', ['It needs an alkaline pH', 'It ferments lactose', 'It is an obligate anaerobe']], ['Which test is the key for detecting this organism?', 'Oxidase test (positive)', ['Coagulase test (positive)', 'Catalase test (negative)', 'Disc diffusion test']]]],
  ['candida', 'growth', 'Sabouraud dextrose agar · Candida', ['ml2_2_p19_candida_sda'], [nmQ('Sabouraud dextrose agar (SDA)', 'Nutrient agar', 'Mannitol salt agar', 'TCBS'), ['Which organism is this?', 'Candida albicans', ['Staph. aureus', 'Neisseria', 'Cl. tetani']], ['Describe the colonies.', 'Large, soft, cream-colored with a yeasty odor', ['Golden yellow (endopigment)', 'Yellow due to mannitol fermentation', 'Green zones around the colonies']], ['Is this organism bacteria or fungi?', 'Fungi', ['Bacteria']], ['Which type of cell is it?', 'Eukaryotes', ['Prokaryotes']]]],
  ['cat', 'test', 'Catalase test', ['ml2_1_p36_cat2', 'ml2_1_p36_cat1'], [['Name this test.', 'Catalase test', ['Coagulase test', 'Oxidase test', 'E test']], ['Which organism is positive?', 'Staphylococci', ['Streptococci']], ['Which organism is negative?', 'Streptococci', ['Staphylococci']]]],
  ['coag', 'test', 'Coagulase test', ['ml2_1_p37_coagulase'], [['Name this test.', 'Coagulase test', ['Catalase test', 'Oxidase test', 'Disc diffusion test']], ['Which organism is positive?', 'S. aureus', ['S. epidermidis']], ['Which organism is negative?', 'S. epidermidis', ['S. aureus']]]],
  ['oxi', 'test', 'Oxidase test', ['ml2_2_p07_oxidase'], [['Name this test.', 'Oxidase test', ['Catalase test', 'Coagulase test', 'E test']], ['What does it detect?', 'Oxidase enzyme', ['Catalase enzyme', 'Coagulase enzyme', 'Superoxide dismutase']], ['What is the result shown?', 'Positive', ['Negative']], ['It is the key test for detecting which organism?', 'Neisseria', ['Staphylococci', 'Streptococci', 'Candida']]]],
  ['disc', 'test', 'Disc diffusion test', ['ml2_1_p38_disc_diff'], [['Name this test.', 'Disc diffusion test', ['E test', 'Oxidase test', 'Catalase test']], ['What is it used for?', 'Measuring antibiotic sensitivity', ['Detecting the oxidase enzyme', 'Showing the type of hemolysis', 'Showing pigment production']]]],
  ['etest', 'test', 'E test', ['ml2_1_p39_etest'], [['Name this test.', 'E test', ['Disc diffusion test', 'Oxidase test', 'Catalase test']], ['What is it used for?', 'Measuring antibiotic sensitivity', ['Detecting the coagulase enzyme', 'Showing the type of hemolysis', 'Showing pigment production']]]],
].map(([id, g, n, pics, qs]) => ({ id, g, n, pics: pics.map(p => `img/${p}.webp`), qs }));
const STN = STALL.filter(s => PLATES[s.id]); // the exam's stations are plates; tubes, the jar and the rest are asked in the written part
const STI = Object.fromEntries(STN.map(s => [s.id, s]));
let LAB = null, LABF = 'all';
const labSet = () => S.set.labm || 'say'; // pick = choices · say = answer aloud like the real lab
const nst = n => n === 1 ? 'محطة واحدة' : n === 2 ? 'محطتين' : n <= 10 ? `${n} محطات` : `${n} محطة`;

/* the specimen with its tools, shared by the tour and the open view */
function stageHtml(s, exam) { // exam: nothing that gives the answer away
  return `<div class="card lstage"><div class="lbox" id="l3"></div><div class="lphoto" id="lph" hidden>${s.pics.map(p => `<img src="${p}" alt="صورة العينة من الملف">`).join('')}</div>
    <div class="ltools"><button id="l-lid">${ic('eye')}<span>افتح الغطا</span></button><button id="l-back">${ic('sun')}<span>على النور</span></button><button id="l-in" aria-label="قرّب"><b>+</b></button><button id="l-out" aria-label="بعّد"><b>−</b></button><button id="l-re" aria-label="رجّعها زي الأول">${ic('review')}</button><button id="l-ph" ${exam ? 'hidden' : ''}>${ic('cards')}<span>الصورة الحقيقية</span></button></div>
    ${exam ? '' : `<p class="lhint">لفّها بإيدك وقرّب عشان تشوف التفاصيل. ${PLATES[s.id][5] ? 'اللي جوه الطبق هو صورة الملف نفسها.' : 'الصورة الحقيقية هي المرجع.'}</p>`}</div>`;
}
function stageOn(el, s, exam) {
  const box = $('#l3', el), ph = $('#lph', el), V = specimen(box, s.id), tg = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  const lid = $('#l-lid', el), bk = $('#l-back', el), pb = $('#l-ph', el), im = $$('img', ph);
  im.forEach(i => i.onclick = () => lightbox(i.src));
  const photo = on => { ph.hidden = !on; box.hidden = on; $('.ltools', el).classList.toggle('ph', on); $('span', pb).textContent = on ? 'ارجع للـ3D' : 'الصورة الحقيقية'; tg(pb, on); };
  if (!V) { photo(true); $('.ltools', el).hidden = true; if (!exam) $('.lhint', el).textContent = 'جهازك مش بيدعم الـ3D، فدي الصورة الحقيقية.'; return; }
  V.fail = () => { photo(true); $('.ltools', el).hidden = true; };
  lid.onclick = () => { const on = !lid.classList.contains('on'); tg(lid, on); $('span', lid).textContent = on ? 'اقفل الغطا' : 'افتح الغطا'; V.lid(on); };
  bk.onclick = () => { const on = !bk.classList.contains('on'); tg(bk, on); if (on && !lid.classList.contains('on')) lid.onclick(); V.back(on); };
  $('#l-in', el).onclick = () => V.zoom(.8); $('#l-out', el).onclick = () => V.zoom(1.25); $('#l-re', el).onclick = () => V.reset();
  pb.onclick = () => photo(!pb.classList.contains('on'));
  const op = setTimeout(() => { if (!lid.classList.contains('on')) lid.onclick(); }, 900); cleanup.push(() => { clearTimeout(op); V.off(); }); // the lid comes off by itself so the growth is clear
}
const labStart = (ids, q) => { LAB = { ids: q === false ? ids : shuffle(ids), i: 0, step: 0, ans: {}, ord: {} }; go('#/lab/tour'); };

function vLab(r) {
  if (r.p[0] === 'tour') return LAB ? vTour() : go('#/lab');
  if (r.p[0] === 'see' && STI[r.p[1]]) return vSee(STI[r.p[1]]);
  const list = STN.filter(s => LABF === 'all' || s.g === LABF), L = S.lab || {}, done = STN.filter(s => L[s.id]).length;
  const weak = STN.filter(s => L[s.id] && L[s.id].k < L[s.id].n), m = labSet();
  const el = view(`<div class="ph"><div><span class="eyebrow">Micro lab · ${STN.length} stations</span><h1>معمل المايكرو</h1><p>كل طبق في ملف العملي قدامك 3D. لفّها، افتح الغطا، شوفها على النور، وجاوب زي ما هتتسأل في المعمل. الأسئلة كلها من الملف بس.</p></div></div>
  <div class="card lgo" data-s="micro"><div class="lgo-t"><h3>ابدأ جولة في المعمل</h3><p class="li-s">${done ? `عدّيت على ${done} من ${STN.length}` : 'المحطات بترتيب عشوائي كل مرة'}</p></div>
    <div class="seg" id="lm"><button data-m="pick" class="${m === 'pick' ? 'on' : ''}">اختيارات</button><button data-m="say" class="${m === 'say' ? 'on' : ''}">من دماغي</button></div>
    <button class="btn pri" id="l-go">${ic('play')} ابدأ · ${nst(list.length)}</button>${weak.length ? `<button class="btn" id="l-weak">${ic('mist')} اللي غلطت فيها (${weak.length})</button>` : ''}</div>
  <div class="seg lfil" id="lf">${[['all', 'الكل'], ...Object.entries(LABG)].map(([k, t]) => `<button data-f="${k}" class="${LABF === k ? 'on' : ''}">${t}</button>`).join('')}</div>
  <div class="lgrid">${list.map(s => { const a = L[s.id]; return `<a class="card ltile" href="#/lab/see/${s.id}"><img src="${s.pics[0]}" alt="محطة ${STN.indexOf(s) + 1}" loading="lazy"><span><b>محطة ${STN.indexOf(s) + 1}</b><small class="${a ? a.k === a.n ? 'ok' : 'bad' : ''}">${a ? `${a.k} من ${a.n}` : 'لسه'}</small></span></a>`; }).join('')}</div>`);
  $$('#lm button', el).forEach(b => b.onclick = () => { S.set.labm = b.dataset.m; save(); $$('#lm button', el).forEach(x => x.classList.toggle('on', x === b)); });
  $$('#lf button', el).forEach(b => b.onclick = () => { LABF = b.dataset.f; const y = scrollY; render(); scrollTo(0, y); });
  $('#l-go').onclick = () => labStart(list.map(s => s.id)); if (weak.length) $('#l-weak').onclick = () => labStart(weak.map(s => s.id));
}
function vSee(s) { // free look: guess first, then open the answers
  const el = view(`<div class="lab" data-s="micro"><div class="ses-top"><a class="btn sm ghost" href="#/lab">${ic('chevR')} المعمل</a><span class="sp"></span><span class="n">محطة ${STN.indexOf(s) + 1}</span></div>
    <div class="lwrap">${stageHtml(s)}<div class="card lq"><h3>عرفتها؟</h3><p class="li-s">بص عليها كويس وقول اسمها وكل اللي تعرفه عنها، وبعدين افتح الإجابات أو خلّي المعمل يسألك.</p>
      <div class="lacts"><button class="btn pri" id="l-ask">${ic('play')} اسألني فيها</button><button class="btn" id="l-show">${ic('eye')} وريني كل حاجة عنها</button></div><div id="l-all"></div></div></div></div>`);
  stageOn(el, s); $('#l-ask').onclick = () => labStart([s.id]);
  $('#l-show').onclick = e => { e.currentTarget.remove(); $('#l-all').innerHTML = `<h4 class="ltr">${esc(s.n)}</h4><dl class="lfacts">${s.qs.map(q => `<dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd>`).join('')}</dl>`; };
}
function vTour() {
  const T = LAB;
  if (T.i >= T.ids.length) return vLabEnd();
  const s = STI[T.ids[T.i]], mode = labSet();
  const el = view(`<div class="lab" data-s="micro"><div class="ses-top"><button class="btn sm ghost" id="l-quit">${ic('x')} خروج</button><div class="pr"><i style="width:${pct(T.i, T.ids.length)}%"></i></div><span class="n">${T.i + 1} / ${T.ids.length}</span></div><div class="lwrap">${stageHtml(s)}<div class="card lq" id="lq"></div></div></div>`);
  stageOn(el, s); $('#l-quit').onclick = () => go('#/lab');
  const nx = T.ids[T.i + 1], w = nx && setTimeout(() => { if (gl3()) paintPlate(nx); }, 600); cleanup.push(() => clearTimeout(w)); // get the next specimen ready while they answer
  const A = T.ans[s.id] = T.ans[s.id] || [], box = $('#lq');
  const mark = (ok, pick) => {
    A[T.step] = { ok, pick }; const d = today(); S.days[d] = (S.days[d] || 0) + 1;
    if (A.filter(Boolean).length === s.qs.length) { S.lab = S.lab || {}; S.lab[s.id] = { k: A.filter(a => a.ok).length, n: s.qs.length, t: now() }; }
    save(); paint();
  };
  const next = () => { if (T.step < s.qs.length - 1) { T.step++; paint(); } else { T.i++; T.step = 0; render(); } };
  const paint = () => {
    const q = s.qs[T.step], a = A[T.step], k = s.id + T.step, last = T.step === s.qs.length - 1, o = T.ord[k] = T.ord[k] || shuffle([q[1], ...shuffle(q[2]).slice(0, 3)]);
    box.innerHTML = `<div class="ldots" aria-label="سؤال ${T.step + 1} من ${s.qs.length}">${s.qs.map((x, i) => `<i class="${A[i] ? A[i].ok ? 'ok' : 'bad' : i === T.step ? 'cur' : ''}"></i>`).join('')}</div>
      <p class="qtext">${esc(q[0])}</p>
      ${mode === 'pick' ? `<div class="opts">${o.map((t, i) => `<button class="opt ${a ? t === q[1] ? 'ok' : t === a.pick ? 'bad' : 'dim' : ''}" data-i="${i}" ${a ? 'disabled' : ''}><span class="L">${'ABCD'[i]}</span><span class="tx">${esc(t)}</span></button>`).join('')}</div>`
        : a || T.show === k ? `<div class="model">${esc(q[1])}</div>${a ? '' : `<div class="lacts"><button class="btn" id="l-y" style="color:var(--ok)">${ic('check')} عرفتها</button><button class="btn" id="l-n" style="color:var(--bad)">${ic('x')} معرفتهاش</button></div>`}`
        : `<p class="li-s">قول الإجابة بصوتك كأن الدكتور واقف قدامك.</p><button class="btn pri" id="l-rev">${ic('eye')} شوف الإجابة</button>`}
      ${a ? `<div class="lnext"><b style="color:var(--${a.ok ? 'ok' : 'bad'})">${a.ok ? 'صح!' : 'مش دي، بص على الإجابة'}</b><button class="btn pri" id="l-nx">${last ? T.i === T.ids.length - 1 ? 'خلصت' : 'المحطة الجاية' : 'السؤال اللي بعده'} ${ic('chevL')}</button></div>` : ''}
      ${T.step ? `<details class="lprev"><summary>إجابات المحطة دي لحد دلوقتي</summary><dl class="lfacts">${s.qs.slice(0, T.step).map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl></details>` : ''}`;
    $$('.opt', box).forEach(b => b.onclick = () => mark(o[b.dataset.i] === q[1], o[b.dataset.i]));
    const on = (id, f) => { const b = $(id, box); if (b) b.onclick = f; };
    on('#l-rev', () => { T.show = k; paint(); }); on('#l-y', () => mark(true)); on('#l-n', () => mark(false)); on('#l-nx', next);
  };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || $('.ov')) return; const b = /^[1-4]$/.test(e.key) ? $$('.opt', box)[e.key - 1] : e.key === 'Enter' && !/BUTTON|A|SUMMARY/.test(document.activeElement.tagName) ? $('#l-nx', box) || $('#l-rev', box) : null; if (b) { e.preventDefault(); b.click(); } };
  addEventListener('keydown', key); cleanup.push(() => removeEventListener('keydown', key));
  paint();
}
function vLabEnd() {
  const T = LAB, rows = T.ids.map(id => ({ s: STI[id], a: T.ans[id] || [] })), k = rows.reduce((n, x) => n + x.a.filter(a => a.ok).length, 0), n = rows.reduce((t, x) => t + x.s.qs.length, 0), bad = rows.filter(x => x.a.some(a => !a.ok));
  view(`<div class="lab" data-s="micro"><div class="card lend">${ring(pct(k, n), 'var(--crimson)')}<div><h2>${bad.length ? 'خلصت الجولة' : 'قفلت المعمل! 🎉'}</h2><p class="li-s">جاوبت ${k} من ${n} صح في ${nst(rows.length)}</p></div><span class="sp"></span>${bad.length ? `<button class="btn pri" id="l-ag">${ic('review')} عيد اللي غلطت فيها (${bad.length})</button>` : ''}<a class="btn" href="#/lab">المعمل</a></div>
    ${bad.map(({ s, a }) => `<div class="card lbad"><img src="${s.pics[0]}" alt=""><div><h4 class="ltr">${esc(s.n)}</h4><dl class="lfacts">${s.qs.map((q, i) => a[i] && !a[i].ok ? `<dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd>` : '').join('')}</dl></div></div>`).join('')}</div>`);
  if (bad.length) $('#l-ag').onclick = () => { const ids = bad.map(x => x.s.id); LAB = null; LAB = { ids: shuffle(ids), i: 0, step: 0, ans: {}, ord: {} }; render(); }; else if (n > 8) confetti(60);
}

/* ---------- microscope: real slide photos behind an eyepiece ----------
   Patho and Para practical slides. Answers count in the same bank questions, so mistakes come back in review. */
// Patho: only the slides known to be in the exam. Each has the student's own microscope photo, then the picture in the college file; the answers are the file's own words.
// key = bank question: [name, pictures, facts]. Add a line here when another slide is known.
const SC_PATH = {
  23: ['Squamous cell carcinoma', ['scope_scc', 'pp2_p17_scc_micro'], ['Behavior: Malignant epithelial tumor', 'Site: Skin, mucous membrane, metaplastic squamous epithelium', 'Microscopic: Nests of squamoid cells, keratin pearls, atypia and mitoses']],
  24: ['Basal cell carcinoma', ['scope_bcc', 'pp2_p17_bcc_micro'], ['Behavior: Locally malignant tumor', 'Site: Arises from the basal layer of the skin', 'Microscopic: Nests of basaloid cells, retraction artefact, epidermal connection, peripheral palisading, atypia and mitoses']],
  25: ['Adenocarcinoma, colon', ['scope_adeno', 'pp2_p18_adeno_micro1'], ['Behavior: Malignant epithelial tumor', 'Site: Glands, e.g. GIT', 'Microscopic: Malignant glands (anaplasia)']],
};
const SCP = {
  path: Object.keys(SC_PATH).map(k => { const [n, pics, facts] = SC_PATH[k]; return { id: 'f2p-path-' + k, g: k, n, pics: pics.map(p => `img/${p}.webp`), facts }; }),
  para: [], // waits for the college's Para practical file
};
const SCN = { path: 'Pathology', para: 'Parasitology' };
// which subjects have lab stations here. Para waits for the college's own specimens: set to 1 once SCP.para is filled
const READY = { micro: 1, para: 0, path: 1 }, SOON = Object.keys(READY).filter(k => !READY[k]);
let SC = null;

function scStart(s, list) {
  if (!list) { // patho: one random slide of every diagnosis · para: every specimen
    const by = {}; shuffle(SCP[s]).forEach(x => { by[s === 'path' ? x.g : x.id] = by[s === 'path' ? x.g : x.id] || x; }); list = Object.values(by);
  }
  SC = { s, L: shuffle(list), i: 0, ans: [] }; go('#/scope/run');
}
/* at the microscope: it stands on the bench, you lean in to the eyepiece, then the slide fills the round field. Drag moves the slide, the two buttons turn the lens.
   img/mic: far = the whole microscope, near = the eyepieces from the same spot, four times closer (drawn with tools/micro3d.js).
   MIC_E: the lens you can see in "far" (its middle, and its right and up directions, measured from "near"), in picture widths from the middle, y up */
const MIC_E = { e: [-0.10854, 0.35946], a: [0.018888, 0.005883], b: [0.005883, 0.017271] };
const MICP = {}, nap = ms => new Promise(f => setTimeout(f, ms));
const micGet = u => MICP[u] = MICP[u] || (async () => { for (let n = 0; ; n++) { const i = new Image(); i.src = u + (n ? '?r=' + n : ''); try { await Promise.race([i.decode(), nap(5000).then(() => { throw 0; })]); return window.createImageBitmap ? await createImageBitmap(i) : i; } catch (x) { if (n > 2) { delete MICP[u]; return null; } } } })(); // a stuck download is asked for again
const micPre = () => ['img/mic/far.webp', 'img/mic/near.webp', ...SCP.path.map(x => x.pics[0])].map(micGet);
/* one frame of the move: k 0 = standing, 1 = eye on the lens */
function micDraw(cx, k, far, near, photo) {
  const N = cx.canvas.width, { e, a, b } = MIC_E, ss = (p, q, x) => { x = Math.max(0, Math.min(1, (x - p) / (q - p))); return x * x * (3 - 2 * x); }, t = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const det = a[0] * b[1] - b[0] * a[1], S = .44 / Math.sqrt(det), L = [b[1], -b[0], -a[1], a[0]].map(v => v * .44 / det / S), z = Math.exp(t * Math.log(S)), m = ss(.45, 1, t), A = [1, 0, 0, 1].map((v, i) => z * (v + (L[i] - v) * m)), g = (1 / z - 1 / S) / (1 - 1 / S) * z; // the tilted lens turns into a full circle on the way
  const X = N * (.5 + e[0] * g), Y = N * (.5 - e[1] * g); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.fillStyle = '#050505'; cx.fillRect(0, 0, N, N);
  cx.setTransform(N * A[0], -N * A[2], -N * A[1], N * A[3], X, Y); if (far) cx.drawImage(far, -.5 - e[0], -.5 + e[1], 1, 1); if (near && z > 1.05) { cx.globalAlpha = ss(1.05, 1.9, z); cx.drawImage(near, -.125 - .1023 - e[0], -.125 - .3522 + e[1], .25, .25); }
  if (t > .7) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = ss(.72, .98, t); cx.fillRect(0, 0, N, N); }
  if (photo && t > .3) { const px = v => [N * (A[0] * v[0] + A[1] * v[1]), -N * (A[2] * v[0] + A[3] * v[1])], [ax, ay] = px(a), [bx, by] = px(b); cx.setTransform(ax, ay, -bx, -by, X, Y); cx.globalAlpha = ss(.3, .66, t); cx.save(); cx.beginPath(); cx.arc(0, 0, 1, 0, 7); cx.clip(); cx.drawImage(photo, -1.4, -1.4, 2.8, 2.8); cx.restore(); }
  cx.globalAlpha = 1;
}
function eyepiece(el, x, ready) {
  const box = $('.mic', el), f = $('.mic-f', el), im = $('.mic-f img', el), lean = $('#m-lean', el), cv = $('.mic canvas', el), cx = cv.getContext('2d', { alpha: false }), calm = CALM(), t0 = performance.now();
  let k = calm ? 1 : 0, to = k, raf = 0, last = 0, told = false, open = false, z = 1, tx = 0, ty = 0, px = 0, py = 0, pz = 1, gone = false, auto = 0, late = 0, B = [];
  const lim = () => { const R = f.clientWidth * (.7 * z - .5), d = Math.hypot(tx, ty); if (d > R) { tx *= R / d; ty *= R / d; } }; // never past the edge of the photo
  const put = () => { im.style.transform = `translate(-50%,-50%) translate(${px}px,${py}px) scale(${pz})`; };
  const start = () => { if (!told) { told = true; if (ready) ready(); } };
  const inside = () => { const inn = to === 1 && k === 1 && open; box.classList.toggle('in', inn); lean.innerHTML = to ? `${ic('eye')} ارفع راسك` : `${ic('eye')} بص في العدسة`; $$('[data-z]', el).forEach(b => b.disabled = !to); if (inn) start(); };
  const loop = t => { raf = 0; const dt = last ? Math.min(100, t - last) : 16; last = t; let more = false;
    if (k !== to) { k = to > k ? Math.min(1, k + dt / 1500) : Math.max(0, k - dt / 1100); more = true; micDraw(cx, k, ...B); if (k === to) inside(); }
    const c = Math.min(1, dt / 70), dx = tx - px, dy = ty - py; if (Math.abs(dx) + Math.abs(dy) > .2) { px += dx * c; py += dy * c; more = true; put(); } else if (px !== tx || py !== ty) { px = tx; py = ty; put(); }
    if (more) kick(); else last = 0; };
  function kick() { if (!raf && !gone) raf = requestAnimationFrame(loop); }
  const go1 = v => { clearTimeout(auto); to = v; inside(); kick(); };
  const size = () => { const n = Math.min(900, Math.round(box.clientWidth * Math.min(2, devicePixelRatio || 1))); if (n && cv.width !== n) { cv.width = cv.height = n; micDraw(cx, k, ...B); } };
  // lean in by itself once everything is ready, never onto a half-loaded slide; a very slow connection is not waited for longer than 8 s
  lean.disabled = true; lean.hidden = calm; box.classList.add('wait');
  const [far, near] = ['far', 'near'].map(n => micGet(`img/mic/${n}.webp`)), photo = micGet(x.pics[0]);
  far.then(v => { if (gone) return; B[0] = v; micDraw(cx, k, ...B); });
  Promise.race([Promise.all([far, near, photo, photo.then(() => im.decode()).catch(() => {})]), nap(8000)]).then(v => { if (gone) return; if (v) B = v.slice(0, 3); open = true; lean.disabled = false; box.classList.remove('wait'); micDraw(cx, k, ...B); inside(); if (calm) return;
    const w = Math.max(150, 700 - (performance.now() - t0)); auto = setTimeout(() => go1(1), w); late = setTimeout(start, w + 3000); }); // the clock starts even if they never lean in
  lean.onclick = () => go1(to ? 0 : 1);
  $$('[data-z]', el).forEach(b => b.onclick = () => { const n = +b.dataset.z; if (n === z) return; $$('[data-z]', el).forEach(o => o.classList.toggle('on', o === b)); f.classList.remove('turn'); void f.offsetWidth; f.classList.add('turn'); setTimeout(() => { tx *= n / z; ty *= n / z; z = pz = n; lim(); px = tx; py = ty; put(); }, calm ? 0 : 210); });
  let p = null;
  box.onpointerdown = e => { if (!to) return; try { box.setPointerCapture(e.pointerId); } catch (q) {} p = [e.clientX, e.clientY]; };
  box.onpointermove = e => { if (!p) return; tx += e.clientX - p[0]; ty += e.clientY - p[1]; p = [e.clientX, e.clientY]; lim(); kick(); };
  box.onpointerup = box.onpointercancel = () => { p = null; }; box.onclick = () => { if (!to && open) go1(1); };
  box.onkeydown = e => { const m = { ArrowLeft: [26, 0], ArrowRight: [-26, 0], ArrowUp: [0, 26], ArrowDown: [0, -26] }[e.key]; if (!m || !to) return; e.preventDefault(); tx += m[0]; ty += m[1]; lim(); kick(); };
  const ro = new ResizeObserver(() => { size(); lim(); kick(); }); ro.observe(box); cleanup.push(() => { gone = true; ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(auto); clearTimeout(late); }); size(); inside(); put();
}
// everything the microscope needs is fetched quietly once the site is open, so no slide starts by loading
addEventListener('load', () => setTimeout(() => { const c = navigator.connection; if (!(c && c.saveData)) micPre(); }, 1200));
const eyeHtml = x => `<div class="card lstage"><div class="mic" tabindex="0" role="group" aria-label="المايكروسكوب، حرّك السلايد بالأسهم"><canvas width="640" height="640"></canvas><div class="mic-v"><div class="mic-f"><img src="${x.pics[0]}" alt="السلايد من العدسة" decoding="async" draggable="false"></div></div></div>
      <div class="ltools"><button data-z="1" class="on">العدسة الصغرى</button><button data-z="2">العدسة الكبرى</button><button id="m-lean" style="margin-inline-start:auto"></button></div></div>`;
function vScope(r) {
  micPre();
  if (SOON.includes('para') && SOON.includes('path')) return void view(`<div class="ph"><div><span class="eyebrow">Microscope</span><h1>المايكروسكوب</h1><p>هيتفتح لما نعرف إيه اللي هييجي في البارا والباثو.</p></div></div><div class="grid g2">${['path', 'para'].map(s => `<div class="card sc-card" data-s="${s}"><div class="row" style="gap:12px">${emb(s)}<h3 style="flex:1">${SCN[s]}</h3><i class="soon">قريباً</i></div></div>`).join('')}</div><a class="btn pri" style="margin-top:16px" href="#/lab">${ic('eye')} أطباق المايكرو 3D</a>`);
  if (r.p[0] === 'run') return SC ? vScRun() : go('#/scope');
  const card = s => { if (!READY[s]) return `<div class="card sc-card" data-s="${s}"><div class="row" style="gap:12px">${emb(s)}<div style="flex:1;min-width:0"><h3>${SCN[s]}</h3><p class="li-s">3 محطات في الامتحان، هتتفتح لما ينزل ملف العملي</p></div><i class="soon">قريباً</i></div></div>`; const a = agg(SCP[s].map(x => x.id)), bad = SCP[s].filter(x => ['bad', 'g'].includes(st(x.id))), n = s === 'path' ? new Set(SCP[s].map(x => x.g)).size : SCP[s].length; return `<div class="card sc-card" data-s="${s}"><div class="row" style="gap:12px">${emb(s)}<div style="flex:1;min-width:0"><h3>${SCN[s]}</h3><p class="li-s">${s === 'path' ? `${n} سلايدات نزلت، والباقي قريباً` : `${n} عينة بتيجي تحت المايكروسكوب`}</p></div></div>
    <div class="sc-pics">${shuffle(SCP[s]).slice(0, 3).map(x => `<img src="${x.pics[0]}" alt="" loading="lazy">`).join('')}</div>${stack(a)}<small class="li-s">حليت ${a.done} من ${a.n}</small>
    <div class="lacts"><button class="btn pri" data-sc="${s}">${ic('play')} ابدأ · ${n} ${n <= 10 ? 'سلايدات' : 'سلايد'}</button>${bad.length ? `<button class="btn" data-scb="${s}">${ic('mist')} الغلط (${bad.length})</button>` : ''}</div></div>`; };
  const el = view(`<div class="ph"><div><span class="eyebrow">Microscope</span><h1>المايكروسكوب</h1><p>السلايدات اللي نزلت لحد دلوقتي، متصورة من المايكروسكوب نفسه ومعاها صورة الملف. اكتب إجابتك زي الامتحان، وبعدين قارنها بإجابة الملف. اسحب السلايد وغيّر العدسة زي المعمل.</p></div></div>
    <div class="grid g2">${card('path')}${card('para')}</div>`);
  $$('[data-sc]', el).forEach(b => b.onclick = () => scStart(b.dataset.sc)); $$('[data-scb]', el).forEach(b => b.onclick = () => scStart(b.dataset.scb, SCP[b.dataset.scb].filter(x => ['bad', 'g'].includes(st(x.id)))));
}
function vScRun() { // written, like the exam: answer, see the file's answer, mark yourself
  const T = SC; if (T.i >= T.L.length) return vScEnd();
  const x = T.L[T.i], qs = [{ q: T.s === 'path' ? 'What is the diagnosis?' : 'Identify this specimen.', a: x.n }, ...osMore(x.facts)], me = qs.map(() => '');
  const el = view(`<div class="lab" data-s="${T.s}"><div class="ses-top"><button class="btn sm ghost" id="e-quit">${ic('x')} خروج</button><div class="pr"><i style="width:${pct(T.i, T.L.length)}%"></i></div><span class="n">${T.i + 1} / ${T.L.length}</span></div>
    <div class="lwrap">${eyeHtml(x)}
    <div class="card lq" id="lq"></div></div></div>`);
  eyepiece(el, x); const box = $('#lq'); $('#e-quit').onclick = () => go('#/scope');
  let open = false;
  const mark = r => { T.ans[T.i] = { ok: r === 'ok' }; record(x.id, r, ''); T.i++; render(); };
  const paint = () => {
    box.innerHTML = `${qs.map((q, i) => `<label class="osq"><span class="qtext">${i + 1}. ${esc(q.q)}</span>${open ? `${me[i].trim() ? `<p class="sc-me" dir="ltr">You: ${esc(me[i])}</p>` : ''}<div class="model" dir="ltr">${esc(q.a)}</div>` : `<textarea class="wrin" data-q="${i}" dir="ltr" rows="2" placeholder="Write your answer…">${esc(me[i])}</textarea>`}</label>`).join('')}
      ${open && x.pics[1] ? `<div class="sc-file"><small>صورتها في ملف العملي</small><img src="${x.pics[1]}" alt="صورة الملف"></div>` : ''}${open ? `<p class="li-s" style="margin-top:14px">قارن إجابتك وقيّم نفسك:</p><div class="lacts">${[['ok', 'ok', 'عرفتها'], ['g', 'guess', 'عرفت جزء'], ['bad', 'bad', 'غلط']].map(([v, c, t]) => `<button class="btn" data-g="${v}" style="color:var(--${c})">${t}</button>`).join('')}</div>` : `<button class="btn pri" id="l-rev" style="margin-top:14px">${ic('eye')} شوف الإجابة</button>`}`;
    $$('[data-q]', box).forEach(t => t.oninput = () => { me[t.dataset.q] = t.value; }); $$('[data-g]', box).forEach(b => b.onclick = () => mark(b.dataset.g)); $$('.sc-file img', box).forEach(i => i.onclick = () => lightbox(i.src));
    const b = $('#l-rev', box); if (b) b.onclick = () => { open = true; paint(); };
  };
  paint();
}
function vScEnd() {
  const T = SC, k = T.ans.filter(a => a && a.ok).length, bad = T.L.filter((x, i) => !T.ans[i].ok);
  view(`<div class="lab" data-s="${T.s}"><div class="card lend">${ring(pct(k, T.L.length), 'var(--crimson)')}<div><h2>${bad.length ? 'خلصت السلايدات' : 'كلهم صح! 🎉'}</h2><p class="li-s">عرفت ${k} من ${T.L.length}</p></div><span class="sp"></span>${bad.length ? `<button class="btn pri" id="l-ag">${ic('review')} عيد الغلط (${bad.length})</button>` : ''}<a class="btn" href="#/scope">المايكروسكوب</a></div>
    ${bad.map(x => `<div class="card lbad"><img src="${x.pics[0]}" alt=""><div><h4 class="ltr">${esc(x.n)}</h4><ul class="sc-f">${x.facts.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div></div>`).join('')}</div>`);
  if (bad.length) $('#l-ag').onclick = () => { SC = { s: T.s, L: shuffle(bad), i: 0, ans: [] }; render(); }; else if (k > 5) confetti(60);
}

/* ---------- the practical exam: the college's official structure (Sunday 10 January 2027) ----------
   Lab stations: 11 in 20 minutes, written, two questions each, then "Shift!" and no going back.
   Electronic stations: 31 in 60 minutes, choices plus three Pharma essays. */
const FMT = { path: { lab: [4, 5], mcq: [7, 7] }, phar: { mcq: [6, 7.5], ess: [3, 6] }, micro: { lab: [4, 6], mcq: [8, 7.5] }, para: { lab: [3, 6], mcq: [7, 7.5] } }; // [number, marks]
const EL_S = 3600 / 31; // seconds per electronic station
const osT = () => Math.max(30, Math.min(300, +S.set.osT || 105)); // one station; the student sets it, 1:45 to start with
/* the second question of a microscope station: taken from the lines of the model answer in the bank */
const OQ = [[/^Behavior/, 'What is the behavior of this tumor?'], [/^Site/, 'What is its site?'], [/^Microscopic/, 'Describe the microscopic picture.'], [/^Gross picture/, 'Describe the gross picture.'], [/^Tumor behavior/, 'What are the behavior and origin of this tumor?'], [/^Type: /, 'What type of inflammation is this?'],
  [/^Infective Stage/, 'What is the infective stage?'], [/^Diagnostic Stage/, 'What is the diagnostic stage?'], [/^(MOI|Mode of Infection)/i, 'What is the mode of infection?'], [/^Habitat/, 'What is its habitat?'], [/^(D\.H\.|Definitive Host)/, 'What is the definitive host?'], [/^Medical importance/, 'What is its medical importance?']];
const osMore = ma => ma.flatMap(m => { const k = OQ.find(x => x[0].test(m)); return k ? [{ q: k[1], a: m.replace(/^[^:]+: /, '') }] : []; });
const OM = [ // Parasitology: [question, answer, wrong choices]
  ['What is the first intermediate host of Heterophyes heterophyes?', 'Pirenella conica snail', ['Bulinus truncatus snail', 'Biomphalaria alexandrina snail', 'Lymnaea cailliaudi snail']],
  ['What is the second intermediate host of Heterophyes heterophyes?', 'Boury and bolty fish', ['Pirenella conica snail', 'Rat flea larva', 'Dog flea larva']],
  ['What is the infective stage of Heterophyes heterophyes?', 'Encysted metacercaria', ['Mature egg', 'Cysticercoid larva', 'Mature quadri-nucleated cyst']],
  ['What is the diagnostic stage of Heterophyes heterophyes?', 'Mature egg in stool', ['Encysted metacercaria in fish', 'Gravid segment in stool', 'Trophozoite in stool']],
  ['How does man get infected with Heterophyes heterophyes?', 'Eating raw or undercooked fish', ['Swallowing an infected rat flea', 'Direct contact with a patient', 'Sexual transmission']],
  ['Which snail is the intermediate host of Schistosoma haematobium?', 'Bulinus truncatus', ['Biomphalaria alexandrina', 'Lymnaea cailliaudi', 'Pirenella conica']],
  ['Which snail is the intermediate host of Schistosoma mansoni?', 'Biomphalaria alexandrina', ['Bulinus truncatus', 'Lymnaea cailliaudi', 'Pirenella conica']],
  ['Which snail is the intermediate host of Fasciola gigantica?', 'Lymnaea cailliaudi', ['Bulinus truncatus', 'Biomphalaria alexandrina', 'Pirenella conica']],
  ['Which tapeworm can infect man by autoinfection?', 'Hymenolepis nana', ['Hymenolepis diminuta', 'Dipylidium caninum']],
  ['What is the intermediate host of Hymenolepis diminuta?', 'Rat flea larva', ['Dog flea larva', 'Boury and bolty fish', 'It has no intermediate host']],
  ['What is the intermediate host of Dipylidium caninum?', 'Dog and cat flea larvae', ['Boury and bolty fish', 'Pirenella conica snail', 'It has no intermediate host']],
  ['What is the infective stage of Dipylidium caninum?', 'Cysticercoid larva', ['Mature egg', 'Encysted metacercaria', 'Gravid segment']],
  ['What is the diagnostic stage of Dipylidium caninum?', 'Egg packets and gravid segments in stool', ['Un-embryonated eggs in stool', 'Encysted metacercaria', 'Cyst and trophozoite in stool']],
  ['What is the definitive host of Ascaris lumbricoides?', 'Man only', ['Dogs and cats', 'Rats and mice', 'Fish-eating animals']],
  ['What is the infective stage of Ascaris lumbricoides?', 'Mature egg containing the 2nd-stage rhabditiform larva', ['Un-embryonated egg', 'Cysticercoid larva', 'Encysted metacercaria']],
  ['What is the diagnostic stage of Ascaris lumbricoides?', 'Un-embryonated eggs in stool', ['Egg packets in stool', 'Trophozoite in stool', 'Gravid segments in stool']],
  ['What is the infective stage of Giardia lamblia?', 'Mature quadri-nucleated cyst', ['Trophozoite', 'Mature egg', 'Cysticercoid larva']],
  ['What is the main habitat of Giardia lamblia?', 'Small intestine (duodenum)', ['Female lower genital tract', 'Upper layers of the epidermis', 'Hair follicles']],
  ['What is the infective stage of Trichomonas vaginalis?', 'Trophozoite', ['Mature quadri-nucleated cyst', 'Mature egg', 'Cysticercoid larva']],
  ['How is Trichomonas vaginalis transmitted?', 'Sexual or vertical transmission', ['Ingestion of mature cysts', 'Flea bite', 'Eating raw fish']],
  ['Which mosquito transmits human malaria?', 'Anopheles', ['Culex', 'Aedes']],
  ['Which mosquito transmits yellow fever and dengue fever?', 'Aedes', ['Culex', 'Anopheles']],
  ['Which mosquito transmits Rift Valley fever virus?', 'Culex', ['Anopheles', 'Aedes']],
  ['Which adult mosquito rests at a 45° angle to the surface?', 'Anopheles', ['Culex', 'Aedes']],
  ['Which adult mosquito is striped black and white?', 'Aedes', ['Culex', 'Anopheles']],
  ['Which mosquito has a wing spotted along its upper margin?', 'Anopheles', ['Culex']],
  ['Which mosquito larva has no siphon and lies parallel to the water surface?', 'Anopheles', ['Culex', 'Aedes']],
  ['Which mosquito larva has a long narrow breathing siphon?', 'Culex', ['Aedes', 'Anopheles']],
  ['Which mosquito larva has a short stout siphon?', 'Aedes', ['Culex', 'Anopheles']],
  ['Which mosquito lays its eggs clustered in a raft?', 'Culex', ['Aedes', 'Anopheles']],
  ['Which mosquito egg is boat-shaped with lateral air floats?', 'Anopheles', ['Culex', 'Aedes']],
  ['Which flea has both genal and pronotal combs?', 'Ctenocephalides', ['Pulex irritans', 'Xenopsylla cheopis']],
  ['Which structure tells you a flea is male?', 'Coiled aedeagus', ['Spermatheca', 'Genal comb', 'Pronotal comb']],
  ['Which diseases are transmitted by lice (Pediculus)?', 'Epidemic typhus, trench fever and epidemic relapsing fever', ['Plague, murine typhus and Salmonella', 'Yellow fever and dengue fever', 'Malaria and Wuchereria bancrofti']],
  ['Which diseases are transmitted by fleas?', 'Plague, murine typhus and Salmonella', ['Epidemic typhus and trench fever', 'Yellow fever and dengue fever', 'Malaria and Wuchereria bancrofti']],
  ['What does the posterior end of a female Pediculus look like?', 'Notched (bilobed)', ['Pointed, with an aedeagus', 'Ends in a breathing siphon']],
  ['What does the posterior end of a male bed bug look like?', 'Pointed', ['Rounded', 'Notched (bilobed)']],
  ['What causes scabies?', 'Sarcoptes scabiei', ['Demodex folliculorum', 'House dust mite', 'Cimex lectularius']],
  ['Who mostly gets crusted (Norwegian) scabies?', 'Immunocompromised people', ['People with bronchial asthma', 'People with allergic rhinitis']],
  ['Which mite is linked to bronchial asthma and allergic rhinitis?', 'House dust mite', ['Sarcoptes scabiei', 'Demodex folliculorum']],
  ['Where does Demodex folliculorum live?', 'Hair follicles and naso-labial folds', ['Interdigital webs', 'Mattresses', 'Small intestine']],
];
const OT = [ // Pathology
  ['What are the predominant cells in acute suppurative inflammation?', 'Neutrophils', ['Eosinophils', 'Lymphocytes', 'Epithelioid cells']],
  ['Which acute suppurative inflammation is diffuse?', 'Cellulitis', ['Abscess', 'Furuncle', 'Carbuncle']],
  ['Localized suppurative inflammation around a hair follicle is called:', 'Furuncle (boil)', ['Carbuncle', 'Cellulitis', 'Pyogenic membrane']],
  ['A pus-filled cavity surrounded by a pyogenic membrane is:', 'Abscess', ['Cellulitis', 'Granuloma', 'Granulation tissue']],
  ['Which granuloma is caseating?', 'TB granuloma', ['Sarcoidosis', 'Bilharzial granuloma']],
  ['Asteroid and Schaumann bodies are seen in:', 'Sarcoidosis', ['TB granuloma', 'Bilharzial granuloma', 'Abscess']],
  ['Which granuloma is non-infective and of unknown etiology?', 'Sarcoidosis', ['TB granuloma', 'Bilharzial granuloma']],
  ['Which cells are typical of a TB granuloma?', 'Langhans giant cells', ['Strap cells', 'Tadpole cells', 'Squamoid cells']],
  ['What are the components of granulation tissue?', 'New blood vessels, fibroblasts and inflammatory cells', ['Epithelioid cells, giant cells and caseation', 'Nests of squamoid cells and keratin pearls', 'Smooth muscle fibers and collagen']],
  ['How does granulation tissue look grossly?', 'Red, moist and granular', ['Pale yellow and greasy', 'Grayish-white and whorly', 'White-pink and cauliflower-like']],
  ['Cloudy swelling is due to accumulation of:', 'Water', ['Fat', 'Hyaline protein', 'Mucus']],
  ['Clear vacuoles in the cytoplasm of liver cells in fatty change are due to:', 'Fat', ['Water', 'Hyaline protein', 'Mucus']],
  ['Homogeneous pink structureless material in the splenic capsule is:', 'Hyaline change', ['Fatty change', 'Cloudy swelling', 'Caseation']],
  ['Which of these is irreversible cell injury?', 'Apoptosis', ['Cloudy swelling', 'Fatty change']],
  ['What is the gross picture of cloudy swelling?', 'Enlarged, heavier and pale', ['Shrunken, lighter and dark', 'Red, moist and granular', 'Whorly cut section']],
  ['Metaplasia is:', 'Transformation of one differentiated cell type to another', ['Increase in the number of cells', 'Increase in the size of cells', 'Loss of differentiation']],
  ['What is the epithelial change in Barrett’s esophagus?', 'Squamous to intestinal epithelium', ['Transitional to squamous epithelium', 'Columnar to squamous epithelium', 'Squamous to transitional epithelium']],
  ['What is the epithelial change in squamous metaplasia of the urinary bladder?', 'Transitional to squamous epithelium', ['Squamous to intestinal epithelium', 'Mucus-secreting columnar to squamous', 'Squamous to transitional epithelium']],
  ['What is the epithelial change in squamous metaplasia of the bronchi?', 'Mucus-secreting columnar to squamous', ['Transitional to squamous epithelium', 'Squamous to intestinal epithelium', 'Squamous to columnar epithelium']],
  ['What is the benign tumor of mature fat cells?', 'Lipoma', ['Leiomyoma', 'Adenoma', 'Squamous cell papilloma']],
  ['What is the benign tumor of glandular epithelium?', 'Adenoma', ['Adenocarcinoma', 'Squamous cell papilloma', 'Lipoma']],
  ['What is the benign tumor of smooth muscle?', 'Leiomyoma', ['Leiomyosarcoma', 'Lipoma', 'Rhabdomyosarcoma']],
  ['What is the malignant tumor of smooth muscle?', 'Leiomyosarcoma', ['Leiomyoma', 'Rhabdomyosarcoma', 'Fibrosarcoma']],
  ['What is the malignant tumor of skeletal muscle?', 'Rhabdomyosarcoma', ['Leiomyosarcoma', 'Fibrosarcoma', 'Leiomyoma']],
  ['What is the malignant tumor of glandular epithelium?', 'Adenocarcinoma', ['Adenoma', 'Squamous cell carcinoma', 'Basal cell carcinoma']],
  ['Which tumor is locally malignant?', 'Basal cell carcinoma', ['Squamous cell carcinoma', 'Adenocarcinoma', 'Fibrosarcoma']],
  ['Keratin pearls are seen in:', 'Squamous cell carcinoma', ['Basal cell carcinoma', 'Adenocarcinoma', 'Leiomyosarcoma']],
  ['Peripheral palisading and retraction artefact are seen in:', 'Basal cell carcinoma', ['Squamous cell carcinoma', 'Adenocarcinoma', 'Fibrosarcoma']],
  ['A rodent ulcer with rolled-in, inverted edges is:', 'Basal cell carcinoma', ['Squamous cell carcinoma', 'Adenocarcinoma', 'Squamous cell papilloma']],
  ['The herringbone pattern is seen in:', 'Fibrosarcoma', ['Leiomyosarcoma', 'Rhabdomyosarcoma', 'Leiomyoma']],
  ['A pseudocapsulated tumor with a whorly cut section is:', 'Leiomyoma', ['Lipoma', 'Adenoma', 'Squamous cell papilloma']],
  ['Strap, tadpole and tennis racket cells are seen in:', 'Rhabdomyosarcoma', ['Leiomyosarcoma', 'Fibrosarcoma', 'Adenocarcinoma']],
  ['A white-pink cauliflower-like growth with a fibrovascular core covered by benign squamous epithelium is:', 'Squamous cell papilloma', ['Squamous cell carcinoma', 'Adenoma', 'Lipoma']],
];
const OH = [ // Pharmacology, from the practical answers in the bank
  ['Which tablet resists gastric acid and releases the drug in the intestine?', 'Enteric-coated', ['Sugar-coated', 'Effervescent', 'Chewable']],
  ['Which tablet is dissolved in water first?', 'Effervescent', ['Enteric-coated', 'Sublingual', 'Sustained-release']],
  ['Failure of which tablet causes dose dumping and toxicity?', 'Sustained-release', ['Conventional', 'Sugar-coated', 'Lozenges']],
  ['Which topical form suits oozing lesions?', 'Cream', ['Ointment', 'Talc powder', 'Suppository']],
  ['Which topical form is greasy and used for dry lesions?', 'Ointment', ['Cream', 'Gel', 'Spirit']],
  ['Which liquid form has undissolved solid particles and must be shaken before use?', 'Suspension', ['Syrup', 'Solution', 'Tincture']],
  ['A drug extracted with alcohol is called:', 'Tincture', ['Emulsion', 'Decoction', 'Syrup']],
  ['“Acetylsalicylic acid” is which name of aspirin?', 'Chemical name', ['Generic name', 'Trade name']],
  ['Which of these is a controlled substance?', 'Morphine', ['Antacids', 'Laxatives', 'Antihistaminics']],
  ['Washing of the stomach is called:', 'Gastric lavage', ['Gastric gavage', 'Enema', 'IV infusion']],
  ['Which route is the fastest and most certain?', 'Intravenous (IV)', ['Intramuscular (IM)', 'Subcutaneous (SC)', 'Oral']],
  ['Which route is used to diagnose allergy and give vaccines?', 'Intradermal (ID)', ['Intravenous (IV)', 'Rectal', 'Sublingual']],
  ['Insulin and heparin are given in small volumes, with possible self-injection, by which route?', 'Subcutaneous (SC)', ['Intradermal (ID)', 'Rectal', 'Sublingual']],
  ['Which route should be avoided in patients on anticoagulants because of hematoma?', 'Intramuscular (IM)', ['Oral', 'Sublingual', 'Inhalation']],
  ['Which part of the prescription is “Rx”?', 'Superscription', ['Inscription', 'Subscription', 'Transcription']],
  ['Which part of the prescription has the full drug name, concentration and dosage form?', 'Inscription', ['Superscription', 'Subscription', 'Refill']],
  ['Which part of the prescription gives directions to the pharmacist?', 'Subscription', ['Transcription', 'Superscription', 'Inscription']],
  ['How is the dose written in a narcotic prescription?', 'In both numbers and letters', ['In numbers only', 'In letters only']],
  ['Order: 2.5 mg morphine IV. The vial has 10 mg in 1 ml. What volume do you give?', '0.25 ml', ['0.5 ml', '2.5 ml', '4 ml']],
  ['Order: IV saline 100 ml/hr with a 15 gtt/ml set. How many drops per minute?', '25 drops/min', ['15 drops/min', '30 drops/min', '100 drops/min']],
  ['The therapeutic index equals:', 'LD50 / ED50', ['ED50 / LD50', 'LD1 / ED99', 'ED99 / LD1']],
  ['The safety index equals:', 'LD1 / ED99', ['LD50 / ED50', 'ED50 / LD50', 'ED99 / LD1']],
  ['Which curve is used for all-or-none responses in a population?', 'Quantal dose-response curve', ['Graded dose-response curve']],
  ['What does a competitive antagonist do to the agonist’s dose-response curve?', 'Parallel shift to the right', ['Downward shift', 'Shift to the left', 'No change']],
  ['What does a non-competitive antagonist do to Emax?', 'Decreases it', ['Increases it', 'Keeps it constant']],
  ['Which drug is a partial agonist?', 'Pindolol', ['Atropine', 'Acetylcholine', 'Picrotoxin']],
  ['A stimulatory unknown still contracts the jejunum after atropine. What is it?', 'Barium chloride', ['Acetylcholine', 'Papaverine', 'Phenylephrine']],
  ['The inhibition caused by an unknown on the jejunum is blocked by phentolamine. What is it?', 'Phenylephrine', ['Isoprenaline', 'Papaverine', 'Barium chloride']],
  ['The inhibition caused by an unknown on the jejunum is blocked by propranolol. What is it?', 'Isoprenaline', ['Phenylephrine', 'Papaverine', 'Barium chloride']],
  ['An unknown still inhibits the jejunum after both phentolamine and propranolol. What is it?', 'Papaverine', ['Adrenaline', 'Phenylephrine', 'Isoprenaline']],
  ['Which physiological solution keeps the isolated rabbit jejunum viable?', 'Tyrode solution', ['D5W', 'Normal saline', 'Distilled water']],
];
const OP = [ // Pathology photos from the college file: [photo, question, answer, wrong choices]
  ['p02_abscess', 'This localized swelling is a pus-filled cavity with a pyogenic membrane. What is it?', 'Abscess', ['Cellulitis', 'Granulation tissue', 'Lipoma']], ['p03_furuncle', 'This small abscess started in a hair follicle. What is it?', 'Furuncle (boil)', ['Carbuncle', 'Cellulitis', 'Squamous cell papilloma']],
  ['p03_carbuncle', 'These deep abscesses open onto the skin by multiple sinuses. What is it?', 'Carbuncle', ['Furuncle (boil)', 'Cellulitis', 'Lipoma']], ['p04_cellulitis', 'This suppurative inflammation is diffuse, not localized. What is it?', 'Cellulitis', ['Abscess', 'Furuncle (boil)', 'Carbuncle']],
  ['p06_tb_1', 'This lesion has central caseating necrosis. What is the diagnosis?', 'TB granuloma', ['Bilharzial granuloma', 'Granulation tissue', 'Leiomyoma']], ['p07_bilharzial', 'This granuloma formed around parasitic ova. What is the diagnosis?', 'Bilharzial granuloma', ['TB granuloma', 'Sarcoidosis', 'Granulation tissue']],
  ['p07_sarcoidosis', 'This non-caseating granuloma has no known cause. What is the diagnosis?', 'Sarcoidosis', ['Bilharzial granuloma', 'Granulation tissue', 'Adenocarcinoma']], ['p08_gran_gross', 'This wound bed is red, moist and granular. What is it?', 'Granulation tissue', ['TB granuloma', 'Cellulitis', 'Abscess']],
  ['p08_cloudy_gross', 'This kidney is enlarged, heavier and pale. What is the lesion?', 'Cloudy swelling', ['Fatty change', 'Hyaline change', 'Renal hypertrophy']], ['p09_fatty_gross', 'What is the lesion in this liver?', 'Fatty change', ['Cloudy swelling', 'Hyaline change', 'Caseation']],
  ['p10_hyalinosis_capsule', 'What is the change in this splenic capsule?', 'Hyaline change', ['Fatty change', 'Cloudy swelling', 'Caseation']], ['p10_renal_hypertrophy', 'What growth disturbance does the larger kidney show?', 'Hypertrophy', ['Metaplasia', 'Hyalinosis', 'Fatty change']],
  ['p10_endometrial_hyperplasia', 'What growth disturbance does this endometrium show?', 'Hyperplasia', ['Metaplasia', 'Hypertrophy']], ['p11_bronchi_metaplasia', 'What growth disturbance does this bronchial wall show?', 'Squamous metaplasia', ['Hypertrophy', 'Squamous cell carcinoma', 'Hyperplasia']],
  ['p11_bladder_metaplasia', 'What is the epithelial change in this urinary bladder?', 'Transitional to squamous', ['Squamous to intestinal', 'Mucus-secreting columnar to squamous']], ['p12_papilloma_gross', 'What is the diagnosis of this benign growth?', 'Squamous cell papilloma', ['Lipoma', 'Furuncle (boil)', 'Leiomyoma']],
  ['p13_lipoma_gross', 'What is the diagnosis?', 'Lipoma', ['Leiomyoma', 'Adenoma', 'Rhabdomyosarcoma']], ['p15_f5_leiomyoma_jar', 'This jar holds a uterus. What is the diagnosis?', 'Leiomyoma', ['Lipoma', 'Adenocarcinoma', 'Fibrosarcoma']],
  ['p17_bcc_gross', 'What is the diagnosis of this locally malignant tumor?', 'Basal cell carcinoma', ['Squamous cell carcinoma', 'Adenocarcinoma', 'Fibrosarcoma']], ['p17_scc_one', 'This malignant ulcer has everted edges. What is the diagnosis?', 'Squamous cell carcinoma', ['Basal cell carcinoma', 'Adenocarcinoma', 'Cellulitis']],
  ['p18_adeno_fungating', 'What is the diagnosis of this malignant colon mass?', 'Adenocarcinoma', ['Tubular adenoma', 'Squamous cell carcinoma', 'Leiomyosarcoma']], ['p20_leiosarc_gross', 'This is a malignant smooth muscle tumor of the uterus. What is it?', 'Leiomyosarcoma', ['Leiomyoma', 'Rhabdomyosarcoma', 'Adenocarcinoma']],
];
const OSN = { micro: 'Micro', para: 'Parasitology', path: 'Pathology', phar: 'Pharma' };
const OSA = { micro: 'مايكرو', para: 'بارا', path: 'باثو', phar: 'فارما' };
const OC = { part: 'all', s: { micro: 1, path: 1, para: 1, phar: 1 } };
let OS = null;
const mmss = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
const osMin = (n, w) => Math.round((n * osT() + w * EL_S) / 60), r2 = x => +x.toFixed(2);
const osLab = k => FMT[k].lab && READY[k] ? Math.min(FMT[k].lab[0], k === 'micro' ? STN.length : SCP[k].length) : 0; // lab stations ready so far
const osKeys = () => Object.keys(OC.s).filter(k => OC.s[k]), osN = () => { const k = osKeys(); return { n: OC.part === 'el' ? 0 : k.reduce((a, s) => a + osLab(s), 0), w: OC.part === 'lab' ? 0 : k.reduce((a, s) => a + FMT[s].mcq[0] + (FMT[s].ess ? FMT[s].ess[0] : 0), 0) }; };

/* mix the subjects so the same bench never comes twice in a row where possible */
function osMix(by) { const out = [], q = Object.values(by).map(l => l.slice()); while (q.some(l => l.length)) { const c = q.filter(l => l.length && (!out.length || out[out.length - 1].s !== l[0].s)), p = (c.length ? c : q.filter(l => l.length)).sort((a, b) => b.length - a.length)[0]; out.push(p.shift()); } return out; }
function osBuild() {
  const ks = osKeys(), lab = OC.part === 'el' ? [] : ks.filter(osLab), el = OC.part === 'lab' ? [] : ks, by = {}, used = new Set(), slide = new Set(), per = ([n, m]) => m / n;
  if (lab.includes('micro')) by.micro = shuffle(STN).slice(0, FMT.micro.lab[0]).map(p => { const two = [p.qs[0], shuffle(p.qs.slice(1).filter(q => !/stand for/.test(q[0])))[0]]; two.forEach(q => used.add(p.id + q[0])); return { s: 'micro', p, qs: two.map(q => ({ q: q[0], a: q[1], mk: per(FMT.micro.lab) / 2 })) }; }); // name it first, then something else about it
  ['path', 'para'].forEach(s => { if (lab.includes(s)) by[s] = shuffle(SCP[s]).slice(0, FMT[s].lab[0]).map(y => Object.assign({}, y, { pics: y.pics.slice(0, 1) })).map(x => { slide.add(x.n.split(',')[0]); return { s, x, qs: [{ q: s === 'path' ? 'What is the diagnosis?' : 'Identify this specimen.', a: x.n, id: x.id }, ...shuffle(osMore(x.facts)).slice(0, 1)].map(q => Object.assign(q, { mk: per(FMT[s].lab) / 2 })) }; }); });
  const uniq = (l, n) => { const a = new Set(slide), out = []; for (const x of l) if (out.length < n && !a.has(x.a)) { a.add(x.a); out.push(x); } return out; }, // no answer twice in one paper
    byP = shuffle(STALL).map(p => shuffle(p.qs.filter(q => !used.has(p.id + q[0]))).map(q => ({ q: q[0], a: q[1], w: q[2], pic: p.pics[0] }))), mi = []; for (let i = 0; i < 9; i++) byP.forEach(l => l[i] && mi.push(l[i])); // a different specimen each time
  const tx = l => shuffle(l).map(q => ({ q: q[0], a: q[1], w: q[2] })), ph = shuffle(OP).map(q => ({ pic: `img/pp2_${q[0]}.webp`, q: q[1], a: q[2], w: q[3] })), pq = uniq([...ph.slice(0, 5), ...tx(OT)], FMT.path.mcq[0]);
  const src = { micro: () => mi.slice(0, FMT.micro.mcq[0]), path: () => pq, para: () => uniq(tx(OM), FMT.para.mcq[0]), phar: () => uniq(tx(OH), FMT.phar.mcq[0]) };
  const M = el.flatMap(s => src[s]().map(x => Object.assign(x, { s, mk: per(FMT[s].mcq), o: shuffle([x.a, ...shuffle(x.w).slice(0, 3)]) })));
  const E = el.flatMap(s => FMT[s].ess ? shuffle(Q.filter(q => q.w && LEC[q.lec].s === s && LEC[q.lec].g === 'prac')).slice(0, FMT[s].ess[0]).map(q => ({ s, q: q.q, id: q.id, pics: q.pics, open: 1, mk: per(FMT[s].ess) })) : []);
  const st = osMix(by), wr = [...shuffle(M), ...E];
  return { st, wr, i: 0, j: 0, at: st.length ? 'st' : 'wr', t0: now() };
}
/* the bell and the call */
function osCall() {
  if (S.set.bell === 0) return;
  try { const A = osCall.A = osCall.A || new (window.AudioContext || window.webkitAudioContext)(); A.resume(); [[880, 0], [660, .22]].forEach(([f, d]) => { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + d; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(g).connect(A.destination); o.start(t); o.stop(t + .65); }); } catch (x) {}
  try { const u = new SpeechSynthesisUtterance('Shift!'); u.lang = 'en-US'; u.rate = 1.05; speechSynthesis.speak(u); } catch (x) {}
}
function vOsce(r) {
  micPre();
  if (r.p[0] === 'run') { if (!OS) return go('#/osce'); return OS.at === 'st' ? vOsSt() : OS.at === 'mid' ? vOsMid() : OS.at === 'wr' ? vOsWr() : vOsEnd(); }
  const seg = (id, list, v) => `<div class="seg" id="${id}">${list.map(([k, t]) => `<button data-v="${k}" class="${String(v) === String(k) ? 'on' : ''}">${t}</button>`).join('')}</div>`, run = OS && OS.at !== 'end', h = (S.osce || []).slice(-5).reverse();
  const row = k => { const f = FMT[k], m = (f.lab ? f.lab[1] : 0) + f.mcq[1] + (f.ess ? f.ess[1] : 0), c = x => x ? `<b>${x[0]}</b><small>${x[1]} درجة</small>` : '<i>-</i>'; return `<tr><th>${OSA[k]}</th><td>${c(f.mcq)}${f.ess ? `<span>+ <b>${f.ess[0]}</b> مقالي<small>${f.ess[1]} درجة</small></span>` : ''}</td><td>${c(f.lab)}${f.lab && osLab(k) < f.lab[0] ? `<i class="soon">${osLab(k) ? `${osLab(k)} جاهزين، والباقي قريباً` : 'قريباً'}</i>` : ''}</td><td><b>${m}</b></td></tr>`; };
  const opt = (v, t) => `<button class="oc" data-v="${v}" role="radio" aria-checked="${OC.part === v}"><i></i><span><b>${t}</b><small></small></span></button>`;
  const el = view(`<div class="osx"><h1>امتحان العملي</h1>
  ${run ? `<div class="card lgo"><div class="lgo-t"><h3>عندك امتحان شغال</h3><p class="li-s">${OS.at === 'st' ? `واقف عند محطة ${OS.i + 1}` : OS.st.length ? 'خلصت محطات المعمل' : 'واقف في الإلكتروني'}</p></div><a class="btn pri" href="#/osce/run">${ic('play')} كمّل</a></div>` : ''}
  <div class="card osp"><div class="ocs" id="o-m" role="radiogroup" aria-label="هتمتحن إيه؟">${opt('all', 'الامتحان كامل')}${opt('lab', 'المعمل بس')}${opt('el', 'الإلكتروني بس')}</div>
    <button class="btn pri" id="o-go">${ic('play')} <span></span></button><p class="li-s" id="o-inf" role="status"></p></div>
  <details class="card osd"><summary><b>الإعدادات</b><small id="o-sm"></small></summary>
    <div class="osd-r"><span>المواد</span><div class="seg multi" id="o-s">${Object.keys(FMT).map(k => `<button data-v="${k}" aria-pressed="${!!OC.s[k]}" class="${OC.s[k] ? 'on' : ''}">${OSA[k]}</button>`).join('')}</div></div>
    <div class="osd-r"><span>وقت محطة المعمل</span><div class="ostep"><button id="o-dn" aria-label="قلل 5 ثواني">−</button><b id="o-t2" role="status">${mmss(osT())}</b><button id="o-up" aria-label="زوّد 5 ثواني">+</button></div></div>
    <div class="osd-r"><span>صوت الجرس</span>${seg('o-b', [[1, 'شغال'], [0, 'مقفول']], S.set.bell === 0 ? 0 : 1)}</div></details>
  <details class="card osd"><summary><b>نظام الكلية والدرجات</b></summary><table class="fmt"><thead><tr><th>المادة</th><th>إلكتروني</th><th>معمل</th><th>الدرجة</th></tr></thead><tbody>${Object.keys(FMT).map(row).join('')}</tbody><tfoot><tr><th>المجموع</th><td><b>31</b><small>35.5 درجة · 60 دقيقة</small></td><td><b>11</b><small>17 درجة · 20 دقيقة</small></td><td><b>52.5</b></td></tr></tfoot></table>${SOON.length ? '<p class="li-s">معمل الباثو فيه السلايدات اللي نزلت بس، والباقي ومحطات البارا هيتضافوا لما يتعرفوا.</p>' : ''}</details>
  ${h.length ? `<details class="card osd"><summary><b>آخر امتحاناتك</b><small>${h[0].k}/${h[0].n}</small></summary>${h.map(x => `<div class="acc-row"><span>${new Date(x.t).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}</span><div class="bar"><i style="width:${pct(x.k, x.n)}%;background:var(--crimson)"></i></div><span>${x.k}/${x.n}</span></div>`).join('')}</details>` : ''}
  <p class="osl">اتدرب من غير وقت: <a href="#/lab">أطباق المايكرو</a><a href="#/scope">المايكروسكوب</a></p></div>`);
  const count = p => { const o = OC.part; OC.part = p; const r = osN(); OC.part = o; return r; };
  const lab = () => { $$('.oc', el).forEach(b => { const { n, w } = count(b.dataset.v); b.setAttribute('aria-checked', b.dataset.v === OC.part); $('small', b).textContent = n + w ? `${[n && `${n} محطات`, w && nq(w)].filter(Boolean).join(' + ')} · ${osMin(n, w)} دقيقة` : 'مش متاح للمواد دي'; });
    const { n, w } = osN(), ks = osKeys(); $('#o-go span').textContent = 'ابدأ'; $('#o-go').disabled = !(n + w); $('#o-inf').textContent = !(n + w) ? 'زوّد مادة من الإعدادات أو اختار الإلكتروني' : n ? 'في المعمل بتكتب إجابتك، ولما الوقت يخلص Shift!\u200e' : 'تقدر تتنقل بين الأسئلة وترجع لأي سؤال';
    $('#o-sm').textContent = `${ks.length === 4 ? 'كل المواد' : ks.map(k => OSA[k]).join('، ')} · ${mmss(osT())} · ${S.set.bell === 0 ? 'من غير جرس' : 'بالجرس'}`; };
  const on = (id, f) => $$(`#${id} button`, el).forEach(b => b.onclick = () => { f(b.dataset.v); $$(`#${id} button`, el).forEach(x => x.classList.toggle('on', x === b)); lab(); });
  on('o-m', v => OC.part = v); [['#o-dn', -5], ['#o-up', 5]].forEach(([b, d]) => $(b).onclick = () => { S.set.osT = Math.max(30, Math.min(300, osT() + d)); save(); $('#o-t2').textContent = mmss(osT()); lab(); }); on('o-b', v => { S.set.bell = +v; save(); });
  $$('#o-s button', el).forEach(b => b.onclick = () => { const k = b.dataset.v; if (OC.s[k] && osKeys().length === 1) return toast('لازم مادة واحدة على الأقل'); const v = OC.s[k] = OC.s[k] ? 0 : 1; b.classList.toggle('on', !!v); b.setAttribute('aria-pressed', !!v); lab(); });
  lab(); $('#o-go').onclick = () => { OS = osBuild(); go('#/osce/run'); };
}
const osPrep = x => { if (x && x.p && gl3()) paintPlate(x.p.id); }; // the next plate is painted while they answer
function osClock(end, over) { const e = $('#tmr'); let done = false; const f = () => { const l = Math.max(0, Math.ceil((end() - now()) / 1000)); if (e) { e.textContent = mmss(l); e.classList.toggle('low', l <= 10); } if (!l && !done) { done = true; over(); } }, t = setInterval(f, 250); f(); cleanup.push(() => clearInterval(t)); }
function vOsSt() {
  const T = OS, x = T.st[T.i]; let gone = false;
  const el = view(`<div class="lab" data-s="${x.s}"><div class="ses-top"><button class="btn sm ghost" id="o-q">${ic('x')} إنهاء</button><div class="pr"><i style="width:${pct(T.i, T.st.length)}%"></i></div><span class="n">محطة ${T.i + 1} / ${T.st.length}</span><span class="tmr" id="tmr" role="timer">${mmss(osT())}</span></div>
    <div class="lwrap">${x.p ? stageHtml(x.p, 1) : eyeHtml(x.x)}<div class="card lq"><span class="eyebrow">${OSN[x.s]}</span>${x.qs.map((q, i) => `<label class="osq"><span class="qtext">${i + 1}. ${esc(q.q)}</span><textarea class="wrin" data-q="${i}" dir="ltr" rows="2" placeholder="Write your answer…">${esc(q.me || '')}</textarea></label>`).join('')}
      <p class="li-s" style="margin-top:14px">بعد الـShift مفيش رجوع للمحطة دي.</p><button class="btn" id="o-n1">${T.i === T.st.length - 1 ? 'خلصت المحطات' : 'اعمل Shift دلوقتي'} ${ic('chevL')}</button></div></div></div>`);
  const shift = () => { if (gone) return; gone = true; osCall(); const last = T.i === T.st.length - 1; T.i++; T.end = 0; if (last) T.at = T.wr.length ? 'mid' : 'end';
    const o = document.createElement('div'); o.className = 'shift'; o.setAttribute('role', 'alert'); o.innerHTML = `<b dir="ltr">Shift!</b><span>${last ? 'خلصت المحطات' : `محطة ${T.i + 1}`}</span>`; document.body.append(o); const t = setTimeout(() => { o.remove(); if (location.hash === '#/osce/run') { if (T.at === 'end') osSave(); render(); } }, 1700); cleanup.push(() => { clearTimeout(t); o.remove(); }); };
  if (x.p) { stageOn(el, x.p, 1); const b = $('#l3', el), t0 = now(), w = () => { if (gone || !b.isConnected) return; if (!b.classList.contains('wait') || now() - t0 > 6000) T.end = T.end || now() + osT() * 1000; else setTimeout(w, 60); }; w(); } else eyepiece(el, x.x, () => { T.end = T.end || now() + osT() * 1000; }); // the clock starts when the specimen shows
  osPrep(T.st[T.i + 1]); osClock(() => T.end || now() + osT() * 1000, shift);
  $$('[data-q]', el).forEach(t => t.oninput = () => { if (!gone) x.qs[t.dataset.q].me = t.value.trim() ? t.value : ''; });
  $('#o-n1').onclick = shift; $('#o-q').onclick = osQuit;
}
function osQuit() { modal(`<h3>تنهي الامتحان؟</h3><p class="muted">هتشوف نتيجة اللي حليته لحد دلوقتي.</p><div class="row" style="margin-top:12px"><button class="btn pri" id="mfin">أيوه، انهيه</button><span class="sp"></span><button class="btn ghost" data-close>أكمّل</button></div>`, m => { $('#mfin', m).onclick = () => { m.remove(); const T = OS; if (T.at === 'st') { T.st = T.st.slice(0, T.i + (T.st[T.i] && T.st[T.i].qs.some(q => q.me) ? 1 : 0)); T.wr = []; } else if (T.at === 'mid') T.wr = []; else T.wr = T.wr.filter(x => x.me); T.at = 'end'; if (T.st.length + T.wr.length) { osSave(); render(); } else { OS = null; go('#/osce'); } }; }); }
function vOsMid() { const T = OS; view(`<div class="lab"><div class="card pad-l osm"><span class="eyebrow">Part 2</span><h1>خلصت محطات المعمل</h1><p>فاضل الإلكتروني: ${nq(T.wr.length)} في ${osMin(0, T.wr.length)} دقيقة. هنا تقدر تتنقل بين الأسئلة وترجع لأي سؤال.</p><button class="btn pri" id="o-w2">${ic('play')} ابدأ الإلكتروني</button></div></div>`); $('#o-w2').onclick = () => { T.at = 'wr'; render(); }; }
function vOsWr() {
  const T = OS, x = T.wr[T.j], last = T.j === T.wr.length - 1; T.wend = T.wend || now() + T.wr.length * EL_S * 1000; const pics = x.pics || (x.pic ? [x.pic] : []);
  const el = view(`<div class="ses" data-s="${x.s}"><div class="ses-top"><button class="btn sm ghost" id="o-q">${ic('x')} إنهاء</button><div class="pr"><i style="width:${pct(T.wr.filter(y => y.me).length, T.wr.length)}%"></i></div><span class="n">${T.j + 1} / ${T.wr.length}</span><span class="tmr" id="tmr" role="timer"></span></div>
    <div class="card qcard"><div class="qmeta"><span class="badge">${OSN[x.s]}</span>${x.open ? '<span class="pill">Essay</span>' : ''}</div><p class="qtext">${esc(x.q)}</p>${pics.length ? `<div class="qpics">${pics.map(p => `<img src="${p}" alt="figure">`).join('')}</div>` : ''}
      ${x.open ? `<textarea class="wrin" id="o-t" dir="ltr" placeholder="Write your answer…">${esc(x.me || '')}</textarea>` : `<div class="opts">${x.o.map((t, i) => `<button class="opt ${x.me === t ? 'sel' : ''}" data-i="${i}"><span class="L">${'ABCD'[i]}</span><span class="tx">${esc(t)}</span></button>`).join('')}</div>`}</div>
    <div class="nav-q"><button class="btn" id="o-p" ${T.j ? '' : 'disabled'}>${ic('chevR')} السابق</button><span class="sp"></span><button class="btn pri" id="o-x">${last ? `${ic('check')} سلّم الورقة` : `التالي ${ic('chevL')}`}</button></div>
    <div class="qgrid">${T.wr.map((y, k) => `<button data-j="${k}" class="${y.me ? 'a' : ''} ${k === T.j ? 'cur' : ''}">${k + 1}</button>`).join('')}</div></div>`);
  const end = () => { T.at = 'end'; osSave(); render(); }, left = T.wr.filter(y => !y.me).length;
  osClock(() => T.wend, () => { toast('الوقت خلص!'); end(); });
  $$('.opt', el).forEach(b => b.onclick = () => { x.me = x.o[b.dataset.i]; $$('.opt', el).forEach(o => o.classList.toggle('sel', o === b)); $$('.qgrid button', el)[T.j].classList.add('a'); });
  const tx = $('#o-t'); if (tx) tx.oninput = () => { x.me = tx.value.trim() ? tx.value : ''; $$('.qgrid button', el)[T.j].classList.toggle('a', !!x.me); };
  $$('.qpics img', el).forEach(im => im.onclick = () => lightbox(im.src)); $$('[data-j]', el).forEach(b => b.onclick = () => { T.j = +b.dataset.j; render(); });
  $('#o-p').onclick = () => { T.j--; render(); }; $('#o-q').onclick = osQuit;
  $('#o-x').onclick = () => { if (!last) { T.j++; return render(); } const l = T.wr.filter(y => !y.me).length; if (!l) return end(); modal(`<h3>لسه ${nq(l)} من غير إجابة</h3><div class="row" style="margin-top:12px"><button class="btn pri" id="mfin">سلّم برضه</button><span class="sp"></span><button class="btn ghost" data-close>أكمّل حل</button></div>`, m => { $('#mfin', m).onclick = () => { m.remove(); end(); }; }); };
}
/* marking: choices mark themselves; anything typed is compared with the model answer by the student */
const osAll = () => [...OS.st.flatMap((x, i) => x.qs.map((q, k) => Object.assign(q, { s: x.s, p: x.p, x: x.x, self: true, no: `محطة ${i + 1} · سؤال ${k + 1}` }))), ...OS.wr.map((x, i) => Object.assign(x, { no: `إلكتروني ${i + 1}`, self: !!x.open }))];
const osRes = x => x.me ? x.self ? x.r || 'wait' : x.me === x.a ? 'ok' : 'bad' : 'bad';
const osPts = x => { const r = osRes(x); return (r === 'ok' ? 1 : r === 'g' ? .5 : 0) * x.mk; }, osSum = A => ({ k: r2(A.reduce((n, x) => n + osPts(x), 0)), n: r2(A.reduce((n, x) => n + x.mk, 0)) });
function osSave() {
  const T = OS, A = osAll(), { k, n } = osSum(A); S.osce = (S.osce || []).filter(x => x.t !== T.t0); S.osce.push({ t: T.t0, k, n }); S.osce = S.osce.slice(-20);
  A.forEach(x => { const r = osRes(x), id = x.id; if (r === 'wait' || x.saved === r) return; if (!x.saved) { const d = today(); if (!id) S.days[d] = (S.days[d] || 0) + 1; } x.saved = r; if (id) record(id, r, ''); }); save();
}
function vOsEnd() {
  const T = OS, A = osAll();
  const el = view(`<div class="lab"><div class="card lend" id="o-sum"></div><div class="card" id="o-by" style="margin-top:14px"></div><div class="row" style="margin:22px 0 10px"><h3 style="font-size:17px">راجع إجاباتك</h3><span class="sp"></span><div class="seg" id="o-f"><button data-v="bad" class="on">الغلط واللي محتاج تقييم</button><button data-v="all">الكل</button></div></div><div class="rlist" id="o-l"></div></div>`);
  let f = 'bad'; const first = new Set(A.filter(x => osRes(x) !== 'ok'));
  const top = () => { const { k, n } = osSum(A), w = A.filter(x => osRes(x) === 'wait').length, p = pct(k, n), by = {}; A.forEach(x => { (by[x.s] = by[x.s] || []).push(x); });
    $('#o-sum').innerHTML = `${ring(p, p >= 70 ? 'var(--ok)' : p >= 50 ? 'var(--guess)' : 'var(--bad)')}<div><h2>${w ? 'فاضل تقيّم إجاباتك المكتوبة' : p >= 85 ? 'عاش! مستوى ممتاز' : p >= 60 ? 'شغل حلو، كمّل' : 'راجع الغلط وعيد تاني'}</h2><p class="li-s">${k} من ${n} درجة${w ? ` · ${nq(w)} مستني تقييمك` : ''}</p></div><span class="sp"></span><a class="btn pri" href="#/osce">${ic('review')} امتحان جديد</a>`;
    $('#o-by').innerHTML = Object.entries(by).map(([s, l]) => [s, osSum(l)]).map(([s, v]) => `<div class="acc-row" data-s="${s}"><span>${OSN[s]}</span><div class="bar"><i style="width:${pct(v.k, v.n)}%;background:var(--s)"></i></div><span>${v.k}/${v.n}</span></div>`).join(''); };
  const list = () => { $('#o-l').innerHTML = A.map((x, i) => { if (f === 'bad' && !first.has(x)) return ''; const r = osRes(x), pic = x.p ? x.p.pics[0] : x.x ? x.x.pics[0] : x.pics ? x.pics[0] : x.pic;
      return `<div class="card osr" data-r="${r}"><div class="row"><b>${x.no}</b><span class="pill">${OSN[x.s]}</span><span class="sp"></span><b style="color:var(--${r === 'ok' ? 'ok' : r === 'bad' ? 'bad' : 'guess'})">${r === 'ok' ? 'صح' : r === 'g' ? 'جزء' : r === 'wait' ? 'قيّم نفسك' : x.me ? 'غلط' : 'سبته'}</b></div><div class="osr-b">${pic ? `<img src="${pic}" alt="" loading="lazy">` : ''}<div dir="ltr"><p class="q">${esc(x.q)}</p>${x.me ? `<p class="me">You: ${esc(x.me)}</p>` : ''}${x.open ? `<div class="model">${maHtml(QI[x.id])}</div>` : `<div class="model">${esc(x.a)}</div>`}</div></div>
        ${x.self && x.me ? `<div class="selfg">${[['ok', 'ok', 'عرفتها'], ['g', 'guess', 'عرفت جزء'], ['bad', 'bad', 'غلط']].map(([v, c, t]) => `<button class="btn sm ${r === v ? 'on' : ''}" data-i="${i}" data-g="${v}" style="color:var(--${c})">${t}</button>`).join('')}</div>` : ''}</div>`; }).join('') || '<p class="muted">مفيش غلط، عاش!</p>';
    $$('[data-g]', el).forEach(b => b.onclick = () => { A[b.dataset.i].r = b.dataset.g; osSave(); top(); const y = scrollY; list(); scrollTo(0, y); }); $$('.osr img', el).forEach(i => i.onclick = () => lightbox(i.src)); };
  $$('#o-f button', el).forEach(b => b.onclick = () => { f = b.dataset.v; $$('#o-f button', el).forEach(o => o.classList.toggle('on', o === b)); list(); });
  top(); list();
}

/* ---------- microbiology diagrams (replace the guide's ASCII drawings) ---------- */
DIA.growth = () => {
  const x0 = 64, y0 = 236, w = 470, h = 160, X = f => (x0 + f * w).toFixed(1), Y = f => (y0 - f * h).toFixed(1);
  const ph = [[0, .2, 'Lag', 'no division'], [.2, .5, 'Log', 'rapid division'], [.5, .76, 'Stationary', 'live = dead'], [.76, 1, 'Decline', 'dead > live']];
  const pill = (x, y, t, fill, col, a = 'middle') => { const wd = t.length * 6.1 + 18, xs = a === 'middle' ? x - wd / 2 : x; return `<rect x="${xs}" y="${y - 13}" width="${wd}" height="20" rx="10" fill="${fill}"/>${tx(xs + wd / 2, y + 1, t, { a: 'middle', s: 10.5, w: 700, c: col })}`; };
  return sv(570, 290, `
    ${ph.map(([a, b, n, s], i) => `<rect x="${X(a)}" y="${y0 - h - 6}" width="${(b - a) * w}" height="${h + 6}" fill="${i % 2 ? 'transparent' : C.p2}" opacity=".7"/>${tx((+X(a) + +X(b)) / 2, 34, n, { a: 'middle', s: 13, w: 800, c: C.ink })}${tx((+X(a) + +X(b)) / 2, 50, s, { a: 'middle', s: 10.5 })}`).join('')}
    ${[.2, .5, .76].map(f => `<path d="M${X(f)} ${y0 - h - 6}V${y0}" stroke="${C.ln}" stroke-dasharray="3 5"/>`).join('')}
    ${axes(x0, y0, w, h, 'Time', 'Log cell number')}
    <path d="M${X(0)} ${Y(.1)}C${X(.12)} ${Y(.1)} ${X(.16)} ${Y(.11)} ${X(.21)} ${Y(.2)}C${X(.3)} ${Y(.38)} ${X(.4)} ${Y(.82)} ${X(.52)} ${Y(.86)}L${X(.74)} ${Y(.86)}C${X(.83)} ${Y(.86)} ${X(.9)} ${Y(.72)} ${X(1)} ${Y(.42)}" fill="none" stroke="${C.s}" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="${X(.355)}" cy="${Y(.55)}" r="5" fill="${C.a}"/>${pill(+X(.355) + 12, +Y(.55) + 4, 'Antibiotics work best', C.a, '#fff', 'start')}
    <circle cx="${X(.63)}" cy="${Y(.86)}" r="5" fill="${C.g}"/>${pill(+X(.63), +Y(.86) + 26, 'Spores first appear', C.g, '#fff')}`);
};
DIA.phage = () => {
  const cx = 130, hx = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(74 + r * Math.sin(a)).toFixed(1)}`;
  const hex = [0, 1, 2, 3, 4, 5].map(i => hx(48, Math.PI / 6 + i * Math.PI / 3)).join(' ');
  const lab = (y, ty, t, s) => `<path d="M${ty} ${y}H250" stroke="${C.ln}" stroke-width="1.3"/><circle cx="${ty}" cy="${y}" r="3" fill="${C.ink}"/>${tx(258, y + (s ? -2 : 4), t, { s: 12.5, w: 800, c: C.ink })}${s ? tx(258, y + 13, s, { s: 10.5 }) : ''}`;
  const stripes = Array.from({ length: 9 }, (_, i) => `<path d="M${cx - 11} ${136 + i * 9}H${cx + 11}" stroke="${C.ln}" stroke-width="1.2"/>`).join('');
  const leg = s => `<path d="M${cx + s * 12} 222L${cx + s * 46} 248L${cx + s * 40} 284" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M${cx + s * 6} 222L${cx + s * 26} 252L${cx + s * 18} 286" fill="none" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`;
  return sv(500, 300, `
    <polygon points="${hex}" fill="${C.soft}" stroke="${C.s}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M${cx - 24} 60c8-12 16 12 24 0s16 12 24 0M${cx - 26} 78c8-12 16 12 24 0s16 12 24 0s10 10 4 14M${cx - 18} 96c8-10 14 10 22 0" fill="none" stroke="${C.s}" stroke-width="2" stroke-linecap="round"/>
    <rect x="${cx - 16}" y="120" width="32" height="10" rx="3" fill="${C.ink}" opacity=".75"/>
    <rect x="${cx - 12}" y="130" width="24" height="84" rx="4" fill="${C.p2}" stroke="${C.ink}" stroke-width="1.6"/>${stripes}
    <rect x="${cx - 30}" y="214" width="60" height="9" rx="3" fill="${C.ink}" opacity=".75"/>
    ${leg(1)}${leg(-1)}
    ${lab(74, cx + 48, 'Head (Capsid)', 'contains viral DNA / RNA')}${lab(125, cx + 16, 'Collar / Neck')}${lab(172, cx + 12, 'Sheath', 'contractile tube for DNA injection')}${lab(218, cx + 30, 'Base plate')}${lab(262, cx + 40, 'Tail fibers', 'attach to bacterial cell wall receptors')}`);
};

/* ---------- how many people use the site ----------
   Each device sends a random number when the site is opened, or opened again after 15 minutes away (no name, no progress). The page #/visitors shows the totals; it is not linked from the menus. */
const V_URL = SYNC_URL + '/visits';
function vCount() {
  if (location.protocol !== 'https:' || /Headless/.test(navigator.userAgent)) return;
  try { let v = JSON.parse(localStorage.getItem('shift-v') || '{}'); if (!v.id) v = { id: [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('') };
    const again = v.d !== today() || now() - (v.t || 0) > 9e5; v.t = now(); localStorage.setItem('shift-v', JSON.stringify(v)); if (!again || vCount.busy) return;
    vCount.busy = true; fetch(V_URL, { method: 'POST', body: v.id }).then(r => { if (r.ok) { v.d = today(); localStorage.setItem('shift-v', JSON.stringify(v)); } }).catch(() => {}).finally(() => { vCount.busy = false; }); } catch (e) {}
}
addEventListener('load', () => setTimeout(vCount, 2500));
document.addEventListener('visibilitychange', () => { if (!document.hidden) return vCount(); try { const v = JSON.parse(localStorage.getItem('shift-v')); if (v) { v.t = now(); localStorage.setItem('shift-v', JSON.stringify(v)); } } catch (e) {} }); // a tab left open overnight still counts the next day
async function vVisitors() {
  const el = view('<div class="osx"><h1>زوار الموقع</h1><div class="card pad-l" id="v-b"><p class="muted">بيحمّل…</p></div></div>'), b = $('#v-b', el);
  let j = null; try { const r = await fetch(V_URL, { cache: 'no-store' }); if (r.ok) j = await r.json(); } catch (e) {}
  if (!b.isConnected) return; if (!j) { b.innerHTML = '<p class="muted">مقدرتش أجيب الأرقام، جرب تاني كمان شوية.</p>'; return; }
  const by = Object.fromEntries(j.days.map(x => [x.d, x.n])), L = [...Array(14)].map((_, i) => { const d = new Date(j.today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - i); return d.toISOString().slice(0, 10); }), first = j.days.length ? j.days[0].d : j.today, top = Math.max(1, ...j.days.map(x => x.n));
  b.innerHTML = `<div class="v3">${[['النهارده', by[j.today] || 0], ['آخر 7 أيام', j.week], ['من البداية', j.all]].map(([t, n]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    ${L.filter(d => d >= first).map(d => `<div class="acc-row"><span>${new Date(d + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}</span><div class="bar"><i style="width:${(by[d] || 0) / top * 100}%;background:var(--crimson)"></i></div><span>${by[d] || 0}</span></div>`).join('')}
    <p style="margin:16px 0 0"><b>${(j.days.find(x => x.d === j.today) || {}).o || 0}</b> زيارة النهارده · <b>${j.back || 0}</b> جهاز رجع في يوم تاني</p>
    <p class="li-s" style="margin-top:10px">الرقم بيعد الأجهزة: اللي بيفتح من الموبايل واللابتوب بيتحسب اتنين. الزيارة بتتحسب لما حد يفتح الموقع بعد ربع ساعة أو أكتر.</p>`;
}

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

/* ---------- v4.5 · duotone icons, app-style tiles, premium intro ---------- */
// duotone: every icon gets a soft filled layer (class "f") under its outline
Object.assign(I, {
  home: '<path class="f" d="M5 9.6 12 4l7 5.6V20h-5v-6h-4v6H5z"/><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  book: '<path class="f" d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/><path d="M8.5 7.5h7M8.5 11h5"/>',
  qs: '<rect class="f" x="3" y="3" width="18" height="18" rx="5"/><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><circle cx="12" cy="17" r=".7" fill="currentColor"/>',
  review: '<circle class="f" cx="12" cy="12" r="8"/><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 3.5v5h-5"/><path d="M12 8v4l2.5 1.5"/>',
  more: '<rect x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect class="f" x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect class="f" x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/>',
  mist: '<path class="f" d="M12 3.5 2.8 19.5h18.4z"/><path d="M10.3 4.5a2 2 0 0 1 3.4 0l7.6 13a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3z"/><path d="M12 9.5v4"/><circle cx="12" cy="17" r=".7" fill="currentColor"/>',
  dash: '<rect class="f" x="3" y="3" width="18" height="18" rx="5"/><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 16.5v-4M12 16.5v-9M16 16.5v-6"/>',
  gear: '<circle class="f" cx="12" cy="12" r="7.5"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="2.4"/>',
  cards: '<rect class="f" x="3" y="7" width="13.5" height="14" rx="3"/><rect x="3" y="7" width="13.5" height="14" rx="3"/><path d="M7.5 3.5h10a3 3 0 0 1 3 3v10"/>',
  bookmark: '<path class="f" d="M6 3.5h12v17l-6-4-6 4z"/><path d="M7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5A1.5 1.5 0 0 1 7.5 3z"/>',
  leaf: '<path class="f" d="M5 19c0-8.5 5.5-14 15-15-.5 9.5-6.5 15-15 15z"/><path d="M5 19c0-8.5 5.5-14 15-15-.5 9.5-6.5 15-15 15z"/><path d="M5 19 14 10"/>',
  timer: '<circle class="f" cx="12" cy="13.5" r="7.5"/><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.3 1.6M9.5 2.5h5M19 6l1.5-1.5"/>',
  exam: '<path class="f" d="M5 6h14v15H5z"/><path d="M9 4h6M9 4a2 2 0 0 0-2 2H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1a2 2 0 0 0-2-2"/><path d="m9 13.5 2 2 4-4"/>',
  search: '<circle class="f" cx="11" cy="11" r="7"/><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  moon: '<path class="f" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun: '<circle class="f" cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  star: '<path class="f" d="m12 3 2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.8z"/><path d="m12 3 2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.8z"/>',
  fire: '<path class="f" d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/>',
  clock: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  flag: '<path class="f" d="M5 4h11l-2 4 2 4H5z"/><path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  note: '<path class="f" d="M5 4h14v12l-4 4H5z"/><path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  palette: '<path class="f" d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.4-2-.5-1.3.4-2.5 1.8-2.5H17a4 4 0 0 0 4-4C21 7 17 3 12 3z"/><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.4-2-.5-1.3.4-2.5 1.8-2.5H17a4 4 0 0 0 4-4C21 7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>',
  cal: '<rect class="f" x="3" y="5" width="18" height="16" rx="4"/><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M8 3v4M16 3v4M3 10h18"/><circle cx="12" cy="15" r="1.3" fill="currentColor"/>',
  user: '<circle class="f" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path class="f" d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6z"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  cloud: '<path class="f" d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.6a5 5 0 0 1-.8 9.9z"/><path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.6a5 5 0 0 1-.8 9.9z"/>',
  sync: '<circle class="f" cx="12" cy="12" r="8"/><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
});
// colourful app-style icon tile
const TC = { red: '#D9364A', gold: '#E0A100', blue: '#2F6FDB', violet: '#6D4AE0', orange: '#E07A10', slate: '#5B6472', green: '#129463', teal: '#0E8A8F', rose: '#C2547A', indigo: '#4B4FC4' };
const tile = (i, c, cls = '') => `<span class="tile ${cls}" style="--t:${TC[c] || c}" aria-hidden="true">${ic(i)}</span>`;

// settings rows get icon tiles
const SET_IC = [['حسابك', 'user', 'indigo'], ['الثيم', 'moon', 'indigo'], ['لون', 'palette', 'rose'], ['هدف', 'target', 'green'], ['ميعاد', 'cal', 'blue'], ['ترتيب', 'shuffle', 'orange'], ['بخمّن', 'star', 'gold'], ['الخط', 'text', 'violet'], ['احتياطية', 'sync', 'teal']];
function polish(r) {
  if (r.v === 'sum') sumDress();
  if (r.v === 'settings') $$('#app .set-row').forEach(row => {
    if ($('.tile', row)) return; const t = ($('h4', row) || {}).textContent || '', m = SET_IC.find(([k]) => t.includes(k));
    if (m) row.insertAdjacentHTML('afterbegin', tile(m[1], m[2], 'sm'));
  });
}

/* 2026-12-13 summary dressing: topic cards, key-term chips, progress bar, soft reveal */
function sumDress() {
  $$('#app .reader .sb').forEach(sb => {
    if (sb.dataset.dr) return; sb.dataset.dr = 1;
    $$('li', sb).forEach(li => { const b = li.firstElementChild; if (b && b.tagName === 'B' && /:\s*$/.test(b.textContent) && b.textContent.length < 48) b.classList.add('kt'); });
  });
}

/* ---------- v6 · motion: pages glide, answers react, numbers count ---------- */
const VT = () => document.startViewTransition && !CALM() && !document.hidden;
let ANSKEY = '';
function motion(r) {
  // the moment an answer lands
  const id = r.v === 'session' && SES && !SES.finished && SES.ids[SES.i], a = id && SES.ans[id], k = id ? id + (a && a.res ? '!' + a.res : '') : '';
  const just = !!(a && a.res && ANSKEY === id); ANSKEY = k;
  document.body.classList.toggle('just', just);
  if (just && a.res !== 'bad' && !CALM()) burst($('#app .opt.ok .L'));
  if (!document.body.classList.contains('same')) countUp();
}
function burst(el) {
  if (!el) return; const b = el.getBoundingClientRect(), s = document.createElement('span'); s.className = 'burst'; s.setAttribute('aria-hidden', 'true');
  s.style.left = b.left + b.width / 2 + 'px'; s.style.top = b.top + b.height / 2 + 'px';
  s.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36 + (i % 2 ? 9 : 0)}deg;--d:${i % 2 ? 34 : 48}px"></i>`).join('');
  document.body.appendChild(s); setTimeout(() => s.remove(), 800);
}
function countUp() {
  if (CALM() || document.hidden) return;
  $$('#app .res-hero .ring b, #app .kpi b').forEach(el => {
    const m = /^(\d+)(%?)$/.exec(el.textContent.trim()); if (!m || +m[1] < 2) return;
    const end = +m[1], t0 = performance.now(), dur = 850; let live = true;
    setTimeout(() => { live = false; el.textContent = end + m[2]; }, dur + 60); // always lands on the real number
    (function f(t) { if (!live) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))) + m[2]; if (p < 1) requestAnimationFrame(f); })(t0);
  });
}
// light ⇄ dark opens out of the button itself
function themeFlip(apply) {
  const h = document.documentElement; if (!VT()) return apply();
  const b = $('#b-theme').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  h.style.setProperty('--tx', x + 'px'); h.style.setProperty('--ty', y + 'px'); h.style.setProperty('--tr', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px');
  h.classList.add('vt-theme'); const t = document.startViewTransition(apply); t.finished.finally(() => h.classList.remove('vt-theme'));
}

/* ---------- boot ---------- */
function boot() {
applyTheme(); shell(); topBtn();
addEventListener('hashchange', e => { try { PREVH = new URL(e.oldURL).hash || '#/'; } catch (x) {} render(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); } else if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && route().v !== 'session') { e.preventDefault(); palette(); } });
render(); { const p = $('#pre'); if (p) p.remove(); delete document.documentElement.dataset.pre; }
syncBoot();
setTimeout(syncTip, 6500);
// the reading fonts are fetched while nothing is happening, so the first summary does not have to wait for them
setTimeout(() => { ['400 16px "Readex Pro"', '400 16px Bricolage', '400 16px Rakkas'].forEach(f => { try { document.fonts.load(f).catch(() => {}); } catch (e) {} }); }, 1500);
}
/* temporary passcode page: nothing of the app is drawn before the right code; a device that opened it once stays open */
async function lockHash(code) {
  const hex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)), 'PBKDF2', false, ['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hex(LOCK.salt), iterations: LOCK.n }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join('');
}
function lockPage() {
  applyTheme();
  document.body.insertAdjacentHTML('afterbegin', `<main class="lockp"><form class="card"><span class="mark">S</span><h1 dir="ltr">Shift!</h1><p id="lk-l">الموقع مقفول دلوقتي. اكتب كود الدخول.</p>
    <input id="lk" type="password" autocomplete="current-password" aria-labelledby="lk-l" aria-describedby="lk-e" dir="ltr"><p class="lk-e" id="lk-e" role="alert"></p><button class="btn pri">دخول</button></form></main>`);
  const f = $('.lockp form'), i = $('#lk'), e = $('#lk-e'), b = $('button', f); i.focus();
  f.onsubmit = async ev => {
    ev.preventDefault(); if (!i.value.trim() || b.disabled) return; b.disabled = true; e.textContent = '';
    let ok = false; try { ok = await lockHash(i.value) === LOCK.hash; } catch (x) { e.textContent = 'المتصفح ده مش قادر يتأكد من الكود. افتح الموقع من متصفح تاني.'; b.disabled = false; return; }
    b.disabled = false;
    if (!ok) { e.textContent = 'الكود غلط، جرّب تاني.'; i.select(); return; }
    try { localStorage.setItem('mmr-pass', LOCK.hash); } catch (x) {}
    $('.lockp').remove(); boot();
  };
}
let passed = !LOCK; try { passed = passed || localStorage.getItem('mmr-pass') === LOCK.hash; } catch (x) {}
if (passed) boot(); else lockPage();
