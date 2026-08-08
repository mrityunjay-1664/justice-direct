// Multi-language legal assistant — "ask in your own words" via Groq (free OpenAI-compatible endpoint).
// Degrades gracefully to a curated offline answer when no API key is configured OR the upstream fails,
// so a fresh machine (or a cash-strapped demo) still gets a useful legal reply.
import { Router } from 'express';
import db from '../../db.js';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { rateLimit } from '../rateLimit.js';
import { pick } from '../util.js';

const router = Router();

// Guard the paid Groq endpoint — bound both cost (rate) and abuse surface (length).
router.use('/', rateLimit({ windowMs: 60_000, max: 20, message: 'Too many requests, please wait a moment.' }));

function getApiKey() {
  // Load from config.json if present (like Jarvis setup), else env var
  const cfgPath = fileURLToPath(new URL('../../config.json', import.meta.url));
  if (existsSync(cfgPath)) {
    try {
      const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
      if (cfg.groq_api_key) return cfg.groq_api_key;
    } catch {}
  }
  return process.env.GROQ_API_KEY || null;
}

// Offline fallback: match the user's words against our own curated entries and
// answer from that data. No network, no key — the Assistant always has a reply.
function offlineAnswer(message, lang) {
  const tokens = String(message).toLowerCase().split(/[\s,;.?]+/).filter(t => t.length > 1).slice(0, 4);
  const lines = [];
  lines.push('(Offline mode — no AI key configured, answering from Justice Direct’s built-in guides.)\n');

  if (tokens.length) {
    const where = tokens.map(() => 'LOWER(e.keywords) LIKE ? OR LOWER(e.title) LIKE ?').join(' OR ');
    const params = tokens.flatMap(t => [`%${t}%`, `%${t}%`]);
    const rows = db.prepare(`
      SELECT e.slug, e.title, e.plain FROM entries e
      WHERE ${where} ORDER BY e.popular DESC, e.id LIMIT 3
    `).all(...params);
    const matched = rows.filter(Boolean);
    if (matched.length) {
      lines.push('Relevant guides from this app:\n');
      matched.forEach(r => lines.push(`• ${pick(r.title, lang)} — ${pick(r.plain, lang)}`));
    } else {
      lines.push('I could not find a matching guide offline. Try a simpler keyword (e.g. rent, FIR, salary, kabza).');
    }
  } else {
    lines.push('Please describe your issue in a few words (e.g. “malik rent nahi de raha”) and I will match a guide.');
  }

  lines.push('\nIf you need a lawyer, call NALSA helpline 15100 for free legal aid (Article 39A).');
  lines.push('This is general information, not legal advice.');
  return lines.join('\n');
}

// POST /api/assistant { message, lang }
router.post('/', async (req, res) => {
  const { message, lang = 'hinglish' } = req.body || {};
  if (!message) return res.status(400).json({ error: 'message required' });
  if (typeof message !== 'string' || message.length > 2000) {
    return res.status(400).json({ error: 'message too long (max 2000 chars)' });
  }

  const key = getApiKey();

  // Pull a compact legal glossary so the model answers from OUR curated data where possible.
  // title is stored as JSON {en,hi,hinglish} — resolve it to the requested language.
  const entries = db.prepare('SELECT title, keywords FROM entries LIMIT 200').all();
  const gloss = entries.map(e => pick(e.title, lang)).filter(Boolean).slice(0, 60).join(', ');

  const system =
    'You are Justice Direct, an Indian legal assistant for common people. Answer in ' + lang + ' (plain, simple language, no jargon). ' +
    'Use the user-facing topics you know: ' + gloss + '. ' +
    'Structure: (1) what the law says, (2) what the person should do step by step, (3) which authority/helpline to contact, (4) disclaimer that this is general information not legal advice. ' +
    'Be calm, encouraging, specific. Never invent fake legal sections — if unsure, say to consult a free lawyer via NALSA (15100).';

  // No key on this machine → don't fail, answer from our curated guides.
  if (!key) {
    return res.json({ answer: offlineAnswer(message, lang), source: 'offline' });
  }

  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: message },
        ],
        temperature: 0.4,
        max_tokens: 700,
      }),
    });
    if (!r.ok) {
      const body = await r.text();
      // Upstream hiccup → same graceful offline path instead of a raw 502.
      return res.json({ answer: offlineAnswer(message, lang) + `\n\n(Note: the AI provider was unavailable (${r.status}); showing the offline answer above.)`, source: 'offline' });
    }
    const data = await r.json();
    const text = data.choices?.[0]?.message?.content || 'No response.';
    res.json({ answer: text, source: 'groq' });
  } catch (e) {
    return res.json({ answer: offlineAnswer(message, lang) + `\n\n(Note: the AI provider request failed (${e.message}); showing the offline answer above.)`, source: 'offline' });
  }
});

export default router;
