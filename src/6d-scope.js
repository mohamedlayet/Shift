/* ---------- microscope: real slide photos behind an eyepiece ----------
   Patho and Para practical slides. Answers count in the same bank questions, so mistakes come back in review. */
const SC_PATH = { 'Fibrosarcoma': 28, 'Acute appendicitis': 5, 'Granulation tissue': 10, 'Squamous cell carcinoma': 23, 'Fatty change': 11, 'Squamous cell papilloma': 17, 'Cloudy swelling': 9, 'Leiomyoma': 21, 'Basal cell carcinoma': 24, 'Intestinal adenoma': 20, 'Hyalinosis': 12, 'Tuberculosis': 6, 'Lipoma': 19, 'Adenocarcinoma': 25 };
// fields without the specimen's name printed on the photo
const SC_PARA = { 1: '12', 3: '12', 12: '12', 15: '12', 16: '12', 17: '12', 19: '12', 20: '12', 28: '12', 50: '12', 29: '12', 30: '12', 31: '12', 32: '12', 51: '12', 34: '12', 35: '1', 53: '1', 36: '1', 38: '12', 39: '12', 42: '12' };
const SCP = {
  path: Q.filter(q => q.lec === 'path-p6').map(q => { const n = q.ma[0].replace('Diagnosis: ', ''), k = Object.keys(SC_PATH).find(x => n.startsWith(x)), f = QI['f2p-path-' + SC_PATH[k]]; return { id: q.id, n, g: k, pics: q.pics, facts: f ? f.ma.filter(m => /^Microscopic/.test(m)) : [] }; }),
  para: Object.keys(SC_PARA).filter(k => QI['f2p-pa-' + k]).map(k => { const q = QI['f2p-pa-' + k]; return { id: q.id, g: q.lec, n: q.ma[0].replace('Identify: ', '').replace(/\s*\([^)]*Cards[^)]*\)/, ''), pics: [...SC_PARA[k]].map(i => `img/pa2_${k}_${i}.webp`), facts: q.ma.slice(1) }; }),
};
const SCN = { path: 'Pathology', para: 'Parasitology' };
// which exam subjects are open. Para and Patho wait until the student knows what will come: set to 1 to open them everywhere
const READY = { micro: 1, para: 0, path: 0 }, SOON = Object.keys(READY).filter(k => !READY[k]);
let SC = null;

