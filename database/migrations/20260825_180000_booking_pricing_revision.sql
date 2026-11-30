-- Booking pricing revision: re-quote after boat dimension changes (El Cid tiered pricing).
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'bookings'
    AND COLUMN_NAME = 'pricing_revision_status'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `bookings` ADD COLUMN `pricing_revision_status` enum(''none'',''pending_guest'',''accepted'',''declined'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''none'' COMMENT ''Guest must approve revised total after dimension change'' AFTER `tax_rate`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'bookings'
    AND COLUMN_NAME = 'previous_total_amount'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `bookings` ADD COLUMN `previous_total_amount` decimal(10,2) DEFAULT NULL COMMENT ''Total before pending revision'' AFTER `pricing_revision_status`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'bookings'
    AND COLUMN_NAME = 'pricing_revision_note'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `bookings` ADD COLUMN `pricing_revision_note` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''Host note explaining dimension/pricing change'' AFTER `previous_total_amount`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'bookings'
    AND COLUMN_NAME = 'pricing_revision_snapshot'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `bookings` ADD COLUMN `pricing_revision_snapshot` json DEFAULT NULL COMMENT ''Pricing + boat dims to restore if guest declines revision'' AFTER `pricing_revision_note`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
