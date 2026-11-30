-- Marina Club Topolobampo (slug: marina-topolobampo)
-- Source listing facts + photos from https://marinaclubtopolobampo.com/index.php
-- Manager: axgoomez@gmail.com (host id=1) as primary via marina_hosts
-- Bookable: MXN + El Cid–style per-foot tiers (MXN rates) + seasons + FMM pre-checkout
-- Slip Studio: docks A/B/C, 24 mock slips, schema v4 geo+chart, 2 demo planner bookings
-- Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

SET @host1_id := (
  SELECT `id` FROM `hosts` WHERE LOWER(`email`) = 'axgoomez@gmail.com' LIMIT 1
);

INSERT INTO `marinas` (
  `host_id`, `name`, `slug`, `description`, `business_type_id`, `price_per_day`,
  `pricing_model`, `dimension_unit`, `waive_platform_fee`, `tax_rate`, `tax_label`,
  `slip_selection`, `electricity_rate_per_kwh`, `electricity_billing_mode`,
  `currency_code`,
  `city`, `state`, `country`, `address`, `postal_code`, `latitude`, `longitude`,
  `contact_name`, `contact_email`, `contact_phone`, `website_url`,
  `cover_image_url`, `gallery_image_urls`,
  `total_slips`, `available_slips`, `max_boat_length_meters`, `max_boat_draft_meters`,
  `is_active`, `is_featured`, `is_directory_only`, `created_at`, `updated_at`
)
SELECT
  @host1_id,
  'Marina Club Topolobampo',
  'marina-topolobampo',
  'Marina Club Topolobampo is a private yacht club founded in 1992 in the Port of Topolobampo, about 23 km from Los Mochis in northern Sinaloa, Mexico. Recreational marina facilities with tours and water activities on the Sea of Cortez. Contact: (668) 862-0940. Website: https://marinaclubtopolobampo.com/',
  src.`business_type_id`,
  880.00,
  'per_foot_tiered',
  'feet',
  1,
  0.1600,
  'IVA',
  'host_assigns',
  6.3000,
  'post_stay_metered',
  'MXN',
  'Topolobampo',
  'Sinaloa',
  'Mexico',
  'Calle Eje 3, Puerto de Topolobampo',
  '81370',
  25.59794410,
  -109.06011840,
  'Alex Gomez',
  'axgoomez@gmail.com',
  '+52 668 862 0940',
  'https://marinaclubtopolobampo.com/',
  'https://www.docknow.com/marinas/topolobampo/cover.jpg',
  JSON_ARRAY(
    'https://www.docknow.com/marinas/topolobampo/channel.jpg',
    'https://www.docknow.com/marinas/topolobampo/harbor-master.jpg',
    'https://www.docknow.com/marinas/topolobampo/entrance.jpg',
    'https://www.docknow.com/marinas/topolobampo/grounds.jpg',
    'https://www.docknow.com/marinas/topolobampo/docks.jpg'
  ),
  24, 24, 18.29, 4.00,
  1, 1, 0, NOW(), NOW()
FROM `marinas` src
WHERE src.`id` = @elcid_id
  AND @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marinas` m WHERE m.`slug` = 'marina-topolobampo'
  );

SET @topo_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-topolobampo' LIMIT 1
);

UPDATE `marinas`
SET
  `host_id` = @host1_id,
  `name` = 'Marina Club Topolobampo',
  `description` = 'Marina Club Topolobampo is a private yacht club founded in 1992 in the Port of Topolobampo, about 23 km from Los Mochis in northern Sinaloa, Mexico. Recreational marina facilities with tours and water activities on the Sea of Cortez. Contact: (668) 862-0940. Website: https://marinaclubtopolobampo.com/',
  `city` = 'Topolobampo',
  `state` = 'Sinaloa',
  `country` = 'Mexico',
  `address` = 'Calle Eje 3, Puerto de Topolobampo',
  `postal_code` = '81370',
  `latitude` = 25.59794410,
  `longitude` = -109.06011840,
  `contact_name` = 'Alex Gomez',
  `contact_email` = 'axgoomez@gmail.com',
  `contact_phone` = '+52 668 862 0940',
  `website_url` = 'https://marinaclubtopolobampo.com/',
  `cover_image_url` = 'https://www.docknow.com/marinas/topolobampo/cover.jpg',
  `gallery_image_urls` = JSON_ARRAY(
    'https://www.docknow.com/marinas/topolobampo/channel.jpg',
    'https://www.docknow.com/marinas/topolobampo/harbor-master.jpg',
    'https://www.docknow.com/marinas/topolobampo/entrance.jpg',
    'https://www.docknow.com/marinas/topolobampo/grounds.jpg',
    'https://www.docknow.com/marinas/topolobampo/docks.jpg'
  ),
  `pricing_model` = 'per_foot_tiered',
  `dimension_unit` = 'feet',
  `waive_platform_fee` = 1,
  `tax_rate` = 0.1600,
  `tax_label` = 'IVA',
  `slip_selection` = 'host_assigns',
  `electricity_rate_per_kwh` = 6.3000,
  `electricity_billing_mode` = 'post_stay_metered',
  `currency_code` = 'MXN',
  `price_per_day` = 880.00,
  `max_boat_length_meters` = 18.29,
  `max_boat_draft_meters` = 4.00,
  `is_active` = 1,
  `is_featured` = 1,
  `is_directory_only` = 0,
  `updated_at` = NOW()
WHERE `id` = @topo_id;

-- Features / amenities / boat types / service pricing / tiers / pre-checkout (clone El Cid)
INSERT INTO `marina_features` (
  `marina_id`, `has_fuel_dock`, `has_pump_out`, `has_haul_out`,
  `has_boat_ramp`, `has_dry_storage`, `has_live_aboard`,
  `max_haul_out_weight_tons`, `accepts_transients`, `accepts_megayachts`
)
SELECT
  @topo_id,
  f.`has_fuel_dock`, f.`has_pump_out`, f.`has_haul_out`,
  f.`has_boat_ramp`, f.`has_dry_storage`, f.`has_live_aboard`,
  f.`max_haul_out_weight_tons`, f.`accepts_transients`, f.`accepts_megayachts`
FROM `marina_features` f
WHERE f.`marina_id` = @elcid_id
  AND @topo_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `marina_features` x WHERE x.`marina_id` = @topo_id);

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
WHERE dest.`marina_id` = @topo_id;

INSERT INTO `marina_amenities` (`marina_id`, `amenity_id`)
SELECT @topo_id, ma.`amenity_id`
FROM `marina_amenities` ma
WHERE ma.`marina_id` = @elcid_id
  AND @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_amenities` x
    WHERE x.`marina_id` = @topo_id AND x.`amenity_id` = ma.`amenity_id`
  );

