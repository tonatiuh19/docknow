-- Demo data for Marina Club Topolobampo (marina 8011) — ops + hospitality sections.
-- Fictional guests use @demo.docknow.app emails. Dates are relative to CURDATE().
-- Run once; the cleanup block at the top makes it safe to re-run (it removes only demo rows).

SET @m := 8011;
SET @h := 1;

-- ───── cleanup of previous demo run ─────
DELETE FROM marina_pos_sales WHERE marina_id = @m AND note = 'demo';
DELETE FROM marina_room_bookings WHERE marina_id = @m AND notes LIKE '[demo]%';
DELETE FROM marina_rooms WHERE marina_id = @m;
DELETE FROM marina_room_types WHERE marina_id = @m;
DELETE FROM marina_menu_items WHERE outlet_id IN (SELECT id FROM (SELECT id FROM marina_outlets WHERE marina_id = @m) x);
DELETE FROM marina_inventory_items WHERE marina_id = @m;
DELETE FROM marina_outlets WHERE marina_id = @m;
DELETE FROM marina_invoices WHERE marina_id = @m AND internal_notes = 'demo';
DELETE FROM marina_berth_absences WHERE marina_id = @m AND reason LIKE '[demo]%';
DELETE FROM marina_contracts WHERE marina_id = @m AND internal_notes = 'demo';
DELETE FROM marina_berth_requests WHERE marina_id = @m AND internal_notes = 'demo';
DELETE FROM marina_staff_absences WHERE marina_id = @m AND reason LIKE '[demo]%';
DELETE FROM marina_vessel_records WHERE marina_id = @m AND details LIKE '[demo]%';
DELETE b FROM bookings b JOIN users u ON u.id = b.user_id WHERE b.marina_id = @m AND u.email LIKE '%@demo.docknow.app';
DELETE FROM marina_slip_addon_catalog WHERE marina_id = @m AND addon_key LIKE 'demo_%';

-- ───── guests + boats ─────
INSERT IGNORE INTO users (email, full_name, phone, user_type, is_active, created_at, updated_at) VALUES
('elodie.marchand@demo.docknow.app','Élodie Marchand','+33655508721','guest',1,NOW(),NOW()),
('marco.rossi@demo.docknow.app','Marco Rossi','+393351000011','guest',1,NOW(),NOW()),
('lars.nielsen@demo.docknow.app','Lars Nielsen','+4520304050','guest',1,NOW(),NOW()),
('sofia.navarro@demo.docknow.app','Sofía Navarro','+526681234567','guest',1,NOW(),NOW()),
('james.porter@demo.docknow.app','James Porter','+16195550142','guest',1,NOW(),NOW()),
('ana.villalobos@demo.docknow.app','Ana Villalobos','+526687654321','guest',1,NOW(),NOW());
SET @u1 := (SELECT id FROM users WHERE email='elodie.marchand@demo.docknow.app');
SET @u2 := (SELECT id FROM users WHERE email='marco.rossi@demo.docknow.app');
SET @u3 := (SELECT id FROM users WHERE email='lars.nielsen@demo.docknow.app');
SET @u4 := (SELECT id FROM users WHERE email='sofia.navarro@demo.docknow.app');
SET @u5 := (SELECT id FROM users WHERE email='james.porter@demo.docknow.app');
SET @u6 := (SELECT id FROM users WHERE email='ana.villalobos@demo.docknow.app');

