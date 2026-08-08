// Entry detail — the legal backbone for one issue type
import { Router } from 'express';
import db from '../../db.js';
import { pick } from '../util.js';

const router = Router();

// GET /api/entries?popular=1 | ?q=
router.get('/', (req, res) => {
  const lang = req.query.lang || 'en';
  let rows;
  if (req.query.popular) {
    rows = db.prepare('SELECT slug, title, plain, popular FROM entries WHERE popular = 1 ORDER BY id').all();
  } else if (req.query.q) {
    const q = `%${req.query.q}%`;
    rows = db.prepare('SELECT slug, title, plain FROM entries WHERE keywords LIKE ? OR title LIKE ? LIMIT 20').all(q, q);
  } else {
    rows = db.prepare('SELECT slug, title, plain FROM entries ORDER BY id').all();
  }
  res.json({ entries: rows.map(r => ({
    slug: r.slug,
    title: pick(r.title, lang),
    plain: pick(r.plain, lang),
    popular: r.popular,
  })) });
});

// GET /api/entries/:slug — full detail for one issue
router.get('/:slug', (req, res) => {
  const lang = req.query.lang || 'en';
  const e = db.prepare('SELECT * FROM entries WHERE slug = ?').get(req.params.slug);
  if (!e) return res.status(404).json({ error: 'Entry not found' });

  const cat = db.prepare('SELECT slug, name, icon, color FROM categories WHERE id = ?').get(e.category_id);
  res.json({
    slug: e.slug,
    category: cat ? { slug: cat.slug, name: pick(cat.name, lang), icon: cat.icon, color: cat.color } : null,
    title: pick(e.title, lang),
    plain: pick(e.plain, lang),
    article: pick(e.article, lang),
    section: pick(e.section, lang),
    procedure: (e.procedure ? JSON.parse(e.procedure) : []).map(s => pick(s, lang)),
    documents: (e.documents ? JSON.parse(e.documents) : []),
    authority: pick(e.authority, lang),
    timeline: e.timeline,
    keywords: e.keywords,
    popular: e.popular,
  });
});

export default router;
