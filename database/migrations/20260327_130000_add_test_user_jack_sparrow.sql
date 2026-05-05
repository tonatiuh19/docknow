-- Migration: Add test user Jack Sparrow (test@docknow.com)
-- This user bypasses OTP login with code 123456 (see API handleSendGuestCode / handleVerifyGuestCode)

-- Insert Jack Sparrow test user (id=100 to avoid conflicts)
INSERT INTO `users` (`id`, `email`, `full_name`, `date_of_birth`, `phone`, `phone_code`, `country_code`, `profile_image_url`, `user_type`, `stripe_customer_id`, `is_active`, `email_verified`, `general_notifications`, `marketing_notifications`, `created_at`, `updated_at`)
VALUES (
  100,
  'test@docknow.com',
  'Jack Sparrow',
  '1969-06-09',
  '3055550001',
  '+1',
  'US',
  'https://upload.wikimedia.org/wikipedia/en/thumb/2/27/Captain_Jack_Sparrow.jpg/220px-Captain_Jack_Sparrow.jpg',
  'guest',
  NULL,
  1,
  1,
  1,
  1,
  NOW(),
  NOW()
);

-- Insert Jack Sparrow's boat: The Black Pearl
INSERT INTO `boats` (`id`, `owner_id`, `name`, `model`, `manufacturer`, `boat_type_id`, `year`, `length_meters`, `width_meters`, `draft_meters`, `home_marina`, `registration_number`, `insurance_provider`, `insurance_policy_number`, `photo_url`, `is_active`, `created_at`, `updated_at`)
VALUES (
  100,
  100,
  'The Black Pearl',
  'Black Pearl Class',
  'East India Trading Co.',
  3,
  '1743',
  43.00,
  12.00,
  5.50,
  'Tortuga Marina',
  'TORTUGA-001',
  'Pirates of the Caribbean Mutual',
  'POC-1743-BLACKPEARL',
  NULL,
  1,
  NOW(),
  NOW()
);
