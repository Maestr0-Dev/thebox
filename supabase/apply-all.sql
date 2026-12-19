-- Supabase Schema Migration 001_initial
-- TheBox — Complete database definition (PostgreSQL)

-- ── users ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_id VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    last_notif_seen TIMESTAMPTZ,
    age_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    terms_version VARCHAR(10) DEFAULT '1.0',

    CONSTRAINT chk_display_id_format CHECK (display_id ~ '^BOX-[A-Za-z0-9]{10}$')
);

-- ── topics ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(40) NOT NULL UNIQUE,
    is_private BOOLEAN NOT NULL DEFAULT FALSE,
    pass_key_hash VARCHAR(255),
    default_ttl INTEGER NOT NULL DEFAULT 86400,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    invite_token VARCHAR(64),
    invite_generated_at TIMESTAMPTZ
);

-- ── posts ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id BIGINT REFERENCES posts(id) ON DELETE CASCADE,
    topic VARCHAR(40) NOT NULL DEFAULT 'general',
    content TEXT NOT NULL,
    media_path TEXT,
    media_type VARCHAR(10) NOT NULL DEFAULT 'none' CHECK (media_type IN ('none','image','video')),
    expiry_at TIMESTAMPTZ,
    is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
    report_count INTEGER NOT NULL DEFAULT 0,
    echo_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT chk_expiry_media CHECK (
        (media_type = 'none' AND expiry_at IS NULL) OR
        (media_type != 'none' AND expiry_at IS NOT NULL)
    )
);

-- ── rate_limits ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rate_limits (
    id BIGSERIAL PRIMARY KEY,
    ip_hash CHAR(64) NOT NULL,
    action VARCHAR(30) NOT NULL,
    hit_count SMALLINT NOT NULL DEFAULT 1,
    window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── hidden_posts ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hidden_posts (
    display_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    hidden_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (display_id, post_id)
);

-- ── post_reports ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS post_reports (
    display_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    reported_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (display_id, post_id)
);

-- ── interactions (echo) ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS interactions (
    display_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    interaction_type VARCHAR(20) NOT NULL DEFAULT 'echo',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    pre_echo_expiry_at TIMESTAMPTZ,
    pre_echo_created_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (display_id, post_id, interaction_type)
);

-- ── linked_topics (bookmarks) ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS linked_topics (
    display_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic VARCHAR(40) NOT NULL,
    last_seen_post_id BIGINT NOT NULL DEFAULT 0,
    linked_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (display_id, topic)
);

CREATE INDEX IF NOT EXISTS idx_linked_topic ON linked_topics (topic, last_seen_post_id);

-- ── security_events ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS security_events (
    id BIGSERIAL PRIMARY KEY,
    event_type VARCHAR(40) NOT NULL,
    display_id UUID REFERENCES users(id),
    ip_hash CHAR(64),
    detail VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── system_meta ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS system_meta (
    key_name VARCHAR(64) PRIMARY KEY,
    value VARCHAR(255) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO system_meta (key_name, value)
VALUES ('last_reaper_run', '2000-01-01 00:00:00')
ON CONFLICT (key_name) DO NOTHING;

-- ── Indexes ────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_posts_topic_feed ON posts (topic, is_hidden, expiry_at, id);
CREATE INDEX IF NOT EXISTS idx_posts_overview ON posts (is_hidden, parent_id, expiry_at, topic, id);
CREATE INDEX IF NOT EXISTS idx_posts_parent ON posts (parent_id, is_hidden, created_at);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts (user_id, is_hidden, parent_id, created_at);
CREATE INDEX IF NOT EXISTS idx_posts_expiry ON posts (expiry_at, media_path);
CREATE INDEX IF NOT EXISTS idx_posts_report_count ON posts (is_hidden, report_count);
CREATE INDEX IF NOT EXISTS idx_users_last_seen ON users (last_seen_at);


-- -- SEED DATA --------------------------------------------------------------

-- Seed data for TheBox
-- Adds 2 placeholder posts so the feed isn't empty on first load.

-- Insert placeholder users (if not exists)
INSERT INTO users (id, display_id, password_hash, age_confirmed, terms_version)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'BOX-a1b2c3d4e5', 'seed-placeholder-hash-1', TRUE, '1.0'),
  ('00000000-0000-0000-0000-000000000002', 'BOX-f6g7h8i9j0', 'seed-placeholder-hash-2', TRUE, '1.0')
ON CONFLICT (id) DO NOTHING;

-- Insert general topic (if not exists)
INSERT INTO topics (id, name, is_private, default_ttl, created_by)
VALUES
  ('00000000-0000-0000-0000-000000000010', 'general', FALSE, 86400, '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000011', 'tech', FALSE, 86400, '00000000-0000-0000-0000-000000000001')
ON CONFLICT (name) DO NOTHING;

-- Insert 2 placeholder posts
INSERT INTO posts (user_id, topic, content, media_type, expiry_at, is_hidden, report_count, echo_count, created_at)
VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'general',
    'Welcome to TheBox! This is the first post in the box. Share your thoughts, ask questions, or start a conversation. Nothing leaves TheBox.',
    'none',
    NULL,
    FALSE,
    0,
    3,
    NOW() - INTERVAL '2 hours'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'tech',
    'What tech stack are you all using these days? Been exploring Next.js + Supabase and it feels like a great combo for rapid prototyping.',
    'none',
    NULL,
    FALSE,
    0,
    1,
    NOW() - INTERVAL '1 hour'
  );

