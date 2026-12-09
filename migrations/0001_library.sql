CREATE TABLE IF NOT EXISTS library_jobs (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  runner_id TEXT NOT NULL UNIQUE,
  video_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  start_seconds REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  details TEXT NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  next_check INTEGER,
  lease TEXT,
  lease_until INTEGER NOT NULL DEFAULT 0,
  archive_prefix TEXT,
  archive_details TEXT,
  archived_revision INTEGER,
  PRIMARY KEY (owner, id)
);
CREATE INDEX IF NOT EXISTS library_by_owner ON library_jobs (owner, created_at DESC, id);
CREATE INDEX IF NOT EXISTS library_due ON library_jobs (next_check) WHERE next_check IS NOT NULL;
-- A copied object set is collectible until its database pointer commits. This also
-- collects interrupted copies and superseded revisions without touching live files.
CREATE TABLE IF NOT EXISTS library_archive_gc (
  prefix TEXT PRIMARY KEY,
  collect_after INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS library_gc_due ON library_archive_gc (collect_after);
