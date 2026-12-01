-- Presence by ping (ADR 0099, addendum of 2026-12-02). A closing page's away request is best effort:
-- Chromium drops it when a whole (private) window closes and Safari when a tab closes, so the online
-- window itself must be short. A visible page is now heard from at least every 25 s (any request,
-- or `POST /me/seen`), so the window drops from 150 s to 60 s: two pings in a row lost. The sweep,
-- the fan-out and the back-online trigger all read `game.online_window()`, so they follow.
create or replace function game.online_window() returns interval
language sql immutable as $$ select interval '60 seconds' $$;

-- A hidden page (`POST /me/away?why=hidden`) moves the mark back too, but only to 20 s ago: its
-- player's other visible pages ping well within the 40 s left, so they need no poke. Only a page
-- closing (10 s left) pokes the player's own other pages to read at once, as before. Both moves are
-- `markAway`'s (src/server/db/profiles.ts); the 30 s line sits between them.
create or replace trigger poke_self_away after update of active_at on game.profiles
  for each row when (
    new.account_at is not null and new.active_at < old.active_at
    and new.active_at < now() - game.online_window() + interval '30 seconds'
  )
  execute function game.poke_self_away();