INSERT INTO `seabeds` (
  `marina_id`, `anchorage_id`, `seabed_type_id`, `description`, `depth_meters`, `notes`
)
SELECT
  @topo_id, NULL, 1,
  'Protected basin in Puerto de Topolobampo, Sea of Cortez approach. Soft bottom common; confirm local pilotage.',
  3.50,
  'Entrance near 25.5979N 109.0601W (Marina Club, Calle Eje 3). Private yacht club marina.'
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `seabeds` x WHERE x.`marina_id` = @topo_id AND x.`anchorage_id` IS NULL
  );

INSERT INTO `marina_service_type_pricing` (
  `marina_id`, `service_type`, `price_per_day`, `is_available`, `description`,
  `created_at`, `updated_at`
)
SELECT
  @topo_id, p.`service_type`,
  ROUND(p.`price_per_day` * 18, 2),
  p.`is_available`,
  REPLACE(IFNULL(p.`description`, ''), 'El Cid', 'Marina Club Topolobampo'),
  NOW(), NOW()
FROM `marina_service_type_pricing` p
WHERE p.`marina_id` = @elcid_id
  AND @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` x
    WHERE x.`marina_id` = @topo_id AND x.`service_type` = p.`service_type`
  );

-- MXN per-foot tiers (~18x El Cid USD rates)
DELETE FROM `marina_pricing_tiers` WHERE `marina_id` = @topo_id;

INSERT INTO `marina_pricing_tiers`
  (`marina_id`, `length_min_ft`, `length_max_ft`, `duration_min_days`, `duration_max_days`, `rate_per_foot_usd`)
VALUES
  (@topo_id, 0.00, 59.99, 1, 30, 22.5000),
  (@topo_id, 0.00, 59.99, 31, 90, 15.3000),
  (@topo_id, 0.00, 59.99, 91, NULL, 12.6000),
  (@topo_id, 60.00, NULL, 1, 30, 30.6000),
  (@topo_id, 60.00, NULL, 31, 90, 23.4000),
  (@topo_id, 60.00, NULL, 91, NULL, 15.3000);

INSERT INTO `marina_allowed_boat_types` (`marina_id`, `boat_type_id`)
SELECT @topo_id, a.`boat_type_id`
FROM `marina_allowed_boat_types` a
WHERE a.`marina_id` = @elcid_id
  AND @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_allowed_boat_types` x
    WHERE x.`marina_id` = @topo_id AND x.`boat_type_id` = a.`boat_type_id`
  );

-- Pre-checkout + FMM (clone El Cid, rewrite marina name)
INSERT INTO `marina_pre_checkout_steps` (
  `marina_id`, `step_order`, `title`, `description`,
  `is_required`, `allow_later`, `is_active`, `external_validation`,
  `created_at`, `updated_at`
)
SELECT
  @topo_id,
  s.`step_order`,
  s.`title`,
  REPLACE(REPLACE(IFNULL(s.`description`, ''), 'Marina El Cid Mazatlán', 'Marina Club Topolobampo'), 'El Cid Mazatlán', 'Topolobampo'),
  s.`is_required`, s.`allow_later`, s.`is_active`, s.`external_validation`,
  NOW(), NOW()
FROM `marina_pre_checkout_steps` s
WHERE s.`marina_id` = @elcid_id
  AND @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_pre_checkout_steps` x
    WHERE x.`marina_id` = @topo_id AND LOWER(TRIM(x.`title`)) = LOWER(TRIM(s.`title`))
  );

INSERT INTO `pre_checkout_step_fields` (
  `step_id`, `field_order`, `field_type`, `field_label`, `field_name`,
  `placeholder`, `help_text`, `is_required`, `validation_rules`, `options`,
  `file_types_allowed`, `max_file_size_mb`, `max_files`, `created_at`, `updated_at`
)
SELECT
  dest.`id`,
  src_f.`field_order`, src_f.`field_type`, src_f.`field_label`, src_f.`field_name`,
  src_f.`placeholder`, src_f.`help_text`, src_f.`is_required`,
  src_f.`validation_rules`, src_f.`options`,
  src_f.`file_types_allowed`, src_f.`max_file_size_mb`, src_f.`max_files`,
  NOW(), NOW()
FROM `pre_checkout_step_fields` src_f
INNER JOIN `marina_pre_checkout_steps` src_s
  ON src_s.`id` = src_f.`step_id` AND src_s.`marina_id` = @elcid_id
INNER JOIN `marina_pre_checkout_steps` dest
  ON dest.`marina_id` = @topo_id
 AND LOWER(TRIM(dest.`title`)) = LOWER(TRIM(src_s.`title`))
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `pre_checkout_step_fields` x
    WHERE x.`step_id` = dest.`id` AND x.`field_name` = src_f.`field_name`
  );

-- Seasonal % (high season winter + Semana Santa bump)
INSERT INTO `marina_service_type_pricing`
  (`marina_id`, `service_type`, `price_per_day`, `is_available`, `description`, `created_at`, `updated_at`)
SELECT @topo_id, 'shipyard_maintenance', 1400.00, 1, 'Astillero / haul-out maintenance (MXN/day)', NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` x
    WHERE x.`marina_id` = @topo_id AND x.`service_type` = 'shipyard_maintenance'
  );

INSERT INTO `marina_service_type_pricing`
  (`marina_id`, `service_type`, `price_per_day`, `is_available`, `description`, `created_at`, `updated_at`)
