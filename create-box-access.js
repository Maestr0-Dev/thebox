const { Client } = require('./apps/web/node_modules/pg');
const fs = require('fs');
const url = fs.readFileSync('./apps/web/.env','utf8').match(/DATABASE_URL=(.+)/)?.[1]?.trim();
const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
c.connect().then(async () => {
  await c.query("CREATE TABLE IF NOT EXISTS box_access (user_id TEXT NOT NULL, topic VARCHAR(40) NOT NULL, unlocked_at TIMESTAMPTZ DEFAULT NOW(), PRIMARY KEY (user_id, topic))");
  console.log('box_access table created');
  await c.end();
}).catch(e => console.log('Error:', e.message));
