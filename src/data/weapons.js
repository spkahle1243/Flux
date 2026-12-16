// Eight families of ranged weapons, built from five parts each.
// A frame sets the family. The other four parts change how it behaves, and each takes something away.
export const FRAMES = {
  knives:  { name: 'Throwing knives', fam: 'Thrown', ammo: 'knife', dmg: 46, speed: 27, grav: 9, loud: 0.02, draw: 0.28, reload: 0.35, mag: 1, spread: 0.6, wt: 1, rec: 0.95, acts: ['hand'], blurb: 'Instant and silent. Short range, and you walk over to get them back.' },
  sling:   { name: 'Staff sling', fam: 'Slings', ammo: 'stone', dmg: 24, speed: 24, grav: 13, loud: 0.05, draw: 0.5, reload: 0.5, mag: 1, spread: 1.2, wt: 1.5, rec: 0.6, acts: ['hand'], blurb: 'Stones are everywhere. Lobs bells, pitch and smoke over walls.' },
  bow:     { name: 'Bow', fam: 'Bows', ammo: 'shaft', dmg: 74, speed: 50, grav: 8, loud: 0.03, draw: 0.85, reload: 0.4, mag: 1, spread: 0.35, wt: 2, rec: 0.8, acts: ['hand'], blurb: 'Hold to draw. A full draw hits hard and makes almost no sound.' },
  xbow:    { name: 'Crossbow', fam: 'Crossbows', ammo: 'shaft', dmg: 86, speed: 62, grav: 5, loud: 0.09, draw: 0, reload: 2.5, mag: 1, spread: 0.3, wt: 4, rec: 0.7, acts: ['single', 'lever', 'repeating'], blurb: 'Stays loaded, so the first shot is instant. The second is not.' },
  air:     { name: 'Air rifle', fam: 'Air guns', ammo: 'pellet', dmg: 31, speed: 96, grav: 2, loud: 0.12, draw: 0, reload: 2.1, mag: 8, rate: 0.28, spread: 0.5, wt: 3.5, rec: 0, pressure: true, acts: ['single', 'lever', 'repeating'], blurb: 'Quick, and safe under a bad ceiling. Pressure drops with every shot.' },
  line:    { name: 'Harpoon gun', fam: 'Line and harpoon guns', ammo: 'harpoon', dmg: 66, speed: 42, grav: 4, loud: 0.24, draw: 0, reload: 2.2, mag: 1, spread: 0.3, wt: 4.5, rec: 0.9, reel: true, acts: ['single', 'lever'], blurb: 'Hits a wall: it pulls you there. Hits a person: it pulls them here.' },
  pistol:  { name: 'Powder pistol', fam: 'Powder and steam', ammo: 'charge', dmg: 118, speed: 170, grav: 1, loud: 0.95, draw: 0, reload: 2.6, mag: 1, spread: 1.1, wt: 2, rec: 0, smoke: true, acts: ['single', 'lever'], blurb: 'Wins the fight. The ceiling hears it too.' },
  scatter: { name: 'Scattergun', fam: 'Powder and steam', ammo: 'charge', dmg: 21, pellets: 8, speed: 120, grav: 3, loud: 1.0, draw: 0, reload: 3, mag: 2, rate: 0.35, spread: 5.5, wt: 4.5, rec: 0, smoke: true, acts: ['single', 'lever'], blurb: 'Two barrels. Nobody argues twice.' },
  steam:   { name: 'Steam cannon', fam: 'Powder and steam', ammo: 'charge', dmg: 60, pellets: 1, speed: 30, grav: 1, loud: 1.25, draw: 0.35, reload: 3.6, mag: 1, spread: 0.5, wt: 8, rec: 0, steam: true, acts: ['single'], blurb: 'Melts a way through ice and rubble. Not subtle.' },
  fork:    { name: 'Tuning fork', fam: 'Relics', ammo: null, dmg: 0, speed: 80, grav: 0, loud: 0.02, draw: 0.6, reload: 1.2, mag: 3, charges: true, spread: 0, wt: 2, rec: 0, relic: true, acts: ['hand'], blurb: 'Aim at a ceiling. It remembers it wants to fall. Three charges a day.' },
  // Hybrids: built at the bench with a jar of flux.
  storm:   { name: 'Storm bow', fam: 'Bows', hybrid: true, ammo: 'shaft', dmg: 52, speed: 50, grav: 8, loud: 0.05, draw: 0.22, reload: 1.5, mag: 3, rate: 0.16, spread: 0.7, wt: 3, rec: 0.8, acts: ['repeating'], blurb: 'Three arrows before the string needs setting again.' },
  silent:  { name: 'Silent harpoon', fam: 'Line and harpoon guns', hybrid: true, ammo: 'harpoon', dmg: 72, speed: 48, grav: 3, loud: 0.03, draw: 0, reload: 2.0, mag: 1, spread: 0.2, wt: 5, rec: 0.95, reel: true, acts: ['single', 'lever'], blurb: 'Pins a guard’s coat to the wall without a sound.' },
  whisper: { name: 'Long whisper', fam: 'Air guns', hybrid: true, ammo: 'pellet', dmg: 104, speed: 150, grav: 1, loud: 0.1, draw: 0, reload: 1.9, mag: 1, spread: 0.08, wt: 5, rec: 0, acts: ['single', 'lever'], blurb: 'Reaches as far as a powder rifle. One shot per pump.' },
};
export const HYBRIDS = [
  { to: 'storm', from: 'bow', act: 'repeating', text: 'Bow limbs and a repeating action' },
  { to: 'silent', from: 'line', frame: 'air', text: 'An air tank on a line reel' },
  { to: 'whisper', from: 'air', act: 'single', sight: 'spyglass', text: 'A rifled barrel on an air tank, under a spyglass' },
];
export const ACTIONS = {
  hand:      { name: 'Hand-drawn', plus: 'Nothing to jam', minus: 'You are the spring' },
  single:    { name: 'Single shot', dmg: 1.12, plus: 'Damage +12%', minus: 'One at a time' },
  lever:     { name: 'Lever', reload: 0.68, dmg: 0.94, loud: 1.1, plus: 'Reload 32% faster', minus: 'Damage −6%, a little louder' },
  repeating: { name: 'Repeating', reload: 0.8, mag: 2, dmg: 0.72, wt: 1, plus: 'Holds more', minus: 'Damage −28%, +1 kg' },
};
export const GRIPS = {
  plain:   { name: 'Plain grip', sway: 1, plus: 'Honest', minus: 'Nothing special' },
  bone:    { name: 'Bone grip', sway: 0.78, reload: 1.06, plus: 'Steadier by 22%', minus: 'Slower to load' },
  stock:   { name: 'Full stock', sway: 0.5, wt: 1.2, swap: 1.5, plus: 'Steadier by 50%', minus: '+1.2 kg, slow to raise' },
  folding: { name: 'Folding stock', sway: 0.85, swap: 0.5, wt: -0.4, dmg: 0.96, plus: 'Raises twice as fast', minus: 'Damage −4%' },
};
export const SIGHTS = {
  eye:      { name: 'Bare eye', zoom: 1.25, plus: 'See everything', minus: 'No help at range' },
  peep:     { name: 'Peep sight', zoom: 1.8, spread: 0.75, plus: 'Tighter at range', minus: 'Narrower view' },
  spyglass: { name: 'Spyglass', zoom: 3.4, spread: 0.6, sway: 1.35, plus: 'Sees across the city', minus: 'Every breath shows' },
};
export const FITTINGS = {
  none:    { name: 'Nothing fitted', plus: 'Light', minus: 'No trick' },
  muffler: { name: 'Muffler', loud: 0.42, dmg: 0.9, plus: 'Noise −58%', minus: 'Damage −10%' },
  lantern: { name: 'Lantern', light: true, plus: 'Lights where you aim', minus: 'They can see it too' },
  reel:    { name: 'Spare line', pull: 1.4, wt: 0.5, plus: 'Harpoons pull 40% faster', minus: '+0.5 kg' },
  blade:   { name: 'Blade', melee: 62, wt: 0.4, plus: 'A bad surprise up close', minus: '+0.4 kg' },
};
export const SLOTS = { action: ACTIONS, grip: GRIPS, sight: SIGHTS, fitting: FITTINGS };
export const SLOT_NAMES = { frame: 'Frame', action: 'Action', grip: 'Grip', sight: 'Sight', fitting: 'Fitting' };