SELECT @topo_id, 'dry_stack', 950.00, 1, 'Dry stack storage (MXN/day)', NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` x
    WHERE x.`marina_id` = @topo_id AND x.`service_type` = 'dry_stack'
  );

DELETE FROM `marina_season_rates` WHERE `marina_id` = @topo_id;
INSERT INTO `marina_season_rates`
  (`marina_id`, `name`, `start_month`, `start_day`, `end_month`, `end_day`, `percent_adjustment`, `sort_order`)
VALUES
  (@topo_id, 'Temporada alta (invierno)', 11, 15, 3, 31, 20.00, 1),
  (@topo_id, 'Semana Santa', 3, 20, 4, 10, 25.00, 2);

-- Host link: Alex Gomez (axgoomez@gmail.com) as sole primary
INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`)
SELECT @host1_id, @topo_id, 'primary'
WHERE @topo_id IS NOT NULL AND @host1_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_hosts` mh
    WHERE mh.`host_id` = @host1_id AND mh.`marina_id` = @topo_id
  );

UPDATE `marina_hosts`
SET `role` = 'primary'
WHERE `host_id` = @host1_id AND `marina_id` = @topo_id;

-- Demote any other hosts that were left as primary on this marina
UPDATE `marina_hosts`
SET `role` = 'manager'
WHERE `marina_id` = @topo_id
  AND `host_id` <> @host1_id
  AND `role` = 'primary'
  AND @host1_id IS NOT NULL;

-- Remove stub test host from this marina (keep Alex Gomez only)
DELETE mh FROM `marina_hosts` mh
INNER JOIN `hosts` h ON h.`id` = mh.`host_id`
WHERE mh.`marina_id` = @topo_id
  AND LOWER(h.`email`) = 'test@gmail.com';

-- Scope axgoomez@gmail.com to Topolobampo only (drop all other marina_hosts)
DELETE mh FROM `marina_hosts` mh
WHERE mh.`host_id` = @host1_id
  AND mh.`marina_id` <> @topo_id
  AND @host1_id IS NOT NULL
  AND @topo_id IS NOT NULL;

UPDATE `hosts`
SET `marina_id` = @topo_id, `role` = 'primary', `updated_at` = NOW()
WHERE `id` = @host1_id AND @topo_id IS NOT NULL;

UPDATE `marinas`
SET `host_id` = NULL, `updated_at` = NOW()
WHERE `host_id` = @host1_id
  AND `id` <> @topo_id
  AND @host1_id IS NOT NULL
  AND @topo_id IS NOT NULL;

UPDATE `marinas`
SET `host_id` = @host1_id, `updated_at` = NOW()
WHERE `id` = @topo_id AND @host1_id IS NOT NULL;

-- Docks A / B / C
INSERT INTO `marina_docks` (`marina_id`, `name`, `sort_order`, `created_at`, `updated_at`)
SELECT @topo_id, 'Muelle A', 1, NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `marina_docks` d WHERE d.`marina_id` = @topo_id AND d.`name` = 'Muelle A');
INSERT INTO `marina_docks` (`marina_id`, `name`, `sort_order`, `created_at`, `updated_at`)
SELECT @topo_id, 'Muelle B', 2, NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `marina_docks` d WHERE d.`marina_id` = @topo_id AND d.`name` = 'Muelle B');
INSERT INTO `marina_docks` (`marina_id`, `name`, `sort_order`, `created_at`, `updated_at`)
SELECT @topo_id, 'Muelle C', 3, NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `marina_docks` d WHERE d.`marina_id` = @topo_id AND d.`name` = 'Muelle C');

SET @dock_a := (SELECT `id` FROM `marina_docks` WHERE `marina_id` = @topo_id AND `name` = 'Muelle A' LIMIT 1);
SET @dock_b := (SELECT `id` FROM `marina_docks` WHERE `marina_id` = @topo_id AND `name` = 'Muelle B' LIMIT 1);
SET @dock_c := (SELECT `id` FROM `marina_docks` WHERE `marina_id` = @topo_id AND `name` = 'Muelle C' LIMIT 1);
INSERT INTO `marina_docks` (`marina_id`, `name`, `sort_order`, `created_at`, `updated_at`)
SELECT @topo_id, 'Astillero', 4, NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `marina_docks` d WHERE d.`marina_id` = @topo_id AND d.`name` = 'Astillero');
SET @dock_sy := (SELECT `id` FROM `marina_docks` WHERE `marina_id` = @topo_id AND `name` = 'Astillero' LIMIT 1);



INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A1', 9.14, 3.66, 2.5,
  660, 1, 0, 1, 1,
  30, 'Marina Club Topolobampo berth A1 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A1'
  );

UPDATE `slips`
SET
  `length_meters` = 8.53,
  `width_meters` = 3.05,
  `depth_meters` = 2.5,
  `price_per_day` = 616,
  `power_capacity_amps` = 30,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'runabout berth A1 (28×10 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A1';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A2', 10.67, 3.96, 2.65,
  770, 1, 0, 1, 1,
  30, 'Marina Club Topolobampo berth A2 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A2'
  );

UPDATE `slips`
SET
  `length_meters` = 9.75,
  `width_meters` = 3.35,
  `depth_meters` = 2.7,
  `price_per_day` = 704,
  `power_capacity_amps` = 30,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'cruiser-32 berth A2 (32×11 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A2';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A3', 12.19, 4.27, 2.8,
  880, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth A3 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A3'
  );

UPDATE `slips`
SET
  `length_meters` = 10.97,
  `width_meters` = 3.66,
  `depth_meters` = 2.9,
  `price_per_day` = 792,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'cruiser-36 berth A3 (36×12 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A3';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A4', 13.72, 4.57, 2.95,
  990, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth A4 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A4'
  );

UPDATE `slips`
SET
  `length_meters` = 12.19,
  `width_meters` = 3.96,
  `depth_meters` = 3.1,
  `price_per_day` = 880,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'sportfisher-40 berth A4 (40×13 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A4';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A5', 15.24, 4.88, 3.1,
  1100, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth A5 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A5'
  );

UPDATE `slips`
SET
  `length_meters` = 13.72,
  `width_meters` = 4.27,
  `depth_meters` = 3.3,
  `price_per_day` = 990,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'sedan-45 berth A5 (45×14 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A5';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A6', 16.76, 5.18, 3.25,
  1210, 1, 0, 1, 1,
  100, 'Marina Club Topolobampo berth A6 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A6'
  );

UPDATE `slips`
SET
  `length_meters` = 15.24,
  `width_meters` = 4.57,
  `depth_meters` = 3.5,
  `price_per_day` = 1100,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'motoryacht-50 berth A6 (50×15 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A6';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A7', 12.19, 4.27, 3.4,
  880, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth A7 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A7'
  );

UPDATE `slips`
SET
  `length_meters` = 16.76,
  `width_meters` = 4.88,
  `depth_meters` = 3.7,
  `price_per_day` = 1430,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'motoryacht-55 berth A7 (55×16 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A7';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'A8', 18.29, 5.49, 3.55,
  1320, 1, 0, 1, 1,
  100, 'Marina Club Topolobampo berth A8 (fixed)', @dock_a, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_a IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'A8'
  );

UPDATE `slips`
SET
  `length_meters` = 19.81,
  `width_meters` = 5.49,
  `depth_meters` = 4.2,
  `price_per_day` = 1690,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_a,
  `berth_type` = 'fixed',
  `notes` = 'End-tie megayacht-65 A8 (65×18 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A8';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B1', 9.14, 3.66, 2.7,
  720, 1, 0, 1, 1,
  30, 'Marina Club Topolobampo berth B1 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B1'
  );

UPDATE `slips`
SET
  `length_meters` = 9.75,
  `width_meters` = 3.35,
  `depth_meters` = 2.7,
  `price_per_day` = 768,
  `power_capacity_amps` = 30,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'cruiser-32 berth B1 (32×11 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B1';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B2', 10.67, 3.96, 2.85,
  840, 1, 0, 1, 1,
  30, 'Marina Club Topolobampo berth B2 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B2'
  );

UPDATE `slips`
SET
  `length_meters` = 10.97,
  `width_meters` = 3.66,
  `depth_meters` = 2.9,
  `price_per_day` = 864,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'cruiser-36 berth B2 (36×12 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B2';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B3', 12.19, 4.27, 3.0,
  960, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth B3 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B3'
  );

UPDATE `slips`
SET
  `length_meters` = 12.19,
  `width_meters` = 3.96,
  `depth_meters` = 3.1,
  `price_per_day` = 960,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'sportfisher-40 berth B3 (40×13 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B3';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B4', 13.72, 4.57, 3.15,
  1080, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth B4 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B4'
  );

UPDATE `slips`
SET
  `length_meters` = 13.72,
  `width_meters` = 4.27,
  `depth_meters` = 3.3,
  `price_per_day` = 1080,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'sedan-45 berth B4 (45×14 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B4';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B5', 15.24, 4.88, 3.3,
  1200, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth B5 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B5'
  );

UPDATE `slips`
SET
  `length_meters` = 15.24,
  `width_meters` = 4.57,
  `depth_meters` = 3.5,
  `price_per_day` = 1200,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'motoryacht-50 berth B5 (50×15 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B5';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B6', 16.76, 5.18, 3.45,
  1320, 1, 0, 1, 1,
  100, 'Marina Club Topolobampo berth B6 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B6'
  );

UPDATE `slips`
SET
  `length_meters` = 16.76,
  `width_meters` = 4.88,
  `depth_meters` = 3.7,
  `price_per_day` = 1540,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'motoryacht-55 berth B6 (55×16 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B6';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B7', 12.19, 4.27, 3.6,
  960, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth B7 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B7'
  );

UPDATE `slips`
SET
  `length_meters` = 19.81,
  `width_meters` = 5.49,
  `depth_meters` = 3.9,
  `price_per_day` = 1820,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'megayacht-65 berth B7 (65×18 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B7';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'B8', 18.29, 5.49, 3.75,
  1440, 1, 0, 1, 1,
  100, 'Marina Club Topolobampo berth B8 (fixed)', @dock_b, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_b IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'B8'
  );

UPDATE `slips`
SET
  `length_meters` = 19.81,
  `width_meters` = 5.49,
  `depth_meters` = 4.2,
  `price_per_day` = 1820,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_b,
  `berth_type` = 'fixed',
  `notes` = 'End-tie megayacht-65 B8 (65×18 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'B8';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C1', 9.14, 3.66, 2.9,
  780, 1, 0, 1, 1,
  30, 'Marina Club Topolobampo berth C1 (mooring)', @dock_c, 'mooring', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C1'
  );

UPDATE `slips`
SET
  `length_meters` = 10.97,
  `width_meters` = 3.66,
  `depth_meters` = 2.9,
  `price_per_day` = 936,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_c,
  `berth_type` = 'mooring',
  `notes` = 'cruiser-36 berth C1 (36×12 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C1';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C2', 10.67, 3.96, 3.05,
  910, 1, 0, 1, 1,
  30, 'Marina Club Topolobampo berth C2 (mooring)', @dock_c, 'mooring', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C2'
  );

UPDATE `slips`
SET
  `length_meters` = 12.19,
  `width_meters` = 3.96,
  `depth_meters` = 3.1,
  `price_per_day` = 1040,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_c,
  `berth_type` = 'mooring',
  `notes` = 'sportfisher-40 berth C2 (40×13 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C2';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C3', 12.19, 4.27, 3.2,
  1040, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth C3 (floating)', @dock_c, 'floating', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C3'
  );

UPDATE `slips`
SET
  `length_meters` = 13.72,
  `width_meters` = 4.27,
  `depth_meters` = 3.3,
  `price_per_day` = 1170,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_c,
  `berth_type` = 'floating',
  `notes` = 'sedan-45 berth C3 (45×14 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C3';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C4', 13.72, 4.57, 3.35,
  1170, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth C4 (floating)', @dock_c, 'floating', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C4'
  );

UPDATE `slips`
SET
  `length_meters` = 15.24,
  `width_meters` = 4.57,
  `depth_meters` = 3.5,
  `price_per_day` = 1300,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_c,
  `berth_type` = 'floating',
  `notes` = 'motoryacht-50 berth C4 (50×15 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C4';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C5', 15.24, 4.88, 3.5,
  1300, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth C5 (floating)', @dock_c, 'floating', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C5'
  );

UPDATE `slips`
SET
  `length_meters` = 16.76,
  `width_meters` = 4.88,
  `depth_meters` = 3.7,
  `price_per_day` = 1650,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_c,
  `berth_type` = 'floating',
  `notes` = 'motoryacht-55 berth C5 (55×16 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C5';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C6', 16.76, 5.18, 3.65,
  1430, 1, 0, 1, 1,
  100, 'Marina Club Topolobampo berth C6 (floating)', @dock_c, 'floating', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C6'
  );

UPDATE `slips`
SET
  `length_meters` = 19.81,
  `width_meters` = 5.49,
  `depth_meters` = 3.9,
  `price_per_day` = 1950,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_c,
  `berth_type` = 'floating',
  `notes` = 'megayacht-65 berth C6 (65×18 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C6';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C7', 12.19, 4.27, 3.8,
  1040, 1, 0, 1, 1,
  50, 'Marina Club Topolobampo berth C7 (floating)', @dock_c, 'floating', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C7'
  );

UPDATE `slips`
SET
  `length_meters` = 8.53,
  `width_meters` = 3.05,
  `depth_meters` = 2.5,
  `price_per_day` = 728,
  `power_capacity_amps` = 30,
  `dock_id` = @dock_c,
  `berth_type` = 'floating',
  `notes` = 'runabout berth C7 (28×10 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C7';


INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'C8', 18.29, 5.49, 3.95,
  1560, 1, 0, 1, 1,
  100, 'Marina Club Topolobampo berth C8 (floating)', @dock_c, 'floating', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_c IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'C8'
  );

UPDATE `slips`
SET
  `length_meters` = 19.81,
  `width_meters` = 5.49,
  `depth_meters` = 4.2,
  `price_per_day` = 1950,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_c,
  `berth_type` = 'fixed',
  `notes` = 'End-tie megayacht-65 C8 (65×18 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'C8';



-- Astillero / shipyard slips S1-S8

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S1', 10.67, 3.96, 2.2,
  980, 1, 0, 1, 1,
  50, 'Astillero / shipyard berth S1', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S1'
  );
UPDATE `slips`
SET
  `length_meters` = 9.14,
  `width_meters` = 3.35,
  `depth_meters` = 1.8,
  `price_per_day` = 900,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero haulout-30 S1 (30×11 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S1';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S2', 12.19, 4.27, 2.25,
  1120, 1, 0, 1, 1,
  50, 'Astillero / shipyard berth S2', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S2'
  );
UPDATE `slips`
SET
  `length_meters` = 10.67,
  `width_meters` = 3.66,
  `depth_meters` = 1.9,
  `price_per_day` = 1050,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero haulout-35 S2 (35×12 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S2';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S3', 12.19, 4.27, 2.3,
  1120, 1, 0, 1, 1,
  50, 'Astillero / shipyard berth S3', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S3'
  );
UPDATE `slips`
SET
  `length_meters` = 12.19,
  `width_meters` = 3.96,
  `depth_meters` = 2.0,
  `price_per_day` = 1200,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero travelift-40 S3 (40×13 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S3';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S4', 13.72, 4.57, 2.35,
  1260, 1, 0, 1, 1,
  50, 'Astillero / shipyard berth S4', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S4'
  );
UPDATE `slips`
SET
  `length_meters` = 13.72,
  `width_meters` = 4.27,
  `depth_meters` = 2.1,
  `price_per_day` = 1350,
  `power_capacity_amps` = 50,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero travelift-45 S4 (45×14 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S4';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S5', 13.72, 4.57, 2.4,
  1260, 1, 0, 1, 1,
  50, 'Astillero / shipyard berth S5', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S5'
  );
UPDATE `slips`
SET
  `length_meters` = 15.24,
  `width_meters` = 4.57,
  `depth_meters` = 2.2,
  `price_per_day` = 1500,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero hardstand-50 S5 (50×15 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S5';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S6', 15.24, 4.88, 2.45,
  1400, 1, 0, 1, 1,
  100, 'Astillero / shipyard berth S6', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S6'
  );
UPDATE `slips`
SET
  `length_meters` = 16.76,
  `width_meters` = 4.88,
  `depth_meters` = 2.3,
  `price_per_day` = 1650,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero hardstand-55 S6 (55×16 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S6';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S7', 15.24, 4.88, 2.5,
  1400, 1, 0, 1, 1,
  100, 'Astillero / shipyard berth S7', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S7'
  );
UPDATE `slips`
SET
  `length_meters` = 18.29,
  `width_meters` = 5.18,
  `depth_meters` = 2.4,
  `price_per_day` = 1800,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero hardstand-60 S7 (60×17 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S7';

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `dock_id`, `berth_type`, `created_at`, `updated_at`
)
SELECT
  @topo_id, 'S8', 16.76, 5.18, 2.55,
  1540, 1, 0, 1, 1,
  100, 'Astillero / shipyard berth S8', @dock_sy, 'fixed', NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @dock_sy IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` x WHERE x.`marina_id` = @topo_id AND x.`slip_number` = 'S8'
  );
