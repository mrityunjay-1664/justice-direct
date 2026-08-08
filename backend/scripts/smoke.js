// Justice Direct — automated smoke / E2E test.
// Codifies every "verified live" check from JusticeDirect_Review_and_Fixes.md so
// a reviewer (or you) can re-run the whole battery in one command:
//
//   node scripts/smoke.js            # against http://localhost:5300
//   SMOKE_URL=https://x npm run smoke
//
// Requires the backend to be running. Exits non-zero on the first failure.

const BASE = process.env.SMOKE_URL || 'http://localhost:5300';
const DEMO = { phone: '9876543210', password: 'justice@123' };

let pass = 0;
let fail = 0;
let token = null;
const failures = [];

function ok(name) { pass++; console.log(`  ✓ ${name}`); }
function bad(name, detail) { fail++; failures.push(`${name}: ${detail}`); console.log(`  ✗ ${name}\n      ${detail}`); }

async function check(name, fn) {
  try { await fn(); ok(name); }
  catch (e) { bad(name, e.message || String(e)); }
}

async function j(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (token && !opts.rawToken) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text }; }
  return { status: res.status, body };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- health / taxonomy ---------------------------------------------------
async function health() {
  const r = await j('/api/health');
  if (r.status !== 200 || r.body.status !== 'online') throw new Error(`got ${r.status} ${JSON.stringify(r.body)}`);
}

async function categories() {
  const r = await j('/api/categories?lang=hinglish');
  const cs = r.body?.categories;
  if (r.status !== 200 || !Array.isArray(cs)) throw new Error('categories not an array');
  if (cs.length < 10) throw new Error(`only ${cs.length} categories`);
  const c = cs[0];
  if (!c.name || typeof c.entry_count !== 'number') throw new Error('category missing resolved name / entry_count');
}

async function entryLang() {
  const r = await j('/api/categories?lang=hi');
  const slug = r.body?.categories?.[0]?.slug;
  if (!slug) throw new Error('no category slug');
  const e = await j(`/api/categories/${slug}/entries?lang=hi`);
  const first = e.body?.entries?.[0];
  if (!first || typeof first.title !== 'string' || first.title.length === 0) throw new Error('entry title not resolved to a string');
  if (!first.plain || first.plain.length === 0) throw new Error('entry plain not resolved to a string');
}

async function search() {
  // The Round-3 regression: tokenised OR search must surface "salary-non-payment".
  const r = await j('/api/search?q=salary%20nahi');
  const slugs = (r.body.results || []).map((x) => x.slug);
  if (!slugs.includes('salary-non-payment')) throw new Error(`salary-non-payment not found, got: ${slugs.join(',')}`);
}

// ---- auth ----------------------------------------------------------------
async function authLogin() {
  // 429 can linger for 60s if a previous run's rate-limit test is still in its window.
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await j('/api/auth/login', { method: 'POST', body: JSON.stringify(DEMO), rawToken: true });
    if (r.status === 200 && r.body.token) { token = r.body.token; return; }
    if (r.status === 429 && attempt < 2) { console.log('    (rate-limit window still open, waiting 61s…)'); await sleep(61_000); continue; }
    throw new Error(`login got ${r.status} ${JSON.stringify(r.body)}`);
  }
  throw new Error('login failed after retries');
}

async function authMe() {
  const r = await j('/api/auth/me');
  if (r.status !== 200 || r.body.user?.phone !== DEMO.phone) throw new Error(`me got ${r.status}`);
}

async function authBadPassword() {
  const r = await j('/api/auth/login', { method: 'POST', body: JSON.stringify({ phone: DEMO.phone, password: 'wrong' }), rawToken: true });
  if (r.status !== 401) throw new Error(`expected 401, got ${r.status}`);
}

async function authNoToken() {
  const r = await j('/api/cases', { rawToken: true });
  if (r.status !== 401) throw new Error(`no-token /api/cases expected 401, got ${r.status}`);
}

// ---- cases CRUD + ownership ----------------------------------------------
async function caseFlow() {
  const c = await j('/api/cases', {
    method: 'POST',
    body: JSON.stringify({ case_title: 'Smoke test case', notes: 'created by scripts/smoke.js', status: 'draft' }),
  });
  if (c.status !== 201 || !c.body.case?.id) throw new Error(`create got ${c.status} ${JSON.stringify(c.body)}`);
  const caseId = c.body.case.id;

  const list = await j('/api/cases');
  if (list.status !== 200 || !list.body.cases.some((x) => x.id === caseId)) throw new Error('created case missing from list');

  // PATCH validation (Round-3): invalid status must 400.
  const badPatch = await j(`/api/cases/${caseId}`, { method: 'PATCH', body: JSON.stringify({ status: 'bogus' }) });
  if (badPatch.status !== 400) throw new Error(`invalid status expected 400, got ${badPatch.status}`);

  // PATCH round-trip.
  const patch = await j(`/api/cases/${caseId}`, { method: 'PATCH', body: JSON.stringify({ status: 'in_progress', next_date: '2026-09-01' }) });
  if (patch.status !== 200) throw new Error(`PATCH got ${patch.status}`);
  const got = await j(`/api/cases/${caseId}`);
  const detail = got.body?.case || {};
  if (detail.status !== 'in_progress' || detail.next_date !== '2026-09-01') throw new Error(`PATCH did not round-trip: ${JSON.stringify(detail)}`);

  // Event timeline.
  const ev = await j(`/api/cases/${caseId}/event`, { method: 'POST', body: JSON.stringify({ type: 'hearing', detail: 'smoke hearing' }) });
  if (ev.status !== 201) throw new Error(`addEvent got ${ev.status}`);
  const after = (await j(`/api/cases/${caseId}`)).body?.case || {};
  if (!after.events || after.events.length === 0 || !after.events.some((e) => e.detail === 'smoke hearing')) {
    throw new Error('hearing event not in timeline');
  }

  // Foreign / unknown id must 404 (ownership).
  const foreign = await j('/api/cases/999999', { method: 'PATCH', body: JSON.stringify({ notes: 'x' }) });
  if (foreign.status !== 404) throw new Error(`foreign PATCH expected 404, got ${foreign.status}`);

  // Cleanup.
  const del = await j(`/api/cases/${caseId}`, { method: 'DELETE' });
  if (del.status !== 200) throw new Error(`delete got ${del.status}`);
}