// Payloads fit several families, so one recipe improves more than one weapon.
export const PAYLOADS = {
  plain:    { name: 'Plain', fits: ['shaft', 'pellet', 'harpoon', 'charge', 'stone', 'knife'] },
  piercing: { name: 'Piercing', fits: ['shaft', 'harpoon'], col: 0x9fb4c4, fight: 'Goes through shields and armor', peace: 'Pins a door shut', cost: { steel: 1 }, makes: 4 },
  salt:     { name: 'Salt', fits: ['pellet', 'charge'], col: 0xffffff, fight: 'Puts people down without killing them', peace: 'Leaves someone to talk to', cost: { salt: 1 }, makes: 8 },
  bell:     { name: 'Bell', fits: ['shaft', 'stone'], col: 0xe0b34a, fight: 'Draws guards, or drops weeping ice on them', peace: 'Tests whether a ceiling is safe', cost: { copper: 1 }, makes: 3 },
  pitch:    { name: 'Pitch', fits: ['shaft', 'stone'], col: 0xff7a2a, fight: 'Burns, and weakens the ice above', peace: 'Lights a brazier, melts rubble', cost: { pitch: 1 }, makes: 3 },
  smoke:    { name: 'Smoke', fits: ['stone'], col: 0xb7c0c9, fight: 'Nobody can see through it', peace: 'A door out of a bad conversation', cost: { pitch: 1, salt: 1 }, makes: 3 },
  line:     { name: 'Line', fits: ['shaft'], col: 0xd9c9a0, fight: 'Trips whoever it hits', peace: 'Hangs a rope you can climb', cost: { cloth: 1 }, makes: 2 },
  brace:    { name: 'Brace', fits: ['shaft', 'harpoon'], col: 0x7bd0a0, fight: 'Almost useless', peace: 'Holds a cracked ceiling up for three minutes', cost: { timber: 1 }, makes: 2 },
};
export const AMMO = {
  shaft:   { name: 'Arrows and bolts', one: 'arrow', many: 'arrows', cost: { timber: 1 }, makes: 8, wt: 0.06 },
  pellet:  { name: 'Pellets', one: 'pellet', many: 'pellets', cost: { steel: 1 }, makes: 24, wt: 0.02 },
  harpoon: { name: 'Harpoons', one: 'harpoon', many: 'harpoons', cost: { steel: 1, cloth: 1 }, makes: 2, wt: 0.5 },
  charge:  { name: 'Powder charges', one: 'charge', many: 'charges', cost: { powder: 1 }, makes: 5, wt: 0.1 },
  knife:   { name: 'Knives', one: 'knife', many: 'knives', cost: { steel: 1 }, makes: 2, wt: 0.2 },
  stone:   { name: 'Stones', one: 'stone', many: 'stones', free: true, wt: 0 },
};
export const MAKERS = [
  ['Tolly of the Firn', 'E. Harrow', 'Camp Forge'],
  ['Corrow', 'Vane & Daughter', 'Lamp Street', 'Osk and Son'],
  ['Pump House', 'The Ninth Keeper', 'No mark, only an eye'],
];

