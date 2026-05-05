-- Migration: Create app_versions table
-- Date: 2026-05-04
-- Purpose: Track minimum required app version per platform to support force-update prompts.
--
-- The mobile app calls GET /api/app/version on startup.
-- If the user's installed version is below min_version, the app shows a non-dismissible
-- update modal pointing to the store URL.

CREATE TABLE IF NOT EXISTS `app_versions` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `platform` enum('ios', 'android') COLLATE utf8mb4_unicode_ci NOT NULL,
  `min_version` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Minimum version required (e.g. 1.2.0). Users below this are force-updated.',
  `latest_version` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Current latest released version.',
  `force_update` tinyint(1) NOT NULL DEFAULT 0 COMMENT 'When 1, users below min_version cannot dismiss the update prompt.',
  `update_message` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Optional custom message shown in the update modal.',
  `store_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Deep link to App Store or Play Store listing.',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_platform` (`platform`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial rows for both platforms
INSERT INTO `app_versions` (`platform`, `min_version`, `latest_version`, `force_update`, `update_message`, `store_url`)
VALUES
  ('ios',     '1.0.0', '1.0.0', 0, NULL, 'https://apps.apple.com/app/docknow/id000000000'),
  ('android', '1.0.0', '1.0.0', 0, NULL, 'https://play.google.com/store/apps/details?id=com.docknow.app');
