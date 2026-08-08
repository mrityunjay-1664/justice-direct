// My Cases — per-user tracker. Every route is protected by requireAuth and
// every query is scoped to req.user.phone so users only ever see their own cases.
import { Router } from 'express';
import db from '../../db.js';
import { requireAuth } from './auth.js';

const router = Router();
router.use(requireAuth); // no case route below is anonymous

const owner = (req) => req.user.phone;

// GET /api/cases
router.get('/', (req, res) => {
  const cases = db.prepare('SELECT * FROM cases WHERE owner_phone = ? ORDER BY id DESC').all(owner(req));
  for (const c of cases) {
    c.events = db.prepare('SELECT id, type, detail, created_at FROM case_events WHERE case_id = ? ORDER BY id').all(c.id);
    c.documents = db.prepare(`SELECT id FROM case_documents WHERE case_id = ?`).all(c.id).length;
  }
  res.json({ cases });
});

// GET /api/cases/:id
router.get('/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM cases WHERE id = ? AND owner_phone = ?').get(req.params.id, owner(req));
  if (!c) return res.status(404).json({ error: 'Case not found' });
  c.events = db.prepare('SELECT id, type, detail, created_at FROM case_events WHERE case_id = ? ORDER BY id').all(c.id);
  c.documents = db.prepare('SELECT id, title, content, created_at FROM case_documents WHERE case_id = ? ORDER BY id').all(c.id);
  res.json({ case: c });
});

// POST /api/cases
router.post('/', (req, res) => {
  const { case_title, entry_id, notes } = req.body || {};
  if (!case_title) return res.status(400).json({ error: 'case_title required' });
  if (String(case_title).length > 200) return res.status(400).json({ error: 'case_title too long (max 200)' });
  if (notes && String(notes).length > 2000) return res.status(400).json({ error: 'notes too long (max 2000)' });
  const r = db.prepare('INSERT INTO cases (case_title, entry_id, status, notes, owner_phone) VALUES (?,?,?,?,?)')
    .run(String(case_title), entry_id || null, 'draft', notes || '', owner(req));
  db.prepare('INSERT INTO case_events (case_id, type, detail) VALUES (?,?,?)')
    .run(r.lastInsertRowid, 'created', 'Case started');
  res.status(201).json({ case: { id: r.lastInsertRowid, case_title, status: 'draft' } });
});

const VALID_STATUS = ['draft', 'filed', 'in_progress', 'resolved'];

// PATCH /api/cases/:id — update status / filed_with / next_date / case_no
router.patch('/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM cases WHERE id = ? AND owner_phone = ?').get(req.params.id, owner(req));
  if (!c) return res.status(404).json({ error: 'Case not found' });
  const { status, filed_with, next_date, case_no, notes } = req.body || {};
  if (status !== undefined && !VALID_STATUS.includes(status)) {
    return res.status(400).json({ error: `invalid status (${VALID_STATUS.join(', ')})` });
  }
  for (const [k, v] of Object.entries({ filed_with, next_date, case_no, notes })) {
    if (v !== undefined && String(v).length > 2000) {
      return res.status(400).json({ error: `${k} too long (max 2000)` });
    }
  }
  db.prepare('UPDATE cases SET status=COALESCE(?,status), filed_with=COALESCE(?,filed_with), next_date=COALESCE(?,next_date), case_no=COALESCE(?,case_no), notes=COALESCE(?,notes) WHERE id=?')
    .run(status || null, filed_with || null, next_date || null, case_no || null, notes || null, c.id);
  if (status && status !== c.status) {
    db.prepare('INSERT INTO case_events (case_id, type, detail) VALUES (?,?,?)')
      .run(c.id, 'status', `Status changed to ${status}`);
  }
  const updated = db.prepare('SELECT * FROM cases WHERE id = ?').get(c.id);
  res.json({ case: updated });
});

// POST /api/cases/:id/event
router.post('/:id/event', (req, res) => {
  const c = db.prepare('SELECT id FROM cases WHERE id = ? AND owner_phone = ?').get(req.params.id, owner(req));
  if (!c) return res.status(404).json({ error: 'Case not found' });
  const { type = 'note', detail } = req.body || {};
  if (!detail) return res.status(400).json({ error: 'detail required' });
  if (String(detail).length > 2000) return res.status(400).json({ error: 'detail too long (max 2000)' });
  db.prepare('INSERT INTO case_events (case_id, type, detail) VALUES (?,?,?)').run(c.id, type, detail);
  res.status(201).json({ ok: true });
});

// POST /api/cases/:id/document — save a generated document
router.post('/:id/document', (req, res) => {
  const c = db.prepare('SELECT id FROM cases WHERE id = ? AND owner_phone = ?').get(req.params.id, owner(req));
  if (!c) return res.status(404).json({ error: 'Case not found' });
  const { title, content } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: 'title and content required' });
  const r = db.prepare('INSERT INTO case_documents (case_id, title, content) VALUES (?,?,?)').run(c.id, title, content);
  res.status(201).json({ document: { id: r.lastInsertRowid, title } });
});

// DELETE /api/cases/:id
router.delete('/:id', (req, res) => {
  const r = db.prepare('DELETE FROM cases WHERE id = ? AND owner_phone = ?').run(req.params.id, owner(req));
  if (r.changes === 0) return res.status(404).json({ error: 'Case not found' });
  res.json({ ok: true });
});

export default router;