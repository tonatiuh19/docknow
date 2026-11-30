-- Upgrade existing marina-vallarta into a full bookable demo marina for alex@docknow.com.
-- Pricing/amenities mirrored from marina-el-cid-mazatlan; slips are MV-A01.. style (not El Cid clones).
-- Lean demo bookings + FMM sessions + guest_step_submissions.
-- Photos: https://www.docknow.com/marinas/marina-vallarta/
-- Safe to run multiple times (NOT EXISTS / UPDATE).

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

SET @vallarta_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-vallarta' LIMIT 1
);

SET @alex_host_id := (
  SELECT `id` FROM `hosts` WHERE LOWER(`email`) = 'alex@docknow.com' AND `is_active` = 1 LIMIT 1
);

-- Ensure alex host row exists; do NOT overwrite hosts.marina_id if already set (e.g. El Coral)
INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @vallarta_id, 'manager', 'alex@docknow.com', 'Alex Gomez',
       '+1', 'US', 'DockNow', 1, 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE LOWER(h.`email`) = 'alex@docknow.com');

SET @alex_host_id := (
  SELECT `id` FROM `hosts` WHERE LOWER(`email`) = 'alex@docknow.com' AND `is_active` = 1 LIMIT 1
);

SET @boat_type_id := (
  SELECT COALESCE(
    (SELECT `id` FROM `boat_types` WHERE `id` = 1 LIMIT 1),
    (SELECT `id` FROM `boat_types` ORDER BY `id` ASC LIMIT 1)
  )
);

-- ── 1) Marina listing facts + bookable flags ─────────────────────────────────

UPDATE `marinas`
SET
  `name` = 'Marina Vallarta',
  `description` = 'Full-service BVG marina in Puerto Vallarta with about 354 slips accommodating vessels up to approximately 160 ft. Three minutes from the airport, with fuel at the channel entrance, pump-out, WiFi, shore power, and 24/7 security. Restaurants and hotels nearby. Harbor Master Lic. Pablo Fernández G. VHF 16/18.',
  `city` = 'Puerto Vallarta',
  `state` = 'Jalisco',
  `country` = 'Mexico',
  `address` = 'Paseo de la Marina S/N Interior #3, Col. Marina Vallarta',
  `postal_code` = '48335',
  `latitude` = 20.65438300,
  `longitude` = -105.24554700,
  `contact_name` = 'Lic. Pablo Fernández G.',
  `contact_email` = 'info@marina-vallarta.com.mx',
  `contact_phone` = '+52 322 221 0275',
  `website_url` = 'https://www.marina-vallarta.com.mx',
  `cover_image_url` = 'https://www.docknow.com/marinas/marina-vallarta/cover.jpg',
  `gallery_image_urls` = JSON_ARRAY(
    'https://www.docknow.com/marinas/marina-vallarta/channel.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/harbor-master.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/entrance.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/grounds.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/docks.jpg'
  ),
  `max_boat_length_meters` = 48.80,
  `max_boat_draft_meters` = 4.00,
  `is_directory_only` = 0,
  `is_active` = 1,
  `is_featured` = 1,
  `updated_at` = NOW()
WHERE `id` = @vallarta_id;

-- Pricing config from El Cid (per_foot_tiered, tax, host_assigns, electricity)
UPDATE `marinas` dest
INNER JOIN `marinas` src ON src.`id` = @elcid_id
SET
  dest.`pricing_model` = src.`pricing_model`,
  dest.`dimension_unit` = src.`dimension_unit`,
  dest.`waive_platform_fee` = src.`waive_platform_fee`,
  dest.`tax_rate` = src.`tax_rate`,
  dest.`tax_label` = src.`tax_label`,
  dest.`slip_selection` = src.`slip_selection`,
  dest.`electricity_rate_per_kwh` = src.`electricity_rate_per_kwh`,
  dest.`electricity_billing_mode` = src.`electricity_billing_mode`,
  dest.`price_per_day` = src.`price_per_day`,
  dest.`business_type_id` = COALESCE(dest.`business_type_id`, src.`business_type_id`),
  dest.`updated_at` = NOW()
WHERE dest.`id` = @vallarta_id
  AND @elcid_id IS NOT NULL;

UPDATE `marinas`
SET
  `host_id` = @alex_host_id,
  `updated_at` = NOW()
WHERE `id` = @vallarta_id
  AND @alex_host_id IS NOT NULL;

-- ── 2) Features / amenities / seabed / points ────────────────────────────────

