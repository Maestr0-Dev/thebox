const { Client } = require('./apps/web/node_modules/pg');
const fs = require('fs');
const url = fs.readFileSync('./apps/web/.env','utf8').match(/DATABASE_URL=(.+)/)?.[1]?.trim();
const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
c.connect().then(async () => {
  await c.query("ALTER TABLE posts ADD COLUMN IF NOT EXISTS guest_name VARCHAR(50)");
  await c.query("ALTER TABLE posts ALTER COLUMN user_id DROP NOT NULL");
  console.log('Schema updated for guest posts');
  await c.end();
}).catch(e => console.log('Error:', e.message));