UPDATE `slips`
SET
  `length_meters` = 21.34,
  `width_meters` = 5.79,
  `depth_meters` = 2.5,
  `price_per_day` = 2100,
  `power_capacity_amps` = 100,
  `dock_id` = @dock_sy,
  `berth_type` = 'fixed',
  `notes` = 'Astillero megayacht-stand-70 S8 (70×19 ft)',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'S8';
-- Slip Studio layout v4 (chart nodes + geo features + map)
-- Built via JSON_ARRAYAGG (avoid CONCAT base64 corruption on TiDB)
DROP TEMPORARY TABLE IF EXISTS `tmp_topo_layout_pos`;
CREATE TEMPORARY TABLE `tmp_topo_layout_pos` (
  `slip_number` varchar(50) NOT NULL,
  `x` int NOT NULL,
  `y` int NOT NULL,
  `w` int NOT NULL,
  `h` int NOT NULL,
  `heading` int NOT NULL,
  `length_m` decimal(8,2) NOT NULL,
  `width_m` decimal(8,2) NOT NULL,
  `ring` json NOT NULL,
  PRIMARY KEY (`slip_number`)
);

INSERT INTO `tmp_topo_layout_pos` (`slip_number`, `x`, `y`, `w`, `h`, `heading`, `length_m`, `width_m`, `ring`) VALUES
('A1', 40, 40, 36, 50, 0, 8.53, 3.05, CAST('[[-109.0609552,25.5983899],[-109.0609552,25.5984665],[-109.0609248,25.5984665],[-109.0609248,25.5983899],[-109.0609552,25.5983899]]' AS JSON)),
('A2', 102, 40, 36, 51, 0, 9.75, 3.35, CAST('[[-109.0608367,25.5983789],[-109.0608367,25.5984665],[-109.0608033,25.5984665],[-109.0608033,25.5983789],[-109.0608367,25.5983789]]' AS JSON)),
('A3', 164, 40, 36, 57, 0, 10.97, 3.66, CAST('[[-109.0607182,25.598368],[-109.0607182,25.5984665],[-109.0606818,25.5984665],[-109.0606818,25.598368],[-109.0607182,25.598368]]' AS JSON)),
('A4', 226, 40, 36, 64, 0, 12.19, 3.96, CAST('[[-109.0605997,25.598357],[-109.0605997,25.5984665],[-109.0605603,25.5984665],[-109.0605603,25.598357],[-109.0605997,25.598357]]' AS JSON)),
('A5', 288, 40, 36, 72, 0, 13.72, 4.27, CAST('[[-109.0604913,25.5983433],[-109.0604913,25.5984665],[-109.0604487,25.5984665],[-109.0604487,25.5983433],[-109.0604913,25.5983433]]' AS JSON)),
('A6', 350, 40, 36, 80, 0, 15.24, 4.57, CAST('[[-109.0604028,25.5983296],[-109.0604028,25.5984665],[-109.0603572,25.5984665],[-109.0603572,25.5983296],[-109.0604028,25.5983296]]' AS JSON)),
('A7', 412, 40, 36, 88, 0, 16.76, 4.88, CAST('[[-109.060334,25.598316],[-109.060334,25.5984665],[-109.060286,25.5984665],[-109.060286,25.598316],[-109.060334,25.598316]]' AS JSON)),
('A8', 20, 40, 120, 44, 90, 19.81, 5.49, CAST('[[-109.0610997,25.5984419],[-109.0609403,25.5984419],[-109.0609403,25.598397],[-109.0610997,25.598397],[-109.0610997,25.5984419]]' AS JSON)),
('B1', 40, 190, 36, 51, 0, 9.75, 3.35, CAST('[[-109.0608767,25.5979489],[-109.0608767,25.5980365],[-109.0608433,25.5980365],[-109.0608433,25.5979489],[-109.0608767,25.5979489]]' AS JSON)),
('B2', 102, 190, 36, 57, 0, 10.97, 3.66, CAST('[[-109.0607582,25.597938],[-109.0607582,25.5980365],[-109.0607218,25.5980365],[-109.0607218,25.597938],[-109.0607582,25.597938]]' AS JSON)),
('B3', 164, 190, 36, 64, 0, 12.19, 3.96, CAST('[[-109.0606397,25.597927],[-109.0606397,25.5980365],[-109.0606003,25.5980365],[-109.0606003,25.597927],[-109.0606397,25.597927]]' AS JSON)),
('B4', 226, 190, 36, 72, 0, 13.72, 4.27, CAST('[[-109.0605263,25.5979133],[-109.0605263,25.5980365],[-109.0604837,25.5980365],[-109.0604837,25.5979133],[-109.0605263,25.5979133]]' AS JSON)),
('B5', 288, 190, 36, 80, 0, 15.24, 4.57, CAST('[[-109.0604228,25.5978996],[-109.0604228,25.5980365],[-109.0603772,25.5980365],[-109.0603772,25.5978996],[-109.0604228,25.5978996]]' AS JSON)),
('B6', 350, 190, 36, 88, 0, 16.76, 4.88, CAST('[[-109.0603393,25.597886],[-109.0603393,25.5980365],[-109.0602907,25.5980365],[-109.0602907,25.597886],[-109.0603393,25.597886]]' AS JSON)),
('B7', 412, 190, 39, 104, 0, 19.81, 5.49, CAST('[[-109.060274,25.5978586],[-109.060274,25.5980365],[-109.060226,25.5980365],[-109.060226,25.5978586],[-109.060274,25.5978586]]' AS JSON)),
('B8', 20, 190, 120, 44, 90, 19.81, 5.49, CAST('[[-109.0610197,25.5980119],[-109.0608603,25.5980119],[-109.0608603,25.597967],[-109.0610197,25.597967],[-109.0610197,25.5980119]]' AS JSON)),
('C1', 40, 340, 36, 57, 0, 10.97, 3.66, CAST('[[-109.0610382,25.597608],[-109.0610382,25.5977065],[-109.0610018,25.5977065],[-109.0610018,25.597608],[-109.0610382,25.597608]]' AS JSON)),
('C2', 102, 340, 36, 64, 0, 12.19, 3.96, CAST('[[-109.0609197,25.597597],[-109.0609197,25.5977065],[-109.0608803,25.5977065],[-109.0608803,25.597597],[-109.0609197,25.597597]]' AS JSON)),
('C3', 164, 340, 36, 72, 0, 13.72, 4.27, CAST('[[-109.0608013,25.5975833],[-109.0608013,25.5977065],[-109.0607587,25.5977065],[-109.0607587,25.5975833],[-109.0608013,25.5975833]]' AS JSON)),
('C4', 226, 340, 36, 80, 0, 15.24, 4.57, CAST('[[-109.0606828,25.5975696],[-109.0606828,25.5977065],[-109.0606372,25.5977065],[-109.0606372,25.5975696],[-109.0606828,25.5975696]]' AS JSON)),
('C5', 288, 340, 36, 88, 0, 16.76, 4.88, CAST('[[-109.0605643,25.597556],[-109.0605643,25.5977065],[-109.0605157,25.5977065],[-109.0605157,25.597556],[-109.0605643,25.597556]]' AS JSON)),
('C6', 350, 340, 39, 104, 0, 19.81, 5.49, CAST('[[-109.0604573,25.5975286],[-109.0604573,25.5977065],[-109.0604027,25.5977065],[-109.0604027,25.5975286],[-109.0604573,25.5975286]]' AS JSON)),
('C7', 412, 340, 36, 50, 0, 8.53, 3.05, CAST('[[-109.0603552,25.5976299],[-109.0603552,25.5977065],[-109.0603248,25.5977065],[-109.0603248,25.5976299],[-109.0603552,25.5976299]]' AS JSON)),
('C8', 20, 340, 120, 44, 90, 19.81, 5.49, CAST('[[-109.0611797,25.5976819],[-109.0610203,25.5976819],[-109.0610203,25.597637],[-109.0611797,25.597637],[-109.0611797,25.5976819]]' AS JSON)),
('S1', 580, 30, 70, 28, 90, 9.14, 3.35, CAST('[[-109.0583255,25.599215],[-109.0582345,25.599215],[-109.0582345,25.599185],[-109.0583255,25.599185],[-109.0583255,25.599215]]' AS JSON)),
('S2', 580, 78, 70, 28, 90, 10.67, 3.66, CAST('[[-109.0583331,25.5993364],[-109.0582269,25.5993364],[-109.0582269,25.5993036],[-109.0583331,25.5993036],[-109.0583331,25.5993364]]' AS JSON)),
('S3', 580, 126, 70, 28, 90, 12.19, 3.96, CAST('[[-109.0583407,25.5994678],[-109.0582193,25.5994678],[-109.0582193,25.5994322],[-109.0583407,25.5994322],[-109.0583407,25.5994678]]' AS JSON)),
('S4', 580, 174, 70, 28, 90, 13.72, 4.27, CAST('[[-109.0583483,25.5995992],[-109.0582117,25.5995992],[-109.0582117,25.5995608],[-109.0583483,25.5995608],[-109.0583483,25.5995992]]' AS JSON)),
('S5', 580, 222, 70, 30, 90, 15.24, 4.57, CAST('[[-109.0583559,25.5997405],[-109.0582041,25.5997405],[-109.0582041,25.5996995],[-109.0583559,25.5996995],[-109.0583559,25.5997405]]' AS JSON)),
('S6', 580, 270, 77, 32, 90, 16.76, 4.88, CAST('[[-109.0583635,25.5998819],[-109.0581965,25.5998819],[-109.0581965,25.5998381],[-109.0583635,25.5998381],[-109.0583635,25.5998819]]' AS JSON)),
('S7', 580, 318, 84, 34, 90, 18.29, 5.18, CAST('[[-109.0583696,25.6000233],[-109.0581904,25.6000233],[-109.0581904,25.5999767],[-109.0583696,25.5999767],[-109.0583696,25.6000233]]' AS JSON)),
('S8', 580, 366, 98, 38, 90, 21.34, 5.79, CAST('[[-109.0583696,25.6001647],[-109.0581904,25.6001647],[-109.0581904,25.6001153],[-109.0583696,25.6001153],[-109.0583696,25.6001647]]' AS JSON));