INSERT INTO `marina_features` (
  `marina_id`, `has_fuel_dock`, `has_pump_out`, `has_haul_out`,
  `has_boat_ramp`, `has_dry_storage`, `has_live_aboard`,
  `max_haul_out_weight_tons`, `accepts_transients`, `accepts_megayachts`
)
SELECT
  @vallarta_id, 1, 1, 0, 1, 1, 1, NULL, 1, 1
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_features` x WHERE x.`marina_id` = @vallarta_id
  );

UPDATE `marina_features`
SET
  `has_fuel_dock` = 1,
  `has_pump_out` = 1,
  `has_boat_ramp` = 1,
  `has_dry_storage` = 1,
  `has_live_aboard` = 1,
  `accepts_transients` = 1,
  `accepts_megayachts` = 1,
  `updated_at` = NOW()
WHERE `marina_id` = @vallarta_id;

INSERT INTO `marina_amenities` (`marina_id`, `amenity_id`)
SELECT @vallarta_id, ma.`amenity_id`
FROM `marina_amenities` ma
WHERE ma.`marina_id` = @elcid_id
  AND @vallarta_id IS NOT NULL
  AND @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_amenities` x
    WHERE x.`marina_id` = @vallarta_id AND x.`amenity_id` = ma.`amenity_id`
  );

INSERT INTO `seabeds` (
  `marina_id`, `anchorage_id`, `seabed_type_id`, `description`, `depth_meters`, `notes`
)
SELECT
  @vallarta_id,
  NULL,
  1,
  'Protected marina basin in Marina Vallarta, Puerto Vallarta. Concrete docks with fuel at the channel entrance.',
  4.00,
  'Approx entrance 20°39''15.78"N 105°14''43.97"W. Harbor Master Lic. Pablo Fernández G. VHF 16/18. Max draft ~4.0 m; vessels up to ~160 ft.'
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `seabeds` x
    WHERE x.`marina_id` = @vallarta_id AND x.`anchorage_id` IS NULL
  );

UPDATE `seabeds`
SET
  `description` = 'Protected marina basin in Marina Vallarta, Puerto Vallarta. Concrete docks with fuel at the channel entrance.',
  `depth_meters` = 4.00,
  `notes` = 'Approx entrance 20°39''15.78"N 105°14''43.97"W. Harbor Master Lic. Pablo Fernández G. VHF 16/18. Max draft ~4.0 m; vessels up to ~160 ft.'
WHERE `marina_id` = @vallarta_id
  AND `anchorage_id` IS NULL;

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @vallarta_id, 1, 'Fuel dock',
  'Fuel dock at the channel entrance serving Marina Vallarta.',
  20.65450000, -105.24520000, 1, 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @vallarta_id AND p.`name` = 'Fuel dock'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @vallarta_id, 2, 'Pump-out station',
  'Waste pump-out available for marina guests.',
  20.65445000, -105.24530000, 1, 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @vallarta_id AND p.`name` = 'Pump-out station'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @vallarta_id, 9, 'WiFi',
  'Shore WiFi coverage across the marina docks.',
  20.65438300, -105.24554700, 1, 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @vallarta_id AND p.`name` = 'WiFi'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @vallarta_id, 7, 'Laundry',
  'Guest laundry facilities near the marina office.',
  20.65460000, -105.24570000, 1, 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @vallarta_id AND p.`name` = 'Laundry'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @vallarta_id, 8, 'Showers and restrooms',
  'Showers and restrooms for marina guests.',
  20.65465000, -105.24575000, 1, 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @vallarta_id AND p.`name` = 'Showers and restrooms'
  );

-- ── 3) Demo slips MV-A01..MV-F15 (~90) ───────────────────────────────────────

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
)
SELECT
  @vallarta_id,
  CONCAT('MV-', d.`dock`, LPAD(n.`n`, 2, '0')) AS slip_number,
  ROUND(12.00 + ((n.`n` - 1) % 14) * (13.00 / 13), 2) AS length_meters,
  ROUND(3.80 + ((n.`n` - 1) % 7) * 0.35, 2) AS width_meters,
  ROUND(3.20 + ((n.`n` - 1) % 5) * 0.20, 2) AS depth_meters,
  ROUND(
    150.00
      + (12.00 + ((n.`n` - 1) % 14) * (13.00 / 13)) * 6.50
      + (CASE d.`dock`
          WHEN 'A' THEN 0
          WHEN 'B' THEN 10
          WHEN 'C' THEN 20
          WHEN 'D' THEN 30
          WHEN 'E' THEN 40
          ELSE 50
        END),
    2
  ) AS price_per_day,
  1, 0, 1, 1,
  CASE
    WHEN n.`n` <= 5 THEN 30
    WHEN n.`n` <= 10 THEN 50
    ELSE 100
  END AS power_capacity_amps,
  CONCAT('Demo slip dock ', d.`dock`),
  NOW(), NOW()
FROM (
  SELECT 'A' AS dock UNION ALL SELECT 'B' UNION ALL SELECT 'C'
  UNION ALL SELECT 'D' UNION ALL SELECT 'E' UNION ALL SELECT 'F'
) d
CROSS JOIN (
  SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
  UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10
  UNION ALL SELECT 11 UNION ALL SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14 UNION ALL SELECT 15
) n
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x
    WHERE x.`marina_id` = @vallarta_id
      AND x.`slip_number` = CONCAT('MV-', d.`dock`, LPAD(n.`n`, 2, '0'))
  );

