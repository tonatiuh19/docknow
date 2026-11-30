-- Serve El Cid photos as absolute URLs so the native app can load them.
-- Relative `/marinas/...` paths work on docknow.com but fail in React Native Image.
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

UPDATE `marinas`
SET
  `cover_image_url` = 'https://www.docknow.com/marinas/el-cid-mazatlan/cover.jpg',
  `gallery_image_urls` = JSON_ARRAY(
    'https://www.docknow.com/marinas/el-cid-mazatlan/channel.jpg',
    'https://www.docknow.com/marinas/el-cid-mazatlan/harbor-master.jpg',
    'https://www.docknow.com/marinas/el-cid-mazatlan/entrance.jpg',
    'https://www.docknow.com/marinas/el-cid-mazatlan/grounds.jpg',
    'https://www.docknow.com/marinas/el-cid-mazatlan/docks.jpg'
  ),
  `updated_at` = NOW()
WHERE `slug` = 'marina-el-cid-mazatlan'
  AND (
    `cover_image_url` LIKE '/marinas/%'
    OR `cover_image_url` LIKE 'https://docknow.com/marinas/%'
  );
