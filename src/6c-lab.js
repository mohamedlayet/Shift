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
