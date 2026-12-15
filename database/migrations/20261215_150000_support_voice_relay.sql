-- Natural voice (Twilio ConversationRelay) per support line, with automatic fallback to the
-- classic Gather flow. TiDB: one change per ALTER.

ALTER TABLE support_phone_lines
  ADD COLUMN voice_engine ENUM('classic', 'natural') NOT NULL DEFAULT 'classic'
  COMMENT 'classic = Gather/Say loop; natural = ConversationRelay (falls back to classic)' AFTER voice_enabled;

ALTER TABLE support_chats
  ADD COLUMN voice_engine ENUM('classic', 'natural') NULL COMMENT 'Engine a call used (voice chats)' AFTER phone_line_id;

ALTER TABLE support_chats
  ADD COLUMN relay_failed_at DATETIME NULL COMMENT 'Natural voice failed on this call (circuit breaker)' AFTER voice_engine;

ALTER TABLE support_chats
  ADD KEY idx_support_chats_relay_failed (relay_failed_at);
