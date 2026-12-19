-- Migration 003: Add Google Auth columns to users
-- Run this in Supabase SQL Editor if not already applied.

ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_regen_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_method TEXT DEFAULT 'google_password';

CREATE INDEX IF NOT EXISTS idx_users_google_sub ON users (google_sub);
