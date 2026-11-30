-- ============================================================
-- Migration: Slip Studio geo layer + docks + berth type + currency
-- Created: 2026-10-06 08:19:00
-- Description: Additive berth inventory fields and marina docks for List/Map studio
-- ============================================================

ALTER TABLE `marinas`
  ADD COLUMN `currency_code` char(3) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'USD'
    COMMENT 'ISO 4217 code for berth list/pricing display'
    AFTER `timezone`;

CREATE TABLE IF NOT EXISTS `marina_docks` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_marina_dock_name` (`marina_id`, `name`),
  KEY `idx_marina_docks_marina` (`marina_id`),
  CONSTRAINT `fk_marina_docks_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Named docks/piers for Slip Studio berth inventory';

ALTER TABLE `slips`
  ADD COLUMN `dock_id` int(10) UNSIGNED DEFAULT NULL AFTER `notes`;

ALTER TABLE `slips`
  ADD COLUMN `berth_type` enum('fixed','floating','mooring') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'fixed' AFTER `dock_id`;

ALTER TABLE `slips`
  ADD KEY `idx_slips_dock` (`dock_id`);

ALTER TABLE `slips`
  ADD CONSTRAINT `fk_slips_dock` FOREIGN KEY (`dock_id`) REFERENCES `marina_docks` (`id`) ON DELETE SET NULL;
