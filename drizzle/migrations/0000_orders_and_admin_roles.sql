create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null,
  product_name text not null,
  price_pkr integer not null,
  agent_help boolean not null default false,
  total_pkr integer not null,
  customer_name text not null,
  customer_email text not null,
  customer_whatsapp text not null,
  payment_status text not null default 'pending',
  order_status text not null default 'New',
  access_token text not null unique default encode(gen_random_bytes(24), 'hex'),
  stripe_session_id text,
  created_at timestamptz not null default now()
);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Admins can read all orders" on public.orders for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update orders" on public.orders for update to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.assign_admin_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email = 'meet.withmuhammad1@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created_assign_admin after insert on auth.users for each row execute function public.assign_admin_role();