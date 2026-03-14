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

-- Expanded demo cohort so the workspace has a fuller operating dataset.

insert into public.diagnosis_codes (
  id,
  code,
  short_description,
  long_description,
  chapter
) values
  (
    '77777777-7777-7777-7777-777777777773',
    'I10',
    'Essential hypertension',
    'Essential (primary) hypertension',
    'Circulatory'
  ),
  (
    '77777777-7777-7777-7777-777777777774',
    'M54.50',
    'Low back pain',
    'Low back pain, unspecified',
    'Musculoskeletal'
  ),
  (
    '77777777-7777-7777-7777-777777777775',
    'E78.5',
    'Hyperlipidemia',
    'Hyperlipidemia, unspecified',
    'Endocrine'
  ),
  (
    '77777777-7777-7777-7777-777777777776',
    'Z00.00',
    'General adult medical examination',
    'Encounter for general adult medical examination without abnormal findings',
    'Preventive'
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
    '88888888-8888-8888-8888-888888888883',
    '99214',
    'CPT',
    'Established patient office visit level 4',
    'Office or other outpatient visit, established patient, moderate complexity'
  ),
  (
    '88888888-8888-8888-8888-888888888884',
    '80061',
    'CPT',
    'Lipid panel',
    'Lipid panel'
  ),
  (
    '88888888-8888-8888-8888-888888888885',
    '93000',
    'CPT',
    'Electrocardiogram',
    'Electrocardiogram, routine ECG with at least 12 leads'
  ),
  (
    '88888888-8888-8888-8888-888888888886',
    '36415',
    'CPT',
    'Collection of venous blood',
    'Collection of venous blood by venipuncture'
  )
