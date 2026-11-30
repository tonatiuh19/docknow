-- Replace mismatched Cabo cover/gallery with real Cabo San Lucas Unsplash photos
-- (El Arco / Land's End / harbor coastline — not unrelated placeholders)

UPDATE `marinas`
SET
  `cover_image_url` = 'https://images.unsplash.com/photo-1527734055665-8def83921139?w=1200&q=80',
  `gallery_image_urls` = '["https://images.unsplash.com/photo-1580846629083-02669741360a?w=1200&q=80","https://images.unsplash.com/photo-1562095241-8c6714fd4178?w=1200&q=80","https://images.unsplash.com/photo-1530302963980-93a46dc0cbde?w=1200&q=80","https://images.unsplash.com/photo-1516291251364-8e3c644a43aa?w=1200&q=80"]',
  `updated_at` = NOW()
WHERE `slug` = 'igy-marina-cabo-san-lucas';

SELECT
  `slug`,
  `cover_image_url`,
  `gallery_image_urls`
FROM `marinas`
WHERE `slug` = 'igy-marina-cabo-san-lucas';
