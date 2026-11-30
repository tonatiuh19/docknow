-- Refresh Marina Vallarta listing copy + pricing from marina-vallarta.com.mx
-- Photos are served from /marinas/marina-vallarta/* (replaced with official site assets).
-- Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @vallarta_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-vallarta' LIMIT 1
);

SET @min_slip := (
  SELECT MIN(`price_per_day`) FROM `slips` WHERE `marina_id` = @vallarta_id
);

UPDATE `marinas`
SET
  `name` = 'Marina Vallarta',
  `description` = 'Marina Vallarta (operated by Bay View Grand) is a prime-location marina in the heart of Puerto Vallarta, Jalisco — the premier marina on Banderas Bay. The facility offers about 354 slips for vessels up to approximately 160 ft, with pump-out, shore power, potable water, oil disposal, dry dock, regional Wi‑Fi, and a fuel station at the entrance channel. Hotels, restaurants, and bars are on-site; the international airport is about 3 minutes away and downtown Puerto Vallarta about 10 minutes. Harbor Master: Lic. Pablo Fernández G. VHF 16/18. Bookable DockNow inventory currently lists transient slips for online reservation.',
  `city` = 'Puerto Vallarta',
  `state` = 'Jalisco',
  `country` = 'Mexico',
  `address` = 'Paseo de la Marina S/N Interior #3, Col. Marina Vallarta',
  `postal_code` = '48335',
  `latitude` = 20.65438300,
  `longitude` = -105.24554700,
  `contact_name` = 'Lic. Pablo Fernández G.',
  `contact_email` = 'info@marinavallarta.com.mx',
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
  `price_per_day` = COALESCE(@min_slip, `price_per_day`),
  `total_slips` = (SELECT COUNT(*) FROM `slips` s WHERE s.`marina_id` = @vallarta_id),
  `available_slips` = (
    SELECT COUNT(*) FROM `slips` s
    WHERE s.`marina_id` = @vallarta_id AND s.`is_available` = 1 AND s.`is_reserved` = 0
  ),
  `updated_at` = NOW()
WHERE `id` = @vallarta_id
  AND @vallarta_id IS NOT NULL;

-- Slip card "from $X / night" should track real slip inventory, not the per-foot rate stub.
UPDATE `marina_service_type_pricing`
SET
  `price_per_day` = COALESCE(@min_slip, `price_per_day`),
  `description` = 'Transient marina slip at Marina Vallarta (BVG). Facility has ~354 slips up to ~160 ft. DockNow lists bookable slips online; rates vary by boat length and season. Official published rates are charged in MN per foot per day (see marina-vallarta.com.mx/rates-services). Included with stay: potable water access, showers, laundry access, and 24h security. Electricity metered separately.',
  `updated_at` = NOW()
WHERE `marina_id` = @vallarta_id
  AND `service_type` = 'slip'
  AND @vallarta_id IS NOT NULL;

SELECT
  `id`, `slug`, `total_slips`, `available_slips`, `price_per_day`,
  `contact_email`, `contact_phone`, `website_url`,
  LEFT(`description`, 160) AS description_preview,
  `cover_image_url`
FROM `marinas`
WHERE `id` = @vallarta_id;

SELECT `service_type`, `price_per_day`, LEFT(`description`, 120) AS d
FROM `marina_service_type_pricing`
WHERE `marina_id` = @vallarta_id;
