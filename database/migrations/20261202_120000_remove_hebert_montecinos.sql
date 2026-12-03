-- Remove Hebert Montecinos (hebert@trueduplora.com) from DockNow: host account (El Cid manager) and guest account.
-- Audited 2026-12-02: no bookings, conversations, reviews or other rows reference either account.
-- Backup of the deleted rows kept outside the repo (~/docknow-prod-backups/hebert_20261202_114422.sql).
-- Idempotent: keyed on the email, safe to re-run. Unrelated "Hebert's Marina" (Lake Charles, LA directory listing) is NOT touched.

DELETE hn FROM host_notifications hn JOIN hosts h ON h.id = hn.host_id WHERE h.email = 'hebert@trueduplora.com';
DELETE hs FROM host_sessions hs JOIN hosts h ON h.id = hs.host_id WHERE h.email = 'hebert@trueduplora.com';
DELETE mh FROM marina_hosts mh JOIN hosts h ON h.id = mh.host_id WHERE h.email = 'hebert@trueduplora.com';
DELETE FROM hosts WHERE email = 'hebert@trueduplora.com';

DELETE us FROM user_sessions us JOIN users u ON u.id = us.user_id WHERE u.email = 'hebert@trueduplora.com';
DELETE FROM users WHERE email = 'hebert@trueduplora.com';

-- AI audit log excerpt that listed the host team: redact his name/email.
UPDATE host_ai_audit_logs
   SET reply_excerpt = REPLACE(REPLACE(reply_excerpt, 'hebert@trueduplora.com', '[removed]'), 'Hebert Montecinos', '[removed]')
 WHERE reply_excerpt LIKE '%hebert@trueduplora.com%';
