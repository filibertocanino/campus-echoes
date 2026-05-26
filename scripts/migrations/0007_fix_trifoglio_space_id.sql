-- 0007: corregge space_id episodio Trifoglio da leo_cripta_trifoglio a leo_trifoglio.
-- Il mismatch causava zero risultati quando si filtrava per space_id=leo_trifoglio,
-- portando al fallback su episodi random (Bovisa).

UPDATE episodes
  SET space_id = 'leo_trifoglio'
  WHERE space_id = 'leo_cripta_trifoglio';

-- Ricostruisce FTS5 dopo la modifica (space_id non e' indicizzato ma per sicurezza)
INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');
