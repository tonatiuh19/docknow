-- Replace Marina El Cid Mazatlán slips from official muelles inventory (A/B/C).
-- CSV columns are feet (ancho/largo/profundidad at tide 0); stored as meters.
-- Daily rates are unique per slip (seeded random, length-weighted).
-- Safe to run multiple times: deletes El Cid slips then reinserts this inventory.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

DELETE FROM `marina_slip_layouts`
WHERE `marina_id` = @elcid_id;

DELETE FROM `slips`
WHERE `marina_id` = @elcid_id;

INSERT INTO `slips` (
  `marina_id`, `slip_number`, `length_meters`, `width_meters`, `depth_meters`,
  `price_per_day`, `is_available`, `is_reserved`, `has_power`, `has_water`,
  `power_capacity_amps`, `notes`, `created_at`, `updated_at`
) VALUES
  (@elcid_id, 'A1', 9.75, 5.49, 1.52, 64.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 1. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A2', 18.59, 5.49, 2.13, 121.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 2. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A3', 9.75, 5.49, 1.52, 51.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 3. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A4', 18.59, 5.49, 2.13, 125.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 4. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A5', 9.75, 5.49, 1.52, 46.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 5. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A6', 18.59, 5.49, 2.13, 138.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 6. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A7', 9.75, 5.49, 1.52, 53.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 7. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A8', 18.59, 5.49, 2.13, 98.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 8. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A9', 9.75, 5.49, 1.52, 61.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 9. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A10', 18.59, 5.49, 2.13, 91.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 10. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A11', 9.75, 5.49, 1.52, 38.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 11. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A12', 18.59, 5.49, 2.13, 132.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 12. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A13', 9.75, 5.49, 1.52, 40.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 13. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A14', 18.59, 5.49, 2.13, 114.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 14. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A15', 9.75, 5.49, 1.52, 50.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 15. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A16', 18.59, 5.49, 2.13, 137.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 16. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A17', 9.75, 5.49, 1.52, 47.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 17. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A18', 18.59, 5.49, 2.13, 94.00, 1, 0, 1, 1, 50, 'MUELLE A puesto 18. 61 × 18 ft, 7 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A19', 9.75, 5.49, 1.52, 65.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 19. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A21', 9.75, 5.49, 1.52, 35.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 21. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A20-22', 36.58, 5.49, 2.74, 220.00, 1, 0, 1, 1, 100, 'MUELLE A puesto 20-22. 120 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A23', 9.75, 5.49, 1.52, 44.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 23. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A25', 9.75, 5.49, 1.52, 39.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 25. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'A27', 9.75, 5.49, 1.52, 54.00, 1, 0, 1, 1, 30, 'MUELLE A puesto 27. 32 × 18 ft, 5 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B1', 21.64, 5.49, 2.74, 111.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 1. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B2', 12.50, 5.49, 2.44, 56.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 2. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B3', 21.64, 5.49, 2.74, 123.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 3. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B4', 12.50, 5.49, 2.44, 67.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 4. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B5', 21.64, 5.49, 2.74, 120.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 5. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B6', 12.50, 5.49, 2.44, 58.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 6. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B7', 21.64, 5.49, 2.74, 134.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 7. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B8', 12.50, 5.49, 2.44, 71.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 8. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B9', 21.64, 5.49, 2.74, 130.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 9. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B10', 12.50, 5.49, 2.44, 77.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 10. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B11', 21.64, 5.49, 2.74, 126.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 11. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B12', 12.50, 5.49, 2.44, 52.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 12. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B13', 21.64, 5.49, 2.74, 160.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 13. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B14', 12.50, 5.49, 2.44, 72.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 14. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B15', 21.64, 5.49, 2.74, 133.00, 1, 0, 1, 1, 50, 'MUELLE B puesto 15. 71 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B16', 12.50, 5.49, 2.44, 49.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 16. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B17', 24.69, 5.49, 2.74, 153.00, 1, 0, 1, 1, 100, 'MUELLE B puesto 17. 81 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B18', 12.50, 5.49, 2.44, 68.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 18. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B19', 24.69, 5.49, 2.74, 136.00, 1, 0, 1, 1, 100, 'MUELLE B puesto 19. 81 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B20', 12.50, 5.49, 2.44, 55.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 20. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B21', 30.48, 5.49, 2.74, 155.00, 1, 0, 1, 1, 100, 'MUELLE B puesto 21. 100 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B22', 12.50, 5.49, 2.44, 48.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 22. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B23', 30.48, 5.49, 2.74, 176.00, 1, 0, 1, 1, 100, 'MUELLE B puesto 23. 100 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B24', 12.50, 5.49, 2.44, 57.00, 1, 0, 1, 1, 30, 'MUELLE B puesto 24. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'B25', 36.58, 5.49, 2.74, 221.00, 1, 0, 1, 1, 100, 'MUELLE B puesto 25. 120 × 18 ft, 9 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C1', 12.50, 5.49, 2.44, 69.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 1. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C2', 12.50, 5.49, 2.44, 78.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 2. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C3', 12.50, 5.49, 2.44, 59.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 3. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C4', 12.50, 5.49, 2.44, 60.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 4. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C5', 12.50, 5.49, 2.44, 73.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 5. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C6', 12.50, 5.49, 2.44, 74.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 6. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C7', 12.50, 5.49, 2.44, 62.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 7. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C8', 12.50, 5.49, 2.44, 70.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 8. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C9', 12.50, 5.49, 2.44, 66.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 9. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C10', 12.50, 5.49, 2.44, 79.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 10. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C11', 12.50, 5.49, 2.44, 63.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 11. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C12', 12.50, 5.49, 2.44, 75.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 12. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C13', 12.50, 5.49, 2.44, 76.00, 1, 0, 1, 1, 30, 'MUELLE C puesto 13. 41 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C14', 15.54, 5.49, 2.44, 80.00, 1, 0, 1, 1, 50, 'MUELLE C puesto 14. 51 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW()),
  (@elcid_id, 'C15', 15.54, 5.49, 2.44, 81.00, 1, 0, 1, 1, 50, 'MUELLE C puesto 15. 51 × 18 ft, 8 ft depth at tide 0.', NOW(), NOW());

UPDATE `marinas`
SET
  `max_boat_length_meters` = 36.58,
  `max_boat_draft_meters` = 2.74,
  `total_slips` = (
    SELECT COUNT(*) FROM `slips` s WHERE s.`marina_id` = @elcid_id
  ),
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @elcid_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `price_per_day` = (
    SELECT ROUND(AVG(s.`price_per_day`), 2) FROM `slips` s WHERE s.`marina_id` = @elcid_id
  ),
  `updated_at` = NOW()
WHERE `id` = @elcid_id;
