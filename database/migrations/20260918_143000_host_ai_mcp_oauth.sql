-- DockNow Host AI / MCP OAuth (per-host Cursor / Claude Desktop consent)
-- TiDB Cloud Serverless (MySQL 8.0 compatible)
-- Adapted from Optimum mcp_oauth_* with host_id instead of admin_id

CREATE TABLE IF NOT EXISTS `mcp_oauth_clients` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_id` VARCHAR(128) NOT NULL,
  `client_secret_hash` VARCHAR(255) DEFAULT NULL COMMENT 'NULL = public client (PKCE)',
  `client_name` VARCHAR(255) DEFAULT NULL,
  `redirect_uris_json` JSON NOT NULL,
  `grant_types_json` JSON DEFAULT NULL,
  `token_endpoint_auth_method` VARCHAR(64) NOT NULL DEFAULT 'none',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mcp_oauth_clients_client_id` (`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `mcp_oauth_codes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code_hash` VARCHAR(64) NOT NULL,
  `client_id` VARCHAR(128) NOT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `redirect_uri` VARCHAR(1000) NOT NULL,
  `code_challenge` VARCHAR(128) NOT NULL,
  `code_challenge_method` VARCHAR(16) NOT NULL DEFAULT 'S256',
  `scopes` VARCHAR(255) NOT NULL DEFAULT 'host_ai.read',
  `resource` VARCHAR(500) DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `consumed_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mcp_oauth_codes_hash` (`code_hash`),
  KEY `idx_mcp_oauth_codes_host` (`host_id`),
  KEY `idx_mcp_oauth_codes_expires` (`expires_at`),
  CONSTRAINT `fk_mcp_oauth_codes_host` FOREIGN KEY (`host_id`) REFERENCES `hosts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `mcp_oauth_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `access_token_hash` VARCHAR(64) NOT NULL,
  `refresh_token_hash` VARCHAR(64) DEFAULT NULL,
  `client_id` VARCHAR(128) NOT NULL,
  `client_name` VARCHAR(255) DEFAULT NULL,
  `host_id` INT UNSIGNED NOT NULL,
  `scopes` VARCHAR(255) NOT NULL DEFAULT 'host_ai.read',
  `resource` VARCHAR(500) DEFAULT NULL,
  `access_expires_at` DATETIME NOT NULL,
  `refresh_expires_at` DATETIME DEFAULT NULL,
  `revoked_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_used_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mcp_oauth_tokens_access` (`access_token_hash`),
  UNIQUE KEY `uk_mcp_oauth_tokens_refresh` (`refresh_token_hash`),
  KEY `idx_mcp_oauth_tokens_host` (`host_id`),
  KEY `idx_mcp_oauth_tokens_revoked` (`revoked_at`),
  CONSTRAINT `fk_mcp_oauth_tokens_host` FOREIGN KEY (`host_id`) REFERENCES `hosts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `host_ai_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `host_id` INT UNSIGNED NOT NULL,
  `question` TEXT NOT NULL,
  `context_json` JSON DEFAULT NULL,
  `tools_json` JSON DEFAULT NULL,
  `reply_excerpt` VARCHAR(500) DEFAULT NULL,
  `model` VARCHAR(100) DEFAULT NULL,
  `input_tokens` INT UNSIGNED DEFAULT NULL,
  `output_tokens` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('success', 'failure', 'rate_limited', 'disabled') NOT NULL DEFAULT 'success',
  `error_message` VARCHAR(500) DEFAULT NULL,
  `duration_ms` INT UNSIGNED DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_host_ai_audit_host_created` (`host_id`, `created_at`),
  KEY `idx_host_ai_audit_status_created` (`status`, `created_at`),
  CONSTRAINT `fk_host_ai_audit_host`
    FOREIGN KEY (`host_id`) REFERENCES `hosts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
