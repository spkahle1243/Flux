// What gets built where. Styles are ways of building a facade; types are what a building is for.
// A type says how big it is, how tall, what roof it carries, which styles suit it, which quarters it belongs in,
// how its rooms are laid out (its family) and what was left in them (its trade).
// ground: which modules make the ground floor. U: [front upper floors, other upper floors]. wash: which limewash colours.
export const STYLES = {
  timber:    { label: 'jettied timber', jet: 0.38, ground: 'stone', U: [['u_timber', 'u_timberx', 'u_timberk', 'u_twin'], ['u_twin', 'u_timberx']], wash: [0, 1, 3, 4], lining: 'plaster' },
  limewash:  { label: 'limewashed timber', jet: 0.38, ground: 'stone', U: [['u_timberx', 'u_timber'], ['u_timberk', 'u_twin']], wash: [6, 0, 2], lining: 'plaster' },
  plaster:   { label: 'plastered', jet: 0, ground: 'stone', U: [['u_plaster', 'u_plaster1'], ['u_plaster1']], wash: [0, 2, 5, 6], lining: 'plaster' },
  ochre:     { label: 'ochre plaster', jet: 0, ground: 'stone', U: [['u_plaster', 'u_plaster1'], ['u_plaster1']], wash: [1, 3], lining: 'plaster' },
  stone:     { label: 'dressed stone', jet: 0, ground: 'stone', U: [['u_stone'], ['u_stone']], wash: [2, 5, 4], lining: 'ashlar', slate: 0.7 },
  crowstep:  { label: 'crow-stepped stone', jet: 0, ground: 'stone', U: [['u_stone'], ['u_plaster1', 'u_stone']], wash: [2, 4, 5], lining: 'ashlar', roof: 'crow', slate: 0.9 },
  keep:      { label: 'battlemented stone', jet: 0, ground: 'stone', U: [['u_stone'], ['u_stone']], wash: [5, 2], lining: 'ashlar', roof: 'flat' },
  plank:     { label: 'weatherboarded', jet: 0, ground: 'plank', U: [['u_plank'], ['u_plank']], wash: [0, 4, 5], lining: 'timber', slate: 0.15 },
  slatehung: { label: 'slate-hung', jet: 0, ground: 'stone', U: [['u_slate'], ['u_slate', 'u_plaster1']], wash: [2, 5, 0], lining: 'plaster', slate: 0.85 },
  gallery:   { label: 'galleried', jet: 0, ground: 'stone', U: [['u_gallery'], ['u_plaster1']], wash: [0, 1, 6], lining: 'plaster' },
  shopfront: { label: 'shop-fronted timber', jet: 0.38, ground: 'shop', U: [['u_timber', 'u_twin', 'u_oriel'], ['u_twin']], wash: [0, 1, 3, 6], lining: 'plaster' },
  fisher:    { label: 'boarded and slated', jet: 0, ground: 'plank', U: [['u_slate'], ['u_plank']], wash: [2, 5], lining: 'timber', slate: 0.8 },
};
// family: how the inside is laid out (cottage, long, house, hall, warehouse, market, tower, chapel)
// fn: the trade, which decides the furniture. w: weight in each quarter. main: wants a main street. enter: chance you can go in.
export const TYPES = {
  cottage:    { family: 'cottage', fn: 'cottage', b: [1, 2], deep: [1, 2], up: [0, 1], styles: ['plaster', 'limewash', 'plank', 'timber'], w: { west: 10, ice: 8, hill: 2, quay: 0 }, enter: 0.5 },
  longhouse:  { family: 'long', fn: 'longhouse', b: [3, 4], deep: [2, 2], up: [0, 0], styles: ['plank', 'plaster', 'stone'], w: { west: 4, ice: 2, hill: 0, quay: 0 }, enter: 0.7 },
  fishhut:    { family: 'cottage', fn: 'fish', b: [1, 2], deep: [1, 2], up: [0, 0], styles: ['plank', 'fisher'], w: { west: 3, ice: 1, quay: 2, hill: 0 }, enter: 0.5 },
  almshouse:  { family: 'long', fn: 'alms', b: [3, 4], deep: [2, 2], up: [0, 0], styles: ['plaster', 'limewash', 'stone'], w: { west: 1, hill: 1, ice: 0, quay: 0 }, enter: 0.8, max: 2 },
  townhouse:  { family: 'house', fn: 'home', b: [2, 3], deep: [2, 2], up: [1, 2], styles: ['timber', 'limewash', 'plaster', 'ochre', 'slatehung', 'gallery'], w: { hill: 10, quay: 4, west: 3, ice: 2 }, enter: 0.35 },
  rowhouse:   { family: 'house', fn: 'home', b: [1, 1], deep: [2, 2], up: [2, 3], styles: ['timber', 'plaster', 'ochre', 'slatehung'], w: { hill: 5, quay: 3, west: 1, ice: 0 }, enter: 0.35 },
  merchant:   { family: 'house', fn: 'counting', b: [3, 3], deep: [2, 3], up: [2, 2], styles: ['timber', 'crowstep', 'stone', 'ochre'], w: { hill: 3, quay: 3, west: 0, ice: 0 }, main: 1, enter: 0.6 },
  shop:       { family: 'house', fn: 'shop', b: [2, 2], deep: [2, 2], up: [1, 2], styles: ['shopfront'], w: { hill: 4, quay: 2, west: 1, ice: 0 }, main: 1, enter: 0.5 },
  bakery:     { family: 'house', fn: 'bakery', b: [2, 2], deep: [2, 2], up: [1, 1], styles: ['shopfront', 'plaster', 'stone'], w: { hill: 2, quay: 1, west: 1, ice: 0 }, enter: 0.6 },
  smithy:     { family: 'house', fn: 'smithy', b: [2, 3], deep: [2, 2], up: [0, 1], styles: ['stone', 'plank'], w: { hill: 1, quay: 1, west: 2, ice: 1 }, enter: 0.6 },
  cooper:     { family: 'house', fn: 'cooper', b: [2, 2], deep: [2, 2], up: [0, 1], styles: ['plank', 'timber'], w: { quay: 2, west: 2, hill: 0, ice: 0 }, enter: 0.6 },
  apothecary: { family: 'house', fn: 'apothecary', b: [2, 2], deep: [2, 2], up: [1, 2], styles: ['shopfront', 'ochre'], w: { hill: 1, quay: 0, west: 0, ice: 0 }, main: 1, enter: 0.6, max: 3 },
  chandler:   { family: 'house', fn: 'chandler', b: [2, 2], deep: [2, 2], up: [1, 1], styles: ['shopfront', 'limewash'], w: { hill: 1, quay: 1, west: 0, ice: 0 }, enter: 0.6, max: 4 },
  butcher:    { family: 'house', fn: 'butcher', b: [2, 2], deep: [2, 2], up: [1, 1], styles: ['shopfront', 'stone'], w: { hill: 1, quay: 1, west: 0, ice: 0 }, enter: 0.6, max: 3 },
  weaver:     { family: 'house', fn: 'weaver', b: [2, 3], deep: [2, 2], up: [1, 2], styles: ['timber', 'limewash', 'gallery'], w: { hill: 1, west: 1, quay: 0, ice: 0 }, enter: 0.6 },
  tannery:    { family: 'warehouse', fn: 'tannery', b: [3, 4], deep: [2, 3], up: [1, 1], styles: ['plank', 'stone'], w: { west: 1, quay: 1, hill: 0, ice: 0 }, enter: 0.7, max: 3 },
  brewery:    { family: 'warehouse', fn: 'brewery', b: [3, 4], deep: [3, 3], up: [1, 1], styles: ['stone', 'timber'], w: { quay: 1, hill: 1, west: 0, ice: 0 }, enter: 0.8, max: 3 },
  granary:    { family: 'warehouse', fn: 'granary', b: [3, 4], deep: [3, 3], up: [1, 1], styles: ['stone', 'plank'], w: { quay: 2, west: 1, hill: 0, ice: 0 }, enter: 0.7 },
  stable:     { family: 'warehouse', fn: 'stable', b: [3, 4], deep: [2, 3], up: [1, 1], styles: ['plank', 'stone'], w: { west: 2, hill: 1, quay: 0, ice: 1 }, enter: 0.7 },
  warehouse:  { family: 'warehouse', fn: 'warehouse', b: [4, 6], deep: [3, 3], up: [1, 1], styles: ['stone', 'crowstep'], w: { quay: 8, hill: 0, west: 0, ice: 0 }, enter: 0.8 },
  icehouse:   { family: 'warehouse', fn: 'ice', b: [3, 3], deep: [3, 3], up: [1, 1], styles: ['plank', 'stone'], w: { quay: 1, ice: 2, west: 0, hill: 0 }, enter: 0.7, max: 3 },
  inn:        { family: 'hall', fn: 'inn', b: [4, 5], deep: [3, 3], up: [1, 2], styles: ['timber', 'limewash', 'gallery'], w: { hill: 2, quay: 1, west: 0, ice: 0 }, main: 1, enter: 1 },
  tavern:     { family: 'hall', fn: 'tavern', b: [3, 3], deep: [3, 3], up: [1, 1], styles: ['timber', 'plaster', 'plank'], w: { quay: 2, hill: 1, west: 1, ice: 0 }, enter: 1 },
  guildhall:  { family: 'hall', fn: 'guild', b: [4, 5], deep: [3, 3], up: [1, 2], styles: ['stone', 'crowstep', 'timber'], w: { hill: 2, quay: 1, west: 0, ice: 0 }, main: 1, enter: 1, max: 4 },
  bathhouse:  { family: 'hall', fn: 'bath', b: [3, 4], deep: [3, 3], up: [0, 1], styles: ['stone', 'plaster'], w: { hill: 1, quay: 0, west: 0, ice: 0 }, enter: 1, max: 1 },
  library:    { family: 'hall', fn: 'library', b: [3, 4], deep: [3, 3], up: [1, 2], styles: ['stone', 'crowstep'], w: { hill: 1, quay: 0, west: 0, ice: 0 }, enter: 1, max: 1 },
  barracks:   { family: 'hall', fn: 'barracks', b: [4, 4], deep: [3, 3], up: [1, 1], styles: ['stone', 'keep'], w: { hill: 1, quay: 1, west: 0, ice: 0 }, enter: 1, max: 2 },
  market:     { family: 'market', fn: 'market', b: [3, 3], deep: [2, 2], up: [1, 1], styles: ['timber', 'limewash'], w: {}, enter: 1, max: 1 },
  chapel:     { family: 'chapel', fn: 'chapel', b: [2, 2], deep: [3, 4], up: [1, 1], styles: ['stone', 'crowstep'], w: { hill: 1, west: 1, quay: 0, ice: 0 }, enter: 1, max: 3 },
  towerhouse: { family: 'tower', fn: 'tower', b: [2, 2], deep: [2, 2], up: [3, 4], styles: ['stone', 'crowstep'], w: { hill: 2, quay: 1, west: 0, ice: 0 }, enter: 1, max: 8 },
  watchtower: { family: 'tower', fn: 'watch', b: [2, 2], deep: [2, 2], up: [4, 5], styles: ['keep'], w: { hill: 1, quay: 1, west: 1, ice: 1 }, enter: 1, max: 5 },
};
// what each trade leaves in its rooms
export const TRADES = {
  bakery: ['oven', 'counter', 'table', 'sacks', 'sacks', 'shelf', 'barrel'], cooper: ['barrel', 'barrel', 'barrel', 'rack', 'table', 'crates', 'barrel'], apothecary: ['shelf', 'shelf', 'counter', 'table', 'chest', 'cauldron', 'cupboard'],
  chandler: ['rack', 'shelf', 'counter', 'cauldron', 'barrel', 'chest'], butcher: ['rack', 'table', 'counter', 'barrel', 'cauldron', 'rack'], tannery: ['cauldron', 'cauldron', 'barrel', 'rack', 'rack', 'table', 'sacks', 'barrel'],
  brewery: ['barrel', 'barrel', 'barrel', 'barrel', 'cauldron', 'cauldron', 'sacks', 'barrel', 'rack'], granary: ['sacks', 'sacks', 'sacks', 'sacks', 'sacks', 'barrel', 'sacks', 'crates'], stable: ['rack', 'sacks', 'barrel', 'cart', 'chest', 'sacks'],
  ice: ['crates', 'crates', 'barrel', 'sacks', 'rack', 'crates'], tavern: ['counter', 'barrel', 'barrel', 'longtable', 'table', 'stool', 'hearth', 'stool', 'stool'], bath: ['cauldron', 'cauldron', 'bench', 'bench', 'shelf', 'chest', 'bench'],
  library: ['shelf', 'shelf', 'shelf', 'shelf', 'table', 'longtable', 'chest', 'stool', 'shelf'], barracks: ['bedstead', 'bedstead', 'bedstead', 'bedstead', 'bedstead', 'bedstead', 'chest', 'chest', 'rack', 'table'],
  counting: ['counter', 'table', 'chest', 'chest', 'shelf', 'cupboard', 'stool'], alms: ['bedstead', 'chest', 'stool'], fish: ['barrel', 'rack', 'table', 'sacks', 'chest', 'barrel'], longhouse: ['hearth', 'table', 'stool', 'stool', 'bedstead', 'chest'],
  byre: ['rack', 'sacks', 'sacks', 'barrel', 'cart'], watch: ['rack', 'table', 'chest', 'bedstead', 'barrel'],
};
export function pickType(r, ward, ctx, count) { // ctx: { main, market }
  if (ctx.market && r() < 0.55) { if (!(count.market >= 1) && r() < 0.35) return 'market'; return r() < 0.5 ? 'inn' : r() < 0.6 ? 'guildhall' : 'tavern'; }
  let tot = 0; const opts = [];
  for (const [k, t] of Object.entries(TYPES)) { let w = t.w[ward] || 0; if (!w) continue; if (t.max && (count[k] || 0) >= t.max) continue; if (t.main && !ctx.main) w *= 0.25; opts.push([k, w]); tot += w; }
  let q = r() * tot; for (const [k, w] of opts) { q -= w; if (q <= 0) return k; } return opts.length ? opts[opts.length - 1][0] : 'cottage';
}
export function shape(r, name, ward) {
  const T = TYPES[name], rr = (a) => a[0] + Math.floor(r() * (a[1] - a[0] + 1)), ok = T.styles.filter((s) => !(ward === 'ice' && (s === 'gallery' || s === 'shopfront'))), style = (ok.length ? ok : T.styles)[Math.floor(r() * (ok.length || T.styles.length))];
  return { type: name, family: T.family, fn: T.fn, b: rr(T.b), deep: rr(T.deep), up: rr(T.up), style, enterP: T.enter };
}
