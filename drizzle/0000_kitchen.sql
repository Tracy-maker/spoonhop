CREATE TABLE IF NOT EXISTS kitchens (
  user_id TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  state TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
