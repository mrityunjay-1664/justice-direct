# Justice Direct — Interview Prep (GoComet)

A rich full-stack portfolio project that shows **empathy for the user**, a **real social problem**, and solid **engineering fundamentals** — a strong alternative to a generic CRUD app.

---

## 30-second pitch (say this)

> "Justice Direct is a mobile app that turns Indian legal rights into simple, actionable steps in Hinglish, English and Hindi — for people who can't afford lawyers or don't know where to start. I built the whole thing myself: a Node/Express + SQLite backend with 15 legal categories and a multi-language content model, plus an Expo/React Native app with four tabs, a case tracker, a document generator, and an AI assistant that answers legal questions in plain Hinglish. The point I want to make is I don't just build CRUD — I designed the data model so one schema serves three languages, and I used Node's built-in SQLite so it runs on any machine with zero install friction."

---

## Why this project for GoComet

- **Full-stack ownership**: backend API + database + mobile UI, all from scratch.
- **Product thinking**: chose a hard, real problem women/workers/small-owners face.
- **Mobile-first** — you built for the phone, matching how the actual users (and GoComet's mobile logistics world) work.
- **AI integration** — modern, demos that you can wire external APIs (like freight/shipment data).
- **Clean engineering** decisions you can defend in the interview (see table below).

---

## Talking points (hook these when asked)

| Question | Your answer |
|---|---|
| **Why SQLite?** | "I used Node's built-in `node:sqlite` — zero native dependencies. It ships with Node 22+, so the app runs anywhere without install pain. For a demo-grade project that's a real advantage, not a shortcut." |
| **How do you handle 3 languages?** | "Each entry stores `{en, hi, hinglish}` as JSON columns. The API reads a `lang` param and picks the right field with a fallback chain (hinglish → hi → en). UI strings have their own dictionary. One schema, three languages." |
| **How does the AI assistant work?** | "It calls Groq's OpenAI-compatible endpoint with a system prompt that feeds in our curated topic list, so the model answers from *our* data where possible and never invents fake legal sections. I add a strong disclaimer in every answer." |
| **Document generator** | "I write fill-in-the-blank template functions for police complaint, RTI, consumer complaint, legal notice, and spooled the form fields from the backend so adding a new template is data-only." |
| **Hardest bug?** | "Resolving a config path from an ES module. `new URL().pathname` gave `/C:/...` which `fs.existsSync` rejects on Windows. Fix: `fileURLToPath`. A small, very real cross-platform bug." |
| **Scaling?** | "Glossary → Postgres, add SMS/call integration for the actually-emergency parts, move the assistant to a proper LLM with hallucination-checking, add lawyers/mediators marketplace." |

## Architecture one-liner
Node + Express + SQLite → JSON multi-language content → REST API → Expo RN client with 4 tabs.

---

## 5-minute live demo script

1. **Start backend** — `node server.js` → `Justice Direct API on http://localhost:5300`.
2. **Health** — `curl http://localhost:5300/api/health` → `online`.
3. **Categories** — show 15 legal categories return in one call.
4. **Search** — `search?q=kabza` → returns *Illegal Possession*.
5. **Detail** — open *Kabza* → toggle **हिंदी** → shows law + steps in Hindi.
6. **AI** — POST `mera makaan kisi ne kabza kar liya?` → Hinglish step-by-step answer.
7. **Docs** — Help tab → *police-complaint* → fill → printable draft.
8. **Case** — My Cases → New Case → track an FIR.
9. **Wrap** — "I designed the data model first, then the API, then the app — and the whole thing runs on built-in SQLite with zero install friction."

> Truth: even if you can only demo the curl commands, the backend is the part interviewers probe. Be fluent there first.

---

## Fit for GoComet
GoComet does **logistics software** (shipment tracking, visibility). Justice Direct's **case tracker (create → events → status)** is the same mental model as shipment tracking — mention that: *"tracking a legal case is designed exactly like tracking a shipment: create, append events, read status."* That maps your work to their domain in one sentence.

---

## Resume line (paste-ready)
> **Justice Direct · Full-stack (Node/Express + SQLite + React Native)** — Launched a mobile self-service platform that turns 15 categories of Indian legal rights into local-language, step-by-step guides. Built a zero-dependency REST API (REST, JWT-ready auth, fuzzy search) serving an Expo app with case-tracking, a document generator (police/RTI/consumer/notice), and a Hinglish/Hindi/English-aware AI assistant via a language model API. Node.js, Express, SQLite, React Native, React.