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
