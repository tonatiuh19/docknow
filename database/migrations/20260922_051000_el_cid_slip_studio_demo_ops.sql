-- Marina El Cid Mazatlán: Slip Studio 2.0 Live Ops demo seed.
-- Relative to CURDATE() so occupancy / alerts stay visible any day.
-- Tagged with special_requests / source_ref = 'slip-studio-2-demo' for safe re-runs.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

SET @elcid_id := (
  SELECT `id` FROM `marinas` WHERE `slug` = 'marina-el-cid-mazatlan' LIMIT 1
);
SET @host_id := (
  SELECT `id` FROM `hosts` WHERE `marina_id` = @elcid_id ORDER BY `id` ASC LIMIT 1
);
-- blocked_dates.created_by FK → users.id (not hosts)
SET @block_user_id := (
  SELECT `id` FROM `users` WHERE `email` = 'alex@docknow.com' LIMIT 1
);
SET @block_user_id := COALESCE(@block_user_id, 7);
SET @demo_tag := 'slip-studio-2-demo';
SET @today := CURDATE();
SET @soon := DATE_ADD(@today, INTERVAL 12 DAY);
SET @expired := DATE_SUB(@today, INTERVAL 8 DAY);
SET @check_in := DATE_SUB(@today, INTERVAL 3 DAY);
SET @check_out := DATE_ADD(@today, INTERVAL 5 DAY);
SET @days := DATEDIFF(@check_out, @check_in);

-- ---------------------------------------------------------------------------
-- Cleanup prior demo rows (order matters for FKs)
-- ---------------------------------------------------------------------------
DELETE r FROM `marina_slip_meter_readings` r
INNER JOIN `marina_slip_devices` d ON d.`id` = r.`device_id`
WHERE d.`marina_id` = @elcid_id
  AND d.`external_device_id` LIKE 'elcid-demo-%';

DELETE FROM `booking_post_stay_charges`
WHERE `booking_id` IN (
  SELECT b.`id` FROM `bookings` b
  WHERE b.`marina_id` = @elcid_id AND b.`special_requests` = @demo_tag
);

DELETE gsu FROM `guest_step_uploads` gsu
INNER JOIN `guest_step_submissions` gss ON gss.`id` = gsu.`submission_id`
INNER JOIN `bookings` b ON b.`id` = gss.`booking_id`
WHERE b.`marina_id` = @elcid_id AND b.`special_requests` = @demo_tag;

DELETE gss FROM `guest_step_submissions` gss
INNER JOIN `bookings` b ON b.`id` = gss.`booking_id`
WHERE b.`marina_id` = @elcid_id AND b.`special_requests` = @demo_tag;

DELETE FROM `marina_tasks`
WHERE `marina_id` = @elcid_id AND `source_ref` = @demo_tag;

DELETE FROM `blocked_dates`
WHERE `marina_id` = @elcid_id AND `reason` LIKE 'DEMO:%';

DELETE FROM `bookings`
WHERE `marina_id` = @elcid_id AND `special_requests` = @demo_tag;

DELETE FROM `marina_slip_devices`
WHERE `marina_id` = @elcid_id AND `external_device_id` LIKE 'elcid-demo-%';

DELETE FROM `boats`
WHERE `registration_number` LIKE 'ELCID-DEMO-%';

-- Restore any previously deactivated demo slips
UPDATE `slips`
SET `is_available` = 1, `is_reserved` = 0, `notes` = NULL
WHERE `marina_id` = @elcid_id
  AND `slip_number` IN ('Muelle1-27', 'Muelle2-24')
  AND (`notes` IS NULL OR `notes` = 'DEMO: maintenance hold');

-- ---------------------------------------------------------------------------
-- Demo boats (insurance alerts)
-- ---------------------------------------------------------------------------
INSERT INTO `boats`
  (`owner_id`, `name`, `model`, `manufacturer`, `boat_type_id`, `year`,
   `length_meters`, `width_meters`, `draft_meters`, `home_marina`,
   `registration_number`, `insurance_provider`, `insurance_policy_number`,
   `insurance_expires_on`, `is_active`)
