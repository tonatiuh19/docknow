-- El Cid Mazatlán dynamic per-foot tiered pricing + marina pricing infrastructure.
-- Safe to run multiple times. TiDB: one ADD COLUMN per prepared statement.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

-- 1) Marina pricing columns (one column per ALTER for TiDB compatibility)
SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'pricing_model');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `pricing_model` enum(''flat_slip'',''per_foot_tiered'') NOT NULL DEFAULT ''flat_slip'' COMMENT ''How slip fees are calculated'' AFTER `price_per_day`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'dimension_unit');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `dimension_unit` enum(''feet'',''meters'') NOT NULL DEFAULT ''feet'' COMMENT ''Guest-facing boat dimension unit'' AFTER `pricing_model`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'waive_platform_fee');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `waive_platform_fee` tinyint(1) NOT NULL DEFAULT 0 COMMENT ''When 1, DockNow service fee is $0'' AFTER `dimension_unit`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'tax_rate');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `tax_rate` decimal(5,4) DEFAULT NULL COMMENT ''e.g. 0.1600 for 16% IVA'' AFTER `waive_platform_fee`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'tax_label');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `tax_label` varchar(50) DEFAULT NULL COMMENT ''Display label e.g. IVA'' AFTER `tax_rate`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'slip_selection');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `slip_selection` enum(''guest_required'',''host_assigns'') NOT NULL DEFAULT ''guest_required'' AFTER `tax_label`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'electricity_rate_per_kwh');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `electricity_rate_per_kwh` decimal(8,4) DEFAULT NULL COMMENT ''USD per kWh'' AFTER `slip_selection`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'marinas' AND COLUMN_NAME = 'electricity_billing_mode');
SET @sql := IF(@col = 0, 'ALTER TABLE `marinas` ADD COLUMN `electricity_billing_mode` enum(''none'',''post_stay_manual'',''post_stay_metered'') NOT NULL DEFAULT ''none'' AFTER `electricity_rate_per_kwh`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2) Per-foot tier rate table
CREATE TABLE IF NOT EXISTS `marina_pricing_tiers` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `length_min_ft` decimal(8,2) NOT NULL DEFAULT 0.00,
  `length_max_ft` decimal(8,2) DEFAULT NULL COMMENT 'NULL = no upper bound',
  `duration_min_days` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `duration_max_days` int(10) UNSIGNED DEFAULT NULL COMMENT 'NULL = no upper bound',
  `rate_per_foot_usd` decimal(8,4) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_marina_tiers` (`marina_id`),
  CONSTRAINT `marina_pricing_tiers_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3) Allowed boat types per marina
