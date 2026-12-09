ALTER TABLE library_jobs ADD COLUMN secondary_review_mode TEXT NOT NULL DEFAULT 'full'
  CHECK (secondary_review_mode IN ('full', 'sampled'));
