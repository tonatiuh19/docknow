-- Migration: Update contact address, phone, and jurisdiction in Terms of Service and Privacy Policy
-- Reflects new company address: 2717 West Coast Hwy. Suite C, Newport Beach, CA 92663
-- Phone: (800) 782-0464
-- Jurisdiction updated from San Francisco County to Orange County

-- ============================================================
-- TERMS OF SERVICE — English (full content, contact section)
-- ============================================================
UPDATE `content_pages`
SET `content_en` = REPLACE(
  `content_en`,
  '<h2>20. Contact Information</h2>\n<p>If you have questions, concerns, or notices regarding these Terms, please contact:</p>\n<p><strong>DockNow Legal</strong><br>Email: legal@docknow.com<br>Support: support@docknow.com<br>Website: www.docknow.com</p>',
  '<h2>20. Contact Information</h2>\n<p>If you have questions, concerns, or notices regarding these Terms, please contact:</p>\n<p><strong>DockNow Legal</strong><br>Email: legal@docknow.com<br>Support: support@docknow.com<br>Phone: (800) 782-0464<br>Website: www.docknow.com<br>Address: 2717 West Coast Hwy. Suite C, Newport Beach, CA 92663</p>'
)
WHERE `slug` = 'terms-of-service';

-- Update jurisdiction: San Francisco County → Orange County (Terms EN)
UPDATE `content_pages`
SET `content_en` = REPLACE(
  `content_en`,
  'Courts in San Francisco County, California have exclusive jurisdiction for matters not subject to arbitration.',
  'Courts in Orange County, California have exclusive jurisdiction for matters not subject to arbitration.'
)
WHERE `slug` = 'terms-of-service';

UPDATE `content_pages`
SET `content_en` = REPLACE(
  `content_en`,
  'state and federal courts located in San Francisco County, California for any legal action',
  'state and federal courts located in Orange County, California for any legal action'
)
WHERE `slug` = 'terms-of-service';

-- ============================================================
-- TERMS OF SERVICE — Spanish (abbreviated contact section)
-- ============================================================
UPDATE `content_pages`
SET `content_es` = REPLACE(
  `content_es`,
  '<h2>13. Contact</h2>\n<p><strong>DockNow Legal</strong><br>Email: legal@docknow.com<br>Support: support@docknow.com</p>',
  '<h2>13. Contact</h2>\n<p><strong>DockNow Legal</strong><br>Email: legal@docknow.com<br>Support: support@docknow.com<br>Phone: (800) 782-0464<br>Address: 2717 West Coast Hwy. Suite C, Newport Beach, CA 92663</p>'
)
WHERE `slug` = 'terms-of-service';

-- Update jurisdiction: San Francisco County → Orange County (Terms ES)
UPDATE `content_pages`
SET `content_es` = REPLACE(
  `content_es`,
  'Courts in San Francisco County, California have exclusive jurisdiction for matters not subject to arbitration.',
  'Courts in Orange County, California have exclusive jurisdiction for matters not subject to arbitration.'
)
WHERE `slug` = 'terms-of-service';

-- ============================================================
-- PRIVACY POLICY — English (full content, contact section)
-- ============================================================
UPDATE `content_pages`
SET `content_en` = REPLACE(
  `content_en`,
  '<h2>15. Contact Us</h2>\n<p>If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact:</p>\n<p><strong>DockNow Privacy Team</strong><br>Email: privacy@docknow.com<br>Support: support@docknow.com<br>Website: www.docknow.com</p>',
  '<h2>15. Contact Us</h2>\n<p>If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact:</p>\n<p><strong>DockNow Privacy Team</strong><br>Email: privacy@docknow.com<br>Support: support@docknow.com<br>Phone: (800) 782-0464<br>Website: www.docknow.com<br>Address: 2717 West Coast Hwy. Suite C, Newport Beach, CA 92663</p>'
)
WHERE `slug` = 'privacy-policy';

-- ============================================================
-- PRIVACY POLICY — Spanish (abbreviated contact section)
-- ============================================================
UPDATE `content_pages`
SET `content_es` = REPLACE(
  `content_es`,
  '<h2>11. Contact Us</h2>\n<p><strong>DockNow Privacy Team</strong><br>Email: privacy@docknow.com<br>Support: support@docknow.com<br>Website: www.docknow.com</p>',
  '<h2>11. Contact Us</h2>\n<p><strong>DockNow Privacy Team</strong><br>Email: privacy@docknow.com<br>Support: support@docknow.com<br>Phone: (800) 782-0464<br>Website: www.docknow.com<br>Address: 2717 West Coast Hwy. Suite C, Newport Beach, CA 92663</p>'
)
WHERE `slug` = 'privacy-policy';
