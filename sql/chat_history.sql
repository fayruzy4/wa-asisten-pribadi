-- Jalankan di Supabase: SQL Editor -> New query -> Run

create table if not exists public.chat_history (
  id bigint generated always as identity primary key,
  phone_number text not null,
  role text not null check (role in ('user', 'model')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Mempercepat pengambilan riwayat per nomor HP
create index if not exists chat_history_phone_id_idx
  on public.chat_history (phone_number, id desc);

-- Aktifkan RLS agar tabel tidak bisa diakses lewat anon key.
-- Bot memakai service_role key yang otomatis melewati RLS.
alter table public.chat_history enable row level security;