UPDATE `marinas`
SET
  `total_slips` = (SELECT COUNT(*) FROM `slips` s WHERE s.`marina_id` = @vallarta_id),
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @vallarta_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `updated_at` = NOW()
WHERE `id` = @vallarta_id;

-- ── 4) Pricing tiers / service types / allowed boat types from El Cid ────────

INSERT INTO `marina_service_type_pricing` (
  `marina_id`, `service_type`, `price_per_day`, `is_available`, `description`,
  `created_at`, `updated_at`
)
SELECT
  @vallarta_id, p.`service_type`, p.`price_per_day`, p.`is_available`, p.`description`,
  NOW(), NOW()
FROM `marina_service_type_pricing` p
WHERE p.`marina_id` = @elcid_id
  AND @vallarta_id IS NOT NULL
  AND @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` x
    WHERE x.`marina_id` = @vallarta_id AND x.`service_type` = p.`service_type`
  );

UPDATE `marina_service_type_pricing` dest
INNER JOIN `marina_service_type_pricing` src
  ON src.`marina_id` = @elcid_id AND src.`service_type` = dest.`service_type`
SET
  dest.`price_per_day` = src.`price_per_day`,
  dest.`is_available` = src.`is_available`,
  dest.`description` = src.`description`,
  dest.`updated_at` = NOW()
WHERE dest.`marina_id` = @vallarta_id
  AND @elcid_id IS NOT NULL;

INSERT INTO `marina_pricing_tiers` (
  `marina_id`, `length_min_ft`, `length_max_ft`,
  `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`
)
SELECT
  @vallarta_id,
  t.`length_min_ft`, t.`length_max_ft`,
  t.`duration_min_days`, t.`duration_max_days`, t.`rate_per_foot_usd`
FROM `marina_pricing_tiers` t
WHERE t.`marina_id` = @elcid_id
  AND @vallarta_id IS NOT NULL
  AND @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pricing_tiers` x
    WHERE x.`marina_id` = @vallarta_id
      AND x.`length_min_ft` = t.`length_min_ft`
      AND (x.`length_max_ft` <=> t.`length_max_ft`)
      AND x.`duration_min_days` = t.`duration_min_days`
      AND (x.`duration_max_days` <=> t.`duration_max_days`)
  );

INSERT INTO `marina_allowed_boat_types` (`marina_id`, `boat_type_id`)
SELECT @vallarta_id, a.`boat_type_id`
FROM `marina_allowed_boat_types` a
WHERE a.`marina_id` = @elcid_id
  AND @vallarta_id IS NOT NULL
  AND @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_allowed_boat_types` x
    WHERE x.`marina_id` = @vallarta_id AND x.`boat_type_id` = a.`boat_type_id`
  );

-- ── 5) Host access: marina_hosts only (do not move alex primary marina) ──────

INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`)
SELECT @alex_host_id, @vallarta_id, 'manager'
WHERE @vallarta_id IS NOT NULL
  AND @alex_host_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_hosts` mh
    WHERE mh.`host_id` = @alex_host_id AND mh.`marina_id` = @vallarta_id
  );

-- ── 6) Pre-checkout: FMM Concierge + Insurance document ──────────────────────

INSERT INTO `marina_pre_checkout_steps` (
  `marina_id`, `step_order`, `title`, `description`,
  `is_required`, `allow_later`, `is_active`, `external_validation`,
  `created_at`, `updated_at`
)
SELECT
  @vallarta_id,
  1,
  'Mexico FMM Concierge',
  'Complete after booking and before arrival: fill official Mexican FMM for each crew member, then upload Banjercito / INM documents when available.',
  0, 1, 1, '{"mode":"fmm_concierge","requires_full_crew":true}',
  NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pre_checkout_steps` s
    WHERE s.`marina_id` = @vallarta_id
      AND LOWER(TRIM(s.`title`)) = 'mexico fmm concierge'
  );

UPDATE `marina_pre_checkout_steps`
SET
  `step_order` = 1,
  `is_required` = 0,
  `allow_later` = 1,
  `is_active` = 1,
  `external_validation` = '{"mode":"fmm_concierge","requires_full_crew":true}',
  `description` = 'Complete after booking and before arrival: fill official Mexican FMM for each crew member, then upload Banjercito / INM documents when available.',
  `updated_at` = NOW()
WHERE `marina_id` = @vallarta_id
  AND LOWER(TRIM(`title`)) = 'mexico fmm concierge';

