insert into public.practices (
  id,
  name,
  slug,
  specialty,
  timezone,
  phone,
  email,
  status
) values (
  '11111111-1111-1111-1111-111111111111',
  'Harbor Family Medicine',
  'harbor-family-medicine',
  'Primary Care',
  'America/New_York',
  '(555) 482-1100',
  'ops@harborfamily.example',
  'active'
)
on conflict (id) do nothing;

insert into public.providers (
  id,
  practice_id,
  first_name,
  last_name,
  provider_type,
  specialty,
  email
) values
  (
    '22222222-2222-2222-2222-222222222221',
    '11111111-1111-1111-1111-111111111111',
    'Maya',
    'Patel',
    'Physician',
    'Family Medicine',
    'maya.patel@harborfamily.example'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'Jordan',
    'Lee',
    'Nurse Practitioner',
    'Preventive Care',
    'jordan.lee@harborfamily.example'
  )
on conflict (id) do nothing;

insert into public.payers (
  id,
  practice_id,
  name,
  payer_type,
  claim_submission_mode
) values
  (
    '33333333-3333-3333-3333-333333333331',
    '11111111-1111-1111-1111-111111111111',
    'Blue Horizon Health',
    'commercial',
    'simulated'
  ),
  (
    '33333333-3333-3333-3333-333333333332',
    '11111111-1111-1111-1111-111111111111',
    'Medicare',
    'government',
    'simulated'
  )
on conflict (id) do nothing;

insert into public.payer_plans (
  id,
  practice_id,
  payer_id,
  plan_name,
  plan_code,
  coverage_type,
  timely_filing_days,
  authorization_required
) values
  (
    '44444444-4444-4444-4444-444444444441',
    '11111111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333331',
    'Blue Horizon PPO',
    'BHPPO',
    'Medical',
    90,
    false
  ),
  (
    '44444444-4444-4444-4444-444444444442',
    '11111111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333332',
    'Traditional Medicare',
    'MC-A',
    'Medical',
    365,
    false
  )
on conflict (id) do nothing;

insert into public.patients (
  id,
  practice_id,
  medical_record_number,
  first_name,
  last_name,
  date_of_birth,
  sex,
  preferred_language,
  email,
  phone,
  billing_status,
  patient_since
) values
  (
    '55555555-5555-5555-5555-555555555551',
    '11111111-1111-1111-1111-111111111111',
    'MRN-1001',
    'Elena',
    'Morris',
    '1986-08-14',
    'F',
    'English',
    'elena.morris@example.com',
    '(555) 201-9931',
    'active',
    '2024-01-12'
  ),
  (
    '55555555-5555-5555-5555-555555555552',
    '11111111-1111-1111-1111-111111111111',
    'MRN-1002',
    'Caleb',
    'Nguyen',
    '1979-03-08',
    'M',
    'Spanish',
    'caleb.nguyen@example.com',
    '(555) 201-9942',
    'active',
    '2024-06-01'
  )
on conflict (id) do nothing;

insert into public.patient_contacts (
  practice_id,
  patient_id,
  address_line_1,
  city,
  state,
  postal_code,
  emergency_contact_name,
  emergency_contact_phone,
  guarantor_name,
  guarantor_relationship
) values
  (
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    '12 Cedar Lane',
    'Boston',
    'MA',
    '02118',
    'Darren Morris',
    '(555) 201-8820',
    'Elena Morris',
    'Self'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555552',
    '89 Harbor Street',
    'Boston',
    'MA',
    '02110',
    'Nina Nguyen',
    '(555) 201-8821',
    'Caleb Nguyen',
    'Self'
  )
on conflict (patient_id) do nothing;

insert into public.patient_insurances (
  id,
  practice_id,
  patient_id,
  payer_id,
  payer_plan_id,
  coverage_rank,
  member_id,
  group_number,
  subscriber_name,
  subscriber_relationship,
  effective_start,
  copay_amount,
  deductible_amount,
  active
) values
  (
    '66666666-6666-6666-6666-666666666661',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    '33333333-3333-3333-3333-333333333331',
    '44444444-4444-4444-4444-444444444441',
    1,
    'BH-ELENA-01',
    'GRP-4401',
    'Elena Morris',
    'Self',
    '2025-01-01',
    30,
    500,
    true
  ),
  (
    '66666666-6666-6666-6666-666666666662',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555552',
    '33333333-3333-3333-3333-333333333332',
    '44444444-4444-4444-4444-444444444442',
    1,
    'MC-CALEB-01',
    'MED-A',
    'Caleb Nguyen',
    'Self',
    '2025-01-01',
    20,
    250,
    true
  )
on conflict (id) do nothing;

insert into public.diagnosis_codes (
  id,
  code,
  short_description,
  long_description,
  chapter
) values
  (
    '77777777-7777-7777-7777-777777777771',
    'J06.9',
    'Acute upper respiratory infection',
    'Acute upper respiratory infection, unspecified',
    'Respiratory'
  ),
  (
    '77777777-7777-7777-7777-777777777772',
    'E11.9',
    'Type 2 diabetes mellitus without complications',
    'Type 2 diabetes mellitus without complications',
    'Endocrine'
  )
on conflict (code) do nothing;

insert into public.procedure_codes (
  id,
  code,
  code_system,
  short_description,
  long_description
) values
  (
    '88888888-8888-8888-8888-888888888881',
    '99213',
    'CPT',
    'Established patient office visit',
    'Office or other outpatient visit, established patient'
  ),
  (
    '88888888-8888-8888-8888-888888888882',
    '83036',
    'CPT',
    'Hemoglobin A1C',
    'Hemoglobin; glycosylated (A1C)'
  )
