alter table public.claim_lines enable row level security;
alter table public.claim_edits enable row level security;
alter table public.claim_status_events enable row level security;
alter table public.eligibility_checks enable row level security;
alter table public.clearinghouse_events enable row level security;
alter table public.denial_actions enable row level security;

drop policy if exists "practice members can manage claim lines" on public.claim_lines;
create policy "practice members can manage claim lines"
on public.claim_lines for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage claim edits" on public.claim_edits;
create policy "practice members can manage claim edits"
on public.claim_edits for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage claim status events" on public.claim_status_events;
create policy "practice members can manage claim status events"
on public.claim_status_events for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage eligibility checks" on public.eligibility_checks;
create policy "practice members can manage eligibility checks"
on public.eligibility_checks for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage clearinghouse events" on public.clearinghouse_events;
create policy "practice members can manage clearinghouse events"
on public.clearinghouse_events for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));

drop policy if exists "practice members can manage denial actions" on public.denial_actions;
create policy "practice members can manage denial actions"
on public.denial_actions for all
using (public.has_practice_access(practice_id))
with check (public.has_practice_access(practice_id));
