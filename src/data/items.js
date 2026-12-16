// Salvage. Everything has a weight, a price and a place it came from.
import { FRAMES, ACTIONS, GRIPS, SIGHTS, FITTINGS, SLOTS, MAKERS, makeWeapon, nextUid, weaponName } from './weapons.js';
export const MATS = {
  timber: { name: 'Timber', wt: 1.2, coin: 2, col: 0x9a6b42 },
  steel:  { name: 'Spring steel', wt: 1, coin: 4, col: 0x8fa3b5 },
  copper: { name: 'Copper', wt: 1, coin: 4, col: 0xb8693c },
  cloth:  { name: 'Cloth', wt: 0.4, coin: 2, col: 0xc9b48a },
  glass:  { name: 'Glass', wt: 0.7, coin: 5, col: 0x8fd6d8 },
  powder: { name: 'Powder', wt: 0.4, coin: 6, col: 0x3a3a40 },
  pitch:  { name: 'Pitch', wt: 0.6, coin: 4, col: 0x2b1d14 },
  salt:   { name: 'Salt', wt: 0.5, coin: 3, col: 0xf2f2f2 },
};
const VAL = (name, wt, coin, col = 0xd8b45a) => ({ name, wt, coin, col });
export const VALUABLES = {
  spoons: VAL('Silver spoons', 0.5, 12, 0xd5dde3), seal: VAL('Bank seal', 0.4, 22), clock: VAL('Mantel clock', 2.2, 28, 0x8a5a33),
  musicbox: VAL('Music box', 0.9, 30, 0x7a3b3b), mask: VAL('Theatre mask', 0.6, 24, 0xf0e6d2), ring: VAL('Street warden’s ring', 0.1, 20),
  ledger: VAL('Sealed ledger', 1.2, 16, 0x5a3a2a), lamp: VAL('Chapel lamp', 1.8, 34, 0x5f9a78), gauge: VAL('Lung gauge', 1.1, 46, 0xb8693c),
  idol: VAL('Shut-eyed idol', 2.4, 64, 0x5f9a78), tin: VAL('Tin of boiled sweets', 0.3, 7, 0xc2453a), boots: VAL('Good boots', 1.1, 9, 0x5a3a2a),
  photo: VAL('Painted portrait', 1.0, 14, 0x6b4a3a), coinbag: VAL('Purse of old coin', 0.8, 26),
};
export const SPECIAL = {
  flux: { name: 'Jar of flux', wt: 0.8, coin: 70, col: 0xbfc6cc, text: 'Gray dust, warm as a hand. One jar joins two parts that were never meant to meet.' },
  frame: { name: 'Ansa’s door frame', wt: 9, coin: 0, col: 0x9a6b42, text: 'Heights cut into the wood. The last one says ANSA, AGED 7.' },
};

// item: { uid, t:'mat'|'val'|'part'|'weapon'|'ammo'|'special', k, n, ... , frozen }
export const mat = (k, n = 1) => ({ uid: nextUid(), t: 'mat', k, n });
export const val = (k) => ({ uid: nextUid(), t: 'val', k, n: 1 });
export const special = (k) => ({ uid: nextUid(), t: 'special', k, n: 1 });
export const ammo = (k, p = 'plain', n = 1) => ({ uid: nextUid(), t: 'ammo', k, p, n });
export const part = (slot, k, tier, maker) => ({ uid: nextUid(), t: 'part', slot, k, tier, maker, n: 1 });
export const weaponItem = (w) => ({ uid: nextUid(), t: 'weapon', w, n: 1 });

export const itemName = (it) => {
  if (it.t === 'mat') return MATS[it.k].name + (it.n > 1 ? ' ×' + it.n : '');
  if (it.t === 'val') return VALUABLES[it.k].name;
  if (it.t === 'special') return SPECIAL[it.k].name;
  if (it.t === 'part') return it.slot === 'frame' ? FRAMES[it.k].name + ' frame' : SLOTS[it.slot][it.k].name;
  if (it.t === 'weapon') return weaponName(it.w);
  return it.k;
};
export const itemNote = (it) => {
  if (it.t === 'part') return 'Made by ' + it.maker;
  if (it.t === 'weapon') return FRAMES[it.w.frame].fam + ', made by ' + it.w.maker;
  if (it.t === 'special') return SPECIAL[it.k].text;
  return it.t === 'mat' ? 'Building material' : 'Worth ' + VALUABLES[it.k].coin + ' coin';
};
export const itemWt = (it) => {
  if (it.t === 'mat') return MATS[it.k].wt * it.n;
  if (it.t === 'val') return VALUABLES[it.k].wt;
  if (it.t === 'special') return SPECIAL[it.k].wt;
  if (it.t === 'part') return it.slot === 'frame' ? 2 : 0.5;
  if (it.t === 'weapon') return FRAMES[it.w.frame].wt;
  return 0.1;
};
export const itemCoin = (it) => {
  if (it.t === 'mat') return MATS[it.k].coin * it.n;
  if (it.t === 'val') return VALUABLES[it.k].coin;
  if (it.t === 'special') return SPECIAL[it.k].coin;
  if (it.t === 'part') return 10 + it.tier * 8 + (it.slot === 'frame' ? 14 : 0);
  if (it.t === 'weapon') return 24 + it.w.tier * 16;
  return 1;
};
export const itemCol = (it) => (it.t === 'mat' ? MATS[it.k].col : it.t === 'val' ? VALUABLES[it.k].col : it.t === 'special' ? SPECIAL[it.k].col : it.t === 'part' ? 0x6f8798 : 0xc2453a);

