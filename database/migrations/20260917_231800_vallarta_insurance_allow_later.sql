-- Marina Vallarta: allow Insurance document to be completed after payment (fill later).
-- Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @vallarta_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-vallarta' LIMIT 1
);

UPDATE `marina_pre_checkout_steps`
SET
  `allow_later` = 1,
  `is_required` = 0,
  `description` = 'Upload a valid boat insurance document before arrival. You can complete this after booking.',
  `updated_at` = NOW()
WHERE `marina_id` = @vallarta_id
  AND LOWER(TRIM(`title`)) = 'insurance document'
  AND @vallarta_id IS NOT NULL;

-- Field stays collectible later; do not hard-block checkout upload.
UPDATE `pre_checkout_step_fields` f
INNER JOIN `marina_pre_checkout_steps` s ON s.`id` = f.`step_id`
SET
  f.`is_required` = 0,
  f.`updated_at` = NOW()
WHERE s.`marina_id` = @vallarta_id
  AND LOWER(TRIM(s.`title`)) = 'insurance document'
  AND f.`field_name` = 'insurance_document'
  AND @vallarta_id IS NOT NULL;

SELECT s.`id`, s.`title`, s.`is_required`, s.`allow_later`, f.`field_name`, f.`is_required` AS field_required
FROM `marina_pre_checkout_steps` s
LEFT JOIN `pre_checkout_step_fields` f ON f.`step_id` = s.`id`
WHERE s.`marina_id` = @vallarta_id
ORDER BY s.`step_order`, f.`field_order`;
