-- The live draft (ADR 0095 phase 2), expand only: new nullable columns on game.starts and
-- game.series, one index and one trigger. A start without `draft_size` is picked as before (both
-- lineups at once, ADR 0080); a series without it was never drafted.
--
-- A drafted start picks both lineups in turns, in view of each other, against a clock per pick
-- (`pick_deadline_at`, written from the API's constant and read against `now()`). The series' id
-- and seed key are fixed at the agreement (`series_key`, `key_id`), so the draft's toss is the
-- series' own toss seed, and a pick that runs out is taken from the pool by a seed derived from
-- them: the same answer on any host, on a read, a pick or the sweep. Every pick is kept in the
-- order made (`draft_picks`, with the ones the clock made in `draft_auto`): with the snake order and
-- who drafted first, they say whose each is. The series is made from them when the draft is done.

alter table game.starts
  add column draft_size integer check (draft_size in (4, 6, 8)),
  add column draft_first text check (draft_first in ('a', 'b')),
  add column draft_picks text[] not null default '{}',
  add column draft_auto integer[] not null default '{}',
  add column pick_deadline_at timestamptz,
  add column series_key uuid unique,
  add column key_id text,
  add constraint starts_draft_whole check (
    (draft_size is null and draft_first is null and series_key is null and key_id is null)
    or (draft_size is not null and draft_first is not null and series_key is not null
      and key_id is not null)
  );

comment on column game.starts.draft_picks is
  'A drafted start''s balls in the order picked (ADR 0095): the snake from draft_first says whose.';

-- The sweep looks for a pick that ran out with nobody reading the draft.
create index starts_pick_due on game.starts (pick_deadline_at)
  where series_id is null and pick_deadline_at is not null;

-- A drafted series names its draft size; its lineups are each side's picks in order (ADR 0095).
alter table game.series add column draft_size integer check (draft_size in (4, 6, 8));

-- Both phones hear every pick at once: the same poke as the start's other moves (ADR 0082), once
-- a write: a first pick that also opens the start is poked by `poke_start_changed` already.
create trigger poke_start_drafted after update on game.starts
  for each row when (
    old.draft_picks is distinct from new.draft_picks
    and old.opened_a is not distinct from new.opened_a
    and old.opened_b is not distinct from new.opened_b
  )
  execute function game.poke_start();