INSERT INTO marina_client_profiles (user_id, marina_id, created_by_host_id, notes, created_at, updated_at)
VALUES (@u1,@m,@h,NULL,NOW(),NOW()),(@u2,@m,@h,NULL,NOW(),NOW()),(@u3,@m,@h,NULL,NOW(),NOW()),
       (@u4,@m,@h,NULL,NOW(),NOW()),(@u5,@m,@h,NULL,NOW(),NOW()),(@u6,@m,@h,NULL,NOW(),NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW();

DELETE FROM boats WHERE owner_id IN (@u1,@u2,@u3,@u4,@u5,@u6);
INSERT INTO boats (owner_id,name,model,manufacturer,boat_type_id,year,length_meters,width_meters,draft_meters,registration_number,insurance_provider,insurance_policy_number,insurance_expires_on,is_active,created_at,updated_at) VALUES
(@u1,'Petit Prince','Oceanis 38','Beneteau',1,2019,11.70,3.99,1.90,'LR-F80213','AXA Marine','AX-559201',DATE_ADD(CURDATE(), INTERVAL 200 DAY),1,NOW(),NOW()),
(@u2,'Bella Luna','Lagoon 42','Lagoon',3,2021,12.80,7.70,1.25,'IT-NA-4471','Generali','GN-778120',DATE_ADD(CURDATE(), INTERVAL 20 DAY),1,NOW(),NOW()),
(@u3,'Copenhagen Dream','Princess F45','Princess',2,2018,14.20,4.30,1.10,'DK-COP-221','Topdanmark','TD-90021',DATE_ADD(CURDATE(), INTERVAL 300 DAY),1,NOW(),NOW()),
(@u4,'Mar de Cortés','Sea Ray 290','Sea Ray',6,2016,9.10,2.90,0.95,'MX-SIN-0098','GNP','GNP-23311',DATE_SUB(CURDATE(), INTERVAL 5 DAY),1,NOW(),NOW()),
(@u5,'Windspiel','Hallberg-Rassy 44','Hallberg-Rassy',1,2015,13.40,4.20,2.00,'US-CA-55123','BoatUS','BU-118822',DATE_ADD(CURDATE(), INTERVAL 150 DAY),1,NOW(),NOW()),
(@u6,'Gaviota','Azimut 50','Azimut',4,2020,15.10,4.50,1.30,'MX-SIN-0311','Qualitas','QL-55412',DATE_ADD(CURDATE(), INTERVAL 90 DAY),1,NOW(),NOW());
SET @b1 := (SELECT id FROM boats WHERE owner_id=@u1 LIMIT 1);
SET @b2 := (SELECT id FROM boats WHERE owner_id=@u2 LIMIT 1);
SET @b3 := (SELECT id FROM boats WHERE owner_id=@u3 LIMIT 1);
SET @b4 := (SELECT id FROM boats WHERE owner_id=@u4 LIMIT 1);
SET @b5 := (SELECT id FROM boats WHERE owner_id=@u5 LIMIT 1);
SET @b6 := (SELECT id FROM boats WHERE owner_id=@u6 LIMIT 1);

SET @sA4 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='A4');
SET @sA5 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='A5');
SET @sA6 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='A6');
SET @sA7 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='A7');
SET @sA8 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='A8');
SET @sB2 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='B2');
SET @sB4 := (SELECT id FROM slips WHERE marina_id=@m AND slip_number='B4');

-- ───── berth stays (CRM bookings) — boats on the map + POS "charge to berth" ─────
INSERT INTO bookings (user_id,marina_id,slip_id,boat_id,check_in_date,check_out_date,total_days,price_per_day,subtotal,service_fee,discount_amount,total_amount,special_requests,service_type,tax_amount,tax_rate,status,requires_approval,booking_origin,created_by_host_id,created_at,updated_at) VALUES
(@u3,@m,@sA6,@b3,DATE_SUB(CURDATE(),INTERVAL 3 DAY),DATE_ADD(CURDATE(),INTERVAL 9 DAY),12,1150,13800,0,0,16008,'[demo]','slip',2208,0.16,'confirmed',0,'crm',@h,NOW(),NOW()),
(@u5,@m,@sA5,@b5,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 7 DAY),7,1050,7350,0,0,8526,'[demo] arriving today','slip',1176,0.16,'confirmed',0,'crm',@h,NOW(),NOW()),
(@u2,@m,@sB2,@b2,DATE_SUB(CURDATE(),INTERVAL 6 DAY),DATE_ADD(CURDATE(),INTERVAL 1 DAY),7,980,6860,0,0,7957.6,'[demo] last night','slip',1097.6,0.16,'confirmed',0,'crm',@h,NOW(),NOW()),
(@u4,@m,@sA4,@b4,DATE_SUB(CURDATE(),INTERVAL 1 DAY),DATE_ADD(CURDATE(),INTERVAL 4 DAY),5,880,4400,0,0,5104,'[demo]','slip',704,0.16,'confirmed',0,'crm',@h,NOW(),NOW());
SET @bk3 := (SELECT id FROM bookings WHERE user_id=@u3 AND marina_id=@m ORDER BY id DESC LIMIT 1);
SET @bk5 := (SELECT id FROM bookings WHERE user_id=@u5 AND marina_id=@m ORDER BY id DESC LIMIT 1);
SET @bk2 := (SELECT id FROM bookings WHERE user_id=@u2 AND marina_id=@m ORDER BY id DESC LIMIT 1);