CREATE TABLE IF NOT EXISTS `marina_allowed_boat_types` (
  `marina_id` int(10) UNSIGNED NOT NULL,
  `boat_type_id` int(10) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`marina_id`, `boat_type_id`),
  KEY `idx_boat_type` (`boat_type_id`),
  CONSTRAINT `marina_allowed_boat_types_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `marina_allowed_boat_types_ibfk_2` FOREIGN KEY (`boat_type_id`) REFERENCES `boat_types` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4) Booking pricing snapshot columns
SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'pricing_model');
SET @sql := IF(@col = 0, 'ALTER TABLE `bookings` ADD COLUMN `pricing_model` varchar(32) DEFAULT NULL COMMENT ''Snapshot at booking time'' AFTER `service_type`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'boat_length_ft_at_booking');
SET @sql := IF(@col = 0, 'ALTER TABLE `bookings` ADD COLUMN `boat_length_ft_at_booking` decimal(8,2) DEFAULT NULL AFTER `pricing_model`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'rate_per_foot_usd');
SET @sql := IF(@col = 0, 'ALTER TABLE `bookings` ADD COLUMN `rate_per_foot_usd` decimal(8,4) DEFAULT NULL AFTER `boat_length_ft_at_booking`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'tax_amount');
SET @sql := IF(@col = 0, 'ALTER TABLE `bookings` ADD COLUMN `tax_amount` decimal(10,2) NOT NULL DEFAULT 0.00 AFTER `rate_per_foot_usd`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'tax_rate');
SET @sql := IF(@col = 0, 'ALTER TABLE `bookings` ADD COLUMN `tax_rate` decimal(5,4) DEFAULT NULL AFTER `tax_amount`', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 5) Post-stay manual charges
CREATE TABLE IF NOT EXISTS `booking_post_stay_charges` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` int(10) UNSIGNED NOT NULL,
  `charge_type` enum('electricity','other') NOT NULL DEFAULT 'other',
  `description` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount_usd` decimal(10,2) NOT NULL,
  `created_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_booking_charges` (`booking_id`),
  CONSTRAINT `booking_post_stay_charges_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_post_stay_charges_ibfk_2` FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6) Seed El Cid pricing config
UPDATE `marinas`
SET
  `pricing_model` = 'per_foot_tiered',
  `dimension_unit` = 'feet',
  `waive_platform_fee` = 1,
  `tax_rate` = 0.1600,
  `tax_label` = 'IVA',
  `slip_selection` = 'host_assigns',
  `electricity_rate_per_kwh` = 0.3500,
  `electricity_billing_mode` = 'post_stay_metered',
  `updated_at` = NOW()
WHERE `id` = @elcid_id;

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
SELECT @elcid_id, 0.00, 59.99, 1, 30, 1.2500
WHERE @elcid_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM `marina_pricing_tiers`
  WHERE `marina_id` = @elcid_id AND `length_max_ft` = 59.99 AND `duration_max_days` = 30
);

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
SELECT @elcid_id, 0.00, 59.99, 31, 90, 0.8500
WHERE @elcid_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM `marina_pricing_tiers`
  WHERE `marina_id` = @elcid_id AND `length_max_ft` = 59.99 AND `duration_min_days` = 31 AND `duration_max_days` = 90
);

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
SELECT @elcid_id, 0.00, 59.99, 91, NULL, 0.7000
WHERE @elcid_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM `marina_pricing_tiers`
  WHERE `marina_id` = @elcid_id AND `length_max_ft` = 59.99 AND `duration_min_days` = 91 AND `duration_max_days` IS NULL
);

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
SELECT @elcid_id, 60.00, NULL, 1, 30, 1.7000
WHERE @elcid_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM `marina_pricing_tiers`
  WHERE `marina_id` = @elcid_id AND `length_min_ft` = 60.00 AND `duration_max_days` = 30
);

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
SELECT @elcid_id, 60.00, NULL, 31, 90, 1.3000
WHERE @elcid_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM `marina_pricing_tiers`
  WHERE `marina_id` = @elcid_id AND `length_min_ft` = 60.00 AND `duration_min_days` = 31 AND `duration_max_days` = 90
);

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
SELECT @elcid_id, 60.00, NULL, 91, NULL, 0.8500
WHERE @elcid_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM `marina_pricing_tiers`
  WHERE `marina_id` = @elcid_id AND `length_min_ft` = 60.00 AND `duration_min_days` = 91 AND `duration_max_days` IS NULL
);

INSERT INTO `marina_allowed_boat_types` (`marina_id`, `boat_type_id`)
SELECT @elcid_id, bt.`id`
FROM `boat_types` bt
WHERE @elcid_id IS NOT NULL
  AND bt.`slug` IN ('sailboat', 'catamaran', 'yacht')
  AND NOT EXISTS (
    SELECT 1 FROM `marina_allowed_boat_types` m
    WHERE m.`marina_id` = @elcid_id AND m.`boat_type_id` = bt.`id`
  );

-- 7) Pre-checkout text fields
SET @elcid_docs_step := (
  SELECT `id` FROM `marina_pre_checkout_steps`
  WHERE `marina_id` = @elcid_id
    AND LOWER(TRIM(`title`)) = 'arrival documents (cabotage)'
  ORDER BY `id` DESC
  LIMIT 1
);

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 12, 'text', 'Captain or owner name', 'captain_owner_name',
  'Full name', 'Nombre del capitán o propietario a bordo.',
  1, NULL, NULL, NULL, NULL, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'captain_owner_name'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 13, 'number', 'People on board', 'people_on_board',
  'e.g. 4', 'Número de personas a bordo.',
  1, NULL, NULL, NULL, NULL, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'people_on_board'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 14, 'text', 'Last port of call', 'last_port_of_call',
  'e.g. La Paz', 'Último puerto del que proceden (texto). Complementa el aviso de salida.',
  1, NULL, NULL, NULL, NULL, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'last_port_of_call'
  );
