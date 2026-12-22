// Keyboard, mouse and touch, turned into the same handful of actions.
const MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'crouch', KeyX: 'dodge', AltLeft: 'dodge', KeyE: 'use', KeyR: 'reload', KeyV: 'view', KeyQ: 'payload', KeyF: 'melee', KeyG: 'guard', KeyL: 'lantern', KeyK: 'storm', Digit1: 's1', Digit2: 's2', Digit3: 's3', Tab: 'bag', KeyI: 'bag', KeyM: 'map', Escape: 'pause', KeyP: 'pause' };
export class Input {
  constructor(el) {
    this.el = el; this.down = new Set(); this.edge = new Set(); this.dx = this.dy = 0; this.mx = this.mz = 0; this.fire = false; this.aim = false; this.locked = false; this.wantLock = false; this.touch = false; this.on = false; this.free = false;
    const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '');
    addEventListener('keydown', (e) => { const a = MAP[e.code]; if (!a || typing(e)) return; if (this.on || a === 'bag' || a === 'pause' || a === 'map') if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'AltLeft'].includes(e.code) && (this.on || e.code === 'Tab')) e.preventDefault(); if (!e.repeat) { this.down.add(a); this.edge.add(a); } });
    addEventListener('keyup', (e) => { const a = MAP[e.code]; if (a) this.down.delete(a); });
    addEventListener('blur', () => { this.down.clear(); this.fire = this.aim = false; });
    el.addEventListener('mousedown', (e) => { if (!this.on) return; if (!this.locked && !this.free) { this.lock(); return; } if (e.button === 0) this.fire = true; if (e.button === 2) this.aim = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.fire = false; if (e.button === 2) this.aim = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { if (this.on) this.edge.add(e.deltaY > 0 ? 'next' : 'prev'); }, { passive: true });
    addEventListener('mousemove', (e) => { if (this.on && (this.locked || this.free) && !this.touch) { this.dx += clampM(e.movementX); this.dy += clampM(e.movementY); } });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked) { this.ever = true; this.fails = 0; if (!this.on) this.unlock(); } else if (was && this.on && !this.mine) this.edge.add('pause'); if (!this.locked) this.mine = false; });
    document.addEventListener('pointerlockerror', () => this.refused());
    addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true });
  }
  // Browsers refuse for a moment after Escape. Only give up on it if it has never worked.
  refused() { this.fails = (this.fails || 0) + 1; if (!this.ever && this.fails > 1) this.free = true; }
  lock() { if (this.touch || this.locked) return; try { const p = this.el.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); if (!this.el.requestPointerLock) this.free = true; } catch { this.free = true; } }
  unlock() { if (this.locked) try { this.mine = true; document.exitPointerLock(); } catch { /* already free */ } }
  hit(a) { if (this.edge.has(a)) { this.edge.delete(a); return true; } return false; }
  held(a) { return this.down.has(a); }
  axis() { let x = this.mx + (this.held('r') ? 1 : 0) - (this.held('l') ? 1 : 0), z = this.mz + (this.held('f') ? 1 : 0) - (this.held('b') ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } return [x, z]; }
  look() { const r = [this.dx, this.dy]; this.dx = this.dy = 0; return r; }
  flush() { this.edge.clear(); this.dx = this.dy = 0; }
  clear() { this.flush(); this.down.clear(); this.fire = this.aim = false; this.mx = this.mz = 0; }
}
const clampM = (v) => Math.max(-120, Math.min(120, v || 0));
