-- Enable Marina El Cid Mazatlán as a bookable DockNow marina.
-- Sources: https://elcidmarinas.com/destination/mazatlan/
--          https://elcidmarinas.com/destination/mazatlan/slips/
-- Photos: official Mazatlán marina gallery from elcidmarinas.com,
--         hosted in public/marinas/el-cid-mazatlan/
-- Safe to run multiple times.

-- TiDB defaults to utf8mb4_0900_ai_ci; table columns use utf8mb4_unicode_ci.
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

-- 1) Replace placeholder directory data with published marina facts
UPDATE `marinas`
SET
  `description` = 'Resort marina in Mazatlán with 120 floating concrete slips for vessels 25–120 ft. Breakwater-protected inlet with about 15 ft (4.6 m) depth and a 2.5 ft average tide. Diesel and gasoline fuel docks, pump-out, 30/50/100A power, WiFi, showers, laundry, and 24-hour security. Transient Port Captain check-in is on site; monitors VHF 16. Guests have El Cid resort, beach club, and La Marina restaurant access. Entrance: N 23° 16.062′ W 106° 28.119′. Published 1–30 day transient rates (USD, tax extra, electricity extra): $1.25/ft up to 59 ft, $1.70/ft at 60 ft+. US/CAN toll-free 1-855-513-4080.',
  `price_per_day` = 50.00,
  `address` = 'Avenida Camarón Sábalo S/N',
  `postal_code` = '82110',
  `latitude` = 23.26770000,
  `longitude` = -106.46865000,
  `contact_name` = 'Marina Office',
  `contact_email` = 'marinaelcidmazatlan@elcid.com.mx',
  `contact_phone` = '+52 669 916 3468',
  `website_url` = 'https://elcidmarinas.com/destination/mazatlan/',
  `cover_image_url` = '/marinas/el-cid-mazatlan/cover.jpg',
  `gallery_image_urls` = JSON_ARRAY(
    '/marinas/el-cid-mazatlan/channel.jpg',
    '/marinas/el-cid-mazatlan/harbor-master.jpg',
    '/marinas/el-cid-mazatlan/entrance.jpg',
    '/marinas/el-cid-mazatlan/grounds.jpg',
    '/marinas/el-cid-mazatlan/docks.jpg'
  ),
  `total_slips` = 120,
  `max_boat_length_meters` = 36.58,
  `max_boat_draft_meters` = 4.57,
  `is_active` = 1,
  `is_featured` = 1,
  `is_directory_only` = 0,
  `updated_at` = NOW()
WHERE `id` = @elcid_id;

-- 2) Features from published amenities (fuel, pump-out, transients, long-stay / liveaboard)
UPDATE `marina_features`
SET
  `has_fuel_dock` = 1,
  `has_pump_out` = 1,
  `has_haul_out` = 0,
  `has_boat_ramp` = 0,
  `has_dry_storage` = 0,
  `has_live_aboard` = 1,
  `accepts_transients` = 1,
  `accepts_megayachts` = 0,
  `updated_at` = NOW()
WHERE `marina_id` = @elcid_id;

