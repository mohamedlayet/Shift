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
