-- ============================================================
-- Add English columns to episodes + populate translations
-- Single-run script for Cloudflare D1 dashboard
-- ============================================================

-- Step 1: add columns
ALTER TABLE episodes ADD COLUMN title_en TEXT;
ALTER TABLE episodes ADD COLUMN summary_short_en TEXT;
ALTER TABLE episodes ADD COLUMN summary_long_en TEXT;
ALTER TABLE episodes ADD COLUMN narrative_en TEXT;

-- Step 2: recreate FTS5 virtual table including EN fields
-- (FTS5 schema is immutable, must drop and recreate)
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

-- Rebuild index from all existing rows
INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');

-- Step 3: recreate triggers to maintain EN fields in FTS5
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

-- Step 4: English translations for all 14 episodes

UPDATE episodes SET
  title_en = 'Tongji Day 2011 - Study Opportunities in Shanghai',
  summary_short_en = 'Tongji Day brings Chinese faculty and students to Politecnico to present the Politong programme and scholarships for Tongji University in Shanghai.',
  narrative_en = 'On 15 November 2011, from 10:00 to 16:30, Aula De Donato hosts the Tongji Day: a meeting day organised by Politecnico di Milano to present study opportunities in Shanghai at Tongji University. Italian and Chinese faculty and students take turns presenting the Politong project - a double-degree agreement allowing students from both universities to complete part of their studies at the other institution. Presentations cover scholarships, visas and the cost of living in Shanghai, with testimonials from students who have already had the experience. Cultural activities - calligraphy, traditional music - complete the day. The event is open to all Politecnico students and is one of the most lively moments of international life at Campus Leonardo.'
WHERE id = 'cm_643ad045c1e9';

UPDATE episodes SET
  title_en = 'Renewables and Nuclear: Italy''s Energy Landscape in 15 Years',
  summary_short_en = 'At Trifoglio, Italian energy leaders debate the country''s energy challenges with contributions from Macchi, Bortoni, Edison and EnergyLab.',
  narrative_en = 'On 18 May 2009, Trifoglio hosts one of the most attended events in the "Great Challenges for Italy" series: an open debate on energy with four authoritative voices representing academic research, government institutions, industry and a private foundation. Professor Ennio Macchi, Director of the Energy Department at Politecnico, presents the technical picture: Italy is among the few European countries without active nuclear plants, is heavily dependent on electricity imports, and struggles to meet EU renewables targets. Guido Bortoni from the Ministry of Economic Development outlines policies under discussion as the Berlusconi government has reopened the nuclear debate. Roberto Poti of Edison and Silvio Bosetti of EnergyLab bring industrial and independent research perspectives. The event concludes with an open debate with the student audience.'
WHERE id = 'cm_92d5fdaefe0b';

UPDATE episodes SET
  title_en = 'Politecnico Gospel Choir Concert - Architecture Courtyard',
  summary_short_en = 'The Politecnico Gospel Choir directed by Carlo Rinaldi performs at the Architecture Courtyard with 13 pieces spanning African traditionals, gospel and spirituals.',
  narrative_en = 'On 16 June 2009, the Architecture Courtyard (Patio di Architettura) of Campus Leonardo fills with voices and rhythms for the Politecnico Gospel Choir concert. The choir, directed by Carlo Rinaldi with arrangements by Luca Pitteri and Andrea D''Alpaos, presents thirteen pieces across three continents: African traditionals (Baba Yetu in Swahili, Siyahamba in Zulu, Sankofa by Cassandra Wilson), North American gospel (Oh Happy Day by Edwin Hawkins, Shackles by Kirk Franklin, Amen/The Lion Sleeps Tonight), and original transcriptions of Sister Act and contemporary compositions. The concert is a regular summer fixture of campus cultural life, free and open to all students, faculty and staff. The semi-open courtyard offers natural acoustics that enhance the choir''s a cappella harmonies.'
WHERE id = 'cm_a22117e333e8';

