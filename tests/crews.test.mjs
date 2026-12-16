import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCrews, settle, crewOf, opinion, attitude, byId, roster } from '../src/sim/crews.js';
const day = (C, d, events = [], fates = {}) => settle(C, { day: d, seed: 5, events, fates });
const pick = (C, k = 'toll', rank = 0) => crewOf(C, k).find((p) => p.rank === rank);

test('two crews of eight, with the right number of posts', () => {
  const C = makeCrews(5);
  for (const k of ['toll', 'pie']) assert.deepEqual([3, 2, 1, 0].map((r) => crewOf(C, k).filter((p) => p.rank === r).length), [1, 1, 2, 4]);
  assert.ok(C.people.some((p) => p.name === 'Hob Carrow'));
});
test('an unseen killing with the mark filed off does not change what anyone thinks of you', () => {
  let quiet = 0;
  for (let s = 1; s <= 40; s++) { const C = makeCrews(s), v = pick(C); settle(C, { day: 2, seed: s, events: [{ type: 'kill', victim: v.id, seen: [], mark: 'filed' }], fates: { [v.id]: 'dead' } }); if (crewOf(C, 'toll').every((p) => opinion(C, p, 2) >= -0.01)) quiet++; }
  assert.ok(quiet >= 28 && quiet < 40, 'mostly clean, not always: ' + quiet);
});
test('a witness who gets home changes the crew; one who does not, does not', () => {
  const a = makeCrews(5), v = pick(a), w = pick(a, 'toll', 1);
  day(a, 2, [{ type: 'kill', victim: v.id, seen: [w.id], mark: 'filed' }], { [v.id]: 'dead' });
  assert.ok(opinion(a, byId(a, w.id), 2) < -2);
  const b = makeCrews(5), v2 = pick(b), w2 = pick(b, 'toll', 1);
  settle(b, { day: 2, seed: 9, events: [{ type: 'kill', victim: v2.id, seen: [w2.id], mark: 'filed' }], fates: { [v2.id]: 'dead', [w2.id]: 'dead' } });
  assert.ok(b.stand.toll > -1.5);
});
test('killing the Master opens the post and somebody takes it', () => {
  const C = makeCrews(5), m = pick(C, 'pie', 3);
  const news = day(C, 2, [{ type: 'kill', victim: m.id, seen: [], mark: 'filed' }], { [m.id]: 'dead' });
  const now = pick(C, 'pie', 3);
  assert.ok(now && now.id !== m.id); assert.ok(news.some((n) => n.t.includes('new Master')));
  assert.equal(crewOf(C, 'pie').length, 8);
});
test('robbing nervous Hob Carrow makes him look good, as in the concept', () => {
  const C = makeCrews(5), hob = C.people.find((p) => p.name === 'Hob Carrow'), r0 = hob.record;
  const news = day(C, 3, [{ type: 'rob', victim: hob.id, seen: [], mark: 'mine' }]);
  assert.ok(hob.record > r0); assert.ok(attitude(C, hob, 3) === 'hostile'); assert.ok(news.some((n) => n.t.includes('Hob Carrow says')));
});
test('a proud person resents mercy and a steady one remembers it', () => {
  const C = makeCrews(5), p = pick(C); p.trait = 'proud'; p.nerve = 4; const q = pick(C, 'pie'); q.trait = 'kind'; q.nerve = 4;
  day(C, 2, [{ type: 'spare', victim: p.id, seen: [], mark: 'mine' }, { type: 'spare', victim: q.id, seen: [], mark: 'mine' }]);
  assert.ok(opinion(C, p, 2) < 0); assert.ok(opinion(C, q, 2) > 2);
});
test('copied marks turn the crews on each other', () => {
  const C = makeCrews(5);
  for (let d = 2; d < 5; d++) { const v = pick(C); day(C, d, [{ type: 'kill', victim: v.id, seen: [], mark: 'rival' }], { [v.id]: 'dead' }); }
  assert.ok(C.feud);
});
test('sixty days run without breaking, and ranks really do change hands', () => {
  const C = makeCrews(11), first = pick(C, 'toll', 3).id; let changes = 0;
  for (let d = 1; d <= 60; d++) { const R = roster(C, { day: d, seed: 11, flux: d % 7 ? 'normal' : 'long' }); assert.ok(R.length >= 6); changes += day(C, d).filter((n) => n.tone === 'rank').length; assert.equal(crewOf(C, 'toll').length, 8); }
  assert.ok(changes > 8, 'changes ' + changes); assert.ok(first);
});
