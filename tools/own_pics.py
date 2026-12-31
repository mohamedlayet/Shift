"""2026-12-31: questions keep only pictures that are in the college's own PDFs (checked by image match, then by eye).
Questions that mean nothing without a removed picture are parked whole in data/held_pictures.json."""
import json, os, re, glob, copy
from PIL import Image
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
d = json.load(open(P + 'data/final_q.json', encoding='utf8')); Q = {q['id']: q for q in d['questions']}; orig = copy.deepcopy(Q)
KEEP = {'pp2_' + x for x in '''p02_abscess p02_suppurative_micro p03_carbuncle p03_furuncle p04_cellulitis p05_appendicitis_micro p06_tb_1 p07_bilharzial p07_sarcoidosis p08_cloudy_gross
 p08_gran_gross p08_gran_micro p09_fatty_gross p09_fatty_micro2 p10_endometrial_hyperplasia p10_hyalinosis_capsule p10_hyalinosis_vessel p10_renal_hypertrophy p11_bladder_metaplasia p11_bronchi_metaplasia
 p12_intestinal_adenoma p12_papilloma_gross p12_papilloma_micro p13_lipoma_gross p13_lipoma_micro1 p13_lipoma_micro2 p13_tubular_adenoma p14_leiomyoma_micro p15_f4_leiomyoma_jar p15_f5_leiomyoma_jar p16_s1_lipoma_jar
 p17_bcc_gross p17_bcc_micro p17_scc_one p17_scc_micro p18_adeno_fungating p18_adeno_micro1 p18_adeno_ulcer p19_rhabdo_gross p19_rhabdo_micro1 p20_leiosarc_gross p21_fibro_micro2 p22_cloudy_extra'''.split()}
DROP_ML = {'ml2_' + x for x in '''1_p25_msa 2_p10_b_anthracis 2_p12_ecoli_mac 2_p13_kleb_mac 2_p14_salm_shig_mac 2_p16_citrate 2_p17_indole 2_p20_moulds_hyphae 2_p21_rabies 2_p26_oven1 2_p29_seitz1 2_p32_plasma2 2_p33_flame'''.split()}
KEEP |= {os.path.basename(p)[:-5] for p in glob.glob(P + 'img/ml2_*.webp')} - DROP_ML
# the college shows one patient; the site's picture had a second one beside it
s = P + 'img/pp2_p17_scc_gross.webp'
if os.path.exists(s):
    im = Image.open(s); im.crop((0, int(im.height * .03), int(im.width * .405), int(im.height * .97))).save(P + 'img/pp2_p17_scc_one.webp', quality=92)
pic = lambda *n: [f'img/{x}.webp' for x in n]
def setq(i, q=None, pics=None, ma=None):
    if q: Q[i]['q'] = q
    if pics is not None: Q[i]['pics'] = pics
    if ma: Q[i]['ma'] = ma
setq('f2p-ml-15', pics=pic('ml2_1_p34_msa_pos1')); setq('f2p-path-23', pics=pic('pp2_p17_scc_one', 'pp2_p17_scc_micro'))
for i in ('f2p-ml-38', 'f2p-ml-4', 'f2p-ml-50'): Q[i].pop('pics', None)  # these figures print the answer
setq('f2p-path-5', 'Identify the appendix slide and describe the microscopic picture.', ma=[m for m in Q['f2p-path-5']['ma'] if not m.startswith('Gross appearance')])
setq('f2p-path-15', 'Barrett\'s esophagus: state the type of metaplasia, epithelial change, and cause.')
setq('f2e-pt-60', 'Male patient, 50 years old, presented with an inflamed and swollen joint. His uric acid level is above the normal range. What is the underlying mechanism explaining this condition?')
setq('para-proto-41', Q['para-proto-41']['q'].replace('The figure was found in his stool, with excess fat and mucus but no blood.', 'His stool has excess fat and mucus but no blood.'))
# Parasitology practical: one question per organism, asked in words
CY = 'state its practical details (Habitat, D.H., I.H., D.S., I.S., MOI).'; MI = 'state its medical importance / diseases transmitted.'
PA = {1: ('Heterophyes heterophyes', CY), 8: ('Hymenolepis nana', CY), 11: ('Hymenolepis diminuta', CY), 15: ('Dipylidium caninum', CY), 18: ('Ascaris lumbricoides', CY), 23: ('Giardia lamblia', CY), 25: ('Trichomonas vaginalis', CY),
      4: ('Pirenella conica snail', 'state its medical importance.'), 5: ('Bulinus truncatus snail', 'state its medical importance.'), 6: ('Biomphalaria alexandrina snail', 'state its medical importance.'), 7: ('Lymnaea cailliaudi snail', 'state its medical importance.'),
      26: ('Culex', MI), 49: ('Anopheles', MI), 27: ('Aedes', MI), 34: ('Fleas (e.g. Pulex irritans)', MI), 37: ('Lice (Pediculus)', MI), 40: ('Bed bug (Cimex lectularius)', 'state its habitat, medical importance, and disease transmission.'),
      43: ('Scabies', 'name the causative organism and mode of transmission.'), 44: ('Crusted (Norwegian) scabies', 'state the causative organism, mode of infection, and who is most affected.'), 45: ('Sarcoptes scabiei', 'state its habitat / most common sites and mode of infection.'),
      46: ('House dust mite', 'state its medical importance.'), 47: ('Demodex folliculorum', 'state its habitat and the disease it causes.')}
