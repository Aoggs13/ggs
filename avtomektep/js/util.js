/* Ортақ көмекші функциялар, баптаулар мен сақтау */
'use strict';
window.G = { maps: {} };

G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
G.lerp = (a, b, t) => a + (b - a) * t;
G.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
G.rand = (a, b) => a + Math.random() * (b - a);
G.smooth = (t) => { t = G.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
G.angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
G.$ = (s, el) => (el || document).querySelector(s);
G.$$ = (s, el) => Array.from((el || document).querySelectorAll(s));

const SAVE_KEY = 'avtodromkz.v1';
G.defaults = {
  steer: 'wheel', gearbox: 'auto', sens: 1, volume: 0.8, quality: 'mid',
  carId: 'cobalt', cars: {}, pddPassed: false, pddBest: 0, unlocked: false,
  night: false, rain: false, bestLap: 0, bestExam: 0, raceMode: 'time'
};
G.save = Object.assign({}, G.defaults);
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) Object.assign(G.save, JSON.parse(raw));
} catch (e) { /* сақтау қолжетімсіз */ }
G.persist = () => {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { /* ignore */ }
};

/* Бағыт: heading=0 → +Z. Алға вектор (sin,cos), оң жақ (-cos,sin) */
G.local2world = (x, z, h, right, fwd) => ({
  x: x - Math.cos(h) * right + Math.sin(h) * fwd,
  z: z + Math.sin(h) * right + Math.cos(h) * fwd
});
G.world2local = (x, z, h, px, pz) => {
  const dx = px - x, dz = pz - z;
  return { r: -dx * Math.cos(h) + dz * Math.sin(h), f: dx * Math.sin(h) + dz * Math.cos(h) };
};

/* Екі бағытталған тіктөртбұрыштың қиылысуы (SAT). a, b: {x,z,hw,hd,a} */
G.obbHit = (a, b) => {
  const axes = [];
  for (const o of [a, b]) {
    axes.push([-Math.cos(o.a), Math.sin(o.a)], [Math.sin(o.a), Math.cos(o.a)]);
  }
  const radius = (o, ax) =>
    Math.abs(-Math.cos(o.a) * ax[0] + Math.sin(o.a) * ax[1]) * o.hw +
    Math.abs(Math.sin(o.a) * ax[0] + Math.cos(o.a) * ax[1]) * o.hd;
  let best = 1e9, nx = 0, nz = 0;
  for (const ax of axes) {
    const d = (a.x - b.x) * ax[0] + (a.z - b.z) * ax[1];
    const over = radius(a, ax) + radius(b, ax) - Math.abs(d);
    if (over <= 0) return null;
    if (over < best) { best = over; const s = d < 0 ? -1 : 1; nx = ax[0] * s; nz = ax[1] * s; }
  }
  return { nx, nz, depth: best };
};

/* Шеңбер мен тіктөртбұрыш: қалыпты вектор шеңберден көлікке қарай */
G.circleHit = (box, cx, cz, r) => {
  const p = G.world2local(box.x, box.z, box.a, cx, cz);
  const qr = G.clamp(p.r, -box.hw, box.hw), qf = G.clamp(p.f, -box.hd, box.hd);
  let dr = qr - p.r, df = qf - p.f;
  let d = Math.hypot(dr, df);
  if (d >= r) return null;
  if (d < 1e-4) { dr = -p.r; df = -p.f; d = Math.hypot(dr, df) || 1; }
  const n = G.local2world(0, 0, box.a, dr / d, df / d);
  return { nx: n.x, nz: n.z, depth: r - d };
};

G.fmtTime = (s) => {
  const m = Math.floor(s / 60);
  return m + ':' + (s % 60).toFixed(1).padStart(4, '0');
};
