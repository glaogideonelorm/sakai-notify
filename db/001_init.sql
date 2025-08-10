create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text,
  created_at timestamptz default now()
);

create table if not exists sakai_credentials (
  user_id uuid references users(id) on delete cascade,
  enc bytea,
  iv  bytea,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  primary key (user_id)
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  source text not null,                 -- 'assignments' | 'tests'
  course_code text,
  title text not null,
  url text,
  due_at timestamptz,                   -- null if none
  posted_at timestamptz,                -- when it appeared
  status text default 'open',           -- 'open' | 'submitted' | 'closed'
  fingerprint text,                     -- unique stable hash per user+item
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, fingerprint)
);

create table if not exists alerts_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  item_id uuid references items(id),
  kind text not null,                   -- 'new', 'due-24h', 'due-1h'
  sent_at timestamptz default now()
);
