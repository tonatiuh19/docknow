-- Point Marina Vallarta gallery at official marina-vallarta.com.mx photos.
-- (docknow.com/marinas/marina-vallarta/* still serves stale Unsplash stock until redeploy.)
-- Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @vallarta_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-vallarta' LIMIT 1
);

SET @cover := 'https://marina-vallarta.com.mx/wp-content/uploads/2020/10/View-Marina-BVG-Vallarta-08.jpg';
SET @g1 := 'https://marina-vallarta.com.mx/wp-content/uploads/2020/10/Vista-Marina-Faro.jpg';
SET @g2 := 'https://marina-vallarta.com.mx/wp-content/uploads/2020/10/img_7227-1024x768-1.jpg';
SET @g3 := 'https://marina-vallarta.com.mx/wp-content/uploads/2020/10/28277204_346907569141128_4943747183939658758_n.jpg';
SET @g4 := 'https://marina-vallarta.com.mx/wp-content/uploads/2020/10/img_7220-1024x768-1.jpg';
SET @g5 := 'https://marina-vallarta.com.mx/wp-content/uploads/2020/10/img_7228-1024x768-1.jpg';

UPDATE `marinas`
SET
  `cover_image_url` = @cover,
  `gallery_image_urls` = JSON_ARRAY(@g1, @g2, @g3, @g4, @g5),
  `updated_at` = NOW()
WHERE `id` = @vallarta_id
  AND @vallarta_id IS NOT NULL;

SELECT `cover_image_url`, `gallery_image_urls`
FROM `marinas`
WHERE `id` = @vallarta_id;
