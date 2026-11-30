-- Add insurance + FMM file pre-checkout steps for Golden Gate Harbor Marina.
-- Idempotent: safe to run multiple times.

SET @target_marina_id := (
  SELECT id
  FROM marinas
  WHERE name = 'Golden Gate Harbor Marina'
  LIMIT 1
);

INSERT INTO marina_pre_checkout_steps (
  marina_id,
  step_order,
  title,
  description,
  is_required,
  is_active,
  created_at,
  updated_at
)
SELECT
  @target_marina_id,
  COALESCE(
    (
      SELECT MAX(existing.step_order) + 1
      FROM marina_pre_checkout_steps existing
      WHERE existing.marina_id = @target_marina_id
    ),
    1
  ),
  'Insurance input file',
  'Upload a valid boat insurance document before arrival.',
  1,
  1,
  NOW(),
  NOW()
WHERE @target_marina_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM marina_pre_checkout_steps s
    WHERE s.marina_id = @target_marina_id
      AND LOWER(TRIM(s.title)) = 'insurance input file'
  );

SET @insurance_step_id := (
  SELECT id
  FROM marina_pre_checkout_steps
  WHERE marina_id = @target_marina_id
    AND LOWER(TRIM(title)) = 'insurance input file'
  ORDER BY id DESC
  LIMIT 1
);

INSERT INTO pre_checkout_step_fields (
  step_id,
  field_order,
  field_type,
  field_label,
  field_name,
  placeholder,
  help_text,
  is_required,
  file_types_allowed,
  max_file_size_mb,
  max_files,
  created_at,
  updated_at
)
SELECT
  @insurance_step_id,
  1,
  'file',
  'Insurance input file',
  'insurance_input_file',
  NULL,
  'Accepted formats: PDF, JPG, JPEG, PNG (max 12MB).',
  1,
  'pdf,jpg,jpeg,png',
  12,
  1,
  NOW(),
  NOW()
WHERE @insurance_step_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM pre_checkout_step_fields f
    WHERE f.step_id = @insurance_step_id
      AND f.field_name = 'insurance_input_file'
  );

INSERT INTO marina_pre_checkout_steps (
  marina_id,
  step_order,
  title,
  description,
  is_required,
  is_active,
  created_at,
  updated_at
)
SELECT
  @target_marina_id,
  COALESCE(
    (
      SELECT MAX(existing.step_order) + 1
      FROM marina_pre_checkout_steps existing
      WHERE existing.marina_id = @target_marina_id
    ),
    1
  ),
  'FMM input file',
  'Upload the FMM document required for arrival processing.',
  1,
  1,
  NOW(),
  NOW()
WHERE @target_marina_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM marina_pre_checkout_steps s
    WHERE s.marina_id = @target_marina_id
      AND LOWER(TRIM(s.title)) = 'fmm input file'
  );

SET @fmm_step_id := (
  SELECT id
  FROM marina_pre_checkout_steps
  WHERE marina_id = @target_marina_id
    AND LOWER(TRIM(title)) = 'fmm input file'
  ORDER BY id DESC
  LIMIT 1
);

INSERT INTO pre_checkout_step_fields (
  step_id,
  field_order,
  field_type,
  field_label,
  field_name,
  placeholder,
  help_text,
  is_required,
  file_types_allowed,
  max_file_size_mb,
  max_files,
  created_at,
  updated_at
)
SELECT
  @fmm_step_id,
  1,
  'file',
  'FMM input file',
  'fmm_input_file',
  NULL,
  'Accepted formats: PDF, JPG, JPEG, PNG (max 12MB).',
  1,
  'pdf,jpg,jpeg,png',
  12,
  1,
  NOW(),
  NOW()
WHERE @fmm_step_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM pre_checkout_step_fields f
    WHERE f.step_id = @fmm_step_id
      AND f.field_name = 'fmm_input_file'
  );
