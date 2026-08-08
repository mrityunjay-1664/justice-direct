// Parse JSON columns safely (all content stored as JSON text in SQLite)
export function j(v, fallback = null) {
  if (!v) return fallback;
  try { return JSON.parse(v); } catch { return fallback; }
}

// Pick a language variant, defaulting gracefully: hinglish → hi → en → raw
export function pick(v, lang) {
  const obj = j(v, v);
  if (obj && typeof obj === 'object') {
    if (obj[lang]) return obj[lang];
    if (lang === 'hinglish' && obj.hi) return obj.hi;
    if (obj.hi) return obj.hi;
    if (obj.en) return obj.en;
  }
  return obj || '';
}