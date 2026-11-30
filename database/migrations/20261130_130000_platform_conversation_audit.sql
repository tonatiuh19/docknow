-- Audit trail for DockNow staff (hosts.is_platform_admin) access to marina conversations.
-- TiDB Cloud Serverless / MySQL 8 compatible. Additive only.

CREATE TABLE IF NOT EXISTS `platform_conversation_audit` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `host_id` INT UNSIGNED NOT NULL COMMENT 'Platform admin (hosts.id)',
  `conversation_id` INT UNSIGNED NOT NULL,
  `action` ENUM('view','message','note','report_update') NOT NULL,
  `detail` VARCHAR(255) DEFAULT NULL COMMENT 'message id, or report id + new status',
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pca_conv` (`conversation_id`, `created_at`),
  KEY `idx_pca_host` (`host_id`, `created_at`),
  CONSTRAINT `fk_pca_conv` FOREIGN KEY (`conversation_id`) REFERENCES `marina_conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Who on the DockNow team viewed or posted in which conversation';
