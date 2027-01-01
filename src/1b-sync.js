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