VALUES
  (7, 'Pacifico Azul', '53 Fly', 'Azimut', 2, 2019, 16.20, 4.60, 1.40,
   'Marina El Cid Mazatlán', 'ELCID-DEMO-001', 'GPA Seguros', 'GPA-ELCID-001',
   @expired, 1),
  (26, 'Sea Quetzal', '48 Sport', 'Sea Ray', 2, 2021, 14.60, 4.20, 1.20,
   'Marina El Cid Mazatlán', 'ELCID-DEMO-002', 'Chubb México', 'CHB-ELCID-002',
   @soon, 1),
  (100, 'La Sirena', '58 Motoryacht', 'Princess', 2, 2018, 17.70, 4.90, 1.55,
   'Marina El Cid Mazatlán', 'ELCID-DEMO-003', 'Mapfre', 'MAP-ELCID-003',
   DATE_ADD(@today, INTERVAL 90 DAY), 1),
  (7, 'Costa Dorada', '42 Coupe', 'Beneteau', 5, 2020, 12.80, 4.00, 1.10,
   'Marina El Cid Mazatlán', 'ELCID-DEMO-004', 'AXA', 'AXA-ELCID-004',
   DATE_ADD(@today, INTERVAL 18 DAY), 1);

SET @boat_expired := (SELECT `id` FROM `boats` WHERE `registration_number` = 'ELCID-DEMO-001' LIMIT 1);
SET @boat_soon := (SELECT `id` FROM `boats` WHERE `registration_number` = 'ELCID-DEMO-002' LIMIT 1);
SET @boat_ok := (SELECT `id` FROM `boats` WHERE `registration_number` = 'ELCID-DEMO-003' LIMIT 1);
SET @boat_warn := (SELECT `id` FROM `boats` WHERE `registration_number` = 'ELCID-DEMO-004' LIMIT 1);

-- ---------------------------------------------------------------------------
-- Slip helpers
-- ---------------------------------------------------------------------------
SET @s_m1_1 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle1-1' LIMIT 1);
SET @s_m1_2 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle1-2' LIMIT 1);
SET @s_m1_5 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle1-5' LIMIT 1);
SET @s_m1_13 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle1-13' LIMIT 1);
SET @s_m1_mega := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle1-20-22' LIMIT 1);
SET @s_m1_27 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle1-27' LIMIT 1);
SET @s_m2_1 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle2-1' LIMIT 1);
SET @s_m2_5 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle2-5' LIMIT 1);
SET @s_m2_13 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle2-13' LIMIT 1);
SET @s_m2_21 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle2-21' LIMIT 1);
SET @s_m2_24 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle2-24' LIMIT 1);
SET @s_m3_1 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle3-1' LIMIT 1);
SET @s_m3_5 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle3-5' LIMIT 1);
SET @s_m3_10 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle3-10' LIMIT 1);
SET @s_m3_12 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle3-12' LIMIT 1);
SET @s_m3_14 := (SELECT `id` FROM `slips` WHERE `marina_id` = @elcid_id AND `slip_number` = 'Muelle3-14' LIMIT 1);

-- Inactive / maintenance
UPDATE `slips`
SET `is_available` = 0, `is_reserved` = 0, `notes` = 'DEMO: maintenance hold'
WHERE `id` IN (@s_m1_27, @s_m2_24);

-- ---------------------------------------------------------------------------
-- Confirmed bookings overlapping today
-- ---------------------------------------------------------------------------
INSERT INTO `bookings`
  (`user_id`, `marina_id`, `slip_id`, `boat_id`,
   `check_in_date`, `check_out_date`, `total_days`,
   `price_per_day`, `subtotal`, `service_fee`, `discount_amount`, `total_amount`,
   `status`, `requires_approval`, `pre_checkout_completed`, `booking_origin`,
   `created_by_host_id`, `special_requests`, `service_type`)
