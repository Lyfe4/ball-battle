-- Presence pings only while a friend is online (ADR 0103), expand only.
--
-- A visible page with no friend online no longer pings (`presence.ts`): nobody could see it. It is
-- still heard from by the inbox's safety read, every 300 s. So its seen mark falls out of the 60 s
-- online window, and `game.poke_friends` (friends heard from within that window) would never reach
-- it when a friend comes online: the two would each see the other offline. Now coming online pokes
-- every friend heard from within `game.reachable_window()` (330 s: the safety read and a margin).
-- Their read marks them seen, which pokes back (they come online too), and each read shows the
-- other online, so both start pinging within a read or two. Every other change (going offline, a
-- lobby, a match) still pokes only friends online: a page that doesn't ping already shows every
-- friend offline, so it has nothing to update.
create function game.reachable_window() returns interval
language sql immutable as $$ select interval '330 seconds' $$;
grant execute on function game.reachable_window() to game_api;

-- Pokes `player`'s friends heard from within `reach`, once per transaction: a friend poked by a
-- wider reach is never poked again by a narrower one, and a wider reach after a narrower one pokes
-- only the friends the narrower one missed.
create function game.poke_friends(player uuid, reach interval) returns void
language plpgsql security definer set search_path = '' as $$
declare
  done text := coalesce(current_setting('game.friends_poked', true), '');
  wide boolean := reach > game.online_window();
  online_done boolean;
  key text;
begin
  if player is null or position('r:' || player::text in done) > 0 then
    return;
  end if;
  online_done := position('o:' || player::text in done) > 0;
  if online_done and not wide then
    return;
  end if;
  perform set_config('game.friends_poked',
    done || case when wide then 'r:' else 'o:' end || player::text || ',', true);
  if not exists (select 1 from game.flags where name = 'poke' and enabled) then
    return;
  end if;
  for key in
    select o.poke_key from game.friendships f
    join game.profiles o on o.user_id = case when f.low = player then f.high else f.low end
    where player in (f.low, f.high) and f.accepted_at is not null
      and o.active_at > now() - reach
      and not (online_done and o.active_at > now() - game.online_window())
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
revoke all on function game.poke_friends(uuid, interval) from public, anon, authenticated;

-- Every other change: friends online only, as before.
create or replace function game.poke_friends(player uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke_friends(player, game.online_window());
end
$$;

-- Back online: friends whose page may be open and not pinging too.
create or replace function game.poke_friends_online() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform game.poke_friends(new.user_id, game.reachable_window());
  return null;
end
$$;
