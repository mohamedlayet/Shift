// Mid-Module Revision · progress sync. One row per sync code; only a hash of the code is stored.
const ORIGINS = ['https://mohamedlayet.github.io', 'http://localhost:8766'];
const MAX = 600000, SNAP = 6 * 36e5, KEEP = 6;
const CODE = /^[0-9A-HJKMNP-TV-Z]{12}$/;
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mmr:' + s)))].map(b => b.toString(16).padStart(2, '0')).join('');

// Visitor count: a random number per device, one row per device per day (UTC+3) with how many times it opened the site. Nothing about the person, and the address is only used for the rate limit.
const day = (n = 0) => new Date(Date.now() + 3 * 36e5 - n * 864e5).toISOString().slice(0, 10);
async function visits(req, env, out) {
  try {
    if (!(await env.RL.limit({ key: 'v:' + (req.headers.get('CF-Connecting-IP') || '') })).success) return out(429, { e: 'slow' });
    if (req.method === 'POST') {
      const id = (await req.text()).slice(0, 40); if (!/^[0-9a-f]{16}$/.test(id)) return out(400, { e: 'id' });
      await env.DB.prepare('INSERT INTO v (d, id, n) VALUES (?, ?, 1) ON CONFLICT (d, id) DO UPDATE SET n = n + 1').bind(day(), id).run(); return out(200, { ok: 1 });
    }
    if (req.method !== 'GET') return out(405, { e: 'method' });
    const [a, w, l, b] = await env.DB.batch([env.DB.prepare('SELECT COUNT(DISTINCT id) n FROM v'), env.DB.prepare('SELECT COUNT(DISTINCT id) n FROM v WHERE d > ?').bind(day(7)), env.DB.prepare('SELECT d, COUNT(*) n, SUM(n) o FROM v WHERE d > ? GROUP BY d ORDER BY d').bind(day(14)), env.DB.prepare('SELECT COUNT(*) n FROM (SELECT id FROM v GROUP BY id HAVING COUNT(*) > 1)')]);
    return out(200, { today: day(), all: a.results[0].n, week: w.results[0].n, back: b.results[0].n, days: l.results });
  } catch (e) { console.error(e); return out(500, { e: 'server' }); }
}

