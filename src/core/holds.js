// Where a hand can hold on a building. Climbing goes from hold to hold, the way it does in Assassin's Creed: window sills and lintels,
// the string course at every floor, the frames of the carved panels, the screened boxes, the cornice under the parapet, the
// parapet's top, ladder rungs. Plain wall has none, so a climb is a route to read: up the column of windows, along the band,
// round the corner. Holds come from the same bay-by-bay choice the scene draws, so every hold is something you can see.
import { SIDES } from '../scenes/interior.js';
const G = 4.2, F = 3.2, CORNER = [0.5, 1.05, 1.6, 2.15, 2.7, 3.25, 3.8, 4.35]; // must match sand.py's corner stones
// per module (wall-material suffix taken off): ledges as [x0, x1, height above the bay's foot, kind] in the bay's own frame
export const HOLDS = {
  g_sdoor: [[-1.29, 1.29, 3.72, 'frame']], g_sdoorshut: [[-1.29, 1.29, 3.72, 'frame']],
  g_swin: [[-0.6, 0.6, 1.25, 'sill'], [-0.7, 0.7, 2.65, 'lintel']], g_swinr: [[-0.6, 0.6, 1.25, 'sill'], [-0.7, 0.7, 2.65, 'lintel'], [-1.66, -1.0, 3.27, 'frame'], [1.0, 1.66, 3.27, 'frame']],
  g_spanel: [[-1.4, 1.4, 0.95, 'frame'], [-1.4, 1.4, 3.45, 'frame']], g_swall: [[-0.15, 0.15, 2.6, 'sill']], g_sarch: [], g_sshop: [[-1.65, 1.65, 2.86, 'lintel']], g_sshopshut: [[-1.65, 1.65, 2.86, 'lintel']],
  g_sportal: [[-2, 2, G + F, 'band']],
  u_swin: [[-0.53, 0.53, 1.0, 'sill'], [-0.6, 0.6, 2.38, 'lintel']], u_swinb: [[-0.53, 0.53, 1.0, 'sill'], [-0.6, 0.6, 2.38, 'lintel'], [-2, 2, 2.95, 'band']],
  u_stwin: [[-1.3, -0.5, 1.0, 'sill'], [0.5, 1.3, 1.0, 'sill'], [-1.35, -0.45, 2.41, 'lintel'], [0.45, 1.35, 2.41, 'lintel']],
  u_spanel: [[-1.3, 1.3, 0.45, 'frame'], [-1.3, 1.3, 2.84, 'frame']], u_splain: [], u_sbox: [[-0.9, 0.9, 0.34, 'box'], [-1.0, 1.0, 2.6, 'box']],
};
const base = (n) => n.replace(/_(a|m)$/, '');
// all holds of a house, by side: { u0, u1, y, k } with u along the side (as SIDES' tangent) and y in the world
export function holdsOf(o0) {
  const o = o0.ref || o0; if (o.holds) return o.holds; const out = [[], [], [], []];
  if (!o.climb || !o.gb) { o.holds = out; return out; }
  const W = 4 * o.b, D = 4 * o.deep;
  for (let s = 0; s < 4; s++) {
    const L = SIDES[s][2] === 'W' ? W : D, n = Math.round(L / 4), list = out[s], add = (u0, u1, y, k) => list.push({ u0, u1, y, k });
    for (let i = 0; i < n; i++) {
      const a = -L / 2 + 4 * (i + 0.5), g = o.gb(s, i), gb = base(g), front = s === 0 ? true : s === 1 ? i === 0 : s === 3 ? i === n - 1 : false;
      for (const [x0, x1, z, k] of HOLDS[gb] || []) add(a + x0, a + x1, o.y + z, k);
      if (gb !== 'g_sportal') add(a - 2, a + 2, o.y + G, 'band');
      for (let f = 1; f <= o.up; f++) {
        if (o.step && f === o.up && front) continue; // stepped back: that floor's front is somewhere else
        const m = o.ub ? o.ub(s, i, f) : null; if (!m) continue; const z0 = o.y + G + F * (f - 1);
        add(a - 2, a + 2, z0 + 0.1, 'band'); for (const [x0, x1, z, k] of HOLDS[base(m)] || []) add(a + x0, a + x1, z0 + z, k);
      }
      if (o.roof && o.roof.flat) { const t = o.step && front ? o.top1 : o.top; add(a - 2, a + 2, t, 'crown'); add(a - 2, a + 2, t + 1.04, 'top'); }
    }
    // the corner stones, up both ends of every side (the pier is stretched to the house's height, and the stones with it)
    { const sc = (o.top - o.y + 1.5) / 4.8; for (const end of [-1, 1]) { const frontEnd = o.step && (s === 0 || (s === 1 && end > 0) || (s === 3 && end < 0)), k = frontEnd ? sc - 3.2 / 4.8 : sc, top = frontEnd ? o.top1 : o.top;
      for (const z of CORNER) { const y = o.y + z * k; if (y < o.y + 0.6 || y > top - 0.15) continue; list.push({ u0: end > 0 ? L / 2 - 0.3 : -L / 2, u1: end > 0 ? L / 2 : -L / 2 + 0.3, y, k: 'stone', out: 0.3 }); } } }
    for (const q of o.ladders || []) if (q.s === s) for (let y = o.y + 0.6; y < o.top + 0.3; y += 0.32) add(q.u - 0.28, q.u + 0.28, y, 'rung');
    // join pieces at the same height that meet, so a hand can slide the whole length of a band
    list.sort((p, q) => p.y - q.y || p.u0 - q.u0); const merged = [];
    for (const h of list) { const m = merged[merged.length - 1]; if (m && Math.abs(m.y - h.y) < 0.06 && h.u0 <= m.u1 + 0.06 && m.k !== 'rung' && h.k !== 'rung' && m.k !== 'stone' && h.k !== 'stone') { m.u1 = Math.max(m.u1, h.u1); if (h.k === 'top' || h.k === 'crown') m.k = h.k; } else merged.push({ ...h }); }
    for (const h of merged) { h.u0 = Math.max(h.u0, -L / 2); h.u1 = Math.min(h.u1, L / 2); h.s = s; h.L = L; }
    out[s] = merged.filter((h) => h.u1 - h.u0 > 0.15);
  }
  o.holds = out; return out;
}
// the nearest point of a hold to u
export const clampU = (h, u, m = 0.18) => Math.max(h.u0 + Math.min(m, (h.u1 - h.u0) / 2), Math.min(h.u1 - Math.min(m, (h.u1 - h.u0) / 2), u));
