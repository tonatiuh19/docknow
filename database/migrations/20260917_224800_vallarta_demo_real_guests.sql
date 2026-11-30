-- Remap Marina Vallarta demo bookings onto real guest accounts that can log in:
--   axgoomez@gmail.com  (user + Clerk Google)  → boat "Boat Test"
--   tonatiuh.gom@gmail.com (guest OTP / Clerk-linkable) → boat "Boat test name"
-- Safe to re-run.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @vallarta_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-vallarta' LIMIT 1
);

SET @ax_user_id := (
  SELECT `id` FROM `users` WHERE LOWER(`email`) = 'axgoomez@gmail.com' LIMIT 1
);
SET @tona_user_id := (
  SELECT `id` FROM `users` WHERE LOWER(`email`) = 'tonatiuh.gom@gmail.com' LIMIT 1
);

SET @ax_boat_id := (
  SELECT `id` FROM `boats`
  WHERE `owner_id` = @ax_user_id AND `is_active` = 1
  ORDER BY `id` ASC
  LIMIT 1
);
SET @tona_boat_id := (
  SELECT `id` FROM `boats`
  WHERE `owner_id` = @tona_user_id AND `is_active` = 1
  ORDER BY `id` ASC
  LIMIT 1
);

SET @ax_boat_len_ft := (
  SELECT ROUND(`length_meters` * 3.28084, 2)
  FROM `boats` WHERE `id` = @ax_boat_id LIMIT 1
);
SET @tona_boat_len_ft := (
  SELECT ROUND(`length_meters` * 3.28084, 2)
  FROM `boats` WHERE `id` = @tona_boat_id LIMIT 1
);

-- 1) Ensure both guests can authenticate (OTP and/or Clerk Google link-by-email)
UPDATE `users`
SET
  `is_active` = 1,
  `email_verified` = 1,
  `user_type` = 'guest',
  `updated_at` = NOW()
WHERE `id` IN (@ax_user_id, @tona_user_id)
  AND @ax_user_id IS NOT NULL
  AND @tona_user_id IS NOT NULL;

-- Keep Ax boat usable for the demo
UPDATE `boats`
SET
  `is_active` = 1,
  `home_marina` = COALESCE(NULLIF(TRIM(`home_marina`), ''), 'Marina Vallarta'),
  `updated_at` = NOW()
WHERE `id` = @ax_boat_id AND @ax_boat_id IS NOT NULL;

UPDATE `boats`
SET
  `is_active` = 1,
  `home_marina` = COALESCE(NULLIF(TRIM(`home_marina`), ''), 'Marina Vallarta'),
  `updated_at` = NOW()
WHERE `id` = @tona_boat_id AND @tona_boat_id IS NOT NULL;

-- 2) Reassign DEMO_VALLARTA bookings
-- Ax: BV01, BV02, BV05, BV06, BV07
UPDATE `bookings` b
SET
  b.`user_id` = @ax_user_id,
  b.`boat_id` = @ax_boat_id,
  b.`boat_length_ft_at_booking` = COALESCE(@ax_boat_len_ft, b.`boat_length_ft_at_booking`),
  b.`updated_at` = NOW()
WHERE b.`marina_id` = @vallarta_id
  AND b.`special_requests` IN (
    'DEMO_VALLARTA_BV01',
    'DEMO_VALLARTA_BV02',
    'DEMO_VALLARTA_BV05',
    'DEMO_VALLARTA_BV06',
    'DEMO_VALLARTA_BV07'
  )
  AND @vallarta_id IS NOT NULL
  AND @ax_user_id IS NOT NULL
  AND @ax_boat_id IS NOT NULL;

-- Tonatiuh: BV03, BV04, BV08, BV09, BV10
UPDATE `bookings` b
SET
  b.`user_id` = @tona_user_id,
  b.`boat_id` = @tona_boat_id,
  b.`boat_length_ft_at_booking` = COALESCE(@tona_boat_len_ft, b.`boat_length_ft_at_booking`),
  b.`updated_at` = NOW()
WHERE b.`marina_id` = @vallarta_id
  AND b.`special_requests` IN (
    'DEMO_VALLARTA_BV03',
    'DEMO_VALLARTA_BV04',
    'DEMO_VALLARTA_BV08',
    'DEMO_VALLARTA_BV09',
    'DEMO_VALLARTA_BV10'
  )
  AND @vallarta_id IS NOT NULL
  AND @tona_user_id IS NOT NULL
  AND @tona_boat_id IS NOT NULL;

