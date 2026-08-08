# ⚖️ Justice Direct

**"Your legal rights, in your language."**
A mobile-first self-service platform that turns Indian legal rights into simple, actionable steps — in **Hinglish, English and Hindi** — for people who can't afford or don't know how to approach lawyers.

> Built for the GoComet interview portfolio. Full-stack: Node/Express + SQLite backend with a React Native (Expo) mobile app.

---

## The problem

Most Indians face legal problems — property grab (*kabza*), UPI fraud, non-payment of salary, police refusing an FIR — but the law is written in dense English legalese. Lawyers are expensive. Helplines are unknown. Result: people either do nothing or get cheated by touts.

## The solution

Justice Direct gives a common person **what the law says**, **step-by-step what to do**, **which authority to contact**, and **ready-to-print document drafts** — all in their own language. An **AI assistant** answers in plain Hinglish using our curated legal glossary.

---

## ✨ Features

| Module | What it does |
|---|---|
| **Rights Explorer** | 15 legal categories × curated guides (plain-law, act/section, step-by-step, documents, authority, timeline) |
| **AI Assistant** | Ask in your own words → step-by-step answer in Hinglish/Hindi/English (Groq, free OpenAI-compatible endpoint) |
| **Case Tracker** | Create your own case (FIR etc.), update status, follow a **visual event timeline** — no lawyer needed to stay organized |
| **Document Generator** | Police complaint, RTI, consumer complaint, legal notice — fill a form, get a printable draft |
| **Emergency & Safety** | One-tap helplines (112, 181, 1930…), "Know your rights during arrest" offline card |
| **Multi-language** | Full UI + content toggle: हिंग्लिश / English / हिंदी |
| **Auth (JWT)** | Minimal login stub (`/api/auth/login`, `/me`) with `requireAuth` middleware ready for per-user cases |

## 🗂️ Taxonomy (15 categories)

property · womens-safety · cyber-crime · consumer · employment · police-rights · family · criminal · constitutional · financial · healthcare · education · environment · senior-citizens · social-justice

Every entry carries `{en, hi, hinglish}` fields so content reads naturally in all three languages.

---

## 🧱 Architecture

```
justice-direct/
├── backend/                 # Node/Express + SQLite (no native deps)
│   ├── server.js            # API entry, port 5300
│   ├── db.js                # schema + seed (15 categories, entries, cases, documents, helplines, templates)
│   ├── db-extra.js          # extra entries for the 9 remaining categories (fresh-install seed)
│   ├── backfill-extra.js    # idempotent: seed those entries into an already-created DB
│   ├── justice.db           # SQLite file (node:sqlite DatabaseSync)
│   ├── config.json          # optional groq_api_key (kept out of code)
│   └── src/routes/
│       ├── categories.js    # taxonomy + entries-per-category
│       ├── entries.js       # full multi-language guide detail
│       ├── search.js        # fuzzy keyword search
│       ├── cases.js         # case CRUD + events + documents
│       ├── documents.js     # template list + draft generator
│       ├── emergency.js     # helplines + arrest rights
│       └── assistant.js     # AI chat via Groq (llama-3.3-70b)
└── mobile/                  # Expo / React Native app
    └── src/
        ├── App.js           # 4-tab navigation
        ├── theme.js         # Navy #1B3A5C · Amber #E8A33D · Green #3E8A5C · Red #D64545
        ├── i18n/            # Hinglish / English / हिंदी toggle
        ├── api/api.js       # typed API client (EXPO_PUBLIC_API_URL override)
        ├── components/      # Card, ScreenHeader, badges, buttons
        └── screens/         # Home, Rights, My Cases (+ Case Detail timeline), Help, EntryDetail, CategoryList, Assistant
```

**Key engineering choices**
- `node:sqlite` (Node's built-in `DatabaseSync`) → **zero native dependencies**, instant setup, easy to demo on any machine.
- JSON columns for multi-language content → schema stays simple, content is flexible.
- SPA-friendly: assistant route reads the Groq key from a git-ignored `config.json`, never from code.

---

## 🚀 Run it

### Backend (already on `http://localhost:5300`)
```bash
cd backend
npm install
node server.js          # → Justice Direct API on http://localhost:5300
```
> Requires **Node ≥ 22.5** (uses the built-in `node:sqlite` — zero native dependencies).

Run the automated E2E smoke test (codifies every "verified" claim in the review doc):
```bash
npm run smoke            # 14 checks: auth, ownership, PATCH validation, doc save, rate limit…
```

For the AI assistant, copy the template and add your Groq key (never commit it):
```bash
cp config.example.json config.json   # then put your groq_api_key in config.json
```
> The assistant **degrades gracefully**: without a key (or if Groq is down) it answers from built-in
> guides (`source: "offline"`) instead of failing. Optional HTTPS: `SSL_CERT`/`SSL_KEY` envs.

### Mobile app
```bash
cd mobile
npm install
# Phone on same Wi-Fi as this machine:
EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:5300 npx expo start
# Scan the QR with Expo Go (Android) / Camera (iOS). Android emulator uses 10.0.2.2 automatically.
```
> No device? `npx expo start` and press **w** for web preview.

### Try the demo path
1. **Home** → tap a topic (e.g. *Property*) → open **Illegal Possession (Kabza)** → see law, steps, documents.
2. Scroll to **Ask in your own words** → type *"mera makaan kisi ne kabza kar liya, kya karu?"* → AI answers in Hinglish.
3. **My Cases** → *New Case* → track an FIR.
4. **Help** → generate a **police complaint** draft → preview.

---

## 🔒 Security note
The Groq API key lives in `backend/config.json` (git-ignored). No keys/tokens are ever stored or shown in code.

## 📚 Sources
Rights content summarizes publicly available Indian law (Constitution, BNS/IPC, consumer/RTI acts) for self-help education — not legal advice.

---

*Built with Node.js, SQLite, Express, React Native (Expo), Groq. — M.*
