// Mid-Module Revision · progress sync. One row per sync code; only a hash of the code is stored.
const ORIGINS = ['https://mohamedlayet.github.io', 'http://localhost:8766'];
const MAX = 600000, SNAP = 6 * 36e5, KEEP = 6;
const CODE = /^[0-9A-HJKMNP-TV-Z]{12}$/;
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mmr:' + s)))].map(b => b.toString(16).padStart(2, '0')).join('');

// Visitor count: a random number per device, at most one row per device per day (UTC+3). Nothing about the person, and the address is only used for the rate limit.
const day = (n = 0) => new Date(Date.now() + 3 * 36e5 - n * 864e5).toISOString().slice(0, 10);
async function visits(req, env, out) {
  try {
    if (!(await env.RL.limit({ key: 'v:' + (req.headers.get('CF-Connecting-IP') || '') })).success) return out(429, { e: 'slow' });
    if (req.method === 'POST') {
      const id = (await req.text()).slice(0, 40); if (!/^[0-9a-f]{16}$/.test(id)) return out(400, { e: 'id' });
      await env.DB.prepare('INSERT OR IGNORE INTO v (d, id) VALUES (?, ?)').bind(day(), id).run(); return out(200, { ok: 1 });
    }
    if (req.method !== 'GET') return out(405, { e: 'method' });
    const [a, w, l] = await env.DB.batch([env.DB.prepare('SELECT COUNT(DISTINCT id) n FROM v'), env.DB.prepare('SELECT COUNT(DISTINCT id) n FROM v WHERE d > ?').bind(day(7)), env.DB.prepare('SELECT d, COUNT(*) n FROM v WHERE d > ? GROUP BY d ORDER BY d').bind(day(14))]);
    return out(200, { today: day(), all: a.results[0].n, week: w.results[0].n, days: l.results });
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
    if (path !== '/v1' && path !== '/v1/visits') return out(404, { e: 'path' });
    if (!ORIGINS.includes(o)) return out(403, { e: 'origin' });
    if (path === '/v1/visits') return visits(req, env, out);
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
