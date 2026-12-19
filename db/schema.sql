-- DRAKU's own tables in the Neon database. Run it once, after Better Auth has made its tables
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

-- The ladder on the Ranks page. A row is here only while its player has chosen to be listed: joining adds it and
-- leaving deletes it. It holds what everyone may see (the name picked for the ladder, the ratings and the best one
-- for the dragon) and is brought up to date each time the player's progress is saved. A rating is null until the
-- player has finished enough sessions on that skill (RANKED_AFTER in src/lib/ladder-format.ts).

create table if not exists ladder (
  user_id    text primary key references "user" (id) on delete cascade,
  name       text not null,
  math       integer,
  prob       integer,
  logic      integer,
  patterns   integer,
  memory     integer,
  peak       integer not null,
  joined_at  timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists ladder_name on ladder (lower(name));
