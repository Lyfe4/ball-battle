-- Retention, and a friend-status sweep whose cost stays flat (ADR 0103, "The lean pass"), expand only.
--
-- Nothing a live match leaves behind was ever deleted: every match's check-ins (`game.presence`), its
-- lineups picked together (`game.starts`) and the live link it began from, and a match whose two
-- players were both deleted, which is nobody's history any more. And the 10-second friend-status
-- sweep read every check-in ever written (no index on `seen_at`): its cost grew with every match
-- played, not with the players online. Now:
--
-- - `game.sweep_retention()`, run by pg_cron every minute inside the database (local, staging and
--   production alike, no function call), deletes
--   - a live match's check-ins `presence_keep()` (10 minutes) after it ends (nothing reads them
--     once it has: the series read writes and shows them only while the match is open);
--   - a start `start_keep()` (a day) after its agreement, with the live link accepted into it, and a
--     live link not heard from for that long (its lobby closed long before);
--   - a match whose two players are both deleted, with its rounds, picks, seeds, check-ins, rematch
--     and seen marks (the cascades);
--   each in bounded batches, oldest first, skipping any row another transaction holds, under a short
--   lock timeout: a run never waits on a player, and a row it skipped goes on the next run. Batches
--   are far above what any day brings (2,000 check-ins, 500 starts and links, 200 matches a minute:
--   2.9M, 720k and 288k a day), so a backlog drains and no cap needs raising.
-- - The sweep reads only what is live: accounts by `active_at`, open lobbies by `creator_seen_at`, the
--   check-ins of open live series (through `series_live_open`), and open starts.
-- - pg_cron's run log is trimmed every 10 minutes to 10 minutes (was hourly to an hour): with two jobs
--   it holds about 70 rows instead of 400.
--
-- The privacy policy says each age (`scripts/legal-pages.test.ts` reads it against
-- `src/server/retention.ts`, which `retention.db.test.ts` pins to these functions).

create function game.presence_keep() returns interval
language sql immutable as $$ select interval '10 minutes' $$;
create function game.start_keep() returns interval
language sql immutable as $$ select interval '1 day' $$;
grant execute on function game.presence_keep(), game.start_keep() to game_api;

-- Starts by age, for their deletion.
create index starts_agreed on game.starts (agreed_at);
-- Live links by their sender's last sign of life: the sweep's open lobbies and their deletion.
create index challenges_live_seen on game.challenges (creator_seen_at) where live;
-- Matches whose two players are gone.
create index series_orphaned on game.series (finished_at)
  where player_a is null and player_b is null;
-- Foreign keys a deletion follows: without these, every deleted match or link scans the whole
-- referencing table to set it null.
create index challenges_series on game.challenges (series_id) where series_id is not null;
create index challenges_superseded_by on game.challenges (superseded_by)
  where superseded_by is not null;
create index rematches_new_series on game.rematches (new_series_id) where new_series_id is not null;

-- One run of the retention job: what it deleted, by kind.
create function game.sweep_retention() returns jsonb
language plpgsql security definer set search_path = '' set lock_timeout = '2s' as $$
declare
  checkins integer;
  links integer;
  agreed integer;
  orphans integer;
  doomed uuid[];
begin
  -- Check-ins of live matches that ended over presence_keep() ago.
  delete from game.presence p
  using (
    select pr.series_id, pr.side from game.presence pr
    join game.series s on s.id = pr.series_id
    where s.status <> 'open' and s.finished_at < now() - game.presence_keep()
    order by s.finished_at
    limit 2000
    for update of pr skip locked
  ) gone
  where p.series_id = gone.series_id and p.side = gone.side;
  get diagnostics checkins = row_count;

  -- Live links whose sender was last heard from over start_keep() ago: long closed.
  delete from game.challenges c
  where c.id in (
    select id from game.challenges
    where live and creator_seen_at < now() - game.start_keep()
    order by creator_seen_at
    limit 500
    for update skip locked);
  get diagnostics links = row_count;

  -- Starts agreed over start_keep() ago, made into a match or never, with any link accepted into
  -- them: the link goes first, as deleting the start would set its `start_id` null and make it look
  -- like an open lobby again.
  select coalesce(array_agg(id), '{}') into doomed from (
    select id from game.starts
    where agreed_at < now() - game.start_keep()
    order by agreed_at
    limit 500
    for update skip locked) old;
  delete from game.challenges where start_id = any(doomed);
  delete from game.starts where id = any(doomed);
  get diagnostics agreed = row_count;

  -- Matches both players are gone from: nobody's history.
  select coalesce(array_agg(id), '{}') into doomed from (
    select id from game.series
    where player_a is null and player_b is null and status <> 'open'
    order by finished_at
    limit 200
    for update skip locked) old;
  delete from game.series where id = any(doomed);
  get diagnostics orphans = row_count;

  return jsonb_build_object('checkins', checkins, 'links', links, 'starts', agreed,
    'matches', orphans);
end
$$;
revoke all on function game.sweep_retention() from public, anon, authenticated;

-- The friend-status sweep (ADR 0099), reading only what is live. Its moments and pokes are as before.
create or replace function game.sweep_friend_status() returns integer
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
    -- A lobby stops by `least(seen + window, expires)`, so it stopped after `since` only if its sender
    -- was heard from after `since - window`: that range, by `challenges_live_seen`.
    select c.creator from game.challenges c
    where c.live and c.creator_seen_at > since - game.lobby_window()
      and c.series_id is null and c.start_id is null and c.cancelled_at is null
      and least(c.creator_seen_at + game.lobby_window(), c.expires_at) > since
      and least(c.creator_seen_at + game.lobby_window(), c.expires_at) <= upto
    union
    -- Check-ins of open live series only: those series by `series_live_open`, then each one's own
    -- two rows by `presence_pkey`: a lateral subquery kept whole (`offset 0`), so whatever the
    -- statistics say, the planner can't turn it into a scan of every check-in.
    select case when pr.side = 'a' then s.player_a else s.player_b end
    from game.series s
    cross join lateral (
      select x.side, x.seen_at from game.presence x where x.series_id = s.id offset 0) pr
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

select cron.schedule('retention', '* * * * *', 'select game.sweep_retention()');
-- Same name: pg_cron updates the job in place.
select cron.schedule(
  'friend-status-log',
  '*/10 * * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '10 minutes'$$
);
