// "Show all tips again" for the account (ADR 0102): the profile starts a new generation, and a
// reset pressed while the page can't say so waits on the device for the next `/me`.
import { describe, expect, it } from 'vitest';
import { normalFacts } from './progress-facts.ts';
import { PROGRESS_SYNC_STORAGE_KEY } from './progress-sync.ts';
import { device, round, server, settle } from './progress-sync-support.ts';

describe('Show all tips again for the account (ADR 0102)', () => {
  it('resets the account and drops the device’s facts with it', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    await phone.sync.reset();
    expect([api.me(), normalFacts(phone.held.set)]).toStrictEqual([
      { generation: 1, facts: [] },
      [],
    ]);
  });

  it('keeps a reset pressed before /me answered, and sends it with the next /me', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    // The next page: Show all tips again before its /me (the device's own tips are gone at once).
    const next = device(api, [], phone.on);
    await next.sync.reset();
    expect(api.writes.at(-1)?.reset).toBeUndefined();
    // Its send fails: the device still never learns back what the player asked to see again.
    api.fail('offline');
    next.sync.heard(api.me());
    await settle();
    expect(normalFacts(next.held.set)).toStrictEqual([]);
    api.fail('no');
    await next.sync.write();
    // The account's set is the one reset, never learnt back.
    expect([api.me(), normalFacts(next.held.set)]).toStrictEqual([
      { generation: 1, facts: [] },
      [],
    ]);
    expect(JSON.parse(next.store.get(PROGRESS_SYNC_STORAGE_KEY) ?? '')).toStrictEqual({
      generation: 1,
      reset: false,
    });
  });

  it('drops a reset the account already had from another device', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    const next = device(api, [], phone.on);
    await next.sync.reset();
    api.resetElsewhere();
    const laptop = device(api, ['hint:venom']);
    laptop.sync.heard(api.me());
    await settle();
    const writes = api.writes.length;
    next.sync.heard(api.me());
    await settle();
    // Learnt, not reset again: what the laptop saw since stays.
    expect(api.writes.slice(writes).some((write) => write.reset === true)).toBe(false);
    expect(api.me()).toStrictEqual({ generation: 1, facts: ['hint:venom'] });
    expect(normalFacts(next.held.set)).toStrictEqual(['hint:venom']);
  });

  it('keeps a reset pressed while a write is under way', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    phone.held.set.add('hint:venom');
    const writing = phone.sync.write();
    phone.held.set.clear();
    // Pressed as the connection drops: the reset's own send fails, the write before it answers.
    api.fail('offline');
    await phone.sync.reset();
    await writing;
    // That answer, under the old generation, never takes the reset back: the next write sends it.
    api.fail('no');
    await phone.sync.write();
    expect(api.me()).toStrictEqual({ generation: 1, facts: [] });
  });

  it('keeps a reset through a failed send, then sends it with the next write', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    phone.held.set.clear();
    api.fail('offline');
    await phone.sync.reset();
    api.fail('no');
    // A bot series meanwhile: its tally goes with the reset, in one write.
    phone.bot.count(1, [round], 'a', () => 'a');
    const writes = api.writes.length;
    await phone.sync.write();
    expect(api.writes.slice(writes)).toMatchObject([{ generation: 0, reset: true, facts: [] }]);
    expect([api.me(), api.picks()]).toStrictEqual([
      { generation: 1, facts: [] },
      { rounds: 1, favoured: 1 },
    ]);
  });

  it('resets only itself on a device that never synced', async () => {
    const api = server();
    const laptop = device(api, ['hint:archer']);
    laptop.sync.heard(api.me());
    await settle();
    const phone = device(api);
    await phone.sync.reset();
    expect(phone.store.get(PROGRESS_SYNC_STORAGE_KEY)).toBeUndefined();
    phone.sync.heard(api.me());
    await settle();
    expect([api.me().generation, normalFacts(phone.held.set)]).toStrictEqual([0, ['hint:archer']]);
  });
});
