-- Marina hospitality & retail (TiDB Cloud Serverless / MySQL 8 compatible).
-- Additive only (host back-office; no public API changes).
--   Outlets (restaurant, bar, shop, fuel, front desk), inventory + stock movements,
--   menus (categories + items), POS sales (pay now / charge to stay / invoice),
--   hotel room types, rooms and room bookings.

CREATE TABLE IF NOT EXISTS `marina_outlets` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `kind` ENUM('restaurant','bar','cafe','shop','fuel','front_desk','other') NOT NULL DEFAULT 'restaurant',
  `description` TEXT DEFAULT NULL,
  `opening_hours` VARCHAR(255) DEFAULT NULL,
  `photo_url` VARCHAR(1024) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mo_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mo_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Points of sale inside a marina: restaurant, bar, chandlery, fuel dock, hotel desk';

CREATE TABLE IF NOT EXISTS `marina_inventory_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `outlet_id` INT UNSIGNED DEFAULT NULL COMMENT 'Default outlet / storage location',
  `sku` VARCHAR(64) DEFAULT NULL,
  `barcode` VARCHAR(64) DEFAULT NULL,
  `name` VARCHAR(200) NOT NULL,
  `category` VARCHAR(80) DEFAULT NULL,
  `unit_label` VARCHAR(32) DEFAULT NULL COMMENT 'each, L, kg, bottle…',
  `sale_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `cost_price` DECIMAL(12,2) DEFAULT NULL,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `track_stock` TINYINT(1) NOT NULL DEFAULT 1,
  `stock_qty` DECIMAL(14,3) NOT NULL DEFAULT 0.000,
  `low_stock_threshold` DECIMAL(14,3) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mii_sku` (`marina_id`, `sku`),
  KEY `idx_mii_marina` (`marina_id`, `is_active`, `category`),
  CONSTRAINT `fk_minv_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_minv_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Products and stock (chandlery, bar, fuel, kitchen supplies)';

CREATE TABLE IF NOT EXISTS `marina_inventory_movements` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `item_id` INT UNSIGNED NOT NULL,
  `qty_delta` DECIMAL(14,3) NOT NULL,
  `reason` ENUM('purchase','sale','adjustment','waste','return','count') NOT NULL,
  `unit_cost` DECIMAL(12,2) DEFAULT NULL,
  `reference` VARCHAR(120) DEFAULT NULL,
  `pos_sale_id` INT UNSIGNED DEFAULT NULL,
  `stock_after` DECIMAL(14,3) NOT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mim_item` (`item_id`, `created_at`),
  CONSTRAINT `fk_mim_item` FOREIGN KEY (`item_id`) REFERENCES `marina_inventory_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Stock ledger; stock_qty on the item is the running balance';

CREATE TABLE IF NOT EXISTS `marina_menu_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `outlet_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mmc_outlet` (`outlet_id`, `sort_order`),
  CONSTRAINT `fk_mmc_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_menu_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `outlet_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED DEFAULT NULL,
  `name` VARCHAR(160) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `allergens_json` JSON DEFAULT NULL COMMENT '["gluten","dairy",...]',
  `tags_json` JSON DEFAULT NULL COMMENT '["vegan","spicy",...]',
  `photo_url` VARCHAR(1024) DEFAULT NULL,
  `inventory_item_id` INT UNSIGNED DEFAULT NULL COMMENT 'Deduct 1 unit per sale (e.g. bottled drinks)',
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mmi_outlet` (`outlet_id`, `category_id`, `sort_order`),
  CONSTRAINT `fk_mmi_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mmi_category` FOREIGN KEY (`category_id`) REFERENCES `marina_menu_categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mmi_inventory` FOREIGN KEY (`inventory_item_id`) REFERENCES `marina_inventory_items` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_pos_sales` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `outlet_id` INT UNSIGNED DEFAULT NULL,
  `sale_number` VARCHAR(32) NOT NULL,
  `settlement` ENUM('paid','charged_to_stay','invoiced') NOT NULL DEFAULT 'paid',
  `status` ENUM('completed','void') NOT NULL DEFAULT 'completed',
  `payment_method` ENUM('cash','card','transfer','other') DEFAULT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `booking_id` INT UNSIGNED DEFAULT NULL,
  `invoice_id` INT UNSIGNED DEFAULT NULL,
  `post_stay_charge_id` INT UNSIGNED DEFAULT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `note` VARCHAR(500) DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `voided_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mps_public` (`public_id`),
  UNIQUE KEY `uq_mps_number` (`marina_id`, `sale_number`),
  KEY `idx_mps_marina_date` (`marina_id`, `created_at`),
  CONSTRAINT `fk_mps_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mps_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `marina_outlets` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mps_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mps_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Point-of-sale tickets: paid now, charged to a berth stay, or invoiced';

