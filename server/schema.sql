CREATE TABLE IF NOT EXISTS intervals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       TEXT NOT NULL,
  user_agent_id TEXT NOT NULL,
  started_at    TEXT NOT NULL, -- ISO string
  ended_at      TEXT NOT NULL, -- ISO string
  category      TEXT NOT NULL CHECK (category IN ('coding','web','communication','idle'))
);

CREATE INDEX IF NOT EXISTS idx_intervals_user_id     ON intervals(user_id);
CREATE INDEX IF NOT EXISTS idx_intervals_started_at  ON intervals(started_at);
CREATE INDEX IF NOT EXISTS idx_intervals_category    ON intervals(category);

