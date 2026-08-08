// Minimal JWT auth — single demo user so the "JWT-ready auth" claim is real and testable.
// Cases ARE scoped per-user: requireAuth() is mounted on the cases router and every
// case query filters on req.user.phone (see src/routes/cases.js).
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { readFileSync, existsSync } from 'fs';
import { rateLimit } from '../rateLimit.js';

const router = Router();

// Brute-force guard on the only credential-checking endpoint.
router.use('/login', rateLimit({ windowMs: 60_000, max: 10, message: 'Too many login attempts, try again later.' }));

function getSecret() {
  const cfgPath = fileURLToPath(new URL('../../config.json', import.meta.url));
  if (existsSync(cfgPath)) {
    try {
      const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
      if (cfg.jwt_secret) return cfg.jwt_secret;
    } catch {}
  }
  return process.env.JWT_SECRET || 'justice-direct-dev-only-secret';
}
const SECRET = getSecret();

const DEMO_USER = { phone: '9876543210', name: 'Demo User' };
const DEMO_PASSWORD = 'justice@123';
const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

// POST /api/auth/login { phone, password }
router.post('/login', (req, res) => {
  const { phone, password } = req.body || {};
  if (!phone || !password) return res.status(400).json({ error: 'phone and password required' });
  if (phone !== DEMO_USER.phone || !bcrypt.compareSync(password, passwordHash)) {
    return res.status(401).json({ error: 'Invalid phone or password' });
  }
  const token = jwt.sign({ phone, name: DEMO_USER.name }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: DEMO_USER });
});

// GET /api/auth/me — verify a Bearer token
router.get('/me', (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const payload = jwt.verify(token, SECRET);
    res.json({ user: { phone: payload.phone, name: payload.name } });
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

// middleware for future protected routes
export function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export default router;