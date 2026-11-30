-- Clone Marina El Cid Mazatlán booking setup into Marina El Coral Ensenada.
-- Listing details (address, contact, coords, photos, description) are real Ensenada facts.
-- Pricing, slips, amenities, and arrival docs stay aligned with El Cid.
-- Admins: alex@docknow.com (Alex Gomez), sean@docknow.com (Sean Admin).
-- Photos: public/marinas/el-coral-ensenada/
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

INSERT INTO `marinas` (
  `host_id`, `name`, `slug`, `description`, `business_type_id`, `price_per_day`,
  `pricing_model`, `dimension_unit`, `waive_platform_fee`, `tax_rate`, `tax_label`,
  `slip_selection`, `electricity_rate_per_kwh`, `electricity_billing_mode`,
  `city`, `state`, `country`, `address`, `postal_code`, `latitude`, `longitude`,
  `contact_name`, `contact_email`, `contact_phone`, `website_url`,
  `cover_image_url`, `gallery_image_urls`,
  `total_slips`, `available_slips`, `max_boat_length_meters`, `max_boat_draft_meters`,
  `is_active`, `is_featured`, `is_directory_only`, `created_at`, `updated_at`
)
SELECT
  NULL,
  'Marina El Coral Ensenada',
  'marina-el-coral-ensenada',
  'Hotel Coral & Marina (Marina Coral) is a full-service oceanfront marina in Ensenada, Baja California, on Todos Santos Bay. About 350 concrete slips from 30–65 ft plus end ties to 109 ft, in a reinforced, breakwater-protected basin. 30/50A shore power, potable water, cable TV, free WiFi, electronic dock access, and 24/7 dock security with cameras. The only fuel dock in Ensenada with filtered diesel and gasoline, plus free pump-out at the fuel dock. Complimentary shuttle from docks to the hotel. Dockmaster on VHF 71. Guests have access to Hotel Coral restaurants (including Marina Grill), spa, pools, and fitness center. Address: Km. 103 Carretera Tijuana–Ensenada No. 3421, Zona Playitas, CP 22860. Entrance about 31°51.643′N 116°40.606′W. Marina: +52 646 175 0050 · US/CAN toll-free 1-866-302-0066.',
  src.`business_type_id`,
  src.`price_per_day`,
  src.`pricing_model`,
  src.`dimension_unit`,
  src.`waive_platform_fee`,
  src.`tax_rate`,
  src.`tax_label`,
  src.`slip_selection`,
  src.`electricity_rate_per_kwh`,
  src.`electricity_billing_mode`,
  'Ensenada',
  'Baja California',
  'Mexico',
  'Km. 103 Carretera Tijuana-Ensenada No. 3421, Zona Playitas',
  '22860',
  31.86071667,
  -116.67676111,
  'Marina Office',
  'marina@hotelcoral.com',
  '+52 646 175 0050',
  'https://www.hotelcoral.com/our-marina',
  'https://www.docknow.com/marinas/el-coral-ensenada/cover.jpg',
  JSON_ARRAY(
    'https://www.docknow.com/marinas/el-coral-ensenada/channel.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/harbor-master.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/entrance.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/grounds.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/docks.jpg'
  ),
  src.`total_slips`,
  src.`available_slips`,
  40.90,
  3.00,
  1, 1, 0, NOW(), NOW()
