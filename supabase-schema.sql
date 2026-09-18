-- Supabase PostgreSQL Schema for Township Trader OS (SMME411)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. MERCHANTS Table
create table if not exists public.merchants (
    id uuid default uuid_generate_v4() primary key,
    owner_email text not null unique,
    business_name text not null,
    business_type text check (business_type in ('spaza', 'cooperative', 'small_business')) default 'spaza',
    location text,
    trust_score integer default 40 check (trust_score between 0 and 100),
    tier text default 'Bronze Starter' check (tier in ('Bronze Starter', 'Gold Tier', 'Platinum Tier', 'Diamond Tier')),
    is_registered_cipc boolean default false,
    tax_number text,
    permit_status text default 'pending' check (permit_status in ('none', 'pending', 'approved', 'revoked')),
    bank_account_opened boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.merchants enable row level security;

-- Policies for Merchants
create policy "Allow public read-write for demo context"
    on public.merchants for all
    using (true)
    with check (true);

-- 2. SALES LEDGER TABLE
create table if not exists public.sales (
    id uuid default uuid_generate_v4() primary key,
    merchant_id uuid references public.merchants(id) on delete cascade,
    item_name text not null,
    quantity integer not null default 1,
    unit_price numeric(12, 2) not null,
    total_amount numeric(12, 2) not null,
    category text,
    payment_method text check (payment_method in ('cash', 'card', 'mobile_money', 'wallet')) default 'cash',
    recorded_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.sales enable row level security;

create policy "Allow general access to sales"
    on public.sales for all
    using (true)
    with check (true);

-- 3. COOPERATIVE BULK BUYING POOLS
create table if not exists public.bulk_buying_pools (
    id uuid default uuid_generate_v4() primary key,
    product_name text not null,
    normal_unit_price numeric(12, 2) not null,
    discounted_price numeric(12, 2) not null,
    total_slots integer not null default 15,
    slots_taken integer not null default 1,
    status text default 'open' check (status in ('open', 'locked', 'completed', 'cancelled')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Seed bulk pools
insert into public.bulk_buying_pools (product_name, normal_unit_price, discounted_price, total_slots, slots_taken)
values
('Selati White Sugar (5kg Bulk)', 95.00, 78.00, 15, 6),
('Sunfoil Cooking Oil (2L Bulk)', 48.00, 42.00, 20, 11),
('Super White Maize Meal (10kg Bulk)', 120.00, 98.00, 15, 4)
on conflict do nothing;

-- 4. INVESTOR NDA & TERM SHEETS
create table if not exists public.investment_signatures (
    id uuid default uuid_generate_v4() primary key,
    merchant_id uuid references public.merchants(id),
    signee_name text not null,
    signee_role text not null,
    signed_at timestamp with time zone default timezone('utc'::text, now()) not null,
    document_hash text,
    nda_status text default 'signed'
);

alter table public.investment_signatures enable row level security;

create policy "Allow general access to signatures"
    on public.investment_signatures for all
    using (true)
    with check (true);

-- 5. WHATSAPP SESSIONS CACHE
create table if not exists public.whatsapp_sessions (
    phone_number text primary key,
    session_data jsonb default '{}'::jsonb,
    step text not null default 'none',
    business_name text,
    business_type text,
    location text,
    monthly_sales numeric(12, 2),
    pending_product text,
    pending_qty integer,
    auth_otp text,
    auth_verified boolean default false,
    trust_score integer default 45,
    sales_total numeric(12, 2) default 0,
    sales_count integer default 0,
    last_active timestamp with time zone default timezone('utc'::text, now()) not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.whatsapp_sessions enable row level security;

create policy "Allow general access to whatsapp_sessions"
    on public.whatsapp_sessions for all
    using (true)
    with check (true);

-- 6. WHATSAPP GLOBAL STATE Table
create table if not exists public.whatsapp_global_state (
    id text primary key,
    sales_total numeric(12, 2) default 4200,
    sales_count integer default 16,
    trust_score integer default 45,
    tickets text[] default '{}'::text[],
    business_name text,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.whatsapp_global_state enable row level security;

create policy "Allow general access to whatsapp_global_state"
    on public.whatsapp_global_state for all
    using (true)
    with check (true);

-- 7. SPONSOR LISTINGS Table
create table if not exists public.sponsor_listings (
    id text primary key,
    name text not null,
    url text not null,
    logo_text text not null,
    logo_bg text not null,
    expiry_date text not null,
    duration_days integer not null,
    fee_paid numeric(12, 2) not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.sponsor_listings enable row level security;

create policy "Allow general access to sponsor_listings"
    on public.sponsor_listings for all
    using (true)
    with check (true);
