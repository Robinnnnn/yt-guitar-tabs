ALTER TABLE library_jobs ADD COLUMN primary_review_enabled INTEGER NOT NULL DEFAULT 1
  CHECK (primary_review_enabled IN (0, 1));
