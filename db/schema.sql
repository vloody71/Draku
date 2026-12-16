-- DRAKU's own table in the Neon database. Run it once, after Better Auth has made its tables
-- (npx @better-auth/cli migrate creates "user", "session", "account" and "verification").
--
-- One row per account holds that player's progress: the same JSON as the save file in src/lib/sync.ts,
-- so a guest's progress moves into a new account in one upload and the app keeps working offline.

create table if not exists save (
  user_id    text primary key references "user" (id) on delete cascade,
  data       jsonb not null,
  version    integer not null default 1,
  updated_at timestamptz not null default now()
);
