-- Distinguish DockNow checkout reservations from host CRM walk-ins.
-- Additive only: existing rows default to checkout. Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @col_origin := (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'bookings'
    AND column_name = 'booking_origin'
);
SET @sql_origin_col := IF(
  @col_origin = 0,
  'ALTER TABLE `bookings` ADD COLUMN `booking_origin` enum(''checkout'',''crm'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''checkout'' COMMENT ''checkout = guest paid on DockNow; crm = host-created walk-in'' AFTER `pre_checkout_completed_at`',
  'SELECT 1'
);
PREPARE stmt_origin_col FROM @sql_origin_col;
EXECUTE stmt_origin_col;
DEALLOCATE PREPARE stmt_origin_col;

SET @col_host := (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'bookings'
    AND column_name = 'created_by_host_id'
);
SET @sql_host_col := IF(
  @col_host = 0,
  'ALTER TABLE `bookings` ADD COLUMN `created_by_host_id` int(10) UNSIGNED DEFAULT NULL COMMENT ''Host who created a CRM booking'' AFTER `booking_origin`',
  'SELECT 1'
);
PREPARE stmt_host_col FROM @sql_host_col;
EXECUTE stmt_host_col;
DEALLOCATE PREPARE stmt_host_col;

SET @idx_origin := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'bookings'
    AND index_name = 'idx_booking_origin'
);
SET @sql_origin := IF(
  @idx_origin = 0,
  'ALTER TABLE `bookings` ADD KEY `idx_booking_origin` (`booking_origin`)',
  'SELECT 1'
);
PREPARE stmt_origin FROM @sql_origin;
EXECUTE stmt_origin;
DEALLOCATE PREPARE stmt_origin;

SET @idx_host := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'bookings'
    AND index_name = 'idx_created_by_host'
);
SET @sql_host := IF(
  @idx_host = 0,
  'ALTER TABLE `bookings` ADD KEY `idx_created_by_host` (`created_by_host_id`)',
  'SELECT 1'
);
PREPARE stmt_host FROM @sql_host;
EXECUTE stmt_host;
DEALLOCATE PREPARE stmt_host;

SET @fk_host := (
  SELECT COUNT(*) FROM information_schema.table_constraints
  WHERE table_schema = DATABASE()
    AND table_name = 'bookings'
    AND constraint_name = 'fk_bookings_created_by_host'
);
SET @sql_fk := IF(
  @fk_host = 0,
  'ALTER TABLE `bookings` ADD CONSTRAINT `fk_bookings_created_by_host` FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL',
  'SELECT 1'
);
PREPARE stmt_fk FROM @sql_fk;
EXECUTE stmt_fk;
DEALLOCATE PREPARE stmt_fk;
