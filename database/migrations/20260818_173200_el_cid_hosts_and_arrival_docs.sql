-- Marina El Cid Mazatlán: host admins + cabotage arrival documents.
-- Source: Marina El Cid Mazatlán staff/rates/documentation PDF (2026).
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

-- ── 1) Host admin accounts (email OTP login; no password column) ─────────────

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @elcid_id, 'manager', 'rmedrano@elcid.com.mx', 'Raisa Medrano Zamudio',
       '+52', 'MX', 'Marina El Cid Mazatlán', 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'rmedrano@elcid.com.mx');

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @elcid_id, 'manager', 'mguerena@elcid.com.mx', 'Marcela Guereña',
       '+52', 'MX', 'Marina El Cid Mazatlán', 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'mguerena@elcid.com.mx');

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @elcid_id, 'manager', 'rreyes@elcid.com.mx', 'Rocio Reyes',
       '+52', 'MX', 'Marina El Cid Mazatlán', 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'rreyes@elcid.com.mx');

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @elcid_id, 'manager', 'gcevallos@elcid.com.mx', 'Geronimo Cevallos',
       '+52', 'MX', 'Marina El Cid Mazatlán', 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'gcevallos@elcid.com.mx');

INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`)
SELECT h.`id`, @elcid_id, 'manager'
FROM `hosts` h
WHERE @elcid_id IS NOT NULL
  AND h.`email` IN (
    'rmedrano@elcid.com.mx',
    'mguerena@elcid.com.mx',
    'rreyes@elcid.com.mx',
    'gcevallos@elcid.com.mx'
  )
  AND h.`is_active` = 1
  AND NOT EXISTS (
    SELECT 1
    FROM `marina_hosts` mh
    WHERE mh.`host_id` = h.`id` AND mh.`marina_id` = @elcid_id
  );

-- ── 2) 2026 published rate notes (tax extra; electricity extra) ──────────────

UPDATE `marina_service_type_pricing`
SET
  `description` = '2026 transient rates, USD per foot per day, tax not included. 1–30 days: $1.25/ft up to 59 ft, $1.70/ft at 60 ft+. 31–90 days: $0.85/ft up to 59 ft, $1.30/ft at 60 ft+. 91+ days: $0.70/ft up to 59 ft, $0.85/ft at 60 ft+. Electricity extra (30/50/100A): $0.35/kWh; minimum $15 (0–15 days) or $25 (16–30 days). Included: potable water, showers, cable TV, laundry access, beach club, hotel facilities, 24h security, 1 parking space.',
  `updated_at` = NOW()
WHERE `marina_id` = @elcid_id AND `service_type` = 'slip';

-- ── 3) Cabotage arrival documents (pre-checkout) ─────────────────────────────
-- FMM Concierge stays step_order 1. These docs are required before arrival.

INSERT INTO `marina_pre_checkout_steps` (
  `marina_id`, `step_order`, `title`, `description`,
  `is_required`, `is_active`, `created_at`, `updated_at`
)
SELECT
  @elcid_id,
  2,
  'Arrival documents (cabotage)',
  'Required Marina El Cid Mazatlán arrival paperwork for coastal traffic. Choose your vessel flag, then upload insurance and last-port departure notice. Add the remaining Mexican-flag or foreign-flag documents that apply.',
  1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pre_checkout_steps` s
    WHERE s.`marina_id` = @elcid_id
      AND LOWER(TRIM(s.`title`)) = 'arrival documents (cabotage)'
  );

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
SELECT @elcid_docs_step, 1, 'select', 'Vessel flag', 'vessel_flag',
  'Select vessel registry',
  'Mexican-flagged vessels (embarcaciones nacionales) and foreign-flagged vessels (embarcaciones extranjeras) have different required documents.',
  1, JSON_ARRAY('Mexican-flagged (nacional)', 'Foreign-flagged (extranjera)'),
  NULL, NULL, NULL, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'vessel_flag'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 2, 'file', 'Civil liability insurance', 'civil_liability_insurance',
  NULL, 'Seguro de responsabilidad civil. Required for all arrivals. PDF or image, max 12MB.',
  1, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'civil_liability_insurance'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 3, 'file', 'Last port departure notice', 'last_port_departure_notice',
  NULL, 'Aviso de salida del último puerto. Required for all arrivals.',
  1, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'last_port_departure_notice'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 4, 'file', 'Mexican registration certificate', 'mexican_registration_certificate',
  NULL, 'Certificado de matrícula. Required for Mexican-flagged vessels.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'mexican_registration_certificate'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 5, 'file', 'Mexican maritime safety certificate', 'mexican_maritime_safety_certificate',
  NULL, 'Certificado de seguridad marítima. Required for Mexican-flagged vessels.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'mexican_maritime_safety_certificate'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 6, 'file', 'Title or purchase invoice', 'mexican_title_or_invoice',
  NULL, 'Factura o título de propiedad. Required for Mexican-flagged vessels.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'mexican_title_or_invoice'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 7, 'file', 'Definitive import pedimento', 'mexican_definitive_import_pedimento',
  NULL, 'Pedimento de importación definitiva. Upload if it applies to a Mexican-flagged vessel.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'mexican_definitive_import_pedimento'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 8, 'file', 'Owner identification', 'mexican_owner_identification',
  NULL, 'Identificación del propietario. Required for Mexican-flagged vessels.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'mexican_owner_identification'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 9, 'file', 'Foreign registration or documentation', 'foreign_registration_certificate',
  NULL, 'Certificado de registro o documentación. Required for foreign-flagged vessels.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'foreign_registration_certificate'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 10, 'file', 'Temporary import permit', 'foreign_temporary_import',
  NULL, 'Importación temporal. Required for foreign-flagged vessels.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'foreign_temporary_import'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT @elcid_docs_step, 11, 'multiple_files', 'Captain and crew passports and visas', 'captain_crew_passports_visas',
  NULL, 'Pasaportes y visas de capitán y tripulantes. Required for foreign-flagged vessels. Upload one file per person if needed.',
  0, NULL, 'pdf,jpg,jpeg,png', 12, 12, NOW(), NOW()
WHERE @elcid_docs_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @elcid_docs_step AND f.`field_name` = 'captain_crew_passports_visas'
  );

-- Verify
SELECT h.id, h.email, h.full_name, mh.role, m.slug
FROM hosts h
INNER JOIN marina_hosts mh ON mh.host_id = h.id
INNER JOIN marinas m ON m.id = mh.marina_id
WHERE m.slug = 'marina-el-cid-mazatlan'
ORDER BY h.email;

SELECT s.id, s.step_order, s.title, s.is_required, COUNT(f.id) AS field_count
FROM marina_pre_checkout_steps s
LEFT JOIN pre_checkout_step_fields f ON f.step_id = s.id
WHERE s.marina_id = @elcid_id
GROUP BY s.id, s.step_order, s.title, s.is_required
ORDER BY s.step_order, s.id;
