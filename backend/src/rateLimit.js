// Lightweight in-memory rate limiter — no external deps, single-process OK.
// Usage: router.use('/login', rateLimit({ windowMs: 60_000, max: 10 }));
export function rateLimit({ windowMs = 60_000, max = 10, message = 'Too many requests, slow down.' } = {}) {
  const hits = new Map(); // key -> { count, resetAt }

  const sweep = () => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  };

  return (req, res, next) => {
    const key = req.ip || req.connection?.remoteAddress || 'unknown';
    const now = Date.now();
    sweep();
    const cur = hits.get(key);
    if (!cur || cur.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    cur.count += 1;
    if (cur.count > max) {
      return res.status(429).json({ error: message });
    }
    next();
  };
}
