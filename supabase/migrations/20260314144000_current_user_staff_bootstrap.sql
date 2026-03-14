create or replace function public.ensure_current_user_staff_context()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  demo_practice_id uuid := '11111111-1111-1111-1111-111111111111';
  user_email text;
  derived_name text;
  derived_role public.app_role;
begin
  if current_user_id is null then
    raise exception 'Authenticated user required';
  end if;

  select
    u.email,
    coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1), 'SmartRCM User'),
    coalesce((u.raw_user_meta_data ->> 'app_role')::public.app_role, 'billing_manager'::public.app_role)
  into user_email, derived_name, derived_role
  from auth.users u
  where u.id = current_user_id;

  if user_email is null then
    raise exception 'User record not found in auth.users';
  end if;

  insert into public.profiles (
    id,
    full_name,
    system_role,
    default_practice_id,
    status
  )
  values (
    current_user_id,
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
      current_user_id,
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

  return jsonb_build_object(
    'user_id', current_user_id,
    'practice_id', demo_practice_id,
    'role', derived_role
  );
end;
$$;
