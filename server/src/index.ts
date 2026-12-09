import { config } from './config.js';
import { createApp } from './app.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';
import { closeDb, getDbMode } from './db/index.js';

async function start() {
  await runMigrations();
  if (config.autoSeed) {
    await seedDatabase(false);
  }

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(
      `[server] The Roam Report API listening on http://localhost:${config.port} (db=${getDbMode()})`
    );
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