FROM `marinas` src
WHERE src.`id` = @elcid_id
  AND @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marinas` m WHERE m.`slug` = 'marina-el-coral-ensenada'
  );

SET @coral_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-coral-ensenada' LIMIT 1
);

UPDATE `marinas`
SET
  `name` = 'Marina El Coral Ensenada',
  `description` = 'Hotel Coral & Marina (Marina Coral) is a full-service oceanfront marina in Ensenada, Baja California, on Todos Santos Bay. About 350 concrete slips from 30–65 ft plus end ties to 109 ft, in a reinforced, breakwater-protected basin. 30/50A shore power, potable water, cable TV, free WiFi, electronic dock access, and 24/7 dock security with cameras. The only fuel dock in Ensenada with filtered diesel and gasoline, plus free pump-out at the fuel dock. Complimentary shuttle from docks to the hotel. Dockmaster on VHF 71. Guests have access to Hotel Coral restaurants (including Marina Grill), spa, pools, and fitness center. Address: Km. 103 Carretera Tijuana–Ensenada No. 3421, Zona Playitas, CP 22860. Entrance about 31°51.643′N 116°40.606′W. Marina: +52 646 175 0050 · US/CAN toll-free 1-866-302-0066.',
  `city` = 'Ensenada',
  `state` = 'Baja California',
  `country` = 'Mexico',
  `address` = 'Km. 103 Carretera Tijuana-Ensenada No. 3421, Zona Playitas',
  `postal_code` = '22860',
  `latitude` = 31.86071667,
  `longitude` = -116.67676111,
  `contact_name` = 'Marina Office',
  `contact_email` = 'marina@hotelcoral.com',
  `contact_phone` = '+52 646 175 0050',
  `website_url` = 'https://www.hotelcoral.com/our-marina',
  `cover_image_url` = 'https://www.docknow.com/marinas/el-coral-ensenada/cover.jpg',
  `gallery_image_urls` = JSON_ARRAY(
    'https://www.docknow.com/marinas/el-coral-ensenada/channel.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/harbor-master.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/entrance.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/grounds.jpg',
    'https://www.docknow.com/marinas/el-coral-ensenada/docks.jpg'
  ),
  `max_boat_length_meters` = 40.90,
  `max_boat_draft_meters` = 3.00,
  `is_active` = 1,
  `is_featured` = 1,
  `is_directory_only` = 0,
  `updated_at` = NOW()
WHERE `id` = @coral_id;

-- Pricing config copied from El Cid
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
  dest.`updated_at` = NOW()
WHERE dest.`id` = @coral_id
  AND @elcid_id IS NOT NULL;

INSERT INTO `marina_features` (
  `marina_id`, `has_fuel_dock`, `has_pump_out`, `has_haul_out`,
  `has_boat_ramp`, `has_dry_storage`, `has_live_aboard`,
  `max_haul_out_weight_tons`, `accepts_transients`, `accepts_megayachts`
)
SELECT
  @coral_id,
  f.`has_fuel_dock`, f.`has_pump_out`, f.`has_haul_out`,
  f.`has_boat_ramp`, f.`has_dry_storage`, f.`has_live_aboard`,
  f.`max_haul_out_weight_tons`, f.`accepts_transients`, f.`accepts_megayachts`
FROM `marina_features` f
WHERE f.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_features` x WHERE x.`marina_id` = @coral_id
  );

UPDATE `marina_features` dest
INNER JOIN `marina_features` src ON src.`marina_id` = @elcid_id
SET
  dest.`has_fuel_dock` = src.`has_fuel_dock`,
  dest.`has_pump_out` = src.`has_pump_out`,
  dest.`has_haul_out` = src.`has_haul_out`,
  dest.`has_boat_ramp` = src.`has_boat_ramp`,
  dest.`has_dry_storage` = src.`has_dry_storage`,
  dest.`has_live_aboard` = src.`has_live_aboard`,
  dest.`accepts_transients` = src.`accepts_transients`,
  dest.`accepts_megayachts` = src.`accepts_megayachts`,
  dest.`updated_at` = NOW()
WHERE dest.`marina_id` = @coral_id;