UPDATE episodes SET
  title_en = 'Artificial Intelligence: Good or Bad for Humanity?',
  summary_short_en = 'At Campus Bovisa, legal philosopher Mario Palmaro discusses with students the boundary between machine and person, between artificial intelligence and human being.',
  narrative_en = 'On 4 March 2010, Campus Bovisa hosts an applied philosophy event that anticipates by a decade the questions AI would pose to the whole world. Lecture hall BL 27.01 hosts Mario Palmaro, researcher in Philosophy of Law, who guides the student audience through fundamental questions: what distinguishes an intelligent machine from a human being? Can a robot perform morally relevant actions? Can artificial intelligences have existential problems? Palmaro draws on 20th-century science fiction and philosophical tradition but deliberately leaves many questions open. Graziano Dragoni, Director of the Fondazione Politecnico, moderates with a practical approach, bringing the debate closer to the professional reality of future engineers. The event closes with an aperitif - the informal moment often proves the most productive for the campus community.'
WHERE id = 'cm_8547e627d93c';

UPDATE episodes SET
  title_en = 'Alessandro Bergonzoni - E-motivi: Jazz and Words in Piazza Leonardo',
  summary_short_en = 'For "Il Ritmo delle Citta", Alessandro Bergonzoni brings his imaginative monologue to Campus Leonardo''s piazza in dialogue with the jazz of Visibelli and Bertoli.',
  narrative_en = 'On 23 June 2010, in Piazza Leonardo da Vinci, something rare happens: a philosopher-comedian meets jazz. Alessandro Bergonzoni, known for his surreal monologues and acute deformation of language, participates in the "Il Ritmo delle Citta" festival with a tailor-made show. The event has three parts: music critic Maurizio Franco interviews Bergonzoni live; then the stage passes to Giulio Visibelli (principal alto sax of the Civica Jazz Band) and percussionist Stefano Bertoli; finally Bergonzoni returns for an improvised, imaginative monologue weaving together the evening''s suggestions. The original idea is by Emilio Sioli: a genuine counterpoint of sounds and ideas in a campus piazza that on summer evenings transforms into an urban stage. Admission is free until capacity is reached.'
WHERE id = 'cm_bbfe62a1f5f7';

UPDATE episodes SET
  title_en = 'Sustainability Day 2013 - Food Chains and Green Campus',
  summary_short_en = 'The second Sustainability Day brings faculty, companies and associations to Aula De Donato to discuss urban agriculture, food supply chains and good food in Milan.',
  narrative_en = 'On 23 October 2013, Campus Leonardo becomes for a day an open sustainability laboratory for the city. The second Sustainability Day is a shared project between Politecnico di Milano and the University of Milan within the "Citta Studi Campus Sostenibile" programme. Aula De Donato is the conference hub, but the real soul of the event is the stands: AIAB Lombardia brings organic producers, ZAC! its seasonal farmers'' market, DeFENS researchers organise sensory food tasting tours. Design students exhibit sustainability projects, while the University''s agricultural units show cultivated varieties. In the evening, La Terna Sinistrorsa - the historic student cinema club - screens "Slow Food Story", a documentary about Carlo Petrini and the Slow Food movement.'
WHERE id = 'cm_d6ebba21a2c4';

UPDATE episodes SET
  title_en = 'Polimi International Film Festival - Amour by Michael Haneke',
  summary_short_en = 'The Polimi International Film Festival brings Haneke''s Palme d''Or and Oscar-winning "Amour" to Aula De Donato in the original French version.',
  narrative_en = 'On 23 November 2016, Aula De Donato transforms for an evening into a cinema for the Polimi International Film Festival, one of the original-language screening series organised for the international community of Politecnico. The choice of Michael Haneke''s "Amour" is not accidental: it is one of the most awarded European films of the 2010s, winner of the Palme d''Or at Cannes 2012 and of the Oscar, BAFTA and Golden Globe for best foreign film. Georges and Anne, a retired musician couple, face illness and fragility with brutal honesty. The film is screened in French with English subtitles, consistent with the international vocation of the series. Admission is free with mandatory registration. The initiative reflects the growing presence of international students at Politecnico and the campus effort to offer quality cultural experiences beyond academic activity.'
