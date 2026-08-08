// Justice Direct — Express API (HTTP by default; HTTPS if SSL_CERT/SSL_KEY envs are set)
import express from 'express';
import cors from 'cors';
import { readFileSync, existsSync } from 'fs';
import categoryRoutes from './src/routes/categories.js';
import entryRoutes from './src/routes/entries.js';
import searchRoutes from './src/routes/search.js';
import caseRoutes from './src/routes/cases.js';
import documentRoutes from './src/routes/documents.js';
import emergencyRoutes from './src/routes/emergency.js';
import assistantRoutes from './src/routes/assistant.js';
import authRoutes from './src/routes/auth.js';

const app = express();

// CORS: default = allow the Expo web dev origin (React Native native fetches send no
// Origin, so they're unaffected). For any public deployment, hard-lock via env:
//   ALLOWED_ORIGINS=https://app.example.com,https://admin.example.com
function allowedOrigins() {
  if (process.env.ALLOWED_ORIGINS) return process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim());
  return [
    'http://localhost:8081',
    'http://127.0.0.1:8081',
    'http://localhost:19006',
    'http://127.0.0.1:19006',
  ];
}
const origins = allowedOrigins();
app.use(cors({
  origin(origin, cb) {
    // No Origin (curl, RN native, same-origin) → allow. Browser call from a non-listed origin → block.
    if (!origin || origins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'online', app: 'JusticeDirect' }));
app.use('/api/categories', categoryRoutes);
app.use('/api/entries', entryRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/auth', authRoutes);

const PORT = process.env.PORT || 5300;

// Optional TLS — set SSL_CERT and SSL_KEY (paths to PEM files) to serve HTTPS.
// This is deployment config, not code: a real deployment terminates TLS at the
// proxy (Nginx/Caddy) and this stays HTTP behind it.
const certPath = process.env.SSL_CERT;
const keyPath = process.env.SSL_KEY;
const canTls = certPath && keyPath && existsSync(certPath) && existsSync(keyPath);

if (canTls) {
  const https = await import('https');
  const server = https.createServer(
    { cert: readFileSync(certPath), key: readFileSync(keyPath) },
    app,
  );
  server.listen(PORT, () => console.log(`Justice Direct API on https://localhost:${PORT}`));
} else {
  app.listen(PORT, () => console.log(`Justice Direct API on http://localhost:${PORT}`));
}