on conflict (code) do nothing;

insert into public.appointments (
  id,
  practice_id,
  patient_id,
  provider_id,
  appointment_at,
  duration_minutes,
  reason_for_visit,
  location,
  status
) values
  (
    '99999999-9999-9999-9999-999999999991',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    '22222222-2222-2222-2222-222222222221',
    '2026-03-16 09:30:00-04',
    30,
    'Follow-up respiratory symptoms',
    'Main Clinic',
    'scheduled'
  ),
  (
    '99999999-9999-9999-9999-999999999992',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555552',
    '22222222-2222-2222-2222-222222222222',
    '2026-03-16 11:00:00-04',
    30,
    'Quarterly diabetes review',
    'Main Clinic',
    'scheduled'
  )
on conflict (id) do nothing;

insert into public.encounters (
  id,
  practice_id,
  appointment_id,
  patient_id,
  provider_id,
  encounter_number,
  status,
  encounter_date,
  encounter_note,
  place_of_service
) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '11111111-1111-1111-1111-111111111111',
    '99999999-9999-9999-9999-999999999991',
    '55555555-5555-5555-5555-555555555551',
    '22222222-2222-2222-2222-222222222221',
    'ENC-1001',
    'ready_for_claim',
    '2026-03-16',
    'Patient reports persistent cough; coder review complete.',
    '11'
  )
on conflict (id) do nothing;

insert into public.encounter_diagnoses (
  practice_id,
  encounter_id,
  diagnosis_code_id,
  diagnosis_order,
  is_primary
) values
  (
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '77777777-7777-7777-7777-777777777771',
    1,
    true
  )
on conflict do nothing;

insert into public.encounter_procedures (
  id,
  practice_id,
  encounter_id,
  procedure_code_id,
  modifier_codes,
  units,
  charge_amount,
  diagnosis_pointers
) values
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '88888888-8888-8888-8888-888888888881',
    '{}',
    1,
    145,
    '{1}'
  )
on conflict (id) do nothing;

insert into public.claims (
  id,
  practice_id,
  encounter_id,
  patient_id,
  provider_id,
  payer_id,
  insurance_id,
  claim_number,
  status,
  total_charge_amount,
  total_allowed_amount,
  patient_responsibility_amount,
  expected_payment_amount,
  submission_payload
) values
  (
    'cccccccc-cccc-cccc-cccc-ccccccccccc1',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '55555555-5555-5555-5555-555555555551',
    '22222222-2222-2222-2222-222222222221',
    '33333333-3333-3333-3333-333333333331',
    '66666666-6666-6666-6666-666666666661',
    'CLM-1001',
    'ready_to_submit',
    145,
    110,
    35,
    110,
    '{"simulation":"precheck-ready"}'::jsonb
  )
on conflict (id) do nothing;

insert into public.claim_lines (
  practice_id,
  claim_id,
  encounter_procedure_id,
  line_number,
  procedure_code,
  units,
  charge_amount,
  allowed_amount,
  diagnosis_pointers
) values
  (
    '11111111-1111-1111-1111-111111111111',
    'cccccccc-cccc-cccc-cccc-ccccccccccc1',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
    1,
    '99213',
    1,
    145,
    110,
    '{1}'
  )
on conflict do nothing;

insert into public.denials (
  id,
  practice_id,
  claim_id,
  status,
  denial_code,
  denial_category,
  denial_reason,
  severity,
  due_date
) values
  (
    'dddddddd-dddd-dddd-dddd-ddddddddddd1',
    '11111111-1111-1111-1111-111111111111',
    'cccccccc-cccc-cccc-cccc-ccccccccccc1',
    'investigating',
    'CO-16',
    'Documentation',
    'Missing encounter note attachment in simulated pre-submission review.',
    'high',
    '2026-03-20'
  )
on conflict (id) do nothing;

insert into public.patient_ledgers (
  practice_id,
  patient_id,
  balance_amount,
  insurance_balance_amount,
  patient_balance_amount
) values
  (
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    35,
    0,
    35
  )
on conflict (patient_id) do nothing;

insert into public.statements (
  id,
  practice_id,
  patient_id,
  statement_number,
  status,
  statement_date,
  due_date,
  total_amount,
  delivery_method
) values
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    'STM-1001',
    'issued',
    '2026-03-14',
    '2026-04-03',
    35,
    'portal'
  )
on conflict (id) do nothing;

insert into public.payment_plans (
  practice_id,
  patient_id,
  statement_id,
  monthly_amount,
  total_amount,
  term_months,
  status,
  next_due_date
) values
  (
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1',
    17.5,
    35,
    2,
    'proposed',
    '2026-04-03'
  )
on conflict do nothing;

insert into public.collection_cases (
  practice_id,
  patient_id,
  statement_id,
  stage,
  balance_amount,
  next_follow_up_on
) values
  (
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-555555555551',
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1',
    'new',
    35,
    '2026-04-05'
  )
on conflict do nothing;

insert into public.ai_prompt_versions (
  practice_id,
  feature_type,
  version_name,
  prompt_template,
  is_active
) values
  (
    '11111111-1111-1111-1111-111111111111',
    'denial_prediction',
    'v1-denials-hackathon',
    'Return denial risk score, reasons, and suggested corrections as structured JSON.',
    true
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'coding_suggestion',
    'v1-coding-hackathon',
    'Return ICD and CPT suggestions from encounter context as structured JSON.',
    true
  )
on conflict do nothing;
