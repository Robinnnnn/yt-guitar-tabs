-- NULL retains the original behavior for jobs submitted without a per-job budget.
ALTER TABLE library_jobs ADD COLUMN secondary_budget_usd REAL CHECK (secondary_budget_usd >= 0);
