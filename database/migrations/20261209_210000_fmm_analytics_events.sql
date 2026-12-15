-- First-party analytics for the Mexico FMM Concierge (mobile + web).
-- One row per event; props is a small JSON object (no PII).
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `fmm_analytics_events` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `event` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `booking_id` int(10) UNSIGNED DEFAULT NULL,
  `marina_id` int(10) UNSIGNED DEFAULT NULL,
  `props` json DEFAULT NULL,
  `platform` varchar(16) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'ios | android | web',
  `app_version` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `occurred_at` datetime DEFAULT NULL COMMENT 'Client time of the event',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_fmm_events_event_created` (`event`, `created_at`),
  KEY `idx_fmm_events_booking` (`booking_id`),
  KEY `idx_fmm_events_marina_created` (`marina_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='FMM Concierge funnel events';
