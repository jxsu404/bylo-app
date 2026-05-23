-- =============================================================================
-- BYLO — Schema inicial
-- Migration 0001 · 2026-05-23
-- =============================================================================

-- Extensiones requeridas
create extension if not exists "uuid-ossp";

-- =============================================================================
-- BUSINESSES
-- =============================================================================
create table public.businesses (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  whatsapp_phone text,
  kapso_account_id text unique,
  country text not null default 'CR',
  bot_active boolean not null default false,
  custom_instructions text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index businesses_owner_id_idx on public.businesses(owner_id);
create index businesses_kapso_account_id_idx on public.businesses(kapso_account_id);

-- =============================================================================
-- SERVICES
-- =============================================================================
create table public.services (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  price integer not null check (price >= 0),
  duration_minutes integer not null default 30 check (duration_minutes > 0),
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index services_business_id_idx on public.services(business_id);

-- =============================================================================
-- BUSINESS HOURS
-- =============================================================================
create table public.business_hours (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  open_time time,
  close_time time,
  is_closed boolean not null default false,
  unique(business_id, day_of_week)
);

create index business_hours_business_id_idx on public.business_hours(business_id);

-- =============================================================================
-- FAQS
-- =============================================================================
create table public.faqs (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  question text not null,
  answer text not null,
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

create index faqs_business_id_idx on public.faqs(business_id);

-- =============================================================================
-- CUSTOMERS
-- =============================================================================
create table public.customers (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  phone text not null,
  name text,
  tags jsonb not null default '[]'::jsonb,
  visit_count integer not null default 0,
  total_spent integer not null default 0,
  last_visit_at timestamptz,
  status text not null default 'new' check (status in ('new', 'active', 'vip', 'at_risk')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(business_id, phone)
);

create index customers_business_id_idx on public.customers(business_id);
create index customers_status_idx on public.customers(business_id, status);

-- =============================================================================
-- CONVERSATIONS
-- =============================================================================
create table public.conversations (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  status text not null default 'bot' check (status in ('bot', 'human', 'closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index conversations_business_id_idx on public.conversations(business_id);
create index conversations_customer_id_idx on public.conversations(customer_id);
create index conversations_last_message_idx on public.conversations(business_id, last_message_at desc);

-- =============================================================================
-- MESSAGES
-- =============================================================================
create table public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  whatsapp_message_id text,
  created_at timestamptz not null default now()
);

create index messages_conversation_id_idx on public.messages(conversation_id, created_at);
create index messages_whatsapp_id_idx on public.messages(whatsapp_message_id);

-- =============================================================================
-- BOOKINGS
-- =============================================================================
create table public.bookings (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete restrict,
  scheduled_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  notes text,
  created_at timestamptz not null default now()
);

create index bookings_business_scheduled_idx on public.bookings(business_id, scheduled_at);
create index bookings_status_idx on public.bookings(business_id, status);

-- =============================================================================
-- TRIGGER · updated_at
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_businesses_updated_at
  before update on public.businesses
  for each row execute procedure public.set_updated_at();

create trigger set_customers_updated_at
  before update on public.customers
  for each row execute procedure public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.businesses enable row level security;
alter table public.services enable row level security;
alter table public.business_hours enable row level security;
alter table public.faqs enable row level security;
alter table public.customers enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.bookings enable row level security;

-- Businesses: el dueño ve solo lo suyo
create policy "owners_select_own_business" on public.businesses
  for select using (auth.uid() = owner_id);
create policy "owners_insert_own_business" on public.businesses
  for insert with check (auth.uid() = owner_id);
create policy "owners_update_own_business" on public.businesses
  for update using (auth.uid() = owner_id);
create policy "owners_delete_own_business" on public.businesses
  for delete using (auth.uid() = owner_id);

-- Helper: check if user owns a business
create or replace function public.is_business_owner(business_uuid uuid)
returns boolean as $$
  select exists (
    select 1 from public.businesses
    where id = business_uuid and owner_id = auth.uid()
  );
$$ language sql security definer stable;

-- Replicar policy de "el dueño del negocio puede todo" en tablas hijas
create policy "owner_all_services" on public.services
  for all using (public.is_business_owner(business_id));
create policy "owner_all_hours" on public.business_hours
  for all using (public.is_business_owner(business_id));
create policy "owner_all_faqs" on public.faqs
  for all using (public.is_business_owner(business_id));
create policy "owner_all_customers" on public.customers
  for all using (public.is_business_owner(business_id));
create policy "owner_all_conversations" on public.conversations
  for all using (public.is_business_owner(business_id));
create policy "owner_all_bookings" on public.bookings
  for all using (public.is_business_owner(business_id));

create policy "owner_all_messages" on public.messages
  for all using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and public.is_business_owner(c.business_id)
    )
  );

-- NOTA: el webhook usa SUPABASE_SERVICE_ROLE_KEY que bypassea RLS.
-- Para clientes finales (sin auth) que escriben por WhatsApp, no aplica RLS
-- porque el webhook actúa como admin del sistema.
