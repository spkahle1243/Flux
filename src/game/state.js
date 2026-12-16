// Everything that is remembered between trips, and how it is saved.
import { makeWeapon, setUid, getUid, stats, FRAMES, PAYLOADS } from '../data/weapons.js';
import { weaponItem, mat, itemWt, part } from '../data/items.js';
import { makeCrews } from '../sim/crews.js';
import { rng } from '../core/math.js';
export const KEY = 'flux.save.v1';
export let S = null;
export const setS = (s) => { S = s; };
export function newGame(seed = 1 + Math.floor(Math.random() * 99999)) {
  setUid(1);
  const bow = makeWeapon('bow', { maker: 'E. Harrow' }), knives = makeWeapon('knives'), air = makeWeapon('air', { maker: 'Camp Forge' }), pistol = makeWeapon('pistol', { maker: 'Camp Forge' });
  S = {
    v: 1, seed, day: 1, coin: 24, hp: 100, eq: [bow, air, knives], keep: bow.uid, cur: 0,
    ammo: { shaft: { plain: 18, bell: 2, salt: 0 }, pellet: { plain: 24, salt: 8 }, knife: { plain: 4 }, charge: { plain: 4 }, stone: { plain: 999 }, harpoon: {} }, pl: {},
    bag: [], shelf: [weaponItem(pistol), mat('timber', 3), mat('steel', 2), mat('cloth', 2), part('fitting', 'muffler', 1, 'Camp Forge')], thaw: [], rooms: { p0: 'thaw', p1: 'bench' },
    recipes: {}, mark: 'mine', crews: makeCrews(seed), looted: {}, places: {}, restless: 0, quest: 0, reports: [], lost: [], tut: {},
    tally: { trips: 0, best: 0, deaths: 0, falls: 0 }, set: { sens: 1, vol: 0.8, inv: false, clock: false, q: 'auto' }, fluxN: 0, seen: {},
  };
  S.uid = getUid(); return S;
}
export function save() { if (!S) return; S.uid = getUid(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window: play on without saving */ } }
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch { return false; } }
export function load(text) { try { const t = text || localStorage.getItem(KEY); if (!t) return null; const s = JSON.parse(t); if (s.v !== 1 || !s.crews) return null; S = s; setUid(S.uid || 5000); return S; } catch { return null; } }
export const exportCode = () => { save(); return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); };
export const importCode = (c) => { try { return load(decodeURIComponent(escape(atob(c.trim())))); } catch { return null; } };

// What kind of flux is it today? Long ones come on the seventh day whatever the weather.
export function fluxOf(day, seed) { if (day % 7 === 0) return 'long'; return rng(seed * 3 + day * 71)() < 0.24 && day > 2 ? 'short' : 'normal'; }
export const FLUX = { short: { name: 'Short flux', secs: 390, text: 'It will close early. A supply run.' }, normal: { name: 'Normal flux', secs: 600, text: 'Long enough to reach the High Streets and back.' }, long: { name: 'Long flux', secs: 780, text: 'The Undercity opens. Every crew on the ice will be down there.' } };
// Weeks of gunfire make it sleep badly. Nobody on the Crown says why the fluxes run short.
export const fluxSecs = (kind) => FLUX[kind].secs * (1 - 0.28 * Math.min(1, S.restless / 100));

export const bagWt = () => S.bag.reduce((a, i) => a + itemWt(i), 0) + S.eq.reduce((a, w) => a + (w ? stats(w).wt : 0), 0);
export const CARRY = 24, MAXCARRY = 42;
export const ammoCount = (kind, p = 'plain') => (kind === 'stone' && p === 'plain' ? 999 : S.ammo[kind]?.[p] || 0);
export const addAmmo = (kind, p, n) => { (S.ammo[kind] ||= {})[p] = (S.ammo[kind][p] || 0) + n; };
export const payloadsFor = (w) => { const k = FRAMES[w.frame].ammo; return k ? Object.keys(PAYLOADS).filter((p) => PAYLOADS[p].fits.includes(k) && (p === 'plain' || ammoCount(k, p) > 0)) : []; };
export const curPayload = (w) => { const k = FRAMES[w.frame].ammo; if (!k) return 'plain'; const p = S.pl[k] || 'plain'; return payloadsFor(w).includes(p) && (p === 'plain' || ammoCount(k, p) > 0) ? p : 'plain'; };
export const matCount = (k) => S.shelf.reduce((a, i) => a + (i.t === 'mat' && i.k === k ? i.n : 0), 0);
export function spend(cost) { for (const k in cost) if (matCount(k) < cost[k]) return false; for (const k in cost) { let n = cost[k]; for (const i of S.shelf) if (i.t === 'mat' && i.k === k && n > 0) { const q = Math.min(n, i.n); i.n -= q; n -= q; } } S.shelf = S.shelf.filter((i) => i.n > 0); return true; }
export function stow(list, it) { if (it.t === 'mat') { const e = list.find((o) => o.t === 'mat' && o.k === it.k); if (e) { e.n += it.n; return; } } list.push(it); }
export const countSpecial = (k) => S.shelf.filter((i) => i.t === 'special' && i.k === k).length;
export function takeSpecial(k) { const i = S.shelf.findIndex((o) => o.t === 'special' && o.k === k); if (i < 0) return false; S.shelf.splice(i, 1); return true; }

export const ROOMS = {
  thaw:  { name: 'Thaw room', cost: { timber: 4, copper: 2 }, text: 'Thaws six more pieces of salvage each night.' },
  bench: { name: 'Weapon bench', cost: { timber: 4, steel: 3 }, text: 'Strip, swap and tune weapons. Flux joins what should not be joined.' },
  ammo:  { name: 'Ammo bench', cost: { timber: 4, steel: 2 }, text: 'Make ammunition and payloads. Choose the mark you leave.' },
  rack:  { name: 'Rack room', cost: { timber: 6, steel: 2 }, text: 'Twenty more places on the shelves, and arrows waiting for you each morning.' },
  map:   { name: 'Map room', cost: { timber: 3, cloth: 4, glass: 2 }, text: 'Today’s ceilings and tunnels drawn on your map before you go down.' },
  bunk:  { name: 'Bunkhouse', cost: { timber: 8, cloth: 6 }, text: 'Somewhere for people who owe you to sleep. One of them sends you out with something useful each day.' },
};
export const hasRoom = (k) => Object.values(S.rooms).includes(k);
export const shelfMax = () => 30 + (hasRoom('rack') ? 20 : 0);
export const thawSlots = () => 4 + 6 * Object.values(S.rooms).filter((r) => r === 'thaw').length;
