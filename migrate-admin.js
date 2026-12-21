const { Client } = require('./apps/web/node_modules/pg');
const fs = require('fs');
const url = fs.readFileSync('./apps/web/.env','utf8').match(/DATABASE_URL=(.+)/)?.[1]?.trim();
const c = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15000 });
c.connect().then(async () => {
  // Admin roles table
  await c.query(`CREATE TABLE IF NOT EXISTS admin_roles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin','admin','moderator')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    is_active BOOLEAN DEFAULT TRUE
  )`);

  // Audit logs
  await c.query(`CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    admin_id TEXT NOT NULL,
    admin_email TEXT,
    action VARCHAR(50) NOT NULL,
    target_type VARCHAR(30),
    target_id TEXT,
    details JSONB,
    outcome VARCHAR(20) DEFAULT 'success',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`);
  await c.query(`CREATE INDEX IF NOT EXISTS idx_audit_logs_admin ON audit_logs(admin_id)`);
  await c.query(`CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC)`);

  // Legal documents
  await c.query(`CREATE TABLE IF NOT EXISTS legal_documents (
    id SERIAL PRIMARY KEY,
    doc_type VARCHAR(40) NOT NULL,
    version VARCHAR(20) NOT NULL,
    title VARCHAR(200),
    file_path TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    requires_acceptance BOOLEAN DEFAULT TRUE,
    published_by TEXT,
    published_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(doc_type, version)
  )`);

  // Policy acceptance records
  await c.query(`CREATE TABLE IF NOT EXISTS policy_acceptances (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doc_type VARCHAR(40) NOT NULL,
    doc_version VARCHAR(20) NOT NULL,
    accepted_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, doc_type, doc_version)
  )`);

  // Announcements (General box)
  await c.query(`CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(30) DEFAULT 'general',
    is_pinned BOOLEAN DEFAULT FALSE,
    is_published BOOLEAN DEFAULT TRUE,
    is_scheduled BOOLEAN DEFAULT FALSE,
    scheduled_at TIMESTAMPTZ,
    author_id TEXT,
    author_name VARCHAR(50) DEFAULT 'BoxIt',
    attachments JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`);

  // Platform settings
  await c.query(`CREATE TABLE IF NOT EXISTS platform_settings (
    key VARCHAR(50) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`);
  await c.query(`INSERT INTO platform_settings (key, value) VALUES 
    ('maintenance_mode', 'false'),
    ('registration_open', 'true'),
    ('feature_flags', '{}'),
    ('support_email', '""')
  ON CONFLICT (key) DO NOTHING`);

  // Add is_suspended to users
  await c.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT FALSE`);
  await c.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_notes TEXT`);

  console.log('All admin tables created!');
  await c.end();
}).catch(e => console.log('Error:', e.message));