-- 3) Sync pre-checkout submissions to the new guest ids
UPDATE `guest_step_submissions` gss
INNER JOIN `bookings` b ON b.`id` = gss.`booking_id`
SET
  gss.`user_id` = b.`user_id`,
  gss.`updated_at` = NOW()
WHERE b.`marina_id` = @vallarta_id
  AND b.`special_requests` LIKE 'DEMO_VALLARTA_BV%'
  AND @vallarta_id IS NOT NULL;

-- 4) Sync FMM concierge sessions + vessel labels to the real boats
UPDATE `fmm_concierge_sessions` s
INNER JOIN `bookings` b ON b.`id` = s.`booking_id`
INNER JOIN `boats` bt ON bt.`id` = b.`boat_id`
SET
  s.`user_id` = b.`user_id`,
  s.`vessel_name` = bt.`name`,
  s.`vessel_registration` = COALESCE(
    NULLIF(TRIM(bt.`registration_number`), ''),
    CASE
      WHEN b.`user_id` = @ax_user_id THEN 'AX-DEMO-BOAT'
      WHEN b.`user_id` = @tona_user_id THEN 'TONA-DEMO-BOAT'
      ELSE s.`vessel_registration`
    END
  ),
  s.`updated_at` = NOW()
WHERE s.`marina_id` = @vallarta_id
  AND b.`special_requests` LIKE 'DEMO_VALLARTA_BV%'
  AND @vallarta_id IS NOT NULL;

-- 5) Host CRM client links for the two real guests at Vallarta
INSERT INTO `marina_client_profiles` (
  `user_id`, `marina_id`, `created_by_host_id`, `notes`, `created_at`, `updated_at`
)
SELECT
  v.`user_id`,
  @vallarta_id,
  (SELECT `host_id` FROM `marinas` WHERE `id` = @vallarta_id LIMIT 1),
  v.`notes`,
  NOW(),
  NOW()
FROM (
  SELECT @ax_user_id AS user_id, 'Marina Vallarta demo guest (axgoomez@gmail.com)' AS notes
  UNION ALL
  SELECT @tona_user_id, 'Marina Vallarta demo guest (tonatiuh.gom@gmail.com)'
) v
WHERE @vallarta_id IS NOT NULL
  AND v.`user_id` IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_client_profiles` x
    WHERE x.`user_id` = v.`user_id` AND x.`marina_id` = @vallarta_id
  );

-- 6) Retire synthetic @docknow.demo guests so they are not mistaken for login accounts
UPDATE `users`
SET
  `is_active` = 0,
  `updated_at` = NOW()
WHERE LOWER(`email`) IN (
  'demo.vallarta.guest1@docknow.demo',
  'demo.vallarta.guest2@docknow.demo',
  'demo.vallarta.guest3@docknow.demo',
  'demo.vallarta.guest4@docknow.demo',
  'demo.vallarta.guest5@docknow.demo'
);

-- Verify
SELECT
  u.`email`,
  u.`is_active`,
  u.`email_verified`,
  u.`auth_provider`,
  CASE WHEN u.`clerk_user_id` IS NULL OR u.`clerk_user_id` = '' THEN 0 ELSE 1 END AS has_clerk,
  COUNT(b.`id`) AS vallarta_bookings
FROM `users` u
LEFT JOIN `bookings` b
  ON b.`user_id` = u.`id`
 AND b.`marina_id` = @vallarta_id
 AND b.`special_requests` LIKE 'DEMO_VALLARTA_BV%'
WHERE u.`id` IN (@ax_user_id, @tona_user_id)
GROUP BY u.`id`, u.`email`, u.`is_active`, u.`email_verified`, u.`auth_provider`, u.`clerk_user_id`
ORDER BY u.`email`;

SELECT
  b.`special_requests`,
  u.`email`,
  bt.`name` AS boat_name,
  b.`boat_id`,
  b.`status`
FROM `bookings` b
JOIN `users` u ON u.`id` = b.`user_id`
LEFT JOIN `boats` bt ON bt.`id` = b.`boat_id`
WHERE b.`marina_id` = @vallarta_id
  AND b.`special_requests` LIKE 'DEMO_VALLARTA_BV%'
ORDER BY b.`special_requests`;
