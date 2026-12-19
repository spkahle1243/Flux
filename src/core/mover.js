// How the hero moves: velocity with weight, quick turns that keep momentum, a forgiving jump,
// and the moves that make a looter-shooter body feel alive: sprint, crouch, slide, dodge roll, mantle.
// Nothing here draws anything: the gait (engine/gait.js) reads this state and poses the body.
export const MOVE = {
  walk: 2.0, jog: 4.6, sprint: 6.8, crouch: 2.1, // m/s; a full stick or W is a jog, Shift sprints
  accel: 26, brake: 30, skid: 40, airAccel: 7, // m/s²
  turnSlow: 22, turnFast: 7.5, // how fast the run bends, rad/s, at standstill and at sprint
  face: 15, // how fast the body swings round to face where it goes
  gravity: 19, apex: 0.55, fall: 1.5, maxFall: 30, jumpV: 6.3, cut: 0.5, coyote: 0.12, buffer: 0.16,
  slideBoost: 7.8, slideFriction: 5.5, slideMin: 2.7, slideMax: 1.0,
  rollTime: 0.55, rollSpeed: 7.2, rollCool: 0.35,
  reach: 1.95, mantleMin: 0.55,
  climbUp: 2.3, climbFast: 3.1, climbDown: 2.1, climbSide: 1.7, ladder: 3.4, leap: 1.5, wallRun: 1.6, // AC-style: quick, but every move a real reach
};
import { SIDES } from '../scenes/interior.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
export class Mover {
  constructor(world, b) {
    this.w = world; this.b = Object.assign(b, { vx: 0, vz: 0, vy: 0, air: 0, state: 'move', t: 0, crouch: 0, wantC: false, coy: 0, buf: 0, cool: 0, land: 0, skid: 0, ry: b.y, yawRate: 0, ax: 0, az: 0, hold: false, ev: [] });
  }
  get speed() { return Math.hypot(this.b.vx, this.b.vz); }
  // fits the body here? (standing or crouched)
  clear(x, y, z, h = 1.7) { const w = this.w; for (const hy of [0.45, 1.0, h]) if (w.solid(x, y + hy, z)) return false; return true; }
  ledge(dx, dz, min = MOVE.mantleMin) { // something to climb onto just ahead?
    const b = this.b, w = this.w; for (const d of [0.55, 0.85]) { const px = b.x + dx * d, pz = b.z + dz * d, top = w.ground(px, pz, b.y + MOVE.reach), up = top - b.y;
      if (up < min || up > MOVE.reach) continue; if (!this.clear(px + dx * 0.15, top + 0.02, pz + dz * 0.15)) continue; if (w.solid(b.x, top + 1.2, b.z)) continue; return { x: px + dx * 0.15, z: pz + dz * 0.15, y: top, up }; }
    return null;
  }
  // in: wx,wz the wanted direction in the world (length 0..1), run, jump (pressed), jumpHeld, crouch (pressed), dodge (pressed)
  step(dt, i) {
    const b = this.b, w = this.w, M = MOVE, ox = b.vx, oz = b.vz, of = b.face; b.ev.length = 0; if (!(dt > 0)) return b;
    const want = Math.min(1, Math.hypot(i.wx, i.wz)), dx = want > 0.01 ? i.wx / want : -Math.sin(b.face), dz = want > 0.01 ? i.wz / want : -Math.cos(b.face);
    if (i.jump) b.buf = M.buffer; else b.buf = Math.max(0, b.buf - dt); b.cool = Math.max(0, b.cool - dt); b.land = Math.max(0, b.land - dt * 2.6); b.t += dt;
    if (i.crouch) { if (b.state === 'move' && !b.air && this.speed > 5.2) { b.state = 'slide'; b.t = 0; const s = Math.max(this.speed, M.slideBoost), f = Math.atan2(b.vx, b.vz); b.vx = Math.sin(f) * s; b.vz = Math.cos(f) * s; b.ev.push('slide'); b.wantC = false; } else if (b.state === 'slide') b.state = 'move'; else b.wantC = !b.wantC; }
    if (i.run && b.wantC && want > 0.1) b.wantC = false; // sprinting stands you up
    if (i.dodge && !b.air && b.cool <= 0 && (b.state === 'move' || b.state === 'slide')) { b.state = 'roll'; b.t = 0; b.rdx = dx; b.rdz = dz; b.face = Math.atan2(-dx, -dz); b.ev.push('roll'); }
    // ---- on a wall ----
    if (b.state === 'climb') { this.climb(dt, i, dx, dz, want); this.track(dt, ox, oz, of); return b; }
    // parkour down: crouch (or dodge) at the edge of a roof hangs you off the eaves
    if ((i.crouch || i.dodge) && !b.air && b.state === 'move') { const o = w.roofUnder(b.x, b.z, b.y); if (o) { const fx = want > 0.1 ? dx : -Math.sin(b.face), fz = want > 0.1 ? dz : -Math.cos(b.face), [lx, lz] = w.local(o, b.x, b.z); let best = null; for (let s = 0; s < 4; s++) { const [nx, nz, , , tx, tz] = SIDES[s], P = w.wallPlane(o, s, o.top - 2.0), e = lx * nx + lz * nz - P.half, u = lx * tx + lz * tz, wn = [nx * o.c + nz * o.s, -nx * o.s + nz * o.c]; if (e > -1.6 && Math.abs(u) < P.len - 0.3 && fx * wn[0] + fz * wn[1] > 0.2 && (!best || e > best.e)) best = { s, u, e }; } if (best && o.climb) { this.grab(o, best.s, best.u, o.top - 1.95); b.cl.hang = 0.3; b.ev.push('hang'); i = { ...i, crouch: false, dodge: false }; this.track(dt, ox, oz, of); return b; } } }
    // ---- the special moves take over the body for a moment ----
    if (b.state === 'mantle') { const m = b.m, k = Math.min(1, b.t / m.T), up = Math.min(1, k / 0.62), fw = Math.max(0, (k - 0.35) / 0.65), e = (q) => q * q * (3 - 2 * q); b.x = m.x0 + (m.x1 - m.x0) * e(fw); b.z = m.z0 + (m.z1 - m.z0) * e(fw); b.y = m.y0 + (m.y1 - m.y0) * e(up); b.vx = b.vz = b.vy = 0; b.air = 0; b.ry = b.y;
      if (k >= 1) { b.state = 'move'; b.t = 0; b.vx = m.dx * 1.6; b.vz = m.dz * 1.6; b.land = 0.25; } this.track(dt, ox, oz, of); return b; }
    if (b.state === 'roll') { const k = Math.min(1, b.t / M.rollTime), s = M.rollSpeed * (1 - 0.55 * k * k); if (want > 0.1) { const a = Math.atan2(dx, dz), c = Math.atan2(b.rdx, b.rdz), n = c + Math.max(-2 * dt, Math.min(2 * dt, wrap(a - c))); b.rdx = Math.sin(n); b.rdz = Math.cos(n); } b.vx = b.rdx * s; b.vz = b.rdz * s; b.face = Math.atan2(-b.rdx, -b.rdz);
      if (k >= 1) { b.state = 'move'; b.t = 0; b.cool = M.rollCool; } }
    else if (b.state === 'slide') { const s0 = this.speed, f = Math.atan2(b.vx, b.vz); let n = f; if (want > 0.1) n = f + Math.max(-1.8 * dt, Math.min(1.8 * dt, wrap(Math.atan2(dx, dz) - f))); const gA = w.ground(b.x + Math.sin(f) * 0.5, b.z + Math.cos(f) * 0.5, b.y + 0.5), slope = (b.y - gA) / 0.5; const s = Math.max(0, s0 - (M.slideFriction - slope * 9) * dt); b.vx = Math.sin(n) * s; b.vz = Math.cos(n) * s; b.face += wrap(Math.atan2(-b.vx, -b.vz) - b.face) * Math.min(1, dt * 10);
      if (s < M.slideMin || b.t > M.slideMax + Math.max(0, slope) * 1.5) { b.state = 'move'; b.t = 0; b.wantC = !this.clear(b.x, b.y, b.z) || want < 0.1; } }
    else { // ordinary running about
      const cr = b.wantC && !b.air, top = (i.aim ? Math.min(cr ? M.crouch : 2.4, 2.4) : cr ? M.crouch : i.run ? M.sprint : want < 0.6 ? M.walk + (M.jog - M.walk) * Math.max(0, (want - 0.2) / 0.4) : M.jog) * (want > 0.12 ? 1 : 0) * (b.land > 0.6 ? 0.35 : 1);
      // uphill is slower, downhill a little quicker
      const gA = w.ground(b.x + dx * 0.6, b.z + dz * 0.6, b.y + 0.6), slope = (gA - b.y) / 0.6, ts = top * Math.max(0.7, Math.min(1.08, 1 - slope * 0.4)), s = this.speed;
      if (b.air) { // a little air control, never faster than you were going
        const tx = dx * ts, tz = dz * ts, cap = Math.max(s, ts), d = M.airAccel * dt; let vx = b.vx + Math.max(-d, Math.min(d, tx - b.vx)), vz = b.vz + Math.max(-d, Math.min(d, tz - b.vz)); const l = Math.hypot(vx, vz); if (l > cap) { vx *= cap / l; vz *= cap / l; } b.vx = vx; b.vz = vz;
      } else if (s < 0.4 || ts < 0.05) { // starting off, or stopping
        const tx = dx * ts, tz = dz * ts, d = (ts > s ? M.accel : M.brake) * dt, ex = tx - b.vx, ez = tz - b.vz, el = Math.hypot(ex, ez); if (el <= d) { b.vx = tx; b.vz = tz; } else { b.vx += (ex / el) * d; b.vz += (ez / el) * d; } b.skid = Math.max(0, b.skid - dt * 4);
      } else { // running: bend the run toward where you want to go, keep the speed; a hard reversal skids
        const cur = Math.atan2(b.vx, b.vz), tgt = Math.atan2(dx, dz), da = wrap(tgt - cur);
        if (Math.abs(da) > 2.3 && s > 5.2 && !i.aim) { const n = Math.max(0, s - M.skid * dt); b.vx *= n / s; b.vz *= n / s; b.skid = Math.min(1, b.skid + dt * 8); if (b.skid > 0.15 && !b.ev.includes('skid')) b.ev.push('skid'); }
        else { const rate = M.turnSlow + (M.turnFast - M.turnSlow) * Math.min(1, s / M.sprint), n = cur + Math.max(-rate * dt, Math.min(rate * dt, da)), sn = toward(s, ts, (ts > s ? M.accel : M.brake) * dt * (Math.abs(da) > 1.2 ? 0.6 : 1)); b.vx = Math.sin(n) * sn; b.vz = Math.cos(n) * sn; b.skid = Math.max(0, b.skid - dt * 5); }
      }
      if (i.faceTo != null) b.face += wrap(i.faceTo - b.face) * Math.min(1, dt * (i.aim ? 18 : 8));
      else if (this.speed > 0.25 && b.skid < 0.3) b.face += wrap(Math.atan2(-b.vx, -b.vz) - b.face) * Math.min(1, dt * M.face); else if (want > 0.12 && this.speed <= 0.25) b.face += wrap(Math.atan2(-dx, -dz) - b.face) * Math.min(1, dt * M.face * 0.7);
    }
    // ---- move, with the walls ----
    const px = b.x, pz = b.z; w.move(b, b.vx * dt, b.vz * dt); if (dt > 0) { const mx = (b.x - px) / dt, mz = (b.z - pz) / dt, want2 = Math.hypot(b.vx, b.vz), got = Math.hypot(mx, mz); if (want2 > 0.5 && got < want2 * 0.98) { b.vx = mx; b.vz = mz; } } // a wall eats the speed you pushed into it
    // ---- up and down ----
    const gy = w.ground(b.x, b.z, b.y + 0.45), fwd = [-Math.sin(b.face), -Math.cos(b.face)];
    if (!b.air) { if (b.y - gy > 0.32 && b.state !== 'roll') { b.air = 1; b.coy = M.coyote; b.vy = 0; } else { b.y = gy; b.coy = M.coyote; } }
    const canJump = (!b.air || b.coy > 0) && b.state !== 'roll';
    const into = want > 0.1 ? dx * fwd[0] + dz * fwd[1] : 1, Wl = b.state === 'move' || b.state === 'slide' ? w.wall(b.x, b.y, b.z, 0.85) : null, wallIn = Wl && Wl.o.top - b.y > MOVE.reach && (() => { const [nx, nz] = SIDES[Wl.s], wn = [nx * Wl.o.c + nz * Wl.o.s, -nx * Wl.o.s + nz * Wl.o.c]; return -(fwd[0] * wn[0] + fwd[1] * wn[1]) > 0.5 && into > 0.3; })();
    if (wallIn && ((b.buf > 0 && !this.ledge(fwd[0], fwd[1])) || (i.run && this.speed > 4 && Wl.dist < 0.6) || (b.air && b.vy < 4 && want > 0.2 && Wl.dist < 0.6))) { const run = !b.air; this.grab(Wl.o, Wl.s, Wl.u, b.y); if (run) { b.cl.leap = 0.34; b.cl.lv = MOVE.wallRun / 0.34 * 1.5; b.ev.push('wallrun'); } b.buf = 0; this.track(dt, ox, oz, of); return b; }
    if (b.buf > 0 && (b.state === 'move' || b.state === 'slide')) { const L = (!b.air && want > 0.1) || b.air ? this.ledge(fwd[0], fwd[1]) : null;
      if (L) this.mantle(L, fwd); else if (canJump) { b.vy = M.jumpV + (b.state === 'slide' ? 0.6 : 0); b.air = 1; b.coy = 0; b.buf = 0; b.hold = true; if (b.state === 'slide') b.state = 'move'; b.ev.push('jump'); b.y += 0.02; } }
    if (b.air && b.state !== 'mantle') {
      b.coy = Math.max(0, b.coy - dt); if (!i.jumpHeld && b.hold && b.vy > 2) { b.vy *= M.cut; b.hold = false; } if (b.vy <= 0) b.hold = false;
      const gk = b.vy < 0 ? M.fall : Math.abs(b.vy) < 1.4 && b.hold ? M.apex : 1; b.vy = Math.max(-M.maxFall, b.vy - M.gravity * gk * dt); b.y += b.vy * dt;
      // reaching for a ledge on the way past
      if (b.vy < 3 && want > 0.2) { const L = this.ledge(fwd[0], fwd[1], 0.12); if (L && L.up < 1.6) this.mantle(L, fwd); }
      const g2 = w.ground(b.x, b.z, b.y + 0.45); if (b.state !== 'mantle' && b.y <= g2) { const hit = -b.vy; b.y = g2; b.vy = 0; b.air = 0; b.coy = M.coyote;
        b.land = Math.max(b.land, Math.min(1, Math.max(0, hit - 3.5) / 10)); if (hit > 4) b.ev.push(hit > 12 ? 'hardland' : 'land');
        if (hit > 12 && this.speed > 3.5 && b.state === 'move') { b.state = 'roll'; b.t = M.rollTime * 0.15; const f = Math.atan2(b.vx, b.vz); b.rdx = Math.sin(f); b.rdz = Math.cos(f); b.land *= 0.4; } }
    }
    this.track(dt, ox, oz, of); b.crouch += ((b.wantC || b.state === 'slide' ? 1 : 0) - b.crouch) * Math.min(1, dt * 10);
    // what you see glides over steps; what you stand on doesn't
    if (b.air || b.state === 'mantle') b.ry = b.y; else b.ry += (b.y - b.ry) * Math.min(1, dt * 16); if (Math.abs(b.y - b.ry) > 0.6) b.ry = b.y - Math.sign(b.y - b.ry) * 0.6;
    return b;
  }
  grab(o, s, u, y) { const b = this.b; b.state = 'climb'; b.t = 0; b.air = 0; b.vx = b.vz = b.vy = 0; b.cl = { o, s, u, y, vu: 0, vy: 0, leap: 0, lv: 0, lu: 0, hang: 0, dist: 0 }; b.wantC = false; this.place(); b.ev.push('grab'); }
  place(snap = false) { const b = this.b, c = b.cl, o = c.o, [nx, nz, , , tx, tz] = SIDES[c.s], P = this.w.wallPlane(o, c.s, c.y), lx = nx * (P.half + 0.4) + tx * c.u, lz = nz * (P.half + 0.4) + tz * c.u, [x, z] = this.w.world(o, lx, lz), k = snap ? 1 : 0.35; b.x += (x - b.x) * (b.t < 0.02 ? 1 : k); b.z += (z - b.z) * (b.t < 0.02 ? 1 : k); b.y = c.y; b.ry = c.y; const wn = [nx * o.c + nz * o.s, -nx * o.s + nz * o.c]; b.face = Math.atan2(wn[0], wn[1]); c.wn = wn; c.P = P; }
  climb(dt, i, dx, dz, want) {
    const b = this.b, c = b.cl, o = c.o, w = this.w, M = MOVE, [nx, nz, , , tx, tz] = SIDES[c.s], wn = [nx * o.c + nz * o.s, -nx * o.s + nz * o.c], wt = [tx * o.c + tz * o.s, -tx * o.s + tz * o.c];
    // the stick on a wall: into the wall (or up the screen) climbs, along it shimmies, away from it lets you push off
    const inA = want > 0.1 ? -(dx * wn[0] + dz * wn[1]) * want : 0, sdA = want > 0.1 ? (dx * wt[0] + dz * wt[1]) * want : 0, onLadder = (o.ladders || []).some((q) => q.s === c.s && Math.abs(q.u - c.u) < 0.7);
    const up = inA > 0.25 ? inA : inA < -0.25 ? inA : 0, side = Math.abs(sdA) > 0.3 ? sdA : 0;
    if (c.hang > 0) c.hang -= dt;
    // let go
    if (i.crouch || i.dodge) { b.state = 'move'; b.air = 1; b.vy = 0; b.vx = wn[0] * 1.2; b.vz = wn[1] * 1.2; b.cl = null; b.ev.push('letgo'); return; }
    // jump: leap up (or along), or kick off the wall if you're pulling away from it
    if (i.jump && c.leap <= 0) { if (inA < -0.4) { b.state = 'move'; b.air = 1; b.vy = 5.2; b.vx = wn[0] * 4.2 + wt[0] * side * 2; b.vz = wn[1] * 4.2 + wt[1] * side * 2; b.face = Math.atan2(-wn[0], -wn[1]); b.hold = true; b.cl = null; b.ev.push('eject'); return; }
      c.leap = 0.3; c.lv = Math.abs(side) > 0.5 && up < 0.3 ? 0 : (M.leap / 0.3) * 1.5; c.lu = Math.abs(side) > 0.5 && up < 0.3 ? Math.sign(side) * (M.leap / 0.3) * 1.5 : 0; b.ev.push('leap'); }
    // how fast: a steady hand-over-hand, quicker with Shift, quickest on a ladder
    const vUp = onLadder ? M.ladder : i.run ? M.climbFast : M.climbUp, tv = up > 0 ? up * vUp : up * M.climbDown, tu = side * M.climbSide;
    c.vy += (tv - c.vy) * Math.min(1, dt * 10); c.vu += (tu - c.vu) * Math.min(1, dt * 10);
    let vy = c.vy, vu = c.vu; if (c.leap > 0) { const k = c.leap / 0.3; vy = c.lv * k + vy * (1 - k); vu = c.lu * k + vu * (1 - k); c.leap -= dt; }
    const y0 = c.y, u0 = c.u; c.y += vy * dt; let nu = c.u + vu * dt;
    // around the corner
    const P = w.wallPlane(o, c.s, c.y); if (Math.abs(nu) > P.len - 0.25) { const dir = Math.sign(nu), s2 = dir > 0 ? (c.s + 1) % 4 : (c.s + 3) % 4, P2 = w.wallPlane(o, s2, c.y), u2 = -dir * (P2.len - 0.35), [nx2, nz2, , , tx2, tz2] = SIDES[s2], [qx, qz] = w.world(o, nx2 * (P2.half + 0.4) + tx2 * u2, nz2 * (P2.half + 0.4) + tz2 * u2);
      if (Math.abs(vu) > 0.4 && !w.solid(qx, c.y + 1.0, qz) && !w.solid(qx, c.y + 0.3, qz)) { c.s = s2; nu = u2; b.ev.push('corner'); } else nu = dir * (P.len - 0.25); }
    // something in the way along the wall (the house next door)?
    { const [, , , , tx1, tz1] = SIDES[c.s], P1 = w.wallPlane(o, c.s, c.y), [nx1, nz1] = SIDES[c.s], [qx, qz] = w.world(o, nx1 * (P1.half + 0.4) + tx1 * (nu + Math.sign(vu) * 0.35), nz1 * (P1.half + 0.4) + tz1 * (nu + Math.sign(vu) * 0.35)); if (Math.abs(vu) > 0.01 && (w.solid(qx, c.y + 1.0, qz) || w.solid(qx, c.y + 1.7, qz))) nu = c.u; }
    c.u = nu; c.dist += Math.hypot(c.y - y0, c.u - u0);
    // over the top: hands reach the eaves, pull up onto the roof
    if (c.y + 1.85 >= o.top + 0.1 && (vy > 0.2 || c.leap > 0)) { const P2 = w.wallPlane(o, c.s, o.top - 0.5), [nx2, nz2, , , tx2, tz2] = SIDES[c.s], lx = nx2 * (P2.half - 0.7) + tx2 * c.u, lz = nz2 * (P2.half - 0.7) + tz2 * c.u, ry = o.roof ? w.roofAt(o, lx, lz) : null;
      if (ry !== null) { const [x, z] = w.world(o, lx, lz); b.cl = null; b.y = c.y; this.mantle({ x, z, y: ry, up: ry - c.y }, [-wn[0], -wn[1]]); b.m.T = 0.55; return; } c.y = Math.min(c.y, o.top - 1.85); }
    // down to the ground: stand
    const g = w.ground(b.x + wn[0] * 0.05, b.z + wn[1] * 0.05, c.y + 0.3); if (c.y <= g + 0.02 && vy <= 0) { c.y = g; this.place(true); b.state = 'move'; b.cl = null; b.y = b.ry = g; b.face = Math.atan2(wn[0], wn[1]); b.ev.push('down'); return; }
    c.y = Math.min(c.y, o.top - 1.75);
    this.place(); b.vx = 0; b.vz = 0;
  }
  mantle(L, f) { const b = this.b; b.state = 'mantle'; b.t = 0; b.m = { x0: b.x, z0: b.z, y0: b.y, x1: L.x, z1: L.z, y1: L.y, dx: f[0], dz: f[1], T: 0.26 + L.up * 0.17, up: L.up }; b.buf = 0; b.air = 0; b.vy = 0; b.ev.push('mantle'); }
  track(dt, ox, oz, of) { const b = this.b; if (dt <= 0) return; const k = Math.min(1, dt * 8); b.ax += ((b.vx - ox) / dt - b.ax) * k; b.az += ((b.vz - oz) / dt - b.az) * k; b.yawRate += (wrap(b.face - of) / dt - b.yawRate) * k;
    // how fast the run itself is bending (not the body swinging round), for the lean into turns
    const s0 = Math.hypot(ox, oz), s1 = Math.hypot(b.vx, b.vz), tr = s0 > 1.5 && s1 > 1.5 ? wrap(Math.atan2(-b.vx, -b.vz) - Math.atan2(-ox, -oz)) / dt : 0; b.turn = (b.turn || 0) + (Math.max(-4, Math.min(4, tr)) - (b.turn || 0)) * k; }
}
