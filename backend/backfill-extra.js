// backfill-extra.js — idempotent: inserts EXTRA_ENTRIES into an already-seeded DB
// (the categories table exists, so db.js's `if (n===0)` seed block was skipped).
// Run once after updating db-extra.js:  node backfill-extra.js
import db from './db.js';
import { EXTRA_ENTRIES } from './db-extra.js';

const catRow = db.prepare('SELECT slug, id FROM categories').all();
const catId = {};
for (const c of catRow) catId[c.slug] = c.id;

const entIns = db.prepare(`INSERT INTO entries
  (category_id, slug, title, plain, article, section, procedure, documents, authority, timeline, keywords, popular)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
const exists = db.prepare('SELECT 1 FROM entries WHERE slug = ?');

let inserted = 0;
const missingCat = new Set();

db.exec('BEGIN');
for (const ex of EXTRA_ENTRIES) {
  if (!catId[ex.cat]) { missingCat.add(ex.cat); continue; }
  if (exists.get(ex.slug)) continue; // already there — idempotent
  entIns.run(
    catId[ex.cat], ex.slug,
    JSON.stringify(ex.title),
    JSON.stringify(ex.plain),
    ex.article ? JSON.stringify(ex.article) : null,
    ex.section ? JSON.stringify(ex.section) : null,
    JSON.stringify(ex.procedure),
    JSON.stringify(ex.documents),
    ex.authority ? JSON.stringify(ex.authority) : null,
    ex.timeline, ex.keywords, ex.popular || 0
  );
  inserted++;
}
db.exec('COMMIT');

if (missingCat.size) { console.warn('Skipped (category not found):', [...missingCat].join(', ')); }
console.log(`Backfilled ${inserted} entries.`);