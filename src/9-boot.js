/* ---------- boot ---------- */
function boot() {
applyTheme(); shell(); topBtn();
addEventListener('hashchange', e => { try { PREVH = new URL(e.oldURL).hash || '#/'; } catch (x) {} render(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); } else if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && route().v !== 'session') { e.preventDefault(); palette(); } });
render(); { const p = $('#pre'); if (p) p.remove(); delete document.documentElement.dataset.pre; }
syncBoot();
setTimeout(syncTip, 6500);
// the reading fonts are fetched while nothing is happening, so the first summary does not have to wait for them
setTimeout(() => { ['400 16px "Readex Pro"', '400 16px Bricolage', '400 16px Rakkas'].forEach(f => { try { document.fonts.load(f).catch(() => {}); } catch (e) {} }); }, 1500);
}
/* temporary passcode page: nothing of the app is drawn before the right code; a device that opened it once stays open */
async function lockHash(code) {
  const hex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)), 'PBKDF2', false, ['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hex(LOCK.salt), iterations: LOCK.n }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join('');
}
function lockPage() {
  applyTheme();
  document.body.insertAdjacentHTML('afterbegin', `<main class="lockp"><form class="card"><span class="mark">S</span><h1 dir="ltr">Shift!</h1><p id="lk-l">الموقع مقفول دلوقتي. اكتب كود الدخول.</p>
    <input id="lk" type="password" autocomplete="current-password" aria-labelledby="lk-l" aria-describedby="lk-e" dir="ltr"><p class="lk-e" id="lk-e" role="alert"></p><button class="btn pri">دخول</button></form></main>`);
  const f = $('.lockp form'), i = $('#lk'), e = $('#lk-e'), b = $('button', f); i.focus();
  f.onsubmit = async ev => {
    ev.preventDefault(); if (!i.value.trim() || b.disabled) return; b.disabled = true; e.textContent = '';
    let ok = false; try { ok = await lockHash(i.value) === LOCK.hash; } catch (x) { e.textContent = 'المتصفح ده مش قادر يتأكد من الكود. افتح الموقع من متصفح تاني.'; b.disabled = false; return; }
    b.disabled = false;
    if (!ok) { e.textContent = 'الكود غلط، جرّب تاني.'; i.select(); return; }
    try { localStorage.setItem('mmr-pass', LOCK.hash); } catch (x) {}
    $('.lockp').remove(); boot();
  };
}
let passed = !LOCK; try { passed = passed || localStorage.getItem('mmr-pass') === LOCK.hash; } catch (x) {}
if (passed) boot(); else lockPage();
