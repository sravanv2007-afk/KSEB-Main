const app = require('./app');
const config = require('./config/env');
const { checkDatabaseConnection } = require('./db/pool');

async function start() {
  try {
    await checkDatabaseConnection();
    console.log(`[DB] Connected to MySQL (${config.db.host}:${config.db.port}/${config.db.database})`);
  } catch (err) {
    console.warn(
      `[DB] Warning: Could not connect to MySQL on startup (${err.message}). Server will still start; check .env and MySQL.`
    );
  }

  app.listen(config.port, () => {
    console.log(`[API] KSEB Complaint Tracker API running at http://localhost:${config.port}`);
    console.log(`[API] Health check: http://localhost:${config.port}/api/health`);
  });
}

start();