SET @vallarta_fmm_step := (
  SELECT `id` FROM `marina_pre_checkout_steps`
  WHERE `marina_id` = @vallarta_id
    AND LOWER(TRIM(`title`)) = 'mexico fmm concierge'
  ORDER BY `id` DESC
  LIMIT 1
);

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `help_text`, `is_required`, `file_types_allowed`, `max_file_size_mb`, `max_files`,
  `created_at`, `updated_at`
)
SELECT @vallarta_fmm_step, 1, 'file', 'Banjercito payment receipt', 'banjercito_receipt',
  'Upload your Banjercito payment receipt (PDF or image, max 12MB).',
  0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @vallarta_fmm_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @vallarta_fmm_step AND f.`field_name` = 'banjercito_receipt'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `help_text`, `is_required`, `file_types_allowed`, `max_file_size_mb`, `max_files`,
  `created_at`, `updated_at`
)
SELECT @vallarta_fmm_step, 2, 'file', 'INM authorization email', 'inm_authorization',
  'Upload the authorization email from INM (PDF or image, max 12MB).',
  0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @vallarta_fmm_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @vallarta_fmm_step AND f.`field_name` = 'inm_authorization'
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `help_text`, `is_required`, `file_types_allowed`, `max_file_size_mb`, `max_files`,
  `created_at`, `updated_at`
)
SELECT @vallarta_fmm_step, 3, 'file', 'FMM document (optional)', 'fmm_input_file',
  'Upload stamped FMM after port of entry if available.',
  0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @vallarta_fmm_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @vallarta_fmm_step AND f.`field_name` = 'fmm_input_file'
  );

INSERT INTO `marina_pre_checkout_steps` (
  `marina_id`, `step_order`, `title`, `description`,
  `is_required`, `allow_later`, `is_active`, `external_validation`,
  `created_at`, `updated_at`
)
SELECT
  @vallarta_id,
  2,
  'Insurance document',
  'Upload a valid boat insurance document before arrival. You can complete this after booking.',
  0, 1, 1, NULL,
  NOW(), NOW()
WHERE @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pre_checkout_steps` s
    WHERE s.`marina_id` = @vallarta_id
      AND LOWER(TRIM(s.`title`)) = 'insurance document'
  );

SET @vallarta_ins_step := (
  SELECT `id` FROM `marina_pre_checkout_steps`
  WHERE `marina_id` = @vallarta_id
    AND LOWER(TRIM(`title`)) = 'insurance document'
  ORDER BY `id` DESC
  LIMIT 1
);

UPDATE `marina_pre_checkout_steps`
SET
  `step_order` = 2,
  `is_required` = 0,
  `allow_later` = 1,
  `is_active` = 1,
  `description` = 'Upload a valid boat insurance document before arrival. You can complete this after booking.',
  `updated_at` = NOW()
WHERE `marina_id` = @vallarta_id
  AND LOWER(TRIM(`title`)) = 'insurance document';

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `help_text`, `is_required`, `file_types_allowed`, `max_file_size_mb`, `max_files`,
  `created_at`, `updated_at`
)
SELECT @vallarta_ins_step, 1, 'file', 'Insurance document', 'insurance_document',
  'Accepted formats: PDF, JPG, JPEG, PNG (max 12MB). You can upload after booking.',
  0, 'pdf,jpg,jpeg,png', 12, 1, NOW(), NOW()
WHERE @vallarta_ins_step IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` f
    WHERE f.`step_id` = @vallarta_ins_step AND f.`field_name` = 'insurance_document'
  );

UPDATE `pre_checkout_step_fields` f
INNER JOIN `marina_pre_checkout_steps` s ON s.`id` = f.`step_id`
SET
  f.`is_required` = 0,
  f.`help_text` = 'Accepted formats: PDF, JPG, JPEG, PNG (max 12MB). You can upload after booking.',
  f.`updated_at` = NOW()
WHERE s.`marina_id` = @vallarta_id
  AND LOWER(TRIM(s.`title`)) = 'insurance document'
  AND f.`field_name` = 'insurance_document';

-- ── 7) Demo guests + boats ───────────────────────────────────────────────────

INSERT INTO `users` (
  `email`, `full_name`, `phone`, `phone_code`, `country_code`,
  `user_type`, `is_active`, `email_verified`, `auth_provider`,
  `created_at`, `updated_at`
)
SELECT v.`email`, v.`full_name`, v.`phone`, '+1', 'US',
       'guest', 1, 1, 'email_otp', NOW(), NOW()
FROM (
  SELECT 'demo.vallarta.guest1@docknow.demo' AS email, 'Demo Vallarta Guest 1' AS full_name, '5551000001' AS phone
  UNION ALL SELECT 'demo.vallarta.guest2@docknow.demo', 'Demo Vallarta Guest 2', '5551000002'
  UNION ALL SELECT 'demo.vallarta.guest3@docknow.demo', 'Demo Vallarta Guest 3', '5551000003'
  UNION ALL SELECT 'demo.vallarta.guest4@docknow.demo', 'Demo Vallarta Guest 4', '5551000004'
  UNION ALL SELECT 'demo.vallarta.guest5@docknow.demo', 'Demo Vallarta Guest 5', '5551000005'
) v
WHERE NOT EXISTS (
  SELECT 1 FROM `users` u WHERE LOWER(u.`email`) = LOWER(v.`email`)
);

