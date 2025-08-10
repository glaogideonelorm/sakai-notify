-- DueSoon Database Schema for Supabase (PostgreSQL)
-- Run this in the Supabase SQL editor

-- Enable pgcrypto extension for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Encrypted Sakai credentials
CREATE TABLE IF NOT EXISTS sakai_credentials (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enc BYTEA NOT NULL,  -- AES-GCM ciphertext + tag (as bytes)
  iv BYTEA NOT NULL,   -- 12-byte initialization vector
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Push notification subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seen items ledger (fingerprint tracking)
CREATE TABLE IF NOT EXISTS seen (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  fingerprint TEXT NOT NULL,
  due_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, fingerprint)
);

-- Alerts log (prevent duplicate notifications)
CREATE TABLE IF NOT EXISTS alerts_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  fingerprint TEXT NOT NULL,
  kind TEXT NOT NULL,        -- 'new' | 'due-24h' | 'due-1h' | 'date-changed'
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_seen_user_id ON seen(user_id);
CREATE INDEX IF NOT EXISTS idx_seen_due_at ON seen(due_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_log_user_id ON alerts_log(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_log_fingerprint ON alerts_log(fingerprint);
CREATE INDEX IF NOT EXISTS idx_alerts_log_sent_at ON alerts_log(sent_at);

-- Row Level Security (RLS) policies for multi-tenant security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sakai_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE seen ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts_log ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view their own record" ON users
  FOR SELECT USING (auth.uid()::text = id::text);

CREATE POLICY "Users can update their own record" ON users
  FOR UPDATE USING (auth.uid()::text = id::text);

CREATE POLICY "Users can view their own credentials" ON sakai_credentials
  FOR ALL USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can manage their own subscriptions" ON subscriptions
  FOR ALL USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can manage their own seen items" ON seen
  FOR ALL USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can view their own alerts" ON alerts_log
  FOR SELECT USING (auth.uid()::text = user_id::text);

-- Function to hash user IDs for sharding (used in cron-poll)
CREATE OR REPLACE FUNCTION hash_user_id(user_id_text TEXT)
RETURNS INTEGER AS $$
BEGIN
  RETURN abs(hashtext(user_id_text));
END;
$$ LANGUAGE plpgsql;

-- View for cron job sharding
CREATE OR REPLACE VIEW users_for_slot AS
SELECT 
  u.id,
  u.email,
  hash_user_id(u.id::text) % 60 AS slot
FROM users u
WHERE EXISTS (
  SELECT 1 FROM sakai_credentials sc 
  WHERE sc.user_id = u.id
);

-- Example queries for development/debugging:

-- Get users for current minute slot
-- SELECT * FROM users_for_slot WHERE slot = EXTRACT(MINUTE FROM NOW());

-- Check user's seen items
-- SELECT * FROM seen WHERE user_id = 'your-user-id' ORDER BY updated_at DESC;

-- Check recent alerts
-- SELECT * FROM alerts_log WHERE user_id = 'your-user-id' ORDER BY sent_at DESC LIMIT 10;

-- Stats query
-- SELECT 
--   COUNT(DISTINCT u.id) as total_users,
--   COUNT(DISTINCT sc.user_id) as users_with_credentials,
--   COUNT(DISTINCT s.user_id) as users_with_push,
--   COUNT(seen.fingerprint) as total_items_tracked
-- FROM users u
-- LEFT JOIN sakai_credentials sc ON u.id = sc.user_id
-- LEFT JOIN subscriptions s ON u.id = s.user_id
-- LEFT JOIN seen ON u.id = seen.user_id;