SET @layout_json := (
  SELECT JSON_OBJECT(
    'schemaVersion', 4,
    'viewport', JSON_OBJECT('x', 0, 'y', 0, 'scale', 1),
    'map', JSON_OBJECT('lat', 25.59825, 'lng', -109.05970, 'zoom', 18, 'basemap', 'satellite'),
    'lanes', CAST('[
      {"id":"topo-basin-1","name":"Basin","x":16,"y":16,"width":520,"height":440,"color":"#0c4a6e","figureType":"rect"},
      {"id":"topo-pier-a","name":"Muelle A","x":28,"y":28,"width":480,"height":22,"color":"#1d4ed8","figureType":"pier"},
      {"id":"topo-pier-b","name":"Muelle B","x":28,"y":168,"width":480,"height":22,"color":"#0f766e","figureType":"pier"},
      {"id":"topo-pier-c","name":"Muelle C","x":28,"y":308,"width":480,"height":22,"color":"#0369a1","figureType":"pier"},
      {"id":"topo-shipyard","name":"Astillero","x":560,"y":28,"width":160,"height":420,"color":"#7c2d12","figureType":"rect"}
    ]' AS JSON),
    'nodes', (
      SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
          'slipId', s.id,
          'x', p.x,
          'y', p.y,
          'width', p.w,
          'height', p.h,
          'rotation', 0
        )
      )
      FROM slips s
      INNER JOIN tmp_topo_layout_pos p ON p.slip_number = s.slip_number
      WHERE s.marina_id = @topo_id
    ),
    'features', (
      SELECT JSON_ARRAYAGG(
        JSON_OBJECT(
          'slipId', s.id,
          'kind', 'rect',
          'coordinates', p.ring,
          'headingDeg', p.heading,
          'lengthMeters', p.length_m,
          'widthMeters', p.width_m
        )
      )
      FROM slips s
      INNER JOIN tmp_topo_layout_pos p ON p.slip_number = s.slip_number
      WHERE s.marina_id = @topo_id
    )
  )
);

