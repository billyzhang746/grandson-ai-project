CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  scenes_json TEXT NOT NULL DEFAULT '[]',
  illustrations_json TEXT NOT NULL DEFAULT '[]',
  cover_prompt TEXT NOT NULL DEFAULT '',
  voice_prompt TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'approved',
  rating INTEGER NOT NULL DEFAULT 0,
  favorite_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_stories_status_created ON stories(status, created_at);

