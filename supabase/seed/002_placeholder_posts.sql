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
