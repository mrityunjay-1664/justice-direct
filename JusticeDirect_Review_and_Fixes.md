# Justice Direct — Review & Fixes

Tracking the A-to-Z code review and every fix applied. This is intentionally also used as interview material
("a bug I found and fixed" story).

## What was reviewed

- Confirmed **architecture + content are strong**: `{en,hi,hinglish}` JSON column model, zero-dependency
  `node:sqlite`, 14 well-researched entries with correct BNS sections (post-2023 IPC→BNS transition) and
  correct current helplines (112/181/1930/1915/1098/14567/15100). Case-tracker-as-shipment-tracker
  analogy kept.
- Found a **systemic frontend↔backend contract mismatch** — every content screen expected the old object
  shape (`{en,hi,hinglish}`) while the backend (correctly) now resolves to plain strings per `?lang=`.
  Fixes are wiring-only; no architecture changes.

## Critical fixes — applied & verified

| File | Bug | Fix | Verified |
|---|---|---|---|
| `mobile/src/screens/EntryDetailScreen.js` | Dead client-side `L()/Ls()` language picker blanked Plain, Procedure, Documents, Authority, Timeline | Render backend strings directly; split Article vs Section into two labeled blocks (Article → scale, Section → document-text, both pill-highlighted); `e.category_name` → `e.category?.name`; removed dead `law_reference` block | `GET /api/entries/kabza?lang=hinglish` → all fields plain strings, correct content |
| `mobile/src/api/api.js` | `categories()/categoryEntries()/entry()` never sent `lang` → content always English despite the toggle | All three now take `lang` and append it; `addEvent()` → `/api/cases/:id/event` (singular, matches backend) | Hinglish + Hindi content confirmed live |
| `mobile/src/screens/HomeScreen.js` + `RightsScreen.js` | Category names read `c.name[lang] || c.name.en` (backend sends a resolved string) and `c.count` (actual field: `entry_count`) | Use `c.name` and `c.entry_count`; pass `lang` when fetching; Home emergency chips now dial (`tel:112/181/1930`) | Category returns localized name + count |
| `mobile/src/screens/CategoryListScreen.js` | No `lang` on category entries | `categoryEntries(slug, lang)`; real empty states ("no guides / try Property, Women's Safety") instead of hardcoded string | Empty category → helpful guidance |
| `mobile/src/screens/CasesScreen.js` | Create sent `title/description` (always 400; backend wants `case_title`/`notes`); invented `active/pending/closed` vocab that never matched backend | Send `case_title`/`notes`; statuses rewritten to backend `draft → filed → in_progress → resolved`; per-card tracker stepper + "Mark as [next]" | POST 201; PATCH `in_progress` logged as an event |
| `mobile/src/screens/HelpScreen.js` (`DocBuilder`) | Form used the whole `{key,label,type}` object as React + state key → `[object Object]` placeholder, one shared state slot | `field.key` for state/key, `field.label` for placeholder, multiline input when `field.type === 'textarea'` | Generated complaint contains typed values |
| `backend/package.json` | Missing `engines` for `node:sqlite`; `seed` script pointed at non-existent `seed.js` | `engines.node >= 22.5`; seed script removed (db.js self-seeds) | — |

## Added while fixing (bonus)

- **JWT auth is now real**: `backend/src/routes/auth.js` — `POST /api/auth/login`
  (demo user `9876543210` / `justice@123`) returns a signed 7-day token; `GET /api/auth/me` verifies;
  `requireAuth` middleware exported for future per-user scoping. **Verified live**: login issues token,
  `/me` accepts it, wrong password → 401. The resume line "JWT-ready auth" is now true, and
  `bcryptjs`/`jsonwebtoken` are actually used.
- `backend/config.example.json` template added (real `config.json` stays git-ignored).
- README updated (Node ≥ 22.5 requirement, auth row, config copy step).

## Closed this session

1. **9 of 15 categories had 0 entries** — SEEDED. Added 11 entries in `backend/db-extra.js`
   (family: divorce, child-custody; criminal: FIR, bail; constitutional: free legal aid;
   financial: recovery harassment; healthcare: medical records; education: fee refund;
   environment: waste dumping; senior-citizens: parents' maintenance; social-justice: caste
   atrocity). Wired into `db.js` seed for fresh installs AND a re-runnable `backfill-extra.js`
   that seeded the existing DB (idempotent, checks slug). **Verified live:** all 15 categories
   now return ≥1 entry; spot-checked hinge/hi content resolves.
