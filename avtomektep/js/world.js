/* Карталарға ортақ нысандар: бағдаршам, конус, белгі, жаяу жүргінші, ағаш, тау, миникарта */
'use strict';
G.world = (() => {
  const T = THREE, gfx = G.gfx;

  class Grid {
    constructor(cell) { this.cell = cell; this.map = new Map(); this.id = 0; }
    add(c) {
      c.id = ++this.id;
      const r = c.t === 'c' ? c.r : Math.hypot(c.hw, c.hd), s = this.cell;
      for (let i = Math.floor((c.x - r) / s); i <= Math.floor((c.x + r) / s); i++) {
        for (let j = Math.floor((c.z - r) / s); j <= Math.floor((c.z + r) / s); j++) {
          const k = i + ':' + j;
          if (!this.map.has(k)) this.map.set(k, []);
          this.map.get(k).push(c);
        }
      }
      return c;
    }
    near(x, z) {
      const s = this.cell, out = [], seen = new Set();
      const ci = Math.floor(x / s), cj = Math.floor(z / s);
      for (let i = ci - 1; i <= ci + 1; i++) {
        for (let j = cj - 1; j <= cj + 1; j++) {
          for (const c of this.map.get(i + ':' + j) || []) {
            if (!c.dead && !seen.has(c.id)) { seen.add(c.id); out.push(c); }
          }
        }
      }
      return out;
    }
  }

  /* оське параллель тіктөртбұрыш кедергі */
  const rectCol = (grid, x0, z0, x1, z1, kind) =>
    grid.add({ t: 'b', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, a: 0, kind });

  let poleMat = null;
  /* batch берілсе, барлық бағдаршам бірге біріктіріледі */
  function trafficLight(parent, x, z, ry, mats, batch) {
    const b = batch || new gfx.Batch();
    const metal = poleMat || (poleMat = gfx.std(0x2b2f35, { roughness: 0.5, metalness: 0.6 }));
    const m = mats || lightMats();
    const base = new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const put = (geo, mat, px, py, pz) => b.addM(geo, mat, base.clone().multiply(new T.Matrix4().makeTranslation(px, py, pz)));
    put(new T.CylinderGeometry(0.09, 0.11, 4.2, 10), metal, 0, 2.1, 0);
    put(gfx.box(0.46, 1.25, 0.3), metal, 0, 4.4, 0);
    const lamp = new T.CircleGeometry(0.14, 16);
    ['r', 'y', 'g'].forEach((k, i) => put(lamp, m[k], 0, 4.78 - i * 0.38, 0.16));
    if (!batch) b.build(parent);
    return { mats: m, set: (s) => setLight(m, s) };
  }
  function lightMats() {
    return { r: gfx.glow(0x3a0b0b), y: gfx.glow(0x3a2d08), g: gfx.glow(0x0b3015) };
  }
  function setLight(m, s) {
    m.r.color.setHex(s.includes('r') ? 0xff2a2a : 0x3a0b0b);
    m.y.color.setHex(s.includes('y') ? 0xffc400 : 0x3a2d08);
    m.g.color.setHex(s.includes('g') ? 0x2dff6a : 0x0b3015);
  }

  let coneGeo = null;
  function cone(parent, x, z) {
    if (!coneGeo) {
      coneGeo = {
        body: new T.CylinderGeometry(0.035, 0.17, 0.62, 14),
        stripe: new T.CylinderGeometry(0.083, 0.113, 0.13, 14),
        base: new T.BoxGeometry(0.42, 0.05, 0.42),
        o: gfx.std(0xff6a13, { roughness: 0.6 }), w: gfx.std(0xf4f4f4, { roughness: 0.4 })
      };
    }
    const g = new T.Group();
    const add = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.castShadow = true; g.add(m); };
    add(coneGeo.body, coneGeo.o, 0.36);
    add(coneGeo.stripe, coneGeo.w, 0.38);
    add(coneGeo.base, coneGeo.o, 0.028);
    g.position.set(x, 0, z);
    parent.add(g);
    return g;
  }
  const resetShared = () => { coneGeo = null; poleMat = null; };

  /* Жол белгісінің бетін canvas-қа салу */
  function signTex(type, text) {
    return gfx.canvasTex(128, 128, (c) => {
      const tri = (up) => {
        c.beginPath();
        if (up) { c.moveTo(64, 6); c.lineTo(124, 116); c.lineTo(4, 116); } else { c.moveTo(4, 12); c.lineTo(124, 12); c.lineTo(64, 122); }
        c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#d5232b'; c.lineWidth = 11; c.lineJoin = 'round'; c.stroke();
      };
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (type === 'warn') { tri(true); c.fillStyle = '#111'; c.font = '700 52px sans-serif'; c.fillText(text || '!', 64, 80); }
      else if (type === 'blue') { c.fillStyle = '#1762c4'; c.fillRect(4, 4, 120, 120); c.fillStyle = '#fff'; c.font = '700 ' + (text && text.length > 2 ? 36 : 84) + 'px Oswald, sans-serif'; c.fillText(text || 'P', 64, 68); }
      else if (type === 'limit') { c.beginPath(); c.arc(64, 64, 55, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 13; c.strokeStyle = '#d5232b'; c.stroke(); c.fillStyle = '#111'; c.font = '700 56px Oswald, sans-serif'; c.fillText(text, 64, 68); }
      else if (type === 'stop') {
        c.fillStyle = '#d5232b'; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; c.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); }
        c.fill(); c.fillStyle = '#fff'; c.font = '700 40px Oswald, sans-serif'; c.fillText('STOP', 64, 68);
      }
    });
  }
  function sign(parent, x, z, ry, type, text) {
    const g = new T.Group();
    const pole = new T.Mesh(gfx.box(0.08, 2.4, 0.08), gfx.std(0x9aa0a6, { metalness: 0.7, roughness: 0.4 }));
    pole.position.y = 1.2; pole.castShadow = true;
    const face = new T.Mesh(new T.PlaneGeometry(0.95, 0.95), new T.MeshBasicMaterial({ map: signTex(type, text), transparent: true, alphaTest: 0.5, side: T.DoubleSide, color: 0xdddddd }));
    face.position.set(0, 2.75, 0.06);
    g.add(pole, face); g.position.set(x, 0, z); g.rotation.y = ry;
    parent.add(g);
  }

  function pedestrian(parent, coat) {
    const g = new T.Group();
    const skin = gfx.std(0xd9a57e), top = gfx.std(coat || 0x00a6c4), pants = gfx.std(0x22262e);
    const part = (geo, mat, x, y, z, to) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; (to || g).add(m); return m; };
    part(new T.SphereGeometry(0.15, 12, 10), skin, 0, 1.62, 0);
    part(gfx.box(0.42, 0.62, 0.25), top, 0, 1.15, 0);
    const limbs = [-1, 1].map((s) => {
      const leg = new T.Group(); leg.position.set(s * 0.11, 0.84, 0);
      part(gfx.box(0.16, 0.82, 0.18), pants, 0, -0.41, 0, leg);
      const arm = new T.Group(); arm.position.set(s * 0.28, 1.42, 0);
      part(gfx.box(0.11, 0.62, 0.13), top, 0, -0.3, 0, arm);
      g.add(leg, arm);
      return { leg, arm, s };
    });
    parent.add(g);
    let t = 0;
    return {
      group: g,
      walk(dt, speed) {
        t += dt * speed * 3.4;
        for (const l of limbs) { l.leg.rotation.x = Math.sin(t) * 0.55 * l.s * (speed > 0 ? 1 : 0); l.arm.rotation.x = -l.leg.rotation.x * 0.8; }
      }
    };
  }

  const foliage = () => new T.IcosahedronGeometry(1, 1);
  function tree(batch, mats, x, z, s) {
    batch.add(new T.CylinderGeometry(0.14 * s, 0.2 * s, 1.8 * s, 6), mats.trunk, x, 0.9 * s, z);
    const f = foliage(); f.scale(1.35 * s, 1.55 * s, 1.35 * s);
    batch.add(f, Math.random() < 0.5 ? mats.leaf : mats.leaf2, x, 2.6 * s, z, Math.random() * 6);
  }
  const treeMats = () => ({ trunk: gfx.std(0x5a4030), leaf: gfx.std(0x2f7a3a, { flatShading: true }), leaf2: gfx.std(0x3f8f45, { flatShading: true }) });

  /* Алатау: көкжиектегі қарлы таулар */
  function mountains(scene, radius) {
    const rock = new T.MeshBasicMaterial({ color: 0x6d86a8, fog: false });
    const snow = new T.MeshBasicMaterial({ color: 0xeef4fb, fog: false });
    const b = new gfx.Batch();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, r = radius + G.rand(-30, 40);
      const h = G.rand(55, 130) * (Math.sin(a) < 0 ? 1 : 0.45), w = h * G.rand(1.3, 1.9);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      b.add(new T.ConeGeometry(w, h, 7), rock, x, h / 2 - 8, z, i);
      b.add(new T.ConeGeometry(w * 0.34, h * 0.34, 7), snow, x, h * 0.83 - 7.8, z, i);
    }
    b.build(scene, { cast: false, receive: false });
    return (night, wet) => {
      rock.color.setHex(night ? 0x141c33 : wet ? 0x87909c : 0x7390b5);
      snow.color.setHex(night ? 0x39486b : wet ? 0xbcc2ca : 0xeef4fb);
    };
  }

  function miniCanvas(x0, z0, x1, z1, scale, draw) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil((x1 - x0) * scale); cv.height = Math.ceil((z1 - z0) * scale);
    const c = cv.getContext('2d');
    c.scale(scale, scale); c.translate(-x0, -z0);
    draw(c);
    return { canvas: cv, scale, ox: x0, oz: z0 };
  }

  return { Grid, rectCol, trafficLight, lightMats, setLight, cone, sign, signTex, pedestrian, tree, treeMats, mountains, miniCanvas, resetShared };
})();
