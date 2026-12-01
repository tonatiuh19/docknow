-- i18n: Spanish FAQ content + a saved language per guest (TiDB Cloud Serverless / MySQL 8). Additive only.
--  * faq_categories / faq_questions: *_es columns. The API returns them when the site asks for lang=es,
--    falling back to English when empty (clients that don't pass lang keep getting English).
--  * users.preferred_locale: the guest's chosen site language ('en' | 'es'); picks the language of guest emails.
-- One change per ALTER (TiDB multi-schema-change safety).

ALTER TABLE `faq_categories` ADD COLUMN `name_es` VARCHAR(100) DEFAULT NULL;
ALTER TABLE `faq_categories` ADD COLUMN `description_es` TEXT DEFAULT NULL;
ALTER TABLE `faq_questions` ADD COLUMN `question_es` VARCHAR(500) DEFAULT NULL;
ALTER TABLE `faq_questions` ADD COLUMN `answer_es` TEXT DEFAULT NULL;

ALTER TABLE `users`
  ADD COLUMN `preferred_locale` VARCHAR(5) DEFAULT NULL
  COMMENT 'Guest site language (en, es): language of guest emails; NULL = English';
