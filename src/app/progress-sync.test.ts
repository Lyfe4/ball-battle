import { describe, expect, it } from 'vitest';
import { MOST_FACTS_SENT } from '../api/progress.ts';
import { normalFacts } from './progress-facts.ts';
import { createProgressSync, PROGRESS_SYNC_STORAGE_KEY } from './progress-sync.ts';
import { device, memory, round, server, settle } from './progress-sync-support.ts';

describe('the progress sync (ADR 0102)', () => {
  it('learns the profile’s facts and sends only what the profile lacks', async () => {
    const api = server();
    await api.send({ generation: 0, facts: ['hint:venom'] });
    api.writes.length = 0;
    const phone = device(api, ['hint:archer', 'first:graduated']);
    phone.sync.heard(api.me());
    await settle();
    expect(normalFacts(phone.held.set)).toStrictEqual([
      'first:graduated',
      'hint:archer',
      'hint:venom',
    ]);
    expect(api.writes).toStrictEqual([
      { generation: 0, facts: ['first:graduated', 'hint:archer'] },
    ]);
    // Nothing new since: a moment writes nothing.
    await phone.sync.write();
    expect(api.writes).toHaveLength(1);
    expect(JSON.parse(phone.store.get(PROGRESS_SYNC_STORAGE_KEY) ?? '')).toStrictEqual({
      generation: 0,
      reset: false,
    });
  });

  it('writes nothing before /me has said, and nothing for an older server', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    await phone.sync.write();
    phone.sync.heard(undefined);
    await phone.sync.write();
    expect(api.writes).toStrictEqual([]);
  });

  it('drops its facts for the account’s when the account was reset on another device', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    api.resetElsewhere();
    await api.send({ generation: 1, facts: ['hint:venom'] });
    phone.held.set.add('hint:balloon');
    // The next /me: a newer generation than the phone knew.
    phone.sync.heard(api.me());
    await settle();
    expect(normalFacts(phone.held.set)).toStrictEqual(['hint:venom']);
  });

  it('takes the account’s set when its write lands under a newer generation (refused)', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    await settle();
    api.resetElsewhere();
    phone.held.set.add('hint:balloon');
    await phone.sync.write();
    expect(normalFacts(phone.held.set)).toStrictEqual([]);
    expect(api.me()).toStrictEqual({ generation: 1, facts: [] });
  });

  it('counts a double send, a retry and two devices once each', async () => {
    const api = server();
    const phone = device(api);
    const laptop = device(api);
    phone.sync.heard(api.me());
    laptop.sync.heard(api.me());
    await settle();
    phone.bot.count(1, [round, round], 'a', () => 'a');
    // The write lands but its answer is lost: the next moment sends the same totals again.
    api.fail('lost');
    await phone.sync.write();
    api.fail('no');
    await phone.sync.write();
    expect(api.writes.filter((write) => write.tally !== undefined)).toHaveLength(2);
    laptop.bot.count(1, [round], 'a', () => 'b');
    await laptop.sync.write();
    expect(api.picks()).toStrictEqual({ rounds: 3, favoured: 2 });
    // Acknowledged: nothing more to send.
    const writes = api.writes.length;
    await phone.sync.write();
    expect(api.writes).toHaveLength(writes);
  });

  it('changes nothing on a failed write, and sends the difference at the next moment', async () => {
    const api = server();
    const phone = device(api);
    phone.sync.heard(api.me());
    await settle();
    phone.held.set.add('hint:archer');
    api.fail('offline');
    await phone.sync.write();
    expect(api.me().facts).toStrictEqual([]);
    api.fail('no');
    await phone.sync.write();
    expect(api.me().facts).toStrictEqual(['hint:archer']);
  });

  it('sends a long-lived device’s facts in several writes, and one as the page closes', async () => {
    const api = server();
    const many = Array.from({ length: 1000 }, (_, index) => `hint:b${String(index)}`);
    const phone = device(api, many);
    phone.sync.heard(api.me());
    await settle();
    await settle();
    expect(api.writes.map((write) => write.facts.length)).toStrictEqual([850, 150]);
    expect(api.me().facts).toHaveLength(1000);
    const tablet = device(server(), many);
    const writes: number[] = [];
    const sync = createProgressSync({
      holders: [tablet.held],
      bot: tablet.bot,
      storage: memory().storage,
      send: (body, leaving) => {
        writes.push(leaving ? -body.facts.length : body.facts.length);
        return Promise.resolve({ ok: false, kind: 'offline' });
      },
    });
    sync.heard({ generation: 0, facts: many });
    tablet.held.set.add('hint:new');
    for (let index = 0; index < 900; index += 1) tablet.held.set.add(`hint:n${String(index)}`);
    await sync.write(true);
    // One `keepalive` request, no more than the route takes: the rest waits for the next visit.
    expect(writes).toStrictEqual([-MOST_FACTS_SENT]);
  });

  it('writes one at a time', async () => {
    const api = server();
    const phone = device(api, ['hint:archer']);
    phone.sync.heard(api.me());
    // The write after /me is under way: a moment meanwhile adds no second request.
    await phone.sync.write();
    await settle();
    expect(api.writes).toHaveLength(1);
  });
});