INSERT INTO `marina_slip_layouts`
  (`marina_id`, `layout_json`, `version`, `updated_by_host_id`, `created_at`, `updated_at`)
SELECT @topo_id, @layout_json, 1, @host1_id, NOW(), NOW()
WHERE @topo_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `marina_slip_layouts` x WHERE x.`marina_id` = @topo_id);

UPDATE `marina_slip_layouts`
SET
  `layout_json` = @layout_json,
  `version` = `version` + 1,
  `updated_by_host_id` = @host1_id,
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id;

-- Points of interest
INSERT INTO `points` (`marina_id`, `point_type_id`, `name`, `description`, `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`)
SELECT @topo_id, 9, 'Club WiFi', 'Guest WiFi at Marina Club Topolobampo.', 25.5979441, -109.0601184, 1, 1, NOW(), NOW()
WHERE @topo_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM `points` p WHERE p.`marina_id`=@topo_id AND p.`name`='Club WiFi');

INSERT INTO `points` (`marina_id`, `point_type_id`, `name`, `description`, `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`)
SELECT @topo_id, 8, 'Showers and restrooms', 'Club bathrooms and showers.', 25.5980500, -109.0600000, 1, 1, NOW(), NOW()
WHERE @topo_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM `points` p WHERE p.`marina_id`=@topo_id AND p.`name`='Showers and restrooms');

