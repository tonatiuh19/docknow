-- Guests may complete selected marina paperwork after payment (same pattern as FMM).
-- El Cid cabotage stays required before arrival, but is no longer a payment gate.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `marina_pre_checkout_steps`
  ADD COLUMN `allow_later` tinyint(1) NOT NULL DEFAULT 0
    COMMENT 'Guests may complete this step after payment'
    AFTER `is_required`;

UPDATE `marina_pre_checkout_steps`
SET
  `allow_later` = 1,
  `description` = 'Marina El Cid Mazatlán arrival paperwork for coastal traffic. Upload now or after payment — required before you arrive. Choose your vessel flag, then insurance and last-port departure notice, plus the Mexican-flag or foreign-flag documents that apply.',
  `updated_at` = NOW()
WHERE LOWER(TRIM(`title`)) = 'arrival documents (cabotage)';