WHERE id = 'cm_7b003d359f9a';

UPDATE episodes SET
  title_en = 'M''Illumino di Meno 2018 - Energy Hunt at Campus Leonardo',
  summary_short_en = 'Politecnico joins M''Illumino di Meno with the "kWh Hunt": student and faculty volunteers scour Campus Leonardo looking for energy waste after closing time.',
  narrative_en = 'On 22 February 2018, when darkness falls on Campus Leonardo, an unusual team sets out: students, faculty and technical-administrative staff walk through campus buildings looking for energy waste. This is the "Caccia al kWh" (kWh Hunt), the initiative through which Politecnico joins M''Illumino di Meno - the awareness campaign launched by Caterpillar on Rai Radio2 - simultaneously with other universities in the RUS (Network of Universities for Sustainable Development). After a brief briefing at 17:30, volunteers leave with a mission: find lights left on after usage hours, close forgotten open doors and windows, map waste. The initiative combines the symbolic dimension of the campaign with a concrete, measurable action, engaging the campus community in a collective gesture of environmental responsibility.'
WHERE id = 'cm_47f1cd778b7b';

UPDATE episodes SET
  title_en = 'Red Bench Inauguration - Symbol Against Violence Against Women',
  summary_short_en = 'In Piazza Leonardo da Vinci an institutional ceremony inaugurates the red bench, with a reading from Malala Yousafzai and representatives from the City and Municipality 3.',
  narrative_en = 'On 2 October 2019, Politecnico di Milano chooses Piazza Leonardo da Vinci - the symbolic heart of the campus - to install a red bench, part of a widespread movement in Italian universities: painting a bench red to remember women victims of violence. The ceremony is introduced by Prof. Fiammetta Costa, President of the Equal Opportunities Committee (CUG), and Prof. Gabriele Pasqui, the Rector''s delegate for social policies. Before the institutional speeches, a passage from Malala Yousafzai - the Pakistani activist and Nobel Peace Prize winner in 2014 - is read aloud, anchoring the gesture to a global and generational dimension. Representatives from the City of Milan and Municipality 3 underscore the link between the university and the urban territory.'
WHERE id = 'cm_d6b9a191b873';

UPDATE episodes SET
  title_en = 'Author Meeting - Annarita Briganti on Coco Chanel',
  summary_short_en = 'At Bovisa School of Design, journalist Annarita Briganti and lecturer Giovanni Conti discuss Coco Chanel: style icon and pioneer of the Parisian intellectual jet-set.',
  narrative_en = 'On 23 September 2021, as Italian universities resume in-person activities after the pandemic, the School of Design at Via Candiani welcomes a conversation about the woman who defined 20th-century fashion: Coco Chanel. Annarita Briganti, journalist and author known for biographies of extraordinary women, presents her book "Coco Chanel. Una donna del nostro tempo" in dialogue with Giovanni Maria Conti, professor of Fashion Design History at Politecnico. The conversation goes beyond biography: Briganti and Conti reflect on how Chanel redefined the relationship between the female body, clothing and identity, and on how her story can be read as one of self-determination and creative freedom. The audience steers the discussion toward the present: what does it mean to be a "woman of our time" today?'
WHERE id = 'cm_41aa123d3d8b';

UPDATE episodes SET
  title_en = 'Art & Science - Silvio Soldini and Alessandro Balducci on Landscape and Cinema',
  summary_short_en = 'Fifth edition of Arte & Scienza in Aula De Donato: filmmaker Silvio Soldini in dialogue with urban planning professor Balducci on the link between urban landscape and cinema.',
  narrative_en = 'On 22 March 2022, the fifth edition of Arte & Scienza returns to Aula De Donato. Silvio Soldini - the Milanese filmmaker known for "Pane e Tulipani" (2000, 9 David di Donatello awards) and for a cinema that makes the city a central narrative element - meets Alessandro Balducci, professor of Urban Planning at Politecnico. The dialogue revolves around a simple yet profound question: how does a filmmaker "read" and "write" the city? Soldini explains that his location choices are never neutral: Milan, Venice, northern Italian industrial landscapes become characters, mirrors of protagonists'' inner conflicts. Balducci responds with urban planning tools: the urban landscape as a social document, a system of rights and desires. The meeting attracts students of architecture, design and engineering.'
