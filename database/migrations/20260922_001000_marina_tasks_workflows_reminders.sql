-- ============================================================================
-- Migration: 20260922_001000_marina_tasks_workflows_reminders
-- Marina-scoped Jira-class tasks (gomez-framework CRM pattern):
-- workflows/statuses/transitions, tasks + watchers/comments/checklist/events/
-- links/dependencies/attachments, reminder flows + jobs, host notification prefs.
-- Compatible with: TiDB Cloud Serverless (MySQL 8.0)
-- ============================================================================

-- ─── Host notification prefs (advanced reminders) ───────────────────────────

ALTER TABLE `hosts`
  ADD COLUMN IF NOT EXISTS `notification_prefs_json` JSON DEFAULT NULL
    COMMENT 'Per-channel prefs: { email: { task_assigned: true, ... }, in_app: {...} }'
    AFTER `preferred_locale`;

-- ─── Workflows ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS `marina_workflows` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED DEFAULT NULL COMMENT 'NULL = global default template',
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(80) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_workflows_public` (`public_id`),
  UNIQUE KEY `uq_marina_workflows_scope_slug` (`marina_id`, `slug`),
  KEY `idx_marina_workflows_marina` (`marina_id`),
  CONSTRAINT `fk_marina_workflows_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marina_workflows_creator`
    FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_workflow_statuses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `workflow_id` INT UNSIGNED NOT NULL,
  `key_slug` VARCHAR(64) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `category` ENUM('triage','active','done') NOT NULL DEFAULT 'active',
  `color` VARCHAR(32) DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_initial` TINYINT(1) NOT NULL DEFAULT 0,
  `is_terminal` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mw_status_key` (`workflow_id`, `key_slug`),
  KEY `idx_mw_status_order` (`workflow_id`, `sort_order`),
  CONSTRAINT `fk_mw_status_workflow`
    FOREIGN KEY (`workflow_id`) REFERENCES `marina_workflows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_workflow_transitions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `workflow_id` INT UNSIGNED NOT NULL,
  `from_status_id` INT UNSIGNED NOT NULL,
  `to_status_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mw_transition` (`workflow_id`, `from_status_id`, `to_status_id`),
  CONSTRAINT `fk_mwt_workflow`
    FOREIGN KEY (`workflow_id`) REFERENCES `marina_workflows` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mwt_from`
    FOREIGN KEY (`from_status_id`) REFERENCES `marina_workflow_statuses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mwt_to`
    FOREIGN KEY (`to_status_id`) REFERENCES `marina_workflow_statuses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed global default workflow
INSERT INTO `marina_workflows` (`public_id`, `marina_id`, `name`, `slug`, `description`, `is_default`, `is_active`)
SELECT UUID(), NULL, 'Default delivery', 'default', 'Standard DockNow marina task workflow', 1, 1
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM `marina_workflows` WHERE `marina_id` IS NULL AND `slug` = 'default'
);

INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'backlog', 'Backlog', 'triage', '#64748b', 10, 1, 0 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'backlog');
INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'todo', 'To do', 'triage', '#94a3b8', 20, 0, 0 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'todo');
INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'in_progress', 'In progress', 'active', '#0284c7', 30, 0, 0 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'in_progress');
INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'in_review', 'In review', 'active', '#3b82f6', 40, 0, 0 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'in_review');
INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'blocked', 'Blocked', 'active', '#ef4444', 50, 0, 0 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'blocked');
INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'done', 'Done', 'done', '#22c55e', 60, 0, 1 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'done');
INSERT INTO `marina_workflow_statuses` (`workflow_id`, `key_slug`, `name`, `category`, `color`, `sort_order`, `is_initial`, `is_terminal`)
SELECT w.id, 'cancelled', 'Cancelled', 'done', '#78716c', 70, 0, 1 FROM `marina_workflows` w
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (SELECT 1 FROM `marina_workflow_statuses` s WHERE s.workflow_id = w.id AND s.key_slug = 'cancelled');

INSERT INTO `marina_workflow_transitions` (`workflow_id`, `from_status_id`, `to_status_id`, `name`)
SELECT w.id, a.id, b.id, CONCAT(a.name, ' → ', b.name)
FROM `marina_workflows` w
JOIN `marina_workflow_statuses` a ON a.workflow_id = w.id
JOIN `marina_workflow_statuses` b ON b.workflow_id = w.id AND a.id <> b.id
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND a.is_terminal = 0
  AND NOT EXISTS (
    SELECT 1 FROM `marina_workflow_transitions` t
    WHERE t.workflow_id = w.id AND t.from_status_id = a.id AND t.to_status_id = b.id
  );