VALUES
  (7, @elcid_id, @s_m1_1, @boat_expired,
   @check_in, @check_out, @days, 64.00, 64.00 * @days, 0, 0, 64.00 * @days,
   'confirmed', 0, 0, 'crm', @host_id, @demo_tag, 'slip'),
  (26, @elcid_id, @s_m1_2, @boat_soon,
   @check_in, @check_out, @days, 121.00, 121.00 * @days, 0, 0, 121.00 * @days,
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip'),
  (100, @elcid_id, @s_m1_mega, @boat_ok,
   @check_in, DATE_ADD(@today, INTERVAL 10 DAY),
   DATEDIFF(DATE_ADD(@today, INTERVAL 10 DAY), @check_in),
   220.00,
   220.00 * DATEDIFF(DATE_ADD(@today, INTERVAL 10 DAY), @check_in),
   0, 0,
   220.00 * DATEDIFF(DATE_ADD(@today, INTERVAL 10 DAY), @check_in),
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip'),
  (7, @elcid_id, @s_m1_5, @boat_warn,
   @check_in, @check_out, @days, 46.00, 46.00 * @days, 0, 0, 46.00 * @days,
   'confirmed', 0, 0, 'crm', @host_id, @demo_tag, 'slip'),
  (26, @elcid_id, @s_m2_1, @boat_soon,
   @check_in, @check_out, @days, 111.00, 111.00 * @days, 0, 0, 111.00 * @days,
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip'),
  (100, @elcid_id, @s_m2_5, @boat_ok,
   @check_in, @check_out, @days, 120.00, 120.00 * @days, 0, 0, 120.00 * @days,
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip'),
  (7, @elcid_id, @s_m2_13, @boat_warn,
   @check_in, @check_out, @days, 160.00, 160.00 * @days, 0, 0, 160.00 * @days,
   'confirmed', 0, 0, 'crm', @host_id, @demo_tag, 'slip'),
  (26, @elcid_id, @s_m3_1, @boat_expired,
   @check_in, @check_out, @days, 69.00, 69.00 * @days, 0, 0, 69.00 * @days,
   'confirmed', 0, 0, 'crm', @host_id, @demo_tag, 'slip'),
  (100, @elcid_id, @s_m3_5, @boat_ok,
   @check_in, @check_out, @days, 73.00, 73.00 * @days, 0, 0, 73.00 * @days,
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip'),
  (7, @elcid_id, @s_m3_10, @boat_warn,
   @check_in, @check_out, @days, 79.00, 79.00 * @days, 0, 0, 79.00 * @days,
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip'),
  (26, @elcid_id, @s_m3_14, @boat_ok,
   @check_in, @check_out, @days, 80.00, 80.00 * @days, 0, 0, 80.00 * @days,
   'confirmed', 0, 1, 'crm', @host_id, @demo_tag, 'slip');

SET @b_m1_1 := (SELECT `id` FROM `bookings` WHERE `marina_id` = @elcid_id AND `slip_id` = @s_m1_1 AND `special_requests` = @demo_tag LIMIT 1);
SET @b_m1_2 := (SELECT `id` FROM `bookings` WHERE `marina_id` = @elcid_id AND `slip_id` = @s_m1_2 AND `special_requests` = @demo_tag LIMIT 1);
SET @b_m1_mega := (SELECT `id` FROM `bookings` WHERE `marina_id` = @elcid_id AND `slip_id` = @s_m1_mega AND `special_requests` = @demo_tag LIMIT 1);
SET @b_m2_1 := (SELECT `id` FROM `bookings` WHERE `marina_id` = @elcid_id AND `slip_id` = @s_m2_1 AND `special_requests` = @demo_tag LIMIT 1);
SET @b_m2_5 := (SELECT `id` FROM `bookings` WHERE `marina_id` = @elcid_id AND `slip_id` = @s_m2_5 AND `special_requests` = @demo_tag LIMIT 1);
SET @b_m3_1 := (SELECT `id` FROM `bookings` WHERE `marina_id` = @elcid_id AND `slip_id` = @s_m3_1 AND `special_requests` = @demo_tag LIMIT 1);

-- ---------------------------------------------------------------------------
-- Blocked dates (today)
-- ---------------------------------------------------------------------------
INSERT INTO `blocked_dates`
  (`marina_id`, `slip_id`, `blocked_date`, `reason`, `created_by`, `is_all_day`)
VALUES
  (@elcid_id, @s_m1_13, @today, 'DEMO: dredging', @block_user_id, 1),
  (@elcid_id, @s_m2_21, @today, 'DEMO: pile repair', @block_user_id, 1),
  (@elcid_id, @s_m3_12, @today, 'DEMO: shore-power outage', @block_user_id, 1);

-- ---------------------------------------------------------------------------
-- Document alerts (pending / rejected / expired)
-- ---------------------------------------------------------------------------
SET @docs_step := (
  SELECT `id` FROM `marina_pre_checkout_steps`
  WHERE `marina_id` = @elcid_id AND `title` LIKE '%Arrival%'
  ORDER BY `id` ASC LIMIT 1
);
SET @field_insurance := (
  SELECT `id` FROM `pre_checkout_step_fields`
  WHERE `step_id` = @docs_step AND `field_name` = 'civil_liability_insurance' LIMIT 1
);
SET @field_passport := (
  SELECT `id` FROM `pre_checkout_step_fields`
  WHERE `step_id` = @docs_step AND `field_name` = 'captain_crew_passports_visas' LIMIT 1
);
SET @field_reg := (
  SELECT `id` FROM `pre_checkout_step_fields`
  WHERE `step_id` = @docs_step AND `field_name` = 'foreign_registration_certificate' LIMIT 1
);

INSERT INTO `guest_step_submissions`
  (`booking_id`, `step_id`, `user_id`, `form_data`, `is_completed`, `completed_at`)
SELECT @b_m1_1, @docs_step, 7, JSON_OBJECT('demo', @demo_tag), 0, NULL
WHERE @docs_step IS NOT NULL AND @b_m1_1 IS NOT NULL;

INSERT INTO `guest_step_submissions`
  (`booking_id`, `step_id`, `user_id`, `form_data`, `is_completed`, `completed_at`)
SELECT @b_m1_2, @docs_step, 26, JSON_OBJECT('demo', @demo_tag), 1, NOW()
WHERE @docs_step IS NOT NULL AND @b_m1_2 IS NOT NULL;

INSERT INTO `guest_step_submissions`
  (`booking_id`, `step_id`, `user_id`, `form_data`, `is_completed`, `completed_at`)
SELECT @b_m3_1, @docs_step, 26, JSON_OBJECT('demo', @demo_tag), 0, NULL
WHERE @docs_step IS NOT NULL AND @b_m3_1 IS NOT NULL;

SET @sub_m1_1 := (
  SELECT `id` FROM `guest_step_submissions` WHERE `booking_id` = @b_m1_1 ORDER BY `id` DESC LIMIT 1
);
SET @sub_m1_2 := (
  SELECT `id` FROM `guest_step_submissions` WHERE `booking_id` = @b_m1_2 ORDER BY `id` DESC LIMIT 1
);
SET @sub_m3_1 := (
  SELECT `id` FROM `guest_step_submissions` WHERE `booking_id` = @b_m3_1 ORDER BY `id` DESC LIMIT 1
);

INSERT INTO `guest_step_uploads`
  (`submission_id`, `field_id`, `file_name`, `file_path`, `file_size`, `file_type`,
   `review_status`, `expires_at`)
SELECT @sub_m1_1, @field_insurance, 'insurance-pacifico.pdf',
       '/demo/el-cid/insurance-pacifico.pdf', 120000, 'application/pdf',
       'pending', NULL
WHERE @sub_m1_1 IS NOT NULL AND @field_insurance IS NOT NULL;

INSERT INTO `guest_step_uploads`
  (`submission_id`, `field_id`, `file_name`, `file_path`, `file_size`, `file_type`,
   `review_status`, `expires_at`, `rejection_reason`)
SELECT @sub_m1_2, @field_passport, 'passports-blurry.pdf',
       '/demo/el-cid/passports-blurry.pdf', 88000, 'application/pdf',
       'rejected', NULL, 'Document is blurry — please re-upload'
WHERE @sub_m1_2 IS NOT NULL AND @field_passport IS NOT NULL;

INSERT INTO `guest_step_uploads`
  (`submission_id`, `field_id`, `file_name`, `file_path`, `file_size`, `file_type`,
   `review_status`, `expires_at`)
SELECT @sub_m3_1, @field_reg, 'registration-expired.pdf',
       '/demo/el-cid/registration-expired.pdf', 64000, 'application/pdf',
       'approved', DATE_SUB(@today, INTERVAL 2 DAY)
WHERE @sub_m3_1 IS NOT NULL AND @field_reg IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Catalog extras + meters across booked slips
-- ---------------------------------------------------------------------------
INSERT INTO `marina_slip_addon_catalog`
  (`marina_id`, `public_id`, `addon_key`, `name`, `description`, `category`,
   `unit_label`, `default_unit_price_usd`, `is_billable`, `is_active`)
SELECT @elcid_id, UUID(), 'pump_out', 'Pump-out service', 'Scheduled pump-out',
       'service', 'each', 45.0000, 1, 1
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_slip_addon_catalog`
    WHERE `marina_id` = @elcid_id AND `addon_key` = 'pump_out'
  );

INSERT INTO `marina_slip_addon_catalog`
  (`marina_id`, `public_id`, `addon_key`, `name`, `description`, `category`,
   `unit_label`, `default_unit_price_usd`, `is_billable`, `is_active`)
SELECT @elcid_id, UUID(), 'wifi_booster', 'Wi-Fi booster', 'Dockside Wi-Fi extender',
       'hardware', 'each', 25.0000, 1, 1
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_slip_addon_catalog`
    WHERE `marina_id` = @elcid_id AND `addon_key` = 'wifi_booster'
  );

SET @catalog_meter := (
  SELECT `id` FROM `marina_slip_addon_catalog`
  WHERE `marina_id` = @elcid_id AND `addon_key` = 'energy_meter' LIMIT 1
);

INSERT INTO `marina_slip_devices`
  (`marina_id`, `slip_id`, `catalog_id`, `public_id`, `device_type`, `label`,
   `external_device_id`, `adapter_type`, `status`, `is_active`)
SELECT @elcid_id, s.`id`, @catalog_meter, UUID(), 'energy_meter',
       CONCAT('Shore power · ', s.`slip_number`),
       CONCAT('elcid-demo-', s.`slip_number`),
       'simulated', 'online', 1
FROM `slips` s
WHERE s.`marina_id` = @elcid_id
  AND s.`id` IN (@s_m1_1, @s_m1_2, @s_m1_mega, @s_m2_1, @s_m2_5, @s_m2_13, @s_m3_1, @s_m3_5, @s_m3_10, @s_m3_14)
  AND NOT EXISTS (
    SELECT 1 FROM `marina_slip_devices` d
    WHERE d.`slip_id` = s.`id` AND d.`device_type` = 'energy_meter' AND d.`is_active` = 1
  );

-- Readings for active bookings (session kWh)
INSERT INTO `marina_slip_meter_readings`
  (`device_id`, `booking_id`, `reading_kwh`, `delta_kwh`, `source`, `recorded_at`,
   `created_by_host_id`, `notes`)
SELECT d.`id`, @b_m1_1, 1240.5000, 18.2500, 'simulated',
       DATE_SUB(NOW(), INTERVAL 2 DAY), @host_id, @demo_tag
FROM `marina_slip_devices` d
WHERE d.`slip_id` = @s_m1_1 AND d.`marina_id` = @elcid_id AND d.`is_active` = 1
ORDER BY d.`id` DESC LIMIT 1;

INSERT INTO `marina_slip_meter_readings`
  (`device_id`, `booking_id`, `reading_kwh`, `delta_kwh`, `source`, `recorded_at`,
   `created_by_host_id`, `notes`)
SELECT d.`id`, @b_m1_1, 1258.7500, 18.2500, 'simulated',
       DATE_SUB(NOW(), INTERVAL 6 HOUR), @host_id, @demo_tag
FROM `marina_slip_devices` d
WHERE d.`slip_id` = @s_m1_1 AND d.`marina_id` = @elcid_id AND d.`is_active` = 1
ORDER BY d.`id` DESC LIMIT 1;

INSERT INTO `marina_slip_meter_readings`
  (`device_id`, `booking_id`, `reading_kwh`, `delta_kwh`, `source`, `recorded_at`,
   `created_by_host_id`, `notes`)
SELECT d.`id`, @b_m2_1, 880.0000, 42.5000, 'simulated',
       DATE_SUB(NOW(), INTERVAL 1 DAY), @host_id, @demo_tag
FROM `marina_slip_devices` d
WHERE d.`slip_id` = @s_m2_1 AND d.`marina_id` = @elcid_id AND d.`is_active` = 1
ORDER BY d.`id` DESC LIMIT 1;

INSERT INTO `marina_slip_meter_readings`
  (`device_id`, `booking_id`, `reading_kwh`, `delta_kwh`, `source`, `recorded_at`,
   `created_by_host_id`, `notes`)
SELECT d.`id`, @b_m2_1, 922.5000, 42.5000, 'simulated',
       DATE_SUB(NOW(), INTERVAL 3 HOUR), @host_id, @demo_tag
FROM `marina_slip_devices` d
WHERE d.`slip_id` = @s_m2_1 AND d.`marina_id` = @elcid_id AND d.`is_active` = 1
ORDER BY d.`id` DESC LIMIT 1;

INSERT INTO `marina_slip_meter_readings`
  (`device_id`, `booking_id`, `reading_kwh`, `delta_kwh`, `source`, `recorded_at`,
   `created_by_host_id`, `notes`)
SELECT d.`id`, @b_m2_5, 510.0000, 27.0000, 'simulated',
       DATE_SUB(NOW(), INTERVAL 5 HOUR), @host_id, @demo_tag
FROM `marina_slip_devices` d
WHERE d.`slip_id` = @s_m2_5 AND d.`marina_id` = @elcid_id AND d.`is_active` = 1
ORDER BY d.`id` DESC LIMIT 1;

INSERT INTO `marina_slip_meter_readings`
  (`device_id`, `booking_id`, `reading_kwh`, `delta_kwh`, `source`, `recorded_at`,
   `created_by_host_id`, `notes`)
SELECT d.`id`, @b_m1_mega, 2100.0000, 95.0000, 'simulated',
       DATE_SUB(NOW(), INTERVAL 4 HOUR), @host_id, @demo_tag
FROM `marina_slip_devices` d
WHERE d.`slip_id` = @s_m1_mega AND d.`marina_id` = @elcid_id AND d.`is_active` = 1
ORDER BY d.`id` DESC LIMIT 1;

-- Post-stay electricity charge on mega yacht (demo billable energy)
INSERT INTO `booking_post_stay_charges`
  (`booking_id`, `charge_type`, `description`, `amount_usd`, `created_by_host_id`)
SELECT @b_m1_mega, 'electricity',
       'Shore power 95.0 kWh × $0.35', ROUND(95.0 * 0.35, 2), @host_id
WHERE @b_m1_mega IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `booking_post_stay_charges` c
    WHERE c.`booking_id` = @b_m1_mega AND c.`description` LIKE 'Shore power%'
  );

-- ---------------------------------------------------------------------------
-- Open dock tasks
-- ---------------------------------------------------------------------------
SET @wf_id := 1;
SET @status_todo := 2;
SET @status_progress := 3;

INSERT INTO `marina_tasks`
  (`public_id`, `task_key`, `marina_id`, `title`, `description`,
   `workflow_id`, `status_id`, `priority`, `assignee_host_id`, `reporter_host_id`,
   `booking_id`, `slip_id`, `due_at`, `source`, `source_ref`)
SELECT UUID(), CONCAT('ELCID-DEMO-', LPAD(1, 4, '0')), @elcid_id,
       'Inspect shore power pedestal',
       'Guest reported intermittent 50A on Muelle2-1',
       @wf_id, @status_progress, 'high', @host_id, @host_id,
       @b_m2_1, @s_m2_1, DATE_ADD(NOW(), INTERVAL 1 DAY), 'system', @demo_tag
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_tasks` WHERE `task_key` = 'ELCID-DEMO-0001'
  );

INSERT INTO `marina_tasks`
  (`public_id`, `task_key`, `marina_id`, `title`, `description`,
   `workflow_id`, `status_id`, `priority`, `assignee_host_id`, `reporter_host_id`,
   `booking_id`, `slip_id`, `due_at`, `source`, `source_ref`)
SELECT UUID(), CONCAT('ELCID-DEMO-', LPAD(2, 4, '0')), @elcid_id,
       'Re-request insurance docs',
       'Insurance expired on Pacifico Azul (Muelle1-1)',
       @wf_id, @status_todo, 'urgent', @host_id, @host_id,
       @b_m1_1, @s_m1_1, DATE_ADD(NOW(), INTERVAL 6 HOUR), 'system', @demo_tag
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_tasks` WHERE `task_key` = 'ELCID-DEMO-0002'
  );

INSERT INTO `marina_tasks`
  (`public_id`, `task_key`, `marina_id`, `title`, `description`,
   `workflow_id`, `status_id`, `priority`, `assignee_host_id`, `reporter_host_id`,
   `booking_id`, `slip_id`, `due_at`, `source`, `source_ref`)
SELECT UUID(), CONCAT('ELCID-DEMO-', LPAD(3, 4, '0')), @elcid_id,
       'Coordinate dredging block',
       'Keep Muelle1-13 blocked until afternoon tide window',
       @wf_id, @status_todo, 'medium', @host_id, @host_id,
       NULL, @s_m1_13, DATE_ADD(NOW(), INTERVAL 8 HOUR), 'system', @demo_tag
WHERE @elcid_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM `marina_tasks` WHERE `task_key` = 'ELCID-DEMO-0003'
  );

-- ---------------------------------------------------------------------------
-- Verify
-- ---------------------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM `bookings` WHERE `marina_id` = @elcid_id AND `special_requests` = @demo_tag) AS demo_bookings,
  (SELECT COUNT(*) FROM `blocked_dates` WHERE `marina_id` = @elcid_id AND `reason` LIKE 'DEMO:%') AS demo_blocks,
  (SELECT COUNT(*) FROM `boats` WHERE `registration_number` LIKE 'ELCID-DEMO-%') AS demo_boats,
  (SELECT COUNT(*) FROM `marina_slip_meter_readings` r
     JOIN `marina_slip_devices` d ON d.id = r.device_id
    WHERE d.marina_id = @elcid_id AND r.notes = @demo_tag) AS demo_readings,
  (SELECT COUNT(*) FROM `marina_tasks` WHERE `marina_id` = @elcid_id AND `source_ref` = @demo_tag) AS demo_tasks,
  (SELECT JSON_UNQUOTE(JSON_EXTRACT(layout_json, '$.lanes[0].id'))
     FROM marina_slip_layouts WHERE marina_id = @elcid_id) AS layout_lane0;
