create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  business_name text not null default '',
  currency text not null default 'USD',
  default_tax_percent numeric not null default 0,
  payment_terms text not null default 'Payment due within 14 days.',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = (select auth.uid()));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles (id) values (new.id) on conflict do nothing; return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null,
  email text not null default '',
  created_at timestamptz not null default now()
);
create index on public.clients(user_id);
grant select, insert, update, delete on public.clients to authenticated;
grant all on public.clients to service_role;
alter table public.clients enable row level security;
create policy "own clients" on public.clients for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  client_id uuid references public.clients(id) on delete set null,
  title text not null default '',
  scope_summary text not null default '',
  revision_policy text not null default '',
  currency text not null default 'USD',
  tax_percent numeric not null default 0,
  status text not null default 'draft' check (status in ('draft','sent','approved','invoiced')),
  share_token text not null unique default encode(gen_random_bytes(16),'hex'),
  created_at timestamptz not null default now()
);
create index on public.quotes(user_id, created_at desc);
create index on public.quotes(client_id);
grant select, insert, update, delete on public.quotes to authenticated;
grant all on public.quotes to service_role;
alter table public.quotes enable row level security;
create policy "own quotes" on public.quotes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  description text not null default '',
  quantity numeric not null default 1,
  unit_price numeric not null default 0,
  position int not null default 0
);
create index on public.quote_items(quote_id);
create table public.scope_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  type text not null check (type in ('included','excluded')),
  text text not null default '',
  position int not null default 0
);
create index on public.scope_items(quote_id);
create table public.change_orders (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  request_text text not null default '',
  description text not null default '',
  amount numeric not null default 0,
  status text not null default 'pending' check (status in ('pending','approved')),
  created_at timestamptz not null default now()
);
create index on public.change_orders(quote_id);
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  change_order_id uuid references public.change_orders(id) on delete cascade,
  client_name text not null,
  approved_at timestamptz not null default now()
);
create index on public.approvals(quote_id);
create index on public.approvals(change_order_id);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  invoice_number text not null,
  issue_date date not null default current_date,
  due_date date not null default (current_date + 14),
  total numeric not null default 0,
  status text not null default 'unpaid',
  created_at timestamptz not null default now()
);
create index on public.invoices(user_id, created_at desc);
create index on public.invoices(quote_id);

grant select, insert, update, delete on public.quote_items, public.scope_items, public.change_orders, public.approvals to authenticated;
grant all on public.quote_items, public.scope_items, public.change_orders, public.approvals, public.invoices to service_role;
grant select, insert, update, delete on public.invoices to authenticated;
alter table public.quote_items enable row level security;
alter table public.scope_items enable row level security;
alter table public.change_orders enable row level security;
alter table public.approvals enable row level security;
alter table public.invoices enable row level security;
create policy "own quote_items" on public.quote_items for all to authenticated using (quote_id in (select id from public.quotes where user_id = (select auth.uid()))) with check (quote_id in (select id from public.quotes where user_id = (select auth.uid())));
create policy "own scope_items" on public.scope_items for all to authenticated using (quote_id in (select id from public.quotes where user_id = (select auth.uid()))) with check (quote_id in (select id from public.quotes where user_id = (select auth.uid())));
create policy "own change_orders" on public.change_orders for all to authenticated using (quote_id in (select id from public.quotes where user_id = (select auth.uid()))) with check (quote_id in (select id from public.quotes where user_id = (select auth.uid())));
create policy "own approvals" on public.approvals for all to authenticated using (quote_id in (select id from public.quotes where user_id = (select auth.uid()))) with check (quote_id in (select id from public.quotes where user_id = (select auth.uid())));
create policy "own invoices" on public.invoices for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Public share access through token-checked functions only
create or replace function public.get_shared_quote(_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'quote', to_jsonb(q) - 'user_id',
    'business_name', p.business_name,
    'client', (select jsonb_build_object('name', c.name) from public.clients c where c.id = q.client_id),
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.position) from public.quote_items i where i.quote_id = q.id), '[]'::jsonb),
    'scope', coalesce((select jsonb_agg(to_jsonb(s) order by s.position) from public.scope_items s where s.quote_id = q.id), '[]'::jsonb),
    'change_orders', coalesce((select jsonb_agg(to_jsonb(co) order by co.created_at) from public.change_orders co where co.quote_id = q.id), '[]'::jsonb),
    'approvals', coalesce((select jsonb_agg(to_jsonb(a)) from public.approvals a where a.quote_id = q.id), '[]'::jsonb)
  )
  from public.quotes q left join public.profiles p on p.id = q.user_id
  where q.share_token = _token and length(_token) >= 16;
$$;

create or replace function public.approve_shared(_token text, _client_name text, _change_order_id uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare _qid uuid;
begin
  if coalesce(trim(_client_name),'') = '' then raise exception 'Name required'; end if;
  select id into _qid from public.quotes where share_token = _token;
  if _qid is null then raise exception 'Quote not found'; end if;
  if _change_order_id is null then
    if exists (select 1 from public.approvals where quote_id = _qid and change_order_id is null) then return; end if;
    insert into public.approvals(quote_id, client_name) values (_qid, left(trim(_client_name), 200));
    update public.quotes set status = 'approved' where id = _qid and status in ('draft','sent');
  else
    if not exists (select 1 from public.change_orders where id = _change_order_id and quote_id = _qid and status = 'pending') then return; end if;
    insert into public.approvals(quote_id, change_order_id, client_name) values (_qid, _change_order_id, left(trim(_client_name), 200));
    update public.change_orders set status = 'approved' where id = _change_order_id;
  end if;
end; $$;
revoke execute on function public.get_shared_quote(text) from public;
revoke execute on function public.approve_shared(text, text, uuid) from public;
grant execute on function public.get_shared_quote(text) to anon, authenticated;
grant execute on function public.approve_shared(text, text, uuid) to anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;