// Who they are. Every raider is somebody: a temper that decides how they fight, things they're good at, something they're bad at.
// Captains have a name and are kept: what passed between you is written down, and shapes them the next time. This is the ground
// the rivals will be built on; nothing here moves or draws anything.
import { rng } from './synth.js';
export const TEMPER = { // how eager, how far they like to stand, how often they feint or taunt, when they break
  steady:   { eager: 1.0, space: 1.0, tricks: 0.5, nerve: 60, voice: 0 },
  reckless: { eager: 1.6, space: 0.8, tricks: 0.25, nerve: 95, voice: 1 },
  wary:     { eager: 0.7, space: 1.3, tricks: 0.7, nerve: 40, voice: 2 },
  cunning:  { eager: 0.95, space: 1.1, tricks: 1.3, nerve: 55, voice: 3 },
};
export const TRAITS = {
  thickhide: { label: 'Thick hide', good: true, says: 'arrows and cuts do less' }, quick: { label: 'Quick feet', good: true, says: 'dodges more' }, hardhead: { label: 'Bronze cap', good: true, says: 'head shots do little' },
  ironnerve: { label: 'Iron nerve', good: true, says: 'never runs' }, drillmaster: { label: 'Drillmaster', good: true, says: 'gives orders more often' }, relentless: { label: 'Relentless', good: true, says: 'longer combinations' },
  badknee: { label: 'Bad knee', good: false, says: 'a leg shot drops them to it' }, glassjaw: { label: 'Glass jaw', good: false, says: 'easily staggered' }, hothead: { label: 'Hothead', good: false, says: 'a fallen friend drives them wild' }, bellshy: { label: 'Bell-shy', good: false, says: 'a bell arrow unnerves them' }, slowguard: { label: 'Slow guard', good: false, says: 'parry them easily' },
};
const FIRST = ['Hadda', 'Oruc', 'Tamsin', 'Berrek', 'Yusra', 'Kolm', 'Idris', 'Maro', 'Selke', 'Dovan', 'Rasha', 'Teg', 'Amara', 'Gorrin', 'Zineb', 'Pike', 'Halloran', 'Nessa', 'Volk', 'Sidra'], LAST = { archer: ['the Patient', 'Longsight', 'Three-Feathers', 'of the High Wall'], brute: ['Doorbreaker', 'the Anvil', 'Two-Hands', 'Oxback'], shield: ['the Gate', 'Bronzearm', 'Hold-Fast', 'the Wall'], spear: ['Thornreach', 'the Needle', 'Long-Tooth', 'of the Reeds'], runner: ['Quickknife', 'the Jackal', 'Sand-Foot', 'Nine-Cuts'] };
const pick = (R, a) => a[Math.floor(R() * a.length)];
export class Foes {
  constructor(key = 'flux.foes') { this.key = key; this.kept = {}; this.n = 1; this.R = rng(Math.floor(Math.random() * 1e9)); try { const s = JSON.parse(localStorage.getItem(key)); if (s && s.kept) { this.kept = s.kept; this.n = s.n || 1; } } catch { /* nothing remembered here */ } }
  save() { try { localStorage.setItem(this.key, JSON.stringify({ kept: this.kept, n: this.n })); } catch { /* this browser won't keep it: they last the session */ } }
  // someone new. named: a captain
  make(role, named = false) { const R = this.R, good = Object.keys(TRAITS).filter((t) => TRAITS[t].good && t !== 'hardhead'), bad = Object.keys(TRAITS).filter((t) => !TRAITS[t].good), roll = R(), temper = role === 'brute' ? pick(R, ['reckless', 'reckless', 'steady']) : role === 'runner' ? pick(R, ['cunning', 'reckless', 'wary']) : role === 'archer' ? pick(R, ['wary', 'steady', 'cunning']) : pick(R, ['steady', 'cunning', 'reckless', 'wary']);
    const f = { id: this.n++, role, temper, voice: Math.floor(R() * 5), traits: [], known: [], name: null, met: 0, beatYou: 0, ran: 0, hurtBy: {}, last: null }; if (named) { f.name = `${pick(R, FIRST)} ${pick(R, LAST[role])}`; f.traits = [pick(R, good), pick(R, bad)]; if (roll < 0.35) f.traits.push(pick(R, good.filter((t) => !f.traits.includes(t)))); } else if (roll < 0.35) f.traits = [pick(R, bad)]; else if (roll < 0.55) f.traits = [pick(R, good)]; return f; }
  // the captain of a crew: the one it had, if they lived
  captain(crew, role) { let f = this.kept[crew]; if (!f || f.dead) { f = this.make(role, true); this.kept[crew] = f; this.save(); } return f; }
  // whoever puts you down makes a name by it, and takes the crew over if nobody leads it
  promote(f, crew) { const R = this.R; if (f.name) return false; const good = Object.keys(TRAITS).filter((t) => TRAITS[t].good && t !== 'hardhead' && !f.traits.includes(t)); f.name = `${pick(R, FIRST)} ${pick(R, LAST[f.role])}`; f.traits.push(pick(R, good)); f.rank = 'risen'; const old = this.kept[crew]; if (!old || old.dead) this.kept[crew] = f; else this.kept[crew + '/2'] = f; this.save(); return true; }
  // something happened between you
  note(f, what, how) { if (!f.name) return; f.last = what; if (what === 'met') f.met++; if (what === 'beatYou') f.beatYou++; if (what === 'hurt') f.hurtBy[how] = (f.hurtBy[how] || 0) + 1;
    if (what === 'ran') { f.ran++; const h = f.hurtBy, add = (t) => { if (!f.traits.includes(t)) f.traits.push(t); }; if ((h.head || 0) > 0) add('hardhead'); else if ((h.arrow || 0) > (h.blade || 0)) add('quick'); else add('thickhide'); f.hurtBy = {}; } // they learn from what nearly killed them
    if (what === 'died') f.dead = true; if (what !== 'hurt') this.save(); }
  learn(f, t) { if (f.traits.includes(t) && !f.known.includes(t)) { f.known.push(t); return true; } return false; }
}
// a few words, from what they remember
export function line(f, when) { const p = (...a) => a[Math.floor(Math.random() * a.length)];
  if (when === 'alert') { if (f.last === 'beatYou') return p('Back again? I put you down once.', 'You should have stayed in the sand.'); if (f.last === 'ran') return p(f.traits.includes('hardhead') ? 'Try my head now. Go on.' : 'I remember you. I practised.', 'You let me live. That was foolish.'); if (f.met > 1) return p('You.', 'I know that walk.'); return p('There! In the open!', 'Somebody\u2019s come to be robbed.', 'You picked the wrong square.'); }
  if (when === 'press') return p('All of you! Now!', 'Crowd them!'); if (when === 'flank') return p('Go round! Go round!', 'Get behind them!'); if (when === 'volley') return p('Archers! Together!', 'On my word... loose!'); if (when === 'hold') return p('Hold! Let them come!', 'Shields up!');
  if (when === 'flee') return p('Another day!', 'This isn\u2019t finished!'); if (when === 'mourn') return p('You\u2019ll pay for that!', 'No!'); if (when === 'win') return p('Leave them for the storm.', 'That\u2019s that.'); if (when === 'taunt') return p('Come on, then.', 'Is that all?', 'Tired yet?'); return ''; }
