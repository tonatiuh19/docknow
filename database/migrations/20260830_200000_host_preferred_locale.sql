-- Host preferred UI locale (admin portal i18n).
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'hosts'
    AND COLUMN_NAME = 'preferred_locale'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `hosts` ADD COLUMN `preferred_locale` varchar(5) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''Host admin UI locale (en, es)'' AFTER `email_verified`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
