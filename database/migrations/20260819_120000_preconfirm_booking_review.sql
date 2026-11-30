-- Pre-confirm booking workflow: save card at checkout, per-item doc review, charge on marina approval.
-- Safe to run multiple times (guarded ALTERs).
-- TiDB note: add guest_step_uploads columns one ALTER at a time (multi-column AFTER fails).

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @col_saved_pm := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'bookings'
    AND COLUMN_NAME = 'saved_payment_method_id'
);
SET @sql_saved_pm := IF(
  @col_saved_pm = 0,
  'ALTER TABLE `bookings` ADD COLUMN `saved_payment_method_id` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT ''Stripe PM saved at checkout; charged on marina approval'' AFTER `stripe_payment_intent_id`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_saved_pm;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_conflict := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'bookings'
    AND COLUMN_NAME = 'has_pending_conflict'
);
SET @sql_conflict := IF(
  @col_conflict = 0,
  'ALTER TABLE `bookings` ADD COLUMN `has_pending_conflict` TINYINT(1) NOT NULL DEFAULT 0 COMMENT ''Overlaps another pending_approval request on same slip/dates'' AFTER `requires_approval`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_conflict;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_upload_review := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'guest_step_uploads'
    AND COLUMN_NAME = 'review_status'
);
SET @sql_upload_review := IF(
  @col_upload_review = 0,
  'ALTER TABLE `guest_step_uploads` ADD COLUMN `review_status` ENUM(''pending'',''approved'',''rejected'') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''pending'' AFTER `uploaded_at`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_upload_review;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_upload_note := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'guest_step_uploads'
    AND COLUMN_NAME = 'review_note'
);
SET @sql_upload_note := IF(
  @col_upload_note = 0,
  'ALTER TABLE `guest_step_uploads` ADD COLUMN `review_note` TEXT COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `review_status`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_upload_note;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_upload_reject := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'guest_step_uploads'
    AND COLUMN_NAME = 'rejection_reason'
);
SET @sql_upload_reject := IF(
  @col_upload_reject = 0,
  'ALTER TABLE `guest_step_uploads` ADD COLUMN `rejection_reason` TEXT COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `review_note`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_upload_reject;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_upload_reviewed_at := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'guest_step_uploads'
    AND COLUMN_NAME = 'reviewed_at'
);
SET @sql_upload_reviewed_at := IF(
  @col_upload_reviewed_at = 0,
  'ALTER TABLE `guest_step_uploads` ADD COLUMN `reviewed_at` TIMESTAMP NULL DEFAULT NULL AFTER `rejection_reason`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_upload_reviewed_at;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_upload_reviewed_by := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'guest_step_uploads'
    AND COLUMN_NAME = 'reviewed_by_host_id'
);
SET @sql_upload_reviewed_by := IF(
  @col_upload_reviewed_by = 0,
  'ALTER TABLE `guest_step_uploads` ADD COLUMN `reviewed_by_host_id` INT(10) UNSIGNED DEFAULT NULL AFTER `reviewed_at`',
  'SELECT 1'
);
PREPARE stmt FROM @sql_upload_reviewed_by;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS `guest_step_field_reviews` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `submission_id` int(10) UNSIGNED NOT NULL,
  `field_id` int(10) UNSIGNED NOT NULL,
  `field_value` text COLLATE utf8mb4_unicode_ci,
  `review_status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `review_note` text COLLATE utf8mb4_unicode_ci,
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_submission_field` (`submission_id`,`field_id`),
  KEY `idx_field_id` (`field_id`),
  KEY `idx_review_status` (`review_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina review of non-file pre-checkout field values';
