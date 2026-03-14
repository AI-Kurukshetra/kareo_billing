create extension if not exists pgcrypto;
create extension if not exists vector;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum (
      'platform_admin',
      'practice_admin',
      'billing_manager',
      'staff',
      'patient'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'appointment_status') then
    create type public.appointment_status as enum (
      'scheduled',
      'checked_in',
      'completed',
      'cancelled',
      'no_show'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'encounter_status') then
    create type public.encounter_status as enum (
      'draft',
      'ready_for_coding',
      'ready_for_claim',
      'billed',
      'closed'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'claim_status') then
    create type public.claim_status as enum (
      'draft',
      'ready_for_review',
      'ready_to_submit',
      'submitted',
      'accepted',
      'in_process',
      'denied',
      'partially_paid',
      'paid',
      'closed'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'denial_status') then
    create type public.denial_status as enum (
      'new',
      'investigating',
      'corrected',
      'appeal_ready',
      'resubmitted',
      'resolved'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_source') then
    create type public.payment_source as enum ('payer', 'patient');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum (
      'cash',
      'card_manual',
      'ach_manual',
      'check',
      'adjustment_only'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'statement_status') then
    create type public.statement_status as enum (
      'draft',
      'issued',
      'viewed',
      'overdue',
      'settled'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'collection_stage') then
    create type public.collection_stage as enum (
      'new',
      'active',
      'on_hold',
      'resolved',
      'written_off'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'ai_feature_type') then
    create type public.ai_feature_type as enum (
      'denial_prediction',
      'coding_suggestion'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'ai_run_status') then
    create type public.ai_run_status as enum ('queued', 'completed', 'failed');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'ai_feedback_outcome') then
    create type public.ai_feedback_outcome as enum ('accepted', 'rejected', 'edited');
  end if;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.practices (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  specialty text,
  timezone text not null default 'America/New_York',
  phone text,
  email text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  avatar_url text,
  system_role public.app_role not null default 'staff',
  default_practice_id uuid references public.practices(id) on delete set null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.practice_memberships (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  title text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (practice_id, user_id)
);

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  provider_type text not null,
  specialty text,
  email text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.provider_identifiers (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  identifier_type text not null,
  identifier_value text not null,
  payer_name text,
  created_at timestamptz not null default now(),
  unique (provider_id, identifier_type, identifier_value)
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  medical_record_number text not null,
  first_name text not null,
  last_name text not null,
  date_of_birth date not null,
  sex text,
  preferred_language text,
  email text,
  phone text,
  billing_status text not null default 'active',
  patient_since date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (practice_id, medical_record_number)
);

create table if not exists public.patient_contacts (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  address_line_1 text,
  address_line_2 text,
  city text,
  state text,
  postal_code text,
  emergency_contact_name text,
  emergency_contact_phone text,
  guarantor_name text,
  guarantor_relationship text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id)
);

create table if not exists public.patient_portal_accounts (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  portal_status text not null default 'invited',
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id)
);