-- 3) Add 24h security + laundry if missing
INSERT INTO `marina_amenities` (`marina_id`, `amenity_id`)
SELECT @elcid_id, a.`amenity_id`
FROM (
  SELECT 7 AS `amenity_id`
  UNION ALL SELECT 9
) a
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_amenities` ma
    WHERE ma.`marina_id` = @elcid_id AND ma.`amenity_id` = a.`amenity_id`
  );

-- 4) Inlet / basin depth (official ~15 ft)
UPDATE `seabeds`
SET
  `description` = 'Protected inlet marina; floating concrete docks rise with the tide. Breakwater shelters the basin from northeast and southeast winds.',
  `depth_meters` = 4.57,
  `notes` = 'Official inlet and marina depth about 15 ft (~4.6 m). Average tide 2.5 ft. Entrance N 23° 16.062′ W 106° 28.119′.'
WHERE `marina_id` = @elcid_id
  AND `anchorage_id` IS NULL;

-- 5) Seed representative bookable slips from published 1–30 day per-foot rates
--    ≤59 ft = $1.25/ft/day; ≥60 ft = $1.70/ft/day. Electricity extra. Depth ~15 ft.
INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
)
SELECT
  @elcid_id,
  v.`slip_number`,
  v.`length_meters`,
  v.`width_meters`,
  4.57,
  v.`price_per_day`,
  1, 0, 1, 1,
  v.`power_capacity_amps`,
  v.`notes`,
  NOW(), NOW()
FROM (
  SELECT 'A1' AS `slip_number`,  7.62 AS `length_meters`, 3.05 AS `width_meters`,  31.25 AS `price_per_day`,  30 AS `power_capacity_amps`,
         '25 ft · 1–30 day transient at $1.25/ft. Electricity extra.' AS `notes`
  UNION ALL SELECT 'A2',  9.14, 3.66,  37.50,  30, '30 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'A3', 10.67, 3.96,  43.75,  30, '35 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'A4', 12.19, 4.27,  50.00,  50, '40 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'A5', 12.19, 4.27,  50.00,  50, '40 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'A6', 13.72, 4.57,  56.25,  50, '45 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'B1', 15.24, 4.88,  62.50,  50, '50 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'B2', 15.24, 4.88,  62.50,  50, '50 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'B3', 16.76, 5.18,  68.75,  50, '55 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'B4', 17.98, 5.49,  73.75, 100, '59 ft · 1–30 day transient at $1.25/ft. Electricity extra.'
  UNION ALL SELECT 'C1', 18.29, 5.49, 102.00, 100, '60 ft · 1–30 day transient at $1.70/ft. Electricity extra.'
  UNION ALL SELECT 'C2', 21.34, 6.10, 119.00, 100, '70 ft · 1–30 day transient at $1.70/ft. Electricity extra.'
  UNION ALL SELECT 'C3', 24.38, 6.71, 136.00, 100, '80 ft · 1–30 day transient at $1.70/ft. Electricity extra.'
  UNION ALL SELECT 'D1', 30.48, 7.32, 170.00, 100, '100 ft · 1–30 day transient at $1.70/ft. Electricity extra.'
  UNION ALL SELECT 'D2', 36.58, 8.53, 204.00, 100, '120 ft · 1–30 day transient at $1.70/ft. Electricity extra.'
) v
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` s
    WHERE s.`marina_id` = @elcid_id AND s.`slip_number` = v.`slip_number`
  );

-- 6) Slip day pricing (typical 40 ft at published $1.25/ft)
INSERT INTO `marina_service_type_pricing` (
  `marina_id`, `service_type`, `price_per_day`, `is_available`, `description`,
  `created_at`, `updated_at`
)
SELECT
  @elcid_id, 'slip', 50.00, 1,
  'Transient slip, 1–30 days. Published rates: $1.25/ft up to 59 ft, $1.70/ft at 60 ft+. Tax and electricity extra.',
  NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` p
    WHERE p.`marina_id` = @elcid_id AND p.`service_type` = 'slip'
  );

UPDATE `marina_service_type_pricing`
SET
  `price_per_day` = 50.00,
  `is_available` = 1,
  `description` = 'Transient slip, 1–30 days. Published rates: $1.25/ft up to 59 ft, $1.70/ft at 60 ft+. Tax and electricity extra.',
  `updated_at` = NOW()
WHERE `marina_id` = @elcid_id AND `service_type` = 'slip';

-- Keep listed availability in sync with seeded inventory (marina has 120 slips total)
UPDATE `marinas`
SET
  `total_slips` = 120,
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @elcid_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `updated_at` = NOW()
WHERE `id` = @elcid_id;

-- Quick verify
SELECT
  m.id,
  m.slug,
  m.is_directory_only,
  m.is_active,
  m.is_featured,
  m.address,
  m.contact_email,
  m.contact_phone,
  m.latitude,
  m.longitude,
  m.total_slips,
  m.available_slips,
  m.price_per_day,
  (SELECT COUNT(*) FROM slips s WHERE s.marina_id = m.id) AS slip_count,
  (SELECT COUNT(*) FROM marina_pre_checkout_steps pcs
     WHERE pcs.marina_id = m.id AND LOWER(TRIM(pcs.title)) = 'mexico fmm concierge') AS fmm_steps
FROM marinas m
WHERE m.slug = 'marina-el-cid-mazatlan';
