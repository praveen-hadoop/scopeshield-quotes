drop policy if exists "own approvals" on public.approvals;
create policy "own approvals select" on public.approvals for select to authenticated using (quote_id in (select id from public.quotes where user_id = (select auth.uid())));
revoke insert, update, delete on public.approvals from authenticated;

create or replace function public.guard_change_order_status() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' and new.status <> 'pending' then raise exception 'New changes must be pending'; end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then raise exception 'Only the client can approve a change'; end if;
  return new;
end $$;
drop trigger if exists guard_change_order_status on public.change_orders;
create trigger guard_change_order_status before insert or update on public.change_orders
for each row execute function public.guard_change_order_status();