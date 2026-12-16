// The crews. Nobody knows something just because it happened: somebody has to see it,
// find the evidence or be told. This file has no graphics in it and is covered by tests.
import { rng, clamp } from '../core/math.js';

export const RANKS = ['Hand', 'Mate', 'Warden', 'Master'];
const QUOTA = [4, 2, 1, 1];
export const CREWS = {
  toll: { key: 'toll', name: 'The Tollmen', one: 'Tollman', col: 0xd6982b, dark: 0x4a3620, exit: '%0', about: 'Wide hats, ochre coats. They hold the east lift and charge for it.' },
  pie:  { key: 'pie', name: 'The Magpies', one: 'Magpie', col: 0xe8edf2, dark: 0x243049, exit: '%1', about: 'Black hoods, white scarves. They hold the High Street lift and say they found it first.' },
};
export const other = (c) => (c === 'toll' ? 'pie' : 'toll');
const FIRST = 'Nan Wick Sorrel Dag Pell Ivo Marrit Tam Osk Bryn Etta Corm Lusk Jory Hild Fenn Quill Ros Sten Agna Cley Una Merle Gil Tove Anselm Petra Rafe'.split(' ');
const LAST = 'Pike Thole Marsh Sedge Rook Brack Lorne Skell Tarn Weir Oake Fallow Grist Penn Harl Moss Stroud Vetch'.split(' ');
export const TRAITS = {
  proud: 'would rather be shot than pitied', nervous: 'talks when frightened', greedy: 'counts other people’s bags', cautious: 'always knows the way out',
  kind: 'shares food', loyal: 'never forgets who was there', bold: 'goes first', sly: 'knows more than they say',
};
const TK = Object.keys(TRAITS);
let nid = 1;
export function makePerson(r, crew, rank, extra = {}) {
  const trait = r.pick(TK);
  return { id: 'n' + (nid++), name: r.pick(FIRST) + ' ' + r.pick(LAST), crew, rank, trait, record: rank * 4 + r.int(0, 3), nerve: r.int(1, 5) + (trait === 'bold' ? 2 : 0) - (trait === 'nervous' ? 2 : 0),
    alive: true, mem: [], friend: null, stolen: null, look: r.int(0, 1e6), since: 0, ...extra };
}
export function makeCrews(seed) {
  const r = rng(seed * 31 + 7), people = []; nid = 1;
  const used = new Set();
  for (const crew of ['toll', 'pie']) QUOTA.forEach((n, rank) => { for (let i = 0; i < n; i++) { let p; do p = makePerson(r, crew, rank); while (used.has(p.name.split(' ')[0])); used.add(p.name.split(' ')[0]); people.push(p); } });
  // The concept’s own troublemaker starts as a nervous Hand.
  const hob = people.find((p) => p.crew === 'toll' && p.rank === 0); Object.assign(hob, { name: 'Hob Carrow', trait: 'nervous', nerve: 1, record: 1 });
  for (const p of people) { const mates = people.filter((q) => q.crew === p.crew && q !== p); p.friend = r.pick(mates).id; }
  return { people, nid, rel: 0, stand: { toll: 0, pie: 0 }, habit: { arrow: 0, head: 0, powder: 0, ice: 0 }, gear: { toll: {}, pie: {} }, news: [] };
}
export const byId = (C, id) => C.people.find((p) => p.id === id);
export const crewOf = (C, k) => C.people.filter((p) => p.alive && p.crew === k).sort((a, b) => b.rank - a.rank || b.record - a.record);

// How somebody feels about you: what they remember, fading slowly, plus what their crew says.
export function opinion(C, p, day) {
  let o = 0;
  for (const m of p.mem) o += m.w * (m.keep ? 1 : Math.pow(p.trait === 'loyal' ? 0.985 : 0.95, Math.max(0, day - m.day)));
  return o + clamp(C.stand[p.crew] * 0.35, -4, 4);
}
export function attitude(C, p, day) {
  const o = opinion(C, p, day);
  return o <= -5 ? 'hunting' : o <= -2 ? 'hostile' : o < 1.5 ? 'wary' : o < 5 ? 'owes' : 'friend';
}
export const ATT = { hunting: 'Hunting you', hostile: 'Hostile', wary: 'Wary', owes: 'Owes you', friend: 'On your side' };
export function remember(p, day, w, text, keep = false) { p.mem.push({ day, w, text, keep }); if (p.mem.length > 8) { const k = p.mem.findIndex((m) => !m.keep); p.mem.splice(k < 0 ? 0 : k, 1); } }

