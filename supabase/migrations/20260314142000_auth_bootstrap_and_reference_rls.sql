create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  demo_practice_id uuid := '11111111-1111-1111-1111-111111111111';
  derived_name text;
  derived_role public.app_role;
begin
  derived_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    split_part(new.email, '@', 1),
    'SmartRCM User'
  );

  derived_role := coalesce(
    (new.raw_user_meta_data ->> 'app_role')::public.app_role,
    'billing_manager'::public.app_role
  );

  insert into public.profiles (
    id,
    full_name,
    system_role,
    default_practice_id,
    status
  )
  values (
    new.id,
    derived_name,
    derived_role,
    demo_practice_id,
    'active'
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    system_role = excluded.system_role,
    default_practice_id = excluded.default_practice_id,
    status = 'active',
    updated_at = now();

  if derived_role <> 'patient' then
    insert into public.practice_memberships (
      practice_id,
      user_id,
      role,
      title,
      status
    )
    values (
      demo_practice_id,
      new.id,
      derived_role,
      'Demo team member',
      'active'
    )
    on conflict (practice_id, user_id) do update
    set
      role = excluded.role,
      title = excluded.title,
      status = 'active',
      updated_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (
  id,
  full_name,
  system_role,
  default_practice_id,
  status
)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1), 'SmartRCM User'),
  coalesce((u.raw_user_meta_data ->> 'app_role')::public.app_role, 'billing_manager'::public.app_role),
  '11111111-1111-1111-1111-111111111111',
  'active'
from auth.users u
where not exists (
  select 1
  from public.profiles p
  where p.id = u.id
);

insert into public.practice_memberships (
  practice_id,
  user_id,
  role,
  title,
  status
)
select
  '11111111-1111-1111-1111-111111111111',
  u.id,
  coalesce((u.raw_user_meta_data ->> 'app_role')::public.app_role, 'billing_manager'::public.app_role),
  'Demo team member',
  'active'
from auth.users u
where coalesce((u.raw_user_meta_data ->> 'app_role')::public.app_role, 'billing_manager'::public.app_role) <> 'patient'::public.app_role
  and not exists (
    select 1
    from public.practice_memberships pm
    where pm.user_id = u.id
      and pm.practice_id = '11111111-1111-1111-1111-111111111111'
  );

alter table public.payers enable row level security;
alter table public.payer_plans enable row level security;
alter table public.provider_identifiers enable row level security;
alter table public.appointment_status_events enable row level security;
alter table public.diagnosis_codes enable row level security;
alter table public.procedure_codes enable row level security;
alter table public.encounter_diagnoses enable row level security;
alter table public.encounter_procedures enable row level security;
alter table public.coding_validations enable row level security;

create policy "practice members can view payers"
on public.payers for select
using (public.has_practice_access(practice_id));

create policy "practice members can view payer plans"
on public.payer_plans for select
using (public.has_practice_access(practice_id));

create policy "practice members can manage provider identifiers"
on public.provider_identifiers for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage appointment events"
on public.appointment_status_events for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "authenticated users can view diagnosis codes"
on public.diagnosis_codes for select
using (auth.uid() is not null);

create policy "authenticated users can view procedure codes"
on public.procedure_codes for select
using (auth.uid() is not null);

create policy "practice members can manage encounter diagnoses"
on public.encounter_diagnoses for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage encounter procedures"
on public.encounter_procedures for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

create policy "practice members can manage coding validations"
on public.coding_validations for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));
