const { Client } = require('./apps/web/node_modules/pg');
const fs = require('fs');

const env = fs.readFileSync('./apps/web/.env', 'utf8');
const url = env.match(/DATABASE_URL=(.+)/)?.[1]?.trim();

const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

client.connect().then(async () => {
  console.log('Connected to Neon');
  const sql = fs.readFileSync('database/schema/schema.sql', 'utf8');
  try {
    await client.query(sql);
    console.log('Schema applied!');
  } catch(e) {
    console.log('Error:', e.message.substring(0, 200));
  }
  const t = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'");
  console.log('Tables:', t.rows.map(r => r.table_name).join(', '));
  await client.end();
}).catch(e => console.log('Connection failed:', e.message.substring(0, 200)));
