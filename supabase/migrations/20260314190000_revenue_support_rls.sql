alter table public.eras enable row level security;
alter table public.era_lines enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.adjustments enable row level security;
alter table public.statement_lines enable row level security;
alter table public.collection_actions enable row level security;

drop policy if exists "practice members can manage eras" on public.eras;
create policy "practice members can manage eras"
on public.eras for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage era lines" on public.era_lines;
create policy "practice members can manage era lines"
on public.era_lines for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage payment allocations" on public.payment_allocations;
create policy "practice members can manage payment allocations"
on public.payment_allocations for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage adjustments" on public.adjustments;
create policy "practice members can manage adjustments"
on public.adjustments for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage statement lines" on public.statement_lines;
create policy "practice members can manage statement lines"
on public.statement_lines for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage collection actions" on public.collection_actions;
create policy "practice members can manage collection actions"
on public.collection_actions for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));
