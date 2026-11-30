-- Marina directory import + claim flow (TiDB Cloud Serverless / MySQL 8 compatible). Additive only.
--  * marinas: source tracking for imported directory listings (Google Maps CSV), claim state.
--  * marina_claims: a person claiming a listing (email OTP → DockNow phone call → DockNow review).
--  * marina_listing_watchers: guests asking to be told when a directory marina becomes bookable.
-- One change per ALTER (TiDB multi-schema-change safety).

ALTER TABLE `marinas`
  ADD COLUMN `listing_source` ENUM('docknow','directory_import') NOT NULL DEFAULT 'docknow'
  COMMENT 'directory_import = imported public listing (e.g. Google Maps CSV)';

ALTER TABLE `marinas`
  ADD COLUMN `external_listing_id` VARCHAR(128) DEFAULT NULL
  COMMENT 'Stable id from the import source (Google listing id); re-imports update by this';

ALTER TABLE `marinas`
  ADD COLUMN `google_maps_url` TEXT DEFAULT NULL;

ALTER TABLE `marinas`
  ADD COLUMN `google_rating` DECIMAL(2,1) DEFAULT NULL COMMENT 'Public Google rating at import time';

ALTER TABLE `marinas`
  ADD COLUMN `is_priority_prospect` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Sales priority flag from the import';

ALTER TABLE `marinas`
  ADD COLUMN `claim_status` ENUM('unclaimed','claimed') NOT NULL DEFAULT 'unclaimed'
  COMMENT 'claimed = a verified owner/manager was approved; bookable once setup is complete';

ALTER TABLE `marinas`
  ADD COLUMN `claimed_at` DATETIME DEFAULT NULL;

ALTER TABLE `marinas`
  ADD UNIQUE KEY `uq_marinas_external_listing` (`external_listing_id`);

ALTER TABLE `marinas`
  ADD KEY `idx_marinas_directory_claim` (`is_directory_only`, `claim_status`);

CREATE TABLE IF NOT EXISTS `marina_claims` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `kind` ENUM('claim','ownership_dispute') NOT NULL DEFAULT 'claim'
    COMMENT 'ownership_dispute = "report incorrect owner" on an already claimed marina',
  `status` ENUM('email_pending','pending_review','approved','rejected','cancelled') NOT NULL DEFAULT 'email_pending',
  `full_name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `job_title` VARCHAR(120) DEFAULT NULL,
  `message` VARCHAR(2000) DEFAULT NULL,
  `email_code_hash` CHAR(64) DEFAULT NULL COMMENT 'sha256 of the 6-digit email code',
  `email_code_expires_at` DATETIME DEFAULT NULL,
  `email_code_attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `email_verified_at` DATETIME DEFAULT NULL,
  `email_domain_match` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Email domain equals the marina website domain',
  `phone_verified_at` DATETIME DEFAULT NULL COMMENT 'DockNow called the listed marina phone and confirmed',
  `phone_verified_by_host_id` INT UNSIGNED DEFAULT NULL,
  `phone_check_note` VARCHAR(500) DEFAULT NULL,
  `reviewed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `review_note` VARCHAR(1000) DEFAULT NULL,
  `host_id` INT UNSIGNED DEFAULT NULL COMMENT 'Host account linked on approval',
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mcl_public` (`public_id`),
  KEY `idx_mcl_marina_status` (`marina_id`, `status`),
  KEY `idx_mcl_status_created` (`status`, `created_at`),
  KEY `idx_mcl_email` (`email`),
  CONSTRAINT `fk_mcl_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Ownership claims for directory marinas (and disputes on claimed ones)';

CREATE TABLE IF NOT EXISTS `marina_listing_watchers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `locale` VARCHAR(5) DEFAULT NULL,
  `notified_at` DATETIME DEFAULT NULL COMMENT 'Emailed when the marina became bookable',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mlw_marina_email` (`marina_id`, `email`),
  KEY `idx_mlw_pending` (`marina_id`, `notified_at`),
  CONSTRAINT `fk_mlw_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='"Notify me when bookable" sign-ups on directory listings';
