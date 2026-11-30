-- Per-marina host portal branding (logo + accent color for admin sidebar)
ALTER TABLE `marinas`
  ADD COLUMN `portal_logo_url` text COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Custom logo shown in host admin sidebar',
  ADD COLUMN `portal_accent_color` varchar(7) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Hex accent color for host portal nav highlights, e.g. #0284c7';
