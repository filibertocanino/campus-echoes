-- 0006: rinomina "Cripta del Trifoglio" -> "Trifoglio" in episodi e spazi.
-- Lo spazio e' l'edificio Trifoglio, non una cripta specifica.
-- Dopo UPDATE episodes bisogna ricostruire FTS5 (content table esterna).

UPDATE spaces
  SET human_label = 'Trifoglio'
  WHERE human_label = 'Cripta del Trifoglio';

UPDATE episodes
  SET human_label    = REPLACE(human_label,    'Cripta del Trifoglio', 'Trifoglio'),
      summary_short  = REPLACE(summary_short,  'Cripta del Trifoglio', 'Trifoglio'),
      summary_long   = REPLACE(summary_long,   'Cripta del Trifoglio', 'Trifoglio'),
      narrative      = REPLACE(narrative,      'Cripta del Trifoglio', 'Trifoglio'),
      title          = REPLACE(title,          'Cripta del Trifoglio', 'Trifoglio')
  WHERE human_label LIKE '%Cripta del Trifoglio%'
     OR summary_short LIKE '%Cripta del Trifoglio%'
     OR summary_long  LIKE '%Cripta del Trifoglio%'
     OR narrative     LIKE '%Cripta del Trifoglio%'
     OR title         LIKE '%Cripta del Trifoglio%';

-- Ricostruisce l'indice FTS5 dopo la modifica ai testi
INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');