-- Demo status colors (Live Ops): booked / blocked / inactive covering CURDATE()
SET @guest_id := (SELECT `id` FROM `users` WHERE LOWER(`email`) = 'axgoomez@gmail.com' LIMIT 1);
SET @boat_id := (
  SELECT `id` FROM `boats` WHERE `owner_id` = @guest_id AND `is_active` = 1 ORDER BY `id` ASC LIMIT 1
);
SET @slip_a3 := (SELECT `id` FROM `slips` WHERE `marina_id` = @topo_id AND `slip_number` = 'A3' LIMIT 1);
SET @slip_b5 := (SELECT `id` FROM `slips` WHERE `marina_id` = @topo_id AND `slip_number` = 'B5' LIMIT 1);
SET @slip_a5 := (SELECT `id` FROM `slips` WHERE `marina_id` = @topo_id AND `slip_number` = 'A5' LIMIT 1);
SET @slip_c1 := (SELECT `id` FROM `slips` WHERE `marina_id` = @topo_id AND `slip_number` = 'C1' LIMIT 1);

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
  @guest_id, @topo_id, @slip_a3, @boat_id,
  DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 4 DAY), 5,
  880.00, 4400.00, 0.00, 0.00, 5104.00,
  'confirmed', 0, NULL,
  'slip', 'per_foot_tiered', 40.00, 22.5000,
  704.00, 0.1600, 'crm', @host1_id,
  'DEMO_TOPO_TB01', 0, NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @guest_id IS NOT NULL AND @boat_id IS NOT NULL AND @slip_a3 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b WHERE b.`marina_id` = @topo_id AND b.`special_requests` = 'DEMO_TOPO_TB01'
  );

