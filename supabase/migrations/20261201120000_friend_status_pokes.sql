-- Friends' status by poke (ADR 0099), expand only.
--
-- A friend's status (online, in a match, offline: `friendStatuses`, src/server/db/inbox.ts) changed
-- with nothing telling the friends who watch it: their page saw it on its next safety read, up to
-- 120 s later. Now each change pokes the player's friends with a `friends` event (no data, as every
-- poke), and only a change:
--
-- - a write that changes it pokes from its row trigger, like every other poke (ADR 0082): coming
--   online after being offline (`active_at` moving past the online window), a live lobby opened or
--   ended, lineups agreed, a live series ended, a dropped player back in their match;
-- - a change the clock alone decides (going offline, a lobby or a match left to go stale) has no
--   write, so `game.sweep_friend_status` finds every one that fell due since its last run and pokes
--   then. pg_cron runs it every 10 s in the database itself: on staging, previews and locally too,
--   where Netlify's scheduled sweep never runs, and with no function call.
--
-- A heartbeat never pokes: the guards compare against the window, so a write that keeps a status
-- (the 30 s seen mark, the 2 s live heartbeat) changes nothing. A page closing on purpose
-- (`POST /me/away`) moves `active_at` back to `LEAVE_GRACE_MS` before the window ends, which pokes
-- nobody: the sweep pokes once that grace runs out, and a reload within it keeps the status, so a
-- reload never shows offline-then-online.
--
-- Fan-out (`game.poke_friends`): only friends whose own page was heard from within the online window
-- (anyone else has no socket to hear it, and reads in full when they come back), the most recent
-- 100 at most, and each player once per transaction, however many rows of theirs it writes.

-- The windows the status reads, in one place for SQL. `friend-status.db.test.ts` pins each against
-- its TypeScript constant (ONLINE_MS, AWAY_AFTER_MS + GRACE_MS, LOBBY_SEEN_MS, DRAFT_SETTLE_SLACK_MS).
create function game.online_window() returns interval
language sql immutable as $$ select interval '150 seconds' $$;
create function game.presence_window() returns interval
language sql immutable as $$ select interval '36 seconds' $$;
create function game.lobby_window() returns interval
language sql immutable as $$ select interval '60 seconds' $$;
create function game.pick_slack() returns interval
language sql immutable as $$ select interval '5 seconds' $$;

-- In a match, as friends see it: an open live series the player is still heard from on, a live lobby
-- of theirs still waiting, or lineups being picked whose clock hasn't run out (a drafted start's
-- pick clock, with the slack its players' reads take to settle a pick that ran out).
create function game.in_a_match(player uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
      select 1 from game.series s
      join game.presence pr on pr.series_id = s.id
        and pr.side = case when s.player_a = player then 'a' else 'b' end
      where s.live and s.status = 'open' and player in (s.player_a, s.player_b)
        and pr.seen_at > now() - game.presence_window())
    or exists (
      select 1 from game.challenges c
      where c.creator = player and c.live and c.series_id is null and c.start_id is null
        and c.cancelled_at is null and c.expires_at > now()
        and c.creator_seen_at > now() - game.lobby_window())
    or exists (
      select 1 from game.starts st
      where st.series_id is null and player in (st.player_a, st.player_b)
        and greatest(st.deadline_at, st.pick_deadline_at + game.pick_slack()) > now())
$$;
grant execute on function game.in_a_match(uuid), game.online_window(), game.presence_window(),
  game.lobby_window(), game.pick_slack() to game_api;

