// Digital and Communication Engineering (MFU) — API (Express on Vercel / Node)
const express = require('express');
const crypto = require('crypto');
const { ObjectId, Binary } = require('mongodb');
const { getDb } = require('./db');
const seed = require('../data/seed.json');

const SECTIONS = Object.keys(seed);
const SESSION_MS = 1000 * 60 * 60 * 8;

// ---------- helpers ----------
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET must be set (at least 16 characters)');
  return s;
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return body + '.' + mac;
}
function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const good = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}
function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function checkPassword(pw, rec) {
  if (!rec || typeof pw !== 'string') return false;
  const h = crypto.scryptSync(pw, rec.salt, 64);
  return crypto.timingSafeEqual(h, Buffer.from(rec.hash, 'hex'));
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function cookie(value, maxAgeSec) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `dce_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}${secure}`;
}

// Emoji are not allowed anywhere in site content: strip them on save.
const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}]/gu;
function stripEmoji(v) {
  if (typeof v === 'string') return v.replace(EMOJI_RE, '');
  if (Array.isArray(v)) return v.map(stripEmoji);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = stripEmoji(v[k]); return o; }
  return v;
}

// The admin account lives in MongoDB. On first use it is created from
// ADMIN_USERNAME / ADMIN_PASSWORD environment variables.
async function getAuth(db) {
  let rec = await db.collection('auth').findOne({ _id: 'admin' });
  if (!rec && process.env.ADMIN_PASSWORD) {
    rec = { _id: 'admin', username: process.env.ADMIN_USERNAME || 'admin', ...hashPassword(process.env.ADMIN_PASSWORD), ver: 1 };
    await db.collection('auth').insertOne(rec);
  }
  return rec;
}

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function requireAuth(req, res, next) {
  const p = verify(getCookie(req, 'dce_session'));
  if (!p) return res.status(401).json({ error: 'Not signed in' });
  const rec = await getAuth(await getDb());
  if (!rec || rec.ver !== p.ver) return res.status(401).json({ error: 'Session expired' });
  req.admin = rec;
  next();
}

// Fill in keys added to seed.json after a section was first saved (objects only, never arrays)
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function withDefaults(def, val) {
  if (!isObj(def) || !isObj(val)) return val;
  const out = { ...val };
  for (const k in def) out[k] = k in val ? withDefaults(def[k], val[k]) : def[k];
  return out;
}
async function loadContent(db) {
  const docs = await db.collection('content').find({}).toArray();
  const out = JSON.parse(JSON.stringify(seed));
  for (const d of docs) {
    if (!SECTIONS.includes(d._id)) continue;
    if (d._id === 'site') await migrateNav(db, d.value);
    out[d._id] = withDefaults(seed[d._id], d.value);
  }
  return out;
}
// One-time menu updates for menus saved by older versions of the site.
// v2 adds the Outstanding Students link; v3 groups pages into dropdowns.
// After it runs, the admin's own menu edits are always respected.
const NAV_GROUPS = [
  { label: 'Academics', hrefs: ['/study-plan', '/lecturers'], first: { label: 'About the Program', href: '/#about' } },
  { label: 'Students', hrefs: ['/achievements', '/students', '/projects'] },
];
async function migrateNav(db, site) {
  const ver = (site && site.navVersion) || 1;
  if (!site || ver >= 4) return;
  let nav = Array.isArray(site.nav) ? site.nav.filter(Boolean) : [];
  if (ver < 2 && !nav.some(n => n.href === '/students')) {
    const at = nav.findIndex(n => n.href === '/achievements');
    nav.splice(at >= 0 ? at + 1 : nav.length, 0, { label: 'Outstanding Students', href: '/students' });
  }
  if (!nav.some(n => Array.isArray(n.children) && n.children.length)) {
    for (const g of NAV_GROUPS) {
      const idx = nav.map((n, i) => g.hrefs.includes(n.href) ? i : -1).filter(i => i >= 0);
      if (idx.length < 2) continue;
      const children = idx.map(i => nav[i]).map(n => n.href === '/students' && n.label === 'Outstanding' ? { ...n, label: 'Outstanding Students' } : n);
      if (g.first) children.unshift(g.first);
      const at = idx[0];
      nav = nav.filter((_, i) => !idx.includes(i));
      nav.splice(at, 0, { label: g.label, href: '', children });
    }
  }
  // v4: Videos page after News
  if (ver < 4 && !nav.some(n => n.href === '/videos' || (n.children || []).some(c => c.href === '/videos'))) {
    const at = nav.findIndex(n => n.href === '/news');
    nav.splice(at >= 0 ? at + 1 : nav.length, 0, { label: 'Videos', href: '/videos' });
  }
  site.nav = nav; site.navVersion = 4;
  await db.collection('content').updateOne({ _id: 'site' }, { $set: { 'value.nav': nav, 'value.navVersion': 4 } });
}

// ---------- app ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

const json = express.json({ limit: '2mb' });

app.get('/api/health', wrap(async (req, res) => {
  await (await getDb()).command({ ping: 1 });
  res.json({ ok: true });
}));

app.get('/api/content', wrap(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(await loadContent(await getDb()));
}));

