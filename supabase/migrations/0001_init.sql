-- ========== EXTENSIONS ==========
create extension if not exists "pgcrypto";

-- ========== HELPER: updated_at ==========
create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

-- ========== CONVERSATIONS ==========
create table conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null default 'Obrolan baru',
  is_archived boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on conversations (user_id, is_archived, updated_at desc);
create trigger trg_conv_updated before update on conversations
  for each row execute function set_updated_at();

-- ========== MESSAGES ==========
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  role text not null check (role in ('user','model')),
  content text not null,
  created_at timestamptz not null default now()
);
create index on messages (conversation_id, created_at);

-- ========== MEMORIES ==========
create table memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  content text not null,
  category text not null default 'umum'
    check (category in ('umum','kuliah','preferensi','orang','keuangan','tugas')),
  importance smallint not null default 3 check (importance between 1 and 5),
  is_active boolean not null default true,
  source_conversation_id uuid references conversations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on memories (user_id, is_active, importance desc);
create trigger trg_mem_updated before update on memories
  for each row execute function set_updated_at();

-- ========== DOCUMENTS (berkas upload) ==========
create table documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  category text not null default 'lainnya'
    check (category in ('jadwal_kuliah','jadwal_ujian','tugas','lainnya')),
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint,
  status text not null default 'uploaded'
    check (status in ('uploaded','extracting','extracted','failed')),
  extracted_text text,
  created_at timestamptz not null default now()
);

-- ========== SCHEDULES (hasil ekstraksi) ==========
create table schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  document_id uuid references documents(id) on delete cascade,
  type text not null check (type in ('kuliah','ujian','lainnya')),
  title text not null,              -- mis. "Pemrograman Berorientasi Objek"
  day_of_week smallint check (day_of_week between 1 and 7), -- 1=Senin (jadwal rutin)
  event_date date,                  -- untuk ujian / event sekali
  start_time time,
  end_time time,
  room text,
  lecturer text,
  notes text,
  created_at timestamptz not null default now()
);
create index on schedules (user_id, type, day_of_week, event_date);

-- ========== TRANSACTIONS (dari Gmail) ==========
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  gmail_message_id text not null,
  source text,                      -- mis. "GoPay", "BCA", "QRIS"
  merchant text,
  amount numeric(14,2) not null,
  currency text not null default 'IDR',
  category text default 'lainnya',
  occurred_at timestamptz not null,
  snippet text,
  created_at timestamptz not null default now(),
  unique (user_id, gmail_message_id)
);
create index on transactions (user_id, occurred_at desc);

-- ========== INTEGRATIONS (token Gmail) ==========
create table integrations (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  provider text not null default 'gmail',
  refresh_token_enc text not null,  -- dienkripsi di aplikasi (AES-256-GCM)
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

-- ========== ROW LEVEL SECURITY ==========
alter table conversations enable row level security;
alter table messages      enable row level security;
alter table memories      enable row level security;
alter table documents     enable row level security;
alter table schedules     enable row level security;
alter table transactions  enable row level security;
alter table integrations  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['conversations','messages','memories','documents','schedules','transactions','integrations']
  loop
    execute format(
      'create policy "owner_all" on %I for all to authenticated
       using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ========== STORAGE ==========
insert into storage.buckets (id, name, public)
values ('hana-files', 'hana-files', false)
on conflict do nothing;

create policy "owner_files" on storage.objects for all to authenticated
  using (bucket_id = 'hana-files' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'hana-files' and (storage.foldername(name))[1] = auth.uid()::text);