// ---- documents + ownership guard -----------------------------------------
async function docSaveToCase() {
  const c = await j('/api/cases', { method: 'POST', body: JSON.stringify({ case_title: 'Doc smoke case', notes: 'x' }) });
  if (c.status !== 201) throw new Error('create case failed');
  const caseId = c.body.case.id;

  const d = await j('/api/documents/generate', {
    method: 'POST',
    body: JSON.stringify({ slug: 'police-complaint', values: { complainant: 'Smoke User', phone: '9876543210', address: 'Test', police_station: 'Cantonment' }, case_id: caseId }),
  });
  if (d.status !== 200) throw new Error(`generate got ${d.status}`);
  if (!d.body.content || d.body.content.includes('{area}')) throw new Error('draft missing content or has {area} placeholder');

  const g = await j(`/api/cases/${caseId}`);
  const docs = g.body?.case?.documents || [];
  if (!docs.some((x) => x.title === 'Police Complaint (First Information)')) {
    throw new Error('saved document not under the case');
  }

  // Round-2 security fix: writing into a foreign/unknown case must 404.
  const foreign = await j('/api/documents/generate', {
    method: 'POST',
    body: JSON.stringify({ slug: 'police-complaint', values: { complainant: 'X' }, case_id: 999999 }),
  });
  if (foreign.status !== 404) throw new Error(`foreign save expected 404, got ${foreign.status}`);

  await j(`/api/cases/${caseId}`, { method: 'DELETE' });
}

// ---- emergency (Round-3 localized rights) ---------------------------------
async function arrestHindi() {
  const r = await j('/api/emergency/arrest?lang=hi');
  if (r.status !== 200 || r.body.title !== 'गिरफ़्तारी के दौरान अपने अधिकार जानें') {
    throw new Error(`hindi arrest title not returned: ${JSON.stringify(r.body)}`);
  }
}

async function helplines() {
  const r = await j('/api/emergency/helplines');
  if (r.status !== 200 || !Array.isArray(r.body.emergency)) throw new Error('helplines malformed');
}

// ---- assistant (any source is fine; must never 5xx) ------------------------
async function assistant() {
  const r = await j('/api/assistant', { method: 'POST', body: JSON.stringify({ message: 'salary nahi mil rahi', lang: 'hinglish' }) });
  if (r.status !== 200) throw new Error(`assistant got ${r.status}`);
  if (!r.body.answer || r.body.answer.length < 10) throw new Error('assistant returned empty answer');
  if (!['groq', 'offline'].includes(r.body.source)) throw new Error(`unexpected source ${r.body.source}`);
}

// ---- rate limiting ---------------------------------------------------------
async function loginRateLimit() {
  // Hammer past the 10/min cap → the 11th must be 429. Done LAST so it can't
  // poison authLogin() in the same run (window is keyed by IP).
  let got429 = false;
  for (let i = 0; i < 11; i++) {
    const r = await j('/api/auth/login', { method: 'POST', body: JSON.stringify({ phone: '1', password: 'x' }), rawToken: true });
    if (r.status === 429) { got429 = true; break; }
    if (r.status !== 401) throw new Error(`unexpected ${r.status} on attempt ${i}`);
  }
  if (!got429) throw new Error('no 429 after 10+ login attempts');
}

async function main() {
  console.log(`\nJustice Direct smoke — ${BASE}\n`);
  await check('GET /api/health', health);
  await check('GET /api/categories (resolved names + entry_count)', categories);
  await check('GET /api/categories/:slug/entries?lang=hi (resolved strings)', entryLang);
  await check('GET /api/search?q=salary nahi (tokenised OR)', search);
  await check('POST /api/auth/login (demo creds)', authLogin);
  await check('GET /api/auth/me (Bearer token)', authMe);
  await check('POST /api/auth/login (wrong password → 401)', authBadPassword);
  await check('GET /api/cases (no token → 401)', authNoToken);
  await check('Cases CRUD + PATCH validation + ownership 404', caseFlow);
  await check('Documents generate + save-to-case + {area} + foreign 404', docSaveToCase);
  await check('GET /api/emergency/arrest?lang=hi (localized)', arrestHindi);
  await check('GET /api/emergency/helplines', helplines);
  await check('POST /api/assistant (never 5xx)', assistant);
  await check('Rate limit /api/auth/login (10/min → 429)', loginRateLimit);

  console.log(`\n${pass} passed, ${fail} failed\n`);
  if (fail) {
    console.log('Failures:');
    failures.forEach((f) => console.log('  - ' + f));
    process.exit(1);
  }
  console.log('Smoke: ALL GREEN');
}

main().catch((e) => { console.error('Smoke crashed:', e); process.exit(1); });