-- Pokes `player`'s friends whose page may be listening, once per transaction.
create function game.poke_friends(player uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  done text := coalesce(current_setting('game.friends_poked', true), '');
  key text;
begin
  if player is null or position(player::text in done) > 0 then
    return;
  end if;
  perform set_config('game.friends_poked', done || player::text || ',', true);
  if not exists (select 1 from game.flags where name = 'poke' and enabled) then
    return;
  end if;
  for key in
    select o.poke_key from game.friendships f
    join game.profiles o on o.user_id = case when f.low = player then f.high else f.low end
    where player in (f.low, f.high) and f.accepted_at is not null
      and o.active_at > now() - game.online_window()
    order by o.active_at desc
    limit 100
  loop
    begin
      perform realtime.send('{}'::jsonb, 'friends', 'p:' || key, true);
    exception when others then
      raise warning 'poke not sent: %', sqlerrm;
    end;
  end loop;
end
$$;
revoke all on function game.poke_friends(uuid) from public, anon, authenticated;

-- Back online: the seen mark (written at most every 30 s while online) after the window ran out.
create function game.poke_friends_online() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke_friends(new.user_id);
  return null;
end
$$;
create trigger poke_friends_online after update of active_at on game.profiles
  for each row when (
    new.account_at is not null and new.active_at is not null
    and (old.active_at is null or new.active_at > old.active_at + game.online_window())
  )
  execute function game.poke_friends_online();

-- A page closed on purpose (`POST /me/away`, Log out) moves the mark back: the player's own other
-- pages, on any device, read their inbox at once, which marks them seen again inside the window, so
-- a player still on elsewhere never reads as gone. A closed page hears nothing; a hidden one doesn't
-- read, and its player isn't looking.
create function game.poke_self_away() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke(new.user_id, 'inbox');
  return null;
end
$$;
create trigger poke_self_away after update of active_at on game.profiles
  for each row when (new.account_at is not null and new.active_at < old.active_at)
  execute function game.poke_self_away();

-- A live lobby opened, or ended (accepted, cancelled, declined, made into lineups).
create function game.poke_friends_lobby() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke_friends(new.creator);
  return null;
end
$$;
create trigger poke_friends_lobby_opened after insert on game.challenges
  for each row when (new.live)
  execute function game.poke_friends_lobby();
create trigger poke_friends_lobby_ended after update on game.challenges
  for each row when (
    new.live and (
      old.series_id is distinct from new.series_id
      or old.start_id is distinct from new.start_id
      or old.cancelled_at is distinct from new.cancelled_at
      or old.invitee_declined_at is distinct from new.invitee_declined_at)
  )
  execute function game.poke_friends_lobby();

-- Lineups agreed: both players are in a match from here.
create function game.poke_friends_start() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke_friends(new.player_a);
  perform game.poke_friends(new.player_b);
  return null;
end
$$;
create trigger poke_friends_start after insert on game.starts
  for each row execute function game.poke_friends_start();

-- A live series ended (or was made already ended: a start nobody opened). Lineups made into an open
-- series change nothing friends see, so they poke nobody.
create function game.poke_friends_series() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke_friends(new.player_a);
  perform game.poke_friends(new.player_b);
  return null;
end
$$;
create trigger poke_friends_series_made_ended after insert on game.series
  for each row when (new.live and new.status <> 'open')
  execute function game.poke_friends_series();
create trigger poke_friends_series_ended after update on game.series
  for each row when (new.live and old.status is distinct from new.status)
  execute function game.poke_friends_series();

-- A player dropped from their live match (the sweep poked) is heard from again.
create function game.poke_friends_back() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  player uuid;
begin
  select case when new.side = 'a' then s.player_a else s.player_b end into player
  from game.series s where s.id = new.series_id and s.live and s.status = 'open';
  perform game.poke_friends(player);
  return null;
end
$$;
create trigger poke_friends_back after update on game.presence
  for each row when (new.seen_at > old.seen_at + game.presence_window())
  execute function game.poke_friends_back();

-- How far the sweep has looked: each run pokes for the moments in (swept_to, now()].
create table game.friend_status_sweep (
  one boolean primary key default true check (one),
  swept_to timestamptz not null default now()
);
insert into game.friend_status_sweep default values;
alter table game.friend_status_sweep enable row level security;
revoke all on game.friend_status_sweep from anon, authenticated;

-- Accounts by their seen mark, for the sweep's range.
create index profiles_active on game.profiles (active_at) where account_at is not null;

-- Every status the clock changed since the last run: an account's window ran out, a lobby went
-- stale or expired, a live player stopped being heard from, lineups' clock ran out. A run that missed
-- more than 5 minutes (the job held up) looks back only that far: older news is in every read since.
create function game.sweep_friend_status() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  since timestamptz;
  upto timestamptz := now();
  player uuid;
  poked integer := 0;
begin
  select greatest(swept_to, upto - interval '5 minutes') into since
  from game.friend_status_sweep for update;
  update game.friend_status_sweep set swept_to = upto;
  if not exists (select 1 from game.flags where name = 'poke' and enabled) then
    return 0;
  end if;
  for player in
    select p.user_id from game.profiles p
    where p.account_at is not null
      and p.active_at > since - game.online_window() and p.active_at <= upto - game.online_window()
    union
    select c.creator from game.challenges c
    where c.live and c.series_id is null and c.start_id is null and c.cancelled_at is null
      and least(c.creator_seen_at + game.lobby_window(), c.expires_at) > since
      and least(c.creator_seen_at + game.lobby_window(), c.expires_at) <= upto
    union
    select case when pr.side = 'a' then s.player_a else s.player_b end
    from game.presence pr join game.series s on s.id = pr.series_id
    where s.live and s.status = 'open'
      and pr.seen_at > since - game.presence_window() and pr.seen_at <= upto - game.presence_window()
    union
    select unnest(array[st.player_a, st.player_b]) from game.starts st
    where st.series_id is null
      and greatest(st.deadline_at, st.pick_deadline_at + game.pick_slack()) > since
      and greatest(st.deadline_at, st.pick_deadline_at + game.pick_slack()) <= upto
  loop
    perform game.poke_friends(player);
    poked := poked + 1;
  end loop;
  return poked;
end
$$;
revoke all on function game.sweep_friend_status() from public, anon, authenticated;

-- Every 10 s, in the database (pg_cron 1.5+ takes seconds). Its run log is trimmed hourly.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('friend-status', '10 seconds', 'select game.sweep_friend_status()');
select cron.schedule(
  'friend-status-log',
  '7 * * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '1 hour'$$
);
