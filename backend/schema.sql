-- D1 schema — Creator Command Center
-- اجرا: wrangler d1 execute ccc --file=backend/schema.sql --remote

CREATE TABLE IF NOT EXISTS tokens (
  user_id     TEXT PRIMARY KEY,
  refresh_enc TEXT NOT NULL,          -- AES-GCM، کلید در Secret به نام TOKEN_KEY
  scopes      TEXT,
  updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS snapshots (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL,
  channel_id  TEXT NOT NULL,
  day         TEXT NOT NULL,          -- YYYY-MM-DD
  metrics     TEXT NOT NULL,          -- JSON
  source      TEXT NOT NULL,          -- verified|public|manual
  fetched_at  TEXT NOT NULL,
  UNIQUE(user_id, channel_id, day, source)
);

CREATE TABLE IF NOT EXISTS public_cache (
  cache_key  TEXT PRIMARY KEY,
  payload    TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  at     TEXT NOT NULL,
  action TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snapshots_channel ON snapshots(channel_id, day);
CREATE INDEX IF NOT EXISTS idx_public_expiry ON public_cache(expires_at);

CREATE TABLE IF NOT EXISTS config (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL           -- AES-GCM با TOKEN_KEY
);
