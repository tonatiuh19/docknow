-- Support assistant: AI-first support chat for guests, hosts and signed-out visitors,
-- with confirm-gated actions and a hand-off into the existing support ticket thread.
-- TiDB Cloud Serverless (MySQL 8.0 compatible). Additive only.

CREATE TABLE IF NOT EXISTS `support_chats` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(24) NOT NULL,
  `actor_type` ENUM('guest', 'host', 'visitor') NOT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `host_id` INT UNSIGNED DEFAULT NULL,
  `visitor_key_hash` CHAR(64) DEFAULT NULL COMMENT 'sha256 of the signed-out visitor key kept in the browser',
  `status` ENUM('active', 'handed_off', 'closed') NOT NULL DEFAULT 'active',
  `title` VARCHAR(200) DEFAULT NULL,
  `locale` VARCHAR(5) DEFAULT NULL,
  `ticket_id` INT UNSIGNED DEFAULT NULL COMMENT 'support_tickets.id once handed off to the team',
  `marina_conversation_id` INT UNSIGNED DEFAULT NULL COMMENT 'marina_conversations.id when routed to a marina',
  `user_message_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `input_tokens` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `output_tokens` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `cache_read_tokens` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `last_message_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_support_chats_public` (`public_id`),
  KEY `idx_support_chats_user` (`user_id`, `last_message_at`),
  KEY `idx_support_chats_host` (`host_id`, `last_message_at`),
  KEY `idx_support_chats_visitor` (`visitor_key_hash`, `last_message_at`),
  KEY `idx_support_chats_status` (`status`, `last_message_at`),
  KEY `idx_support_chats_ticket` (`ticket_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Append-only transcript. `api_content` holds the exact Anthropic content blocks so the
-- conversation replays byte-for-byte (thinking blocks, tool calls, tool results).
--   user      = what the person typed (visible)
--   assistant = model turn (visible when `body` is set)
--   staff     = a DockNow team reply mirrored from the ticket thread (visible)
--   event     = model-only context: tool results, action decisions (hidden)
CREATE TABLE IF NOT EXISTS `support_chat_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `chat_id` BIGINT UNSIGNED NOT NULL,
  `role` ENUM('user', 'assistant', 'staff', 'event') NOT NULL,
  `body` TEXT DEFAULT NULL,
  `api_content` JSON DEFAULT NULL,
  `meta_json` JSON DEFAULT NULL,
  `model` VARCHAR(100) DEFAULT NULL,
  `input_tokens` INT UNSIGNED DEFAULT NULL,
  `output_tokens` INT UNSIGNED DEFAULT NULL,
  `cache_read_tokens` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_support_chat_messages_chat` (`chat_id`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Actions the assistant proposes; they run only after the person taps Confirm.
CREATE TABLE IF NOT EXISTS `support_chat_actions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(24) NOT NULL,
  `chat_id` BIGINT UNSIGNED NOT NULL,
  `tool_name` VARCHAR(64) NOT NULL,
  `args_json` JSON NOT NULL,
  `preview_json` JSON DEFAULT NULL,
  `status` ENUM('pending', 'confirmed', 'declined', 'expired', 'failed') NOT NULL DEFAULT 'pending',
  `result_json` JSON DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `decided_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_support_chat_actions_public` (`public_id`),
  KEY `idx_support_chat_actions_chat` (`chat_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `support_tickets`
  ADD COLUMN `source` ENUM('form', 'assistant') NOT NULL DEFAULT 'form',
  ADD COLUMN `support_chat_id` BIGINT UNSIGNED DEFAULT NULL,
  ADD COLUMN `host_id` INT UNSIGNED DEFAULT NULL COMMENT 'Set when a marina host opened the ticket';

ALTER TABLE `support_tickets`
  ADD KEY `idx_support_tickets_chat` (`support_chat_id`);

ALTER TABLE `support_ticket_messages`
  MODIFY COLUMN `sender_type` ENUM('user', 'admin', 'host', 'assistant') COLLATE utf8mb4_unicode_ci NOT NULL;
