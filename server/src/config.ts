import path from 'node:path';
import fs from 'node:fs';

function loadEnvFile() {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../.env'),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
        if (!(key in process.env)) {
          process.env[key] = val;
        }
      }
      break;
    }
  }
}

loadEnvFile();

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'pglite://./data/roam-report-pg',
  jwtSecret: process.env.JWT_SECRET || 'roam-report-dev-jwt-secret-key-2026-editorial',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  autoSeed: (process.env.AUTO_SEED || 'true').toLowerCase() === 'true',
  uploadsDir: path.resolve(process.cwd(), process.cwd().endsWith('server') ? 'uploads' : 'server/uploads'),
};
