-- Extend FMM tables for full INM crew/session fields (Smart Verify + PDF fill)

ALTER TABLE `fmm_concierge_sessions`
  ADD COLUMN `destination_city` varchar(128) DEFAULT NULL AFTER `crew_count`,
  ADD COLUMN `destination_state` varchar(128) DEFAULT NULL AFTER `destination_city`,
  ADD COLUMN `stay_address` varchar(512) DEFAULT NULL AFTER `destination_state`,
  ADD COLUMN `travel_purpose` enum('turismo','tripulacion','negocios','transito','estudios') DEFAULT 'tripulacion' AFTER `stay_address`,
  ADD COLUMN `entry_mode` enum('maritime','air','land') DEFAULT 'maritime' AFTER `travel_purpose`;

ALTER TABLE `fmm_crew_members`
  ADD COLUMN `first_name` varchar(128) DEFAULT NULL AFTER `session_id`,
  ADD COLUMN `last_name` varchar(128) DEFAULT NULL AFTER `first_name`,
  ADD COLUMN `sex` enum('male','female') DEFAULT NULL AFTER `date_of_birth`,
  ADD COLUMN `country_of_residence` varchar(64) DEFAULT NULL AFTER `sex`;

UPDATE `fmm_crew_members`
SET
  `first_name` = SUBSTRING_INDEX(TRIM(`full_name`), ' ', 1),
  `last_name` = NULLIF(TRIM(SUBSTRING(`full_name`, LOCATE(' ', TRIM(`full_name`)) + 1)), '')
WHERE (`first_name` IS NULL OR `first_name` = '')
  AND `full_name` IS NOT NULL
  AND `full_name` LIKE '% %';

UPDATE `marina_pre_checkout_steps`
SET `external_validation` = '{"mode":"fmm_concierge","requires_full_crew":true}'
WHERE LOWER(TRIM(`title`)) = 'mexico fmm concierge';
