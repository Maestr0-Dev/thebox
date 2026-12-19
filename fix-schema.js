const { Client } = require('./apps/web/node_modules/pg');
const fs = require('fs');
const url = fs.readFileSync('./apps/web/.env','utf8').match(/DATABASE_URL=(.+)/)?.[1]?.trim();
const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
c.connect().then(async () => {
  await c.query('ALTER TABLE users ALTER COLUMN display_id DROP NOT NULL');
  await c.query("ALTER TABLE users ALTER COLUMN display_id SET DEFAULT ''");
  await c.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_display_id_format');
  console.log('Schema fixed!');
  await c.end();
}).catch(e => console.log('Error:', e.message));
