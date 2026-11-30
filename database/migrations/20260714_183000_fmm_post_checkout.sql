-- Move Mexico FMM Concierge to post-checkout / pre-arrival (not a booking gate).
UPDATE `marina_pre_checkout_steps`
SET
  `is_required` = 0,
  `description` = 'Complete after booking and before arrival: fill official Mexican FMM for each crew member, then upload Banjercito / INM documents when available.',
  `updated_at` = NOW()
WHERE LOWER(TRIM(`title`)) = 'mexico fmm concierge';
