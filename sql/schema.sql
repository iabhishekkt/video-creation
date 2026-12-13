-- RinoShek / Fern Studio Normalized Neon Postgres Schema (Free-Tier Ready)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'collaborator',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN ('IG', 'YT')),
  handle TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  niche TEXT NOT NULL DEFAULT '',
  default_voice TEXT NOT NULL DEFAULT 'andrew',
  style_dna_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS series (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  premise TEXT NOT NULL DEFAULT '',
  genre_tone TEXT NOT NULL DEFAULT '',
  archetype TEXT NOT NULL DEFAULT 'mystery_case',
  story_status TEXT NOT NULL DEFAULT 'ongoing',
  project_status TEXT NOT NULL DEFAULT 'in_progress',
  planned_parts INT,
  target_duration_sec INT NOT NULL DEFAULT 35,
  default_set TEXT NOT NULL DEFAULT 'subway_corridor',
  default_mood TEXT NOT NULL DEFAULT 'cold_cyan',
  memory_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  cast_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  style_anchor_url TEXT NOT NULL DEFAULT '',
  active_episode_id TEXT NOT NULL DEFAULT '',
  version INT NOT NULL DEFAULT 1,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS episodes (
  id TEXT PRIMARY KEY,
  series_id TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  part_number INT NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  ending_mode TEXT NOT NULL DEFAULT 'cliffhanger',
  draft_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  audio_url TEXT NOT NULL DEFAULT '',
  waveform_peaks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  mp4_url TEXT NOT NULL DEFAULT '',
  version INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS series_history (
  id SERIAL PRIMARY KEY,
  series_id TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  stack_type TEXT NOT NULL CHECK (stack_type IN ('undo', 'redo')),
  snapshot_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_series_history_lookup
  ON series_history (series_id, stack_type, id DESC);

CREATE TABLE IF NOT EXISTS render_jobs (
  id TEXT PRIMARY KEY,
  episode_id TEXT NOT NULL,
  series_id TEXT NOT NULL DEFAULT '',
  account_id TEXT NOT NULL DEFAULT '',
  job_type TEXT NOT NULL DEFAULT 'full_mp4',
  status TEXT NOT NULL DEFAULT 'queued',
  progress INT NOT NULL DEFAULT 0,
  progress_text TEXT NOT NULL DEFAULT 'Queued for render worker',
  error_code TEXT NOT NULL DEFAULT '',
  output_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_render_jobs_status
  ON render_jobs (status, created_at ASC);