CREATE TABLE IF NOT EXISTS `marina_pos_sale_lines` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sale_id` INT UNSIGNED NOT NULL,
  `source` ENUM('inventory','menu','custom') NOT NULL DEFAULT 'custom',
  `inventory_item_id` INT UNSIGNED DEFAULT NULL,
  `menu_item_id` INT UNSIGNED DEFAULT NULL,
  `description` VARCHAR(255) NOT NULL,
  `quantity` DECIMAL(12,3) NOT NULL DEFAULT 1.000,
  `unit_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `line_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `idx_mpsl_sale` (`sale_id`),
  CONSTRAINT `fk_mpsl_sale` FOREIGN KEY (`sale_id`) REFERENCES `marina_pos_sales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_room_types` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `capacity` SMALLINT UNSIGNED NOT NULL DEFAULT 2,
  `base_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'Per night',
  `tax_rate` DECIMAL(6,4) NOT NULL DEFAULT 0.0000,
  `amenities_json` JSON DEFAULT NULL,
  `photo_url` VARCHAR(1024) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mrt_marina` (`marina_id`, `is_active`),
  CONSTRAINT `fk_mrt_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_rooms` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` INT UNSIGNED NOT NULL,
  `room_type_id` INT UNSIGNED NOT NULL,
  `room_number` VARCHAR(32) NOT NULL,
  `floor` VARCHAR(16) DEFAULT NULL,
  `status` ENUM('available','out_of_service') NOT NULL DEFAULT 'available',
  `housekeeping` ENUM('clean','dirty','inspected') NOT NULL DEFAULT 'clean',
  `notes` VARCHAR(500) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mr_number` (`marina_id`, `room_number`),
  CONSTRAINT `fk_mr_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mr_type` FOREIGN KEY (`room_type_id`) REFERENCES `marina_room_types` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marina_room_bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` CHAR(36) NOT NULL,
  `marina_id` INT UNSIGNED NOT NULL,
  `room_id` INT UNSIGNED NOT NULL,
  `booking_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `berth_booking_id` INT UNSIGNED DEFAULT NULL COMMENT 'Optional link to the guest''s berth stay',
  `check_in` DATE NOT NULL,
  `check_out` DATE NOT NULL,
  `guests` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `nightly_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('reserved','checked_in','checked_out','cancelled','no_show') NOT NULL DEFAULT 'reserved',
  `notes` VARCHAR(1000) DEFAULT NULL,
  `invoice_id` INT UNSIGNED DEFAULT NULL,
  `created_by_host_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mrb_public` (`public_id`),
  UNIQUE KEY `uq_mrb_number` (`marina_id`, `booking_number`),
  KEY `idx_mrb_room_dates` (`room_id`, `check_in`, `check_out`),
  CONSTRAINT `fk_mrb_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mrb_room` FOREIGN KEY (`room_id`) REFERENCES `marina_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mrb_berth_booking` FOREIGN KEY (`berth_booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mrb_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `marina_invoices` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina-hotel room reservations (host-created)';
