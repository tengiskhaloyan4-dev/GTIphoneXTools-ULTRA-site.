import express from 'express';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const { DATABASE_URL, SESSION_SECRET, IPA_URL, PORT = 3000, NODE_ENV } = process.env;
if (DATABASE_URL && !SESSION_SECRET) throw new Error('Set SESSION_SECRET');
const db = DATABASE_URL ? new pg.Pool({ connectionString: DATABASE_URL }) : null;
if (db) await db.query(`
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, login TEXT UNIQUE NOT NULL, hash TEXT NOT NULL,
  name TEXT NOT NULL, vip BOOLEAN NOT NULL DEFAULT false, created TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS news(id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
  created TIMESTAMPTZ NOT NULL DEFAULT now());`);

const app = express();
app.set('trust proxy', 1);
app.use((req, res, next) => {
  if (NODE_ENV === 'production' && !req.secure) return res.redirect(301, `https://${req.headers.host}${req.url}`);
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
    'Strict-Transport-Security': 'max-age=31536000',
    'Content-Security-Policy': "default-src 'self'" });
  next();
});
app.use(express.json({ limit: '10kb' }));
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));

const sign = (s) => crypto.createHmac('sha256', SESSION_SECRET).update(s).digest('base64url');
const cookie = { httpOnly: true, sameSite: 'lax', secure: NODE_ENV === 'production', maxAge: 7 * 864e5 };
const login = (res, u) => {
  const p = `${u.id}.${Date.now() + cookie.maxAge}`;
  res.cookie('sid', `${p}.${sign(p + u.hash)}`, cookie);
};
const view = (u) => ({ login: u.login, name: u.name, vip: u.vip, created: u.created });
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const needDb = (req, res, next) => db ? next() : res.status(503).json({ error: 'База данных не подключена' });

const auth = (req, res, next) => wrap(async () => {
  const [id, exp, mac] = (req.headers.cookie?.match(/(?:^|; )sid=([^;]+)/)?.[1] || '').split('.');
  const u = /^\d+$/.test(id) && +exp > Date.now() && (await db.query('SELECT * FROM users WHERE id=$1', [id])).rows[0];
  const good = u && sign(`${id}.${exp}${u.hash}`);
  if (!good || mac?.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good)))
    return res.status(401).json({ error: 'Войдите в аккаунт' });
  req.user = u; next();
})(req, res, next);

const hits = new Map();
setInterval(() => hits.clear(), 15 * 60e3).unref();
const limit = (req, res, next) => {
  const n = (hits.get(req.ip) || 0) + 1; hits.set(req.ip, n);
  n > 20 ? res.status(429).json({ error: 'Слишком много попыток, подождите 15 минут' }) : next();
};
const okPass = (p) => typeof p === 'string' && p.length >= 8 && Buffer.byteLength(p) <= 72;

// Always resolve the newest successful IPA release at download time.
// Failed builds never publish a release, so the previous working IPA stays available.
app.get('/download/ipa', async (req, res) => {
  try {
    const response = await fetch('https://api.github.com/repos/tengiskhaloyan4-dev/GTIphoneXTools/releases/latest', {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error(`GitHub release lookup returned ${response.status}`);
    const release = await response.json();
    const asset = release.assets?.find((item) => item.name === 'GTIphoneXTools.ipa' && item.state === 'uploaded');
    if (release.draft || release.prerelease || !asset || !asset.browser_download_url)
      throw new Error('Latest published release has no valid IPA asset');
    const target = new URL(asset.browser_download_url);
    if (target.hostname !== 'github.com' || !target.pathname.includes('/releases/download/'))
      throw new Error('Unexpected IPA download URL');
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0'
    });
    return res.redirect(302, target.toString());
  } catch (error) {
    console.error('IPA download lookup failed:', error.message);
    // Never fall back to IPA_URL: it may point to an older build.
    return res.status(503).set('Cache-Control', 'no-store').type('text/plain')
      .send('Последняя сборка IPA пока не опубликована. Попробуйте позже.');
  }
});

app.get('/api/config', (req, res) => res.json({ ipa: IPA_URL?.startsWith('https://') ? IPA_URL : null }));
app.get('/api/news', needDb, wrap(async (req, res) =>
  res.json((await db.query('SELECT title,body,created FROM news ORDER BY created DESC LIMIT 20')).rows)));
app.post('/api/register', needDb, limit, wrap(async (req, res) => {
  const { login: l, password } = req.body || {};
  if (!/^\w{3,24}$/.test(l) || !okPass(password))
    return res.status(400).json({ error: 'Логин: 3–24 латинских символа, цифры или _. Пароль: от 8 символов' });
  const r = await db.query('INSERT INTO users(login,hash,name) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING *',
    [l.toLowerCase(), await bcrypt.hash(password, 12), l]);
  if (!r.rows[0]) return res.status(409).json({ error: 'Такой логин уже занят' });
  login(res, r.rows[0]); res.json(view(r.rows[0]));
}));
app.post('/api/login', needDb, limit, wrap(async (req, res) => {
  const { login: l, password } = req.body || {};
  const u = (await db.query('SELECT * FROM users WHERE login=$1', [String(l).toLowerCase()])).rows[0];
  if (!u || !okPass(password) || !await bcrypt.compare(password, u.hash))
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  login(res, u); res.json(view(u));
}));
app.post('/api/logout', (req, res) => res.clearCookie('sid').json({}));
app.get('/api/me', needDb, auth, (req, res) => res.json(view(req.user)));
app.post('/api/profile', needDb, auth, wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name || name.length > 40) return res.status(400).json({ error: 'Имя: от 1 до 40 символов' });
  await db.query('UPDATE users SET name=$1 WHERE id=$2', [name, req.user.id]);
  res.json({});
}));
app.post('/api/password', needDb, limit, auth, wrap(async (req, res) => {
  const { old, password } = req.body || {};
  if (!okPass(password) || !okPass(old) || !await bcrypt.compare(old, req.user.hash))
    return res.status(400).json({ error: 'Проверьте старый пароль; новый — от 8 символов' });
  const hash = await bcrypt.hash(password, 12);
  await db.query('UPDATE users SET hash=$1 WHERE id=$2', [hash, req.user.id]);
  login(res, { id: req.user.id, hash }); res.json({});
}));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Ошибка сервера' }); });
app.listen(PORT, '0.0.0.0', () => console.log('Port', PORT));
