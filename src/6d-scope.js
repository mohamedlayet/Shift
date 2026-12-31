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
/* at the microscope: it stands on the bench, you lean in, then the slide fills the round field. Drag moves the slide, the two buttons turn the lens. */
function eyepiece(el, x, ready) {
  const box = $('.mic', el), f = $('.mic-f', el), im = $('.mic-f img', el), lean = $('#m-lean', el), G = CALM() ? null : micGL(), tint = SC_TINT[x.g] || [.9, .55, .8];
  let k = G ? 0 : 1, to = k, yaw = .62, pit = .2, raf = 0, last = 0, still = 0, told = false, z = 1, tx = 0, ty = 0, px = 0, py = 0, pz = 1, slow = 0, held = false;
  const lim = () => { const R = f.clientWidth * (.7 * z - .5), d = Math.hypot(tx, ty); if (d > R) { tx *= R / d; ty *= R / d; } }; // never past the edge of the photo
  const put = () => { im.style.transform = `translate(-50%,-50%) translate(${px}px,${py}px) scale(${pz})`; };
  const inside = () => { box.classList.toggle('in', to === 1 && k > .93); lean.innerHTML = to ? `${ic('eye')} ارفع راسك` : `${ic('eye')} بص في العدسة`; $$('[data-z]', el).forEach(b => b.disabled = !to); if (to === 1 && k > .93 && !told && !lean.disabled) { told = true; if (ready) ready(); } };
  const loop = t => { raf = 0; const dt = Math.min(50, t - (last || t)); last = t; let go2 = false;
    if (k !== to) { k = to > k ? Math.min(1, k + dt / 1500) : Math.max(0, k - dt / 1100); go2 = true; still = 0; inside(); }
    if (G && k < 1 && box.isConnected) { micDraw(G, box.clientWidth, box.clientHeight, k, yaw, pit, tint, go2 || held ? 0 : still); if (go2 || held) { slow = dt > 45 ? slow + 1 : 0; if (slow > 5 && G.q > .5) { G.q *= .75; slow = 0; } } if (still < 12) { still++; go2 = true; } }
    const c = Math.min(1, dt / 90), dx = tx - px, dy = ty - py, dz = z - pz; if (Math.abs(dx) + Math.abs(dy) > .2 || Math.abs(dz) > .002) { px += dx * c; py += dy * c; pz += dz * c; go2 = true; } else { px = tx; py = ty; pz = z; } put();
    if (go2) kick(); else last = 0; };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  if (G) { box.prepend(G.cv); }
  // lean in by itself once the photo is fully there, never onto a half-loaded slide
  let auto = 0, late = 0, gone = false; const t0 = performance.now(); lean.disabled = true;
  im.decode().catch(() => {}).then(() => { if (gone) return; lean.disabled = false; const w = Math.max(0, 1300 - (performance.now() - t0));
    if (G) auto = setTimeout(() => { if (!held) { to = 1; inside(); kick(); } }, w); else inside();
    late = setTimeout(() => { if (!told) { told = true; if (ready) ready(); } }, w + 2700); }); // the clock starts even if they never lean in
  lean.hidden = !G; lean.onclick = () => { clearTimeout(auto); to = to ? 0 : 1; inside(); kick(); };
  $$('[data-z]', el).forEach(b => b.onclick = () => { const n = +b.dataset.z; if (n === z) return; $$('[data-z]', el).forEach(o => o.classList.toggle('on', o === b)); f.classList.remove('turn'); void f.offsetWidth; f.classList.add('turn'); setTimeout(() => { tx *= n / z; ty *= n / z; z = pz = n; lim(); px = tx; py = ty; put(); }, CALM() ? 0 : 210); });
  let p = null, moved = 0;
  box.onpointerdown = e => { if (e.target.closest('button')) return; try { box.setPointerCapture(e.pointerId); } catch (q) {} p = [e.clientX, e.clientY]; moved = 0; if (!to || k < .5) { held = true; clearTimeout(auto); } };
  box.onpointermove = e => { if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (to && k > .5) { tx += dx; ty += dy; lim(); } else { yaw = Math.max(-2.6, Math.min(2.6, yaw - dx * .009)); pit = Math.max(.02, Math.min(1, pit + dy * .006)); still = 0; } kick(); };
  box.onpointerup = box.onpointercancel = e => { if (p && moved < 6 && !to && !lean.disabled && e.type === 'pointerup') { to = 1; inside(); } p = null; held = false; still = 0; kick(); };
  box.onkeydown = e => { const m = { ArrowLeft: [26, 0], ArrowRight: [-26, 0], ArrowUp: [0, 26], ArrowDown: [0, -26] }[e.key]; if (m && to) { e.preventDefault(); tx += m[0]; ty += m[1]; lim(); kick(); } };
  const ro = new ResizeObserver(() => { still = 0; lim(); kick(); }); ro.observe(box); cleanup.push(() => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(auto); clearTimeout(late); gone = true; }); inside(); put(); kick();
}
const SC_TINT = { 23: [.88, .45, .78], 24: [.62, .47, .80], 25: [.90, .52, .86] }; // the colour seen in the eyepiece from outside
const eyeHtml = x => `<div class="card lstage"><div class="mic" tabindex="0" role="group" aria-label="المايكروسكوب، حرّك السلايد بالأسهم"><div class="mic-v"><div class="mic-f"><img src="${x.pics[0]}" alt="السلايد من العدسة" draggable="false"></div></div></div>
      <div class="ltools"><button data-z="1" class="on">العدسة الصغرى</button><button data-z="2">العدسة الكبرى</button><button id="m-lean" style="margin-inline-start:auto"></button></div></div>`;
function vScope(r) {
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
