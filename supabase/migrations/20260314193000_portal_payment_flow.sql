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
  portal_account_id uuid;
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
    updated_at = now()
  returning id into portal_account_id;

  return matched_patient.id;
end;
$$;

drop policy if exists "portal user can view own portal account" on public.patient_portal_accounts;
create policy "portal user can view own portal account"
on public.patient_portal_accounts for select
using (auth_user_id = auth.uid());

drop policy if exists "staff or patient can view payments" on public.payments;
create policy "staff or patient can view payments"
on public.payments for select
using (
  public.has_practice_access(practice_id)
  or public.is_patient_owner(patient_id)
);

create or replace function public.create_portal_payment(
  target_statement_id uuid,
  payment_amount numeric,
  payment_method_choice public.payment_method,
  payment_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  portal_row record;
  statement_row record;
  first_claim_id uuid;
  payment_id uuid;
  remaining_amount numeric(12,2);
  claim_row record;
  total_patient_responsibility numeric(12,2);
  total_insurance_responsibility numeric(12,2);
  total_patient_payments numeric(12,2);
  total_payer_payments numeric(12,2);
  patient_paid_for_statement numeric(12,2);
  claim_total_paid numeric(12,2);
  claim_target numeric(12,2);
begin
  if current_user_id is null then
    raise exception 'User must be authenticated to pay from the portal.';
  end if;

  if payment_amount is null or payment_amount <= 0 then
    raise exception 'Payment amount must be greater than 0.';
  end if;

  perform public.ensure_current_user_portal_context();

  select ppa.practice_id, ppa.patient_id
  into portal_row
  from public.patient_portal_accounts ppa
  where ppa.auth_user_id = current_user_id
  limit 1;

  if portal_row.patient_id is null then
    raise exception 'No portal patient context was found for this account.';
  end if;

  select s.id, s.practice_id, s.patient_id, s.statement_number, s.total_amount
  into statement_row
  from public.statements s
  where s.id = target_statement_id
    and s.patient_id = portal_row.patient_id
    and s.practice_id = portal_row.practice_id;

  if statement_row.id is null then
    raise exception 'Statement not found for this portal account.';
  end if;

  select sl.claim_id
  into first_claim_id
  from public.statement_lines sl
  where sl.statement_id = statement_row.id
  order by sl.created_at asc
  limit 1;

  insert into public.payments (
    practice_id,
    patient_id,
    claim_id,
    source,
    payment_method,
    amount,
    reference_number,
    received_at,
    posted_by
  )
  values (
    statement_row.practice_id,
    statement_row.patient_id,
    first_claim_id,
    'patient',
    payment_method_choice,
    payment_amount,
    payment_reference,
    now(),
    current_user_id
  )
  returning id into payment_id;

  remaining_amount := payment_amount;

  for claim_row in
    select sl.claim_id, sl.amount
    from public.statement_lines sl
    where sl.statement_id = statement_row.id
      and sl.claim_id is not null
    order by sl.created_at asc
  loop
    exit when remaining_amount <= 0;

    insert into public.payment_allocations (
      practice_id,
      payment_id,
      claim_id,
      allocated_amount
    )
    values (
      statement_row.practice_id,
      payment_id,
      claim_row.claim_id,
      least(claim_row.amount, remaining_amount)
    );

    remaining_amount := greatest(remaining_amount - claim_row.amount, 0);
  end loop;

  select
    coalesce(sum(c.patient_responsibility_amount), 0),
    coalesce(sum(c.expected_payment_amount), 0)
  into total_patient_responsibility, total_insurance_responsibility
  from public.claims c
  where c.practice_id = statement_row.practice_id
    and c.patient_id = statement_row.patient_id;

  select
    coalesce(sum(case when p.source = 'patient' then p.amount else 0 end), 0),
    coalesce(sum(case when p.source = 'payer' then p.amount else 0 end), 0)
  into total_patient_payments, total_payer_payments
  from public.payments p
  where p.practice_id = statement_row.practice_id
    and p.patient_id = statement_row.patient_id;

  insert into public.patient_ledgers (
    practice_id,
    patient_id,
    balance_amount,
    insurance_balance_amount,
    patient_balance_amount,
    last_payment_at
  )
  values (
    statement_row.practice_id,
    statement_row.patient_id,
    greatest(total_patient_responsibility - total_patient_payments, 0)
      + greatest(total_insurance_responsibility - total_payer_payments, 0),
    greatest(total_insurance_responsibility - total_payer_payments, 0),
    greatest(total_patient_responsibility - total_patient_payments, 0),
    now()
  )
  on conflict (patient_id) do update
  set
    balance_amount = excluded.balance_amount,
    insurance_balance_amount = excluded.insurance_balance_amount,
    patient_balance_amount = excluded.patient_balance_amount,
    last_payment_at = now(),
    updated_at = now();

  for claim_row in
    select distinct sl.claim_id
    from public.statement_lines sl
    where sl.statement_id = statement_row.id
      and sl.claim_id is not null
  loop
    select coalesce(sum(p.amount), 0)
    into claim_total_paid
    from public.payments p
    where p.practice_id = statement_row.practice_id
      and p.claim_id = claim_row.claim_id;

    select coalesce(patient_responsibility_amount, 0) + coalesce(expected_payment_amount, 0)
    into claim_target
    from public.claims
    where id = claim_row.claim_id;

    if claim_total_paid >= claim_target and claim_target > 0 then
      update public.claims
      set status = 'paid'
      where id = claim_row.claim_id
        and practice_id = statement_row.practice_id;

      insert into public.claim_status_events (
        practice_id,
        claim_id,
        status,
        note,
        actor_user_id
      )
      values (
        statement_row.practice_id,
        claim_row.claim_id,
        'paid',
        'Claim reached paid status after portal self-payment.',
        current_user_id
      );
    elsif claim_total_paid > 0 then
      update public.claims
      set status = 'partially_paid'
      where id = claim_row.claim_id
        and practice_id = statement_row.practice_id;

      insert into public.claim_status_events (
        practice_id,
        claim_id,
        status,
        note,
        actor_user_id
      )
      values (
        statement_row.practice_id,
        claim_row.claim_id,
        'partially_paid',
        'Claim updated after portal self-payment.',
        current_user_id
      );
    end if;
  end loop;

  select coalesce(sum(pa.allocated_amount), 0)
  into patient_paid_for_statement
  from public.payment_allocations pa
  join public.payments p on p.id = pa.payment_id
  join public.statement_lines sl on sl.claim_id = pa.claim_id
  where sl.statement_id = statement_row.id
    and p.source = 'patient';

  update public.statements
  set
    status = case
      when patient_paid_for_statement >= statement_row.total_amount then 'settled'::public.statement_status
      else status
    end,
    updated_at = now()
  where id = statement_row.id;

  return payment_id;
end;
$$;
