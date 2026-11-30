-- Conversations hardening (TiDB Cloud Serverless / MySQL 8 compatible). Additive only.
--  * hosts.is_platform_admin      → DockNow staff can read/post in any marina thread ("DockNow Chat")
--  * sender_type 'admin'          → messages posted by platform admins
--  * notifications                → per-participant email cursor (delayed unread emails)
--  * blocks / reports             → host blocks a guest per marina; guest reports a thread
--  * booking_state                → snapshot used by the cron to post booking event cards
-- One change per ALTER (TiDB multi-schema-change safety).

ALTER TABLE `hosts`
  ADD COLUMN `is_platform_admin` TINYINT(1) NOT NULL DEFAULT 0
  COMMENT 'DockNow staff: access to every marina conversation';

ALTER TABLE `marina_conversation_messages`
  MODIFY COLUMN `sender_type` ENUM('guest','host','system','automation','admin') NOT NULL;

ALTER TABLE `marina_conversation_messages`
  ADD KEY `idx_mcm_sender_user` (`sender_user_id`, `created_at`);

ALTER TABLE `marina_conversations`
  MODIFY COLUMN `last_sender_type` ENUM('guest','host','system','automation','admin') DEFAULT NULL;

ALTER TABLE `marina_conversations`
  ADD KEY `idx_mc_status_last` (`status`, `last_message_at`);

ALTER TABLE `bookings`
  ADD KEY `idx_bookings_updated_at` (`updated_at`);

CREATE TABLE IF NOT EXISTS `marina_conversation_notifications` (
  `conversation_id` INT UNSIGNED NOT NULL,
  `participant_type` ENUM('guest','host') NOT NULL,
  `participant_id` INT UNSIGNED NOT NULL,
  `last_notified_message_id` INT UNSIGNED NOT NULL DEFAULT 0,
  `notified_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`conversation_id`, `participant_type`, `participant_id`),
  CONSTRAINT `fk_mcn_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Unread-message email cursor (one email per thread per batch)';

CREATE TABLE IF NOT EXISTS `marina_conversation_blocks` (
  `marina_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `blocked_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reason` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`marina_id`, `user_id`),
  KEY `idx_mcb_user` (`user_id`),
  CONSTRAINT `fk_mcb_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mcb_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Guest blocked from messaging a marina';

CREATE TABLE IF NOT EXISTS `marina_conversation_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `message_id` INT UNSIGNED DEFAULT NULL,
  `reporter_user_id` INT UNSIGNED NOT NULL,
  `reason` ENUM('spam','harassment','scam','inappropriate','other') NOT NULL,
  `details` VARCHAR(1000) DEFAULT NULL,
  `status` ENUM('open','reviewed','dismissed') NOT NULL DEFAULT 'open',
  `reviewed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mcrp_status` (`status`, `created_at`),
  KEY `idx_mcrp_conv` (`conversation_id`),
  CONSTRAINT `fk_mcrp_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Guest reports, reviewed by platform admins';

CREATE TABLE IF NOT EXISTS `marina_conversation_booking_state` (
  `booking_id` INT UNSIGNED NOT NULL,
  `status` VARCHAR(32) NOT NULL,
  `check_in_date` DATE NOT NULL,
  `check_out_date` DATE NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`booking_id`),
  CONSTRAINT `fk_mcbs_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Last booking state seen by the conversations cron (event diffing)';
