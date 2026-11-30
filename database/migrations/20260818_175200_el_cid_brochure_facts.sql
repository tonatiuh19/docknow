-- Complement Marina El Cid Mazatlán from "The World of El Cid Marinas" brochure.
-- Image PDF: El Cid Resorts pair of marinas (Mazatlán + Cancún Riviera Maya).
-- Mazatlán facts used here; Cancún is not seeded.
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

-- Brochure: 125 vessels, 25–120 ft, floating concrete docks, ~15 ft depth,
-- 2.5 ft tide, hurricane-hole breakwater, VHF 16, resort guest privileges.
UPDATE `marinas`
SET
  `description` = 'El Cid Marina Mazatlán is a full-service inlet marina on Mexico’s Pacific, part of El Cid Resorts’ pair of marinas (with Cancún Riviera Maya). About 125 slips on stable floating concrete docks that rise with the tide, for yachts and sailboats 25–120 ft. Breakwater-protected hurricane hole against northeast and southeast winds. Inlet and basin depth about 15 ft (4.6 m); average tide 2.5 ft (under 1 m). Diesel and gasoline fuel dock, pump-out, 30/50/100A shore power, fresh water, cable TV, dock carts, lockers, ice, WiFi, laundry, restrooms, showers, bait & tackle, and 24-hour security with fire stations. Transient Port Captain on site; monitors VHF 16. Charter fleets for sportfishing, sailing, snorkeling, day cruises, and ecological tours. Free parking; 24-hour taxi; car, motorcycle, and bicycle rentals; free shuttle to El Cid Golf & Country Club and the four El Cid resort hotels; bus stop at the marina entrance. Guests have access to La Marina Restaurant (room service with a dock rental), bars and lounges, championship golf, nine tennis courts, fitness center, spa, and salon. Entrance near Los Cerritos Beach: N 23° 16.062′ W 106° 28.119′.',
  `total_slips` = 125,
  `contact_name` = 'Harbor Master / Port Captain',
  `updated_at` = NOW()
WHERE `id` = @elcid_id;

UPDATE `seabeds`
SET
  `description` = 'Inlet marina with floating concrete docks that rise with the tide. Breakwater-protected hurricane hole against northeast and southeast winds.',
  `depth_meters` = 4.57,
  `notes` = 'Brochure: inlet and marina depth about 15 ft (~4.6 m / 5 m). Average tide 2.5 ft (less than 1 m). Entrance N 23° 16.062′ W 106° 28.119′ near Los Cerritos Beach; inland harbor inside the basin. Channel marked with red, green, and white lights.'
WHERE `marina_id` = @elcid_id
  AND `anchorage_id` IS NULL;

-- Standard brochure amenities (ids 1–10 already exist in amenity_types)
INSERT INTO `marina_amenities` (`marina_id`, `amenity_id`)
SELECT @elcid_id, a.`amenity_id`
FROM (
  SELECT 1 AS `amenity_id` UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
  UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8
  UNION ALL SELECT 9 UNION ALL SELECT 10
) a
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_amenities` ma
    WHERE ma.`marina_id` = @elcid_id AND ma.`amenity_id` = a.`amenity_id`
  );

-- Map points from the brochure (Harbor Master, fuel, pump-out, restaurant, chandlery)
INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 1, 'Fuel dock',
  'Diesel and gasoline available at the marina fuel dock.',
  23.26785000, -106.46840000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'Fuel dock'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 2, 'Pump-out station',
  'Waste pump-out station on the docks.',
  23.26790000, -106.46820000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'Pump-out station'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 3, 'La Marina Restaurant',
  'On-site restaurant, bars, and lounges at El Cid Marina Hotel. Room service available with a dock rental.',
  23.26810000, -106.46800000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'La Marina Restaurant'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 5, 'Bait and tackle shop',
  'On-site bait and tackle / marine supplies. Charter fleets for sportfishing, sailing, snorkeling, and day cruises.',
  23.26795000, -106.46790000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'Bait and tackle shop'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 7, 'Laundry',
  'Guest laundry facilities at the marina.',
  23.26820000, -106.46785000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'Laundry'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 8, 'Showers and restrooms',
  'Bathrooms and showers on site.',
  23.26825000, -106.46780000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'Showers and restrooms'
  );

INSERT INTO `points` (
  `marina_id`, `point_type_id`, `name`, `description`,
  `latitude`, `longitude`, `is_public`, `is_active`, `created_at`, `updated_at`
)
SELECT @elcid_id, 9, 'WiFi',
  'Wireless high-speed internet at the docks.',
  23.26770000, -106.46865000, 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `points` p WHERE p.`marina_id` = @elcid_id AND p.`name` = 'WiFi'
  );

SELECT
  m.id,
  m.slug,
  m.total_slips,
  m.available_slips,
  m.contact_name,
  LEFT(m.description, 180) AS description_start,
  (SELECT COUNT(*) FROM marina_amenities a WHERE a.marina_id = m.id) AS amenity_count,
  (SELECT COUNT(*) FROM points p WHERE p.marina_id = m.id) AS point_count
FROM marinas m
WHERE m.slug = 'marina-el-cid-mazatlan';
