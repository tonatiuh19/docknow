-- Append Mexico FMM data handling to Privacy Policy and Terms (content_pages CMS).
-- Safe to re-run: only inserts section markers if missing.

UPDATE `content_pages`
SET
  `content_en` = CONCAT(
    `content_en`,
    '\n\n<h2>Mexico FMM / Immigration Documentation</h2>\n',
    '<p>When you book at a Mexico marina that requires Forma Migratoria Múltiple (FMM) assistance, DockNow may collect passport-related information (names, nationality, date of birth, sex, passport number, country of residence), vessel details, and Mexico stay information so we can pre-fill the official FMM form for your use.</p>\n',
    '<p>This information is used only to generate your FMM documents and related arrival kit materials, and to show marina hosts the crew roster for compliance assistance. DockNow does not replace Instituto Nacional de Migración (INM). Entry stamps and stay decisions are made solely by Mexican immigration authorities.</p>\n',
    '<p><strong>Retention:</strong> FMM crew and passport data are retained for the booking lifecycle (through your stay window), after which they are deleted or anonymized, unless a longer period is required by law or an unresolved compliance dispute.</p>\n',
    '<p>You are responsible for verifying that pre-filled forms match your passport before printing, signing, and presenting them.</p>'
  ),
  `updated_at` = NOW()
WHERE `slug` = 'privacy-policy'
  AND `content_en` NOT LIKE '%Mexico FMM / Immigration Documentation%';

UPDATE `content_pages`
SET
  `content_en` = CONCAT(
    `content_en`,
    '\n\n<h2>Mexico FMM Concierge</h2>\n',
    '<p>DockNow may offer tools that help Guests collect information and pre-fill the official Mexican Forma Migratoria Múltiple (FMM) for maritime arrivals. By using these tools, you attest that the information you provide is accurate and authorize DockNow to generate completed FMM documents for your personal presentation to immigration authorities and marina operators.</p>\n',
    '<p>DockNow is not an immigration authority, attorney, or agent of INM. Pre-filled forms do not guarantee entry, stay authorization, or fee compliance. Guests remain solely responsible for compliance with Mexican immigration law, fees (including Banjercito), and presentation of documents at the port of entry.</p>'
  ),
  `updated_at` = NOW()
WHERE `slug` = 'terms-of-service'
  AND `content_en` NOT LIKE '%Mexico FMM Concierge%';
