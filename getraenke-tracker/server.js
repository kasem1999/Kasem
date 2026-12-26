// Getränke-Tracker: Server ohne externe Pakete (Node 22.13+, eingebautes SQLite).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { scrypt as scryptCb, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const scrypt = promisify(scryptCb);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const DATA = process.env.DATA_DIR || path.join(path.dirname(ROOT), 'data');
const PORT = Number(process.env.PORT ?? 3000);
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const SESSION_DAYS = 30;
const DRINKS = ['wasser', 'kaffee', 'tee', 'saft', 'softdrink', 'milch', 'cola', 'energy'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'tracker.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, pass TEXT NOT NULL, settings TEXT NOT NULL DEFAULT '{}');
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS entries(user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, drink TEXT NOT NULL, ml INTEGER NOT NULL, at TEXT NOT NULL, PRIMARY KEY(user, id));`);
const q = sql => db.prepare(sql);
const UPSERT = 'INSERT INTO entries VALUES(?,?,?,?,?) ON CONFLICT(user, id) DO UPDATE SET drink = excluded.drink, ml = excluded.ml, at = excluded.at';

class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const sha = s => createHash('sha256').update(s).digest('hex');
async function hash(password, salt = randomBytes(16)) {
  const key = await scrypt(password, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 });
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}
async function matches(password, stored) {
  const again = await hash(password, Buffer.from(stored.split(':')[0], 'hex'));
  return timingSafeEqual(Buffer.from(again), Buffer.from(stored));
}
const DUMMY = await hash(randomBytes(16).toString('hex')); // gleiche Rechenzeit, auch wenn es das Konto nicht gibt

const tries = new Map();
function limit(key, max, minutes) {
  const now = Date.now(), t = tries.get(key);
  if (!t || t.until < now) { tries.set(key, { n: 1, until: now + minutes * 60000 }); return; }
  if (++t.n > max) throw new Fail(429, 'Zu viele Versuche. Warten Sie einige Minuten.');
}
setInterval(() => {
  const now = Date.now();
  for (const [k, t] of tries) if (t.until < now) tries.delete(k);
  q('DELETE FROM sessions WHERE expires < ?').run(now);
}, 600000).unref();

const ipOf = req => (TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
const secure = req => TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
const tokenOf = req => /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
function signIn(req, res, user) {
  const token = randomBytes(32).toString('hex'), age = SESSION_DAYS * 86400;
  q('INSERT INTO sessions VALUES(?,?,?)').run(sha(token), user, Date.now() + age * 1000);
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${secure(req)}`);
}
function userOf(req) {
  const token = tokenOf(req);
  const row = token && q('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.expires > ?').get(sha(token), Date.now());
  if (!row) throw new Fail(401, 'Bitte melden Sie sich an.');
  return row;
}
async function body(req, max = 10000) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Fail(415, 'JSON erwartet.');
  let size = 0; const parts = [];
  for await (const c of req) { if ((size += c.length) > max) throw new Fail(413, 'Anfrage zu groß.'); parts.push(c); }
  try { const v = JSON.parse(Buffer.concat(parts)); if (v && typeof v === 'object') return v; } catch {}
  throw new Fail(400, 'Ungültige Anfrage.');
}
const validEntry = (id, e) => /^[a-z0-9]{6,40}$/.test(id || '') && DRINKS.includes(e?.drink) && int(e.ml, 10, 3000) && /^\d{4}-(0\d|1[0-2])-([0-2]\d|3[01])T([01]\d|2[0-3]):[0-5]\d$/.test(e.at);
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const checkPassword = p => { if (typeof p !== 'string' || p.length < 10 || p.length > 200) throw new Fail(400, 'Das Passwort braucht mindestens 10 Zeichen.'); };

