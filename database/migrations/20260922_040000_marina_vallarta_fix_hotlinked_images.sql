-- Fix Marina Vallarta photos: stop hotlinking marina-vallarta.com.mx
-- (their CDN returns a "This image was hotlinked" placeholder).
-- Serve DockNow-hosted assets from /marinas/marina-vallarta/*.
-- Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @vallarta_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-vallarta' LIMIT 1
);

UPDATE `marinas`
SET
  `cover_image_url` = 'https://www.docknow.com/marinas/marina-vallarta/cover.jpg',
  `gallery_image_urls` = JSON_ARRAY(
    'https://www.docknow.com/marinas/marina-vallarta/channel.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/harbor-master.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/entrance.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/grounds.jpg',
    'https://www.docknow.com/marinas/marina-vallarta/docks.jpg'
  ),
  `updated_at` = NOW()
WHERE `id` = @vallarta_id
  AND @vallarta_id IS NOT NULL;

SELECT
  `id`,
  `slug`,
  `cover_image_url`,
  `gallery_image_urls`
FROM `marinas`
WHERE `id` = @vallarta_id;
