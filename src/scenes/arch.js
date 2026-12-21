// What gets built where. Styles are ways of building a facade; types are what a building is for. Everything is desert building now:
// thick walls, flat roofs behind parapets, carved panels, canvas pavilions on the roofs.
// A type says how big it is, how tall, what roof it carries, which styles suit it, which quarters it belongs in,
// how its rooms are laid out (its family) and what was left in them (its trade).
export const STYLES = {
  // w: the wall's material ('' clay plaster, '_a' sandstone, '_m' mud brick). U: upper bays [front, other sides], chosen bay by bay.
  // par: the parapet round the flat roof. canopy: how often a pavilion stands on the roof. wash: plaster colours (WASH in townscene).
  carved:      { label: 'carved sandstone', w: '_a', ground: 'sand', U: [['u_spanel', 'u_swin', 'u_spanel', 'u_splain'], ['u_splain', 'u_swin', 'u_splain']], par: ['r_sparband', 'r_spar'], wash: [0, 4], lining: 'ashlar', canopy: 0.55 },
  rosestone:   { label: 'rose sandstone', w: '_a', ground: 'sand', U: [['u_swin', 'u_splain', 'u_spanel', 'u_stwin'], ['u_splain', 'u_swin']], par: ['r_sparstep'], wash: [2, 3], lining: 'ashlar', canopy: 0.35 },
  clay:        { label: 'clay plaster', w: '', ground: 'sand', U: [['u_swin', 'u_splain', 'u_stwin'], ['u_splain', 'u_splain', 'u_swin']], par: ['r_spar'], wash: [0, 1, 5], lining: 'plaster', canopy: 0.4 },
  painted:     { label: 'painted plaster', w: '', ground: 'sand', U: [['u_swinb', 'u_spanel', 'u_splain'], ['u_splain', 'u_swinb']], par: ['r_sparband'], wash: [0, 2, 4], lining: 'plaster', canopy: 0.5 },
  screened:    { label: 'screened balconies', w: '', ground: 'sand', U: [['u_sbox', 'u_splain', 'u_swin', 'u_sbox'], ['u_splain', 'u_swin']], par: ['r_spar', 'r_sparstep'], wash: [1, 2, 6], lining: 'plaster', canopy: 0.45 },
  ochre:       { label: 'ochre plaster', w: '', ground: 'sand', U: [['u_stwin', 'u_splain', 'u_swinb'], ['u_splain', 'u_swin', 'u_splain']], par: ['r_sparstep'], wash: [1, 3], lining: 'plaster', canopy: 0.3 },
  whitewashed: { label: 'limewashed', w: '', ground: 'sand', U: [['u_swin', 'u_splain', 'u_sbox'], ['u_splain', 'u_splain', 'u_swin']], par: ['r_spar'], wash: [6, 4], lining: 'plaster', canopy: 0.5 },
  mudbrick:    { label: 'mud brick, spired', w: '_m', ground: 'sand', U: [['u_swin', 'u_splain', 'u_stwin'], ['u_splain', 'u_splain', 'u_swin']], par: ['r_sparspike'], wash: [5], lining: 'plaster', canopy: 0.15 },
  beamed:      { label: 'mud brick', w: '_m', ground: 'sand', U: [['u_stwin', 'u_sbox', 'u_splain'], ['u_splain', 'u_swin']], par: ['r_spar', 'r_sparstep'], wash: [5, 3], lining: 'plaster', canopy: 0.3 },
  arcaded:     { label: 'arcaded', w: '', ground: 'arcade', U: [['u_swin', 'u_stwin', 'u_swinb'], ['u_splain', 'u_swin']], par: ['r_sparband', 'r_spar'], wash: [0, 4, 6], lining: 'plaster', canopy: 0.6 },
  shopfront:   { label: 'shop-fronted', w: '', ground: 'shop', U: [['u_swinb', 'u_sbox', 'u_splain'], ['u_splain', 'u_swin']], par: ['r_spar'], wash: [0, 1, 2, 3], lining: 'plaster', canopy: 0.4 },
  fortified:   { label: 'battlemented sandstone', w: '_a', ground: 'sand', U: [['u_spanel', 'u_splain', 'u_swin'], ['u_splain', 'u_spanel', 'u_splain']], par: ['r_sparstep'], wash: [2, 4], lining: 'ashlar', canopy: 0.7 },
};
// family: how the inside is laid out (cottage, long, house, hall, warehouse, market, tower, chapel)
// fn: the trade, which decides the furniture. w: weight in each quarter. main: wants a main street. enter: chance you can go in.
export const TYPES = {
  cottage:    { family: 'cottage', fn: 'cottage', b: [1, 2], deep: [1, 2], up: [0, 1], styles: ['clay', 'ochre', 'whitewashed', 'painted', 'mudbrick'], w: { west: 10, dunes: 8, hill: 2, quay: 0 }, enter: 0.5 },
  longhouse:  { family: 'long', fn: 'longhouse', b: [3, 4], deep: [2, 2], up: [0, 0], styles: ['clay', 'beamed', 'ochre'], w: { west: 4, dunes: 2, hill: 0, quay: 0 }, enter: 0.7 },
  fishhut:    { family: 'cottage', fn: 'fish', b: [1, 2], deep: [1, 2], up: [0, 0], styles: ['clay', 'mudbrick', 'whitewashed'], w: { west: 3, dunes: 1, quay: 2, hill: 0 }, enter: 0.5 },
  almshouse:  { family: 'long', fn: 'alms', b: [3, 4], deep: [2, 2], up: [0, 0], styles: ['clay', 'whitewashed', 'ochre'], w: { west: 1, hill: 1, dunes: 0, quay: 0 }, enter: 0.8, max: 2 },
  townhouse:  { family: 'house', fn: 'home', b: [2, 3], deep: [2, 2], up: [1, 2], styles: ['clay', 'painted', 'screened', 'ochre', 'whitewashed', 'carved', 'painted', 'screened'], w: { hill: 10, quay: 4, west: 3, dunes: 2 }, enter: 0.35 },
  rowhouse:   { family: 'house', fn: 'home', b: [1, 1], deep: [2, 2], up: [2, 3], styles: ['clay', 'painted', 'screened', 'ochre', 'whitewashed'], w: { hill: 5, quay: 3, west: 1, dunes: 0 }, enter: 0.35 },
  merchant:   { family: 'house', fn: 'counting', b: [3, 3], deep: [2, 3], up: [2, 2], styles: ['carved', 'rosestone', 'screened', 'painted'], w: { hill: 3, quay: 3, west: 0, dunes: 0 }, main: 1, enter: 0.6 },
  shop:       { family: 'house', fn: 'shop', b: [2, 2], deep: [2, 2], up: [1, 2], styles: ['shopfront'], w: { hill: 4, quay: 2, west: 1, dunes: 0 }, main: 1, enter: 0.5 },
  bakery:     { family: 'house', fn: 'bakery', b: [2, 2], deep: [2, 2], up: [1, 1], styles: ['shopfront', 'clay', 'ochre'], w: { hill: 2, quay: 1, west: 1, dunes: 0 }, enter: 0.6 },
  smithy:     { family: 'house', fn: 'smithy', b: [2, 3], deep: [2, 2], up: [0, 1], styles: ['beamed', 'rosestone', 'clay'], w: { hill: 1, quay: 1, west: 2, dunes: 1 }, enter: 0.6 },
  cooper:     { family: 'house', fn: 'cooper', b: [2, 2], deep: [2, 2], up: [0, 1], styles: ['clay', 'beamed'], w: { quay: 2, west: 2, hill: 0, dunes: 0 }, enter: 0.6 },
  apothecary: { family: 'house', fn: 'apothecary', b: [2, 2], deep: [2, 2], up: [1, 2], styles: ['shopfront', 'painted'], w: { hill: 1, quay: 0, west: 0, dunes: 0 }, main: 1, enter: 0.6, max: 3 },
  chandler:   { family: 'house', fn: 'chandler', b: [2, 2], deep: [2, 2], up: [1, 1], styles: ['shopfront', 'whitewashed'], w: { hill: 1, quay: 1, west: 0, dunes: 0 }, enter: 0.6, max: 4 },
  butcher:    { family: 'house', fn: 'butcher', b: [2, 2], deep: [2, 2], up: [1, 1], styles: ['shopfront', 'clay'], w: { hill: 1, quay: 1, west: 0, dunes: 0 }, enter: 0.6, max: 3 },
  weaver:     { family: 'house', fn: 'weaver', b: [2, 3], deep: [2, 2], up: [1, 2], styles: ['screened', 'painted', 'clay'], w: { hill: 1, west: 1, quay: 0, dunes: 0 }, enter: 0.6 },
  tannery:    { family: 'warehouse', fn: 'tannery', b: [3, 4], deep: [2, 3], up: [1, 1], styles: ['mudbrick', 'clay'], w: { west: 1, quay: 1, hill: 0, dunes: 0 }, enter: 0.7, max: 3 },
  brewery:    { family: 'warehouse', fn: 'brewery', b: [3, 4], deep: [3, 3], up: [1, 1], styles: ['rosestone', 'mudbrick'], w: { quay: 1, hill: 1, west: 0, dunes: 0 }, enter: 0.8, max: 3 },
  granary:    { family: 'warehouse', fn: 'granary', b: [3, 4], deep: [3, 3], up: [1, 1], styles: ['beamed', 'rosestone', 'clay'], w: { quay: 2, west: 1, hill: 0, dunes: 0 }, enter: 0.7 },
  stable:     { family: 'warehouse', fn: 'stable', b: [3, 4], deep: [2, 3], up: [1, 1], styles: ['clay', 'mudbrick', 'ochre'], w: { west: 2, hill: 1, quay: 0, dunes: 1 }, enter: 0.7 },
  warehouse:  { family: 'warehouse', fn: 'warehouse', b: [4, 6], deep: [3, 3], up: [1, 1], styles: ['carved', 'rosestone', 'beamed'], w: { quay: 8, hill: 0, west: 0, dunes: 0 }, enter: 0.8 },
  cistern:    { family: 'warehouse', fn: 'cistern', b: [3, 3], deep: [3, 3], up: [1, 1], styles: ['carved', 'rosestone'], w: { quay: 1, dunes: 2, west: 0, hill: 0 }, enter: 0.7, max: 3 },
  inn:        { family: 'hall', fn: 'inn', b: [4, 5], deep: [3, 3], up: [1, 2], styles: ['screened', 'painted', 'arcaded'], w: { hill: 2, quay: 1, west: 0, dunes: 0 }, main: 1, enter: 1 },
  tavern:     { family: 'hall', fn: 'tavern', b: [3, 3], deep: [3, 3], up: [1, 1], styles: ['clay', 'painted', 'arcaded'], w: { quay: 2, hill: 1, west: 1, dunes: 0 }, enter: 1 },
  guildhall:  { family: 'hall', fn: 'guild', b: [4, 5], deep: [3, 3], up: [1, 2], styles: ['carved', 'rosestone', 'arcaded'], w: { hill: 2, quay: 1, west: 0, dunes: 0 }, main: 1, enter: 1, max: 4 },
  bathhouse:  { family: 'hall', fn: 'bath', b: [3, 4], deep: [3, 3], up: [0, 1], styles: ['carved', 'whitewashed'], w: { hill: 1, quay: 0, west: 0, dunes: 0 }, enter: 1, max: 1 },
  library:    { family: 'hall', fn: 'library', b: [3, 4], deep: [3, 3], up: [1, 2], styles: ['carved', 'rosestone'], w: { hill: 1, quay: 0, west: 0, dunes: 0 }, enter: 1, max: 1 },
  barracks:   { family: 'hall', fn: 'barracks', b: [4, 4], deep: [3, 3], up: [1, 1], styles: ['fortified', 'rosestone'], w: { hill: 1, quay: 1, west: 0, dunes: 0 }, enter: 1, max: 2 },
  market:     { family: 'market', fn: 'market', b: [3, 3], deep: [2, 2], up: [1, 1], styles: ['arcaded'], w: {}, enter: 1, max: 1 },
  shrine:     { family: 'chapel', fn: 'chapel', b: [2, 2], deep: [3, 4], up: [1, 1], styles: ['carved', 'whitewashed'], w: { hill: 1, west: 1, quay: 0, dunes: 0 }, enter: 1, max: 3 },
  towerhouse: { family: 'tower', fn: 'tower', b: [2, 2], deep: [2, 2], up: [3, 4], styles: ['fortified', 'carved', 'painted'], w: { hill: 2, quay: 1, west: 0, dunes: 0 }, enter: 1, max: 8 },
  watchtower: { family: 'tower', fn: 'watch', b: [2, 2], deep: [2, 2], up: [4, 5], styles: ['fortified'], w: { hill: 1, quay: 1, west: 1, dunes: 1 }, enter: 1, max: 5 },
};
// what each trade leaves in its rooms
export const TRADES = {
  bakery: ['oven', 'counter', 'table', 'sacks', 'sacks', 'shelf', 'barrel'], cooper: ['barrel', 'barrel', 'barrel', 'rack', 'table', 'crates', 'barrel'], apothecary: ['shelf', 'shelf', 'counter', 'table', 'chest', 'cauldron', 'cupboard'],
  chandler: ['rack', 'shelf', 'counter', 'cauldron', 'barrel', 'chest'], butcher: ['rack', 'table', 'counter', 'barrel', 'cauldron', 'rack'], tannery: ['cauldron', 'cauldron', 'barrel', 'rack', 'rack', 'table', 'sacks', 'barrel'],
  brewery: ['barrel', 'barrel', 'barrel', 'barrel', 'cauldron', 'cauldron', 'sacks', 'barrel', 'rack'], granary: ['sacks', 'sacks', 'sacks', 'sacks', 'sacks', 'barrel', 'sacks', 'crates'], stable: ['rack', 'sacks', 'barrel', 'cart', 'chest', 'sacks'],
  cistern: ['barrel', 'barrel', 'sacks', 'crates', 'barrel', 'rack'], tavern: ['counter', 'barrel', 'barrel', 'longtable', 'table', 'stool', 'hearth', 'stool', 'stool'], bath: ['cauldron', 'cauldron', 'bench', 'bench', 'shelf', 'chest', 'bench'],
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
  const T = TYPES[name], rr = (a) => a[0] + Math.floor(r() * (a[1] - a[0] + 1)), ok = T.styles.filter((s) => !(ward === 'dunes' && (s === 'arcaded' || s === 'shopfront'))), style = (ok.length ? ok : T.styles)[Math.floor(r() * (ok.length || T.styles.length))];
  return { type: name, family: T.family, fn: T.fn, b: rr(T.b), deep: rr(T.deep), up: rr(T.up), style, enterP: T.enter };
}
