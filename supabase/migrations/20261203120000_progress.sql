-- The player's progress on their profile (ADR 0102). Expand only.
--
-- What they have seen: short facts such as `hint:archer` or `first:graduated`, a set the page unions
-- into with one statement (`POST /me/progress`), never taken from except by "Show all tips again",
-- which empties it and moves to a new generation so a device that synced before can't write the old
-- facts back. Read in `/me`'s one statement. Deleted with the profile.
alter table game.profiles
  add column progress text[] not null default '{}'
    constraint profiles_progress_size check (cardinality(progress) <= 4096),
  add column progress_generation integer not null default 0
    constraint profiles_progress_generation check (progress_generation >= 0),
  -- "Your picks" against the bot from devices folded away (below): rounds counted, and in how many
  -- the player's ball was the one the counter map favoured.
  add column picks_rounds integer not null default 0
    constraint profiles_picks_rounds check (picks_rounds >= 0),
  add column picks_favoured integer not null default 0
    constraint profiles_picks_favoured check (picks_favoured between 0 and picks_rounds);

comment on column game.profiles.progress is
  'What the player has seen (ADR 0102): facts such as hint:archer, only ever added to; emptied by '
  'Show all tips again, which bumps progress_generation. Deleted with the profile.';
comment on column game.profiles.picks_rounds is
  'Bot rounds of devices folded out of game.pick_tallies (ADR 0102); online rounds are never stored.';

-- "Your picks" against the bot, one row per device (ADR 0102): each device counts its own finished
-- bot series and sends its running totals, which only grow; the row keeps the highest (by `series`,
-- the device's count of series), so a retry, a repeat and an answer out of order all change
-- nothing. `device` is a random id the device made for itself, nothing else. Rows idle for 180 days,
-- and the oldest beyond 32 per player, are folded into the profile's picks_* columns; a device whose
-- row was folded starts a new id with only what it never sent. Online rounds are never stored here:
-- they are read from game.rounds.
create table game.pick_tallies (
  user_id uuid not null references game.profiles (user_id) on delete cascade,
  device uuid not null,
  series integer not null check (series > 0),
  rounds integer not null check (rounds >= 0),
  favoured integer not null check (favoured between 0 and rounds),
  written_at timestamptz not null default now(),
  primary key (user_id, device)
);
create index pick_tallies_written on game.pick_tallies (written_at);
alter table game.pick_tallies enable row level security;
grant select, insert, update, delete on game.pick_tallies to game_api;