-- ───── vessels ─────
INSERT INTO marina_vessel_profiles (marina_id,boat_id,vessel_status,entry_date,expected_exit_date,flag_country,hull_color,engine_details,notes,updated_by_host_id) VALUES
(@m,@b3,'in_marina',DATE_SUB(CURDATE(),INTERVAL 3 DAY),DATE_ADD(CURDATE(),INTERVAL 9 DAY),'Denmark','Navy blue','2 × Volvo IPS 600','Owner prefers stern-to.',@h),
(@m,@b1,'away',NULL,NULL,'France','White','Yanmar 3JH5E 40 hp',NULL,@h),
(@m,@b6,'temporary_exit',DATE_SUB(CURDATE(),INTERVAL 60 DAY),DATE_ADD(CURDATE(),INTERVAL 300 DAY),'Mexico','White / grey','2 × MAN V8 1000','Annual contract holder.',@h)
ON DUPLICATE KEY UPDATE vessel_status = VALUES(vessel_status);
INSERT INTO marina_vessel_records (marina_id,boat_id,record_type,title,subtitle,email,phone,start_date,end_date,details,created_by_host_id) VALUES
(@m,@b3,'contact','Mikkel Hansen','Captain','mikkel.hansen@demo.docknow.app','+4522334455',NULL,NULL,'[demo] On board most days',@h),
(@m,@b3,'equipment','Zodiac Cadet 340','Tender · SN ZC-88211',NULL,NULL,DATE_SUB(CURDATE(),INTERVAL 400 DAY),DATE_ADD(CURDATE(),INTERVAL 330 DAY),'[demo] Next service in spring',@h),
(@m,@b3,'equipment','Viking RescYou 6p','Life raft',NULL,NULL,DATE_SUB(CURDATE(),INTERVAL 200 DAY),DATE_ADD(CURDATE(),INTERVAL 165 DAY),'[demo] Certified',@h),
(@m,@b3,'ownership','Lars Nielsen','100%',NULL,NULL,'2021-04-01',NULL,'[demo]',@h),
(@m,@b3,'ownership','Nordic Charter ApS','Previous owner',NULL,NULL,'2018-06-01','2021-03-31','[demo]',@h),
(@m,@b6,'authorization','Luis Ramírez','Sea trials & maintenance runs','luis.ramirez@demo.docknow.app','+526681112233',DATE_SUB(CURDATE(),INTERVAL 30 DAY),DATE_ADD(CURDATE(),INTERVAL 150 DAY),'[demo]',@h);

-- ───── services (per day vs fixed) ─────
INSERT INTO marina_slip_addon_catalog (marina_id,public_id,addon_key,name,category,unit_label,charge_basis,default_unit_price_usd,is_billable,is_active) VALUES
(@m,UUID(),'demo_electricity','Electricity 30A','service','day','per_day',180,1,1),
(@m,UUID(),'demo_water','Fresh water','service',NULL,'fixed',250,1,1),
(@m,UUID(),'demo_wifi','Marina Wi-Fi','service','day','per_day',60,1,1),
(@m,UUID(),'demo_hull','Hull cleaning','service',NULL,'fixed',2800,1,1),
(@m,UUID(),'demo_pumpout','Pump-out','service',NULL,'fixed',450,1,1),
(@m,UUID(),'demo_parking','Car parking','service','day','per_day',120,1,1),
(@m,UUID(),'demo_concierge','Concierge & provisioning','service',NULL,'fixed',900,1,1);
SET @svcE := (SELECT id FROM marina_slip_addon_catalog WHERE marina_id=@m AND addon_key='demo_electricity');
SET @svcW := (SELECT id FROM marina_slip_addon_catalog WHERE marina_id=@m AND addon_key='demo_water');

-- ───── berth requests ─────
INSERT INTO marina_berth_requests (public_id,marina_id,request_number,user_id,boat_id,arrival_date,departure_date,departure_port,arrival_port,channel,status,utilities_json,services_json,berth_price_per_day,quoted_total,payment_status,notes,internal_notes,created_by_host_id) VALUES
(UUID(),@m,'REQ-2026-9001',@u1,@b1,DATE_ADD(CURDATE(),INTERVAL 2 DAY),DATE_ADD(CURDATE(),INTERVAL 21 DAY),'Sicily','La Paz','email','pending','["electricity","water"]',
 JSON_ARRAY(JSON_OBJECT('addonId',@svcE,'name','Electricity 30A','basis','per_day','unitPrice',180,'quantity',1,'total',3420),JSON_OBJECT('addonId',@svcW,'name','Fresh water','basis','fixed','unitPrice',250,'quantity',1,'total',250)),
 880,20390,'unpaid','Arriving in the afternoon, needs help mooring.','demo',@h),
(UUID(),@m,'REQ-2026-9002',@u6,@b6,DATE_ADD(CURDATE(),INTERVAL 10 DAY),DATE_ADD(CURDATE(),INTERVAL 17 DAY),'Mazatlán',NULL,'phone','waitlisted','["electricity"]','[]',1300,9100,'unpaid','Large yacht — needs 15 m+ berth.','demo',@h),
(UUID(),@m,'REQ-2026-9003',@u5,@b5,DATE_ADD(CURDATE(),INTERVAL 30 DAY),DATE_ADD(CURDATE(),INTERVAL 37 DAY),'San Diego','Topolobampo','website','pending','["electricity","water","wifi"]','[]',1050,7350,'deposit','Second visit this season.','demo',@h),
(UUID(),@m,'REQ-2026-9004',@u4,@b4,DATE_SUB(CURDATE(),INTERVAL 20 DAY),DATE_SUB(CURDATE(),INTERVAL 15 DAY),NULL,NULL,'walk_in','declined','[]','[]',880,4400,'unpaid',NULL,'demo',@h);
UPDATE marina_berth_requests SET decline_reason='No berth available for those dates', decided_at=NOW(), decided_by_host_id=@h WHERE marina_id=@m AND request_number='REQ-2026-9004';
INSERT INTO marina_berth_request_documents (request_id,name,status,message,notify_email,emailed_at,created_by_host_id)
SELECT id,'Insurance certificate','received','Please send before arrival',1,NOW(),@h FROM marina_berth_requests WHERE marina_id=@m AND request_number='REQ-2026-9001'
UNION ALL SELECT id,'Vessel registration','requested','Please send before arrival',1,NOW(),@h FROM marina_berth_requests WHERE marina_id=@m AND request_number='REQ-2026-9001';

