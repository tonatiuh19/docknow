-- ============================================================
-- Migration: create marina slip layout storage
-- Created: 2026-06-01 10:37:00
-- Description: Stores visual slip-map layout JSON per marina
-- ============================================================

CREATE TABLE IF NOT EXISTS `marina_slip_layouts` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `layout_json` json NOT NULL,
  `version` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `updated_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_marina_slip_layout` (`marina_id`),
  KEY `idx_msl_updated_by` (`updated_by_host_id`),
  CONSTRAINT `fk_msl_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msl_host` FOREIGN KEY (`updated_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Canvas layout configuration for marina slip map editor';
