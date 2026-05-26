-- 0008: corregge space_id degli episodi che usavano ID non presenti in spaces.mock.json.
-- Il mismatch causava 0 risultati sul filtro spazio -> fallback senza filtri -> episodi random.
--
-- Mapping applicato:
--   bov_atrio_b14 (AI 2010, Aula BL 27.01)       -> bov_bl27
--   bov_atrio_b14 (Chanel 2021, Via Candiani)     -> bov_design
--   bov_atrio_b14 (Alzheimer 2024, Aula B2.0.1)   -> bov_b2
--   leo_de_donato (Bergonzoni, Piazza Leonardo)    -> leo_piazza
--   leo_de_donato (Panchina rossa, Piazza Leonardo)-> leo_piazza
--   leo_de_donato (M'illumino, campus diffuso)     -> leo_campus
--   leo_de_donato (Polimifest, campus generico)    -> leo_campus

UPDATE episodes SET space_id = 'bov_bl27'   WHERE id = 'cm_8547e627d93c';
UPDATE episodes SET space_id = 'bov_design'  WHERE id = 'cm_41aa123d3d8b';
UPDATE episodes SET space_id = 'bov_b2'      WHERE id = 'cm_3b84d54a8282';
UPDATE episodes SET space_id = 'leo_piazza'  WHERE id = 'cm_bbfe62a1f5f7';
UPDATE episodes SET space_id = 'leo_piazza'  WHERE id = 'cm_d6b9a191b873';
UPDATE episodes SET space_id = 'leo_campus'  WHERE id = 'cm_47f1cd778b7b';
UPDATE episodes SET space_id = 'leo_campus'  WHERE id = 'cm_fb9a8dc0b0b8';

INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');
