-- Enable IGY Marina Cabo San Lucas for FMM booking tests.
-- Makes Cabo bookable on DockNow and seeds a few available slips.
-- Safe to run multiple times.

-- 1) Directory listing → bookable
UPDATE `marinas`
SET
  `is_directory_only` = 0,
  `is_active` = 1,
  `available_slips` = GREATEST(COALESCE(`available_slips`, 0), 3),
  `total_slips` = GREATEST(COALESCE(`total_slips`, 0), 3),
  `updated_at` = NOW()
WHERE `slug` = 'igy-marina-cabo-san-lucas';

SET @cabo_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'igy-marina-cabo-san-lucas' LIMIT 1
);

-- 2) Seed test slips if none exist for Cabo
INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
)
SELECT
  @cabo_id, 'A1', 12.00, 4.00, 4.00,
  220.00, 1, 0, 1, 1,
  50, 'FMM test slip', NOW(), NOW()
WHERE @cabo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` s WHERE s.`marina_id` = @cabo_id AND s.`slip_number` = 'A1'
  );

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
)
SELECT
  @cabo_id, 'A2', 15.00, 5.00, 5.00,
  280.00, 1, 0, 1, 1,
  100, 'FMM test slip', NOW(), NOW()
WHERE @cabo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` s WHERE s.`marina_id` = @cabo_id AND s.`slip_number` = 'A2'
  );

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
)
SELECT
  @cabo_id, 'B1', 18.00, 6.00, 5.50,
  350.00, 1, 0, 1, 1,
  200, 'FMM test slip (larger)', NOW(), NOW()
WHERE @cabo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `slips` s WHERE s.`marina_id` = @cabo_id AND s.`slip_number` = 'B1'
  );

-- 3) Ensure slip day pricing exists
INSERT INTO `marina_service_type_pricing` (
  `marina_id`, `service_type`, `price_per_day`, `is_available`, `description`,
  `created_at`, `updated_at`
)
SELECT
  @cabo_id, 'slip', 220.00, 1, 'Transient slip berth', NOW(), NOW()
WHERE @cabo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_service_type_pricing` p
    WHERE p.`marina_id` = @cabo_id AND p.`service_type` = 'slip'
  );

-- Quick verify
SELECT
  m.id,
  m.slug,
  m.is_directory_only,
  m.is_active,
  (SELECT COUNT(*) FROM slips s WHERE s.marina_id = m.id) AS slip_count,
  (SELECT COUNT(*) FROM marina_pre_checkout_steps pcs
     WHERE pcs.marina_id = m.id AND LOWER(TRIM(pcs.title)) = 'mexico fmm concierge') AS fmm_steps
FROM marinas m
WHERE m.slug = 'igy-marina-cabo-san-lucas';