for n, (name, ask) in PA.items():
    q = Q[f'f2p-pa-{n}']; q['q'] = f'{name}: {ask}'; q['ma'] = q['ma'][1:]; q.pop('pics', None); q.pop('x', None)  # the notes were about the photo
# Pharmacology practical
for q in d['questions']:
    if q['lec'].startswith('phar-p'): q.pop('pics', None)
ph = lambda n, q, **k: setq(f'f2p-phar-{n}', q, **k); AB = lambda n: [m.replace('Top tracing (', 'A (').replace('Bottom tracing (', 'B (') for m in Q[f'f2p-phar-{n}']['ma']]
ph(14, 'Define a prescription and list all 9 parts of a standard prescription.'); ph(24, 'Define Agonist, Antagonist, Partial Agonist, and Inverse Agonist (with examples).')
ph(28, 'An antagonist shifts the agonist’s dose-response curve to the right in parallel. Name the type of antagonism and state what happens to Emax and ED50 (potency).')
ph(29, 'An antagonist shifts the agonist’s dose-response curve downward. Name the type of antagonism and state what happens to Emax and ED50.')
ph(30, 'Experiment 2: a stimulatory unknown contracts the isolated rabbit jejunum, and atropine blocks its effect just as it blocks ACh. What is the unknown?')
ph(31, 'Experiment 2: a stimulatory unknown still contracts the isolated rabbit jejunum after atropine has blocked ACh. What is the unknown?')
for n, b, r in ((32, 'phentolamine', 'phenylephrine is blocked'), (33, 'propranolol', 'isoprenaline is blocked'), (34, 'phentolamine and propranolol together', '')):
    ph(n, f'Experiment 3: an inhibitory unknown is tested on the isolated rabbit jejunum with {b}. What is the unknown if its effect is (A) blocked, (B) not blocked{" while " + r if r else ""}?', ma=AB(n))
HOLD = {'f2p-phar-23', 'f2p-phar-26'} | {q['id'] for q in d['questions'] if q['lec'] == 'path-p6' or re.match(r'f2p-pa-(\d+)$', q['id']) and int(q['id'][7:]) not in PA}
for q in d['questions']:
    if q['id'] in HOLD or not q.get('pics'): continue
    k = [p for p in q['pics'] if os.path.basename(p)[:-5] in KEEP]
    if not k and q['id'] not in ('f2e-pt-60', 'para-proto-41', 'f2p-path-15'): HOLD.add(q['id']); continue
    if k: q['pics'] = k
    else: q.pop('pics')
json.dump([orig[i] for i in orig if i in HOLD], open(P + 'data/held_pictures.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
d['questions'] = [q for q in d['questions'] if q['id'] not in HOLD]; lec = {q['lec'] for q in d['questions']}; d['lectures'] = [l for l in d['lectures'] if l['id'] in lec]
json.dump(d, open(P + 'data/final_q.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
use = {p for q in d['questions'] for p in q.get('pics', [])} | {f'img/{x}.webp' for x in re.findall(r'(?:ml2|pp2)_\w+', open(P + 'src/6c-lab.js', encoding='utf8').read())}
gone = [p for p in glob.glob(P + 'img/*.webp') if 'img/' + os.path.basename(p) not in use]
json.dump([os.path.basename(p) for p in gone], open(os.environ['OUT'], 'w'))
import collections
print('questions', len(d['questions']), 'parked', len(HOLD), collections.Counter(orig[i]['lec'] for i in HOLD)); print('pictures used', len(use), 'unused', len(gone)); print('missing', [u for u in use if not os.path.exists(P + u)])
print('max pics', max(len(q.get('pics', [])) for q in d['questions'])); print([(q['id'], q['q'][:90]) for q in d['questions'] if not q.get('pics') and re.search(r'shown|figure|tracing|image', q['q'], re.I)])
