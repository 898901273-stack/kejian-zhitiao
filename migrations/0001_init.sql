PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  course TEXT NOT NULL,
  course_key TEXT NOT NULL,
  body TEXT NOT NULL,
  tag TEXT NOT NULL CHECK (tag IN ('water', 'hard', 'useful')),
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  is_seed INTEGER NOT NULL DEFAULT 0,
  demo_yes INTEGER NOT NULL DEFAULT 0,
  demo_no INTEGER NOT NULL DEFAULT 0,
  creator_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notes_visible_created
  ON notes (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notes_course
  ON notes (course_key, status);

CREATE INDEX IF NOT EXISTS idx_notes_creator
  ON notes (creator_hash, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_notes_once
  ON notes (creator_hash, course_key, body);

CREATE TABLE IF NOT EXISTS votes (
  note_id TEXT NOT NULL,
  voter_id TEXT NOT NULL,
  value TEXT NOT NULL CHECK (value IN ('yes', 'no')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (note_id, voter_id),
  FOREIGN KEY (note_id) REFERENCES notes (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_votes_note ON votes (note_id, value);
