-- TheBox Database Schema for Neon PostgreSQL
-- Run this in your Neon SQL Editor or via Drizzle migration.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Users (Better Auth + TheBox extensions) ────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  email_verified BOOLEAN DEFAULT FALSE,
  image TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- TheBox identity
  display_id VARCHAR(20) UNIQUE NOT NULL,
  password_hash TEXT,
  age_confirmed BOOLEAN DEFAULT FALSE,
  terms_version VARCHAR(10) DEFAULT '1.0',
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  last_notif_seen TIMESTAMPTZ,
  
  -- Google OAuth
  google_sub TEXT UNIQUE,
  
  CONSTRAINT chk_display_id_format CHECK (display_id ~ '^BOX-[A-Za-z0-9]{10}$')
);

CREATE INDEX IF NOT EXISTS idx_users_display_id ON users (display_id);
CREATE INDEX IF NOT EXISTS idx_users_google_sub ON users (google_sub);
CREATE INDEX IF NOT EXISTS idx_users_last_seen ON users (last_seen_at);

-- ── Sessions (Better Auth) ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  token TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);

-- ── Accounts (Better Auth - OAuth + credentials) ───────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  id_token TEXT,
  access_token_expires_at TIMESTAMPTZ,
  refresh_token_expires_at TIMESTAMPTZ,
  scope TEXT,
  password TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts (user_id);

-- ── Verifications (Better Auth) ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS verifications (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Topics (Boxes) ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(40) UNIQUE NOT NULL,
  is_private BOOLEAN DEFAULT FALSE,
  pass_key_hash TEXT,
  default_ttl INTEGER DEFAULT 86400,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  invite_token VARCHAR(64),
  invite_generated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_topics_name ON topics (name);

-- ── Posts ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  topic VARCHAR(40) NOT NULL DEFAULT 'general',
  content TEXT NOT NULL,
  media_path TEXT,
  media_type VARCHAR(10) DEFAULT 'none',
  expiry_at TIMESTAMPTZ,
  is_hidden BOOLEAN DEFAULT FALSE,
  report_count INTEGER DEFAULT 0,
  echo_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_topic_feed ON posts (topic, is_hidden, expiry_at);
CREATE INDEX IF NOT EXISTS idx_posts_overview ON posts (is_hidden, parent_id, expiry_at, topic);
CREATE INDEX IF NOT EXISTS idx_posts_parent ON posts (parent_id, is_hidden);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts (user_id, is_hidden, parent_id);

-- ── Interactions (Echo) ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS interactions (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  interaction_type VARCHAR(20) DEFAULT 'echo',
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id, interaction_type)
);

-- ── Post Reports ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS post_reports (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  reported_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

-- ── Hidden Posts ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hidden_posts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  hidden_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

-- ── Linked Topics (Favorites) ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS linked_topics (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic VARCHAR(40) NOT NULL,
  last_seen_post_id INTEGER DEFAULT 0,
  linked_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, topic)
);

-- ── Security Events ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS security_events (
  id SERIAL PRIMARY KEY,
  event_type VARCHAR(40) NOT NULL,
  user_id TEXT,
  ip_hash VARCHAR(64),
  detail VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Seed Data (2 placeholder posts) ────────────────────────────────────────
INSERT INTO users (id, display_id, password_hash, age_confirmed, terms_version)
VALUES
  ('seed-user-1', 'BOX-a1b2c3d4e5', 'seed-placeholder-hash-1', TRUE, '1.0'),
  ('seed-user-2', 'BOX-f6g7h8i9j0', 'seed-placeholder-hash-2', TRUE, '1.0')
ON CONFLICT (id) DO NOTHING;

INSERT INTO topics (id, name, is_private, default_ttl, created_by)
VALUES
  ('00000000-0000-0000-0000-000000000010', 'general', FALSE, 86400, 'seed-user-1'),
  ('00000000-0000-0000-0000-000000000011', 'tech', FALSE, 86400, 'seed-user-1')
ON CONFLICT (name) DO NOTHING;

INSERT INTO posts (user_id, topic, content, media_type, is_hidden, report_count, echo_count, created_at)
VALUES
  ('seed-user-1', 'general', 'Welcome to TheBox! This is the first post. Share your thoughts or start a conversation. Nothing leaves TheBox.', 'none', FALSE, 0, 3, NOW() - INTERVAL '2 hours'),
  ('seed-user-2', 'tech', 'What tech stack are you all using these days? Been exploring Next.js + Neon and it feels like a great combo.', 'none', FALSE, 0, 1, NOW() - INTERVAL '1 hour');
