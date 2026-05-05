-- Migration: 20260327_120000_update_marina_carousel_images
-- Date: 2026-03-27
-- Description: Replace placeholder marina carousel images with verified,
--              location-appropriate Unsplash photos (free license).
--              Images are stored on the marinas table:
--                cover_image_url    — single cover photo URL
--                gallery_image_urls — JSON array of additional photo URLs

-- -------------------------------------------------------
-- Marina 10: Golden Gate Harbor Marina — San Francisco, CA
-- -------------------------------------------------------
UPDATE `marinas`
SET `cover_image_url`    = 'https://images.unsplash.com/photo-1595347625290-46dbb99808f3?w=1200&q=80',
    `gallery_image_urls` = '["https://images.unsplash.com/photo-1612883011498-a3fd1aab1906?w=1200&q=80","https://images.unsplash.com/photo-1737224695424-3515f4c5f6a1?w=1200&q=80"]'
WHERE `id` = 10;

-- -------------------------------------------------------
-- Marina 11: Sunset Bay Marina — Tampa, FL
-- -------------------------------------------------------
UPDATE `marinas`
SET `cover_image_url`    = 'https://images.unsplash.com/photo-1757777232107-76c00d242ba4?w=1200&q=80',
    `gallery_image_urls` = '["https://images.unsplash.com/photo-1760183845202-4f930d820f94?w=1200&q=80","https://images.unsplash.com/photo-1714581731266-17d4106deaf7?w=1200&q=80"]'
WHERE `id` = 11;

-- -------------------------------------------------------
-- Marina 12: Miami Beach Yacht Club — Miami Beach, FL
-- -------------------------------------------------------
UPDATE `marinas`
SET `cover_image_url`    = 'https://images.unsplash.com/photo-1728102596381-09fa10e5d233?w=1200&q=80',
    `gallery_image_urls` = '["https://images.unsplash.com/photo-1704468258237-26c73e3717cf?w=1200&q=80","https://images.unsplash.com/photo-1761510729634-150ba7c9fca4?w=1200&q=80"]'
WHERE `id` = 12;

-- -------------------------------------------------------
-- Marina 13: Galveston Island Marina — Galveston, TX
-- -------------------------------------------------------
UPDATE `marinas`
SET `cover_image_url`    = 'https://images.unsplash.com/photo-1685631317999-d4da3d5ed9d4?w=1200&q=80',
    `gallery_image_urls` = '["https://images.unsplash.com/photo-1737224695215-3edc2b9c0ccc?w=1200&q=80","https://images.unsplash.com/photo-1737224695632-28fa88edf218?w=1200&q=80"]'
WHERE `id` = 13;

-- -------------------------------------------------------
-- Marina 14: Pacific Harbor Marina — Seattle, WA
-- -------------------------------------------------------
UPDATE `marinas`
SET `cover_image_url`    = 'https://images.unsplash.com/photo-1758745825613-b9d52f358d24?w=1200&q=80',
    `gallery_image_urls` = '["https://images.unsplash.com/photo-1755937352981-ec910c0422c6?w=1200&q=80","https://images.unsplash.com/photo-1737224694541-2265f4c462ea?w=1200&q=80"]'
WHERE `id` = 14;
