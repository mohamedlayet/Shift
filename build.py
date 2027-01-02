"""Build the site: python build.py  ->  index.html
reads data/ (questions, summaries, fonts, images) and src/ (app.css + *.js, joined in name order; 9-boot.js last)
"""
import sys, os, re, json, base64, glob
sys.stdout.reconfigure(encoding='utf-8')
PROJ = os.path.dirname(os.path.abspath(__file__))
SCR = os.path.join(PROJ, 'data')
CACHE = os.path.join(SCR, 'assets')
SRC = os.path.join(PROJ, 'src')

# ---------- subjects & lectures ----------
SUBJECTS = [
    {'id': 'micro', 'name': 'Microbiology', 'short': 'Micro', 'code': 'Micro'},
    {'id': 'para', 'name': 'Parasitology', 'short': 'Para', 'code': 'Para'},
    {'id': 'path', 'name': 'Pathology', 'short': 'Path', 'code': 'Path'},
    {'id': 'phar', 'name': 'Pharmacology', 'short': 'Pharma', 'code': 'Pharma'},
]
# practical + final bank (2026-12-30). The mid-module bank is kept in data/midmodule/, not built.
BANK = json.load(open(os.path.join(SCR, 'final_q.json'), encoding='utf-8'))
lectures, qs = BANK['lectures'], BANK['questions']
from collections import Counter
c = Counter(q['lec'] for q in qs)
assert len({q['id'] for q in qs}) == len(qs) and set(c) == {l['id'] for l in lectures}
# 2027-01-01: groups hidden in the app while their questions are being reviewed.
# To reopen the theory questions: CLOSED = []
CLOSED = ['final']
n_open = sum(next(l for l in lectures if l['id'] == q['lec'])['g'] not in CLOSED for q in qs)
for q in qs:
    for p in q.get('pics', []): assert os.path.exists(os.path.join(PROJ, p)), p
for l in lectures: print(f"  {l['id']:9} {c[l['id']]:4}  {l['title']}")

# ---------- summaries ----------
G = json.load(open(os.path.join(SCR, 'guide_sum.json'), encoding='utf-8'))
G.update(json.load(open(os.path.join(SCR, 'micro_sum.json'), encoding='utf-8')))
P = json.load(open(os.path.join(SCR, 'phar_sum.json'), encoding='utf-8'))
AR = {'guide': 'الشرح', 'req': 'المطلوب في الامتحان', 'alerts': 'تنبيهات الدكتور', 'sheet': 'مراجعة سريعة'}
# 2026-12-13 trim (all but pharma): drop the meta "exam requirements" section and cut long
# explanation bullets / paragraphs down to their core sentence(s)
_SPL = re.compile(r'(?<!e\.g)(?<!i\.e)(?<!vs)(?<!\bDr)(?<=[.!?])\s+(?=[A-Z<(])')
def _short(h, lim=110):
    if len(re.sub('<[^>]+>', '', h)) <= lim: return h
    out = ''
    for s in _SPL.split(h):
        out = (out + ' ' + s).strip()
        if len(re.sub('<[^>]+>', '', out)) >= lim * 0.6: break
    out += '</b>' * max(0, out.count('<b>') - out.count('</b>'))
    out += '</i>' * max(0, out.count('<i>') - out.count('</i>'))
    return out
# 2026-12-13 low-value guide blocks (block index, or "block.item"): field definitions, lead-ins, filler
DEL = {'para-1': '1 5 8 11 14 17', 'para-2': '1', 'para-4': '13',
       'path-1': '0 1 3 11 14 17 25 26', 'path-2': '1.0', 'path-3': '1.0 3 15', 'path-4': '1 5',
       'micro-1': '1 2 3 6 10 17', 'micro-2': '4 10 20 26', 'micro-3': '1 13 27 38'}
for k, v in G.items():
    for s in v['secs']:
        if s['kind'] != 'guide': continue
        d = set(DEL.get(k, '').split()); nb = []
        for i, bl in enumerate(s['blocks']):
            if str(i) in d: continue
            if bl['t'] == 'p' and not re.sub('<[^>]+>|\\s', '', bl['h']): continue
            if bl['t'] == 'list': bl['items'] = [it for j, it in enumerate(bl['items']) if f'{i}.{j}' not in d]
            nb.append(bl)
        s['blocks'] = nb
for v in G.values():
    v['secs'] = [s for s in v['secs'] if s['kind'] != 'req']
    for s in v['secs']:
        if s['kind'] != 'guide': continue
        for bl in s['blocks']:
            if bl['t'] == 'p': bl['h'] = _short(bl['h'])
            elif bl['t'] == 'table': bl['rows'] = [r if ri == 0 and not bl.get('nohead') else [_short(c, 120) for c in r] for ri, r in enumerate(bl['rows'])]
            elif bl['t'] == 'list':
                for it in bl['items']: it['h'] = _short(it['h'])
sums = []
for k, v in G.items():
    s, n = k.split('-')
    for sec in v['secs']: sec.setdefault('ar', AR.get(sec['kind'], ''))
    sums.append({'id': k, 's': s, 'lab': 'Extra' if k == 'path-4' else f'Lec {n}', 'title': v['title'], 'lecs': [] if k == 'path-4' else [k],
                 'extra': k == 'path-4', 'secs': v['secs']})