// Loot tables by place. Values are [what, weight].
const TABLES = {
  street: { rolls: [1, 2], t: [['timber', 5], ['cloth', 4], ['steel', 4], ['copper', 3], ['glass', 2], ['salt', 3], ['pitch', 3], ['powder', 2], ['tin', 1], ['boots', 1], ['coinbag', 0.5]] },
  home:   { rolls: [2, 3], t: [['cloth', 5], ['timber', 3], ['spoons', 3], ['boots', 2], ['tin', 3], ['photo', 2], ['musicbox', 1.2], ['glass', 2], ['ring', 1], ['part', 1.2]] },
  stores: { rolls: [2, 4], t: [['timber', 5], ['salt', 5], ['pitch', 5], ['cloth', 4], ['copper', 2], ['powder', 3], ['tin', 2], ['part', 0.8]] },
  rich:   { rolls: [2, 3], t: [['coinbag', 4], ['seal', 2], ['ledger', 2], ['spoons', 3], ['ring', 3], ['mask', 2], ['clock', 2], ['musicbox', 2], ['part', 1.6], ['glass', 2]] },
  clock:  { rolls: [2, 4], t: [['steel', 8], ['copper', 4], ['clock', 3], ['glass', 3], ['part', 3], ['ring', 1]] },
  arms:   { rolls: [2, 3], t: [['part', 6], ['powder', 5], ['steel', 5], ['weapon', 1.4], ['pitch', 2]] },
  relic:  { rolls: [2, 3], t: [['lamp', 4], ['idol', 1.5], ['copper', 3], ['flux', 1.3], ['part', 2.5], ['gauge', 1.5]] },
  under:  { rolls: [2, 4], t: [['copper', 5], ['gauge', 3], ['part', 5], ['flux', 2.4], ['weapon', 1.3], ['steel', 3], ['idol', 1]] },
  flux:   { rolls: [2, 3], t: [['flux', 6], ['copper', 4], ['gauge', 2], ['part', 2]] },
  high:   { rolls: [2, 3], t: [['part', 4], ['coinbag', 3], ['powder', 3], ['weapon', 1], ['flux', 0.8], ['musicbox', 1]] },
  sealed: { rolls: [3, 4], t: [['part', 5], ['idol', 2], ['flux', 2.5], ['weapon', 2.5], ['coinbag', 2], ['lamp', 2]] },
};
export function rollPart(r, tier) {
  const maker = r.pick(MAKERS[tier - 1]);
  const slot = r.weighted([['frame', 2.4], ['action', 3], ['grip', 3], ['sight', 3], ['fitting', 3]]);
  if (slot === 'frame') return part('frame', r.pick(tier === 1 ? ['sling', 'bow', 'xbow', 'air'] : tier === 2 ? ['xbow', 'air', 'line', 'pistol', 'scatter'] : ['steam', 'line', 'scatter', 'air']), tier, maker);
  const t = { action: ['single', 'lever', 'repeating'], grip: ['bone', 'stock', 'folding'], sight: ['peep', 'spyglass'], fitting: ['muffler', 'lantern', 'reel', 'blade'] }[slot];
  return part(slot, r.pick(t), tier, maker);
}
export function rollWeapon(r, tier) {
  const f = r.pick(tier === 1 ? ['sling', 'bow', 'xbow', 'knives'] : tier === 2 ? ['xbow', 'air', 'line', 'pistol', 'scatter'] : ['steam', 'fork', 'line', 'scatter']);
  const w = makeWeapon(f, { tier, maker: r.pick(MAKERS[tier - 1]), action: r.pick(FRAMES[f].acts) });
  if (r.chance(0.5)) w.grip = r.pick(Object.keys(GRIPS)); if (r.chance(0.4)) w.sight = r.pick(Object.keys(SIGHTS)); if (r.chance(0.3)) w.fitting = r.pick(Object.keys(FITTINGS));
  return w;
}
export function rollLoot(table, layer, r) {
  const T = TABLES[table] || TABLES.street, tier = layer === 1 ? 1 : layer === 2 ? 2 : 3, out = [];
  const n = r.int(T.rolls[0], T.rolls[1]);
  for (let i = 0; i < n; i++) {
    const k = r.weighted(T.t);
    if (k === 'part') out.push(rollPart(r, tier));
    else if (k === 'weapon') out.push(weaponItem(rollWeapon(r, tier)));
    else if (k === 'flux') out.push(special('flux'));
    else if (MATS[k]) { const n2 = r.int(1, 3), e = out.find((o) => o.t === 'mat' && o.k === k); if (e) e.n += n2; else out.push(mat(k, n2)); }
    else out.push(val(k));
  }
  return out;
}
