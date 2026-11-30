-- Rename El Cid A/B/C slip numbers to Muelle1 / Muelle2 / Muelle3.
-- Safe to run multiple times (only rewrites A*, B*, C* prefixes).

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

UPDATE `slips`
SET
  `slip_number` = CASE
    WHEN `slip_number` LIKE 'A%' THEN CONCAT('Muelle1-', SUBSTRING(`slip_number`, 2))
    WHEN `slip_number` LIKE 'B%' THEN CONCAT('Muelle2-', SUBSTRING(`slip_number`, 2))
    WHEN `slip_number` LIKE 'C%' THEN CONCAT('Muelle3-', SUBSTRING(`slip_number`, 2))
    ELSE `slip_number`
  END,
  `notes` = REPLACE(REPLACE(REPLACE(
    IFNULL(`notes`, ''),
    'MUELLE A', 'Muelle 1'),
    'MUELLE B', 'Muelle 2'),
    'MUELLE C', 'Muelle 3'),
  `updated_at` = NOW()
WHERE `marina_id` = @elcid_id
  AND (
    `slip_number` LIKE 'A%'
    OR `slip_number` LIKE 'B%'
    OR `slip_number` LIKE 'C%'
  );

DELETE FROM `marina_slip_layouts`
WHERE `marina_id` = @elcid_id;