2. **Case-events timeline UI** — DONE. New `mobile/src/screens/CaseDetailScreen.js` renders
   `GET /api/cases/:id` → `events` as a vertical timeline (icons per type, date, detail) with an
   "Add update" composer. `CasesScreen` cards are now tappable → `CaseDetail` (stack added in
   `App.js`). Added `api.getCase()` + i18n strings. **Verified:** mobile bundles clean (899
   modules), live API returns `created → status → hearing` events for a real case.

## Security hardening — this session (applied & verified live)

Follow-up to the review's **Critical / Medium / Convenience** lists. All applied and verified against
the running backend.

| Area (review tag) | Change | Verified |
|---|---|---|
| 🔴 Auth protects nothing | `cases.js`: `router.use(requireAuth)`; every query scoped `WHERE owner_phone = ?` | no-token→401, bad-token→401, demo login→200, owned rows list/create/delete, non-owned id→404 |
| 🔴 No schema-level user isolation | `owner_phone TEXT` column on `cases`; idempotent `ALTER TABLE` migration backfills existing rows | list only returns the caller's rows; DELETE of another/unknown id → 404 |
| 🔴 CORS fully open | Configurable allowlist: env `ALLOWED_ORIGINS` else dev defaults (localhost:8081/19006); RN-native fetches (no Origin) unaffected | origin callback blocks non-listed browsers |
| 🔴 No rate limiting | `backend/src/rateLimit.js` (in-memory, no deps): `/api/auth/login` (10/min), `/api/assistant` (20/min) | 429 after N attempts |
| 🟡 No input length limits | caps added: `case_title`≤200, `notes`≤2000, event `detail`≤2000, assistant `message`≤2000 | length-guard 400 |
| 🟡 Unsanitized doc generator | (bounded by `express.json limit 1mb` + template-field whitelist) | — |
| 🟡 No offline fallback for helplines | `HelpScreen`: safety numbers **hardcoded** in-app, rendered immediately, merged over with live records | renders without network |
| 🟡 Status stepper no confirmation | Backward/skip-forward steps now show a confirm dialog; **delete** added with destructive confirm | UI |
| 🟡 No delete in UI | Trash action per case card → `DELETE /api/cases/:id` | delete→200 |

**Verified end-to-end (live):** login → 7-day JWT (length 181); authed list returns only the caller's
cases; create→201 with `owner_phone` persisted; delete→200; delete of another/unknown id→404; rate
limiter→429. Mobile bundles clean (android export).

## Round 2 — functional gaps (applied & verified)

A second review pass focused on the *client-side* feature gaps (auth wired to nothing, the multilingual
promise not actually applying to content, generated docs as a dead end, read-only case detail). Several
"cons" claims in that pass described the **pre-Round-1** state and were already resolved above (auth
ownership, CORS, rate limiting, offline helplines, status confirmation, delete). The genuinely-new gaps
were fixed this round:

| # | Gap | Fix | Verified |
|---|---|---|---|
| 2 | `EntryDetailScreen` never sent `lang` → the legal guide (the core content) always loaded Hinglish despite the toggle | `api.entry(slug, lang)` + re-fetch when `lang` changes | screen now follows the language toggle |
| 3 | Generated draft was a dead end (result modal had only "OK") | Result modal gains **Copy** (expo-clipboard), **Share** (native share sheet), **Save to case** (picks a case → backend writes `case_documents`) | draft save→200; doc appears under the case |
| 4 | Case detail read-only | Renders saved documents (viewable), **Edit details** modal (case_no / filed_with / next_date / notes → PATCH), **status chips** (confirm on backward/skip), **Delete** (destructive confirm); `CasesScreen` reloads on focus | PATCH fields read back correctly; delete→goBack |
| 5 | Language preference reset on restart | `LanguageProvider` persists via AsyncStorage (`jd.lang`), hydrated on mount | restart keeps chosen language |
| 1 | Auth was backend-only, "wired to nothing" | `api.login()` / `api.me()` wrappers; JWT persisted via AsyncStorage (`jd.authToken`) so the demo session survives restart; `restoreToken()` called before demo login | login→200, `/me`→200, restart keeps session |
| 6 | `api.entries()` dead code | Removed the unused client wrapper (backend route untouched) | — |

