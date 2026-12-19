// Poses the carved figure from how it is moving, every frame, with no stored animation:
// a stride wheel turns distance into steps (so feet don't skate at any speed), walk and run poses blend by speed,
// the whole body leans from the feet into acceleration and turns, springs give it overshoot and settle,
// and jumps, landings, slides, rolls and mantles each get their own shape.
const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const bump = (p, c, w) => { const d = wrap(p - c); return Math.abs(d) < w ? Math.cos((d / w) * Math.PI * 0.5) ** 2 : 0; };
const LEG = 0.88;
// a spring with a little bounce left in it (zeta < 1 settles with one small overshoot)
class Spring { constructor(f = 4, z = 0.55) { this.x = 0; this.v = 0; this.w = TAU * f; this.z = z; } go(t, dt) { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-2 * this.z * this.w * this.v - this.w * this.w * (this.x - t)) * h; this.x += this.v * h; } return this.x; } kick(v) { this.v += v; } }
export class Gait {
  constructor(p) {
    this.p = p; this.ph = 0; this.run = 0; this.amp = 0; this.air = 0; this.t = 0; this.lead = 1;
    this.lean = new Spring(1.8, 1.0); this.bank = new Spring(1.7, 1.0); this.drop = new Spring(3.0, 0.72); this.headY = new Spring(2.5, 1.0); this.cro = new Spring(3.5, 0.9); this.twist = new Spring(3, 0.9);
  }
  // b: the mover's state; look: where the camera looks (yaw), pitch
  update(dt, b, look, pitch, aim = 0) {
    if (!(dt > 0)) return { bob: 0, lean: this.lean.x, bank: this.bank.x, drop: this.drop.x }; for (const q of [this.lean, this.bank, this.drop, this.headY, this.cro, this.twist]) if (!Number.isFinite(q.x + q.v)) q.x = q.v = 0; if (!Number.isFinite(this.ph)) this.ph = 0;
    const p = this.p, s = Math.hypot(b.vx, b.vz), fx = -Math.sin(b.face), fz = -Math.cos(b.face), vf = b.vx * fx + b.vz * fz; this.t += dt;
    for (const e of b.ev) { if (e === 'land') this.drop.kick(-1.4 - b.land * 2); if (e === 'hardland') this.drop.kick(-3.2); if (e === 'jump') { this.drop.kick(0.7); this.lead = Math.sin(this.ph) > 0 ? 1 : -1; } if (e === 'mantle') this.drop.kick(0.8); }
    // ---- stride wheel: one full cycle (two steps) per cycle length, which grows with speed ----
    const grounded = !b.air && b.state === 'move', cyc = 0.9 + 0.38 * s + (b.crouch > 0.5 ? -0.2 : 0);
    // facing one way and moving another (aiming): step backwards when going backwards, and swing the legs out to the side
    const side = s > 0.3 ? (b.vx * -fz + b.vz * fx) / s : 0, back = s > 0.3 && vf < -0.35 * s ? -1 : 1; this.side = (this.side || 0) + (side - (this.side || 0)) * Math.min(1, dt * 8);
    if (grounded) this.ph += back * (s * dt / cyc) * TAU; this.run += ((grounded ? ss(2.6, 4.8, s) : this.run) - this.run) * Math.min(1, dt * 6);
    const A = cl(cyc / (TAU * LEG), 0, 0.68) * ss(0.05, 0.9, s); this.amp += (A - this.amp) * Math.min(1, dt * 10); const a = this.amp, r = this.run, w = 1 - r;
    this.air += ((b.air ? 1 : 0) - this.air) * Math.min(1, dt * (b.air ? 12 : 9));
    // ---- the lean: into acceleration and into the turn, from the feet ----
    const aF = cl(b.ax * fx + b.az * fz, -12, 12), cen = s * (b.turn || 0), sk = b.skid || 0;
    let leanT = cl(0.016 * s + 0.01 * aF, -0.1, 0.15) + r * 0.04 - sk * 0.18, bankT = cl(Math.atan2(cen, 9.8) * 0.4, -0.17, 0.17);
    if (b.state === 'slide') { leanT = -0.22; bankT *= 0.5; } if (b.air) { leanT *= 0.5; bankT *= 0.3; } if (b.state === 'roll' || b.state === 'mantle' || b.state === 'climb') { leanT = 0; bankT = 0; }
    const lean = this.lean.go(leanT, dt), bank = this.bank.go(bankT, dt), drop = this.drop.go(0, dt), cr = this.cro.go(b.crouch, dt);
    // ---- legs: walk and run poses, blended ----
    const leg = (ph) => { const sw = Math.sin(ph); // thigh forward is +, knee bend is -
      const tW = sw * a, kW = -(0.08 + a * 2.2 * bump(ph, -0.35, 1.25) + 0.12 * a * bump(ph, Math.PI * 0.55, 0.7));
      const tR = 0.16 * a + sw * a * 1.08, kR = -(0.3 + 2.6 * a * bump(ph, -0.25, 1.35) + 0.35 * a * bump(ph, Math.PI * 0.6, 0.8));
      return [tW * w + tR * r, kW * w + kR * r]; };
    let [tL, kL] = leg(this.ph), [tR, kR] = leg(this.ph + Math.PI);
    // standing still: weight on one leg now and then, knees soft
    const still = 1 - ss(0.05, 0.6, s), shift = Math.sin(this.t * 0.42) * still;
    tL += still * (0.04 + 0.04 * shift); tR += still * (-0.02 - 0.04 * shift); kL -= still * (0.08 + 0.06 * Math.max(0, -shift)); kR -= still * (0.08 + 0.06 * Math.max(0, shift));
    // in the air: tuck going up, reach for the ground coming down
    const up = cl(b.vy / 5, -1, 1), L = this.lead, air = this.air;
    const atL = L > 0 ? 0.95 * Math.max(0, up) + 0.35 : -0.25 + 0.15 * Math.max(0, -up), akL = L > 0 ? -1.5 * Math.max(0, up) - 0.4 : -0.8 - 0.3 * Math.max(0, up);
    const atR = L > 0 ? -0.25 + 0.15 * Math.max(0, -up) : 0.95 * Math.max(0, up) + 0.35, akR = L > 0 ? -0.8 - 0.3 * Math.max(0, up) : -1.5 * Math.max(0, up) - 0.4;
    tL += (atL - tL) * air; kL += (akL - kL) * air; tR += (atR - tR) * air; kR += (akR - kR) * air;
    // skidding: one leg braced out in front
    tL += sk * (0.55 - tL); kL += sk * (-0.2 - kL); tR += sk * (-0.2 - tR); kR += sk * (-0.9 - kR);
    // crouch and the squash of a landing
    const sq = cl(-drop, 0, 1.4); tL += cr * 0.8 + sq * 0.55; tR += cr * 0.8 + sq * 0.55; kL -= cr * 1.45 + sq * 1.0; kR -= cr * 1.45 + sq * 1.0;
    // ---- torso: bob, twist with the stride, pitch ----
    const bob = w * (0.032 * Math.cos(2 * this.ph) - 0.012) * ss(0.1, 1.2, s) + r * (-0.05 - 0.055 * Math.cos(2 * this.ph)), breath = Math.sin(this.t * 1.8) * 0.006 * still;
    let hipY = bob * (1 - air) + breath - cr * 0.34 - sq * 0.26 + Math.max(0, drop) * 0.04, hipX = -(0.03 * r + cr * 0.32 + sq * 0.25), hipYaw = this.twist.go(Math.sin(this.ph) * a * 0.14 * (1 - air), dt), hipZ = Math.sin(this.ph) * a * 0.035 * w;
    // ---- arms: counter-swing, elbows bending as the pace picks up ----
    const armA = a * (0.75 * w + 1.05 * r), aSwL = -Math.sin(this.ph) * armA, aSwR = Math.sin(this.ph) * armA, elb = 0.22 + w * a * 0.35 + r * 1.25;
    let aL = aSwL + 0.06 + r * 0.12, aR = aSwR + 0.06 + r * 0.12, zL = -0.07 - r * 0.1 - Math.max(0, bank) * 0.3, zR = 0.07 + r * 0.1 + Math.min(0, bank) * 0.3, eL = elb + Math.max(0, -aSwL) * 0.4, eR = elb + Math.max(0, -aSwR) * 0.4;
    // arms out for balance in the air and when skidding, forward when landing heavy
    aL += (-0.5 * Math.max(0, up) - 0.3 - aL) * air * 0.8; aR += (0.5 * Math.max(0, up) + 0.2 - aR) * air * 0.8; zL += (-0.75 - zL) * air * Math.max(0, -up); zR += (0.75 - zR) * air * Math.max(0, -up);
    zL -= sk * 0.7; zR += sk * 0.7; aL += sq * 0.6 + cr * 0.25; aR += sq * 0.6 + cr * 0.25;
    let spin = 0, spinY = 0;
    // ---- whole-body moves ----
    if (b.state === 'slide') { const k = ss(0, 0.12, b.t); tL = tL * (1 - k) + 0.86 * k; kL = kL * (1 - k) - 0.1 * k; tR = tR * (1 - k) + 0.3 * k; kR = kR * (1 - k) - 2.0 * k; hipY -= 0.16 * k; hipX = hipX * (1 - k) + 0.05 * k; aL = aL * (1 - k) + 0.9 * k; eL = 0.6; aR = aR * (1 - k) - 0.2 * k; zR = 0.55; eR = 0.3; }
    if (b.state === 'roll') { const k = cl(b.t / 0.55, 0, 1), e = k * k * (3 - 2 * k), tuck = Math.sin(Math.PI * Math.min(1, k * 1.1)); spin = -TAU * e; spinY = 0.72; tL = tR = 0.3 + 1.45 * tuck; kL = kR = -0.4 - 1.9 * tuck; aL = aR = 0.6 + 0.8 * tuck; eL = eR = 0.6 + 1.0 * tuck; zL = -0.15; zR = 0.15; hipX = -0.5 * tuck; hipY = -0.38 * tuck; }
    if (b.state === 'mantle') { const m = b.m, k = cl(b.t / m.T, 0, 1), reach = 1 - ss(0.0, 0.55, k), push = ss(0.25, 0.7, k) * (1 - ss(0.8, 1, k)); aL = aR = 2.7 * reach + (-0.3) * push + 0.1; eL = eR = 0.2 + 1.2 * push; zL = -0.25; zR = 0.25; tL = 0.3 + 1.2 * push; kL = -0.4 - 1.6 * push; tR = -0.1 + 0.5 * push; kR = -0.6 - 0.6 * push; hipX = -0.35 * push - 0.1; }
    if (b.state === 'climb' && b.cl) { // hand over hand: one arm reaches while the opposite foot pushes
      const c = b.cl, q = (c.dist / 0.85) * Math.PI, sw = Math.sin(q), lp = c.leap > 0 ? c.leap / 0.3 : 0, sideM = Math.min(1, Math.abs(c.vu) / 1.2), still2 = 1 - Math.min(1, (Math.abs(c.vy) + Math.abs(c.vu)) / 0.8), sway = Math.sin(this.t * 1.6) * 0.04 * still2;
      aL = 2.55 + 0.45 * sw + 0.35 * lp; aR = 2.55 - 0.45 * sw + 0.35 * lp; eL = 0.35 + 0.75 * Math.max(0, -sw) * (1 - lp); eR = 0.35 + 0.75 * Math.max(0, sw) * (1 - lp); zL = -0.22 - 0.35 * sideM; zR = 0.22 + 0.35 * sideM;
      tL = 0.75 - 0.55 * sw - 0.5 * lp; tR = 0.75 + 0.55 * sw - 0.5 * lp; kL = -1.25 - 0.55 * Math.max(0, -sw) + 0.9 * lp; kR = -1.25 - 0.55 * Math.max(0, sw) + 0.9 * lp; hipX = 0.05; hipY = -0.05 + sway; hipYaw = 0.08 * sw * (1 - sideM); }
    // ---- the head keeps its eyes level and looks where you look ----
    const hy = this.headY.go(cl(wrap(look - b.face), -1.0, 1.0) * 0.7 * (b.state === 'move' ? 1 : 0.2), dt);
    // ---- apply ----
    p.bank.rotation.set(-lean, 0, bank); p.spin.position.y = spinY; p.spin.rotation.x = spin;
    // an archer stands side-on to the target: the body turns, the feet turn back toward where they're walking
    const mov = ss(0.2, 1.5, s), aY = -1.15 * aim * (1 - 0.45 * mov); this.aimYaw = (this.aimYaw || 0) + (aY - (this.aimYaw || 0)) * Math.min(1, dt * 10); hipYaw += this.aimYaw;
    p.hips.position.y = hipY - spinY; p.hips.rotation.set(hipX, hipYaw, hipZ);
    const sd = (this.side || 0) * a, ab = Math.sin(this.ph) * sd * 0.55; const ly = -this.aimYaw * (0.4 + 0.5 * mov); p.lL.rotation.set(tL * (1 - Math.abs(this.side || 0) * 0.55), ly, -0.03 - 0.04 * still - ab); p.lR.rotation.set(tR * (1 - Math.abs(this.side || 0) * 0.55), ly, 0.03 + 0.04 * still - ab); p.kL.rotation.x = Math.min(0, kL); p.kR.rotation.x = Math.min(0, kR);
    p.aL.rotation.set(aL, 0, zL); p.aR.rotation.set(aR, 0, zR); p.fL.rotation.x = eL; p.fR.rotation.x = eR;
    p.head.rotation.set(b.state === 'climb' ? 0.35 : cl(pitch * 0.45 + lean * 0.8 - hipX * 0.8, -0.5, 0.6), b.state === 'climb' ? 0 : hy - hipYaw * 0.8, -bank * 0.6);
    return { bob: hipY + spinY * 0, lean, bank, drop };
  }
}
