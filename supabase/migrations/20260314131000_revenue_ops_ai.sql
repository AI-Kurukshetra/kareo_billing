create table if not exists public.eras (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  payer_id uuid references public.payers(id) on delete set null,
  remittance_number text not null,
  payment_date date not null,
  total_payment_amount numeric(12,2) not null default 0,
  total_adjustment_amount numeric(12,2) not null default 0,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (practice_id, remittance_number)
);

create table if not exists public.era_lines (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  era_id uuid not null references public.eras(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete set null,
  claim_line_id uuid references public.claim_lines(id) on delete set null,
  adjustment_reason text,
  paid_amount numeric(12,2) not null default 0,
  adjustment_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete set null,
  claim_id uuid references public.claims(id) on delete set null,
  era_id uuid references public.eras(id) on delete set null,
  source public.payment_source not null,
  payment_method public.payment_method not null,
  amount numeric(12,2) not null default 0,
  reference_number text,
  received_at timestamptz not null default now(),
  posted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  payment_id uuid not null references public.payments(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete set null,
  claim_line_id uuid references public.claim_lines(id) on delete set null,
  allocated_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.adjustments (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete set null,
  claim_line_id uuid references public.claim_lines(id) on delete set null,
  adjustment_type text not null,
  adjustment_reason text,
  amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.patient_ledgers (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  balance_amount numeric(12,2) not null default 0,
  insurance_balance_amount numeric(12,2) not null default 0,
  patient_balance_amount numeric(12,2) not null default 0,
  last_statement_at timestamptz,
  last_payment_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id)
);

create table if not exists public.statements (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  statement_number text not null,
  status public.statement_status not null default 'draft',
  statement_date date not null,
  due_date date,
  total_amount numeric(12,2) not null default 0,
  delivery_method text not null default 'portal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (practice_id, statement_number)
);

create table if not exists public.statement_lines (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  statement_id uuid not null references public.statements(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete set null,
  description text not null,
  amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_plans (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  statement_id uuid references public.statements(id) on delete set null,
  monthly_amount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  term_months integer not null default 1,
  status text not null default 'proposed',
  next_due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_cases (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  statement_id uuid references public.statements(id) on delete set null,
  stage public.collection_stage not null default 'new',
  owner_user_id uuid references auth.users(id) on delete set null,
  balance_amount numeric(12,2) not null default 0,
  next_follow_up_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_actions (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  collection_case_id uuid not null references public.collection_cases(id) on delete cascade,
  action_type text not null,
  note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.prior_authorizations (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  payer_id uuid references public.payers(id) on delete set null,
  procedure_code text not null,
  status text not null default 'requested',
  authorization_number text,
  requested_at timestamptz not null default now(),
  expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prior_authorization_events (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  prior_authorization_id uuid not null references public.prior_authorizations(id) on delete cascade,
  status text not null,
  note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  bucket_name text not null,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.document_links (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payer_contracts (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  payer_id uuid not null references public.payers(id) on delete cascade,
  contract_name text not null,
  effective_start date,
  effective_end date,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payer_fee_schedules (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  payer_contract_id uuid not null references public.payer_contracts(id) on delete cascade,
  procedure_code text not null,
  allowed_amount numeric(12,2) not null default 0,
  effective_start date,
  effective_end date,
  created_at timestamptz not null default now()
);

create table if not exists public.workflow_rules (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  rule_name text not null,
  trigger_event text not null,
  rule_status text not null default 'active',
  conditions jsonb not null default '{}'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.batch_jobs (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  job_type text not null,
  job_status text not null default 'queued',
  input_filters jsonb not null default '{}'::jsonb,
  result_summary jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.accounting_exports (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  export_name text not null,
  export_format text not null default 'csv',
  export_status text not null default 'draft',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.accounting_export_lines (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  accounting_export_id uuid not null references public.accounting_exports(id) on delete cascade,
  source_type text not null,
  source_id uuid,
  debit_amount numeric(12,2) not null default 0,
  credit_amount numeric(12,2) not null default 0,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid references public.practices(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_prompt_versions (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid references public.practices(id) on delete cascade,
  feature_type public.ai_feature_type not null,
  version_name text not null,
  prompt_template text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  feature_type public.ai_feature_type not null,
  status public.ai_run_status not null default 'queued',
  source_entity_type text not null,
  source_entity_id uuid not null,
  prompt_version_id uuid references public.ai_prompt_versions(id) on delete set null,
  model_name text,
  input_payload jsonb not null default '{}'::jsonb,
  output_payload jsonb not null default '{}'::jsonb,
  latency_ms integer,
  token_usage jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_denial_predictions (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  risk_score integer not null,
  risk_level text not null,
  confidence numeric(5,2),
  top_reasons jsonb not null default '[]'::jsonb,
  recommended_actions jsonb not null default '[]'::jsonb,
  missing_fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_coding_suggestions (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  suggested_diagnosis_codes jsonb not null default '[]'::jsonb,
  suggested_procedure_codes jsonb not null default '[]'::jsonb,
  modifier_suggestions jsonb not null default '[]'::jsonb,
  rationale text,
  confidence numeric(5,2),
  created_at timestamptz not null default now()
);

create table if not exists public.ai_feedback (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  ai_run_id uuid references public.ai_runs(id) on delete cascade,
  outcome public.ai_feedback_outcome not null,
  feedback_note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_embeddings (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices(id) on delete cascade,
  source_entity_type text not null,
  source_entity_id uuid not null,
  embedding vector(1536),
  content_snippet text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_practice on public.payments(practice_id, received_at desc);
create index if not exists idx_statements_practice on public.statements(practice_id, status);
create index if not exists idx_collections_practice on public.collection_cases(practice_id, stage);
create index if not exists idx_ai_runs_practice on public.ai_runs(practice_id, feature_type, status);

alter table public.payments enable row level security;
alter table public.patient_ledgers enable row level security;
alter table public.statements enable row level security;
alter table public.payment_plans enable row level security;
alter table public.collection_cases enable row level security;
alter table public.prior_authorizations enable row level security;
alter table public.documents enable row level security;
alter table public.workflow_rules enable row level security;
alter table public.accounting_exports enable row level security;
alter table public.ai_runs enable row level security;
alter table public.ai_denial_predictions enable row level security;
alter table public.ai_coding_suggestions enable row level security;
alter table public.ai_feedback enable row level security;
alter table public.audit_logs enable row level security;

create policy "practice members can manage payments"
on public.payments for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "staff or patient can view ledgers"
on public.patient_ledgers for select
using (
  public.has_practice_access(practice_id)
  or public.is_patient_owner(patient_id)
);

create policy "practice members can manage ledgers"
on public.patient_ledgers for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "staff or patient can view statements"
on public.statements for select
using (
  public.has_practice_access(practice_id)
  or public.is_patient_owner(patient_id)
);

create policy "practice members can manage statements"
on public.statements for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "staff or patient can view payment plans"
on public.payment_plans for select
using (
  public.has_practice_access(practice_id)
  or public.is_patient_owner(patient_id)
);

create policy "practice members can manage payment plans"
on public.payment_plans for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage collections"
on public.collection_cases for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage prior auth"
on public.prior_authorizations for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "staff or patient can view documents"
on public.documents for select
using (public.has_practice_access(practice_id));

create policy "practice members can manage workflow rules"
on public.workflow_rules for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage accounting exports"
on public.accounting_exports for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage ai runs"
on public.ai_runs for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage ai denial predictions"
on public.ai_denial_predictions for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage ai coding suggestions"
on public.ai_coding_suggestions for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage ai feedback"
on public.ai_feedback for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can view audit logs"
on public.audit_logs for select
using (public.has_practice_access(practice_id));

create trigger set_payments_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

create trigger set_patient_ledgers_updated_at
before update on public.patient_ledgers
for each row execute function public.set_updated_at();

create trigger set_statements_updated_at
before update on public.statements
for each row execute function public.set_updated_at();

create trigger set_payment_plans_updated_at
before update on public.payment_plans
for each row execute function public.set_updated_at();

create trigger set_collection_cases_updated_at
before update on public.collection_cases
for each row execute function public.set_updated_at();

create trigger set_prior_authorizations_updated_at
before update on public.prior_authorizations
for each row execute function public.set_updated_at();

create trigger set_payer_contracts_updated_at
before update on public.payer_contracts
for each row execute function public.set_updated_at();

create trigger set_workflow_rules_updated_at
before update on public.workflow_rules
for each row execute function public.set_updated_at();

create trigger set_ai_prompt_versions_updated_at
before update on public.ai_prompt_versions
for each row execute function public.set_updated_at();