// Auth
const loginAttempts = new Map();
app.post('/api/login', json, wrap(async (req, res) => {
  const ip = req.ip;
  const a = loginAttempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - a.t > 15 * 60 * 1000) { a.n = 0; a.t = Date.now(); }
  if (a.n >= 10) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const { username, password } = req.body || {};
  const rec = await getAuth(await getDb());
  if (!rec) return res.status(503).json({ error: 'No admin account yet. Set ADMIN_PASSWORD in the environment.' });
  if (username !== rec.username || !checkPassword(password, rec)) {
    a.n++; loginAttempts.set(ip, a);
    return res.status(401).json({ error: 'Incorrect username or password' });
  }
  loginAttempts.delete(ip);
  res.set('Set-Cookie', cookie(sign({ ver: rec.ver, exp: Date.now() + SESSION_MS }), SESSION_MS / 1000));
  res.json({ ok: true, username: rec.username });
}));
app.post('/api/logout', (req, res) => {
  res.set('Set-Cookie', cookie('', 0));
  res.json({ ok: true });
});
app.get('/api/me', wrap(requireAuth), (req, res) => res.json({ username: req.admin.username }));
app.post('/api/password', json, wrap(requireAuth), wrap(async (req, res) => {
  const { current, next: nw, username } = req.body || {};
  if (!checkPassword(String(current || ''), req.admin)) return res.status(400).json({ error: 'Current password is incorrect' });
  if (typeof nw !== 'string' || nw.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
  const uname = (typeof username === 'string' && username.trim()) ? username.trim() : req.admin.username;
  const ver = (req.admin.ver || 1) + 1; // invalidates other sessions
  await (await getDb()).collection('auth').updateOne({ _id: 'admin' }, { $set: { username: uname, ...hashPassword(nw), ver } });
  res.set('Set-Cookie', cookie(sign({ ver, exp: Date.now() + SESSION_MS }), SESSION_MS / 1000));
  res.json({ ok: true });
}));

// Content editing
app.put('/api/content/:section', json, wrap(requireAuth), wrap(async (req, res) => {
  const key = req.params.section;
  if (!SECTIONS.includes(key)) return res.status(404).json({ error: 'Unknown section' });
  const value = stripEmoji(req.body.value);
  await (await getDb()).collection('content').updateOne({ _id: key }, { $set: { value, updatedAt: new Date() } }, { upsert: true });
  res.json({ ok: true, value });
}));
app.get('/api/export', wrap(requireAuth), wrap(async (req, res) => {
  res.set('Content-Disposition', 'attachment; filename="dce-content-backup.json"');
  res.json(await loadContent(await getDb()));
}));
app.post('/api/import', express.json({ limit: '4mb' }), wrap(requireAuth), wrap(async (req, res) => {
  const v = req.body;
  if (!v || typeof v !== 'object' || !v.site) return res.status(400).json({ error: 'Not a valid content backup' });
  const col = (await getDb()).collection('content');
  for (const key of SECTIONS) if (v[key] !== undefined) {
    await col.updateOne({ _id: key }, { $set: { value: stripEmoji(v[key]), updatedAt: new Date() } }, { upsert: true });
  }
  res.json({ ok: true });
}));
app.post('/api/reset', wrap(requireAuth), wrap(async (req, res) => {
  await (await getDb()).collection('content').deleteMany({});
  res.json({ ok: true });
}));

// Images are stored in MongoDB (Vercel has no writable disk).
// Vercel caps request bodies at 4.5 MB; the admin resizes images before upload.
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4', 'video/webm'];
app.post('/api/media', wrap(requireAuth), express.raw({ type: TYPES, limit: '4mb' }), wrap(async (req, res) => {
  const type = (req.headers['content-type'] || '').split(';')[0];
  if (!TYPES.includes(type) || !Buffer.isBuffer(req.body) || !req.body.length) {
    return res.status(400).json({ error: 'Upload an image (JPG, PNG, WEBP, GIF, SVG) or a video (MP4, WEBM) under 4 MB' });
  }
  const name = String(req.headers['x-filename'] || '').slice(0, 200);
  const r = await (await getDb()).collection('media').insertOne({ type, name, size: req.body.length, data: new Binary(req.body), createdAt: new Date() });
  res.json({ url: '/api/media/' + r.insertedId });
}));
app.get('/api/media', wrap(requireAuth), wrap(async (req, res) => {
  const items = await (await getDb()).collection('media').find({}, { projection: { data: 0 } }).sort({ createdAt: -1 }).limit(300).toArray();
  res.json(items.map(m => ({ url: '/api/media/' + m._id, name: m.name, size: m.size, type: m.type })));
}));
app.get('/api/media/:id', wrap(async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(404).end();
  const m = await (await getDb()).collection('media').findOne({ _id: new ObjectId(req.params.id) });
  if (!m) return res.status(404).end();
  res.set({
    'Content-Type': m.type,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(m.data.buffer);
}));
app.delete('/api/media/:id', wrap(requireAuth), wrap(async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(404).end();
  await (await getDb()).collection('media').deleteOne({ _id: new ObjectId(req.params.id) });
  res.json({ ok: true });
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: status === 500 ? 'Server error: ' + err.message : err.message });
});

module.exports = app;
