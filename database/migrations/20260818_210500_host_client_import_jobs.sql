-- Staged CSV imports for host marina clients.
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `host_client_import_jobs` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `host_id` int(10) UNSIGNED NOT NULL,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_sha256` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('validated','processing','committed','expired','failed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'validated',
  `preview_json` json DEFAULT NULL,
  `result_json` json DEFAULT NULL,
  `row_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `created_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `skipped_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `error_count` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `committed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_hcij_host` (`host_id`,`created_at`),
  KEY `idx_hcij_status` (`status`),
  KEY `idx_hcij_marina` (`marina_id`),
  CONSTRAINT `fk_hcij_host` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hcij_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Staged host CRM client CSV imports (validate then commit)';
