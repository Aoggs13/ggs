/* Көліктердің сипаттамалары және процедуралық 3D модельдері */
'use strict';
(() => {
  const T = THREE;
  const gfx = G.gfx;

  /* body: [z, биіктік] корпус сызығы; glass: артқы әйнек → шатыр → алдыңғы әйнек */
  G.cars = [
    { id: 'cobalt', name: 'Chevrolet Cobalt', tag: 'Қала седаны', L: 4.48, W: 1.76, wb: 2.62, ax: 1.36, wr: 0.32, ride: 0.22,
      body: [[-2.24, 0.8], [-2.17, 1.0], [-1.55, 1.05], [-0.6, 0.99], [0.95, 0.97], [1.75, 0.87], [2.12, 0.77], [2.24, 0.62]],
      glass: [[-1.62, 1.04], [-0.85, 1.44], [-0.3, 1.5], [0.22, 1.46], [1.1, 0.95]],
      accel: 3.2, top: 47, grip: 0.95, steer: 0.62, drive: 'fwd', color: '#e8eaec', trim: '#2a2c31', seat: '#3a3d43',
      grille: 'cobalt', sound: { cyl: 4, tone: 240, bright: 0.13, vol: 0.17, grit: 2.2, detune: 1.01, horn: 410 } },
    { id: 'camry', name: 'Toyota Camry 70', tag: 'Бизнес седан', L: 4.89, W: 1.84, wb: 2.83, ax: 1.5, wr: 0.34, ride: 0.2,
      body: [[-2.44, 0.76], [-2.37, 0.99], [-1.75, 1.03], [-0.7, 0.95], [1.0, 0.93], [2.0, 0.82], [2.35, 0.7], [2.44, 0.55]],
      glass: [[-1.85, 1.0], [-0.95, 1.38], [-0.3, 1.45], [0.25, 1.41], [1.22, 0.91]],
      accel: 4.2, top: 58, grip: 1.0, steer: 0.6, drive: 'fwd', color: '#15171a', trim: '#1d1b1a', seat: '#8a6a4c',
      grille: 'camry', sound: { cyl: 4, tone: 210, bright: 0.11, vol: 0.16, grit: 1.8, detune: 1.005, horn: 370 } },
    { id: 'lx570', name: 'Lexus LX 570', tag: 'Үлкен жолсерік', L: 5.08, W: 1.98, wb: 2.85, ax: 1.55, wr: 0.43, ride: 0.36,
      body: [[-2.54, 0.9], [-2.49, 1.24], [-2.0, 1.27], [1.05, 1.24], [1.4, 1.2], [2.3, 1.11], [2.48, 0.98], [2.54, 0.8]],
      glass: [[-2.47, 1.26], [-2.28, 1.82], [-1.5, 1.91], [0.42, 1.87], [1.22, 1.21]],
      accel: 4.4, top: 61, grip: 0.9, steer: 0.56, drive: 'awd', color: '#f2f2ee', trim: '#2b211b', seat: '#b89a77',
      grille: 'lexus', flare: true, sound: { cyl: 8, tone: 170, bright: 0.09, vol: 0.19, grit: 2.8, detune: 1.015, horn: 320 } },
    { id: 'gclass', name: 'Mercedes-Benz G 63', tag: 'Аңызға айналған джип', L: 4.87, W: 1.98, wb: 2.89, ax: 1.5, wr: 0.43, ride: 0.38,
      body: [[-2.36, 0.72], [-2.34, 1.22], [-1.0, 1.23], [1.05, 1.22], [1.2, 1.24], [2.24, 1.2], [2.36, 1.12], [2.42, 0.86]],
      glass: [[-2.32, 1.24], [-2.27, 1.92], [-0.8, 1.97], [0.72, 1.93], [1.02, 1.22]],
      accel: 6.0, top: 62, grip: 0.9, steer: 0.55, drive: 'awd', color: '#3c4043', trim: '#141416', seat: '#6e1f1f',
      grille: 'merc', boxy: true, flare: true, spare: true, sound: { cyl: 8, tone: 190, bright: 0.12, vol: 0.21, grit: 4, detune: 1.02, horn: 300 } },
    { id: 'eclass', name: 'Mercedes-Benz E-Class', tag: 'Премиум седан', L: 4.95, W: 1.86, wb: 2.94, ax: 1.58, wr: 0.35, ride: 0.2,
      body: [[-2.47, 0.72], [-2.41, 0.96], [-1.8, 1.01], [-0.7, 0.95], [1.05, 0.93], [2.1, 0.8], [2.4, 0.7], [2.47, 0.52]],
      glass: [[-1.78, 0.99], [-0.9, 1.4], [-0.25, 1.46], [0.3, 1.41], [1.22, 0.92]],
      accel: 4.9, top: 68, grip: 1.07, steer: 0.6, drive: 'rwd', color: '#1c2a44', trim: '#121214', seat: '#2b2b30',
      grille: 'merc', sound: { cyl: 6, tone: 220, bright: 0.11, vol: 0.16, grit: 2, detune: 1.008, horn: 350 } },
    { id: 'supra', name: 'Toyota Supra GR', tag: 'Дрифт спорткары', L: 4.38, W: 1.86, wb: 2.47, ax: 1.3, wr: 0.34, ride: 0.17,
      body: [[-2.19, 0.66], [-2.12, 0.98], [-1.7, 0.98], [-0.9, 0.9], [0.6, 0.84], [1.6, 0.77], [2.05, 0.66], [2.19, 0.46]],
      glass: [[-1.58, 0.95], [-0.75, 1.25], [-0.35, 1.29], [0.05, 1.23], [0.86, 0.82]],
      accel: 6.5, top: 69, grip: 1.12, steer: 0.63, drive: 'rwd', color: '#d3121f', trim: '#151515', seat: '#8d1018',
      grille: 'sport', spoiler: true, sound: { cyl: 6, tone: 300, bright: 0.17, vol: 0.19, grit: 4.5, detune: 1.012, horn: 440 } },
    { id: 'porsche', name: 'Porsche 911 GT', tag: 'Жарыс чемпионы', L: 4.52, W: 1.87, wb: 2.45, ax: 1.26, wr: 0.35, ride: 0.17,
      body: [[-2.26, 0.6], [-2.2, 0.86], [-1.6, 0.93], [-0.9, 0.89], [0.8, 0.83], [1.5, 0.8], [2.05, 0.68], [2.26, 0.46]],
      glass: [[-1.78, 0.91], [-0.6, 1.26], [-0.15, 1.3], [0.25, 1.25], [1.08, 0.82]],
      accel: 7.6, top: 83, grip: 1.25, steer: 0.6, drive: 'rwd', color: '#f5b800', trim: '#101012', seat: '#222226',
      grille: 'porsche', spoiler: true, sound: { cyl: 6, tone: 340, bright: 0.2, vol: 0.19, grit: 5, detune: 1.006, horn: 460 } }
  ];
  G.carById = (id) => G.cars.find((c) => c.id === id) || G.cars[0];

  G.paints = ['#e8eaec', '#15171a', '#8d949c', '#3c4043', '#d3121f', '#1c2a44', '#00a6c4', '#f5b800', '#1f5c3a', '#5b1e6e'];
  G.rimColors = ['#cfd3d8', '#4a4e55', '#111214', '#c8a24a'];
  G.tints = [0, 0.35, 0.65, 0.9];
  G.carCfg = (id) => Object.assign({ color: G.carById(id).color, rim: 0, rimColor: G.rimColors[0], tint: 0.35 }, G.save.cars[id]);

  /* Сызық нүктелері арасында интерполяция */
  const curve = (pts, z) => {
    if (z <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (z <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        return G.lerp(a[1], b[1], (z - a[0]) / (b[0] - a[0]));
      }
    }
    return pts[pts.length - 1][1];
  };

  /* Көлденең қималарды қосып тегіс бет жасайды */
  function loft(zs, ringFn) {
    const pos = [], idx = [];
    let n = 0;
    zs.forEach((z) => {
      const half = ringFn(z);
      const ring = half.concat(half.slice(1, -1).reverse().map((p) => [-p[0], p[1]]));
      n = ring.length;
      for (const p of ring) pos.push(p[0], p[1], z);
    });
    for (let i = 0; i < zs.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
        idx.push(a, d, c, a, b, d);
      }
    }
    const cap = (i, flip) => {
      const base = pos.length / 3;
      let cy = 0;
      for (let j = 0; j < n; j++) cy += pos[(i * n + j) * 3 + 1];
      pos.push(0, cy / n, zs[i]);
      for (let j = 0; j < n; j++) pos.push(pos[(i * n + j) * 3], pos[(i * n + j) * 3 + 1], zs[i]);
      for (let j = 0; j < n; j++) {
        const a = base + 1 + j, b = base + 1 + ((j + 1) % n);
        if (flip) idx.push(base, b, a); else idx.push(base, a, b);
      }
    };
    cap(0, true); cap(zs.length - 1, false);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  const span = (a, b, step) => {
    const n = Math.max(2, Math.ceil((b - a) / step)), out = [];
    for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n);
    return out;
  };

  /* Екі нүкте арасындағы арқалық */
  function beam(p1, p2, w, h) {
    const a = new T.Vector3(...p1), b = new T.Vector3(...p2);
    const g = new T.BoxGeometry(w, h, a.distanceTo(b));
    const o = new T.Object3D();
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.lookAt(b);
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    return g;
  }

  const plateTex = () => gfx.canvasTex(256, 64, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#111'; c.lineWidth = 5; c.strokeRect(3, 3, 250, 58);
    c.fillStyle = '#00afca'; c.fillRect(8, 9, 30, 20);
    c.fillStyle = '#fec50c'; c.beginPath(); c.arc(23, 19, 5, 0, 7); c.fill();
    c.fillStyle = '#111'; c.font = '700 16px Arial'; c.fillText('KZ', 12, 50);
    c.font = '700 42px Oswald, Arial Narrow, sans-serif'; c.fillText('777 QAZ', 48, 47);
    c.fillRect(202, 6, 3, 52); c.fillText('01', 211, 47);
  });

  function makeWheel(spec, rimStyle, mats, side) {
    const spin = new T.Group();
    const r = spec.wr, w = spec.wr * 0.68;
    const prof = [[r * 0.64, -w / 2], [r * 0.9, -w / 2], [r * 0.985, -w * 0.36], [r, -w * 0.2], [r, w * 0.2], [r * 0.985, w * 0.36], [r * 0.9, w / 2], [r * 0.64, w / 2]]
      .map((p) => new T.Vector2(p[0], p[1]));
    const tire = new T.LatheGeometry(prof, 26); tire.rotateZ(Math.PI / 2);
    const b = new gfx.Batch();
    b.add(tire, mats.tire);
    const face = side * w * 0.38;
    const lip = new T.TorusGeometry(r * 0.64, r * 0.045, 6, 28); lip.rotateY(Math.PI / 2);
    b.add(lip, mats.rim, face, 0, 0);
    const barrel = new T.CylinderGeometry(r * 0.63, r * 0.63, w * 0.82, 24, 1, true); barrel.rotateZ(Math.PI / 2);
    b.add(barrel, mats.dark);
    const disc = new T.CylinderGeometry(r * 0.47, r * 0.47, 0.03, 20); disc.rotateZ(Math.PI / 2);
    b.add(disc, mats.steel, -side * w * 0.05, 0, 0);
    const spokes = [5, 10, 7, 14][rimStyle] || 5;
    const sw = [r * 0.17, r * 0.07, r * 0.11, r * 0.045][rimStyle] || r * 0.15;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const s = gfx.box(0.035, r * 0.56, sw);
      b.add(s, mats.rim, face - side * 0.01, Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, 0, a, 0);
      if (rimStyle === 2) b.add(s, mats.rim, face - side * 0.03, Math.cos(a + 0.2) * r * 0.34, Math.sin(a + 0.2) * r * 0.34, 0, a + 0.2, 0);
    }
    const hub = new T.CylinderGeometry(r * 0.14, r * 0.17, 0.06, 12); hub.rotateZ(Math.PI / 2);
    b.add(hub, mats.rim, face + side * 0.005, 0, 0);
    b.build(spin);
    return spin;
  }

  /*
   * opts: {color, rim, rimColor, tint, lite, noInterior}
   * lite — трафик пен боттарға арналған жеңіл модель
   */
  G.buildCar = (spec, opts) => {
    const o = Object.assign(G.carCfg(spec.id), opts);
    const lite = !!o.lite;
    const halfL = spec.L / 2, halfW = spec.W / 2;
    const gl = spec.glass, belt = gl[4][1], roofY = gl[2][1];
    const paint = lite
      ? new T.MeshStandardMaterial({ color: o.color, roughness: 0.35, metalness: 0.45 })
      : new T.MeshPhysicalMaterial({ color: o.color, roughness: 0.32, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15 });
    const mats = {
      paint,
      glass: lite ? gfx.std(0x16202b, { roughness: 0.08, metalness: 0.8 })
        : new T.MeshStandardMaterial({ color: 0x35536b, roughness: 0.03, metalness: 0.9, envMapIntensity: 2.2, transparent: true, opacity: 0.6 + o.tint * 0.38, depthWrite: false }),
      dark: gfx.std(0x0d0e10, { roughness: 0.6 }),
      tire: gfx.std(0x121213, { roughness: 0.92 }),
      chrome: gfx.std(0xd9dde2, { roughness: 0.18, metalness: 1 }),
      steel: gfx.std(0x83878d, { roughness: 0.4, metalness: 0.9 }),
      rim: gfx.std(o.rimColor, { roughness: 0.28, metalness: 0.92 }),
      head: gfx.std(0xdfe8f0, { emissive: 0xfff6dc, emissiveIntensity: 0.15, roughness: 0.1, metalness: 0.6 }),
      tail: gfx.std(0x7a0a10, { emissive: 0xff1822, emissiveIntensity: 0.25, roughness: 0.25 }),
      rev: gfx.std(0xcccccc, { emissive: 0xffffff, emissiveIntensity: 0 }),
      blL: gfx.std(0xa85a00, { emissive: 0xffa200, emissiveIntensity: 0, roughness: 0.3 }),
      blR: gfx.std(0xa85a00, { emissive: 0xffa200, emissiveIntensity: 0, roughness: 0.3 }),
      seat: gfx.std(spec.seat, { roughness: 0.75 })
    };

    if (lite) {
      /* алыстағы көліктерде материал саны аз — кадр жиілігі үшін */
      mats.chrome = mats.steel = mats.rim;
      mats.tire = mats.seat = mats.dark;
      mats.rev = mats.blL = mats.blR = mats.head;
    }

    const group = new T.Group();      // әлемдегі орны
    const chassis = new T.Group();    // амортизацияға байланысты шайқалады
    const exterior = new T.Group();
    group.add(chassis); chassis.add(exterior);

    const b = new gfx.Batch();
    const archR = spec.wr + 0.075;
    const axles = [spec.ax, spec.ax - spec.wb];
    const bottom = (z) => {
      let y = spec.ride;
      for (const a of axles) {
        const d = Math.abs(z - a);
        if (d < archR) y = Math.max(y, spec.wr + Math.sqrt(archR * archR - d * d));
      }
      return y;
    };
    const widthAt = (z) => halfW * (1 - (spec.boxy ? 0.035 : 0.15) * Math.pow(Math.abs(z / halfL), 6));
    const step = lite ? 0.3 : 0.085;
    let zs = span(-halfL, halfL, step);
    for (const a of axles) zs.push(a - archR, a - archR + 0.02, a, a + archR - 0.02, a + archR);
    zs = zs.filter((z) => z >= -halfL && z <= halfL).sort((p, q) => p - q).filter((z, i, arr) => !i || z - arr[i - 1] > 0.012);

    const ringBody = (z) => {
      const w = widthAt(z), yb = bottom(z), yt = Math.max(curve(spec.body, z), yb + 0.14);
      const y = (v) => G.clamp(v, yb, yt);
      return [[0, yb], [w * 0.82, yb], [w * 0.95, y(yb + 0.035)], [w * 0.995, y(yb + 0.13)], [w, y(Math.max(yb + 0.17, yt - 0.27))],
        [w * 0.975, y(yt - 0.1)], [w * 0.935, y(yt - 0.035)], [w * 0.84, yt], [w * 0.45, yt + 0.02], [0, yt + 0.028]];
    };
    b.add(loft(zs, ringBody), mats.paint);

    /* Әйнек бөлігі */
    const topHalf = halfW * (spec.boxy ? 0.89 : 0.73);
    const gzs = span(gl[0][0], gl[4][0], lite ? 0.35 : 0.13).concat([gl[1][0], gl[3][0]]).sort((p, q) => p - q);
    const widthTop = (z) => {
      const base = widthAt(z) * 0.91;
      const k = G.clamp((curve(gl, z) - curve(spec.body, z)) / (roofY - belt), 0, 1);
      return G.lerp(base, topHalf, k);
    };
    const ringGlass = (z) => {
      const yb = curve(spec.body, z) - 0.02, yt = Math.max(curve(gl, z), yb + 0.02);
      const wb = widthAt(z) * 0.91, wt = widthTop(z);
      return [[0, yb], [wb, yb], [G.lerp(wb, wt, 0.7), G.lerp(yb, yt, 0.72)], [wt * 0.95, yt - 0.012], [wt * 0.7, yt + 0.008], [0, yt + 0.016]];
    };
    /* Шатыр мен тіреулер */
    const rz = span(gl[1][0] - 0.04, gl[3][0] + 0.03, lite ? 0.35 : 0.15);
    b.add(loft(rz, (z) => {
      const yt = curve(gl, z), wt = widthTop(z);
      return [[0, yt - 0.015], [wt * 0.93, yt - 0.04], [wt * 0.99, yt - 0.012], [wt * 0.75, yt + 0.024], [0, yt + 0.038]];
    }), mats.paint);
    const pt = (i, s) => [s * widthTop(gl[i][0]) * 0.97, gl[i][1] - 0.012, gl[i][0]];
    const base = (z, s) => [s * widthAt(z) * 0.915, curve(spec.body, z) - 0.01, z];
    for (const s of [-1, 1]) {
      b.add(beam(base(gl[4][0], s), pt(3, s), 0.06, 0.06), mats.paint);
      b.add(beam(base(gl[0][0], s), pt(1, s), 0.07, spec.boxy ? 0.14 : 0.1), mats.paint);
      const zb = G.lerp(gl[1][0], gl[3][0], 0.45);
      b.add(beam(base(zb, s), [s * widthTop(zb) * 0.975, curve(gl, zb) - 0.02, zb], 0.05, 0.09), mats.dark);
      b.add(beam(pt(1, s), pt(2, s), 0.05, 0.05), mats.paint);
      b.add(beam(pt(2, s), pt(3, s), 0.05, 0.05), mats.paint);
      /* есік тұтқалары, астыңғы жиек */
      b.add(gfx.box(0.025, 0.035, 0.16), mats.chrome, s * (halfW + 0.004), belt - 0.14, zb + 0.22);
      b.add(gfx.box(0.025, 0.035, 0.16), mats.chrome, s * (halfW + 0.004), belt - 0.14, zb - 0.68);
      b.add(gfx.box(0.07, spec.flare ? 0.09 : 0.06, spec.wb - archR * 2), mats.dark, s * (halfW - 0.015), spec.ride + 0.045, spec.ax - spec.wb / 2);
      if (!lite) b.add(gfx.box(0.012, 0.012, spec.wb + 0.5), mats.chrome, s * widthAt(0) * 0.93, belt - 0.025, spec.ax - spec.wb / 2);
      /* айналар */
      const mz = gl[4][0] - 0.12, mx = s * (widthAt(mz) + 0.12);
      b.add(gfx.box(0.16, 0.035, 0.07), mats.dark, mx - s * 0.08, belt + 0.02, mz);
      b.add(gfx.box(0.2, 0.13, 0.11), mats.paint, mx, belt + 0.08, mz);
      b.add(gfx.box(0.17, 0.1, 0.012), mats.chrome, mx, belt + 0.08, mz - 0.062);
      b.add(gfx.box(0.12, 0.022, 0.025), s > 0 ? mats.blL : mats.blR, mx + s * 0.04, belt + 0.075, mz + 0.062);
    }
    for (const a of axles) {
      b.add(gfx.box(spec.W * 0.62, 0.3, archR * 1.7), mats.dark, 0, spec.wr + 0.1, a);
      if (spec.flare && !lite) {
        const arc = new T.TorusGeometry(archR + 0.015, 0.045, 6, 20, Math.PI);
        arc.rotateY(Math.PI / 2);
        for (const s of [-1, 1]) b.add(arc, mats.dark, s * (widthAt(a) - 0.005), spec.wr, a);
      }
    }

    /* Алдыңғы және артқы бөлшектер */
    const front = halfL, rear = -halfL;
    const nose = curve(spec.body, halfL), tailY = curve(spec.body, -halfL);
    const fw = widthAt(front), rw = widthAt(rear);
    const lampY = nose - 0.09;
    const gh = Math.max(0.14, lampY - spec.ride - 0.1);
    const gy = spec.ride + 0.06 + gh / 2;
    for (const s of [-1, 1]) {
      if (spec.grille === 'porsche') {
        const lamp = new T.SphereGeometry(0.14, 14, 10);
        lamp.scale(1, 0.55, 1.2);
        b.add(lamp, mats.head, s * fw * 0.68, curve(spec.body, front - 0.3) - 0.015, front - 0.3);
      } else {
        const hw = spec.boxy ? 0.2 : fw * 0.42, hh = spec.boxy ? 0.2 : 0.095;
        b.add(gfx.box(hw + 0.03, hh + 0.03, 0.06), mats.dark, s * (fw - hw / 2 - 0.07), lampY, front - 0.012);
        b.add(gfx.box(hw, hh, 0.06), mats.head, s * (fw - hw / 2 - 0.07), lampY, front + 0.006);
      }
      b.add(gfx.box(0.11, 0.075, 0.1), s > 0 ? mats.blL : mats.blR, s * (fw - 0.045), lampY, front - 0.035);
      b.add(gfx.box(rw * 0.46, 0.11, 0.06), mats.tail, s * rw * 0.66, tailY - 0.11, rear - 0.008);
      b.add(gfx.box(0.11, 0.07, 0.08), s > 0 ? mats.blL : mats.blR, s * (rw - 0.05), tailY - 0.21, rear - 0.008);
      b.add(gfx.box(0.13, 0.05, 0.04), mats.rev, s * rw * 0.3, tailY - 0.21, rear - 0.01);
      const ex = new T.CylinderGeometry(0.05, 0.05, 0.12, 12); ex.rotateX(Math.PI / 2);
      b.add(ex, mats.chrome, s * rw * 0.55, spec.ride + 0.05, rear - 0.02);
    }
    const slats = (w, h, y, n, m) => {
      b.add(gfx.box(w + 0.05, h + 0.04, 0.04), mats.chrome, 0, y, front - 0.006);
      b.add(gfx.box(w, h, 0.05), mats.dark, 0, y, front + 0.002);
      for (let i = 1; i <= n; i++) b.add(gfx.box(w - 0.04, 0.016, 0.012), m || mats.steel, 0, y - h / 2 + (h * i) / (n + 1), front + 0.03);
    };
    if (spec.grille === 'lexus') {
      for (let i = 0; i < 7; i++) {
        const k = Math.abs(i - 3) / 3, y = gy - gh * 0.55 + (i * gh * 1.25) / 6;
        const w = fw * (0.55 + 0.45 * k);
        b.add(gfx.box(w + 0.07, gh * 0.2, 0.04), mats.chrome, 0, y, front - 0.008);
        b.add(gfx.box(w, gh * 0.17, 0.05), mats.dark, 0, y, front + 0.008);
      }
    } else if (spec.grille === 'merc') {
      slats(fw * 0.86, spec.boxy ? gh * 0.85 : gh * 0.7, gy + 0.03, spec.boxy ? 4 : 2, mats.chrome);
      const star = new T.TorusGeometry(0.07, 0.012, 6, 20);
      b.add(star, mats.chrome, 0, gy + 0.03, front + 0.05);
    } else if (spec.grille === 'cobalt') {
      slats(fw * 0.8, gh * 0.3, lampY, 1, mats.chrome);
      slats(fw * 0.95, gh * 0.45, spec.ride + 0.06 + gh * 0.24, 2);
    } else if (spec.grille === 'camry') {
      slats(fw * 0.5, 0.05, lampY, 0);
      slats(fw * 1.3, gh * 0.68, spec.ride + 0.05 + gh * 0.36, 4);
    } else if (spec.grille === 'sport') {
      slats(fw * 0.7, gh * 0.55, gy - 0.03, 1);
      for (const s of [-1, 1]) b.add(gfx.box(fw * 0.4, gh * 0.6, 0.05), mats.dark, s * fw * 0.68, gy - 0.04, front - 0.004);
    } else {
      slats(fw * 1.25, gh * 0.4, spec.ride + 0.05 + gh * 0.2, 1);
      b.add(gfx.box(rw * 1.7, 0.035, 0.03), mats.tail, 0, tailY - 0.11, rear - 0.015);
    }
    b.add(gfx.box(fw * 1.86, 0.075, 0.12), mats.dark, 0, spec.ride + 0.02, front - 0.035);
    b.add(gfx.box(rw * 1.86, 0.19, 0.12), mats.dark, 0, spec.ride + 0.07, rear + 0.035);
    b.add(gfx.box(rw * 0.7, 0.022, 0.02), mats.chrome, 0, tailY - 0.085, rear - 0.012);
    b.add(gfx.box(rw * 1.5, 0.012, 0.02), mats.dark, 0, tailY - 0.29, rear - 0.008);
    if (spec.spoiler) {
      const sy = curve(spec.body, -halfL + 0.25) + 0.11;
      b.add(gfx.box(rw * 1.6, 0.03, 0.22), mats.paint, 0, sy, rear + 0.24);
      for (const s of [-1, 1]) b.add(gfx.box(0.05, 0.1, 0.1), mats.dark, s * rw * 0.45, sy - 0.06, rear + 0.24);
    }
    if (spec.spare) {
      const sp = new T.CylinderGeometry(spec.wr * 0.94, spec.wr * 0.94, 0.24, 24); sp.rotateX(Math.PI / 2);
      b.add(sp, mats.tire, 0.08, 1.05, rear - 0.14);
      const cov = new T.CylinderGeometry(spec.wr * 0.62, spec.wr * 0.62, 0.03, 24); cov.rotateX(Math.PI / 2);
      b.add(cov, mats.paint, 0.08, 1.05, rear - 0.27);
    }
    /* салонның сырттан көрінетін орындықтары */
    if (!lite) {
      for (const [x, z] of [[0.38, 0], [-0.38, 0], [0.38, -0.85], [-0.38, -0.85]]) {
        const zz = G.clamp(gl[3][0] - 0.45 + z, gl[0][0] + 0.45, gl[3][0]);
        b.add(gfx.box(0.46, 0.55, 0.14), mats.seat, x, belt - 0.04, zz - 0.12, 0, -0.14, 0);
        b.add(gfx.box(0.22, 0.18, 0.1), mats.seat, x, belt + 0.28, zz - 0.18);
      }
    }
    b.build(exterior);

    const glassMesh = new T.Mesh(loft(gzs, ringGlass), mats.glass);
    glassMesh.castShadow = true; glassMesh.renderOrder = 2;
    exterior.add(glassMesh);

    if (!lite) {
      const pm = new T.MeshStandardMaterial({ map: plateTex(), roughness: 0.4 });
      const pg = new T.PlaneGeometry(0.52, 0.13);
      const pf = new T.Mesh(pg, pm); pf.position.set(0, spec.ride + 0.14, front + 0.045); exterior.add(pf);
      const pr = new T.Mesh(pg, pm); pr.position.set(0, tailY - 0.24, rear - 0.045); pr.rotation.y = Math.PI; exterior.add(pr);
    }

    /* Дөңгелектер */
    const wheels = [];
    for (const [ai, a] of axles.entries()) {
      for (const s of [1, -1]) {
        const pivot = new T.Group();
        pivot.position.set(s * (halfW - spec.wr * 0.34), spec.wr, a);
        const spin = makeWheel(spec, o.rim, mats, s);
        pivot.add(spin); group.add(pivot);
        wheels.push({ pivot, spin, front: ai === 0 });
      }
    }
    if (lite) {
      /* жеңіл модельде дөңгелектер бір бүтін болып біріктіріледі */
      group.updateMatrixWorld(true);
      const m = new gfx.Batch();
      const drop = [];
      group.traverse((n) => { if (n.isMesh && n !== glassMesh) { m.addM(n.geometry, n.material, n.matrixWorld); drop.push(n); } });
      drop.forEach((n) => { n.parent.remove(n); });
      m.build(exterior, { receive: false });
      wheels.length = 0;
    }

    /* Салон (рөлдегі көрініс) */
    let interior = null, steering = null, cluster = null, eye = null;
    const ws = gl[4][0];
    if (!lite && !o.noInterior) {
      interior = new T.Group();
      const trim = gfx.std(spec.trim, { roughness: 0.85, emissive: 0x0b0c10 });
      const soft = gfx.std(0x23252a, { roughness: 0.6, emissive: 0x08090b });
      const accent = gfx.glow(spec.id === 'gclass' || spec.id === 'supra' ? 0xff3848 : spec.id === 'eclass' ? 0x55c8ff : 0xfec50c);
      const c = new gfx.Batch();
      const iw = halfW * 0.9, dy = belt - 0.07;
      c.add(gfx.box(iw * 2, 0.1, 0.44), trim, 0, dy - 0.02, ws - 0.2);
      c.add(gfx.box(iw * 2, 0.22, 0.2), soft, 0, dy - 0.17, ws - 0.38);
      c.add(gfx.box(iw * 1.96, 0.012, 0.012), accent, 0, dy - 0.085, ws - 0.488);
      c.add(gfx.box(0.46, 0.07, 0.16), trim, 0.38, dy + 0.05, ws - 0.36);
      c.add(gfx.box(0.3, 0.2, 0.05), soft, -0.02, dy + 0.03, ws - 0.47, 0.12, 0, 0);
      c.add(gfx.box(0.22, 0.34, 0.7), trim, 0, dy - 0.42, ws - 0.75);
      c.add(gfx.box(0.06, 0.16, 0.06), soft, -0.02, dy - 0.19, ws - 0.72);
      const knob = new T.SphereGeometry(0.045, 10, 8);
      c.add(knob, mats.chrome, -0.02, dy - 0.09, ws - 0.72);
      for (const x of [-0.62, -0.17, 0.16, 0.66]) {
        c.add(gfx.box(0.13, 0.05, 0.02), mats.chrome, x, dy - 0.11, ws - 0.488);
        c.add(gfx.box(0.11, 0.03, 0.022), mats.dark, x, dy - 0.11, ws - 0.49);
      }
      for (const s of [-1, 1]) {
        c.add(beam(base(ws, s), pt(3, s), 0.06, 0.07), soft);
        c.add(gfx.box(0.08, 0.1, 1.6), trim, s * iw, belt - 0.04, ws - 0.9);
        c.add(gfx.box(0.04, 0.45, 1.6), soft, s * (iw + 0.02), belt - 0.32, ws - 0.9);
        c.add(beam(pt(3, s), [s * topHalf, gl[2][1], gl[2][0] - 0.5], 0.07, 0.09), soft);
      }
      c.add(gfx.box(topHalf * 2, 0.07, 0.2), soft, 0, gl[3][1] + 0.02, gl[3][0] - 0.06);
      /* капот (рөлден көрінеді) */
      const hz = span(ws - 0.02, halfL, 0.12);
      c.add(loft(hz, (z) => {
        const w = widthAt(z), yt = curve(spec.body, z);
        return [[0, yt - 0.1], [w * 0.92, yt - 0.1], [w * 0.93, yt - 0.03], [w * 0.84, yt], [w * 0.45, yt + 0.02], [0, yt + 0.028]];
      }), mats.paint);
      c.build(interior, { cast: false });

      steering = new T.Group();
      const holder = new T.Group();
      holder.position.set(0.38, dy - 0.075, ws - 0.57);
      holder.rotation.x = 0.36;
      const rimG = new T.TorusGeometry(0.155, 0.022, 10, 36);
      steering.add(new T.Mesh(rimG, soft));
      const hub = new T.CylinderGeometry(0.055, 0.065, 0.05, 18); hub.rotateX(Math.PI / 2);
      steering.add(new T.Mesh(hub, trim));
      for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) {
        const sp = new T.Mesh(gfx.box(0.035, 0.16, 0.022), mats.steel);
        sp.position.set(Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0);
        sp.rotation.z = -a;
        steering.add(sp);
      }
      const mark = new T.Mesh(gfx.box(0.03, 0.02, 0.05), accent);
      mark.position.set(0, 0.155, 0);
      steering.add(mark);
      holder.add(steering);
      interior.add(holder);

      const cv = document.createElement('canvas');
      cv.width = 384; cv.height = 128;
      const tex = new T.CanvasTexture(cv);
      tex.colorSpace = T.SRGBColorSpace;
      const cm = new T.Mesh(new T.PlaneGeometry(0.4, 0.133), new T.MeshBasicMaterial({ map: tex }));
      cm.position.set(0.38, dy + 0.045, ws - 0.445);
      cm.rotation.y = Math.PI;
      cm.rotation.x = 0;
      interior.add(cm);
      cluster = { ctx: cv.getContext('2d'), tex };
      const screen = new T.Mesh(new T.PlaneGeometry(0.27, 0.17), new T.MeshBasicMaterial({
        map: gfx.canvasTex(256, 160, (x) => {
          x.fillStyle = '#0b1a2b'; x.fillRect(0, 0, 256, 160);
          x.strokeStyle = '#2f6f9f'; x.lineWidth = 7;
          x.beginPath(); x.moveTo(0, 120); x.lineTo(90, 90); x.lineTo(130, 30); x.lineTo(256, 20); x.stroke();
          x.fillStyle = '#fec50c'; x.beginPath(); x.arc(130, 30, 8, 0, 7); x.fill();
          x.fillStyle = '#fff'; x.font = '600 20px Arial'; x.fillText(spec.name, 12, 148);
        })
      }));
      screen.position.set(-0.02, dy + 0.03, ws - 0.5);
      screen.rotation.y = Math.PI;
      interior.add(screen);
      interior.visible = false;
      chassis.add(interior);
      eye = new T.Vector3(0.38, belt + 0.33, ws - 1.08);
    }

    return {
      spec, group, chassis, exterior, interior, wheels, steering, cluster, eye, mats,
      setView(mode) {
        if (!interior) return;
        const inside = mode === 'cockpit';
        interior.visible = inside;
        exterior.visible = !inside;
      },
      setLights(s) {
        mats.tail.emissiveIntensity = s.brake ? 1.9 : s.head ? 0.7 : 0.22;
        mats.rev.emissiveIntensity = s.reverse ? 1.6 : 0;
        mats.head.emissiveIntensity = s.head ? 2.4 : 0.15;
        mats.blL.emissiveIntensity = s.left ? 2.6 : 0;
        mats.blR.emissiveIntensity = s.right ? 2.6 : 0;
      },
      drawCluster(kmh, rpm, gear, maxRpm) {
        if (!cluster) return;
        const c = cluster.ctx;
        c.fillStyle = '#05080d'; c.fillRect(0, 0, 384, 128);
        const dial = (cx, val, max, text, unit) => {
          c.lineWidth = 8;
          c.strokeStyle = '#223040';
          c.beginPath(); c.arc(cx, 68, 50, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
          c.strokeStyle = '#27c4e0';
          c.beginPath(); c.arc(cx, 68, 50, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * G.clamp(val / max, 0, 1))); c.stroke();
          c.fillStyle = '#fff'; c.textAlign = 'center';
          c.font = '700 34px Oswald, sans-serif'; c.fillText(text, cx, 80);
          c.font = '14px sans-serif'; c.fillText(unit, cx, 102);
        };
        dial(66, kmh, 260, String(Math.round(kmh)), 'км/сағ');
        dial(318, rpm, maxRpm, (rpm / 1000).toFixed(1), '×1000');
        c.fillStyle = '#fec50c'; c.font = '700 54px Oswald, sans-serif';
        c.fillText(gear, 192, 84);
        cluster.tex.needsUpdate = true;
      }
    };
  };
})();
