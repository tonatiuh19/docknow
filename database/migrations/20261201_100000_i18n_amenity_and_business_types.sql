-- i18n: Spanish names for amenity types and marina business types (TiDB Cloud Serverless / MySQL 8). Additive only.
-- The API returns them in the same fields when the website asks for lang=es, falling back to English when empty.
-- Clients that don't pass lang (mobile app) keep getting English. Slugs are unchanged (filters still use them).
-- One change per ALTER (TiDB multi-schema-change safety).

ALTER TABLE `amenity_types` ADD COLUMN `name_es` VARCHAR(100) DEFAULT NULL;
ALTER TABLE `marina_business_types` ADD COLUMN `name_es` VARCHAR(100) DEFAULT NULL;
ALTER TABLE `marina_business_types` ADD COLUMN `description_es` TEXT DEFAULT NULL;

UPDATE `amenity_types` SET `name_es` = 'Electricidad' WHERE `slug` = 'electricity';
UPDATE `amenity_types` SET `name_es` = 'Agua' WHERE `slug` = 'water';
UPDATE `amenity_types` SET `name_es` = 'WiFi' WHERE `slug` = 'wifi';
UPDATE `amenity_types` SET `name_es` = 'Combustible' WHERE `slug` = 'fuel';
UPDATE `amenity_types` SET `name_es` = 'Baños' WHERE `slug` = 'restrooms';
UPDATE `amenity_types` SET `name_es` = 'Regaderas' WHERE `slug` = 'showers';
UPDATE `amenity_types` SET `name_es` = 'Seguridad' WHERE `slug` = 'security';
UPDATE `amenity_types` SET `name_es` = 'Restaurante' WHERE `slug` = 'restaurant';
UPDATE `amenity_types` SET `name_es` = 'Lavandería' WHERE `slug` = 'laundry';
UPDATE `amenity_types` SET `name_es` = 'Estacionamiento' WHERE `slug` = 'parking';

UPDATE `marina_business_types` SET `name_es` = 'Marina de servicio completo',
  `description_es` = 'Marina completa con amarres en agua, combustible y todos los servicios' WHERE `slug` = 'full-service-marina';
UPDATE `marina_business_types` SET `name_es` = 'Marina seca',
  `description_es` = 'Marina especializada en almacenamiento de embarcaciones en seco' WHERE `slug` = 'dry-storage-marina';
UPDATE `marina_business_types` SET `name_es` = 'Puerto privado',
  `description_es` = 'Instalación de atraque privada' WHERE `slug` = 'private-port';
UPDATE `marina_business_types` SET `name_es` = 'Club de yates',
  `description_es` = 'Club privado con instalaciones de marina' WHERE `slug` = 'yacht-club';
UPDATE `marina_business_types` SET `name_es` = 'Puerto / bahía',
  `description_es` = 'Cuerpo de agua protegido con boyas de amarre y fondeaderos. Incluye caletas como sububicaciones dentro o cerca del puerto (p. ej., puertos y caletas de la isla Catalina con boyas de amarre en renta).' WHERE `slug` = 'harbor';