INSERT INTO `boats` (
  `owner_id`, `name`, `model`, `manufacturer`, `boat_type_id`, `year`,
  `length_meters`, `width_meters`, `draft_meters`, `home_marina`,
  `registration_number`, `is_active`, `created_at`, `updated_at`
)
SELECT
  u.`id`,
  CONCAT('MV Demo Boat ', g.`guest_n`),
  'Demo 42',
  'DockNow Demo Yachts',
  @boat_type_id,
  2018,
  12.80 + (g.`guest_n` * 1.20),
  4.20,
  1.60,
  'Marina Vallarta',
  CONCAT('MX-MV-DEMO-0', g.`guest_n`),
  1, NOW(), NOW()
FROM `users` u
INNER JOIN (
  SELECT 'demo.vallarta.guest1@docknow.demo' AS email, 1 AS guest_n
  UNION ALL SELECT 'demo.vallarta.guest2@docknow.demo', 2
  UNION ALL SELECT 'demo.vallarta.guest3@docknow.demo', 3
  UNION ALL SELECT 'demo.vallarta.guest4@docknow.demo', 4
  UNION ALL SELECT 'demo.vallarta.guest5@docknow.demo', 5
) g ON LOWER(u.`email`) = g.`email`
WHERE @boat_type_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `boats` b
    WHERE b.`owner_id` = u.`id`
      AND b.`registration_number` = CONCAT('MX-MV-DEMO-0', g.`guest_n`)
  );

-- Slip + guest helpers for bookings
SET @slip_a01 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-A01' LIMIT 1);
SET @slip_a05 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-A05' LIMIT 1);
SET @slip_b02 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-B02' LIMIT 1);
SET @slip_b08 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-B08' LIMIT 1);
SET @slip_c03 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-C03' LIMIT 1);
SET @slip_c10 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-C10' LIMIT 1);
SET @slip_d04 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-D04' LIMIT 1);
SET @slip_e06 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-E06' LIMIT 1);
SET @slip_f01 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-F01' LIMIT 1);
SET @slip_f12 := (SELECT `id` FROM `slips` WHERE `marina_id` = @vallarta_id AND `slip_number` = 'MV-F12' LIMIT 1);

SET @g1 := (SELECT `id` FROM `users` WHERE LOWER(`email`) = 'demo.vallarta.guest1@docknow.demo' LIMIT 1);
SET @g2 := (SELECT `id` FROM `users` WHERE LOWER(`email`) = 'demo.vallarta.guest2@docknow.demo' LIMIT 1);
SET @g3 := (SELECT `id` FROM `users` WHERE LOWER(`email`) = 'demo.vallarta.guest3@docknow.demo' LIMIT 1);
SET @g4 := (SELECT `id` FROM `users` WHERE LOWER(`email`) = 'demo.vallarta.guest4@docknow.demo' LIMIT 1);
SET @g5 := (SELECT `id` FROM `users` WHERE LOWER(`email`) = 'demo.vallarta.guest5@docknow.demo' LIMIT 1);

SET @b1 := (SELECT `id` FROM `boats` WHERE `owner_id` = @g1 AND `registration_number` = 'MX-MV-DEMO-01' LIMIT 1);
SET @b2 := (SELECT `id` FROM `boats` WHERE `owner_id` = @g2 AND `registration_number` = 'MX-MV-DEMO-02' LIMIT 1);
SET @b3 := (SELECT `id` FROM `boats` WHERE `owner_id` = @g3 AND `registration_number` = 'MX-MV-DEMO-03' LIMIT 1);
SET @b4 := (SELECT `id` FROM `boats` WHERE `owner_id` = @g4 AND `registration_number` = 'MX-MV-DEMO-04' LIMIT 1);
SET @b5 := (SELECT `id` FROM `boats` WHERE `owner_id` = @g5 AND `registration_number` = 'MX-MV-DEMO-05' LIMIT 1);

-- Known real Stripe PI strings from marina 10 bookings (copied for checkout demos; CRM rows stay NULL)
SET @pi_1 := 'pi_3T0c4eGnfvtfvDAr0jBo5RiJ';
SET @pi_2 := 'pi_3T1YkiGnfvtfvDAr1O4Nld30';
SET @pi_3 := 'pi_3T23buGnfvtfvDAr1VvC0WlB';
SET @pi_4 := 'pi_3T48cJGnfvtfvDAr1Y1BOPPC';
SET @pi_5 := 'pi_3T5GatGnfvtfvDAr1KrtUVEw';
SET @pi_6 := 'pi_3TC7HhGnfvtfvDAr0HRS58PL';

