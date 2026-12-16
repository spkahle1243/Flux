// Plays the game headlessly: the loop is stopped and stepped by hand.
import { open } from './shot.mjs';
export const start = async (o = {}) => {
  const { b, p } = await open(process.cwd() + '/dist/index.html', o); await p.waitForFunction('window.FLUX&&FLUX.app.world', null, { timeout: 90000 });
  const g = { b, p, ev: (f, a) => p.evaluate(f, a), shot: async (n) => { await p.evaluate(() => { const a = FLUX.app; a.resize(); if (a.titled) a.titleCam(a.world, 3); else a.world.render(a.R, 0.016); a.ui.frame(0.25); document.getElementById('fade').classList.remove('on'); }); await p.waitForTimeout(60); await p.screenshot({ path: `shots/${n}.png` }); } };
  await p.evaluate(() => { const a = FLUX.app; a.hold = true; a.fade = (t, fn) => { fn(); a.resize(); a.hold = true; }; window.step = (secs) => { const w0 = a.world; let n = Math.round(secs * 60); while (n-- > 0) { if (a.ui.open || a.world !== w0) return 'stopped ' + n; a.tick(1 / 60, a.input, a.world); if (a.world === w0) w0.player.camera(a.cam, 1 / 60); } return 'ok'; }; window.I = a.input; });
  return g;
};
