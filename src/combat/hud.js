// What sits over the view while you fight: a reticle that closes as the string comes back and flashes at full draw,
// a mark when an arrow lands (a sharper one for a head, a cross for a kill), the quiver, how hurt you are, which way it came from,
// and over each raider who has noticed you a ? (wondering) or ! (seen you).
import * as THREE from 'three/webgpu';
const CSS = `
#hud{position:fixed;inset:0;pointer-events:none;z-index:4;font:600 13px Inter,system-ui,sans-serif;color:#efe7d4}
#ret{position:absolute;left:50%;top:50%;width:0;height:0}
#ret i{position:absolute;border:1.5px solid #f3ead8cc;border-radius:50%;transform:translate(-50%,-50%);transition:opacity .15s;box-shadow:0 0 2px #0008}
#ret b{position:absolute;width:3px;height:3px;background:#f3ead8;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 2px #000}
#ret.full i{border-color:#ffd98a;box-shadow:0 0 6px #ffcf6a}
#hit{position:absolute;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%) rotate(45deg);opacity:0}
#hit:before,#hit:after{content:'';position:absolute;background:#fff;box-shadow:0 0 2px #000}
#hit:before{left:12px;top:0;width:2px;height:26px}#hit:after{top:12px;left:0;height:2px;width:26px}
#hit.head:before,#hit.head:after{background:#ffd27a}#hit.kill:before,#hit.kill:after{background:#ff6a52}
#quiv{position:absolute;right:18px;top:64px;text-align:right;text-shadow:0 1px 2px #000;line-height:1.5}
#quiv span{opacity:.55}#quiv span.on{opacity:1;color:#ffe0a0}
#hp{position:absolute;left:18px;top:64px;width:180px;height:6px;background:#0009;border-radius:3px;overflow:hidden}#hp i{display:block;height:100%;background:#d8cfbd;width:100%;transition:width .2s}
#hurt{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,#7a0d0599 100%);opacity:0;transition:opacity .4s}
#dirs{position:absolute;left:50%;top:50%}#dirs i{position:absolute;width:44px;height:6px;margin:-3px 0 0 -22px;background:#e2412b;border-radius:3px;opacity:0;transition:opacity .6s}
.mark{position:absolute;transform:translate(-50%,-100%);font:800 18px Inter,system-ui,sans-serif;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .25s}
.mark.q{color:#f2e8cf}.mark.x{color:#ff5a3c}
#storm{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:4px 12px;border-radius:12px;background:#0007;text-shadow:0 1px 2px #000;letter-spacing:.02em;transition:color .5s,background .5s}
#storm.rising{color:#ffd58a}#storm.storm{color:#ffb070;background:#3a1d0caa}
#expo{position:absolute;left:18px;top:76px;width:180px;height:4px;background:#0008;border-radius:2px;overflow:hidden;opacity:0;transition:opacity .4s}#expo i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d9a35c,#c2552c)}
#sand{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 35%,#8a6238cc 100%);opacity:0;transition:opacity .5s}
#dead{position:absolute;inset:0;background:#05080b;opacity:0;transition:opacity 1.2s;display:flex;align-items:center;justify-content:center;font:600 22px Inter,system-ui,sans-serif;color:#d9d2c3}
`;
export class Hud {
  constructor() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const h = document.createElement('div'); h.id = 'hud'; h.innerHTML = '<div id="sand"></div><div id="storm"></div><div id="expo"><i></i></div><div id="hurt"></div><div id="dirs"></div><div id="ret"><i></i><b></b></div><div id="hit"></div><div id="quiv"></div><div id="hp"><i></i></div><div id="dead"></div>'; document.body.appendChild(h);
    this.el = h; this.ret = h.querySelector('#ret'); this.ring = this.ret.querySelector('i'); this.hitEl = h.querySelector('#hit'); this.quiv = h.querySelector('#quiv'); this.hpEl = h.querySelector('#hp i'); this.hurtEl = h.querySelector('#hurt'); this.dirs = h.querySelector('#dirs'); this.deadEl = h.querySelector('#dead');
    this.stormEl = h.querySelector('#storm'); this.expoEl = h.querySelector('#expo'); this.expoBar = this.expoEl.querySelector('i'); this.sandEl = h.querySelector('#sand');
    this.hitT = 0; this.marks = new Map(); this.dirList = []; this.V = new THREE.Vector3();
  }
  storm(S) { // the clock, how full of sand you are, and the dust closing in round the edges
    const t = S.label(); if (this.stormEl.textContent !== t) this.stormEl.textContent = t; this.stormEl.className = S.phase;
    this.expoEl.style.opacity = S.exposure > 0.5 ? 1 : 0; this.expoBar.style.width = S.exposure.toFixed(1) + '%'; this.sandEl.style.opacity = Math.max(0, (S.exposure - 40) / 60).toFixed(2);
  }
  reticle(aim, power, full, sway, cam) { const show = aim > 0.4; this.ret.style.opacity = show ? 1 : 0; const r = 7 + 32 * (1 - power); this.ring.style.width = this.ring.style.height = 2 * r + 'px'; this.ret.classList.toggle('full', full); const px = (sway[0] / (cam.fov * Math.PI / 180)) * innerHeight, py = (sway[1] / (cam.fov * Math.PI / 180)) * innerHeight; this.ret.style.transform = `translate(${-px}px,${-py}px)`; }
  hit(head, kill) { this.hitT = kill ? 0.5 : 0.28; this.hitEl.className = kill ? 'kill' : head ? 'head' : ''; }
  quiver(q, cur, labels) { this.quiv.innerHTML = Object.keys(labels).filter((k) => q[k] !== undefined).map((k) => `<span class="${k === cur ? 'on' : ''}">${labels[k]} ${q[k]}</span>`).join('<br>'); }
  health(hp) { this.hpEl.style.width = Math.max(0, hp) + '%'; this.hpEl.style.background = hp < 35 ? '#e0734f' : '#d8cfbd'; }
  hurt(k, ang) { this.hurtEl.style.transition = 'none'; this.hurtEl.style.opacity = Math.min(1, 0.4 + k); requestAnimationFrame(() => { this.hurtEl.style.transition = 'opacity .9s'; this.hurtEl.style.opacity = 0; });
    if (ang != null) { const i = document.createElement('i'); i.style.transform = `rotate(${ang - Math.PI / 2}rad) translateX(90px)`; this.dirs.appendChild(i); requestAnimationFrame(() => { i.style.opacity = 0.9; setTimeout(() => { i.style.opacity = 0; setTimeout(() => i.remove(), 700); }, 700); }); } }
  dead(on, text) { this.deadEl.style.opacity = on ? 0.85 : 0; this.deadEl.textContent = text || ''; }
  // ? and ! over the raiders who have noticed you
  marks2(list, cam, pl) { const V = this.V;
    for (const m of list) { let e = this.marks.get(m); if (!e) { e = document.createElement('div'); e.className = 'mark'; this.el.appendChild(e); this.marks.set(m, e); }
      const d = Math.hypot(m.b.x - pl.x, m.b.z - pl.z), show = m.alive && d < 70 && (m.state === 'combat' ? m.t < 2.5 : m.aware > 0.3);
      if (!show) { e.style.opacity = 0; continue; } V.set(m.b.x, m.b.ry + 2.25, m.b.z).project(cam); if (V.z > 1) { e.style.opacity = 0; continue; }
      e.textContent = m.state === 'combat' ? '!' : '?'; e.className = 'mark ' + (m.state === 'combat' ? 'x' : 'q'); e.style.left = ((V.x + 1) / 2) * innerWidth + 'px'; e.style.top = ((1 - V.y) / 2) * innerHeight + 'px'; e.style.opacity = m.state === 'combat' ? 1 : 0.4 + 0.6 * m.aware; }
    for (const [m, e] of this.marks) if (!list.includes(m)) { e.remove(); this.marks.delete(m); } }
  tick(dt) { this.hitT = Math.max(0, this.hitT - dt); this.hitEl.style.opacity = this.hitT > 0 ? 1 : 0; }
}
