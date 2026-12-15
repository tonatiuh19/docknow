-- Guest email-code sign-in hardening + verify-first sign-up (TiDB Cloud Serverless / MySQL 8.0).
--
-- 1. user_sessions.failed_attempts: a code locks after 5 wrong tries (6-digit codes were brute-forceable).
-- 2. guest_signup_codes: new guests verify their email BEFORE an account row exists
--    (POST /api/auth/signup/send-code → /verify → /complete). Codes and tokens are stored as SHA-256 only.

ALTER TABLE `user_sessions`
  ADD COLUMN `failed_attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER `is_verified`;

-- Cool-down / hourly cap lookups: latest codes per user.
ALTER TABLE `user_sessions`
  ADD KEY `idx_user_created` (`user_id`, `created_at`);

CREATE TABLE IF NOT EXISTS `guest_signup_codes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code_hash` CHAR(64) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'sha256(email:code)',
  `failed_attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `expires_at` DATETIME NOT NULL COMMENT 'UTC',
  `verified_at` DATETIME NULL DEFAULT NULL COMMENT 'UTC; code accepted',
  `signup_token_hash` CHAR(64) COLLATE utf8mb4_unicode_ci NULL DEFAULT NULL COMMENT 'sha256 of the one-time token that finishes sign-up',
  `consumed_at` DATETIME NULL DEFAULT NULL COMMENT 'UTC; account created',
  `created_at` DATETIME NOT NULL COMMENT 'UTC',
  PRIMARY KEY (`id`),
  KEY `idx_guest_signup_email_created` (`email`, `created_at`),
  UNIQUE KEY `uq_guest_signup_token` (`signup_token_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
