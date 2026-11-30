-- Marina ⇄ guest conversations (TiDB Cloud Serverless / MySQL 8 compatible).
-- Additive only. One thread per booking; pre-booking inquiries (booking_id NULL)
-- convert into the booking thread. Realtime fan-out via Ably (server publishes after write).

CREATE TABLE IF NOT EXISTS `marina_conversations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL COMMENT 'Guest (users.id)',
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'NULL = pre-booking inquiry',
  `subject` VARCHAR(200) DEFAULT NULL,
  `status` ENUM('open','snoozed','closed') NOT NULL DEFAULT 'open',
  `snoozed_until` DATETIME DEFAULT NULL,
  `assigned_host_id` INT UNSIGNED DEFAULT NULL,
  `inquiry_check_in` DATE DEFAULT NULL,
  `inquiry_check_out` DATE DEFAULT NULL,
  `last_message_at` DATETIME DEFAULT NULL,
  `last_message_preview` VARCHAR(255) DEFAULT NULL,
  `last_sender_type` ENUM('guest','host','system','automation') DEFAULT NULL,
  `guest_locale` VARCHAR(5) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mc_booking` (`booking_id`),
  KEY `idx_mc_marina_last` (`marina_id`, `last_message_at`),
  KEY `idx_mc_user` (`user_id`, `last_message_at`),
  KEY `idx_mc_assignee` (`assigned_host_id`),
  CONSTRAINT `fk_mc_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mc_assignee` FOREIGN KEY (`assigned_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina ⇄ guest threads (per booking, or pre-booking inquiry)';

CREATE TABLE IF NOT EXISTS `marina_conversation_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `sender_type` ENUM('guest','host','system','automation') NOT NULL,
  `sender_user_id` INT UNSIGNED DEFAULT NULL,
  `sender_host_id` INT UNSIGNED DEFAULT NULL,
  `kind` ENUM('text','note','card','system') NOT NULL DEFAULT 'text' COMMENT 'note = internal, never shown to guest',
  `body` TEXT DEFAULT NULL,
  `card_json` JSON DEFAULT NULL,
  `template_id` INT UNSIGNED DEFAULT NULL,
  `automation_id` INT UNSIGNED DEFAULT NULL,
  `client_nonce` VARCHAR(64) DEFAULT NULL COMMENT 'Idempotency key from the sender',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mcm_nonce` (`conversation_id`, `client_nonce`),
  KEY `idx_mcm_conv` (`conversation_id`, `id`),
  CONSTRAINT `fk_mcm_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_conversation_attachments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `message_id` INT UNSIGNED NOT NULL,
  `url` VARCHAR(1024) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(120) DEFAULT NULL,
  `size_bytes` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mca_msg` (`message_id`),
  CONSTRAINT `fk_mca_msg` FOREIGN KEY (`message_id`) REFERENCES `marina_conversation_messages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_conversation_reads` (
  `conversation_id` INT UNSIGNED NOT NULL,
  `participant_type` ENUM('guest','host') NOT NULL,
  `participant_id` INT UNSIGNED NOT NULL,
  `last_read_message_id` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`conversation_id`, `participant_type`, `participant_id`),
  CONSTRAINT `fk_mcr_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Per-person read cursor (shared inbox, individual unread)';

CREATE TABLE IF NOT EXISTS `marina_message_templates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `category` VARCHAR(40) NOT NULL DEFAULT 'general',
  `body_en` TEXT NOT NULL,
  `body_es` TEXT DEFAULT NULL,
  `usage_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mmt_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mmt_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_message_automations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `template_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `trigger_type` ENUM('booking_confirmed','before_check_in','check_in_day','before_check_out','after_check_out') NOT NULL,
  `offset_days` INT NOT NULL DEFAULT 0,
  `send_hour` TINYINT UNSIGNED NOT NULL DEFAULT 9 COMMENT 'Marina-local hour (0-23)',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mma_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mma_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mma_template` FOREIGN KEY (`template_id`) REFERENCES `marina_message_templates` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_message_automation_runs` (
  `automation_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `message_id` INT UNSIGNED DEFAULT NULL,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`automation_id`, `booking_id`),
  CONSTRAINT `fk_mmar_auto` FOREIGN KEY (`automation_id`) REFERENCES `marina_message_automations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Dedup: an automation fires once per booking';

CREATE TABLE IF NOT EXISTS `marina_scheduled_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `body` TEXT NOT NULL,
  `send_at` DATETIME NOT NULL COMMENT 'UTC',
  `status` ENUM('pending','sent','cancelled') NOT NULL DEFAULT 'pending',
  `message_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msm_due` (`status`, `send_at`),
  KEY `idx_msm_conv` (`conversation_id`),
  CONSTRAINT `fk_msm_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_conversation_settings` (
  `marina_id` INT UNSIGNED NOT NULL,
  `arrival_instructions_en` TEXT DEFAULT NULL,
  `arrival_instructions_es` TEXT DEFAULT NULL,
  `away_message_en` TEXT DEFAULT NULL,
  `away_message_es` TEXT DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`marina_id`),
  CONSTRAINT `fk_mcs_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Source of {{arrival_instructions}} and away auto-reply';