function scStart(s, list) {
  if (!list) { // patho: one random slide of every diagnosis · para: every specimen
    const by = {}; shuffle(SCP[s]).forEach(x => { by[s === 'path' ? x.g : x.id] = by[s === 'path' ? x.g : x.id] || x; }); list = Object.values(by);
  }
  SC = { s, L: shuffle(list), i: 0, ans: [] }; go('#/scope/run');
}
function scOpts(x, s) {
  const all = SCP[s], near = shuffle([...new Set(all.filter(y => y.g === x.g).map(y => y.n))]), rest = shuffle([...new Set(all.map(y => y.n))]);
  return shuffle([x.n, ...[...new Set([...(s === 'para' ? near : []), ...rest])].filter(n => n !== x.n).slice(0, 3)]);
}
/* eyepiece: drag the slide, turn the focus, change the power */
function eyepiece(el, x) {
  const f = $('.eye-f', el), im = $('.eye-f img', el), knob = $('#e-foc', el);
  const V = { x: 0, y: 0, z: 1, foc: 0, best: 30 + Math.random() * 40, pic: 0 };
  V.foc = V.best + (Math.random() < .5 ? -1 : 1) * 26; knob.value = V.foc;
  const put = () => {
    const m = f.clientWidth * (V.z * 1.22 - .82) / 2; V.x = Math.max(-m, Math.min(m, V.x)); V.y = Math.max(-m, Math.min(m, V.y));
    const b = Math.max(0, Math.abs(V.foc - V.best) - 2.5) * .24 * Math.sqrt(V.z);
    im.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.z * 1.22})`; im.style.filter = b ? `blur(${b.toFixed(2)}px)` : 'none'; f.classList.toggle('sharp', !b);
  };
  const show = () => { im.src = x.pics[V.pic]; V.x = V.y = 0; put(); };
  knob.oninput = () => { V.foc = +knob.value; put(); };
  $$('[data-z]', el).forEach(b => b.onclick = () => { const z = +b.dataset.z; if (z === V.z) return; const k = z / V.z; V.z = z; V.x *= k; V.y *= k; if (!V.done) V.best = Math.max(12, Math.min(88, V.best + (Math.random() < .5 ? -8 : 8))); $$('[data-z]', el).forEach(o => o.classList.toggle('on', o === b)); put(); });
  const nx = $('#e-pic', el); if (nx) nx.onclick = () => { V.pic = (V.pic + 1) % x.pics.length; show(); };
  let p = null;
  f.onpointerdown = e => { try { f.setPointerCapture(e.pointerId); } catch (z) {} p = [e.clientX, e.clientY]; };
  f.onpointermove = e => { if (!p) return; V.x += e.clientX - p[0]; V.y += e.clientY - p[1]; p = [e.clientX, e.clientY]; put(); };
  f.onpointerup = f.onpointercancel = () => { p = null; };
  f.onwheel = e => { e.preventDefault(); V.foc = Math.max(0, Math.min(100, V.foc + Math.sign(e.deltaY) * 2.5)); knob.value = V.foc; put(); };
  f.onkeydown = e => { const m = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key]; if (m) { e.preventDefault(); V.x += m[0]; V.y += m[1]; put(); } };
  const ro = new ResizeObserver(put); ro.observe(f); cleanup.push(() => ro.disconnect()); show();
  return { sharp() { V.done = true; V.foc = V.best; knob.value = V.foc; put(); } };
}

const eyeHtml = x => `<div class="card lstage eye"><div class="eye-f" tabindex="0" role="group" aria-label="مجال الرؤية، حرّك السلايد بالأسهم"><img alt="سلايد تحت المايكروسكوب" draggable="false"></div>
      <div class="eye-t"><label for="e-foc">الفوكس</label><input type="range" class="range" id="e-foc" min="0" max="100" step="0.5"></div>
      <div class="ltools"><button data-z="1" class="on">قوة صغرى</button><button data-z="1.9">قوة كبرى</button>${x.pics.length > 1 ? `<button id="e-pic" style="margin-inline-start:auto">${ic('review')} صورة تانية</button>` : ''}</div></div>`;
function vScope(r) {
  if (SOON.includes('para') && SOON.includes('path')) return void view(`<div class="ph"><div><span class="eyebrow">Microscope</span><h1>المايكروسكوب</h1><p>هيتفتح لما نعرف إيه اللي هييجي في البارا والباثو.</p></div></div><div class="grid g2">${['path', 'para'].map(s => `<div class="card sc-card" data-s="${s}"><div class="row" style="gap:12px">${emb(s)}<h3 style="flex:1">${SCN[s]}</h3><i class="soon">قريباً</i></div></div>`).join('')}</div><a class="btn pri" style="margin-top:16px" href="#/lab">${ic('eye')} أطباق المايكرو 3D</a>`);
  if (r.p[0] === 'run') return SC ? vScRun() : go('#/scope');
  const card = s => { const a = agg(SCP[s].map(x => x.id)), bad = SCP[s].filter(x => ['bad', 'g'].includes(st(x.id))), n = s === 'path' ? new Set(SCP[s].map(x => x.g)).size : SCP[s].length; return `<div class="card sc-card" data-s="${s}"><div class="row" style="gap:12px">${emb(s)}<div style="flex:1;min-width:0"><h3>${SCN[s]}</h3><p class="li-s">${s === 'path' ? `${SCP[s].length} سلايد · ${n} تشخيص` : `${n} عينة بتيجي تحت المايكروسكوب`}</p></div></div>
    <div class="sc-pics">${shuffle(SCP[s]).slice(0, 3).map(x => `<img src="${x.pics[0]}" alt="" loading="lazy">`).join('')}</div>${stack(a)}<small class="li-s">حليت ${a.done} من ${a.n}</small>
    <div class="lacts"><button class="btn pri" data-sc="${s}">${ic('play')} ابدأ · ${n} ${n <= 10 ? 'سلايدات' : 'سلايد'}</button>${bad.length ? `<button class="btn" data-scb="${s}">${ic('mist')} الغلط (${bad.length})</button>` : ''}</div></div>`; };
  const m = labSet(), el = view(`<div class="ph"><div><span class="eyebrow">Microscope</span><h1>المايكروسكوب</h1><p>صور سلايدات حقيقية من ورا العدسة. حرّك السلايد، ظبط الفوكس، غيّر القوة، وقول دي إيه.</p></div></div>
    <div class="row" style="margin-bottom:14px"><div class="seg" id="lm"><button data-m="pick" class="${m === 'pick' ? 'on' : ''}">اختيارات</button><button data-m="say" class="${m === 'say' ? 'on' : ''}">من دماغي</button></div></div><div class="grid g2">${card('path')}${card('para')}</div>`);
  $$('#lm button', el).forEach(b => b.onclick = () => { S.set.labm = b.dataset.m; save(); $$('#lm button', el).forEach(x => x.classList.toggle('on', x === b)); });
  $$('[data-sc]', el).forEach(b => b.onclick = () => scStart(b.dataset.sc)); $$('[data-scb]', el).forEach(b => b.onclick = () => scStart(b.dataset.scb, SCP[b.dataset.scb].filter(x => ['bad', 'g'].includes(st(x.id)))));
}
function vScRun() {
  const T = SC; if (T.i >= T.L.length) return vScEnd();
  const x = T.L[T.i], mode = labSet(), o = scOpts(x, T.s);
  const el = view(`<div class="lab" data-s="${T.s}"><div class="ses-top"><button class="btn sm ghost" id="e-quit">${ic('x')} خروج</button><div class="pr"><i style="width:${pct(T.i, T.L.length)}%"></i></div><span class="n">${T.i + 1} / ${T.L.length}</span></div>
    <div class="lwrap">${eyeHtml(x)}
    <div class="card lq" id="lq"></div></div></div>`);
  const E = eyepiece(el, x), box = $('#lq'); $('#e-quit').onclick = () => go('#/scope');
  let a = null, open = false;
  const mark = (ok, pick) => { a = { ok, pick }; T.ans[T.i] = a; record(x.id, ok ? 'ok' : 'bad', pick || ''); E.sharp(); paint(); };
  const paint = () => {
    box.innerHTML = `<p class="qtext">${T.s === 'path' ? 'What is the diagnosis?' : 'Identify this specimen.'}</p>
      ${mode === 'pick' ? `<div class="opts">${o.map((t, i) => `<button class="opt ${a ? t === x.n ? 'ok' : t === a.pick ? 'bad' : 'dim' : ''}" data-i="${i}" ${a ? 'disabled' : ''}><span class="L">${'ABCD'[i]}</span><span class="tx">${esc(t)}</span></button>`).join('')}</div>`
        : a || open ? `<div class="model">${esc(x.n)}</div>${a ? '' : `<div class="lacts"><button class="btn" id="l-y" style="color:var(--ok)">${ic('check')} عرفتها</button><button class="btn" id="l-n" style="color:var(--bad)">${ic('x')} معرفتهاش</button></div>`}`
        : `<p class="li-s">ظبط الفوكس الأول، وبعدين قول الإجابة بصوتك.</p><button class="btn pri" id="l-rev">${ic('eye')} شوف الإجابة</button>`}
      ${a ? `<div class="lnext"><b style="color:var(--${a.ok ? 'ok' : 'bad'})">${a.ok ? 'صح!' : 'مش دي، بص على السلايد تاني'}</b><button class="btn pri" id="l-nx">${T.i === T.L.length - 1 ? 'خلصت' : 'السلايد الجاي'} ${ic('chevL')}</button></div>${x.facts.length ? `<ul class="sc-f">${x.facts.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}` : ''}`;
    $$('.opt', box).forEach(b => b.onclick = () => mark(o[b.dataset.i] === x.n, o[b.dataset.i]));
    const on = (id, f) => { const b = $(id, box); if (b) b.onclick = f; };
    on('#l-rev', () => { open = true; E.sharp(); paint(); }); on('#l-y', () => mark(true)); on('#l-n', () => mark(false)); on('#l-nx', () => { T.i++; render(); });
  };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || $('.ov')) return; const b = /^[1-4]$/.test(e.key) ? $$('.opt', box)[e.key - 1] : e.key === 'Enter' && !/BUTTON|A/.test(document.activeElement.tagName) ? $('#l-nx', box) || $('#l-rev', box) : null; if (b) { e.preventDefault(); b.click(); } };
  addEventListener('keydown', key); cleanup.push(() => removeEventListener('keydown', key));
  paint();
}
function vScEnd() {
  const T = SC, k = T.ans.filter(a => a && a.ok).length, bad = T.L.filter((x, i) => !T.ans[i].ok);
  view(`<div class="lab" data-s="${T.s}"><div class="card lend">${ring(pct(k, T.L.length), 'var(--crimson)')}<div><h2>${bad.length ? 'خلصت السلايدات' : 'كلهم صح! 🎉'}</h2><p class="li-s">عرفت ${k} من ${T.L.length}</p></div><span class="sp"></span>${bad.length ? `<button class="btn pri" id="l-ag">${ic('review')} عيد الغلط (${bad.length})</button>` : ''}<a class="btn" href="#/scope">المايكروسكوب</a></div>
    ${bad.map(x => `<div class="card lbad"><img src="${x.pics[0]}" alt=""><div><h4 class="ltr">${esc(x.n)}</h4><ul class="sc-f">${x.facts.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div></div>`).join('')}</div>`);
  if (bad.length) $('#l-ag').onclick = () => { SC = { s: T.s, L: shuffle(bad), i: 0, ans: [] }; render(); }; else if (k > 5) confetti(60);
}
