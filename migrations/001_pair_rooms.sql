create table if not exists rooms (
  id uuid primary key,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists members (
  id uuid primary key,
  room_id uuid not null references rooms (id) on delete cascade,
  display_name text not null,
  token text not null unique,
  mood_id text,
  activity text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists members_room_id_idx on members (room_id);
