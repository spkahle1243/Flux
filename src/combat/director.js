// The crew's sense of the fight as a whole. It hands out turns to attack, so you are pressed but never hit by everyone at once;
// spreads them round you, so somebody is always working toward your back; and carries the captain's orders. It also watches how you
// defend yourself, and the crew leans toward what you handle worst.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
export const ORDERS = { press: 5, flank: 7, volley: 3.2, hold: 3.5 };
export class Director {
  constructor(crew) { this.crew = crew; this.hands = new Set(); this.bows = new Set(); this.gap = 1.2; this.order = null; this.orderT = 0; this.next = rnd(5, 9); this.log = []; this.t = 0; this.you = { parry: 0, block: 0, roll: 0 }; }
  get cap() { const n = this.crew.list.filter((m) => m.alive && m.state === 'combat' && m.role !== 'archer').length; return (n >= 3 ? 2 : 1) + (this.order === 'press' ? 1 : 0); }
  // may I attack? not if enough of them are at it, not straight after another, and later if you can't see me coming
  ask(m, seen) { if (this.hands.has(m)) return true; if (this.gap > 0 || this.hands.size >= this.cap || (this.order === 'hold' && !m.rage)) return false; if (!seen && m.askT < 0.9) return false; this.hands.add(m); this.gap = Math.max(this.gap, rnd(0.8, 1.6) * (this.order === 'press' ? 0.5 : 1)); this.log.push([this.t, m.role]); return true; }
  done(m, rest = 1) { if (this.hands.delete(m)) this.gap = rnd(1.5, 2.9) * rest * (this.order === 'press' ? 0.5 : 1); }
  askBow(m) { if (this.bows.has(m)) return true; const n = this.crew.list.filter((q) => q.alive && q.role === 'archer').length; if (this.order === 'volley' || this.bows.size < (n > 2 ? 2 : 1)) { this.bows.add(m); return true; } return false; }
  doneBow(m) { this.bows.delete(m); }
  saw(what) { this.you[what] = Math.min(6, this.you[what] + 1); }
  update(dt, pl) {
    this.t += dt; this.gap -= dt; for (const k in this.you) this.you[k] = Math.max(0, this.you[k] - dt * 0.05);
    const L = this.crew.list.filter((m) => m.alive && m.state === 'combat' && !m.fleeing); for (const s of [this.hands, this.bows]) for (const m of s) if (!L.includes(m)) s.delete(m);
    const M = L.filter((m) => m.role !== 'archer'); for (const m of M) { m.bear = Math.atan2(m.b.x - pl.x, m.b.z - pl.z); m.dist = Math.hypot(m.b.x - pl.x, m.b.z - pl.z); }
    // the nearest few make the inner ring, the rest wait further out; each is pushed along the ring away from its neighbours
    M.sort((a, b) => a.dist + (this.hands.has(a) ? -3 : 0) - (b.dist + (this.hands.has(b) ? -3 : 0))); const inner = Math.min(M.length, 3); M.forEach((m, i) => { m.ring = i < inner ? 0 : 1; let push = 0; const sep = Math.min(2.1, 6.28 / Math.max(2, M.length)); for (const o of M) if (o !== m) { const d = wrap(m.bear - o.bear), a = Math.abs(d); if (a < sep) push += (d >= 0 ? 1 : -1) * (sep - a); } m.push = push; });
    // the captain speaks up
    this.orderT -= dt; if (this.orderT <= 0) this.order = null; const c = L.find((m) => m.captain); if (c && L.length > 1) { this.next -= dt * (c.foe.traits.includes('drillmaster') ? 1.7 : 1); if (this.next <= 0 && !c.act && c.stun <= 0) { const w = { press: M.length > 1 ? 1.2 : 0, flank: M.length > 1 ? 1.2 : 0, volley: L.filter((m) => m.role === 'archer').length > 1 ? 1.4 : 0, hold: c.hp < c.max * 0.5 ? 1 : 0.35 }; let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) { r -= w[k]; if (r <= 0) { this.order = k; this.orderT = ORDERS[k]; break; } } this.next = rnd(8, 14); c.command(this.order); if (this.order === 'flank') for (const m of [...M].sort((a, b) => b.dist - a.dist).slice(0, 2)) if (m !== c) m.plan = { k: 'flank', t: 5, s: m.push >= 0 ? 1 : -1 }; } }
  }
}
