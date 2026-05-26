SELECT id, title, summary_short, summary_long, narrative, memory_type,
       year, month, decade, space_id, campus_area, human_label,
       spatial_confidence, themes, tags, wayback_url, image_url,
       extraction_confidence, language
FROM episodes
ORDER BY year ASC, id ASC;
