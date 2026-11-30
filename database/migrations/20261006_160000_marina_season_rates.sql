-- Seasonal % adjustments for marina berth/quote pricing (recurring month-day windows).
-- percent_adjustment: 25 = +25%, -10 = -10%. Applied to flat slip rates and per-foot tier rates.

CREATE TABLE IF NOT EXISTS `marina_season_rates` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_month` tinyint(3) UNSIGNED NOT NULL COMMENT '1-12',
  `start_day` tinyint(3) UNSIGNED NOT NULL COMMENT '1-31',
  `end_month` tinyint(3) UNSIGNED NOT NULL COMMENT '1-12',
  `end_day` tinyint(3) UNSIGNED NOT NULL COMMENT '1-31',
  `percent_adjustment` decimal(6,2) NOT NULL COMMENT 'e.g. 25.00 = +25%, -10 = -10%',
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_marina_season_rates_marina` (`marina_id`),
  CONSTRAINT `marina_season_rates_ibfk_1` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
