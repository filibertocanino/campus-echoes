-- Tabella spazi con coordinate GPS per sorting di prossimita' in T2/T3.
-- INSERT OR REPLACE: idempotente su re-run.
-- Coordinate verificate su Google Maps (maggio 2026).
CREATE TABLE IF NOT EXISTS spaces (
  space_id   TEXT PRIMARY KEY,
  human_label TEXT NOT NULL,
  campus_area TEXT NOT NULL,
  lat        REAL NOT NULL,
  lon        REAL NOT NULL
);

INSERT OR REPLACE INTO spaces (space_id, human_label, campus_area, lat, lon) VALUES
  ('leo_de_donato', 'Campus Leonardo - Aula De Donato',            'Leonardo', 45.4776, 9.2275),
  ('leo_trifoglio', 'Campus Leonardo - Trifoglio',                 'Leonardo', 45.4800, 9.2282),
  ('leo_patio',     'Campus Leonardo - Patio di Architettura',     'Leonardo', 45.4795, 9.2273),
  ('leo_piazza',    'Campus Leonardo - Piazza Leonardo da Vinci',  'Leonardo', 45.4778, 9.2272),
  ('leo_campus',    'Campus Leonardo',                             'Leonardo', 45.4782, 9.2273),
  ('bov_bl27',      'Campus Bovisa - Aula BL 27.01',              'Bovisa',   45.5023, 9.1560),
  ('bov_design',    'Campus Bovisa - Scuola di Design',           'Bovisa',   45.5042, 9.1643),
  ('bov_b2',        'Campus Bovisa - Aula B2.0.1',                'Bovisa',   45.5059, 9.1668);