INSERT INTO `marina_workflow_transitions` (`workflow_id`, `from_status_id`, `to_status_id`, `name`)
SELECT w.id, a.id, b.id, CONCAT('Reopen → ', b.name)
FROM `marina_workflows` w
JOIN `marina_workflow_statuses` a ON a.workflow_id = w.id AND a.is_terminal = 1
JOIN `marina_workflow_statuses` b ON b.workflow_id = w.id AND b.key_slug IN ('todo', 'in_progress')
WHERE w.marina_id IS NULL AND w.slug = 'default'
  AND NOT EXISTS (
    SELECT 1 FROM `marina_workflow_transitions` t
    WHERE t.workflow_id = w.id AND t.from_status_id = a.id AND t.to_status_id = b.id
  );

-- ─── Task key sequences (per marina prefix) ─────────────────────────────────

CREATE TABLE IF NOT EXISTS `marina_task_key_seq` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `prefix` VARCHAR(16) NOT NULL,
  `next_number` INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_task_key_marina` (`marina_id`),
  UNIQUE KEY `uq_marina_task_key_prefix` (`prefix`),
  CONSTRAINT `fk_marina_task_key_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Tasks ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS `marina_tasks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `task_key` VARCHAR(32) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` MEDIUMTEXT DEFAULT NULL,
  `extra_notes` MEDIUMTEXT DEFAULT NULL,
  `workflow_id` INT UNSIGNED NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `priority` ENUM('none','low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  `assignee_host_id` INT UNSIGNED DEFAULT NULL,
  `reporter_host_id` INT UNSIGNED DEFAULT NULL,
  `parent_task_id` BIGINT UNSIGNED DEFAULT NULL,
  `support_ticket_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `slip_id` INT UNSIGNED DEFAULT NULL,
  `due_at` DATETIME DEFAULT NULL,
  `start_at` DATETIME DEFAULT NULL,
  `completed_at` DATETIME DEFAULT NULL,
  `cancelled_at` DATETIME DEFAULT NULL,
  `snoozed_until` DATETIME DEFAULT NULL COMMENT 'Skip reminder fires until this time',
  `blocked_reason` VARCHAR(500) DEFAULT NULL,
  `estimate_minutes` INT UNSIGNED DEFAULT NULL,
  `labels_json` JSON DEFAULT NULL,
  `source` ENUM('manual','support_ticket','api','mcp','reminder_flow','system') NOT NULL DEFAULT 'manual',
  `source_ref` VARCHAR(64) DEFAULT NULL,
  `version` INT UNSIGNED NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_tasks_public` (`public_id`),
  UNIQUE KEY `uq_marina_tasks_key` (`task_key`),
  KEY `idx_marina_tasks_marina_status` (`marina_id`, `status_id`),
  KEY `idx_marina_tasks_assignee_due` (`assignee_host_id`, `due_at`),
  KEY `idx_marina_tasks_booking` (`booking_id`),
  KEY `idx_marina_tasks_support` (`support_ticket_id`),
  KEY `idx_marina_tasks_deleted` (`deleted_at`),
  CONSTRAINT `fk_marina_tasks_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marina_tasks_workflow`
    FOREIGN KEY (`workflow_id`) REFERENCES `marina_workflows` (`id`),
  CONSTRAINT `fk_marina_tasks_status`
    FOREIGN KEY (`status_id`) REFERENCES `marina_workflow_statuses` (`id`),
  CONSTRAINT `fk_marina_tasks_assignee`
    FOREIGN KEY (`assignee_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_reporter`
    FOREIGN KEY (`reporter_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_parent`
    FOREIGN KEY (`parent_task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_support`
    FOREIGN KEY (`support_ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marina_tasks_booking`
    FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_watchers` (
  `task_id` BIGINT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`task_id`, `host_id`),
  CONSTRAINT `fk_mtw_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mtw_host`
    FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_checklist_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(500) NOT NULL,
  `is_done` TINYINT(1) NOT NULL DEFAULT 0,
  `required` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `done_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mt_checklist_task` (`task_id`, `sort_order`),
  CONSTRAINT `fk_mt_checklist_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_comments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `author_host_id` INT UNSIGNED NOT NULL,
  `body` MEDIUMTEXT NOT NULL,
  `edited_at` DATETIME DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mt_comments_task` (`task_id`),
  CONSTRAINT `fk_mt_comments_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_comments_author`
    FOREIGN KEY (`author_host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `actor_host_id` INT UNSIGNED DEFAULT NULL,
  `event_type` VARCHAR(64) NOT NULL,
  `payload_json` JSON DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mt_events_task` (`task_id`, `id`),
  CONSTRAINT `fk_mt_events_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_events_actor`
    FOREIGN KEY (`actor_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_links` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `entity_type` VARCHAR(64) NOT NULL,
  `entity_id` VARCHAR(64) NOT NULL,
  `link_role` VARCHAR(32) NOT NULL DEFAULT 'about',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_link` (`task_id`, `entity_type`, `entity_id`, `link_role`),
  KEY `idx_mt_links_entity` (`entity_type`, `entity_id`),
  CONSTRAINT `fk_mt_links_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_dependencies` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `depends_on_task_id` BIGINT UNSIGNED NOT NULL,
  `dep_type` ENUM('blocks','blocked_by','relates') NOT NULL DEFAULT 'blocks',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_dep` (`task_id`, `depends_on_task_id`, `dep_type`),
  CONSTRAINT `fk_mt_dep_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_dep_depends`
    FOREIGN KEY (`depends_on_task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `filename` VARCHAR(255) NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(120) DEFAULT NULL,
  `size_bytes` INT UNSIGNED DEFAULT 0,
  `file_url` VARCHAR(1000) NOT NULL,
  `uploaded_by_host_id` INT UNSIGNED DEFAULT NULL,
  `deleted_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_attach_public` (`public_id`),
  KEY `idx_mt_attach_task` (`task_id`),
  CONSTRAINT `fk_mt_attach_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_attach_uploader`
    FOREIGN KEY (`uploaded_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_task_reminder_overrides` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `offsets_json` JSON NOT NULL COMMENT 'Minutes relative to due_at, e.g. [-10080,-1440,0,1440]',
  `escalate_after_overdue_minutes` INT UNSIGNED DEFAULT NULL,
  `escalate_to_host_id` INT UNSIGNED DEFAULT NULL,
  `channels_json` JSON DEFAULT NULL COMMENT '["in_app","email"]',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mt_reminder_override_task` (`task_id`),
  CONSTRAINT `fk_mt_reminder_override_task`
    FOREIGN KEY (`task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mt_reminder_override_escalate`
    FOREIGN KEY (`escalate_to_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Reminder flows (gomez-framework pattern) ───────────────────────────────

CREATE TABLE IF NOT EXISTS `host_reminder_flows` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `trigger_event` VARCHAR(64) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hrf_public` (`public_id`),
  KEY `idx_hrf_trigger` (`trigger_event`, `is_active`),
  CONSTRAINT `fk_hrf_creator`
    FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `host_reminder_flow_steps` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `flow_id` INT UNSIGNED NOT NULL,
  `step_order` INT NOT NULL DEFAULT 0,
  `step_type` ENUM('send_email','internal_alert') NOT NULL DEFAULT 'send_email',
  `delay_minutes` INT NOT NULL DEFAULT 0 COMMENT 'Relative to attachment schedule base',
  `label` VARCHAR(200) DEFAULT NULL,
  `subject` VARCHAR(500) DEFAULT NULL,
  `body` MEDIUMTEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_hrfs_flow_order` (`flow_id`, `step_order`),
  CONSTRAINT `fk_hrfs_flow`
    FOREIGN KEY (`flow_id`) REFERENCES `host_reminder_flows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `host_reminder_flow_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `flow_id` INT UNSIGNED NOT NULL,
  `attachable_type` VARCHAR(64) NOT NULL,
  `attachable_id` VARCHAR(64) NOT NULL,
  `status` ENUM('active','paused','completed','cancelled') NOT NULL DEFAULT 'active',
  `context_json` JSON DEFAULT NULL,
  `idempotency_key` VARCHAR(190) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hrfa_public` (`public_id`),
  UNIQUE KEY `uq_hrfa_idem` (`idempotency_key`),
  KEY `idx_hrfa_attachable` (`attachable_type`, `attachable_id`),
  CONSTRAINT `fk_hrfa_flow`
    FOREIGN KEY (`flow_id`) REFERENCES `host_reminder_flows` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `host_reminder_jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `attachment_id` BIGINT UNSIGNED NOT NULL,
  `step_id` INT UNSIGNED NOT NULL,
  `scheduled_for` DATETIME NOT NULL,
  `status` ENUM('pending','sent','skipped','failed') NOT NULL DEFAULT 'pending',
  `channel` ENUM('email','in_app') NOT NULL DEFAULT 'email',
  `dedupe_key` VARCHAR(190) NOT NULL,
  `attempt_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_error` VARCHAR(500) DEFAULT NULL,
  `sent_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hrj_dedupe` (`dedupe_key`),
  KEY `idx_hrj_due` (`status`, `scheduled_for`),
  CONSTRAINT `fk_hrj_attachment`
    FOREIGN KEY (`attachment_id`) REFERENCES `host_reminder_flow_attachments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hrj_step`
    FOREIGN KEY (`step_id`) REFERENCES `host_reminder_flow_steps` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed reminder flows
INSERT INTO `host_reminder_flows` (`public_id`, `name`, `description`, `trigger_event`, `is_active`)
SELECT UUID(), 'Task assigned', 'Notify assignee when a task is assigned', 'task_assigned', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `host_reminder_flows` WHERE `trigger_event` = 'task_assigned' AND `name` = 'Task assigned');

INSERT INTO `host_reminder_flows` (`public_id`, `name`, `description`, `trigger_event`, `is_active`)
SELECT UUID(), 'Task due soon', 'Alert 24h before due date', 'task_due_soon', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `host_reminder_flows` WHERE `trigger_event` = 'task_due_soon');

INSERT INTO `host_reminder_flows` (`public_id`, `name`, `description`, `trigger_event`, `is_active`)
SELECT UUID(), 'Task overdue', 'Alert when task is past due', 'task_overdue', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `host_reminder_flows` WHERE `trigger_event` = 'task_overdue');

INSERT INTO `host_reminder_flows` (`public_id`, `name`, `description`, `trigger_event`, `is_active`)
SELECT UUID(), 'Task escalate', 'Escalate overdue task to marina manager', 'task_escalated', 1
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `host_reminder_flows` WHERE `trigger_event` = 'task_escalated');

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 0, 'internal_alert', 0, 'In-app', 'Task assigned: {{task_key}}', '{{title}} was assigned to you.'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_assigned'
  AND NOT EXISTS (SELECT 1 FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id);

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 1, 'send_email', 0, 'Email', 'Assigned: {{task_key}} {{title}}',
  'Hi {{assignee_name}},\n\nYou were assigned {{task_key}}: {{title}}.\nDue: {{due_at}}\nMarina: {{marina_name}}\n\nOpen: {{task_url}}'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_assigned'
  AND (SELECT COUNT(*) FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id) < 2;

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 0, 'internal_alert', 0, 'In-app', 'Due soon: {{task_key}}', '{{title}} is due within 24 hours.'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_due_soon'
  AND NOT EXISTS (SELECT 1 FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id);

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 1, 'send_email', 0, 'Email', 'Due soon: {{task_key}} {{title}}',
  'Hi {{assignee_name}},\n\n{{task_key}}: {{title}} is due soon ({{due_at}}).\n\nOpen: {{task_url}}'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_due_soon'
  AND (SELECT COUNT(*) FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id) < 2;

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 0, 'internal_alert', 0, 'In-app', 'Overdue: {{task_key}}', '{{title}} is past due.'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_overdue'
  AND NOT EXISTS (SELECT 1 FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id);

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 1, 'send_email', 0, 'Email', 'Overdue: {{task_key}} {{title}}',
  'Hi {{assignee_name}},\n\n{{task_key}}: {{title}} is overdue (due {{due_at}}).\n\nOpen: {{task_url}}'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_overdue'
  AND (SELECT COUNT(*) FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id) < 2;

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 0, 'internal_alert', 0, 'In-app', 'Escalated: {{task_key}}', '{{title}} is overdue and needs attention.'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_escalated'
  AND NOT EXISTS (SELECT 1 FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id);

INSERT INTO `host_reminder_flow_steps` (`flow_id`, `step_order`, `step_type`, `delay_minutes`, `label`, `subject`, `body`)
SELECT f.id, 1, 'send_email', 0, 'Email', 'Escalated: {{task_key}} {{title}}',
  'Hi {{assignee_name}},\n\n{{task_key}}: {{title}} was escalated (due {{due_at}}).\nMarina: {{marina_name}}\n\nOpen: {{task_url}}'
FROM `host_reminder_flows` f
WHERE f.trigger_event = 'task_escalated'
  AND (SELECT COUNT(*) FROM `host_reminder_flow_steps` s WHERE s.flow_id = f.id) < 2;
