-- Add Alex Gomez (alex@docknow.com) as Marina El Cid Mazatlán host manager.
-- Distinct from existing host axgoomez@gmail.com.
-- Safe to run multiple times.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);

INSERT INTO `hosts` (
  `marina_id`, `role`, `email`, `full_name`, `phone_code`, `country_code`,
  `company_name`, `is_active`, `email_verified`, `created_at`, `updated_at`
)
SELECT @elcid_id, 'manager', 'alex@docknow.com', 'Alex Gomez',
       '+52', 'MX', 'DockNow', 1, 1, NOW(), NOW()
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `hosts` h WHERE h.`email` = 'alex@docknow.com');

INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`)
SELECT h.`id`, @elcid_id, 'manager'
FROM `hosts` h
WHERE @elcid_id IS NOT NULL
  AND h.`email` = 'alex@docknow.com'
  AND h.`is_active` = 1
  AND NOT EXISTS (
    SELECT 1
    FROM `marina_hosts` mh
    WHERE mh.`host_id` = h.`id`
      AND mh.`marina_id` = @elcid_id
  );

SELECT
  h.id AS host_id,
  h.email,
  h.full_name,
  mh.role,
  m.slug,
  m.name
FROM hosts h
INNER JOIN marina_hosts mh ON mh.host_id = h.id
INNER JOIN marinas m ON m.id = mh.marina_id
WHERE h.email = 'alex@docknow.com'
  AND m.slug = 'marina-el-cid-mazatlan';