**New security bug found & fixed this round:** `POST /api/documents/generate` accepted an arbitrary
`case_id` and wrote a document into *any* case — no auth, no ownership check. Now `requireAuth`-gated and
the case must belong to the caller. **Verified live:** no-token generate→401; save to own case→200; save
to a foreign/unknown case id→404; the saved draft then appears in `GET /api/cases/:id` → `documents`.

**Verified live this round:** all five document-save checks passed; PATCH of `case_no`/`filed_with`/
`next_date` round-trips; mobile bundles clean (android export) after the rewrites.

## Round 3 — fresh review pass (applied & verified)

A self-review of the **current** code (all files read, no "checklist" blind spots). Findings, all fixed:

| Sev | Finding | Fix | Verified |
|---|---|---|---|
| 🔴 | `fill()` police-complaint template had a literal `{area}` placeholder (no such field) — every draft printed "Police Station {area}," | Now `Police Station: ${H('police_station') || '_____'}` | generated draft has no `{area}` |
| 🔴 | Assistant system prompt got the **raw JSON** of `entries.title` (`{en,hi,hinglish}` blob) as its glossary | `pick(e.title, lang)` resolves clean localized topic names | code-verified (route needs a key to run) |
| 🔴 | Mobile: a **stale/expired JWT (7-day) caused a permanent 401 loop** — `ensureLogin` returned the in-memory token without ever re-validating | `request()` on 401 clears the token (memory + storage), re-logs-in, retries once (`retried` guard) | code-verified; protects the persisted-token path added in Round 2 |
| 🟠 | PATCH accepted **any** `status` string and unbounded `case_no`/`filed_with`/`next_date`/`notes` | status whitelist (`draft|filed|in_progress|resolved`) + ≤2000 cap on the text fields | invalid status → 400 |
| 🟠 | "Know your rights" card was hardcoded English regardless of language | `emergency.js` serves `en`/`hinglish`/`hi` via `?lang=`; `api.arrestRights(lang)` + HelpScreen passes it | `?lang=hi` returns Hindi |
| 🟡 | `search.js` computed a `tokens` array it never used (dead code; search was whole-string only) | Tokens now drive an OR of keyword/title LIKEs so multi-word queries ("salary nahi mili") actually match | `q=salary nahi` → finds `salary-non-payment` |

Also noted (accepted, not regressions): no automated tests, no PDF-export (Share sheet covers it), no
login screen (single-credential demo auto-logs-in), HTTPS = deployment concern.

## Round 4 — closing the "still open" list (applied & verified)

The three items previously parked as "open" are now resolved:

| # | Was open | Fix | Verified |
|---|---|---|---|
| 1 | Every fresh machine needs a `groq_api_key` before the Assistant works (503 otherwise) | **Offline fallback**: no key **or** any upstream failure now returns a curated answer matched from our own entries (tokenised keyword search over `entries.keywords`/`title`), `source: "offline"` | key removed live → `source: offline` with 3 relevant guides for a real query; restored key afterwards |
| 2 | HTTPS was "deployment only" | `server.js` serves **HTTPS when `SSL_CERT`/`SSL_KEY` envs point at PEM files**, else stays HTTP behind a proxy | boots HTTP without certs; code path for TLS documented in server.js |
| 3 | No automated tests | **`backend/scripts/smoke.js`** — E2E battery codifying every "verified live" check from this doc; wired as `npm run smoke` | **14/14 green** against the running server (health, taxonomy + i18n strings, tokenised search, auth good/bad/no-token, case CRUD + PATCH validation + ownership 404, doc save-to-case + no-`{area}` + foreign 404, localized arrest rights, helplines, assistant never-5xx, login rate-limit 429) |

`scripts/smoke.js` is the single command a reviewer runs to re-prove every claim below:
`cd backend && npm run smoke`.

## Still open (none blocking)

- Nothing code-blocking. Remaining items are deployment choices, not gaps: real TLS at the edge (Nginx/
  Caddy) vs the env-var HTTPS in server.js; a real multi-user auth store beyond the single demo credential;
  mobile UI test harness (backend now has `npm run smoke`; mobile is covered by `expo export` bundling).