-- ───── contracts + temporary exit (sub-lettable berth) ─────
INSERT INTO bookings (user_id,marina_id,slip_id,boat_id,check_in_date,check_out_date,total_days,price_per_day,subtotal,service_fee,discount_amount,total_amount,special_requests,service_type,tax_amount,tax_rate,status,requires_approval,booking_origin,created_by_host_id,created_at,updated_at) VALUES
(@u6,@m,@sA8,@b6,DATE_SUB(CURDATE(),INTERVAL 60 DAY),DATE_ADD(CURDATE(),INTERVAL 305 DAY),365,520,189800,0,0,189800,'Contract CTR-2026-9001','slip',0,NULL,'confirmed',0,'crm',@h,NOW(),NOW());
SET @bk6 := LAST_INSERT_ID();
INSERT INTO marina_contracts (public_id,marina_id,contract_number,user_id,boat_id,slip_id,status,contract_type,start_date,end_date,price_total,billing_cycle,language,policy_note,contract_notes,internal_notes,contract_date,signed_by_host_id,booking_id,created_by_host_id) VALUES
(UUID(),@m,'CTR-2026-9001',@u6,@b6,@sA8,'active','annual',DATE_SUB(CURDATE(),INTERVAL 60 DAY),DATE_ADD(CURDATE(),INTERVAL 305 DAY),189800,'monthly','es','Standard annual terms','Includes electricity up to 300 kWh/month.','demo',DATE_SUB(CURDATE(),INTERVAL 65 DAY),@h,@bk6,@h),
(UUID(),@m,'CTR-2026-9002',@u3,@b3,@sB4,'draft','seasonal',DATE_ADD(CURDATE(),INTERVAL 30 DAY),DATE_ADD(CURDATE(),INTERVAL 212 DAY),98000,'quarterly','en',NULL,'Winter season berth.','demo',CURDATE(),@h,NULL,@h);
SET @c1 := (SELECT id FROM marina_contracts WHERE marina_id=@m AND contract_number='CTR-2026-9001');
SET @c2 := (SELECT id FROM marina_contracts WHERE marina_id=@m AND contract_number='CTR-2026-9002');
INSERT INTO marina_contract_events (contract_id,host_id,event_type,payload_json,created_at) VALUES
(@c1,@h,'created',JSON_OBJECT('contractNumber','CTR-2026-9001'),DATE_SUB(NOW(),INTERVAL 65 DAY)),
(@c1,@h,'booking_created',JSON_OBJECT('bookingId',@bk6),DATE_SUB(NOW(),INTERVAL 64 DAY)),
(@c1,@h,'status_changed',JSON_OBJECT('from','booked','to','active'),DATE_SUB(NOW(),INTERVAL 60 DAY)),
(@c1,@h,'email_sent',JSON_OBJECT('subject','Bienvenida a Marina Club Topolobampo'),DATE_SUB(NOW(),INTERVAL 59 DAY)),
(@c1,@h,'temporary_exit',JSON_OBJECT('fromDate',CURDATE()),DATE_SUB(NOW(),INTERVAL 2 DAY)),
(@c2,@h,'created',JSON_OBJECT('contractNumber','CTR-2026-9002'),NOW());
INSERT INTO marina_contract_reminders (contract_id,remind_on,message,is_done,created_by_host_id) VALUES
(@c1,DATE_SUB(CURDATE(),INTERVAL 1 DAY),'Ask for updated insurance policy',0,@h),
(@c1,DATE_ADD(CURDATE(),INTERVAL 275 DAY),'Renewal call',0,@h);
INSERT INTO marina_berth_absences (marina_id,slip_id,contract_id,booking_id,from_date,to_date,reason,allow_sublet,created_by_host_id) VALUES
(@m,@sA8,@c1,@bk6,DATE_SUB(CURDATE(),INTERVAL 2 DAY),DATE_ADD(CURDATE(),INTERVAL 18 DAY),'[demo] Cruising the Sea of Cortez',1,@h);

