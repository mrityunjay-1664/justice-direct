// Categories + entries (the legal taxonomy)
import { Router } from 'express';
import db from '../../db.js';
import { pick } from '../util.js';

const router = Router();

// GET /api/categories — full taxonomy with counts
router.get('/', (req, res) => {
  const lang = req.query.lang || 'en';
  const rows = db.prepare(`
    SELECT c.id, c.slug, c.name, c.icon, c.color, c.ord, COUNT(e.id) AS entry_count
    FROM categories c LEFT JOIN entries e ON e.category_id = c.id
    GROUP BY c.id ORDER BY c.ord
  `).all();
  res.json({ categories: rows.map(r => ({
    ...r,
    name: pick(r.name, lang),
    entry_count: Number(r.entry_count),
  })) });
});

// GET /api/categories/:slug/entries — entries inside one category
router.get('/:slug/entries', (req, res) => {
  const lang = req.query.lang || 'en';
  const c = db.prepare('SELECT id, slug, name, icon, color FROM categories WHERE slug = ?').get(req.params.slug);
  if (!c) return res.status(404).json({ error: 'Category not found' });
  const rows = db.prepare('SELECT slug, title, plain, popular FROM entries WHERE category_id = ? ORDER BY popular DESC, id').all(c.id);
  res.json({
    category: { ...c, name: pick(c.name, lang) },
    entries: rows.map(r => ({
      slug: r.slug,
      title: pick(r.title, lang),
      plain: pick(r.plain, lang),
      popular: r.popular,
    })),
  });
});

export default router;