on conflict (code) do nothing;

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
  ('55555555-5555-5555-5555-5555555555a3', '11111111-1111-1111-1111-111111111111', 'MRN-1003', 'Priya', 'Shah', '1988-02-11', 'F', 'Hindi', 'priya.shah@example.com', '(555) 201-9953', 'active', '2024-07-09'),
  ('55555555-5555-5555-5555-5555555555a4', '11111111-1111-1111-1111-111111111111', 'MRN-1004', 'Marcus', 'Reed', '1974-10-27', 'M', 'English', 'marcus.reed@example.com', '(555) 201-9954', 'active', '2024-03-18'),
  ('55555555-5555-5555-5555-5555555555a5', '11111111-1111-1111-1111-111111111111', 'MRN-1005', 'Sofia', 'Alvarez', '1992-05-06', 'F', 'Spanish', 'sofia.alvarez@example.com', '(555) 201-9955', 'active', '2025-01-22'),
  ('55555555-5555-5555-5555-5555555555a6', '11111111-1111-1111-1111-111111111111', 'MRN-1006', 'Ethan', 'Brooks', '1981-01-15', 'M', 'English', 'ethan.brooks@example.com', '(555) 201-9956', 'active', '2024-08-14'),
  ('55555555-5555-5555-5555-5555555555a7', '11111111-1111-1111-1111-111111111111', 'MRN-1007', 'Grace', 'Kim', '1990-11-03', 'F', 'Korean', 'grace.kim@example.com', '(555) 201-9957', 'active', '2024-09-09'),
  ('55555555-5555-5555-5555-5555555555a8', '11111111-1111-1111-1111-111111111111', 'MRN-1008', 'Noah', 'Foster', '1985-07-19', 'M', 'English', 'noah.foster@example.com', '(555) 201-9958', 'collections_review', '2024-02-12'),
  ('55555555-5555-5555-5555-5555555555a9', '11111111-1111-1111-1111-111111111111', 'MRN-1009', 'Ava', 'Collins', '1977-12-01', 'F', 'English', 'ava.collins@example.com', '(555) 201-9959', 'active', '2024-04-25'),
  ('55555555-5555-5555-5555-5555555555aa', '11111111-1111-1111-1111-111111111111', 'MRN-1010', 'Liam', 'Turner', '1969-09-22', 'M', 'English', 'liam.turner@example.com', '(555) 201-9960', 'active', '2024-05-03'),
  ('55555555-5555-5555-5555-5555555555ab', '11111111-1111-1111-1111-111111111111', 'MRN-1011', 'Zoe', 'Bennett', '1995-04-14', 'F', 'English', 'zoe.bennett@example.com', '(555) 201-9961', 'active', '2025-02-05'),
  ('55555555-5555-5555-5555-5555555555ac', '11111111-1111-1111-1111-111111111111', 'MRN-1012', 'Daniel', 'Ortiz', '1983-06-30', 'M', 'Spanish', 'daniel.ortiz@example.com', '(555) 201-9962', 'active', '2024-11-11'),
  ('55555555-5555-5555-5555-5555555555ad', '11111111-1111-1111-1111-111111111111', 'MRN-1013', 'Hannah', 'Price', '1991-08-21', 'F', 'English', 'hannah.price@example.com', '(555) 201-9963', 'active', '2025-01-17'),
  ('55555555-5555-5555-5555-5555555555ae', '11111111-1111-1111-1111-111111111111', 'MRN-1014', 'Mason', 'Cooper', '1972-03-12', 'M', 'English', 'mason.cooper@example.com', '(555) 201-9964', 'collections_review', '2024-01-29')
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
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a3', '44 Ash Street', 'Boston', 'MA', '02119', 'Rohit Shah', '(555) 201-8853', 'Priya Shah', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a4', '71 Commonwealth Ave', 'Boston', 'MA', '02116', 'Mia Reed', '(555) 201-8854', 'Marcus Reed', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a5', '18 River Court', 'Cambridge', 'MA', '02139', 'Lucia Alvarez', '(555) 201-8855', 'Sofia Alvarez', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a6', '90 Beacon Street', 'Boston', 'MA', '02108', 'Riley Brooks', '(555) 201-8856', 'Ethan Brooks', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a7', '12 Oak Terrace', 'Brookline', 'MA', '02446', 'Eric Kim', '(555) 201-8857', 'Grace Kim', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a8', '33 Seaport Blvd', 'Boston', 'MA', '02210', 'Nora Foster', '(555) 201-8858', 'Noah Foster', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a9', '205 Washington St', 'Somerville', 'MA', '02143', 'Ian Collins', '(555) 201-8859', 'Ava Collins', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', '6 Harbor View', 'Quincy', 'MA', '02169', 'Clara Turner', '(555) 201-8860', 'Liam Turner', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', '48 Orchard Lane', 'Medford', 'MA', '02155', 'Megan Bennett', '(555) 201-8861', 'Zoe Bennett', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ac', '77 Fenway Park Dr', 'Boston', 'MA', '02215', 'Ana Ortiz', '(555) 201-8862', 'Daniel Ortiz', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ad', '101 Linden Ave', 'Newton', 'MA', '02458', 'Owen Price', '(555) 201-8863', 'Hannah Price', 'Self'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', '9 Harbor Lane', 'Chelsea', 'MA', '02150', 'Emma Cooper', '(555) 201-8864', 'Mason Cooper', 'Self')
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
  ('66666666-6666-6666-6666-6666666666a3', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a3', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-PRIYA-01', 'GRP-4503', 'Priya Shah', 'Self', '2025-01-01', 40, 650, true),
  ('66666666-6666-6666-6666-6666666666a4', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a4', '33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444442', 1, 'MC-MARCUS-01', 'MED-B', 'Marcus Reed', 'Self', '2025-01-01', 25, 300, true),
  ('66666666-6666-6666-6666-6666666666a5', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a5', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-SOFIA-01', 'GRP-4505', 'Sofia Alvarez', 'Self', '2025-01-01', 35, 1800, true),
  ('66666666-6666-6666-6666-6666666666a6', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a6', '33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444442', 1, 'MC-ETHAN-01', 'MED-C', 'Ethan Brooks', 'Self', '2025-01-01', 20, 400, true),
  ('66666666-6666-6666-6666-6666666666a7', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a7', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-GRACE-01', 'GRP-4507', 'Grace Kim', 'Self', '2025-01-01', 35, 900, true),
  ('66666666-6666-6666-6666-6666666666a8', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a8', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-NOAH-01', 'GRP-4508', 'Noah Foster', 'Self', '2025-01-01', 30, 750, true),
  ('66666666-6666-6666-6666-6666666666a9', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a9', '33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444442', 1, 'MC-AVA-01', 'MED-D', 'Ava Collins', 'Self', '2025-01-01', 20, 250, true),
  ('66666666-6666-6666-6666-6666666666aa', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-LIAM-01', 'GRP-4510', 'Liam Turner', 'Self', '2025-01-01', 35, 200, true),
  ('66666666-6666-6666-6666-6666666666ab', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-ZOE-01', 'GRP-4511', 'Zoe Bennett', 'Self', '2025-01-01', 35, 500, true),
  ('66666666-6666-6666-6666-6666666666ac', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ac', '33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444442', 1, 'MC-DANIEL-01', 'MED-E', 'Daniel Ortiz', 'Self', '2025-01-01', 20, 600, true),
  ('66666666-6666-6666-6666-6666666666ad', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ad', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-HANNAH-01', 'GRP-4513', 'Hannah Price', 'Self', '2025-01-01', 25, 400, true),
  ('66666666-6666-6666-6666-6666666666ae', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', '33333333-3333-3333-3333-333333333331', '44444444-4444-4444-4444-444444444441', 1, 'BH-MASON-01', 'GRP-4514', 'Mason Cooper', 'Self', '2025-01-01', 45, 1100, true)
on conflict (id) do nothing;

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
  ('99999999-9999-9999-9999-9999999999a3', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a3', '22222222-2222-2222-2222-222222222221', '2026-03-17 09:00:00-04', 30, 'Persistent cough follow-up', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999a4', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a4', '22222222-2222-2222-2222-222222222222', '2026-03-17 10:00:00-04', 30, 'Diabetes management review', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999a5', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a5', '22222222-2222-2222-2222-222222222221', '2026-03-18 08:30:00-04', 30, 'Annual preventive visit', 'Main Clinic', 'scheduled'),
  ('99999999-9999-9999-9999-9999999999a6', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a6', '22222222-2222-2222-2222-222222222222', '2026-03-18 09:30:00-04', 30, 'Hypertension recheck', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999a7', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a7', '22222222-2222-2222-2222-222222222221', '2026-03-18 11:00:00-04', 30, 'Back pain follow-up', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999a8', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a8', '22222222-2222-2222-2222-222222222221', '2026-03-19 09:00:00-04', 30, 'Respiratory symptoms', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999a9', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a9', '22222222-2222-2222-2222-222222222222', '2026-03-19 10:30:00-04', 30, 'Hypertension follow-up', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999aa', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', '22222222-2222-2222-2222-222222222221', '2026-03-19 13:00:00-04', 30, 'Diabetes office visit', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999ab', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', '22222222-2222-2222-2222-222222222222', '2026-03-20 09:30:00-04', 30, 'Lipid review and lab draw', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999ac', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ac', '22222222-2222-2222-2222-222222222222', '2026-03-20 11:00:00-04', 30, 'Follow-up visit', 'Main Clinic', 'no_show'),
  ('99999999-9999-9999-9999-9999999999ad', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ad', '22222222-2222-2222-2222-222222222221', '2026-03-21 08:45:00-04', 30, 'Preventive wellness exam', 'Main Clinic', 'completed'),
  ('99999999-9999-9999-9999-9999999999ae', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', '22222222-2222-2222-2222-222222222221', '2026-03-21 10:15:00-04', 30, 'Back pain reassessment', 'Main Clinic', 'completed')
on conflict (id) do nothing;

insert into public.eligibility_checks (
  id,
  practice_id,
  patient_id,
  insurance_id,
  appointment_id,
  coverage_status,
  copay_amount,
  deductible_remaining,
  response_payload
) values
  (
    'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1a3',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-5555555555a3',
    '66666666-6666-6666-6666-6666666666a3',
    '99999999-9999-9999-9999-9999999999a3',
    'eligible',
    40,
    650,
    '{"payerName":"Blue Horizon Health","planName":"Blue Horizon PPO","warnings":[],"nextStep":"Coverage is suitable for the scheduled visit."}'::jsonb
  ),
  (
    'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1a4',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-5555555555a4',
    '66666666-6666-6666-6666-6666666666a4',
    '99999999-9999-9999-9999-9999999999a4',
    'eligible',
    25,
    300,
    '{"payerName":"Medicare","planName":"Traditional Medicare","warnings":[],"nextStep":"Coverage is suitable for the scheduled visit."}'::jsonb
  ),
  (
    'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1a5',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-5555555555a5',
    '66666666-6666-6666-6666-6666666666a5',
    '99999999-9999-9999-9999-9999999999a5',
    'eligible_with_warning',
    35,
    1800,
    '{"payerName":"Blue Horizon Health","planName":"Blue Horizon PPO","warnings":["High remaining deductible may increase patient responsibility."],"nextStep":"Collect patient responsibility estimate at check-in."}'::jsonb
  ),
  (
    'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1ad',
    '11111111-1111-1111-1111-111111111111',
    '55555555-5555-5555-5555-5555555555ad',
    '66666666-6666-6666-6666-6666666666ad',
    '99999999-9999-9999-9999-9999999999ad',
    'eligible',
    25,
    400,
    '{"payerName":"Blue Horizon Health","planName":"Blue Horizon PPO","warnings":[],"nextStep":"Coverage is suitable for the scheduled visit."}'::jsonb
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
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999a3', '55555555-5555-5555-5555-5555555555a3', '22222222-2222-2222-2222-222222222221', 'ENC-1002', 'ready_for_claim', '2026-03-17', 'Cough improved but still present at night. Documentation complete for follow-up billing review.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999a4', '55555555-5555-5555-5555-5555555555a4', '22222222-2222-2222-2222-222222222222', 'ENC-1003', 'billed', '2026-03-17', 'Quarterly diabetes follow-up with medication adherence review and lab discussion.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999a6', '55555555-5555-5555-5555-5555555555a6', '22222222-2222-2222-2222-222222222222', 'ENC-1004', 'draft', '2026-03-18', 'Blood pressure remains mildly elevated; further coding review pending.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999a7', '55555555-5555-5555-5555-5555555555a7', '22222222-2222-2222-2222-222222222221', 'ENC-1005', 'ready_for_coding', '2026-03-18', 'Back pain.', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999a8', '55555555-5555-5555-5555-5555555555a8', '22222222-2222-2222-2222-222222222221', 'ENC-1006', 'billed', '2026-03-19', 'Visit documented for persistent respiratory symptoms with payer follow-up now required.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999a9', '55555555-5555-5555-5555-5555555555a9', '22222222-2222-2222-2222-222222222222', 'ENC-1007', 'billed', '2026-03-19', 'Hypertension follow-up completed with medication review and exam.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa8', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999aa', '55555555-5555-5555-5555-5555555555aa', '22222222-2222-2222-2222-222222222221', 'ENC-1008', 'closed', '2026-03-19', 'Diabetes office visit closed after payments were posted.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999ab', '55555555-5555-5555-5555-5555555555ab', '22222222-2222-2222-2222-222222222222', 'ENC-1009', 'billed', '2026-03-20', 'Lipid review completed with venipuncture and result planning.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999ad', '55555555-5555-5555-5555-5555555555ad', '22222222-2222-2222-2222-222222222221', 'ENC-1010', 'ready_for_claim', '2026-03-21', 'Preventive exam documented and ready for claim generation.', '11'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab', '11111111-1111-1111-1111-111111111111', '99999999-9999-9999-9999-9999999999ae', '55555555-5555-5555-5555-5555555555ae', '22222222-2222-2222-2222-222222222221', 'ENC-1011', 'billed', '2026-03-21', 'Low back pain reassessment with persistent symptoms and conservative care plan.', '11')
on conflict (id) do nothing;

insert into public.encounter_diagnoses (
  practice_id,
  encounter_id,
  diagnosis_code_id,
  diagnosis_order,
  is_primary
) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '77777777-7777-7777-7777-777777777771', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '77777777-7777-7777-7777-777777777772', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '77777777-7777-7777-7777-777777777775', 2, false),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '77777777-7777-7777-7777-777777777773', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', '77777777-7777-7777-7777-777777777774', 1, false),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', '77777777-7777-7777-7777-777777777771', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', '77777777-7777-7777-7777-777777777773', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa8', '77777777-7777-7777-7777-777777777772', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', '77777777-7777-7777-7777-777777777775', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777776', 1, true),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab', '77777777-7777-7777-7777-777777777774', 1, true)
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
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '88888888-8888-8888-8888-888888888881', '{}', 1, 145, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '88888888-8888-8888-8888-888888888883', '{}', 1, 210, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '88888888-8888-8888-8888-888888888882', '{}', 1, 55, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '88888888-8888-8888-8888-888888888885', '{}', 1, 85, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb6', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', '88888888-8888-8888-8888-888888888883', '{}', 1, 210, '{}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb7', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', '88888888-8888-8888-8888-888888888883', '{}', 1, 210, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb8', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', '88888888-8888-8888-8888-888888888881', '{}', 1, 145, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb9', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa8', '88888888-8888-8888-8888-888888888881', '{}', 1, 145, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbba', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', '88888888-8888-8888-8888-888888888884', '{}', 1, 65, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', '88888888-8888-8888-8888-888888888886', '{}', 1, 20, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbc', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888881', '{}', 1, 145, '{1}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbd', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab', '88888888-8888-8888-8888-888888888883', '{}', 1, 210, '{1}')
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
  submission_payload,
  submitted_at
) values
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '55555555-5555-5555-5555-5555555555a3', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', '66666666-6666-6666-6666-6666666666a3', 'CLM-1002', 'ready_to_submit', 145, 110, 40, 70, '{"simulation":"expanded-demo"}'::jsonb, null),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc3', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '55555555-5555-5555-5555-5555555555a4', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333332', '66666666-6666-6666-6666-6666666666a4', 'CLM-1003', 'accepted', 265, 195, 25, 170, '{"simulation":"expanded-demo"}'::jsonb, '2026-03-17T16:10:00Z'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc4', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', '55555555-5555-5555-5555-5555555555a7', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', '66666666-6666-6666-6666-6666666666a7', 'CLM-1004', 'ready_for_review', 210, 160, 35, 125, '{"simulation":"expanded-demo"}'::jsonb, null),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc5', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6', '55555555-5555-5555-5555-5555555555a8', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', '66666666-6666-6666-6666-6666666666a8', 'CLM-1005', 'denied', 210, 160, 30, 130, '{"simulation":"expanded-demo"}'::jsonb, '2026-03-19T14:15:00Z'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc6', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa7', '55555555-5555-5555-5555-5555555555a9', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333332', '66666666-6666-6666-6666-6666666666a9', 'CLM-1006', 'in_process', 145, 110, 20, 90, '{"simulation":"expanded-demo"}'::jsonb, '2026-03-19T15:30:00Z'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc7', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa8', '55555555-5555-5555-5555-5555555555aa', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', '66666666-6666-6666-6666-6666666666aa', 'CLM-1007', 'paid', 145, 110, 35, 110, '{"simulation":"expanded-demo"}'::jsonb, '2026-03-19T18:00:00Z'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc8', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa9', '55555555-5555-5555-5555-5555555555ab', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333331', '66666666-6666-6666-6666-6666666666ab', 'CLM-1008', 'partially_paid', 85, 65, 35, 30, '{"simulation":"expanded-demo"}'::jsonb, '2026-03-20T14:10:00Z'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc9', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab', '55555555-5555-5555-5555-5555555555ae', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', '66666666-6666-6666-6666-6666666666ae', 'CLM-1009', 'denied', 210, 160, 45, 115, '{"simulation":"expanded-demo"}'::jsonb, '2026-03-21T15:20:00Z')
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
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc2', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 1, '99213', 1, 145, 110, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 1, '99214', 1, 210, 160, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc3', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', 2, '83036', 1, 55, 35, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc4', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb6', 1, '99214', 1, 210, 160, '{}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc5', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb7', 1, '99214', 1, 210, 160, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc6', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb8', 1, '99213', 1, 145, 110, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb9', 1, '99213', 1, 145, 110, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc8', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbba', 1, '80061', 1, 65, 50, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc8', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, '36415', 1, 20, 15, '{1}'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc9', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbd', 1, '99214', 1, 210, 160, '{1}')
on conflict (claim_id, line_number) do nothing;

insert into public.claim_edits (
  practice_id,
  claim_id,
  severity,
  edit_code,
  message,
  resolution_hint
) values
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc4', 'high', 'POS_MISSING', 'Place of service is missing on the encounter.', 'Add a valid place of service before submission.'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc4', 'warning', 'NOTE_THIN', 'Encounter note is thin for a clean-claim submission.', 'Add a stronger summary before sending the claim.'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc4', 'high', 'PRIMARY_DX_MISSING', 'No primary diagnosis has been marked on the encounter.', 'Mark one diagnosis as primary to support claim pointers.'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc4', 'high', 'DX_POINTER_MISSING', 'One or more procedures are missing diagnosis pointers.', 'Add diagnosis pointers to all encounter procedures.')
on conflict do nothing;

insert into public.claim_status_events (
  id,
  practice_id,
  claim_id,
  status,
  note
) values
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a2', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc2', 'ready_to_submit', 'Claim generated clean and ready for submission.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a3', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc3', 'accepted', 'Claim accepted by simulated payer.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a4', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc4', 'ready_for_review', 'Claim generated with blocking review findings.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a5', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc5', 'denied', 'Claim moved to denied after payer simulation.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a6', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc6', 'in_process', 'Claim is currently in adjudication.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a7', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 'paid', 'Claim reached paid status after all posting completed.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a8', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc8', 'partially_paid', 'Claim updated after partial remittance posting.'),
  ('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1a9', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc9', 'denied', 'Claim denied for medical necessity review.')
on conflict (id) do nothing;

insert into public.denials (
  id,
  practice_id,
  claim_id,
  status,
  denial_code,
  denial_category,
  denial_reason,
  severity,
  due_date,
  appeal_deadline
) values
  ('dddddddd-dddd-dddd-dddd-ddddddddddd2', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc5', 'investigating', 'CO-197', 'Authorization', 'Authorization was not on file in the simulated payer response.', 'high', '2026-03-24', '2026-04-07'),
  ('dddddddd-dddd-dddd-dddd-ddddddddddd3', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-ccccccccccc9', 'appeal_ready', 'CO-50', 'Medical Necessity', 'Documentation did not support medical necessity in payer simulation.', 'high', '2026-03-26', '2026-04-10')
on conflict (id) do nothing;

insert into public.denial_actions (
  id,
  practice_id,
  denial_id,
  action_type,
  action_note
) values
  ('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1a2', '11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd2', 'created', 'Denial opened after authorization mismatch was returned.'),
  ('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1a3', '11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd2', 'investigating', 'Billing team is gathering authorization support and payer portal screenshots.'),
  ('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1a4', '11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd3', 'created', 'Medical necessity denial logged for follow-up.'),
  ('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1a5', '11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd3', 'appeal_ready', 'Appeal packet prepared with progress note and care plan.')
on conflict (id) do nothing;

insert into public.payments (
  id,
  practice_id,
  patient_id,
  claim_id,
  source,
  payment_method,
  amount,
  reference_number,
  received_at
) values
  ('12121212-1212-1212-1212-1212121212a1', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 'payer', 'ach_manual', 110, 'ERA-LIAM-01', '2026-03-20T12:30:00Z'),
  ('12121212-1212-1212-1212-1212121212a2', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 'patient', 'card_manual', 35, 'PAT-LIAM-01', '2026-03-21T14:20:00Z'),
  ('12121212-1212-1212-1212-1212121212a3', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', 'cccccccc-cccc-cccc-cccc-ccccccccccc8', 'payer', 'ach_manual', 15, 'ERA-ZOE-01', '2026-03-21T10:40:00Z')
on conflict (id) do nothing;

insert into public.payment_allocations (
  practice_id,
  payment_id,
  claim_id,
  allocated_amount
) values
  ('11111111-1111-1111-1111-111111111111', '12121212-1212-1212-1212-1212121212a1', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 110),
  ('11111111-1111-1111-1111-111111111111', '12121212-1212-1212-1212-1212121212a2', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 35),
  ('11111111-1111-1111-1111-111111111111', '12121212-1212-1212-1212-1212121212a3', 'cccccccc-cccc-cccc-cccc-ccccccccccc8', 15)
on conflict do nothing;

insert into public.patient_ledgers (
  practice_id,
  patient_id,
  balance_amount,
  insurance_balance_amount,
  patient_balance_amount,
  last_statement_at,
  last_payment_at
) values
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a3', 110, 70, 40, '2026-03-21T09:00:00Z', null),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a4', 195, 170, 25, null, null),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a7', 160, 125, 35, null, null),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a8', 160, 130, 30, '2026-03-22T08:00:00Z', null),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a9', 110, 90, 20, null, null),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', 0, 0, 0, '2026-03-20T12:00:00Z', '2026-03-21T14:20:00Z'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', 50, 15, 35, '2026-03-22T09:30:00Z', '2026-03-21T10:40:00Z'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', 160, 115, 45, '2026-03-23T08:15:00Z', null)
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
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a3', 'STM-1002', 'issued', '2026-03-21', '2026-04-10', 40, 'portal'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a8', 'STM-1003', 'viewed', '2026-03-22', '2026-04-11', 30, 'portal'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee4', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555aa', 'STM-1004', 'settled', '2026-03-20', '2026-04-09', 35, 'portal'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee5', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', 'STM-1005', 'overdue', '2026-03-22', '2026-04-01', 35, 'portal'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', 'STM-1006', 'overdue', '2026-03-23', '2026-04-02', 45, 'portal')
on conflict (id) do nothing;

insert into public.statement_lines (
  practice_id,
  statement_id,
  claim_id,
  description,
  amount
) values
  ('11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', 'cccccccc-cccc-cccc-cccc-ccccccccccc2', 'Balance on CLM-1002', 40),
  ('11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', 'cccccccc-cccc-cccc-cccc-ccccccccccc5', 'Balance on CLM-1005', 30),
  ('11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee4', 'cccccccc-cccc-cccc-cccc-ccccccccccc7', 'Balance on CLM-1007', 35),
  ('11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee5', 'cccccccc-cccc-cccc-cccc-ccccccccccc8', 'Balance on CLM-1008', 35),
  ('11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6', 'cccccccc-cccc-cccc-cccc-ccccccccccc9', 'Balance on CLM-1009', 45)
on conflict do nothing;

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
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ab', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee5', 12, 35, 3, 'proposed', '2026-04-05'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6', 15, 45, 3, 'active', '2026-04-06')
on conflict do nothing;

insert into public.collection_cases (
  practice_id,
  patient_id,
  statement_id,
  stage,
  balance_amount,
  next_follow_up_on
) values
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555a8', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', 'new', 30, '2026-04-03'),
  ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-5555555555ae', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6', 'active', 45, '2026-04-12')
on conflict do nothing;
