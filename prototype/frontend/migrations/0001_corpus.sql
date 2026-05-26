-- Tabella principale episodi
CREATE TABLE IF NOT EXISTS episodes (
  id                    TEXT PRIMARY KEY,
  title                 TEXT NOT NULL,
  summary_short         TEXT,
  summary_long          TEXT,
  narrative             TEXT,
  memory_type           TEXT,
  year                  INTEGER,
  month                 INTEGER,
  decade                TEXT,
  space_id              TEXT,
  campus_area           TEXT,
  human_label           TEXT,
  spatial_confidence    REAL DEFAULT 1.0,
  themes                TEXT,   -- JSON array: '["music","talk"]'
  tags                  TEXT,   -- JSON array: '["gospel","coro"]'
  wayback_url           TEXT,
  image_url             TEXT,
  extraction_confidence REAL DEFAULT 0.8,
  language              TEXT DEFAULT 'it'
);

-- Indici per filtri frequenti
CREATE INDEX IF NOT EXISTS idx_episodes_space   ON episodes(space_id);
CREATE INDEX IF NOT EXISTS idx_episodes_year    ON episodes(year);
CREATE INDEX IF NOT EXISTS idx_episodes_decade  ON episodes(decade);

-- Tabella FTS5 per ricerca full-text BM25
CREATE VIRTUAL TABLE IF NOT EXISTS episodes_fts USING fts5(
  title,
  summary_long,
  narrative,
  themes,
  tags,
  content=episodes,
  content_rowid=rowid
);

-- Trigger per mantenere FTS5 sincronizzato
CREATE TRIGGER IF NOT EXISTS episodes_ai AFTER INSERT ON episodes BEGIN
  INSERT INTO episodes_fts(rowid, title, summary_long, narrative, themes, tags)
  VALUES (new.rowid, new.title, new.summary_long, new.narrative, new.themes, new.tags);
END;

CREATE TRIGGER IF NOT EXISTS episodes_au AFTER UPDATE ON episodes BEGIN
  INSERT INTO episodes_fts(episodes_fts, rowid, title, summary_long, narrative, themes, tags)
  VALUES ('delete', old.rowid, old.title, old.summary_long, old.narrative, old.themes, old.tags);
  INSERT INTO episodes_fts(rowid, title, summary_long, narrative, themes, tags)
  VALUES (new.rowid, new.title, new.summary_long, new.narrative, new.themes, new.tags);
END;

CREATE TRIGGER IF NOT EXISTS episodes_ad AFTER DELETE ON episodes BEGIN
  INSERT INTO episodes_fts(episodes_fts, rowid, title, summary_long, narrative, themes, tags)
  VALUES ('delete', old.rowid, old.title, old.summary_long, old.narrative, old.themes, old.tags);
END;
