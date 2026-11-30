-- Marketing: marina social connections, scheduled posts, media, per-network publish + analytics
-- TiDB / MySQL 8 compatible

CREATE TABLE IF NOT EXISTS `marina_social_connections` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `network` enum('facebook','instagram','x','linkedin','tiktok','youtube') COLLATE utf8mb4_unicode_ci NOT NULL,
  `external_account_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `external_account_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `external_account_avatar_url` text COLLATE utf8mb4_unicode_ci,
  `access_token_enc` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `refresh_token_enc` text COLLATE utf8mb4_unicode_ci,
  `token_expires_at` datetime DEFAULT NULL,
  `scopes` text COLLATE utf8mb4_unicode_ci,
  `status` enum('active','expired','revoked','error') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `last_error` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `connected_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `metadata_json` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_marina_network_account` (`marina_id`,`network`,`external_account_id`),
  KEY `idx_marina_social_marina` (`marina_id`),
  KEY `idx_marina_social_status` (`marina_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='OAuth connections for marina social publishing (tokens encrypted at rest)';

CREATE TABLE IF NOT EXISTS `marketing_posts` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `marina_id` int(10) UNSIGNED NOT NULL,
  `caption` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `link_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('draft','pending_approval','scheduled','publishing','published','failed','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `scheduled_at` datetime DEFAULT NULL,
  `published_at` datetime DEFAULT NULL,
  `created_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `approved_by_host_id` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejection_note` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `last_error` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_marketing_posts_marina` (`marina_id`),
  KEY `idx_marketing_posts_status` (`marina_id`,`status`),
  KEY `idx_marketing_posts_scheduled` (`status`,`scheduled_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Marina marketing posts (draft / approval / schedule / publish)';

CREATE TABLE IF NOT EXISTS `marketing_post_networks` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` int(10) UNSIGNED NOT NULL,
  `network` enum('facebook','instagram','x','linkedin','tiktok','youtube') COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection_id` int(10) UNSIGNED DEFAULT NULL,
  `status` enum('pending','publishing','published','failed','skipped') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `external_post_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `external_post_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `published_at` datetime DEFAULT NULL,
  `last_error` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `impressions` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `reach` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `likes` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `comments` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `shares` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `engagement_json` json DEFAULT NULL,
  `metrics_synced_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_post_network` (`post_id`,`network`),
  KEY `idx_mpn_status` (`status`),
  KEY `idx_mpn_connection` (`connection_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Per-network publish targets and engagement metrics for a marketing post';

CREATE TABLE IF NOT EXISTS `marketing_post_media` (
  `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` int(10) UNSIGNED NOT NULL,
  `media_type` enum('image','video') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'image',
  `cdn_url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cdn_path` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mime_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `file_size_bytes` int(10) UNSIGNED DEFAULT NULL,
  `duration_seconds` int(10) UNSIGNED DEFAULT NULL,
  `width` int(10) UNSIGNED DEFAULT NULL,
  `height` int(10) UNSIGNED DEFAULT NULL,
  `sort_order` int(10) UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mpm_post` (`post_id`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='CDN-backed images/videos attached to marketing posts';
