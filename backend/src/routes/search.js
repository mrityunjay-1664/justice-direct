// Fuzzy search across Hinglish + Hindi + English keywords
import { Router } from 'express';
import db from '../../db.js';
import { pick } from '../util.js';

const router = Router();

router.get('/', (req, res) => {
  const lang = req.query.lang || 'en';
  const q = (req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ results: [] });

  // Tokenise the query and match ANY token against keywords or title, so a
  // multi-word query like "salary nahi mili" still finds the right entry.
  const tokens = q.split(/[\s,;]+/).filter(t => t.length > 1).slice(0, 4);
  if (!tokens.length) return res.json({ query: q, results: [] });
  const where = tokens.map(() => 'LOWER(e.keywords) LIKE ? OR LOWER(e.title) LIKE ?').join(' OR ');
  const params = tokens.flatMap(t => [`%${t}%`, `%${t}%`]);
  const rows = db.prepare(`
    SELECT e.slug, e.title, e.plain, c.name AS cat_name, c.color, e.popular
    FROM entries e JOIN categories c ON c.id = e.category_id
    WHERE ${where}
    ORDER BY e.popular DESC, e.id LIMIT 10
  `).all(...params);

  res.json({ query: q, results: rows.map(r => ({
    slug: r.slug,
    title: pick(r.title, lang),
    plain: pick(r.plain, lang),
    category: pick(r.cat_name, lang),
    color: r.color,
    popular: r.popular,
  })) });
});

export default router;