let uid = 1;
export const setUid = (n) => { uid = n; };
export const nextUid = () => uid++;
export const getUid = () => uid;
export function makeWeapon(frame, o = {}) {
  return { uid: nextUid(), frame, action: o.action || FRAMES[frame].acts[0], grip: o.grip || 'plain', sight: o.sight || 'eye', fitting: o.fitting || 'none', tier: o.tier || 1, maker: o.maker || 'Camp Forge', tune: o.tune || 0, loaded: o.loaded ?? null, trips: 0, notches: [], name: o.name || '' };
}
// Adds the five parts up into the numbers the game uses.
export function stats(w) {
  const F = FRAMES[w.frame], s = { ...F, zoom: 1.25, sway: 1, swap: 1, pull: 1, melee: 22 };
  for (const p of [ACTIONS[w.action], GRIPS[w.grip], SIGHTS[w.sight], FITTINGS[w.fitting]]) {
    if (!p) continue;
    for (const k of ['dmg', 'reload', 'sway', 'spread', 'loud', 'swap', 'pull']) if (p[k] !== undefined) s[k] *= p[k];
    if (p.zoom) s.zoom = p.zoom; if (p.wt) s.wt += p.wt; if (p.melee) s.melee = p.melee; if (p.light) s.light = true;
    if (p.mag && F.mag) s.mag = F.hybrid ? F.mag : Math.round(F.mag * p.mag);
  }
  const t = 1 + (w.tier - 1) * 0.09; s.dmg *= t;
  // Tuning: heavier hits harder and tires you. Lighter is the other way round.
  s.dmg *= 1 + 0.14 * w.tune; s.speed *= 1 + 0.08 * w.tune; s.sway *= 1 + 0.25 * w.tune; s.reload *= 1 + 0.12 * w.tune; s.draw *= 1 + 0.18 * w.tune;
  s.wt = Math.max(0.5, s.wt);
  return s;
}
export const weaponName = (w) => w.name || FRAMES[w.frame].name;
