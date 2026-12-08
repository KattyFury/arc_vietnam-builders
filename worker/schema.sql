CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  website TEXT,
  note TEXT,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_ip ON reports (ip_hash, created_at);
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  member_id TEXT,
  data TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS submissions_ip ON submissions (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS submissions_status ON submissions (status);
CREATE TABLE IF NOT EXISTS changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,
  url TEXT NOT NULL,
  action TEXT NOT NULL,
  name TEXT,
  new_url TEXT,
  data TEXT,
  created_at INTEGER NOT NULL
);