INSERT INTO `marina_amenities` (`marina_id`, `amenity_id`)
SELECT @coral_id, ma.`amenity_id`
FROM `marina_amenities` ma
WHERE ma.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_amenities` x
    WHERE x.`marina_id` = @coral_id AND x.`amenity_id` = ma.`amenity_id`
  );

INSERT INTO `seabeds` (
  `marina_id`, `anchorage_id`, `seabed_type_id`, `description`, `depth_meters`, `notes`
)
SELECT
  @coral_id,
  NULL,
  1,
  'Breakwater-protected marina basin on Todos Santos Bay. Reinforced concrete slips; fuel dock with filtered diesel and gasoline.',
  3.00,
  'Official listing: max draught about 3 m (10 ft). Entrance 31°51.643′N 116°40.606′W. Dockmaster VHF 71.'
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `seabeds` x
    WHERE x.`marina_id` = @coral_id AND x.`anchorage_id` IS NULL
  );

UPDATE `seabeds`
SET
  `description` = 'Breakwater-protected marina basin on Todos Santos Bay. Reinforced concrete slips; fuel dock with filtered diesel and gasoline.',
  `depth_meters` = 3.00,
  `notes` = 'Official listing: max draught about 3 m (10 ft). Entrance 31°51.643′N 116°40.606′W. Dockmaster VHF 71.'
WHERE `marina_id` = @coral_id
  AND `anchorage_id` IS NULL;

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
)
SELECT
  @coral_id,
  s.`slip_number`,
  s.`length_meters`,
  s.`width_meters`,
  s.`depth_meters`,
  s.`price_per_day`,
  s.`is_available`,
  s.`is_reserved`,
  s.`has_power`,
  s.`has_water`,
  s.`power_capacity_amps`,
  s.`notes`,
  NOW(), NOW()
FROM `slips` s
WHERE s.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x
    WHERE x.`marina_id` = @coral_id AND x.`slip_number` = s.`slip_number`
  );

INSERT INTO `marina_service_type_pricing` (
  `marina_id`, `service_type`, `price_per_day`, `is_available`, `description`,
  `created_at`, `updated_at`
)
SELECT
  @coral_id, p.`service_type`, p.`price_per_day`, p.`is_available`, p.`description`,
  NOW(), NOW()
FROM `marina_service_type_pricing` p
WHERE p.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` x
    WHERE x.`marina_id` = @coral_id AND x.`service_type` = p.`service_type`
  );

UPDATE `marina_service_type_pricing` dest
INNER JOIN `marina_service_type_pricing` src
  ON src.`marina_id` = @elcid_id AND src.`service_type` = dest.`service_type`
SET
  dest.`price_per_day` = src.`price_per_day`,
  dest.`is_available` = src.`is_available`,
  dest.`description` = src.`description`,
  dest.`updated_at` = NOW()
WHERE dest.`marina_id` = @coral_id;

INSERT INTO `marina_pricing_tiers` (
  `marina_id`, `length_min_ft`, `length_max_ft`,
  `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`
)
SELECT
  @coral_id,
  t.`length_min_ft`, t.`length_max_ft`,
  t.`duration_min_days`, t.`duration_max_days`, t.`rate_per_foot_usd`
FROM `marina_pricing_tiers` t
WHERE t.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pricing_tiers` x
    WHERE x.`marina_id` = @coral_id
      AND x.`length_min_ft` = t.`length_min_ft`
      AND (x.`length_max_ft` <=> t.`length_max_ft`)
      AND x.`duration_min_days` = t.`duration_min_days`
      AND (x.`duration_max_days` <=> t.`duration_max_days`)
  );

INSERT INTO `marina_allowed_boat_types` (`marina_id`, `boat_type_id`)
SELECT @coral_id, a.`boat_type_id`
FROM `marina_allowed_boat_types` a
WHERE a.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_allowed_boat_types` x
    WHERE x.`marina_id` = @coral_id AND x.`boat_type_id` = a.`boat_type_id`
  );

INSERT INTO `marina_pre_checkout_steps` (
  `marina_id`, `step_order`, `title`, `description`,
  `is_required`, `allow_later`, `is_active`, `external_validation`,
  `created_at`, `updated_at`
)
SELECT
  @coral_id,
  s.`step_order`,
  s.`title`,
  REPLACE(REPLACE(IFNULL(s.`description`, ''), 'Marina El Cid Mazatlán', 'Marina El Coral Ensenada'), 'El Cid Mazatlán', 'El Coral Ensenada'),
  s.`is_required`,
  s.`allow_later`,
  s.`is_active`,
  s.`external_validation`,
  NOW(), NOW()
