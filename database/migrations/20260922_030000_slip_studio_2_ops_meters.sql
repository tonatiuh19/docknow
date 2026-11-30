-- Slip Studio 2.0: insurance expiry, slip add-ons catalog, devices, meter readings
-- TiDB Cloud Serverless / MySQL 8 compatible

-- boats.insurance_expires_on
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'boats'
    AND COLUMN_NAME = 'insurance_expires_on'
);
SET @sql := IF(
  @col = 0,
  'ALTER TABLE `boats` ADD COLUMN `insurance_expires_on` date DEFAULT NULL COMMENT ''Policy expiration date for ops alerts'' AFTER `insurance_policy_number`',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- guest_step_uploads.expires_at (optional doc expiry)
SET @col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'guest_step_uploads'
    AND COLUMN_NAME = 'expires_at'
);
SET @sql := IF(
  @col = 0,
  'ALTER TABLE `guest_step_uploads` ADD COLUMN `expires_at` date DEFAULT NULL COMMENT ''Optional document expiry for host alerts'' AFTER `review_status`',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Marina-scoped add-on catalog (hardware + billable services)
CREATE TABLE IF NOT EXISTS `marina_slip_addon_catalog` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `public_id` CHAR(36) NOT NULL,
  `addon_key` VARCHAR(64) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `category` ENUM('energy_meter','hardware','service') NOT NULL DEFAULT 'service',
  `unit_label` VARCHAR(32) DEFAULT NULL COMMENT 'e.g. kWh, each',
  `default_unit_price_usd` DECIMAL(10,4) DEFAULT NULL,
  `is_billable` TINYINT(1) NOT NULL DEFAULT 1,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_msac_public` (`public_id`),
  UNIQUE KEY `uq_msac_marina_key` (`marina_id`, `addon_key`),
  KEY `idx_msac_marina_active` (`marina_id`, `is_active`),
  CONSTRAINT `fk_msac_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Device / service instance attached to a slip
CREATE TABLE IF NOT EXISTS `marina_slip_devices` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `slip_id` INT UNSIGNED NOT NULL,
  `catalog_id` INT UNSIGNED DEFAULT NULL,
  `public_id` CHAR(36) NOT NULL,
  `device_type` ENUM('energy_meter','hardware','service') NOT NULL DEFAULT 'energy_meter',
  `label` VARCHAR(200) NOT NULL,
  `external_device_id` VARCHAR(190) DEFAULT NULL COMMENT 'Vendor / IoT device id',
  `adapter_type` ENUM('simulated','manual','webhook','mqtt','modbus','shelly','custom') NOT NULL DEFAULT 'simulated',
  `status` ENUM('online','offline','unknown','error') NOT NULL DEFAULT 'unknown',
  `meta_json` JSON DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_msd_public` (`public_id`),
  KEY `idx_msd_marina_slip` (`marina_id`, `slip_id`),
  KEY `idx_msd_external` (`external_device_id`),
  CONSTRAINT `fk_msd_marina`
    FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msd_slip`
    FOREIGN KEY (`slip_id`) REFERENCES `slips` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msd_catalog`
    FOREIGN KEY (`catalog_id`) REFERENCES `marina_slip_addon_catalog` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Meter / usage readings (simulated or IoT)
CREATE TABLE IF NOT EXISTS `marina_slip_meter_readings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `reading_kwh` DECIMAL(12,4) NOT NULL,
  `delta_kwh` DECIMAL(12,4) DEFAULT NULL,
  `source` ENUM('simulated','manual','webhook','iot') NOT NULL DEFAULT 'manual',
  `recorded_at` DATETIME NOT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msmr_device_time` (`device_id`, `recorded_at`),
  KEY `idx_msmr_booking` (`booking_id`),
  CONSTRAINT `fk_msmr_device`
    FOREIGN KEY (`device_id`) REFERENCES `marina_slip_devices` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_msmr_booking`
    FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_msmr_host`
    FOREIGN KEY (`created_by_host_id`) REFERENCES `hosts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed energy-meter catalog rows for marinas that already have electricity billing enabled
INSERT INTO `marina_slip_addon_catalog`
  (`marina_id`, `public_id`, `addon_key`, `name`, `description`, `category`, `unit_label`, `default_unit_price_usd`, `is_billable`, `is_active`)
SELECT
  m.id,
  UUID(),
  'energy_meter',
  'Shore power meter',
  'Per-slip electricity metering for post-stay billing',
  'energy_meter',
  'kWh',
  m.electricity_rate_per_kwh,
  1,
  1
FROM `marinas` m
WHERE m.electricity_billing_mode IN ('post_stay_manual', 'post_stay_metered')
  AND NOT EXISTS (
    SELECT 1 FROM `marina_slip_addon_catalog` c
    WHERE c.marina_id = m.id AND c.addon_key = 'energy_meter'
  );
