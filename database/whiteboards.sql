CREATE TABLE IF NOT EXISTS whiteboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id UUID NOT NULL
    REFERENCES users(id)
    ON DELETE CASCADE,

  goal_id UUID
    REFERENCES goals(id)
    ON DELETE SET NULL,

  title VARCHAR(160) NOT NULL DEFAULT 'Nuova lavagna',
  subject VARCHAR(160) NOT NULL DEFAULT '',

  content TEXT NOT NULL DEFAULT '',
  drawing_data TEXT,

  zoom NUMERIC(5, 3) NOT NULL DEFAULT 1,
  pan_x NUMERIC(12, 3) NOT NULL DEFAULT 0,
  pan_y NUMERIC(12, 3) NOT NULL DEFAULT 0,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whiteboards_user_id
  ON whiteboards(user_id);

CREATE INDEX IF NOT EXISTS idx_whiteboards_goal_id
  ON whiteboards(goal_id);

CREATE INDEX IF NOT EXISTS idx_whiteboards_updated_at
  ON whiteboards(updated_at DESC);