const they = (p) => p.name.split(' ')[0];
const WHAT = {
  kill: (v) => `killed ${v}`, rob: (v) => `robbed ${v}`, down: (v) => `put ${v} on the ground`, spare: (v) => `let ${v} get up and walk`,
  dig: (v) => `dug ${v} out of a cave-in`, gift: (v) => `gave ${v} salvage`, threat: (v) => `threatened ${v}`, ice: (v) => `brought the ceiling down on ${v}`,
};
const WT = { kill: -5, rob: -3, down: -2.5, spare: 2, dig: 3, gift: 1, threat: -1.5, ice: -4 };

// Night falls, people get home, and they talk.
//   events: [{ type, victim, seen:[ids], mark:'mine'|'filed'|'rival', method }]
//   fates:  { id: 'home' | 'dead' | 'shut' }
export function settle(C, { day, seed, events, fates, noise = 0 }) {
  const r = rng(seed * 17 + day * 977 + 3), news = [];
  const say = (t, tone = '') => news.push({ day, t, tone });
  nid = C.nid;

  for (const id in fates) { const p = byId(C, id); if (p && fates[id] === 'dead') { p.alive = false; p.died = day; } }
  const told = {};
  for (const e of events) {
    const v = byId(C, e.victim); if (!v) continue;
    const vName = v.name, home = (id) => { const p = byId(C, id); return p && p.alive && fates[id] !== 'dead'; };
    // First hand: the person it happened to.
    if (home(v.id)) {
      if (e.type === 'spare') {
        if (v.trait === 'proud') { remember(v, day, -2.5, 'You pitied them in front of the ice', true); say(`${vName} got home limping and won’t say who helped. People are laughing. ${they(v)} is not.`, 'bad'); }
        else if (v.nerve <= 2) { v.record += 3; remember(v, day, 3.5, 'You let them go, and they lied about it'); say(`${vName} says there were ${r.pick(['four', 'five', 'six'])} of you, and that ${they(v)} walked out anyway. The crew is impressed.`, 'mid'); }
        else { remember(v, day, 4.5, 'You let them live'); say(`${vName} came home and said one thing about you: “Could have. Didn’t.”`, 'good'); }
      } else if (e.type === 'dig') { remember(v, day, 7, 'You dug them out of a cave-in', true); say(`${vName} was buried under the ice today. You turned back. Everyone on the Crown knows it.`, 'good'); }
      else if (e.type === 'gift') { remember(v, day, e.w || 1.5, 'You gave them salvage'); v.record += e.rec || 2; }
      else if (e.type === 'rob') { remember(v, day, -3.5, 'You robbed them'); v.record -= 2; }
      else if (e.type === 'down') remember(v, day, -3, 'You shot them');
      else if (e.type === 'threat') remember(v, day, -2, 'You threatened them');
      else if (e.type === 'toll') remember(v, day, 0.5, 'You paid the toll without a fuss');
    }
    if (['gift', 'toll'].includes(e.type)) continue;
    // Second hand: anyone who saw it and got home.
    const seen = (e.seen || []).filter((id) => id !== v.id && home(id));
    const w = WT[e.type] || 0;
    for (const id of seen) {
      const p = byId(C, id), same = p.crew === v.crew;
      remember(p, day, same ? w * (p.friend === v.id ? 1.5 : 0.8) : w < 0 ? 0.6 : 0.2, `Saw you ${e.type === 'kill' ? 'kill' : e.type === 'rob' ? 'rob' : e.type === 'spare' ? 'spare' : e.type === 'dig' ? 'dig out' : e.type === 'ice' ? 'bury' : 'shoot'} ${vName}`);
    }
    const knows = seen.length > 0 || home(v.id);
    if (knows) C.stand[v.crew] += w * 0.35;
    if (e.type === 'kill' || e.type === 'ice') {
      if (seen.length) {
        const s = byId(C, seen[0]); say(`${s.name} saw you ${e.type === 'ice' ? 'bring the roof down on' : 'kill'} ${vName}, and told it twice before supper.`, 'bad');
        for (const p of C.people) if (p.alive && p.friend === v.id && !seen.includes(p.id)) remember(p, day, -6, `You killed ${vName}`, true);
      } else if (e.type === 'ice') say(`${vName} didn’t come back. They found the cave-in. “Ice does that,” people say.`, 'mid');
      else if (e.mark === 'rival') { C.rel -= 4; say(`${vName} was found with ${other(v.crew) === 'pie' ? 'a Magpie' : 'a Tollman'}’s mark in the wound. ${CREWS[v.crew].name} are sharpening things.`, 'mid'); }
      else if (e.mark === 'filed') { if (r.chance(0.2)) { C.stand[v.crew] -= 1; say(`${vName} is dead and the ammunition was filed clean. Only one person on the Crown buys that many files.`, 'bad'); } else say(`${vName} didn’t come back. Nobody knows why.`, 'mid'); }
      else if (r.chance(0.75)) { C.stand[v.crew] -= 2.5; say(`They found ${vName}, and they found your mark in the wall behind.`, 'bad'); for (const p of C.people) if (p.alive && p.friend === v.id) remember(p, day, -5, `Your mark was on ${vName}`, true); }
      else say(`${vName} didn’t come back. Nobody has found the place yet.`, 'mid');
      const heir = C.people.find((p) => p.alive && p.friend === v.id); if (heir) heir.friend = null;
    } else if (e.type === 'rob' && home(v.id)) {
      const n = v.nerve <= 2 ? r.pick(['four', 'six', 'eight']) : null;
      if (n) { v.record += 3; say(`${vName} says ${n} people robbed them. It was you, alone, and you both know it.`, 'mid'); }
      else say(`${vName} came home with an empty bag and your name.`, 'bad');
    } else if (e.type === 'down' && home(v.id) && !told[v.id]) say(`${vName} crawled home. ${v.trait === 'proud' ? 'They say they slipped.' : 'They described you very well.'}`, 'bad');
    told[v.id] = 1;
  }

  // Habits. Do the same thing three times and they come ready for it.
  for (const k of ['toll', 'pie']) {
    const G = C.gear[k];
    if (C.habit.arrow >= 4 && !G.shield) { G.shield = true; say(`${CREWS[k].name} have started carrying shields. Somebody noticed how you like to do it.`, 'bad'); }
    if (C.habit.head >= 4 && !G.helmet) { G.helmet = true; say(`The tinsmith has sold out of helmets. Draw your own conclusions.`, 'bad'); }
    if (C.habit.ice >= 2 && !G.wary) { G.wary = true; say(`${CREWS[k].name} look up now before they cross a street.`, 'bad'); }
  }

  // Posts. Somebody always wants the one above.
  for (const k of ['toll', 'pie']) {
    const gone = [3, 2, 1, 0].filter((rank) => crewOf(C, k).filter((p) => p.rank === rank).length < QUOTA[rank]);
    for (const rank of [3, 2, 1]) {
      while (crewOf(C, k).filter((p) => p.rank === rank).length < QUOTA[rank]) {
        const pool = crewOf(C, k).filter((p) => p.rank === rank - 1);
        if (!pool.length) break;
        const win = pool.map((p) => [p, p.record + p.nerve * 0.8 + r() * 4]).sort((a, b) => b[1] - a[1])[0][0];
        win.rank = rank; win.since = day; win.record += 2;
        say(`${win.name} is ${rank === 3 ? 'the new Master' : rank === 2 ? 'the new Warden' : 'now a Mate'} of ${CREWS[k].name.replace('The', 'the')}.${win.mem.length ? ' ' + they(win) + ' remembers you.' : ''}`, 'rank');
      }
    }
    if (!gone.length && r.chance(0.34)) {
      const up = r.pick([1, 2, 3]), top = crewOf(C, k).filter((p) => p.rank === up).sort((a, b) => a.record - b.record)[0], low = crewOf(C, k).filter((p) => p.rank === up - 1).sort((a, b) => b.record - a.record)[0];
      if (top && low && low.record + low.nerve > top.record + top.nerve * 0.5 - 1) {
        low.rank = up; top.rank = up - 1; low.since = day; top.record += 1;
        say(`${low.name} has taken ${top.name}’s post. ${top.trait === 'proud' ? `${they(top)} is drinking alone.` : `It was ${r.pick(['close', 'loud', 'over a map', 'not discussed'])}.`}`, 'rank');
      }
    }
    for (const p of crewOf(C, k)) p.record += r() * 0.9 + (p.trait === 'bold' ? 0.3 : 0);
    while (crewOf(C, k).filter((p) => p.rank === 0).length < QUOTA[0]) {
      const dead = C.people.filter((p) => !p.alive && p.crew === k && p.died === day && !p.mourned)[0], taken = new Set(C.people.filter((q) => q.alive).map((q) => q.name.split(' ')[0])); let p; do p = makePerson(r, k, 0, { since: day }); while (taken.has(p.name.split(' ')[0]));
      if (dead && r.chance(0.6)) {
        dead.mourned = true; const kin = r.pick(['sister', 'brother', 'cousin', 'daughter', 'son']);
        p.name = p.name.split(' ')[0] + ' ' + dead.name.split(' ').slice(1).join(' ');
        const blame = events.some((e) => e.victim === dead.id && (e.seen.length || e.mark === 'mine'));
        if (blame) { remember(p, day, -7, `${dead.name} was their ${kin === 'daughter' || kin === 'son' ? 'parent' : kin === 'sister' || kin === 'brother' ? 'family' : 'cousin'}`, true); p.nerve += 2; }
        say(`${p.name} has joined ${CREWS[k].name.replace('The', 'the')}. ${dead.name}’s ${kin}${blame ? ', and here for you' : ''}.`, blame ? 'bad' : 'mid');
      }
      const mates = crewOf(C, k).filter((q) => q !== p); p.friend = r.pick(mates).id; C.people.push(p);
    }
  }
  for (const k of ['toll', 'pie']) C.stand[k] *= 0.93;
  C.rel = C.rel < 0 ? C.rel * 0.9 : C.rel;
  if (C.rel < -5 && !C.feud) { C.feud = true; say('The Tollmen and the Magpies are shooting at each other on sight.', 'mid'); }
  if (C.rel > -2) C.feud = false;
  if (!news.length) say(r.pick(['A quiet night. Somebody mended the west stair.', 'Nothing happened worth telling, so people told old ones.', 'Snow until midnight. The chimes stayed still.', 'Two people argued about whose turn it was to check the ropes. Nobody checked the ropes.', 'Someone left a lamp burning at the shaft head all night. Nobody says who for.', 'The glacier groaned around two. Everyone heard it and everyone said wind.', 'Ansa sold out of string.', 'The Keeper was seen awake at noon, writing something down.']));
  C.people = C.people.filter((p) => p.alive || day - p.died < 30);
  C.nid = nid;
  C.news = news.concat(C.news).slice(0, 40);
  return news;
}

// Who goes down today, and what they are there to do.
export function roster(C, { day, seed, flux }) {
  const r = rng(seed * 13 + day * 331), out = [];
  for (const k of ['toll', 'pie']) {
    const all = crewOf(C, k), boss = all[0], n = flux === 'long' ? 5 : flux === 'short' ? 3 : 4;
    const pick = r.shuffle(all.slice(1)).sort((a, b) => (attitude(C, b, day) === 'hunting') - (attitude(C, a, day) === 'hunting')).slice(0, n);
    if (flux === 'long') { pick.pop(); pick.push(boss); }
    pick.forEach((p, i) => out.push({ p, job: i === 0 ? 'lift' : attitude(C, p, day) === 'hunting' ? 'hunt' : 'loot', boss: boss.trait }));
  }
  return out;
}
export const bossOf = (C, k) => crewOf(C, k)[0];
export const armsOf = (p) => { const o = p.look % 3; return [['sling', 'bow', 'bow'], ['bow', 'xbow', 'xbow'], ['air', 'xbow', 'line'], ['pistol', 'scatter', 'pistol']][p.rank][o]; };