-- ── 8) Lean demo bookings (~10) ──────────────────────────────────────────────
-- Idempotent via special_requests marker DEMO_VALLARTA_BVxx

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g1, @vallarta_id, @slip_a01, @b1,
  DATE_ADD(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 4,
  185.00, 740.00, 0.00, 0.00, 858.40,
  'pending', 0, @pi_1,
  'slip', 'per_foot_tiered', 42.00, 1.2500,
  118.40, 0.1600, 'checkout', NULL,
  'DEMO_VALLARTA_BV01', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g1 IS NOT NULL AND @b1 IS NOT NULL AND @slip_a01 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV01'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g2, @vallarta_id, @slip_b02, @b2,
  DATE_ADD(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 10 DAY), 5,
  210.00, 1050.00, 0.00, 0.00, 1218.00,
  'confirmed', 0, @pi_2,
  'slip', 'per_foot_tiered', 46.00, 1.2500,
  168.00, 0.1600, 'checkout', NULL,
  'DEMO_VALLARTA_BV02', 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g2 IS NOT NULL AND @b2 IS NOT NULL AND @slip_b02 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV02'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g3, @vallarta_id, @slip_c03, @b3,
  DATE_ADD(CURDATE(), INTERVAL 8 DAY), DATE_ADD(CURDATE(), INTERVAL 12 DAY), 4,
  240.00, 960.00, 0.00, 0.00, 1113.60,
  'confirmed', 0, @pi_3,
  'slip', 'per_foot_tiered', 52.00, 1.2500,
  153.60, 0.1600, 'checkout', NULL,
  'DEMO_VALLARTA_BV03', 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g3 IS NOT NULL AND @b3 IS NOT NULL AND @slip_c03 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV03'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g4, @vallarta_id, @slip_d04, @b4,
  DATE_ADD(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 4 DAY), 3,
  195.00, 585.00, 0.00, 0.00, 678.60,
  'confirmed', 0, NULL,
  'slip', 'per_foot_tiered', 44.00, 1.2500,
  93.60, 0.1600, 'crm', @alex_host_id,
  'DEMO_VALLARTA_BV04', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g4 IS NOT NULL AND @b4 IS NOT NULL AND @slip_d04 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV04'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g5, @vallarta_id, @slip_e06, @b5,
  DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), 7,
  220.00, 1540.00, 0.00, 0.00, 1786.40,
  'completed', 0, @pi_4,
  'slip', 'per_foot_tiered', 48.00, 1.2500,
  246.40, 0.1600, 'checkout', NULL,
  'DEMO_VALLARTA_BV05', 1, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g5 IS NOT NULL AND @b5 IS NOT NULL AND @slip_e06 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV05'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g1, @vallarta_id, @slip_f01, @b1,
  DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY), 5,
  200.00, 1000.00, 0.00, 0.00, 1160.00,
  'completed', 0, NULL,
  'slip', 'per_foot_tiered', 42.00, 1.2500,
  160.00, 0.1600, 'crm', @alex_host_id,
  'DEMO_VALLARTA_BV06', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g1 IS NOT NULL AND @b1 IS NOT NULL AND @slip_f01 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV06'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `cancelled_at`, `cancellation_reason`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g2, @vallarta_id, @slip_a05, @b2,
  DATE_ADD(CURDATE(), INTERVAL 20 DAY), DATE_ADD(CURDATE(), INTERVAL 24 DAY), 4,
  185.00, 740.00, 0.00, 0.00, 858.40,
  'cancelled', 0, @pi_5,
  NOW(), 'Demo cancellation for Marina Vallarta admin UI',
  'slip', 'per_foot_tiered', 46.00, 1.2500,
  118.40, 0.1600, 'checkout', NULL,
  'DEMO_VALLARTA_BV07', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g2 IS NOT NULL AND @b2 IS NOT NULL AND @slip_a05 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV07'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g3, @vallarta_id, @slip_b08, @b3,
  DATE_ADD(CURDATE(), INTERVAL 15 DAY), DATE_ADD(CURDATE(), INTERVAL 19 DAY), 4,
  230.00, 920.00, 0.00, 0.00, 1067.20,
  'pending_approval', 1, @pi_6,
  'slip', 'per_foot_tiered', 52.00, 1.2500,
  147.20, 0.1600, 'checkout', NULL,
  'DEMO_VALLARTA_BV08', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g3 IS NOT NULL AND @b3 IS NOT NULL AND @slip_b08 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV08'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g4, @vallarta_id, @slip_c10, @b4,
  DATE_ADD(CURDATE(), INTERVAL 25 DAY), DATE_ADD(CURDATE(), INTERVAL 28 DAY), 3,
  195.00, 585.00, 0.00, 0.00, 678.60,
  'pending_approval', 1, NULL,
  'slip', 'per_foot_tiered', 44.00, 1.2500,
  93.60, 0.1600, 'crm', @alex_host_id,
  'DEMO_VALLARTA_BV09', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g4 IS NOT NULL AND @b4 IS NOT NULL AND @slip_c10 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV09'
  );