create table if not exists public.payers (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  name text not null,
  payer_type text not null default 'commercial',
  claim_submission_mode text not null default 'simulated',
  support_phone text,
  website text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payer_plans (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  payer_id uuid not null references public.payers(id) on delete cascade,
  plan_name text not null,
  plan_code text,
  coverage_type text,
  timely_filing_days integer,
  authorization_required boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_insurances (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  payer_id uuid not null references public.payers(id) on delete restrict,
  payer_plan_id uuid references public.payer_plans(id) on delete set null,
  coverage_rank integer not null default 1,
  member_id text not null,
  group_number text,
  subscriber_name text,
  subscriber_relationship text,
  effective_start date,
  effective_end date,
  copay_amount numeric(12,2),
  deductible_amount numeric(12,2),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  appointment_at timestamptz not null,
  duration_minutes integer not null default 30,
  reason_for_visit text,
  location text,
  status public.appointment_status not null default 'scheduled',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointment_status_events (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  status public.appointment_status not null,
  note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  patient_id uuid not null references public.patients(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  encounter_number text not null,
  status public.encounter_status not null default 'draft',
  encounter_date date not null,
  encounter_note text,
  place_of_service text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (practice_id, encounter_number)
);

create table if not exists public.diagnosis_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  short_description text not null,
  long_description text,
  chapter text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.procedure_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  code_system text not null,
  short_description text not null,
  long_description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.encounter_diagnoses (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  diagnosis_code_id uuid not null references public.diagnosis_codes(id) on delete restrict,
  diagnosis_order integer not null default 1,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.encounter_procedures (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  procedure_code_id uuid not null references public.procedure_codes(id) on delete restrict,
  modifier_codes text[] not null default '{}',
  units integer not null default 1,
  charge_amount numeric(12,2) not null default 0,
  diagnosis_pointers integer[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.coding_validations (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  severity text not null,
  issue_code text not null,
  issue_message text not null,
  resolution_hint text,
  created_at timestamptz not null default now()
);

create table if not exists public.clearinghouse_batches (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  batch_number text not null,
  submitted_at timestamptz,
  batch_status text not null default 'queued',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (practice_id, batch_number)
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete restrict,
  patient_id uuid not null references public.patients(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  payer_id uuid not null references public.payers(id) on delete restrict,
  insurance_id uuid references public.patient_insurances(id) on delete set null,
  clearinghouse_batch_id uuid references public.clearinghouse_batches(id) on delete set null,
  claim_number text not null,
  status public.claim_status not null default 'draft',
  total_charge_amount numeric(12,2) not null default 0,
  total_allowed_amount numeric(12,2) not null default 0,
  patient_responsibility_amount numeric(12,2) not null default 0,
  expected_payment_amount numeric(12,2) not null default 0,
  submission_payload jsonb not null default '{}'::jsonb,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (practice_id, claim_number)
);

create table if not exists public.claim_lines (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  encounter_procedure_id uuid references public.encounter_procedures(id) on delete set null,
  line_number integer not null,
  procedure_code text not null,
  modifier_codes text[] not null default '{}',
  units integer not null default 1,
  charge_amount numeric(12,2) not null default 0,
  allowed_amount numeric(12,2) not null default 0,
  diagnosis_pointers integer[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (claim_id, line_number)
);

create table if not exists public.claim_edits (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  severity text not null,
  edit_code text not null,
  message text not null,
  resolution_hint text,
  created_at timestamptz not null default now()
);

create table if not exists public.claim_status_events (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  status public.claim_status not null,
  note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.eligibility_checks (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  insurance_id uuid not null references public.patient_insurances(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  coverage_status text not null,
  copay_amount numeric(12,2),
  deductible_remaining numeric(12,2),
  response_payload jsonb not null default '{}'::jsonb,
  checked_at timestamptz not null default now(),
  checked_by uuid references auth.users(id) on delete set null
);

create table if not exists public.clearinghouse_events (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  batch_id uuid references public.clearinghouse_batches(id) on delete set null,
  event_type text not null,
  message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.denials (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  status public.denial_status not null default 'new',
  denial_code text not null,
  denial_category text,
  denial_reason text not null,
  severity text not null default 'high',
  owner_user_id uuid references auth.users(id) on delete set null,
  due_date date,
  appeal_deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.denial_actions (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  denial_id uuid not null references public.denials(id) on delete cascade,
  action_type text not null,
  action_note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_practice_memberships_user on public.practice_memberships(user_id);
create index if not exists idx_providers_practice on public.providers(practice_id);
create index if not exists idx_patients_practice on public.patients(practice_id);
create index if not exists idx_appointments_practice_status on public.appointments(practice_id, status);
create index if not exists idx_encounters_practice_status on public.encounters(practice_id, status);
create index if not exists idx_claims_practice_status on public.claims(practice_id, status);
create index if not exists idx_denials_practice_status on public.denials(practice_id, status);

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and system_role = 'platform_admin'
      and status = 'active'
  );
$$;

create or replace function public.has_practice_access(target_practice_id uuid)
returns boolean
language sql
stable
as $$
  select public.is_platform_admin()
    or exists (
      select 1
      from public.practice_memberships
      where user_id = auth.uid()
        and practice_id = target_practice_id
        and status = 'active'
    );
$$;

create or replace function public.current_patient_id()
returns uuid
language sql
stable
as $$
  select patient_id
  from public.patient_portal_accounts
  where auth_user_id = auth.uid()
  limit 1;
$$;

create or replace function public.is_patient_owner(target_patient_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.patient_portal_accounts
    where auth_user_id = auth.uid()
      and patient_id = target_patient_id
  );
$$;

alter table public.practices enable row level security;
alter table public.profiles enable row level security;
alter table public.practice_memberships enable row level security;
alter table public.providers enable row level security;
alter table public.patients enable row level security;
alter table public.patient_contacts enable row level security;
alter table public.patient_portal_accounts enable row level security;
alter table public.patient_insurances enable row level security;
alter table public.appointments enable row level security;
alter table public.encounters enable row level security;
alter table public.claims enable row level security;
alter table public.denials enable row level security;

create policy "practice members can view practices"
on public.practices for select
using (public.has_practice_access(id));

create policy "users can view own profile"
on public.profiles for select
using (id = auth.uid() or public.is_platform_admin());

create policy "users can update own profile"
on public.profiles for update
using (id = auth.uid() or public.is_platform_admin())
with check (id = auth.uid() or public.is_platform_admin());

create policy "members can view memberships"
on public.practice_memberships for select
using (public.has_practice_access(practice_id));

create policy "practice members can manage providers"
on public.providers for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage patients"
on public.patients for all
using (public.has_practice_access(practice_id) or public.is_patient_owner(id))
with check (public.has_practice_access(practice_id));

create policy "staff and patient can view contacts"
on public.patient_contacts for select
using (
  public.has_practice_access(practice_id)
  or public.is_patient_owner(patient_id)
);

create policy "practice members can manage contacts"
on public.patient_contacts for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage portal accounts"
on public.patient_portal_accounts for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage insurance"
on public.patient_insurances for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage appointments"
on public.appointments for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage encounters"
on public.encounters for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage claims"
on public.claims for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage denials"
on public.denials for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create trigger set_practices_updated_at
before update on public.practices
for each row execute function public.set_updated_at();

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_practice_memberships_updated_at
before update on public.practice_memberships
for each row execute function public.set_updated_at();

create trigger set_providers_updated_at
before update on public.providers
for each row execute function public.set_updated_at();

create trigger set_patients_updated_at
before update on public.patients
for each row execute function public.set_updated_at();

create trigger set_patient_contacts_updated_at
before update on public.patient_contacts
for each row execute function public.set_updated_at();

create trigger set_patient_portal_accounts_updated_at
before update on public.patient_portal_accounts
for each row execute function public.set_updated_at();

create trigger set_payers_updated_at
before update on public.payers
for each row execute function public.set_updated_at();

create trigger set_payer_plans_updated_at
before update on public.payer_plans
for each row execute function public.set_updated_at();

create trigger set_patient_insurances_updated_at
before update on public.patient_insurances
for each row execute function public.set_updated_at();

create trigger set_appointments_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

create trigger set_encounters_updated_at
before update on public.encounters
for each row execute function public.set_updated_at();

create trigger set_claims_updated_at
before update on public.claims
for each row execute function public.set_updated_at();

create trigger set_denials_updated_at
before update on public.denials
for each row execute function public.set_updated_at();
