-- Support assistant over the DockNow phone number (Twilio SMS + voice) and
-- phone-started marina onboarding invites. Additive only.

-- TiDB: a column added in one ALTER can't be referenced (AFTER / KEY) in the same statement.
ALTER TABLE `support_chats`
  ADD COLUMN `channel` ENUM('web','sms','voice') NOT NULL DEFAULT 'web' AFTER `actor_type`;
ALTER TABLE `support_chats`
  ADD COLUMN `phone_e164` VARCHAR(20) NULL DEFAULT NULL COMMENT 'Caller / texter number for sms + voice chats' AFTER `visitor_key_hash`;
ALTER TABLE `support_chats`
  ADD COLUMN `call_sid` VARCHAR(64) NULL DEFAULT NULL COMMENT 'Twilio CallSid for voice chats' AFTER `phone_e164`;
ALTER TABLE `support_chats`
  ADD KEY `idx_support_chats_phone` (`phone_e164`, `channel`, `last_message_at`),
  ADD KEY `idx_support_chats_call` (`call_sid`);

ALTER TABLE `support_chat_messages`
  ADD COLUMN `external_id` VARCHAR(64) NULL DEFAULT NULL COMMENT 'Twilio MessageSid (dedupes webhook retries)' AFTER `chat_id`;
ALTER TABLE `support_chat_messages`
  ADD UNIQUE KEY `uq_support_chat_messages_external` (`external_id`);

-- One row per spoken caller turn: the webhook answers Twilio at once and polls this row
-- while the assistant works (keeps every webhook well under Twilio's 15s limit).
CREATE TABLE `support_phone_turns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `chat_id` BIGINT UNSIGNED NOT NULL,
  `call_sid` VARCHAR(64) NOT NULL,
  `user_message_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `status` ENUM('pending','done','failed') NOT NULL DEFAULT 'pending',
  `reply_text` TEXT NULL,
  `end_call` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_support_phone_turns_call` (`call_sid`, `id`),
  KEY `idx_support_phone_turns_chat` (`chat_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Secure prefill links the assistant texts to a marina that wants to join:
-- kind 'new' → /become-a-member?invite=…, kind 'claim' → /discover/<slug>?claim=…
-- The link only prefills; registration review and the claim email code still apply.
CREATE TABLE `marina_onboarding_invites` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `token_hash` CHAR(64) NOT NULL COMMENT 'sha256 of the link token',
  `kind` ENUM('new','claim') NOT NULL DEFAULT 'new',
  `marina_id` INT UNSIGNED NULL DEFAULT NULL COMMENT 'Directory listing to claim (kind=claim)',
  `support_chat_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `contact_name` VARCHAR(255) NOT NULL,
  `contact_email` VARCHAR(255) NULL DEFAULT NULL,
  `contact_phone` VARCHAR(40) NULL DEFAULT NULL,
  `marina_name` VARCHAR(255) NOT NULL,
  `city` VARCHAR(120) NULL DEFAULT NULL,
  `state` VARCHAR(120) NULL DEFAULT NULL,
  `country` VARCHAR(120) NULL DEFAULT NULL,
  `notes` VARCHAR(1000) NULL DEFAULT NULL,
  `locale` VARCHAR(5) NULL DEFAULT NULL,
  `status` ENUM('sent','opened','completed','expired') NOT NULL DEFAULT 'sent',
  `expires_at` DATETIME NOT NULL,
  `opened_at` DATETIME NULL DEFAULT NULL,
  `completed_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_onboarding_invites_token` (`token_hash`),
  KEY `idx_marina_onboarding_invites_chat` (`support_chat_id`),
  KEY `idx_marina_onboarding_invites_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