-- ───── invoicing ─────
INSERT INTO marina_invoices (public_id,marina_id,doc_type,doc_number,status,source,user_id,boat_id,booking_id,currency_code,issue_date,due_date,subtotal,discount_total,tax_total,total,amount_paid,notes,internal_notes,sent_at,paid_at,created_by_host_id) VALUES
(UUID(),@m,'invoice','INV-2026-9001','paid','booking',@u3,@b3,@bk3,'MXN',DATE_SUB(CURDATE(),INTERVAL 3 DAY),DATE_ADD(CURDATE(),INTERVAL 12 DAY),13800,0,2208,16008,16008,'Gracias por su visita.','demo',NOW(),NOW(),@h),
(UUID(),@m,'invoice','INV-2026-9002','sent','booking',@u2,@b2,@bk2,'MXN',DATE_SUB(CURDATE(),INTERVAL 25 DAY),DATE_SUB(CURDATE(),INTERVAL 10 DAY),6860,0,1097.6,7957.6,0,NULL,'demo',NOW(),NULL,@h),
(UUID(),@m,'invoice','INV-2026-9003','partially_paid','contract',@u6,@b6,@bk6,'MXN',DATE_SUB(CURDATE(),INTERVAL 30 DAY),DATE_ADD(CURDATE(),INTERVAL 5 DAY),15816.67,0,2530.67,18347.34,9000,'Cuota mensual contrato CTR-2026-9001','demo',NOW(),NULL,@h),
(UUID(),@m,'quote','QUO-2026-9001','sent','request',@u1,@b1,NULL,'MXN',CURDATE(),NULL,20390,0,3262.4,23652.4,0,'Válido por 15 días.','demo',NOW(),NULL,@h),
(UUID(),@m,'invoice',NULL,'draft','manual',@u5,@b5,NULL,'MXN',NULL,DATE_ADD(CURDATE(),INTERVAL 15 DAY),2800,0,448,3248,0,NULL,'demo',NULL,NULL,@h),
(UUID(),@m,'invoice',NULL,'scheduled','manual',@u4,@b4,NULL,'MXN',NULL,DATE_ADD(CURDATE(),INTERVAL 20 DAY),900,0,144,1044,0,NULL,'demo',NULL,NULL,@h);
UPDATE marina_invoices SET scheduled_send_on = DATE_ADD(CURDATE(),INTERVAL 3 DAY) WHERE marina_id=@m AND status='scheduled' AND internal_notes='demo';
UPDATE marina_invoices SET contract_id=@c1 WHERE marina_id=@m AND doc_number='INV-2026-9003';
INSERT INTO marina_invoice_items (invoice_id,sort_order,description,quantity,unit_label,unit_price,tax_rate,line_subtotal,line_tax,line_total)
SELECT id,0,'Berth A6 · 12 nights',12,'night',1150,0.16,13800,2208,16008 FROM marina_invoices WHERE marina_id=@m AND doc_number='INV-2026-9001'
UNION ALL SELECT id,0,'Berth B2 · 7 nights',7,'night',980,0.16,6860,1097.6,7957.6 FROM marina_invoices WHERE marina_id=@m AND doc_number='INV-2026-9002'
UNION ALL SELECT id,0,'Berth contract CTR-2026-9001 · monthly installment',1,NULL,15816.67,0.16,15816.67,2530.67,18347.34 FROM marina_invoices WHERE marina_id=@m AND doc_number='INV-2026-9003'
UNION ALL SELECT id,0,'Berth · 19 nights (REQ-2026-9001)',19,'night',880,0.16,16720,2675.2,19395.2 FROM marina_invoices WHERE marina_id=@m AND doc_number='QUO-2026-9001'
UNION ALL SELECT id,1,'Electricity 30A',19,'day',180,0.16,3420,547.2,3967.2 FROM marina_invoices WHERE marina_id=@m AND doc_number='QUO-2026-9001'
UNION ALL SELECT id,2,'Fresh water',1,NULL,250,0.16,250,40,290 FROM marina_invoices WHERE marina_id=@m AND doc_number='QUO-2026-9001'
UNION ALL SELECT id,0,'Hull cleaning',1,NULL,2800,0.16,2800,448,3248 FROM marina_invoices WHERE marina_id=@m AND status='draft' AND internal_notes='demo'
UNION ALL SELECT id,0,'Concierge & provisioning',1,NULL,900,0.16,900,144,1044 FROM marina_invoices WHERE marina_id=@m AND status='scheduled' AND internal_notes='demo';
INSERT INTO marina_invoice_payments (invoice_id,amount,method,reference,paid_on,created_by_host_id)
SELECT id,16008,'card','VISA ****4242',CURDATE(),@h FROM marina_invoices WHERE marina_id=@m AND doc_number='INV-2026-9001'
UNION ALL SELECT id,9000,'transfer','SPEI 8842211',DATE_SUB(CURDATE(),INTERVAL 7 DAY),@h FROM marina_invoices WHERE marina_id=@m AND doc_number='INV-2026-9003';

