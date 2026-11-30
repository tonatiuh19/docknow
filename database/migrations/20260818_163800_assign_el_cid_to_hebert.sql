-- Assign Marina El Cid Mazatlán management to Hebert Montecinos.
-- Safe to run multiple times.

INSERT INTO `marina_hosts` (`host_id`, `marina_id`, `role`)
SELECT h.`id`, m.`id`, 'manager'
FROM `hosts` h
INNER JOIN `marinas` m ON m.`slug` = 'marina-el-cid-mazatlan'
WHERE h.`email` = 'hebert@trueduplora.com'
  AND h.`is_active` = 1
  AND NOT EXISTS (
    SELECT 1
    FROM `marina_hosts` mh
    WHERE mh.`host_id` = h.`id`
      AND mh.`marina_id` = m.`id`
  );

SELECT
  h.id AS host_id,
  h.email,
  h.full_name,
  m.id AS marina_id,
  m.slug,
  m.name,
  mh.role
FROM hosts h
INNER JOIN marina_hosts mh ON mh.host_id = h.id
INNER JOIN marinas m ON m.id = mh.marina_id
WHERE h.email = 'hebert@trueduplora.com'
  AND m.slug = 'marina-el-cid-mazatlan';