async function api(req, res, route) {
  const [name, id] = route.split('/'), key = `${req.method} ${name}`;
  if (key === 'POST register') {
    const b = await body(req), email = String(b.email ?? '').trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Fail(400, 'Geben Sie eine gültige E-Mail-Adresse ein.');
    checkPassword(b.password);
    limit('reg|' + ipOf(req), 20, 60);
    const pass = await hash(b.password);
    let row;
    try { row = q('INSERT INTO users(email, pass) VALUES(?,?)').run(email, pass); }
    catch (e) { if (/UNIQUE/.test(e.message)) throw new Fail(409, 'Für diese E-Mail gibt es schon ein Konto. Melden Sie sich an.'); throw e; }
    signIn(req, res, row.lastInsertRowid);
    return { ok: true };
  }
  if (key === 'POST login') {
    const b = await body(req), email = String(b.email ?? '').trim().toLowerCase(), slot = `in|${ipOf(req)}|${email}`;
    limit(slot, 10, 15);
    const u = q('SELECT * FROM users WHERE email = ?').get(email);
    const ok = await matches(String(b.password ?? '').slice(0, 200), u?.pass || DUMMY);
    if (!u || !ok) throw new Fail(401, 'E-Mail oder Passwort stimmt nicht.');
    tries.delete(slot);
    signIn(req, res, u.id);
    return { ok: true };
  }
  const user = userOf(req);
  switch (key) {
    case 'GET data':
      return { email: user.email, settings: JSON.parse(user.settings), entries: q('SELECT id, drink, ml, at FROM entries WHERE user = ? ORDER BY at').all(user.id) };
    case 'PUT entries': {
      const e = await body(req);
      if (!validEntry(id, e)) throw new Fail(400, 'Ungültiger Eintrag.');
      q(UPSERT).run(user.id, id, e.drink, e.ml, e.at);
      return { ok: true };
    }
    case 'POST entries': {
      const { entries } = await body(req, 100000);
      if (!Array.isArray(entries) || entries.length > 500 || !entries.every(e => validEntry(e?.id, e))) throw new Fail(400, 'Ungültiges Backup.');
      const put = q(UPSERT);
      db.exec('BEGIN');
      try { for (const e of entries) put.run(user.id, e.id, e.drink, e.ml, e.at); db.exec('COMMIT'); }
      catch (err) { db.exec('ROLLBACK'); throw err; }
      return { ok: true };
    }
    case 'DELETE entries':
      if (id) q('DELETE FROM entries WHERE user = ? AND id = ?').run(user.id, id);
      else q('DELETE FROM entries WHERE user = ?').run(user.id);
      return { ok: true };
    case 'PUT settings': {
      const s = await body(req), amounts = {};
      if (!int(s.goal, 500, 6000)) throw new Fail(400, 'Ungültiges Tagesziel.');
      for (const k of DRINKS) if (s.amounts?.[k] !== undefined) { if (!int(s.amounts[k], 10, 3000)) throw new Fail(400, 'Ungültige Menge.'); amounts[k] = s.amounts[k]; }
      q('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify({ goal: s.goal, amounts }), user.id);
      return { ok: true };
    }
    case 'POST password': {
      const b = await body(req);
      checkPassword(b.password);
      limit('pw|' + user.id, 10, 15);
      if (!await matches(String(b.old ?? '').slice(0, 200), user.pass)) throw new Fail(403, 'Das bisherige Passwort stimmt nicht.');
      q('UPDATE users SET pass = ? WHERE id = ?').run(await hash(b.password), user.id);
      q('DELETE FROM sessions WHERE user = ? AND token <> ?').run(user.id, sha(tokenOf(req))); // andere Geräte abmelden
      return { ok: true };
    }
    case 'POST logout':
      q('DELETE FROM sessions WHERE token = ?').run(sha(tokenOf(req)));
      res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
      return { ok: true };
  }
  throw new Fail(404, 'Nicht gefunden.');
}

const FILES = new Set(fs.readdirSync(ROOT));
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const url = (req.url || '/').split('?')[0];
  if (url.startsWith('/api/')) {
    let status = 200, out;
    try { out = await api(req, res, url.slice(5)); }
    catch (e) { status = e.status || 500; if (!e.status) console.error(e); out = { error: e.status ? e.message : 'Serverfehler. Versuchen Sie es gleich noch einmal.' }; }
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(out));
  }
  const file = url === '/' ? 'index.html' : url.slice(1);
  if (!FILES.has(file) || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404); return res.end('Nicht gefunden'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(path.join(ROOT, file)).pipe(res);
});
server.listen(PORT, () => console.log(`Getränke-Tracker läuft auf http://localhost:${server.address().port}`));
