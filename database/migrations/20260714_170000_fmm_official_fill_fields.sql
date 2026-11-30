-- FMM official fill: immigration card fields + attestation + travel purpose "otro"
-- Run once on HostGator (not idempotent — skip if columns already exist).

ALTER TABLE `fmm_crew_members`
  ADD COLUMN `has_mexican_immigration_document` tinyint(1) NOT NULL DEFAULT 0 AFTER `country_of_residence`,
  ADD COLUMN `immigration_form_number` varchar(64) DEFAULT NULL AFTER `has_mexican_immigration_document`;

ALTER TABLE `fmm_concierge_sessions`
  ADD COLUMN `attestation_accepted_at` timestamp NULL DEFAULT NULL AFTER `concierge_tier`;

ALTER TABLE `fmm_concierge_sessions`
  MODIFY COLUMN `travel_purpose` enum('turismo','tripulacion','negocios','transito','estudios','otro') COLLATE utf8mb4_unicode_ci DEFAULT NULL;
