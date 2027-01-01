/* ---------- how many people use the site ----------
   Each device sends a random number when the site is opened, or opened again after 15 minutes away (no name, no progress). The page #/visitors shows the totals; it is not linked from the menus. */
const V_URL = SYNC_URL + '/visits';
function vCount() {
  if (location.protocol !== 'https:' || /Headless/.test(navigator.userAgent)) return;
  try { let v = JSON.parse(localStorage.getItem('shift-v') || '{}'); if (!v.id) v = { id: [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('') };
    const again = v.d !== today() || now() - (v.t || 0) > 9e5; v.t = now(); localStorage.setItem('shift-v', JSON.stringify(v)); if (!again || vCount.busy) return;
    vCount.busy = true; fetch(V_URL, { method: 'POST', body: v.id }).then(r => { if (r.ok) { v.d = today(); localStorage.setItem('shift-v', JSON.stringify(v)); } }).catch(() => {}).finally(() => { vCount.busy = false; }); } catch (e) {}
}
addEventListener('load', () => setTimeout(vCount, 2500));
document.addEventListener('visibilitychange', () => { if (!document.hidden) return vCount(); try { const v = JSON.parse(localStorage.getItem('shift-v')); if (v) { v.t = now(); localStorage.setItem('shift-v', JSON.stringify(v)); } } catch (e) {} }); // a tab left open overnight still counts the next day
async function vVisitors() {
  const el = view('<div class="osx"><h1>زوار الموقع</h1><div class="card pad-l" id="v-b"><p class="muted">بيحمّل…</p></div></div>'), b = $('#v-b', el);
  let j = null; try { const r = await fetch(V_URL, { cache: 'no-store' }); if (r.ok) j = await r.json(); } catch (e) {}
  if (!b.isConnected) return; if (!j) { b.innerHTML = '<p class="muted">مقدرتش أجيب الأرقام، جرب تاني كمان شوية.</p>'; return; }
  const by = Object.fromEntries(j.days.map(x => [x.d, x.n])), L = [...Array(14)].map((_, i) => { const d = new Date(j.today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - i); return d.toISOString().slice(0, 10); }), first = j.days.length ? j.days[0].d : j.today, top = Math.max(1, ...j.days.map(x => x.n));
  b.innerHTML = `<div class="v3">${[['النهارده', by[j.today] || 0], ['آخر 7 أيام', j.week], ['من البداية', j.all]].map(([t, n]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    ${L.filter(d => d >= first).map(d => `<div class="acc-row"><span>${new Date(d + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}</span><div class="bar"><i style="width:${(by[d] || 0) / top * 100}%;background:var(--crimson)"></i></div><span>${by[d] || 0}</span></div>`).join('')}
    <p style="margin:16px 0 0"><b>${(j.days.find(x => x.d === j.today) || {}).o || 0}</b> زيارة النهارده · <b>${j.back || 0}</b> جهاز رجع في يوم تاني</p>
    <p class="li-s" style="margin-top:10px">الرقم بيعد الأجهزة: اللي بيفتح من الموبايل واللابتوب بيتحسب اتنين. الزيارة بتتحسب لما حد يفتح الموقع بعد ربع ساعة أو أكتر.</p>`;
}
