/* ---------- the pulse: your days as a heartbeat ----------
   One beat per day, as tall as the questions solved that day. A light runs along the line and redraws it.
   The moving parts are plain sliding layers, and they stop whenever the panel is off the screen. */
function pulseHtml(head = true) {
  const all = agg(Q.map(q => q.id)), td = S.days[today()] || 0, goal = S.set.goal || 40, sk = streak(), dn = due().length, p = pct(all.done, Q.length);
  const say = !all.done ? 'كل يوم تذاكر فيه بيعلّي النبضة بتاعته. ابدأ بأول سؤال.' : td >= goal ? 'خلّصت هدف النهارده. النبض في السما!' : td ? `فاضل ${nq(goal - td)} وتخلّص هدف النهارده.` : 'لسه محلتش حاجة النهارده. سؤال واحد يرجّع النبض.';
  return `<section class="pl" aria-label="تقدمك"><div class="pl-in">
    <div class="pl-h"><div>${head ? '<h2>نبض مذاكرتك</h2>' : ''}<p>${say}</p></div>
      <div class="pl-n"><span><b>${td}<i>/${goal}</i></b>النهارده</span><span><b>${p}%</b>من البنك</span><span><b>${all.acc}%</b>دقتك</span><span><b>${sk}</b>ستريك</span></div></div>
    <div class="pl-e" role="img" aria-label="عدد الأسئلة اللي حليتها كل يوم في الأيام اللي فاتت"></div>
    <div class="pl-s">${D.subjects.map(s => { const ids = idsOfS(s.id), a = agg(ids), q = pct(a.done, ids.length); return `<a class="pt" data-k="${s.id}" data-p="${q}" href="#/bank/${s.id}"><b>${esc(s.code)}</b><span class="pt-l"><i style="transform:scaleX(${q / 100})"></i><img src="img/home/s_${s.id}.webp" alt="" width="132" height="132" decoding="async" style="left:${q}%"></span><em>${q}%</em></a>`; }).join('')}</div>
    ${dn ? `<a class="btn pl-d" href="#/cards?due=1">${ic('review') || ic('cards')} راجع ${nq(dn)} مستنيينك</a>` : ''}
  </div></section>`;
}
function pulseOn() {
  const el = $('.pl'), box = el && $('.pl-e', el); if (!box) return; const calm = CALM(); let run = [], seen = false, rolled = false, W0 = 0;
  const draw = () => {
    const W = box.clientWidth; if (!W || W === W0) return; W0 = W; run.forEach(a => a.cancel()); run = [];
    const H = 132, n = W < 640 ? 7 : 14, step = W / n, base = 92, goal = S.set.goal || 40, v = W < 640 ? .8 : 1;
    const days = [...Array(n)].map((_, i) => { const t = now() - (n - 1 - i) * DAY; return { n: S.days[today(t)] || 0, d: i === n - 1 ? 'النهارده' : new Date(t).toLocaleDateString('ar-EG', { weekday: 'short' }) }; });
    const P = [[0, base]], fresh = days.every(d => !d.n); // nobody's first look should be a flat line
    days.forEach((d, i) => { const x = step * (i + .5), k = d.n ? .42 + .58 * Math.min(1, d.n / goal)  : fresh ? .55 : .2, u = Math.min(step / 62, 1.25) * v; // p wave, spike, dip, t wave
      [[-26, 0], [-21, -7 * k], [-16, 0], [-9, 0], [-6, 8 * k], [0, -74 * k], [6, 26 * k], [10, 0], [17, 0], [23, -12 * k], [29, 0]].forEach(([a, b]) => P.push([x + a * u, base + b])); });
    P.push([W, base]);
    const dd = 'M' + P.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), svg = c => `<svg class="${c}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path class="gl" d="${dd}"/><path d="${dd}"/></svg>`;
    box.innerHTML = `${svg('e0')}<div class="e-w"><div class="e-i">${svg('e1')}</div></div><u></u><div class="e-d">${days.map(d => `<span${d.n ? ' class="on"' : ''}><b>${d.n || ''}</b>${d.d}</span>`).join('')}</div>`;
    if (calm) { box.classList.add('still'); return; }
    const T = Math.max(5200, W * 6), o = { duration: T, iterations: Infinity };
    run = [$('.e-w', box).animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], o), $('.e-i', box).animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], o),
      $('u', box).animate(P.map(q => ({ transform: `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`, offset: Math.min(1, q[0] / W) })), o)];
    if (!seen) run.forEach(a => a.pause());
  };
  const roll = () => { // each disc rolls along its track to where you have reached
    if (rolled || calm) return; rolled = true;
    $$('.pt', el).forEach((t, i) => { const im = $('img', t), l = $('.pt-l', t).clientWidth * t.dataset.p / 100, go = { duration: 900 + t.dataset.p * 6, delay: i * 90, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' };
      im.animate([{ transform: `translateX(${-l - 50}px) rotate(${-(l + 50) / (im.clientWidth / 2) * 57.3}deg)` }, { transform: 'none' }], go); $('i', t).animate([{ transform: 'scaleX(0)' }, { transform: `scaleX(${t.dataset.p / 100})` }], go); });
  };
  const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run.forEach(a => seen ? a.play() : a.pause()); if (seen) roll(); }, { threshold: .15 });
  const ro = new ResizeObserver(draw); ro.observe(box); io.observe(el);
  cleanup.push(() => { io.disconnect(); ro.disconnect(); run.forEach(a => a.cancel()); });
}