-- ───── staff absences ─────
INSERT INTO marina_staff_absences (marina_id,host_id,absence_type,from_date,to_date,reason,status,reviewed_by_host_id,reviewed_at,created_by_host_id) VALUES
(@m,@h,'vacation',DATE_ADD(CURDATE(),INTERVAL 40 DAY),DATE_ADD(CURDATE(),INTERVAL 46 DAY),'[demo] Family trip','approved',@h,NOW(),@h),
(@m,@h,'training',DATE_ADD(CURDATE(),INTERVAL 12 DAY),DATE_ADD(CURDATE(),INTERVAL 13 DAY),'[demo] Marina management course','pending',NULL,NULL,@h),
(@m,@h,'sick_leave',DATE_SUB(CURDATE(),INTERVAL 50 DAY),DATE_SUB(CURDATE(),INTERVAL 49 DAY),'[demo] Seasonal flu','approved',@h,NOW(),@h);

-- ───── outlets ─────
INSERT INTO marina_outlets (marina_id,name,kind,description,opening_hours,is_active,sort_order) VALUES
(@m,'El Faro Grill','restaurant','Seafood grill on the breakwater with sunset views.','Mon–Sun 12:00–23:00',1,0),
(@m,'Sunset Bar','bar','Cocktails and cold beer by the pool.','Mon–Sun 16:00–01:00',1,1),
(@m,'Chandlery','shop','Marine supplies, provisions and ice.','Mon–Sat 08:00–19:00',1,2),
(@m,'Fuel Dock','fuel','Diesel and gasoline at the entrance channel.','Daily 07:00–19:00',1,3);
SET @oGrill := (SELECT id FROM marina_outlets WHERE marina_id=@m AND name='El Faro Grill');
SET @oBar := (SELECT id FROM marina_outlets WHERE marina_id=@m AND name='Sunset Bar');
SET @oShop := (SELECT id FROM marina_outlets WHERE marina_id=@m AND name='Chandlery');
SET @oFuel := (SELECT id FROM marina_outlets WHERE marina_id=@m AND name='Fuel Dock');

-- ───── inventory ─────
INSERT INTO marina_inventory_items (marina_id,outlet_id,sku,name,category,unit_label,sale_price,cost_price,tax_rate,track_stock,stock_qty,low_stock_threshold,is_active) VALUES
(@m,@oBar,'BAR-COR-355','Corona 355 ml','Beer','bottle',55,22,0.16,1,96,24,1),
(@m,@oBar,'BAR-PAC-355','Pacífico 355 ml','Beer','bottle',55,21,0.16,1,14,24,1),
(@m,@oBar,'BAR-AGU-600','Agua Ciel 600 ml','Soft drinks','bottle',25,8,0.16,1,120,30,1),
(@m,@oBar,'BAR-COC-355','Coca-Cola 355 ml','Soft drinks','can',35,12,0.16,1,0,24,1),
(@m,@oShop,'SHP-ICE-5','Ice bag 5 kg','Provisions','bag',60,18,0.16,1,40,10,1),
(@m,@oShop,'SHP-ROP-12','Dock line 12 mm × 10 m','Rigging','each',890,520,0.16,1,8,3,1),
(@m,@oShop,'SHP-FEN-F3','Fender F3','Rigging','each',1450,880,0.16,1,4,2,1),
(@m,@oShop,'SHP-OIL-15','Engine oil 15W-40 (4 L)','Engine','jug',780,470,0.16,1,12,4,1),
(@m,@oShop,'SHP-FLR-01','Flare kit (SOLAS)','Safety','kit',2350,1500,0.16,1,2,2,1),
(@m,@oShop,'SHP-SUN-50','Sunscreen SPF 50','Provisions','each',220,110,0.16,1,25,6,1),
(@m,@oFuel,'FUEL-DSL','Marine diesel','Fuel','L',26.5,22.1,0.16,1,8200,1500,1),
(@m,@oFuel,'FUEL-GAS','Gasoline 92','Fuel','L',25.9,21.8,0.16,1,1200,1500,1);
INSERT INTO marina_inventory_movements (item_id,qty_delta,reason,unit_cost,reference,stock_after,created_by_host_id,created_at)
SELECT id,stock_qty,'count',cost_price,'Opening stock',stock_qty,@h,DATE_SUB(NOW(),INTERVAL 10 DAY) FROM marina_inventory_items WHERE marina_id=@m;
SET @iCorona := (SELECT id FROM marina_inventory_items WHERE marina_id=@m AND sku='BAR-COR-355');
SET @iIce := (SELECT id FROM marina_inventory_items WHERE marina_id=@m AND sku='SHP-ICE-5');
SET @iDiesel := (SELECT id FROM marina_inventory_items WHERE marina_id=@m AND sku='FUEL-DSL');

