-- Grant cesar@docknow.com host MCP/fleet access
-- TiDB / MySQL 8 compatible
-- Idempotent: safe to re-run

-- 1) Ensure host exists and is active
INSERT INTO hosts (
  marina_id, role, email, full_name, phone_code, country_code, company_name,
  is_active, email_verified, preferred_locale, created_at, updated_at
)
SELECT
  NULL, 'manager', 'cesar@docknow.com', 'Cesar', '+1', 'US', 'DockNow',
  1, 1, 'en', NOW(), NOW()
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM hosts WHERE LOWER(email) = 'cesar@docknow.com'
);

UPDATE hosts
SET is_active = 1,
    email_verified = 1,
    full_name = COALESCE(NULLIF(TRIM(full_name), ''), 'Cesar'),
    company_name = COALESCE(company_name, 'DockNow'),
    role = 'manager',
    updated_at = NOW()
WHERE LOWER(email) = 'cesar@docknow.com';

-- 2) Assign all active marinas (manager) for fleet MCP tools
INSERT INTO marina_hosts (host_id, marina_id, role, created_at)
SELECT h.id, m.id, 'manager', NOW()
FROM hosts h
CROSS JOIN marinas m
WHERE LOWER(h.email) = 'cesar@docknow.com'
  AND m.is_active = 1
  AND NOT EXISTS (
    SELECT 1 FROM marina_hosts mh
    WHERE mh.host_id = h.id AND mh.marina_id = m.id
  );

-- 3) Sync legacy hosts.marina_id
UPDATE hosts h
JOIN (
  SELECT host_id, MIN(marina_id) AS marina_id
  FROM marina_hosts
  GROUP BY host_id
) mh ON mh.host_id = h.id
SET h.marina_id = mh.marina_id,
    h.role = 'manager',
    h.updated_at = NOW()
WHERE LOWER(h.email) = 'cesar@docknow.com';

-- 4) Verify
SELECT h.id, h.email, h.full_name, h.is_active, h.role, COUNT(mh.marina_id) AS marinas
FROM hosts h
LEFT JOIN marina_hosts mh ON mh.host_id = h.id
WHERE LOWER(h.email) = 'cesar@docknow.com'
GROUP BY h.id, h.email, h.full_name, h.is_active, h.role;
