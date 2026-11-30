-- Keep Marina El Coral Ensenada slips identical to Marina El Cid Mazatlán.
-- Also used with scripts/clone-el-coral-slip-layout.ts to copy the dock map.
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);
SET @coral_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-coral-ensenada' LIMIT 1
);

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

UPDATE `slips` dest
INNER JOIN `slips` src
  ON src.`marina_id` = @elcid_id
 AND src.`slip_number` = dest.`slip_number`
SET
  dest.`length_meters` = src.`length_meters`,
  dest.`width_meters` = src.`width_meters`,
  dest.`depth_meters` = src.`depth_meters`,
  dest.`price_per_day` = src.`price_per_day`,
  dest.`is_available` = src.`is_available`,
  dest.`is_reserved` = src.`is_reserved`,
  dest.`has_power` = src.`has_power`,
  dest.`has_water` = src.`has_water`,
  dest.`power_capacity_amps` = src.`power_capacity_amps`,
  dest.`notes` = src.`notes`,
  dest.`updated_at` = NOW()
WHERE dest.`marina_id` = @coral_id;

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
  (SELECT COUNT(*) FROM slips WHERE marina_id = @elcid_id) AS elcid_slips,
  (SELECT COUNT(*) FROM slips WHERE marina_id = @coral_id) AS coral_slips;
