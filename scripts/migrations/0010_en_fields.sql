-- Add English content columns to episodes
ALTER TABLE episodes ADD COLUMN title_en TEXT;
ALTER TABLE episodes ADD COLUMN summary_short_en TEXT;
ALTER TABLE episodes ADD COLUMN summary_long_en TEXT;
ALTER TABLE episodes ADD COLUMN narrative_en TEXT;

-- Recreate FTS5 to include EN fields (FTS5 schema is immutable - must drop and recreate)
DROP TABLE IF EXISTS episodes_fts;

CREATE VIRTUAL TABLE episodes_fts USING fts5(
  title,
  summary_long,
  narrative,
  themes,
  tags,
  title_en,
  narrative_en,
  content=episodes,
  content_rowid=rowid
);

-- Rebuild FTS5 index from all existing data (including new NULL EN columns)
INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');

-- Drop old triggers and recreate with EN fields
DROP TRIGGER IF EXISTS episodes_ai;
DROP TRIGGER IF EXISTS episodes_au;
DROP TRIGGER IF EXISTS episodes_ad;

CREATE TRIGGER episodes_ai AFTER INSERT ON episodes BEGIN
  INSERT INTO episodes_fts(rowid, title, summary_long, narrative, themes, tags, title_en, narrative_en)
  VALUES (new.rowid, new.title, new.summary_long, new.narrative, new.themes, new.tags, new.title_en, new.narrative_en);
END;

CREATE TRIGGER episodes_au AFTER UPDATE ON episodes BEGIN
  INSERT INTO episodes_fts(episodes_fts, rowid, title, summary_long, narrative, themes, tags, title_en, narrative_en)
  VALUES ('delete', old.rowid, old.title, old.summary_long, old.narrative, old.themes, old.tags, old.title_en, old.narrative_en);
  INSERT INTO episodes_fts(rowid, title, summary_long, narrative, themes, tags, title_en, narrative_en)
  VALUES (new.rowid, new.title, new.summary_long, new.narrative, new.themes, new.tags, new.title_en, new.narrative_en);
END;

CREATE TRIGGER episodes_ad AFTER DELETE ON episodes BEGIN
  INSERT INTO episodes_fts(episodes_fts, rowid, title, summary_long, narrative, themes, tags, title_en, narrative_en)
  VALUES ('delete', old.rowid, old.title, old.summary_long, old.narrative, old.themes, old.tags, old.title_en, old.narrative_en);
END;
