-- 0004: sostituisce em-dash (U+2014) con trattino semplice in tutte le colonne testo
-- Eseguire su D1 produzione dopo la sessione che ha introdotto il fix locale.

UPDATE episodes SET title         = REPLACE(title,         '—', '-') WHERE title         LIKE '%—%';
UPDATE episodes SET summary_short = REPLACE(summary_short, '—', '-') WHERE summary_short LIKE '%—%';
UPDATE episodes SET summary_long  = REPLACE(summary_long,  '—', '-') WHERE summary_long  LIKE '%—%';
UPDATE episodes SET narrative     = REPLACE(narrative,     '—', '-') WHERE narrative     LIKE '%—%';
UPDATE episodes SET human_label   = REPLACE(human_label,   '—', '-') WHERE human_label   LIKE '%—%';

-- Ricostruisce FTS5 per allineare l'indice ai nuovi valori
INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');
