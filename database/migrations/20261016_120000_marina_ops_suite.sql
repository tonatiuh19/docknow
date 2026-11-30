-- Marina operations suite (TiDB Cloud Serverless / MySQL 8 compatible).
-- Additive only: new tables + one defaulted column. No existing data changes.
--   1. Vessel records       marina_vessel_profiles, marina_vessel_records
--   2. Berth requests        marina_berth_requests (+ assignments, documents)
--   3. Service pricing basis marina_slip_addon_catalog.charge_basis
--   4. Invoicing             marina_invoices (+ items, payments), marina_document_counters
--   5. Berth absences        marina_berth_absences (temporary exit / sub-letting)
--   6. Staff                 marina_staff_absences, marina_task_recurrences
--   7. Contracts             marina_contracts (+ events, reminders)

-- Per-marina sequential numbering for requests, invoices, quotes, contracts.
CREATE TABLE IF NOT EXISTS `marina_document_counters` (
  `marina_id` INT UNSIGNED NOT NULL,
  `doc_type` VARCHAR(16) NOT NULL COMMENT 'REQ, INV, QUO, PRO, CN, CTR',
  `year` SMALLINT UNSIGNED NOT NULL,
  `last_value` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`marina_id`, `doc_type`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Sequential document numbers per marina, type and year';

-- 1. Vessel records -------------------------------------------------------

CREATE TABLE IF NOT EXISTS `marina_vessel_profiles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `vessel_status` ENUM('unknown','in_marina','away','temporary_exit','departed') NOT NULL DEFAULT 'unknown',
  `entry_date` DATE DEFAULT NULL,
  `expected_exit_date` DATE DEFAULT NULL,
  `flag_country` VARCHAR(64) DEFAULT NULL,
  `hull_color` VARCHAR(64) DEFAULT NULL,
  `engine_details` VARCHAR(255) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `updated_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mvp_marina_boat` (`marina_id`, `boat_id`),
  KEY `idx_mvp_boat` (`boat_id`),
  CONSTRAINT `fk_mvp_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mvp_boat` FOREIGN KEY (`boat_id`) REFERENCES `boats` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina-scoped vessel status and specs (identity lives on boats)';

CREATE TABLE IF NOT EXISTS `marina_vessel_records` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `record_type` ENUM('contact','ownership','equipment','authorization') NOT NULL,
  `title` VARCHAR(255) NOT NULL COMMENT 'Contact / owner / equipment / authorized person name',
  `subtitle` VARCHAR(255) DEFAULT NULL COMMENT 'Role, category or scope',
  `email` VARCHAR(255) DEFAULT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `start_date` DATE DEFAULT NULL,
  `end_date` DATE DEFAULT NULL,
  `details` TEXT DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mvr_boat_type` (`marina_id`, `boat_id`, `record_type`),
  CONSTRAINT `fk_mvr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mvr_boat` FOREIGN KEY (`boat_id`) REFERENCES `boats` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Vessel contacts, ownership history, equipment, third-party authorizations';

-- 2. Berth requests -------------------------------------------------------

CREATE TABLE IF NOT EXISTS `marina_berth_requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `request_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `arrival_date` DATE NOT NULL,
  `departure_date` DATE NOT NULL,
  `departure_port` VARCHAR(120) DEFAULT NULL,
  `arrival_port` VARCHAR(120) DEFAULT NULL,
  `channel` ENUM('phone','email','website','walk_in','whatsapp','other') NOT NULL DEFAULT 'other',
  `status` ENUM('pending','confirmed','waitlisted','declined','expired') NOT NULL DEFAULT 'pending',
  `utilities_json` JSON DEFAULT NULL COMMENT '["electricity","water",...]',
  `services_json` JSON DEFAULT NULL COMMENT 'Snapshot [{addonId,name,basis,unitPrice,quantity,total}]',
  `berth_price_per_day` DECIMAL(10,2) DEFAULT NULL,
  `quoted_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('unpaid','deposit','paid') NOT NULL DEFAULT 'unpaid',
  `payment_method` VARCHAR(32) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `internal_notes` TEXT DEFAULT NULL,
  `decline_reason` VARCHAR(500) DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'First booking created from this request',
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `decided_by_host_id` INT UNSIGNED DEFAULT NULL,
  `decided_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mbr_public` (`public_id`),
  UNIQUE KEY `uq_mbr_number` (`marina_id`, `request_number`),
  KEY `idx_mbr_marina_status` (`marina_id`, `status`, `arrival_date`),
  KEY `idx_mbr_user` (`user_id`),
  KEY `idx_mbr_boat` (`boat_id`),
  CONSTRAINT `fk_mbr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mbr_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Host CRM berth requests (intake pipeline before a booking exists)';

CREATE TABLE IF NOT EXISTS `marina_berth_request_assignments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED NOT NULL,
  `from_date` DATE NOT NULL COMMENT 'First night',
  `to_date` DATE NOT NULL COMMENT 'Check-out day (exclusive)',
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mbra_request` (`request_id`),
  KEY `idx_mbra_slip_dates` (`slip_id`, `from_date`, `to_date`),
  CONSTRAINT `fk_mbra_request` FOREIGN KEY (`request_id`) REFERENCES `marina_berth_requests` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mbra_slip` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mbra_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Berth segments for a request; several rows = split stay';

CREATE TABLE IF NOT EXISTS `marina_berth_request_documents` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `status` ENUM('requested','received','approved','rejected') NOT NULL DEFAULT 'requested',
  `message` TEXT DEFAULT NULL,
  `notify_email` TINYINT(1) NOT NULL DEFAULT 0,
  `notify_sms` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Stored for when an SMS provider is configured',
  `emailed_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mbrd_request` (`request_id`),
  CONSTRAINT `fk_mbrd_request` FOREIGN KEY (`request_id`) REFERENCES `marina_berth_requests` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Documents requested from the client for a berth request';

-- 3. Service pricing basis (per day vs fixed) ------------------------------

ALTER TABLE `marina_slip_addon_catalog`
  ADD COLUMN IF NOT EXISTS `charge_basis` ENUM('fixed','per_day','per_unit') NOT NULL DEFAULT 'fixed'
  COMMENT 'fixed = once per stay, per_day = x nights, per_unit = metered (kWh, each)'
  AFTER `unit_label`;

-- 4. Invoicing ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `marina_invoices` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `doc_type` ENUM('invoice','quote','proforma','credit_note') NOT NULL DEFAULT 'invoice',
  `doc_number` VARCHAR(32) DEFAULT NULL COMMENT 'Assigned when issued; drafts have none',
  `status` ENUM('draft','scheduled','sent','accepted','partially_paid','paid','void') NOT NULL DEFAULT 'draft',
  `source` ENUM('manual','booking','request','contract') NOT NULL DEFAULT 'manual',
  `user_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `request_id` INT UNSIGNED DEFAULT NULL,
  `contract_id` INT UNSIGNED DEFAULT NULL,
  `currency_code` CHAR(3) NOT NULL DEFAULT 'USD',
  `issue_date` DATE DEFAULT NULL,
  `due_date` DATE DEFAULT NULL,
  `scheduled_send_on` DATE DEFAULT NULL COMMENT 'Issued + emailed when due (processed lazily)',
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `amount_paid` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `notes` TEXT DEFAULT NULL COMMENT 'Printed on the document',
  `internal_notes` TEXT DEFAULT NULL,
  `sent_at` DATETIME DEFAULT NULL,
  `paid_at` DATETIME DEFAULT NULL,
  `voided_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mi_public` (`public_id`),
  UNIQUE KEY `uq_mi_number` (`marina_id`, `doc_number`),
  KEY `idx_mi_marina_status` (`marina_id`, `status`, `due_date`),
  KEY `idx_mi_user` (`user_id`),
  KEY `idx_mi_booking` (`booking_id`),
  KEY `idx_mi_scheduled` (`status`, `scheduled_send_on`),
  CONSTRAINT `fk_mi_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mi_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mi_request` FOREIGN KEY (`request_id`) REFERENCES `marina_berth_requests` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina billing documents: invoices, quotes, proformas, credit notes';

CREATE TABLE IF NOT EXISTS `marina_invoice_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `invoice_id` INT UNSIGNED NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `description` VARCHAR(255) NOT NULL,
  `quantity` DECIMAL(12,3) NOT NULL DEFAULT 1.000,
  `unit_label` VARCHAR(32) DEFAULT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_percent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000 COMMENT '0.16 = 16%',
  `line_subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'After discount, before tax',
  `line_tax` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `line_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_mii_invoice` (`invoice_id`, `sort_order`),
  CONSTRAINT `fk_mii_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_invoice_payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `invoice_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `method` ENUM('cash','card','transfer','check','stripe','other') NOT NULL DEFAULT 'other',
  `reference` VARCHAR(120) DEFAULT NULL,
  `paid_on` DATE NOT NULL,
  `batch_ref` VARCHAR(40) DEFAULT NULL COMMENT 'Set when recorded via batch collection',
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mip_invoice` (`invoice_id`),
  CONSTRAINT `fk_mip_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Contracts (before absences, which may reference them) ----------------

CREATE TABLE IF NOT EXISTS `marina_contracts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `contract_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `boat_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('draft','booked','active','ended','cancelled') NOT NULL DEFAULT 'draft',
  `contract_type` ENUM('annual','seasonal','monthly','custom') NOT NULL DEFAULT 'annual',
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `price_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `billing_cycle` ENUM('one_time','monthly','quarterly','annual') NOT NULL DEFAULT 'one_time',
  `language` VARCHAR(8) NOT NULL DEFAULT 'en',
  `policy_note` VARCHAR(255) DEFAULT NULL,
  `contract_notes` MEDIUMTEXT DEFAULT NULL COMMENT 'Shown on the contract / invoices',
  `internal_notes` MEDIUMTEXT DEFAULT NULL COMMENT 'Staff only',
  `contract_date` DATE DEFAULT NULL,
  `signed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'CRM booking reserving the slip',
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mc_public` (`public_id`),
  UNIQUE KEY `uq_mc_number` (`marina_id`, `contract_number`),
  KEY `idx_mc_marina_status` (`marina_id`, `status`, `start_date`),
  KEY `idx_mc_user` (`user_id`),
  KEY `idx_mc_slip` (`slip_id`),
  CONSTRAINT `fk_mc_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Long-term berth contracts (annual, seasonal, monthly)';

CREATE TABLE IF NOT EXISTS `marina_contract_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_id` INT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED DEFAULT NULL,
  `event_type` VARCHAR(48) NOT NULL COMMENT 'created, updated, status_changed, email_sent, temporary_exit, ...',
  `payload_json` JSON DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mce_contract` (`contract_id`, `created_at`),
  CONSTRAINT `fk_mce_contract` FOREIGN KEY (`contract_id`) REFERENCES `marina_contracts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Contract audit trail';

CREATE TABLE IF NOT EXISTS `marina_contract_reminders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_id` INT UNSIGNED NOT NULL,
  `remind_on` DATE NOT NULL,
  `message` VARCHAR(500) NOT NULL,
  `is_done` TINYINT(1) NOT NULL DEFAULT 0,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mcr_contract` (`contract_id`, `remind_on`),
  CONSTRAINT `fk_mcr_contract` FOREIGN KEY (`contract_id`) REFERENCES `marina_contracts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Berth absences (temporary exit -> host-only sub-letting) -------------

CREATE TABLE IF NOT EXISTS `marina_berth_absences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED NOT NULL,
  `contract_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'Holder booking that is away',
  `from_date` DATE NOT NULL COMMENT 'First night away',
  `to_date` DATE NOT NULL COMMENT 'Return day (exclusive)',
  `reason` VARCHAR(255) DEFAULT NULL,
  `allow_sublet` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mba_slip_dates` (`slip_id`, `from_date`, `to_date`),
  KEY `idx_mba_marina` (`marina_id`, `from_date`),
  CONSTRAINT `fk_mba_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mba_slip` FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mba_contract` FOREIGN KEY (`contract_id`) REFERENCES `marina_contracts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mba_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Berth holder away (temporary exit); host may sub-let the gap via CRM bookings';

-- 6. Staff -----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `marina_staff_absences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `absence_type` ENUM('vacation','sick_leave','training','personal','other') NOT NULL DEFAULT 'vacation',
  `from_date` DATE NOT NULL,
  `to_date` DATE NOT NULL COMMENT 'Inclusive last day',
  `reason` VARCHAR(500) DEFAULT NULL,
  `status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reviewed_by_host_id` INT UNSIGNED DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msa_marina_dates` (`marina_id`, `from_date`),
  KEY `idx_msa_host` (`host_id`, `from_date`),
  CONSTRAINT `fk_msa_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msa_host` FOREIGN KEY (`host_id`) REFERENCES `hosts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Team absences (vacation, sick leave, training)';

CREATE TABLE IF NOT EXISTS `marina_task_recurrences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `template_task_id` BIGINT UNSIGNED NOT NULL COMMENT 'Task copied for each occurrence',
  `frequency` ENUM('daily','weekly','monthly') NOT NULL DEFAULT 'weekly',
  `interval_count` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `next_run_on` DATE NOT NULL,
  `ends_on` DATE DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_generated_task_id` BIGINT UNSIGNED DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mtr_template` (`template_task_id`),
  KEY `idx_mtr_due` (`is_active`, `next_run_on`),
  CONSTRAINT `fk_mtr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mtr_template` FOREIGN KEY (`template_task_id`) REFERENCES `marina_tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Recurring maintenance tasks; occurrences generated lazily when tasks load';
