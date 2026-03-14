create or replace function public.ensure_current_user_portal_context()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  matched_patient record;
begin
  if current_user_id is null then
    return null;
  end if;

  select email into current_email
  from auth.users
  where id = current_user_id;

  if current_email is null then
    return null;
  end if;

  select p.id, p.practice_id
  into matched_patient
  from public.patients p
  where lower(coalesce(p.email, '')) = lower(current_email)
  order by p.created_at asc
  limit 1;

  if matched_patient.id is null then
    return null;
  end if;

  update public.patient_portal_accounts
  set
    auth_user_id = null,
    updated_at = now()
  where auth_user_id = current_user_id
    and patient_id <> matched_patient.id;

  insert into public.patient_portal_accounts (
    practice_id,
    patient_id,
    auth_user_id,
    portal_status,
    last_login_at
  )
  values (
    matched_patient.practice_id,
    matched_patient.id,
    current_user_id,
    'active',
    now()
  )
  on conflict (patient_id) do update
  set
    auth_user_id = excluded.auth_user_id,
    portal_status = 'active',
    last_login_at = now(),
    updated_at = now();

  return matched_patient.id;
end;
$$;