FROM `marina_pre_checkout_steps` s
WHERE s.`marina_id` = @elcid_id
  AND @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pre_checkout_steps` x
    WHERE x.`marina_id` = @coral_id AND LOWER(TRIM(x.`title`)) = LOWER(TRIM(s.`title`))
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `validation_rules`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT
  dest.`id`,
  src_f.`field_order`,
  src_f.`field_type`,
  src_f.`field_label`,
  src_f.`field_name`,
  src_f.`placeholder`,
  src_f.`help_text`,
  src_f.`is_required`,
  src_f.`validation_rules`,
  src_f.`options`,
  src_f.`file_types_allowed`,
  src_f.`max_file_size_mb`,
  src_f.`max_files`,
  NOW(), NOW()
FROM `pre_checkout_step_fields` src_f
INNER JOIN `marina_pre_checkout_steps` src_s
  ON src_s.`id` = src_f.`step_id` AND src_s.`marina_id` = @elcid_id
INNER JOIN `marina_pre_checkout_steps` dest
  ON dest.`marina_id` = @coral_id
 AND LOWER(TRIM(dest.`title`)) = LOWER(TRIM(src_s.`title`))
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` x
    WHERE x.`step_id` = dest.`id` AND x.`field_name` = src_f.`field_name`
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @coral_id, 1, 'Fuel dock',
  'Filtered diesel and gasoline. Free pump-out at the fuel dock. The only fuel dock in Ensenada.',
  31.86085000, -116.67650000, 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @coral_id AND p.`name` = 'Fuel dock'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @coral_id, 2, 'Pump-out station',
  'Free waste pump-out at the fuel dock.',
  31.86090000, -116.67640000, 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @coral_id AND p.`name` = 'Pump-out station'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @coral_id, 3, 'Marina Grill',
  'Waterfront restaurant and bar overlooking the marina and Todos Santos Bay.',
  31.86100000, -116.67620000, 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @coral_id AND p.`name` = 'Marina Grill'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @coral_id, 7, 'Laundry',
  'Guest laundry at Hotel Coral & Marina.',
  31.86110000, -116.67610000, 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @coral_id AND p.`name` = 'Laundry'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @coral_id, 8, 'Showers and restrooms',
  'Bathrooms and showers on site.',
  31.86115000, -116.67605000, 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @coral_id AND p.`name` = 'Showers and restrooms'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @coral_id, 9, 'WiFi',
  'Free WiFi at the docks.',
  31.86071667, -116.67676111, 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @coral_id AND p.`name` = 'WiFi'
  );

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @coral_id, 'manager', 'alex@docknow.com', 'Alex Gomez',
       '+1', 'US', 'DockNow', 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'alex@docknow.com');

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @coral_id, 'manager', 'sean@docknow.com', 'Sean Admin',
       '+1', 'US', 'DockNow', 1, 1, NOW(), NOW()
WHERE @coral_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'sean@docknow.com');

UPDATE `hosts`
SET `full_name` = 'Alex Gomez', `updated_at` = NOW()
WHERE `email` = 'alex@docknow.com';

UPDATE `hosts`
SET `full_name` = 'Sean Admin', `updated_at` = NOW()
WHERE `email` = 'sean@docknow.com';

INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`)
SELECT h.`id`, @coral_id, 'manager'
FROM `hosts` h
WHERE @coral_id IS NOT NULL
  AND h.`email` IN ('alex@docknow.com', 'sean@docknow.com')
  AND h.`is_active` = 1
  AND NOT EXISTS (
    SELECT 1 FROM `marina_hosts` mh
    WHERE mh.`host_id` = h.`id` AND mh.`marina_id` = @coral_id
  );

UPDATE `marinas`
SET
  `host_id` = (SELECT h.`id` FROM `hosts` h WHERE h.`email` = 'alex@docknow.com' LIMIT 1),
  `updated_at` = NOW()
WHERE `id` = @coral_id;

UPDATE `marinas`
SET
  `total_slips` = (SELECT COUNT(*) FROM `slips` s WHERE s.`marina_id` = @coral_id),
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @coral_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `updated_at` = NOW()
WHERE `id` = @coral_id;

SELECT
  m.id,
  m.slug,
  m.name,
  m.city,
  m.state,
  m.is_directory_only,
  m.is_featured,
  m.contact_email,
  m.contact_phone,
  m.latitude,
  m.longitude,
  m.total_slips,
  m.available_slips,
  (SELECT COUNT(*) FROM slips s WHERE s.marina_id = m.id) AS slip_count,
  (SELECT COUNT(*) FROM marina_pricing_tiers t WHERE t.marina_id = m.id) AS tier_count,
  (SELECT COUNT(*) FROM marina_pre_checkout_steps pcs WHERE pcs.marina_id = m.id) AS step_count,
  (SELECT GROUP_CONCAT(h.email ORDER BY h.email) FROM marina_hosts mh
     INNER JOIN hosts h ON h.id = mh.host_id WHERE mh.marina_id = m.id) AS host_emails
FROM marinas m
WHERE m.slug = 'marina-el-coral-ensenada';