-- ───── menus ─────
INSERT INTO marina_menu_categories (outlet_id,name,sort_order) VALUES
(@oGrill,'Entradas',0),(@oGrill,'Del mar',1),(@oGrill,'Postres',2),(@oBar,'Cócteles',0),(@oBar,'Cervezas',1);
SET @cEnt := (SELECT id FROM marina_menu_categories WHERE outlet_id=@oGrill AND name='Entradas');
SET @cMar := (SELECT id FROM marina_menu_categories WHERE outlet_id=@oGrill AND name='Del mar');
SET @cPos := (SELECT id FROM marina_menu_categories WHERE outlet_id=@oGrill AND name='Postres');
SET @cCoc := (SELECT id FROM marina_menu_categories WHERE outlet_id=@oBar AND name='Cócteles');
SET @cCer := (SELECT id FROM marina_menu_categories WHERE outlet_id=@oBar AND name='Cervezas');
INSERT INTO marina_menu_items (outlet_id,category_id,name,description,price,tax_rate,allergens_json,tags_json,photo_url,inventory_item_id,is_available,sort_order) VALUES
(@oGrill,@cEnt,'Aguachile verde','Shrimp cured in lime, serrano and cucumber.',245,0.16,'["shellfish"]','["spicy","chef"]','https://images.unsplash.com/photo-1599021419847-d8a7a6aba5b4?w=400&q=70',NULL,1,0),
(@oGrill,@cEnt,'Guacamole de la casa','Avocado, pico de gallo and fresh totopos.',165,0.16,'[]','["vegan","gluten_free"]','https://images.unsplash.com/photo-1600335895229-6e75511892c8?w=400&q=70',NULL,1,1),
(@oGrill,@cEnt,'Tostada de marlin','Smoked marlin, chipotle mayo.',135,0.16,'["fish","eggs"]','[]',NULL,NULL,1,2),
(@oGrill,@cMar,'Pescado zarandeado','Whole snapper grilled Nayarit-style (for 2).',590,0.16,'["fish"]','["chef"]','https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&q=70',NULL,1,0),
(@oGrill,@cMar,'Camarones a la diabla','Gulf shrimp in spicy guajillo sauce, rice.',360,0.16,'["shellfish"]','["spicy"]',NULL,NULL,1,1),
(@oGrill,@cMar,'Tacos gobernador','Shrimp, cheese and peppers, corn tortillas.',285,0.16,'["shellfish","dairy"]','["new"]',NULL,NULL,1,2),
(@oGrill,@cMar,'Langosta Puerto Nuevo','Half lobster, beans, rice and flour tortillas.',720,0.16,'["shellfish","gluten"]','[]',NULL,NULL,0,3),
(@oGrill,@cPos,'Flan napolitano','Vanilla custard with caramel.',95,0.16,'["eggs","dairy"]','["vegetarian"]',NULL,NULL,1,0),
(@oGrill,@cPos,'Pay de limón','Key lime pie, graham crust.',105,0.16,'["gluten","dairy","eggs"]','["vegetarian"]',NULL,NULL,1,1),
(@oBar,@cCoc,'Margarita de tamarindo','Tequila, tamarind, chili rim.',145,0.16,'[]','["spicy"]','https://images.unsplash.com/photo-1556855810-ac404aa91e85?w=400&q=70',NULL,1,0),
(@oBar,@cCoc,'Mezcalita de maracuyá','Mezcal, passion fruit, lime.',155,0.16,'[]','["new"]',NULL,NULL,1,1),
(@oBar,@cCoc,'Piña colada','Rum, coconut and pineapple.',140,0.16,'["dairy"]','[]',NULL,NULL,1,2),
(@oBar,@cCer,'Corona','355 ml bottle',55,0.16,'["gluten"]','[]',NULL,@iCorona,1,0),
(@oBar,@cCer,'Michelada','Beer, lime, salsas and chili rim.',85,0.16,'["gluten"]','["spicy"]',NULL,NULL,1,1);

-- ───── POS sales (today) ─────
INSERT INTO marina_pos_sales (public_id,marina_id,outlet_id,sale_number,settlement,status,payment_method,user_id,booking_id,subtotal,tax_total,total,note,created_by_host_id,created_at) VALUES
(UUID(),@m,@oBar,'POS-2026-9001','paid','completed','card',NULL,NULL,365,58.4,423.4,'demo',@h,DATE_SUB(NOW(),INTERVAL 4 HOUR)),
(UUID(),@m,@oGrill,'POS-2026-9002','charged_to_stay','completed',NULL,@u3,@bk3,1165,186.4,1351.4,'demo',@h,DATE_SUB(NOW(),INTERVAL 2 HOUR)),
(UUID(),@m,@oFuel,'POS-2026-9003','paid','completed','cash',NULL,NULL,5300,848,6148,'demo',@h,DATE_SUB(NOW(),INTERVAL 1 HOUR));
SET @p1 := (SELECT id FROM marina_pos_sales WHERE marina_id=@m AND sale_number='POS-2026-9001');
SET @p2 := (SELECT id FROM marina_pos_sales WHERE marina_id=@m AND sale_number='POS-2026-9002');
SET @p3 := (SELECT id FROM marina_pos_sales WHERE marina_id=@m AND sale_number='POS-2026-9003');
INSERT INTO marina_pos_sale_lines (sale_id,source,inventory_item_id,menu_item_id,description,quantity,unit_price,tax_rate,line_total) VALUES
(@p1,'inventory',@iCorona,NULL,'Corona 355 ml',4,55,0.16,255.2),(@p1,'custom',NULL,NULL,'Margarita de tamarindo',1,145,0.16,168.2),
(@p2,'custom',NULL,NULL,'Pescado zarandeado',1,590,0.16,684.4),(@p2,'custom',NULL,NULL,'Camarones a la diabla',1,360,0.16,417.6),(@p2,'custom',NULL,NULL,'Aguachile verde',1,215,0.16,249.4),
(@p3,'inventory',@iDiesel,NULL,'Marine diesel',200,26.5,0.16,6148);
UPDATE marina_inventory_items SET stock_qty = stock_qty - 4 WHERE id=@iCorona;
UPDATE marina_inventory_items SET stock_qty = stock_qty - 200 WHERE id=@iDiesel;
INSERT INTO marina_inventory_movements (item_id,qty_delta,reason,reference,pos_sale_id,stock_after,created_by_host_id) VALUES
(@iCorona,-4,'sale','POS-2026-9001',@p1,92,@h),(@iDiesel,-200,'sale','POS-2026-9003',@p3,8000,@h);
INSERT INTO booking_post_stay_charges (booking_id,charge_type,description,amount_usd,created_by_host_id) VALUES (@bk3,'other','POS-2026-9002 · El Faro Grill (3 items)',1351.4,@h);
UPDATE marina_pos_sales SET post_stay_charge_id = LAST_INSERT_ID() WHERE id=@p2;

