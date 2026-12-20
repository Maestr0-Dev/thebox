const { Client } = require('./apps/web/node_modules/pg');
const fs = require('fs');
const url = fs.readFileSync('./apps/web/.env','utf8').match(/DATABASE_URL=(.+)/)?.[1]?.trim();
const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
c.connect().then(async () => {
  // Delete test/test2 boxes and all posts
  await c.query("DELETE FROM posts WHERE topic IN ('test','test2')");
  await c.query("DELETE FROM topics WHERE name IN ('test','test2')");
  // Check what's left
  const topics = await c.query("SELECT name, is_private FROM topics");
  console.log('Topics:', topics.rows.map(r => r.name).join(', '));
  const posts = await c.query("SELECT topic, COUNT(*) as cnt FROM posts GROUP BY topic");
  console.log('Posts:', posts.rows.map(r => `${r.topic}:${r.cnt}`).join(', '));
  await c.end();
}).catch(e => console.log('Error:', e.message));
