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
  if (first) { el.dataset.k = 'off'; bgs.forEach(x => x.classList.remove('on')); busy = true; el.classList.add('in1'); if (pre) el.classList.add('noup'); const go1 = () => { if (dead) return; bgs[SHI].classList.add('warm'); drop(im[SHI], SHIFTS[SHI], was + (pre ? 60 : 380)); setTimeout(() => { busy = false; el.classList.add('up'); io.observe(el); }, was + 1000); }; im[SHI].classList.remove('on'); Promise.all([im[SHI].decode(), need(SHIFTS[SHI])]).then(go1, go1); } else { el.classList.add('up'); io.observe(el); }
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
