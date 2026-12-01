-- i18n: Spanish names/descriptions for seabed types (TiDB Cloud Serverless / MySQL 8). Additive only.
-- Returned in the same fields on /api/marinas/filters?lang=es (English fallback); without lang → English.
-- One change per ALTER (TiDB multi-schema-change safety).

ALTER TABLE `seabed_types` ADD COLUMN `name_es` VARCHAR(100) DEFAULT NULL;
ALTER TABLE `seabed_types` ADD COLUMN `description_es` TEXT DEFAULT NULL;

UPDATE `seabed_types` SET `name_es` = 'Arena', `description_es` = 'Fondo arenoso: buen agarre' WHERE `slug` = 'sand';
UPDATE `seabed_types` SET `name_es` = 'Lodo', `description_es` = 'Fondo lodoso: agarre excelente' WHERE `slug` = 'mud';
UPDATE `seabed_types` SET `name_es` = 'Arcilla', `description_es` = 'Fondo de arcilla: agarre excelente' WHERE `slug` = 'clay';
UPDATE `seabed_types` SET `name_es` = 'Roca', `description_es` = 'Fondo rocoso: agarre deficiente' WHERE `slug` = 'rock';
UPDATE `seabed_types` SET `name_es` = 'Coral', `description_es` = 'Fondo de coral: agarre deficiente, evite fondear' WHERE `slug` = 'coral';
UPDATE `seabed_types` SET `name_es` = 'Grava', `description_es` = 'Fondo de grava: agarre moderado' WHERE `slug` = 'gravel';
UPDATE `seabed_types` SET `name_es` = 'Algas', `description_es` = 'Fondo con algas: agarre deficiente' WHERE `slug` = 'weed';
UPDATE `seabed_types` SET `name_es` = 'Mixto', `description_es` = 'Fondo de composición mixta' WHERE `slug` = 'mixed';
