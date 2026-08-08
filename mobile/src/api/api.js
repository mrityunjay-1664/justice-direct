// API client for Justice Direct backend.
// To point a real phone at your machine, set the LAN IP at build/run time:
//   EXPO_PUBLIC_API_URL=http://192.168.1.5:5300 npx expo start
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

function defaultHost() {
  // Android emulator reaches the host via 10.0.2.2; iOS sim & web use localhost.
  if (Platform.OS === 'android') return '10.0.2.2';
  return '127.0.0.1';
}

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || `http://${defaultHost()}:5300`;

// Demo user — the only credential backend/auth.js accepts. Purely for the
// portfolio demo (cases are scoped per user on the backend).
export const DEMO_PHONE = '9876543210';
export const DEMO_PASSWORD = 'justice@123';

const TOKEN_KEY = 'jd.authToken';

let authToken = null;
export function setToken(t) { authToken = t || null; }
export function getToken() { return authToken; }

// Persist the token so a restart keeps the session (no silent logout).
async function rememberToken(token) {
  authToken = token;
  try { await AsyncStorage.setItem(TOKEN_KEY, token); } catch (e) { /* non-fatal */ }
}

// Drop the in-memory + persisted token (used when it turns out invalid/expired).
async function clearToken() {
  authToken = null;
  try { await AsyncStorage.removeItem(TOKEN_KEY); } catch (e) { /* non-fatal */ }
}

export async function login(phone, password) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Login failed (${res.status}) ${body}`);
  }
  const data = await res.json();
  await rememberToken(data.token);
  return data;
}

// Restore a persisted token (called at startup).
export async function restoreToken() {
  if (authToken) return authToken;
  try {
    const saved = await AsyncStorage.getItem(TOKEN_KEY);
    if (saved) authToken = saved;
  } catch (e) { /* non-fatal */ }
  return authToken;
}

// Authenticate before any /api/cases call: persisted token first, else demo login.
export async function ensureLogin() {
  if (authToken) return authToken;
  if (await restoreToken()) return authToken;
  return login(DEMO_PHONE, DEMO_PASSWORD).then(() => authToken);
}

async function request(path, opts = {}, retried = false) {
  const hadToken = !!authToken;
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });
  // Stale/expired token (7-day JWT) → drop it, re-authenticate, and retry ONCE.
  if (res.status === 401 && hadToken && !retried) {
    await clearToken();
    await ensureLogin();
    return request(path, opts, true);
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${body}`);
  }
  return res.json();
}

export const api = {
  // auth
  login,
  me: async () => { await ensureLogin(); return request('/api/auth/me'); },

  // taxonomy (lang drives the server-side language of every field)
  categories: (lang = 'hinglish') => request(`/api/categories?lang=${lang}`),
  categoryEntries: (slug, lang = 'hinglish') =>
    request(`/api/categories/${slug}/entries?lang=${lang}`),
  entry: (slug, lang = 'hinglish') => request(`/api/entries/${slug}?lang=${lang}`),
  search: (q, lang = 'hinglish') =>
    request(`/api/search?q=${encodeURIComponent(q)}&lang=${lang}`),

  // cases (tracking, per-user on the backend)
  async cases() { await ensureLogin(); return request('/api/cases'); },
  async getCase(id) { await ensureLogin(); return request(`/api/cases/${id}`); },
  async createCase(payload) {
    await ensureLogin();
    return request('/api/cases', { method: 'POST', body: JSON.stringify(payload) });
  },
  async updateCase(id, payload) {
    await ensureLogin();
    return request(`/api/cases/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },
  async addEvent(id, payload) {
    await ensureLogin();
    return request(`/api/cases/${id}/event`, { method: 'POST', body: JSON.stringify(payload) });
  },
  async deleteCase(id) {
    await ensureLogin();
    return request(`/api/cases/${id}`, { method: 'DELETE' });
  },

  // documents
  templates: () => request('/api/documents/templates'),
  // payload = { slug, values, case_id? } — case_id saves the draft to that case (auth-required)
  async generateDocument(payload) {
    await ensureLogin();
    return request('/api/documents/generate', { method: 'POST', body: JSON.stringify(payload) });
  },

  // emergency + rights
  helplines: () => request('/api/emergency/helplines'),
  arrestRights: (lang = 'hinglish') => request(`/api/emergency/arrest?lang=${lang}`),

  // AI assistant
  ask: (message, lang = 'hinglish') =>
    request('/api/assistant', {
      method: 'POST',
      body: JSON.stringify({ message, lang }),
    }),
};