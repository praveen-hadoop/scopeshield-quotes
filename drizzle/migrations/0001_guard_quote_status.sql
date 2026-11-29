create or replace function public.guard_quote_status() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'sent') then raise exception 'Invalid quote status'; end if;
    return new;
  end if;
  if new.status is distinct from old.status and not (
    (old.status = 'draft' and new.status = 'sent') or
    (old.status = 'approved' and new.status = 'invoiced')
  ) then
    raise exception 'Quote status can only be approved by the client';
  end if;
  return new;
end $$;
drop trigger if exists guard_quote_status on public.quotes;
create trigger guard_quote_status before insert or update on public.quotes
for each row execute function public.guard_quote_status();