// Accounts: a username that opens a sync code on any device. The password never leaves the student's device: the browser derives two keys from it,
// one proves the password (only its hash is kept in k) and the other locks the sync code (c), so the server can read neither.
// u(n username, k, s salt, c locked code, p sync row, f wrong tries, l locked until, t created)
const NAME = /^[\p{L}\p{N}._-]{3,20}$/u, HEX = /^[0-9a-f]{64}$/, BOX = /^[A-Za-z0-9+/=]{40,120}$/, TRIES = 8, WAIT = 15 * 6e4;
async function account(req, env, out) {
  try {
    if (req.method !== 'POST') return out(405, { e: 'method' });
    if (!(await env.RL.limit({ key: 'u:' + (req.headers.get('CF-Connecting-IP') || '') })).success) return out(429, { e: 'slow' });
    let b; try { b = JSON.parse((await req.text()).slice(0, 2000)); } catch (e) { return out(400, { e: 'json' }); }
    if (!b || typeof b !== 'object') return out(400, { e: 'json' });
    const code = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), pid = CODE.test(code) ? await hash(code) : '', t = Date.now();
    if (b.op === 'who') { // which username does this code belong to?
      if (!pid) return out(400, { e: 'code' });
      const r = await env.DB.prepare('SELECT n FROM u WHERE p = ?').bind(pid).first(); return out(200, { name: r ? r.n : null });
    }
    if (typeof b.name !== 'string' || !NAME.test(b.name) || b.name !== b.name.normalize('NFKC').toLowerCase()) return out(400, { e: 'name' });
    if (!HEX.test(b.key || '')) return out(400, { e: 'key' });
    const get = () => env.DB.prepare('SELECT * FROM u WHERE n = ?').bind(b.name).first();
    if (b.op === 'in') {
      const r = await get(); if (!r) return out(403, { e: 'bad' });
      if (r.l > t) return out(423, { e: 'wait', m: Math.ceil((r.l - t) / 6e4) });
      if (await hash(r.s + b.key) !== r.k) { await env.DB.prepare('UPDATE u SET l = CASE WHEN f + 1 >= ? THEN ? ELSE 0 END, f = CASE WHEN f + 1 >= ? THEN 0 ELSE f + 1 END WHERE n = ?').bind(TRIES, t + WAIT, TRIES, b.name).run(); return out(403, { e: 'bad' }); }
      if (r.f) await env.DB.prepare('UPDATE u SET f = 0 WHERE n = ?').bind(b.name).run();
      return out(200, { box: r.c });
    }
    if (!pid) return out(400, { e: 'code' });
    if (typeof b.box !== 'string' || !BOX.test(b.box)) return out(400, { e: 'box' });
    const salt = crypto.randomUUID(), k = await hash(salt + b.key);
    if (b.op === 'new') {
      const w = await env.DB.prepare('INSERT OR IGNORE INTO u (n, k, s, c, p, f, l, t) VALUES (?, ?, ?, ?, ?, 0, 0, ?)').bind(b.name, k, salt, b.box, pid, t).run();
      if (w.meta.changes) return out(200, { ok: 1 });
      const own = await env.DB.prepare('SELECT n FROM u WHERE p = ?').bind(pid).first();
      if (!own) return out(409, { e: 'taken' });
      if (own.n !== b.name) return out(409, { e: 'has', name: own.n });
      const r = await get(); return await hash(r.s + b.key) === r.k ? out(200, { ok: 1 }) : out(409, { e: 'has', name: own.n }); // the first answer got lost on the way
    }
    if (b.op === 'set') { // new password, from a device that is already in
      const w = await env.DB.prepare('UPDATE u SET k = ?, s = ?, c = ?, f = 0, l = 0 WHERE n = ? AND p = ?').bind(k, salt, b.box, b.name, pid).run();
      return w.meta.changes ? out(200, { ok: 1 }) : out(403, { e: 'bad' });
    }
    return out(400, { e: 'op' });
  } catch (e) { console.error(e); return out(500, { e: 'server' }); }
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '';
    const h = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (ORIGINS.includes(o)) Object.assign(h, { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Rev', 'Access-Control-Max-Age': '86400' });
    const out = (s, b) => new Response(JSON.stringify(b), { status: s, headers: h });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const path = new URL(req.url).pathname;
    if (path !== '/v1' && path !== '/v1/visits' && path !== '/v1/user') return out(404, { e: 'path' });
    if (!ORIGINS.includes(o)) return out(403, { e: 'origin' });
    if (path === '/v1/visits') return visits(req, env, out);
    if (path === '/v1/user') return account(req, env, out);
    const code = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (!CODE.test(code)) return out(400, { e: 'code' });
    const id = await hash(code), rev = parseInt(req.headers.get('X-Rev') || '0', 10) || 0;
    const slow = async k => !(await env.RL.limit({ key: k })).success;
    const ip = 'ip:' + (req.headers.get('CF-Connecting-IP') || '');
    const cur = () => env.DB.prepare('SELECT rev, data FROM p WHERE id = ?').bind(id).first();
    try {
      if (req.method === 'GET') {
        if (await slow(id)) return out(429, { e: 'slow' });
        const r = await cur();
        if (!r) return out(await slow(ip) ? 429 : 404, { e: 'none' });
        return out(200, r.rev === rev ? { rev, same: true } : { rev: r.rev, data: JSON.parse(r.data) });
      }
      if (req.method === 'PUT') {
        if (await slow(id)) return out(429, { e: 'slow' });
        const body = await req.text();
        if (body.length > MAX) return out(413, { e: 'big' });
        let d; try { d = JSON.parse(body); } catch (e) { return out(400, { e: 'json' }); }
        if (!d || typeof d !== 'object' || Array.isArray(d) || typeof d.a !== 'object') return out(400, { e: 'shape' });
        const t = Date.now();
        if (!rev) { // new code
          if (await slow(ip)) return out(429, { e: 'slow' });
          const r = await env.DB.prepare('INSERT OR IGNORE INTO p (id, rev, data, t) VALUES (?, 1, ?, ?)').bind(id, body, t).run();
          if (r.meta.changes) return out(200, { rev: 1 });
        } else {
          const rs = await env.DB.batch([
            env.DB.prepare('INSERT OR IGNORE INTO h (id, rev, data, t) SELECT id, rev, data, ? FROM p WHERE id = ? AND rev = ? AND NOT EXISTS (SELECT 1 FROM h WHERE id = ? AND t > ?)').bind(t, id, rev, id, t - SNAP),
            env.DB.prepare('UPDATE p SET data = ?, rev = rev + 1, t = ? WHERE id = ? AND rev = ?').bind(body, t, id, rev),
            env.DB.prepare('DELETE FROM h WHERE id = ? AND rev NOT IN (SELECT rev FROM h WHERE id = ? ORDER BY rev DESC LIMIT ?)').bind(id, id, KEEP),
          ]);
          if (rs[1].meta.changes) return out(200, { rev: rev + 1 });
        }
        const r = await cur();
        return r ? out(409, { rev: r.rev, data: JSON.parse(r.data) }) : out(404, { e: 'none' });
      }
      return out(405, { e: 'method' });
    } catch (e) { console.error(e); return out(500, { e: 'server' }); }
  },
};
