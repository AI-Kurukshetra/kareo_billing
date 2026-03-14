create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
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
security definer
set search_path = public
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
security definer
set search_path = public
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
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.patient_portal_accounts
    where auth_user_id = auth.uid()
      and patient_id = target_patient_id
  );
$$;
