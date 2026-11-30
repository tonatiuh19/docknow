-- FMM Concierge: Mexico marina pre-checkout + session tables
-- Idempotent — safe to run multiple times.

-- ── Mexico marina FMM pre-checkout steps ──────────────────────────

-- Cabo San Lucas
SET @mx_cabo_id := (SELECT id FROM marinas WHERE slug = 'igy-marina-cabo-san-lucas' LIMIT 1);

INSERT INTO marina_pre_checkout_steps (
  marina_id, step_order, title, description, is_required, is_active,
  external_validation, created_at, updated_at
)
SELECT @mx_cabo_id, 1,
  'Mexico FMM Concierge',
  'Complete crew details, generate your INM manifest, and upload payment receipt and INM authorization before arrival.',
  1, 1, '{"mode":"fmm_concierge"}', NOW(), NOW()
WHERE @mx_cabo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM marina_pre_checkout_steps s
    WHERE s.marina_id = @mx_cabo_id AND LOWER(TRIM(s.title)) = 'mexico fmm concierge'
  );

SET @mx_cabo_fmm_step := (
  SELECT id FROM marina_pre_checkout_steps
  WHERE marina_id = @mx_cabo_id AND LOWER(TRIM(title)) = 'mexico fmm concierge'
  ORDER BY id DESC LIMIT 1
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_cabo_fmm_step, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt',
  'Upload your Banjercito payment receipt (PDF or image, max 12MB).', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_cabo_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_cabo_fmm_step AND f.field_name = 'banjercito_receipt'
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_cabo_fmm_step, 2, 'file', 'INM authorization email', 'inm_authorization',
  'Upload the authorization email from INM (PDF or image, max 12MB).', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_cabo_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_cabo_fmm_step AND f.field_name = 'inm_authorization'
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_cabo_fmm_step, 3, 'file', 'FMM document (optional)', 'fmm_input_file',
  'Upload stamped FMM after port of entry if available.', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_cabo_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_cabo_fmm_step AND f.field_name = 'fmm_input_file'
);

-- Marina Vallarta
SET @mx_vallarta_id := (SELECT id FROM marinas WHERE slug = 'marina-vallarta' LIMIT 1);

INSERT INTO marina_pre_checkout_steps (
  marina_id, step_order, title, description, is_required, is_active,
  external_validation, created_at, updated_at
)
SELECT @mx_vallarta_id, 1,
  'Mexico FMM Concierge',
  'Complete crew details, generate your INM manifest, and upload payment receipt and INM authorization before arrival.',
  1, 1, '{"mode":"fmm_concierge"}', NOW(), NOW()
WHERE @mx_vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM marina_pre_checkout_steps s
    WHERE s.marina_id = @mx_vallarta_id AND LOWER(TRIM(s.title)) = 'mexico fmm concierge'
  );

SET @mx_vallarta_fmm_step := (
  SELECT id FROM marina_pre_checkout_steps
  WHERE marina_id = @mx_vallarta_id AND LOWER(TRIM(title)) = 'mexico fmm concierge'
  ORDER BY id DESC LIMIT 1
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_vallarta_fmm_step, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt',
  'Upload your Banjercito payment receipt (PDF or image, max 12MB).', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_vallarta_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_vallarta_fmm_step AND f.field_name = 'banjercito_receipt'
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_vallarta_fmm_step, 2, 'file', 'INM authorization email', 'inm_authorization',
  'Upload the authorization email from INM (PDF or image, max 12MB).', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_vallarta_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_vallarta_fmm_step AND f.field_name = 'inm_authorization'
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_vallarta_fmm_step, 3, 'file', 'FMM document (optional)', 'fmm_input_file',
  'Upload stamped FMM after port of entry if available.', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_vallarta_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_vallarta_fmm_step AND f.field_name = 'fmm_input_file'
);

-- Mazatlán
SET @mx_maz_id := (SELECT id FROM marinas WHERE slug = 'marina-el-cid-mazatlan' LIMIT 1);

INSERT INTO marina_pre_checkout_steps (
  marina_id, step_order, title, description, is_required, is_active,
  external_validation, created_at, updated_at
)
SELECT @mx_maz_id, 1,
  'Mexico FMM Concierge',
  'Complete crew details, generate your INM manifest, and upload payment receipt and INM authorization before arrival.',
  1, 1, '{"mode":"fmm_concierge"}', NOW(), NOW()
WHERE @mx_maz_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM marina_pre_checkout_steps s
    WHERE s.marina_id = @mx_maz_id AND LOWER(TRIM(s.title)) = 'mexico fmm concierge'
  );

SET @mx_maz_fmm_step := (
  SELECT id FROM marina_pre_checkout_steps
  WHERE marina_id = @mx_maz_id AND LOWER(TRIM(title)) = 'mexico fmm concierge'
  ORDER BY id DESC LIMIT 1
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_maz_fmm_step, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt',
  'Upload your Banjercito payment receipt (PDF or image, max 12MB).', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_maz_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_maz_fmm_step AND f.field_name = 'banjercito_receipt'
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_maz_fmm_step, 2, 'file', 'INM authorization email', 'inm_authorization',
  'Upload the authorization email from INM (PDF or image, max 12MB).', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_maz_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_maz_fmm_step AND f.field_name = 'inm_authorization'
);

INSERT INTO pre_checkout_step_fields (
  step_id, field_order, field_type, field_label, field_name, help_text,
  is_required, file_types_allowed, max_file_size_mb, max_files, created_at, updated_at
)
SELECT @mx_maz_fmm_step, 3, 'file', 'FMM document (optional)', 'fmm_input_file',
  'Upload stamped FMM after port of entry if available.', 0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @mx_maz_fmm_step IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM pre_checkout_step_fields f WHERE f.step_id = @mx_maz_fmm_step AND f.field_name = 'fmm_input_file'
);

-- ── FMM concierge session tables ──────────────────────────────────

CREATE TABLE IF NOT EXISTS `fmm_concierge_sessions` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` int UNSIGNED DEFAULT NULL,
  `user_id` int UNSIGNED NOT NULL,
  `marina_id` int UNSIGNED NOT NULL,
  `status` enum('draft','payment_pending','manifest_ready','submitted','authorized','fmm_ready','expired') NOT NULL DEFAULT 'draft',
  `port_of_entry_code` varchar(16) DEFAULT NULL,
  `inm_port_email` varchar(255) DEFAULT NULL,
  `vessel_name` varchar(255) DEFAULT NULL,
  `vessel_registration` varchar(128) DEFAULT NULL,
  `arrival_date` date DEFAULT NULL,
  `crew_count` tinyint UNSIGNED NOT NULL DEFAULT 0,
  `manifest_file_url` text,
  `banjercito_receipt_url` text,
  `inm_authorization_url` text,
  `fmm_document_url` text,
  `concierge_tier` enum('self_serve','smart_verify','agent') NOT NULL DEFAULT 'self_serve',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_fmm_session_booking` (`booking_id`),
  KEY `idx_fmm_session_user_marina` (`user_id`, `marina_id`),
  CONSTRAINT `fk_fmm_session_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_fmm_session_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fmm_session_marina` FOREIGN KEY (`marina_id`) REFERENCES `marinas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `fmm_crew_members` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_id` int UNSIGNED NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `nationality` varchar(64) NOT NULL,
  `passport_number` varchar(64) NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `role` enum('captain','crew','passenger') NOT NULL DEFAULT 'passenger',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_fmm_crew_session` (`session_id`),
  CONSTRAINT `fk_fmm_crew_session` FOREIGN KEY (`session_id`) REFERENCES `fmm_concierge_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
