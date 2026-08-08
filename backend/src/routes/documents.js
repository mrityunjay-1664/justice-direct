// Document generator — turn wizard answers into printable complaint drafts
import { Router } from 'express';
import db from '../../db.js';
import { requireAuth } from './auth.js';

const router = Router();

// GET /api/documents/templates
router.get('/templates', (req, res) => {
  const rows = db.prepare('SELECT slug, name, fields FROM templates ORDER BY id').all();
  res.json({ templates: rows.map(r => ({ slug: r.slug, name: r.name, fields: JSON.parse(r.fields) })) });
});

function fill(slug, values) {
  const v = values || {};
  const H = (k) => (v[k] || '').trim();
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  switch (slug) {
    case 'police-complaint':
      return `TO,\nThe Station House Officer,\nPolice Station: ${H('police_station') || '____________________'}\n${H('address')}\n\nDate: ${today}\n\nSubject: First Information regarding ${H('incident') ? 'the incident described below' : 'an offence'}\n\nRespected Sir/Madam,\n\nI, ${H('complainant')}, residing at ${H('address')}, wish to lodge the following complaint:\n\nOn ${H('date') || '____'} at ${H('place') || '____'}, the following happened: ${H('incident')}. ${H('accused') ? 'The person(s) responsible are: ' + H('accused') + '.' : ''} ${H('witnesses') ? 'The witnesses / evidence are: ' + H('witnesses') + '.' : ''}\n\nI request you to kindly register my complaint and take necessary legal action. I shall provide any further information if required.\n\nYours faithfully,\n${H('name')}\nContact: ${H('phone')}`;
    case 'rti':
      return `TO: The Public Information Officer,\n${H('dept') || '____________________'},\n${H('address')}\n\nDate: ${today}\n\nSubject: Request for information under the Right to Information Act, 2005\n\nRespected Sir/Madam,\n\nI, ${H('applicant')}, residing at ${H('address')}, hereby request the following information under Section 6(1) of the RTI Act, 2005:\n\n${H('query')}\n\nKindly provide the above information within the statutory period of 30 days. My application fee is enclosed/paid as per rules.\n\nYours faithfully,\n${H('name')}\nContact: ${H('phone')}`;
    case 'consumer-complaint':
      return `TO: The District Consumer Disputes Redressal Commission / National Consumer Helpline,\n\nDate: ${today}\n\nSubject: Complaint against ${H('company')}\n\nRespected Sir/Madam,\n\nI, ${H('consumer')}, residing at ${H('address')}, had a transaction with ${H('company')} (order/invoice no. ${H('orderid')}).\n\nDetails of the problem: ${H('problem')}.\n\nThe amount involved is ₹${H('amount')}. Despite my request, the opposite party has failed to provide a satisfactory solution / refund.\n\nI respectfully request the commission to direct the opposite party to ${H('problem') ? 'provide relief' : 'take action'}, including a refund of ₹${H('amount')} and compensation.\n\nYours faithfully,\n${H('name')}\n${H('address')}`;
    case 'legal-notice':
      return `LEGAL NOTICE\n(By ${H('from')})\n\nTo,\n${H('to')},\n${H('toaddr')}\n\nDate: ${today}\n\nSubject: Notice of demand regarding ${H('demand')}\n\nRespected Sir/Madam,\n\nI, ${H('from')}, of ${H('fromaddr')}, through this notice, demand that you: ${H('demand')} within a period of 15 days from receipt of this notice.\n\nIn the event that you fail to comply, I shall be constrained to approach the appropriate court / authority seeking ₹${H('amount')} as compensation, besides costs, and you shall be solely liable for the same.\n\nThis notice is sent without prejudice to any rights I may have.\n\nYours faithfully,\n${H('from')}`;
    default:
      return `Draft generated on ${today}\n\n${Object.entries(values).map(([k, val]) => `${k}: ${val}`).join('\n')}`;
  }
}

// POST /api/documents/generate — { slug, values, case_id? }
// case_id is optional; when present the draft is saved to the caller's OWN case.
router.post('/generate', requireAuth, (req, res) => {
  const { slug, values, case_id } = req.body || {};
  const t = db.prepare('SELECT slug, name FROM templates WHERE slug = ?').get(slug);
  if (!t) return res.status(400).json({ error: 'Unknown template' });
  const content = fill(slug, values);
  if (case_id) {
    const owns = db.prepare('SELECT id FROM cases WHERE id = ? AND owner_phone = ?').get(case_id, req.user.phone);
    if (!owns) return res.status(404).json({ error: 'Case not found' });
    db.prepare('INSERT INTO case_documents (case_id, title, content) VALUES (?,?,?)').run(case_id, t.name, content);
  }
  res.json({ title: t.name, content, generated_at: new Date().toISOString() });
});

export default router;