ph = P['phar']
sums.append({'id': 'phar', 's': 'phar', 'lab': 'Lec 1–4', 'title': ph['title'], 'intro': ph['intro'], 'credit': ph['credit'],
             'lecs': ['phar-1', 'phar-34'], 'secs': ph['secs']})
order = {'micro': 0, 'para': 1, 'path': 2, 'phar': 3}
sums.sort(key=lambda s: (order[s['s']], s['extra'] if 'extra' in s else False, s['id']))

data = {'subjects': SUBJECTS, 'lectures': lectures, 'questions': qs, 'sums': sums, 'closed': CLOSED}

# ---------- assemble ----------
import hashlib
ver = lambda b: hashlib.sha1(b).hexdigest()[:10]
FONTS = [('Bricolage', 400, 'normal', 'bricolage-800'), ('Rakkas', 400, 'normal', 'rakkas-400'), ('Readex Pro', '300 700', 'normal', 'readex-var'), ('Instrument Serif', 400, 'italic', 'sig-serif'), ('Cairo', '600 800', 'normal', 'sig-sans')]
ff = ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{st};font-display:swap;src:url(fonts/{f}.woff2) format('woff2')}}\n" for n, w, st, f in FONTS)
css = ff + open(os.path.join(SRC, 'app.css'), encoding='utf-8').read()
js = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(SRC, '*.js'))))
# the questions are handed over as text: browsers read that much faster than a huge object
data_js = 'window.MMR=JSON.parse(' + json.dumps(json.dumps(data, ensure_ascii=False, separators=(',', ':')), ensure_ascii=False).replace('\u2028', '\\u2028').replace('\u2029', '\\u2029') + ');'
for f, s in (('data.js', data_js), ('app.js', js)): open(os.path.join(PROJ, f), 'w', encoding='utf-8', newline='\n').write(s)
icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23D8304C'/%3E%3Cstop offset='1' stop-color='%238E1430'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='40' height='40' rx='12' fill='url(%23g)'/%3E%3Cpath d='M7 21.5h5.6l3.2-9 5 15.5 3.1-6.5H33M28.4 16.9 33 21.5l-4.6 4.6' fill='none' stroke='white' stroke-width='3.1' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
html = f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Shift!</title>
<meta name="claude:search" content="A study app for medical students revising for the practical and final exams in microbiology, parasitology, pathology and pharmacology. Students read lecture summaries, answer a multiple-choice question bank, take timed mock exams, flip flashcards and review their mistakes. Mixed Arabic and English interface with a crimson header, subject emblems and an istighfar break page where a tree grows as you tap. Similar to a question bank or revision app.">
<meta name="description" content="Shift! · Foundation 2: {n_open} {'practical' if CLOSED else 'practical and final'} exam questions, lecture summaries, mock exams, flashcards and spaced review. Made by Mohamed Ellayet.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#C41E3A">
<link rel="icon" href="{icon}">
<link rel="apple-touch-icon" href="img/icon/180.png">
<meta name="apple-mobile-web-app-title" content="Shift!">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Shift!">
<meta property="og:title" content="Shift!">
<meta property="og:description" content="أسئلة وملخصات ومعمل 3D لـ Foundation 2">
<meta property="og:url" content="https://mohamedlayet.github.io/Shift/">
<meta property="og:image" content="https://mohamedlayet.github.io/Shift/img/icon/share.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Shift! Foundation 2">
<meta name="twitter:card" content="summary_large_image">
<script>/* an iPhone keeps a home-screen app's saved progress apart from Safari's, so only the others open as an app */if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){{var mf=document.createElement('link');mf.rel='manifest';mf.href='manifest.webmanifest';document.head.appendChild(mf)}}</script>
<link rel="preload" href="fonts/bricolage-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/readex-var.woff2" as="font" type="font/woff2" crossorigin>
<script>try{{var s=JSON.parse(localStorage.getItem('mmr-v3')||'{{}}').set||{{}},t=s.theme||'auto';document.documentElement.dataset.accent=s.accent||'crimson';document.documentElement.dataset.theme=t==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t}}catch(e){{}}if(!location.hash||location.hash==='#/'){{document.documentElement.dataset.pre=1;window.PRE0=performance.now()}}</script>
<style>
{css}
</style>
</head>
<body>
<noscript><bdi>Shift!</bdi> محتاج JavaScript يكون شغال.</noscript>
<div id="pre" aria-hidden="true"><div class="sh" data-k="off"><div class="sh-in"><p class="sh-w go"><span>{''.join(f'<i{" class=ex" if c == "!" else ""} style="--i:{i}"><b>{c}</b></i>' for i, c in enumerate('SHIFT!'))}</span></p></div></div></div>
<script>try{{if(sessionStorage.getItem('mmr-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches){{document.querySelector('#pre .sh').dataset.k='micro';document.querySelector('#pre .sh-w').classList.remove('go')}}}}catch(e){{}}</script>
<script defer src="data.js?v={ver(data_js.encode())}"></script>
<script defer src="app.js?v={ver(js.encode())}"></script>
</body>
</html>
"""
dst = os.path.join(PROJ, 'index.html')
open(dst, 'w', encoding='utf-8').write(html)
print('wrote', dst, round(os.path.getsize(dst) / 1024), 'KB ·', len(sums), 'summaries')