-- ───── hotel ─────
INSERT INTO marina_room_types (marina_id,name,description,capacity,base_rate,tax_rate,amenities_json,is_active) VALUES
(@m,'Doble vista marina','Two queen beds facing the docks.',4,1850,0.16,'["Marina view","Balcony","A/C","Wi-Fi"]',1),
(@m,'King suite','King bed, living area and terrace.',2,2650,0.16,'["Sea view","Terrace","Bathtub","A/C"]',1),
(@m,'Crew cabin','Compact room for yacht crews.',2,950,0.16,'["A/C","Wi-Fi"]',1);
SET @rtD := (SELECT id FROM marina_room_types WHERE marina_id=@m AND name='Doble vista marina');
SET @rtK := (SELECT id FROM marina_room_types WHERE marina_id=@m AND name='King suite');
SET @rtC := (SELECT id FROM marina_room_types WHERE marina_id=@m AND name='Crew cabin');
INSERT INTO marina_rooms (marina_id,room_type_id,room_number,floor,status,housekeeping) VALUES
(@m,@rtD,'101','1','available','clean'),(@m,@rtD,'102','1','available','dirty'),(@m,@rtD,'103','1','available','inspected'),
(@m,@rtD,'104','1','out_of_service','dirty'),(@m,@rtK,'201','2','available','inspected'),(@m,@rtK,'202','2','available','clean'),
(@m,@rtC,'C1','0','available','clean'),(@m,@rtC,'C2','0','available','dirty');
SET @r101 := (SELECT id FROM marina_rooms WHERE marina_id=@m AND room_number='101');
SET @r102 := (SELECT id FROM marina_rooms WHERE marina_id=@m AND room_number='102');
SET @r201 := (SELECT id FROM marina_rooms WHERE marina_id=@m AND room_number='201');
SET @r202 := (SELECT id FROM marina_rooms WHERE marina_id=@m AND room_number='202');
SET @rC1 := (SELECT id FROM marina_rooms WHERE marina_id=@m AND room_number='C1');
INSERT INTO marina_room_bookings (public_id,marina_id,room_id,booking_number,user_id,berth_booking_id,check_in,check_out,guests,nightly_rate,total,status,notes,created_by_host_id) VALUES
(UUID(),@m,@r201,'RM-2026-9001',@u3,@bk3,DATE_SUB(CURDATE(),INTERVAL 2 DAY),DATE_ADD(CURDATE(),INTERVAL 3 DAY),2,2650,13250,'checked_in','[demo] Owner of Copenhagen Dream',@h),
(UUID(),@m,@r101,'RM-2026-9002',@u5,@bk5,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 4 DAY),2,1850,7400,'reserved','[demo] Arriving with the boat',@h),
(UUID(),@m,@rC1,'RM-2026-9003',@u3,@bk3,DATE_SUB(CURDATE(),INTERVAL 3 DAY),CURDATE(),1,950,2850,'checked_in','[demo] Captain Mikkel',@h),
(UUID(),@m,@r202,'RM-2026-9004',@u1,NULL,DATE_ADD(CURDATE(),INTERVAL 2 DAY),DATE_ADD(CURDATE(),INTERVAL 6 DAY),2,2650,10600,'reserved','[demo]',@h),
(UUID(),@m,@r102,'RM-2026-9005',@u2,@bk2,DATE_ADD(CURDATE(),INTERVAL 5 DAY),DATE_ADD(CURDATE(),INTERVAL 9 DAY),3,1850,7400,'reserved','[demo]',@h);
