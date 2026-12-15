-- Support phone lines: DockNow's Twilio numbers live in the DB (not env) so more lines can be
-- added from the admin panel (/admin/support/phone-lines). Twilio account keys stay in env.
-- TiDB: each ALTER is separate (a statement can't reference a column added in the same ALTER).

CREATE TABLE IF NOT EXISTS support_phone_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  phone_e164 VARCHAR(20) NOT NULL COMMENT 'E.164, e.g. +19498765484',
  twilio_sid VARCHAR(64) NULL COMMENT 'Twilio IncomingPhoneNumber SID (PN…)',
  label VARCHAR(80) NULL COMMENT 'Staff-facing name, e.g. "US support"',
  default_locale ENUM('en', 'es') NULL COMMENT 'Call language; NULL = ask the caller (EN/ES prompt)',
  sms_enabled TINYINT(1) NOT NULL DEFAULT 1,
  voice_enabled TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_primary TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Number quoted to people and used when a chat has no line',
  webhooks_connected_at DATETIME NULL COMMENT 'Last time the admin panel pointed Twilio at DockNow',
  created_by_host_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_support_phone_lines_phone (phone_e164)
);

INSERT IGNORE INTO support_phone_lines (phone_e164, twilio_sid, label, default_locale, sms_enabled, voice_enabled, is_active, is_primary)
VALUES ('+19498765484', 'PNc46f3e1a48ab03b82876d51c04538f6a', 'DockNow support (US)', NULL, 1, 1, 1, 1);

ALTER TABLE support_chats
  ADD COLUMN phone_line_id INT NULL COMMENT 'support_phone_lines.id the SMS/call came in on (replies go out from it)' AFTER call_sid;

ALTER TABLE support_chats
  ADD KEY idx_support_chats_line (phone_line_id);

UPDATE support_chats
SET phone_line_id = (SELECT id FROM support_phone_lines WHERE phone_e164 = '+19498765484')
WHERE channel <> 'web' AND phone_line_id IS NULL;
