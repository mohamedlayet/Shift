/* ---------- the practical exam ----------
   Part 1: stations (Micro plates, Para and Patho microscopes), two open questions each, then "Shift!" and no going back.
   Part 2: a written paper, choices and open questions, from the practical files. */
const WR_S = 100; // written part: seconds per question
const osT = () => Math.max(30, Math.min(300, +S.set.osT || 105)); // one station; the student sets it, 1:45 to start with
/* the second question of a microscope station: taken from the lines of the model answer in the bank */
const OQ = [[/^Microscopic /, 'Describe the microscopic picture.'], [/^Gross picture/, 'Describe the gross picture.'], [/^Tumor behavior/, 'What are the behavior and origin of this tumor?'], [/^Type: /, 'What type of inflammation is this?'],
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
const OSN = { micro: 'Micro', para: 'Parasitology', path: 'Pathology', phar: 'Pharma' };
const OSA = { micro: 'مايكرو', para: 'بارا', path: 'باثو' };
const OC = { n: 10, w: 20, kind: 'mix', s: Object.assign({}, READY), phar: 0 };
let OS = null;
const mmss = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
const osMin = (n, w) => Math.round((n * osT() + w * WR_S) / 60);

/* share n places between the subjects, then mix them so the same bench never comes twice in a row where possible */
function osShare(n, keys, cap) { const g = Object.fromEntries(keys.map(k => [k, 0])); for (let left = n, go = true; left && go;) { go = false; for (const k of shuffle(keys)) if (left && g[k] < cap[k]) { g[k]++; left--; go = true; } } return g; }
function osMix(by) { const out = [], q = Object.values(by).map(l => l.slice()); while (q.some(l => l.length)) { const c = q.filter(l => l.length && (!out.length || out[out.length - 1].s !== l[0].s)), p = (c.length ? c : q.filter(l => l.length)).sort((a, b) => b.length - a.length)[0]; out.push(p.shift()); } return out; }
function osBuild() {
  const ks = Object.keys(OC.s).filter(k => OC.s[k] && READY[k]), slides = { para: shuffle(SCP.para), path: [] }, seen = {}; shuffle(SCP.path).forEach(x => { if (!seen[x.g]) { seen[x.g] = 1; slides.path.push(x); } });
  const cap = { micro: STN.length, para: slides.para.length, path: slides.path.length }, g = osShare(OC.n, ks, cap), by = {}, used = new Set();
  if (g.micro) by.micro = shuffle(STN).slice(0, g.micro).map(p => { const two = [p.qs[0], shuffle(p.qs.slice(1).filter(q => !/stand for/.test(q[0])))[0]]; two.forEach(q => used.add(p.id + q[0])); return { s: 'micro', p, qs: two.map(q => ({ q: q[0], a: q[1] })) }; }); // name it first, then something else about it
  ['para', 'path'].forEach(s => { if (g[s]) by[s] = slides[s].slice(0, g[s]).map(x => ({ s, x, qs: [{ q: s === 'path' ? 'What is the diagnosis?' : 'Identify this specimen.', a: x.n, id: x.id }, ...shuffle(osMore(s === 'path' ? QI['f2p-path-' + SC_PATH[x.g]].ma : QI[x.id].ma)).slice(0, 1)] })); });
  const st = osMix(by), ws = [...ks, ...(OC.phar ? ['phar'] : [])], mc = { micro: [], para: OM.map(q => ({ s: 'para', q: q[0], a: q[1], w: q[2] })), path: OT.map(q => ({ s: 'path', q: q[0], a: q[1], w: q[2] })), phar: [] };
  const byP = shuffle(STALL).map(p => shuffle(p.qs.filter(q => !used.has(p.id + q[0]))).map(q => ({ s: 'micro', q: q[0], a: q[1], w: q[2], pic: p.pics[0] }))); for (let i = 0; i < 9; i++) byP.forEach(l => l[i] && mc.micro.push(l[i])); // a different specimen each time first
  const stIds = new Set(st.map(x => x.x && x.x.id)), op = {}; ws.forEach(s => op[s] = shuffle(Q.filter(q => q.w && LEC[q.lec].s === s && LEC[q.lec].g === 'prac' && q.lec !== 'path-p6' && !stIds.has(q.id))).map(q => ({ s, q: q.q, id: q.id, pics: q.pics, open: 1 })));
  const nm = OC.kind === 'mcq' ? OC.w : OC.kind === 'open' ? 0 : Math.round(OC.w / 2), hasM = ws.filter(s => mc[s].length), take = (src, n, keys) => { const h = osShare(n, keys, Object.fromEntries(keys.map(k => [k, src[k].length]))); return keys.flatMap(k => src[k].slice(0, h[k])); };
  const M = nm && hasM.length ? take(Object.assign({}, mc, { micro: mc.micro, para: shuffle(mc.para), path: shuffle(mc.path) }), nm, hasM) : [], wr = [...shuffle(M.map(x => Object.assign(x, { o: shuffle([x.a, ...shuffle(x.w).slice(0, 3)]) }))), ...shuffle(OC.kind === 'mcq' ? [] : take(op, OC.w - M.length, ws))];
  return { st, wr, i: 0, j: 0, at: OC.n ? 'st' : 'wr', t0: now() };
}
/* the bell and the call */
function osCall() {
  if (S.set.bell === 0) return;
  try { const A = osCall.A = osCall.A || new (window.AudioContext || window.webkitAudioContext)(); A.resume(); [[880, 0], [660, .22]].forEach(([f, d]) => { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + d; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(g).connect(A.destination); o.start(t); o.stop(t + .65); }); } catch (x) {}
  try { const u = new SpeechSynthesisUtterance('Shift!'); u.lang = 'en-US'; u.rate = 1.05; speechSynthesis.speak(u); } catch (x) {}
}
function vOsce(r) {
  if (r.p[0] === 'run') { if (!OS) return go('#/osce'); return OS.at === 'st' ? vOsSt() : OS.at === 'mid' ? vOsMid() : OS.at === 'wr' ? vOsWr() : vOsEnd(); }
  const seg = (id, list, v) => `<div class="seg" id="${id}">${list.map(([k, t]) => `<button data-v="${k}" class="${String(v) === String(k) ? 'on' : ''}">${t}</button>`).join('')}</div>`, run = OS && OS.at !== 'end', h = (S.osce || []).slice(-5).reverse();
  const el = view(`<div class="ph"><div><span class="eyebrow">Practical exam</span><h1>امتحان العملي</h1><p>زي اليوم نفسه: ${SOON.length ? 'محطات أطباق مايكرو' : 'محطات فيها أطباق مايكرو ومايكروسكوبات بارا وباثو'}، في كل محطة سؤالين تكتب إجابتهم، ولما الوقت يخلص Shift!‎. وبعدين الجزء النظري من الملفات.</p></div></div>
  ${run ? `<div class="card lgo"><div class="lgo-t"><h3>عندك امتحان شغال</h3><p class="li-s">${OS.at === 'st' ? `واقف عند محطة ${OS.i + 1}` : 'خلصت المحطات'}</p></div><a class="btn pri" href="#/osce/run">${ic('play')} كمّل</a></div>` : ''}
  <div class="card osf"><div><b>عدد المحطات</b><small>العدد الحقيقي لسه مش معروف، فاختار اللي يريحك</small>${seg('o-n', [...(SOON.length ? [5, 10, 16] : [9, 15, 21, 30]).map(n => [n, n]), [0, 'من غير']], OC.n)}</div>
    <div><b>أسئلة النظري</b><small>بعد المحطات على طول</small>${seg('o-w', [[0, 'من غير'], [10, 10], [20, 20], [40, 40]], OC.w)}</div>
    <div><b>نوع النظري</b><small>في الامتحان ممكن ييجي ده أو ده</small>${seg('o-k', [['mix', 'الاتنين'], ['mcq', 'اختيارات'], ['open', 'مقالي']], OC.kind)}</div>
    <div><b>وقت المحطة</b><small>للسؤالين مع بعض، وغيّره زي ما تحب</small><div class="ostep"><button id="o-dn" aria-label="قلل 5 ثواني">−</button><b id="o-t2" role="status">${mmss(osT())}</b><button id="o-up" aria-label="زوّد 5 ثواني">+</button></div></div>
    <div><b>المواد</b><small>${SOON.length ? 'البارا والباثو هيتفتحوا لما نعرف هييجي إيه' : 'اختار اللي عايزه'}</small><div class="seg multi" id="o-s">${['micro', 'para', 'path'].map(k => READY[k] ? `<button data-v="${k}" aria-pressed="${!!OC.s[k]}" class="${OC.s[k] ? 'on' : ''}">${OSA[k]}</button>` : `<button disabled>${OSA[k]} <i class="soon">قريباً</i></button>`).join('')}</div></div>
    <div><b>صوت الجرس</b><small>جرس وصوت بيقول Shift</small>${seg('o-b', [[1, 'شغال'], [0, 'مقفول']], S.set.bell === 0 ? 0 : 1)}</div>
    <button class="btn pri" id="o-go">${ic('play')} <span></span></button></div>
  <div class="grid g2" style="margin-top:16px"><a class="card stat" href="#/lab"><div class="bigico" style="background:var(--violet-soft);color:var(--violet)">${ic('eye')}</div><div><h3>أطباق المايكرو 3D</h3><p>اتدرب عليها براحتك من غير وقت</p></div></a><a class="card stat" href="#/scope"><div class="bigico" style="background:var(--guess-soft);color:var(--guess)">${ic('target')}</div><div><h3>المايكروسكوب</h3><p>${SOON.length ? 'الباثو والبارا، قريباً' : 'سلايدات الباثو والبارا من غير وقت'}</p></div></a></div>
  ${h.length ? `<div class="card" style="margin-top:16px"><h3 style="font-size:16px;margin-bottom:8px">آخر امتحاناتك</h3>${h.map(x => `<div class="acc-row"><span>${new Date(x.t).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}</span><div class="bar"><i style="width:${pct(x.k, x.n)}%;background:var(--crimson)"></i></div><span>${x.k}/${x.n}</span></div>`).join('')}</div>` : ''}`);
  const lab = () => { const any = Object.values(OC.s).some(Boolean) || OC.phar; $('#o-go span').textContent = `ابدأ · ${osMin(OC.n, OC.w)} دقيقة`; $('#o-go').disabled = !(OC.n + OC.w) || !any || (!Object.values(OC.s).some(Boolean) && !OC.w); };
  const on = (id, f) => $$(`#${id} button`, el).forEach(b => b.onclick = () => { f(b.dataset.v); $$(`#${id} button`, el).forEach(x => x.classList.toggle('on', x === b)); lab(); });
  on('o-n', v => OC.n = +v); on('o-w', v => OC.w = +v); on('o-k', v => OC.kind = v); [['#o-dn', -5], ['#o-up', 5]].forEach(([b, d]) => $(b).onclick = () => { S.set.osT = Math.max(30, Math.min(300, osT() + d)); save(); $('#o-t2').textContent = mmss(osT()); lab(); }); on('o-b', v => { S.set.bell = +v; save(); });
  $$('#o-s button', el).forEach(b => b.onclick = () => { const k = b.dataset.v; if (!k) return; if (OC.s[k] && Object.values(OC.s).filter(Boolean).length === 1) return toast('لازم مادة واحدة على الأقل'); const v = OC.s[k] = OC.s[k] ? 0 : 1; b.classList.toggle('on', !!v); b.setAttribute('aria-pressed', !!v); lab(); });
  lab(); $('#o-go').onclick = () => { OS = osBuild(); if (!OS.st.length) OS.at = 'wr'; if (OS.at === 'st' && !OS.wr.length && !OS.st.length) return toast('مفيش أسئلة بالاختيارات دي'); go('#/osce/run'); };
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
  if (x.p) { stageOn(el, x.p, 1); const b = $('#l3', el), t0 = now(), w = () => { if (gone || !b.isConnected) return; if (!b.classList.contains('wait') || now() - t0 > 6000) T.end = T.end || now() + osT() * 1000; else setTimeout(w, 60); }; w(); } else { eyepiece(el, x.x); T.end = T.end || now() + osT() * 1000; } // the clock starts when the specimen shows
  osPrep(T.st[T.i + 1]); osClock(() => T.end || now() + osT() * 1000, shift);
  $$('[data-q]', el).forEach(t => t.oninput = () => { if (!gone) x.qs[t.dataset.q].me = t.value.trim() ? t.value : ''; });
  $('#o-n1').onclick = shift; $('#o-q').onclick = osQuit;
}
function osQuit() { modal(`<h3>تنهي الامتحان؟</h3><p class="muted">هتشوف نتيجة اللي حليته لحد دلوقتي.</p><div class="row" style="margin-top:12px"><button class="btn pri" id="mfin">أيوه، انهيه</button><span class="sp"></span><button class="btn ghost" data-close>أكمّل</button></div>`, m => { $('#mfin', m).onclick = () => { m.remove(); const T = OS; if (T.at === 'st') { T.st = T.st.slice(0, T.i + (T.st[T.i] && T.st[T.i].qs.some(q => q.me) ? 1 : 0)); T.wr = []; } else if (T.at === 'mid') T.wr = []; else T.wr = T.wr.filter(x => x.me); T.at = 'end'; if (T.st.length + T.wr.length) { osSave(); render(); } else { OS = null; go('#/osce'); } }; }); }
function vOsMid() { const T = OS; view(`<div class="lab"><div class="card pad-l osm"><span class="eyebrow">Part 2</span><h1>خلصت المحطات</h1><p>فاضل النظري: ${nq(T.wr.length)} في ${osMin(0, T.wr.length)} دقيقة. هنا تقدر تتنقل بين الأسئلة وترجع لأي سؤال.</p><button class="btn pri" id="o-w2">${ic('play')} ابدأ النظري</button></div></div>`); $('#o-w2').onclick = () => { T.at = 'wr'; render(); }; }
function vOsWr() {
  const T = OS, x = T.wr[T.j], last = T.j === T.wr.length - 1; T.wend = T.wend || now() + T.wr.length * WR_S * 1000; const pics = x.pics || (x.pic ? [x.pic] : []);
  const el = view(`<div class="ses" data-s="${x.s}"><div class="ses-top"><button class="btn sm ghost" id="o-q">${ic('x')} إنهاء</button><div class="pr"><i style="width:${pct(T.wr.filter(y => y.me).length, T.wr.length)}%"></i></div><span class="n">${T.j + 1} / ${T.wr.length}</span><span class="tmr" id="tmr" role="timer"></span></div>
    <div class="card qcard"><div class="qmeta"><span class="badge">${OSN[x.s]}</span>${x.open ? '<span class="pill">Written</span>' : ''}</div><p class="qtext">${esc(x.q)}</p>${pics.length ? `<div class="qpics">${pics.map(p => `<img src="${p}" alt="figure">`).join('')}</div>` : ''}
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
const osAll = () => [...OS.st.flatMap((x, i) => x.qs.map((q, k) => Object.assign(q, { s: x.s, p: x.p, x: x.x, self: true, no: `محطة ${i + 1} · سؤال ${k + 1}` }))), ...OS.wr.map((x, i) => Object.assign(x, { no: `نظري ${i + 1}`, self: !!x.open }))];
const osRes = x => x.me ? x.self ? x.r || 'wait' : x.me === x.a ? 'ok' : 'bad' : 'bad';
const osPts = r => r === 'ok' ? 1 : r === 'g' ? .5 : 0;
function osSave() {
  const T = OS, A = osAll(), k = A.reduce((n, x) => n + osPts(osRes(x)), 0); S.osce = (S.osce || []).filter(x => x.t !== T.t0); S.osce.push({ t: T.t0, k, n: A.length }); S.osce = S.osce.slice(-20);
  A.forEach(x => { const r = osRes(x), id = x.id; if (r === 'wait' || x.saved === r) return; if (!x.saved) { const d = today(); if (!id) S.days[d] = (S.days[d] || 0) + 1; } x.saved = r; if (id) record(id, r, ''); }); save();
}
function vOsEnd() {
  const T = OS, A = osAll();
  const el = view(`<div class="lab"><div class="card lend" id="o-sum"></div><div class="card" id="o-by" style="margin-top:14px"></div><div class="row" style="margin:22px 0 10px"><h3 style="font-size:17px">راجع إجاباتك</h3><span class="sp"></span><div class="seg" id="o-f"><button data-v="bad" class="on">الغلط واللي محتاج تقييم</button><button data-v="all">الكل</button></div></div><div class="rlist" id="o-l"></div></div>`);
  let f = 'bad'; const first = new Set(A.filter(x => osRes(x) !== 'ok'));
  const top = () => { const k = A.reduce((n, x) => n + osPts(osRes(x)), 0), w = A.filter(x => osRes(x) === 'wait').length, p = pct(k, A.length), by = {}; A.forEach(x => { const b = by[x.s] = by[x.s] || { k: 0, n: 0 }; b.n++; b.k += osPts(osRes(x)); });
    $('#o-sum').innerHTML = `${ring(p, p >= 70 ? 'var(--ok)' : p >= 50 ? 'var(--guess)' : 'var(--bad)')}<div><h2>${w ? 'فاضل تقيّم إجاباتك المكتوبة' : p >= 85 ? 'عاش! مستوى ممتاز' : p >= 60 ? 'شغل حلو، كمّل' : 'راجع الغلط وعيد تاني'}</h2><p class="li-s">${k} من ${A.length}${w ? ` · ${nq(w)} مستني تقييمك` : ''}</p></div><span class="sp"></span><a class="btn pri" href="#/osce">${ic('review')} امتحان جديد</a>`;
    $('#o-by').innerHTML = Object.entries(by).map(([s, v]) => `<div class="acc-row" data-s="${s}"><span>${OSN[s]}</span><div class="bar"><i style="width:${pct(v.k, v.n)}%;background:var(--s)"></i></div><span>${v.k}/${v.n}</span></div>`).join(''); };
  const list = () => { $('#o-l').innerHTML = A.map((x, i) => { if (f === 'bad' && !first.has(x)) return ''; const r = osRes(x), pic = x.p ? x.p.pics[0] : x.x ? x.x.pics[0] : x.pics ? x.pics[0] : x.pic;
      return `<div class="card osr" data-r="${r}"><div class="row"><b>${x.no}</b><span class="pill">${OSN[x.s]}</span><span class="sp"></span><b style="color:var(--${r === 'ok' ? 'ok' : r === 'bad' ? 'bad' : 'guess'})">${r === 'ok' ? 'صح' : r === 'g' ? 'جزء' : r === 'wait' ? 'قيّم نفسك' : x.me ? 'غلط' : 'سبته'}</b></div><div class="osr-b">${pic ? `<img src="${pic}" alt="" loading="lazy">` : ''}<div dir="ltr"><p class="q">${esc(x.q)}</p>${x.me ? `<p class="me">You: ${esc(x.me)}</p>` : ''}${x.open ? `<div class="model">${maHtml(QI[x.id])}</div>` : `<div class="model">${esc(x.a)}</div>`}</div></div>
        ${x.self && x.me ? `<div class="selfg">${[['ok', 'ok', 'عرفتها'], ['g', 'guess', 'عرفت جزء'], ['bad', 'bad', 'غلط']].map(([v, c, t]) => `<button class="btn sm ${r === v ? 'on' : ''}" data-i="${i}" data-g="${v}" style="color:var(--${c})">${t}</button>`).join('')}</div>` : ''}</div>`; }).join('') || '<p class="muted">مفيش غلط، عاش!</p>';
    $$('[data-g]', el).forEach(b => b.onclick = () => { A[b.dataset.i].r = b.dataset.g; osSave(); top(); const y = scrollY; list(); scrollTo(0, y); }); $$('.osr img', el).forEach(i => i.onclick = () => lightbox(i.src)); };
  $$('#o-f button', el).forEach(b => b.onclick = () => { f = b.dataset.v; $$('#o-f button', el).forEach(o => o.classList.toggle('on', o === b)); list(); });
  top(); list();
}
