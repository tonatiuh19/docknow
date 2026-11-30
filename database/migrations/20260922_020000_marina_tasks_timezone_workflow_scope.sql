-- ============================================================================
-- Migration: 20260922_020000_marina_tasks_timezone_workflow_scope
-- Marina IANA timezone for naive due_at interpretation (stored UTC),
-- and workflow uniqueness via scope_key (global | m{marina_id}).
-- Compatible with: TiDB Cloud Serverless (MySQL 8.0)
-- ============================================================================

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ─── Marina timezone ────────────────────────────────────────────────────────

ALTER TABLE `marinas`
  ADD COLUMN IF NOT EXISTS `timezone` VARCHAR(64) NOT NULL DEFAULT 'UTC'
    COMMENT 'IANA tz for task due/reminder interpretation';

-- ─── Workflow scope_key uniqueness ──────────────────────────────────────────

ALTER TABLE `marina_workflows`
  ADD COLUMN IF NOT EXISTS `scope_key` VARCHAR(40) NOT NULL DEFAULT 'global'
    COMMENT 'global or m{marina_id} for unique (scope_key, slug)';

UPDATE `marina_workflows`
SET `scope_key` = IF(`marina_id` IS NULL, 'global', CONCAT('m', `marina_id`));

-- Drop legacy unique (marina_id, slug) if present — NULL marina_id breaks multi-global uniqueness
SET @idx_old := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'marina_workflows'
    AND INDEX_NAME = 'uq_marina_workflows_scope_slug'
);
SET @sql_old := IF(
  @idx_old > 0,
  'ALTER TABLE `marina_workflows` DROP INDEX `uq_marina_workflows_scope_slug`',
  'SELECT 1'
);
PREPARE stmt_old FROM @sql_old;
EXECUTE stmt_old;
DEALLOCATE PREPARE stmt_old;

-- Add (scope_key, slug) unique if missing
SET @idx_new := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'marina_workflows'
    AND INDEX_NAME = 'uq_mw_scope_slug'
);
SET @sql_new := IF(
  @idx_new = 0,
  'ALTER TABLE `marina_workflows` ADD UNIQUE KEY `uq_mw_scope_slug` (`scope_key`, `slug`)',
  'SELECT 1'
);
PREPARE stmt_new FROM @sql_new;
EXECUTE stmt_new;
DEALLOCATE PREPARE stmt_new;