WHERE id = 'cm_450b329c3452';

UPDATE episodes SET
  title_en = 'PoliTECHniche - "The Mathematics of Discrimination is Not an Opinion" by Debora Villa',
  summary_short_en = 'Debora Villa brings her monologue to Aula De Donato for PoliTECHniche, introduced by Diversity Delegate Mara Tanelli.',
  narrative_en = 'On 25 May 2023, Aula De Donato transforms into a theatre for a monologue that blends comedy with reflection on gender. Debora Villa - well-known face of Italian television through Camera Cafe, Zelig and Le Iene - stars in PoliTECHniche, the Politecnico initiative to promote the presence and recognition of women in STEM disciplines. Her monologue "The Mathematics of Discrimination is Not an Opinion" tackles gender biases in institutions, academic careers and everyday life with irony and precision. Villa uses the cabaret register to dismantle pseudo-scientific arguments about the "natural diversity" between men and women, showing that discrimination is a measurable fact, not an opinion. The event is introduced by Mara Tanelli, the Rector''s delegate for Diversity and Inclusion. Admission is free.'
WHERE id = 'cm_dd6165a2243d';

UPDATE episodes SET
  title_en = 'Polimifest - "The Time of Giants" with Paola Turci and Gino Castaldo',
  summary_short_en = 'Polimifest closes with "The Time of Giants": Paola Turci and Gino Castaldo narrate together for the first time the magical period of Italian music 1979-1981.',
  narrative_en = 'On 26 September 2024, Polimifest closes its edition with an event that is itself a milestone: Paola Turci and Gino Castaldo - the Roman singer and the doyen of Italian music criticism - meet for the first time on a stage to narrate the most fertile years of Italian music. "The Time of Giants" is a journey through 1979-1981: three years in which Lucio Dalla wrote "Caruso" and "L''anno che verra", Pino Daniele brought Neapolitan blues to the public with "Napule e", Fabrizio De Andre composed "Anime salve", Vasco Rossi exploded with "Albachiara", Franco Battiato transformed the singer-songwriter tradition with "La voce del padrone", and Lucio Battisti quietly took his leave. Turci and Castaldo weave critical analysis with personal passion. Admission is free until capacity is reached; the campus fills with students, faculty and Milanese citizens drawn by the guests'' names.'
WHERE id = 'cm_fb9a8dc0b0b8';

UPDATE episodes SET
  title_en = 'Water Never Dies - Documentary on Alzheimer''s and Identity at Campus Bovisa',
  summary_short_en = 'For World Alzheimer''s Day, Campus Bovisa screens Barbara Roganti''s documentary on identity crumbling under dementia, introduced by researchers and the EQUA cooperative.',
  narrative_en = 'On 19 September 2024, for World Alzheimer''s Day, Campus Bovisa hosts an event that blends design, social research and documentary cinema. Hall B2.0.1 screens "L''acqua non muore mai" by Barbara Roganti: a documentary following Giuliana and her family through the Alzheimer''s journey. The narrative thread is subtle and powerful: each time a person with dementia enters a clinic, they are asked to write a sentence; those sentences, read in sequence, seem to tell a story. "We are like stepping stones, sparks" is the closing quote. The evening features filmmaker Barbara Roganti, Sara Mariazzi from the EQUA cooperative (active on Ageing and Dementia projects with Politecnico), Davide Fassi (Rector''s delegate for Cultural Activities), Alessandro Deserti (Director of the Design Department), and moderator Alessandro Biamonti of the LABIRINT Research Atelier.'
WHERE id = 'cm_3b84d54a8282';

-- Final rebuild to index the newly populated EN fields
INSERT INTO episodes_fts(episodes_fts) VALUES('rebuild');