UPDATE `bookings`
SET
  `check_in_date` = DATE_SUB(CURDATE(), INTERVAL 1 DAY),
  `check_out_date` = DATE_ADD(CURDATE(), INTERVAL 4 DAY),
  `total_days` = 5,
  `status` = 'confirmed',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `special_requests` = 'DEMO_TOPO_TB01';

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
  @guest_id, @topo_id, @slip_b5, @boat_id,
  CURDATE(), DATE_ADD(CURDATE(), INTERVAL 3 DAY), 3,
  1200.00, 3600.00, 0.00, 0.00, 4176.00,
  'pending_approval', 1, NULL,
  'slip', 'per_foot_tiered', 50.00, 22.5000,
  576.00, 0.1600, 'crm', @host1_id,
  'DEMO_TOPO_TB02', 0, NOW(), NOW()
WHERE @topo_id IS NOT NULL AND @guest_id IS NOT NULL AND @boat_id IS NOT NULL AND @slip_b5 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `bookings` b WHERE b.`marina_id` = @topo_id AND b.`special_requests` = 'DEMO_TOPO_TB02'
  );

UPDATE `bookings`
SET
  `check_in_date` = CURDATE(),
  `check_out_date` = DATE_ADD(CURDATE(), INTERVAL 3 DAY),
  `total_days` = 3,
  `status` = 'pending_approval',
  `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `special_requests` = 'DEMO_TOPO_TB02';

-- Blocked: C1 today
SET @block_user_id := (
  SELECT `id` FROM `users` WHERE LOWER(`email`) = 'axgoomez@gmail.com' LIMIT 1
);

INSERT INTO `blocked_dates` (
  `marina_id`, `slip_id`, `blocked_date`, `reason`, `created_by`, `created_at`, `is_all_day`
)
SELECT
  @topo_id,
  @slip_c1,
  CURDATE(),
  'DEMO_TOPO_BLOCK',
  @block_user_id,
  NOW(),
  1
WHERE @topo_id IS NOT NULL
  AND @block_user_id IS NOT NULL
  AND @slip_c1 IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `blocked_dates` b
    WHERE b.`marina_id` = @topo_id AND b.`reason` = 'DEMO_TOPO_BLOCK'
  );

UPDATE `blocked_dates`
SET `blocked_date` = CURDATE()
WHERE `marina_id` = @topo_id AND `reason` = 'DEMO_TOPO_BLOCK';

-- Inactive: A5
UPDATE `slips`
SET `is_available` = 0, `updated_at` = NOW()
WHERE `marina_id` = @topo_id AND `slip_number` = 'A5';

UPDATE `marinas`
SET
  `total_slips` = (SELECT COUNT(*) FROM `slips` s WHERE s.`marina_id` = @topo_id),
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @topo_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `updated_at` = NOW()
WHERE `id` = @topo_id;

SELECT
  m.id, m.slug, m.name, m.city, m.currency_code, m.is_featured, m.is_directory_only,
  m.contact_email, m.latitude, m.longitude, m.total_slips,
  (SELECT COUNT(*) FROM slips s WHERE s.marina_id = m.id) AS slip_count,
  (SELECT COUNT(*) FROM marina_docks d WHERE d.marina_id = m.id) AS dock_count,
  (SELECT COUNT(*) FROM marina_pricing_tiers t WHERE t.marina_id = m.id) AS tier_count,
  (SELECT COUNT(*) FROM marina_season_rates r WHERE r.marina_id = m.id) AS season_count,
  (SELECT COUNT(*) FROM marina_pre_checkout_steps pcs WHERE pcs.marina_id = m.id) AS step_count,
  (SELECT COUNT(*) FROM bookings b WHERE b.marina_id = m.id AND b.special_requests LIKE 'DEMO_TOPO_%') AS demo_bookings,
  (SELECT JSON_LENGTH(layout_json, '$.nodes') FROM marina_slip_layouts l WHERE l.marina_id = m.id) AS layout_nodes,
  (SELECT JSON_LENGTH(layout_json, '$.features') FROM marina_slip_layouts l WHERE l.marina_id = m.id) AS layout_features,
  (SELECT GROUP_CONCAT(h.email ORDER BY h.email) FROM marina_hosts mh
     INNER JOIN hosts h ON h.id = mh.host_id WHERE mh.marina_id = m.id) AS host_emails
FROM marinas m
WHERE m.slug = 'marina-topolobampo';
