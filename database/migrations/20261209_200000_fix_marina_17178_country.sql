-- Data fix: directory-imported marina 17178 (Terrell County, TX; 29.81,-102.15,
-- US bank of the Rio Grande) was stored with country 'Mexico', so it appeared
-- under Mexico → "TX" in the Discover location filter.
-- Guarded to this single row and only while it still has the wrong value.
UPDATE `marinas`
   SET `country` = 'United States'
 WHERE `id` = 17178
   AND `state` = 'TX'
   AND `country` = 'Mexico';