INSERT INTO `bookings` (
  `user_id`, `marina_id`, `slip_id`, `boat_id`,
  `check_in_date`, `check_out_date`, `total_days`,
  `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
  `status`, `requires_approval`, `stripe_payment_intent_id`,
  `service_type`, `pricing_model`, `boat_length_ft_at_booking`, `rate_per_foot_usd`,
  `tax_amount`, `tax_rate`, `booking_origin`, `created_by_host_id`,
  `special_requests`, `pre_checkout_completed`, `created_at`, `updated_at`
)
SELECT
  @g5, @vallarta_id, @slip_f12, @b5,
  DATE_ADD(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 6 DAY), 4,
  250.00, 1000.00, 0.00, 0.00, 1160.00,
  'pending', 0, NULL,
  'slip', 'per_foot_tiered', 55.00, 1.2500,
  160.00, 0.1600, 'crm', @alex_host_id,
  'DEMO_VALLARTA_BV10', 0, NOW(), NOW()
WHERE @vallarta_id IS NOT NULL AND @g5 IS NOT NULL AND @b5 IS NOT NULL AND @slip_f12 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b
    WHERE b.`marina_id` = @vallarta_id AND b.`special_requests` = 'DEMO_VALLARTA_BV10'
  );

SET @bk_bv02 := (
  SELECT `id` FROM `bookings`
  WHERE `marina_id` = @vallarta_id AND `special_requests` = 'DEMO_VALLARTA_BV02' LIMIT 1
);
SET @bk_bv03 := (
  SELECT `id` FROM `bookings`
  WHERE `marina_id` = @vallarta_id AND `special_requests` = 'DEMO_VALLARTA_BV03' LIMIT 1
);
SET @bk_bv04 := (
  SELECT `id` FROM `bookings`
  WHERE `marina_id` = @vallarta_id AND `special_requests` = 'DEMO_VALLARTA_BV04' LIMIT 1
);
SET @bk_bv05 := (
  SELECT `id` FROM `bookings`
  WHERE `marina_id` = @vallarta_id AND `special_requests` = 'DEMO_VALLARTA_BV05' LIMIT 1
);

-- ── 9) FMM concierge sessions (2–3 confirmed bookings) ───────────────────────

INSERT INTO `fmm_concierge_sessions` (
  `booking_id`, `user_id`, `marina_id`, `status`, `port_of_entry_code`,
  `vessel_name`, `vessel_registration`, `arrival_date`, `crew_count`,
  `destination_city`, `destination_state`, `stay_address`,
  `travel_purpose`, `entry_mode`, `concierge_tier`,
  `created_at`, `updated_at`
)
SELECT
  @bk_bv02, @g2, @vallarta_id, 'draft', 'VALLARTA',
  'MV Demo Boat 2', 'MX-MV-DEMO-02', DATE_ADD(CURDATE(), INTERVAL 5 DAY), 2,
  'Puerto Vallarta', 'Jalisco', 'Marina Vallarta docks',
  'turismo', 'maritime', 'self_serve',
  NOW(), NOW()
WHERE @bk_bv02 IS NOT NULL AND @g2 IS NOT NULL AND @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `fmm_concierge_sessions` s
    WHERE s.`booking_id` = @bk_bv02 AND s.`marina_id` = @vallarta_id
  );

INSERT INTO `fmm_concierge_sessions` (
  `booking_id`, `user_id`, `marina_id`, `status`, `port_of_entry_code`,
  `vessel_name`, `vessel_registration`, `arrival_date`, `crew_count`,
  `destination_city`, `destination_state`, `stay_address`,
  `travel_purpose`, `entry_mode`, `concierge_tier`,
  `created_at`, `updated_at`
)
SELECT
  @bk_bv03, @g3, @vallarta_id, 'manifest_ready', 'VALLARTA',
  'MV Demo Boat 3', 'MX-MV-DEMO-03', DATE_ADD(CURDATE(), INTERVAL 8 DAY), 3,
  'Puerto Vallarta', 'Jalisco', 'Marina Vallarta docks',
  'tripulacion', 'maritime', 'self_serve',
  NOW(), NOW()
WHERE @bk_bv03 IS NOT NULL AND @g3 IS NOT NULL AND @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `fmm_concierge_sessions` s
    WHERE s.`booking_id` = @bk_bv03 AND s.`marina_id` = @vallarta_id
  );

INSERT INTO `fmm_concierge_sessions` (
  `booking_id`, `user_id`, `marina_id`, `status`, `port_of_entry_code`,
  `vessel_name`, `vessel_registration`, `arrival_date`, `crew_count`,
  `destination_city`, `destination_state`, `stay_address`,
  `travel_purpose`, `entry_mode`, `concierge_tier`,
  `created_at`, `updated_at`
)
SELECT
  @bk_bv04, @g4, @vallarta_id, 'fmm_ready', 'VALLARTA',
  'MV Demo Boat 4', 'MX-MV-DEMO-04', DATE_ADD(CURDATE(), INTERVAL 1 DAY), 2,
  'Puerto Vallarta', 'Jalisco', 'Marina Vallarta docks',
  'turismo', 'maritime', 'self_serve',
  NOW(), NOW()
WHERE @bk_bv04 IS NOT NULL AND @g4 IS NOT NULL AND @vallarta_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `fmm_concierge_sessions` s
    WHERE s.`booking_id` = @bk_bv04 AND s.`marina_id` = @vallarta_id
  );

-- ── 10) Guest step submissions (insurance / FMM where steps exist) ───────────

INSERT INTO `guest_step_submissions` (
  `booking_id`, `step_id`, `user_id`, `form_data`,
  `is_completed`, `completed_at`, `created_at`, `updated_at`
)
SELECT
  @bk_bv02, @vallarta_ins_step, @g2,
  JSON_OBJECT('insurance_document', 'demo-insurance-bv02.pdf'),
  1, NOW(), NOW(), NOW()
WHERE @bk_bv02 IS NOT NULL AND @vallarta_ins_step IS NOT NULL AND @g2 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `guest_step_submissions` g
    WHERE g.`booking_id` = @bk_bv02 AND g.`step_id` = @vallarta_ins_step
  );

INSERT INTO `guest_step_submissions` (
  `booking_id`, `step_id`, `user_id`, `form_data`,
  `is_completed`, `completed_at`, `created_at`, `updated_at`
)
SELECT
  @bk_bv03, @vallarta_ins_step, @g3,
  JSON_OBJECT('insurance_document', 'demo-insurance-bv03.pdf'),
  1, NOW(), NOW(), NOW()
WHERE @bk_bv03 IS NOT NULL AND @vallarta_ins_step IS NOT NULL AND @g3 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `guest_step_submissions` g
    WHERE g.`booking_id` = @bk_bv03 AND g.`step_id` = @vallarta_ins_step
  );

INSERT INTO `guest_step_submissions` (
  `booking_id`, `step_id`, `user_id`, `form_data`,
  `is_completed`, `completed_at`, `created_at`, `updated_at`
)
SELECT
  @bk_bv05, @vallarta_ins_step, @g5,
  JSON_OBJECT('insurance_document', 'demo-insurance-bv05.pdf'),
  1, NOW(), NOW(), NOW()
WHERE @bk_bv05 IS NOT NULL AND @vallarta_ins_step IS NOT NULL AND @g5 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `guest_step_submissions` g
    WHERE g.`booking_id` = @bk_bv05 AND g.`step_id` = @vallarta_ins_step
  );

INSERT INTO `guest_step_submissions` (
  `booking_id`, `step_id`, `user_id`, `form_data`,
  `is_completed`, `completed_at`, `created_at`, `updated_at`
)
SELECT
  @bk_bv02, @vallarta_fmm_step, @g2,
  JSON_OBJECT('note', 'Demo FMM session linked — draft'),
  0, NULL, NOW(), NOW()
WHERE @bk_bv02 IS NOT NULL AND @vallarta_fmm_step IS NOT NULL AND @g2 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `guest_step_submissions` g
    WHERE g.`booking_id` = @bk_bv02 AND g.`step_id` = @vallarta_fmm_step
  );

INSERT INTO `guest_step_submissions` (
  `booking_id`, `step_id`, `user_id`, `form_data`,
  `is_completed`, `completed_at`, `created_at`, `updated_at`
)
SELECT
  @bk_bv03, @vallarta_fmm_step, @g3,
  JSON_OBJECT('note', 'Demo FMM session linked — manifest_ready'),
  1, NOW(), NOW(), NOW()
WHERE @bk_bv03 IS NOT NULL AND @vallarta_fmm_step IS NOT NULL AND @g3 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `guest_step_submissions` g
    WHERE g.`booking_id` = @bk_bv03 AND g.`step_id` = @vallarta_fmm_step
  );

-- Final slip counts (in case bookings reserved none — slips stay available)
UPDATE `marinas`
SET
  `total_slips` = (SELECT COUNT(*) FROM `slips` s WHERE s.`marina_id` = @vallarta_id),
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @vallarta_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `updated_at` = NOW()
WHERE `id` = @vallarta_id;

-- Verify
SELECT
  m.id,
  m.slug,
  m.name,
  m.city,
  m.state,
  m.is_directory_only,
  m.is_featured,
  m.is_active,
  m.pricing_model,
  m.slip_selection,
  m.contact_email,
  m.contact_phone,
  m.latitude,
  m.longitude,
  m.total_slips,
  m.available_slips,
  (SELECT COUNT(*) FROM slips s WHERE s.marina_id = m.id) AS slip_count,
  (SELECT COUNT(*) FROM marina_pricing_tiers t WHERE t.marina_id = m.id) AS tier_count,
  (SELECT COUNT(*) FROM marina_pre_checkout_steps pcs WHERE pcs.marina_id = m.id) AS step_count,
  (SELECT COUNT(*) FROM bookings b WHERE b.marina_id = m.id AND b.special_requests LIKE 'DEMO_VALLARTA_BV%') AS demo_booking_count,
  (SELECT COUNT(*) FROM fmm_concierge_sessions f WHERE f.marina_id = m.id) AS fmm_session_count,
  (SELECT GROUP_CONCAT(h.email ORDER BY h.email)
     FROM marina_hosts mh
     INNER JOIN hosts h ON h.id = mh.host_id
     WHERE mh.marina_id = m.id) AS host_emails
FROM marinas m
WHERE m.slug = 'marina-vallarta';
