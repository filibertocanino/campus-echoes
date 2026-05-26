-- 0005: imposta image_url per ogni episodio con la thumbnail generata da Gamma.
-- Workflow: genera le immagini su Gamma (vedi GAMMA-THUMBNAILS.md),
-- copia le URL CDN nei VALUES qui sotto, poi esegui su D1.
-- Dopo l'aggiornamento l'FTS5 NON serve rebuild (image_url non e' indicizzato).

UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_643ad045c1e9'; -- Tongji Day 2011
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_92d5fdaefe0b'; -- Energia rinnovabili
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_a22117e333e8'; -- Concerto Gospel
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_8547e627d93c'; -- AI bene o male
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_bbfe62a1f5f7'; -- Bergonzoni
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_d6ebba21a2c4'; -- Sostenibilita 2013
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_7b003d359f9a'; -- Film Festival Haneke
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_47f1cd778b7b'; -- Millumino di Meno
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_d6b9a191b873'; -- Panchina rossa
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_41aa123d3d8b'; -- Coco Chanel
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_450b329c3452'; -- Arte e Scienza
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_dd6165a2243d'; -- PoliTECHniche
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_fb9a8dc0b0b8'; -- Polimifest
UPDATE episodes SET image_url = 'GAMMA_URL_QUI' WHERE id = 'cm_3b84d54a8282'; -- Acqua non muore
