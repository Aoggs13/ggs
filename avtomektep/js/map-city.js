/* Ашық қала: көшелер, ғимараттар, бағдаршамдар, трафик, күн/түн және жаңбыр */
'use strict';
G.maps.city = (session) => {
  const T = THREE, gfx = G.gfx, W = G.world;
  const scene = new T.Scene();
  const sky = gfx.makeSky(scene);
  const hills = W.mountains(scene, 640);
  const grid = new W.Grid(16);
  const LINES = [-240, -160, -80, 0, 80, 160, 240];
  const EDGE = 300;

  const asphalt = gfx.std(0xffffff, { map: gfx.asphaltTex('#43474e', [150, 150]), roughness: 0.92 });
  const ground = new T.Mesh(gfx.flat(EDGE * 2 + 20, EDGE * 2 + 20), asphalt);
  ground.receiveShadow = true; scene.add(ground);
  const field = new T.Mesh(gfx.flat(1700, 1700), gfx.std(0x566b48, { roughness: 1 }));
  field.position.y = -0.08; scene.add(field);

  const white = gfx.std(0xe9e9e9, { roughness: 0.6 });
  const yellow = gfx.std(0xf2bd18, { roughness: 0.6 });
  const walk = gfx.std(0x9a9ca0, { roughness: 0.9 });
  const grass = gfx.std(0x437a38, { roughness: 1 });
  const roof = gfx.std(0x3b3e45, { roughness: 0.9 });
  const metal = gfx.std(0x555b63, { roughness: 0.5, metalness: 0.7 });
  const tm = W.treeMats();

  /* қасбет текстуралары: күндіз терезе, түнде жанған шамдар */
  const facades = [['#b9c3cc', '#3a556e'], ['#d8cbb2', '#43525c'], ['#8fa6b8', '#1f4a66'], ['#c58f72', '#37414c'], ['#e8e8e4', '#4a6b80']].map(([wall, glass]) => {
    const lit = [];
    for (let i = 0; i < 64; i++) lit.push(Math.random() < 0.34);
    const draw = (night) => (c) => {
      c.fillStyle = night ? '#000' : wall; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < 8; j++) {
          c.fillStyle = night ? (lit[i * 8 + j] ? ((i + j) % 3 ? '#ffd68a' : '#bfe0ff') : '#000') : glass;
          c.fillRect(i * 32 + 6, j * 32 + 7, 20, 19);
          if (!night) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(i * 32 + 6, j * 32 + 7, 20, 6); }
        }
      }
    };
    return gfx.std(0xffffff, { map: gfx.canvasTex(256, 256, draw(false), [1, 1]), emissive: 0xffffff, emissiveMap: gfx.canvasTex(256, 256, draw(true), [1, 1]), emissiveIntensity: 0, roughness: 0.55, metalness: 0.15 });
  });
  function facadeBox(w, h, d) {
    const g = new T.BoxGeometry(w, h, d);
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, uv.getX(i) * dims[f][0] / 25.6, uv.getY(i) * dims[f][1] / 25.6);
      }
    }
    return g;
  }

  /* аймақтарға бөліп біріктіру — көрінбейтіні сызылмайды */
  const batches = [new gfx.Batch(), new gfx.Batch(), new gfx.Batch(), new gfx.Batch()];
  const bat = (x, z) => batches[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)];
  const lampPos = [];
  const blocks = [];

  function building(x, z, w, d, h) {
    const b = bat(x, z);
    b.add(facadeBox(w, h, d), facades[(Math.random() * facades.length) | 0], x, h / 2 + 0.12, z);
    b.add(gfx.box(w + 0.4, 0.5, d + 0.4), roof, x, h + 0.3, z);
    b.add(gfx.box(w * 0.3, 1.4, d * 0.3), roof, x, h + 1.2, z);
    W.rectCol(grid, x - w / 2, z - d / 2, x + w / 2, z + d / 2, 'wall');
  }

  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      const cx = LINES[i] + 40, cz = LINES[j] + 40, b = bat(cx, cz);
      blocks.push([cx, cz]);
      let kind = (i * 7 + j * 5 + 3) % 9 === 0 ? 'park' : 'house';
      if (cx === 40 && cz === 40) kind = 'tower';
      if (cx === -40 && cz === 40) kind = 'lot';
      if (cx === 40 && cz === -40) kind = 'mosque';
      if (kind === 'lot') {
        for (let k = -24; k <= 24; k += 4) b.add(gfx.flat(0.18, 5), white, cx + k, 0.014, cz - 27);
        for (const [dx, dz] of [[0, 0], [14, 10], [-14, 10]]) { const c = W.cone(scene, cx + dx, cz + dz); c.scale.setScalar(1.3); grid.add({ t: 'c', x: cx + dx, z: cz + dz, r: 0.28, kind: 'post' }); }
        continue;
      }
      b.add(gfx.box(64, 0.12, 64), walk, cx, 0.06, cz);
      if (kind === 'park') {
        b.add(gfx.flat(56, 56), grass, cx, 0.13, cz);
        b.add(gfx.flat(56, 4), walk, cx, 0.14, cz);
        for (let k = 0; k < 22; k++) {
          const x = cx + G.rand(-26, 26), z = cz + (k % 2 ? 1 : -1) * G.rand(5, 26);
          W.tree(b, tm, x, z, G.rand(1, 1.6)); grid.add({ t: 'c', x, z, r: 0.35, kind: 'post' });
        }
      } else if (kind === 'tower') {
        /* Бәйтерек стиліндегі мұнара */
        const white2 = gfx.std(0xf1f3f5, { roughness: 0.35, metalness: 0.4 });
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          const strut = new T.CylinderGeometry(0.25, 0.4, 44, 6);
          strut.translate(0, 22, 0); strut.rotateX(-0.06);
          const m = new T.Matrix4().makeRotationY(a); m.setPosition(cx + Math.sin(a) * 4.2, 0, cz + Math.cos(a) * 4.2);
          b.addM(strut, white2, m);
        }
        b.add(new T.CylinderGeometry(1.6, 2.2, 44, 12), white2, cx, 22, cz);
        b.add(new T.SphereGeometry(7, 24, 16), gfx.std(0xd9a62e, { roughness: 0.18, metalness: 0.95, emissive: 0x3a2800 }), cx, 49, cz);
        b.add(new T.CylinderGeometry(16, 16, 0.3, 40), gfx.std(0xcdd3da), cx, 0.2, cz);
        grid.add({ t: 'c', x: cx, z: cz, r: 6, kind: 'wall' });
        for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; W.tree(b, tm, cx + Math.sin(a) * 25, cz + Math.cos(a) * 25, 1.2); }
      } else if (kind === 'mosque') {
        const stone = gfx.std(0xf0ece0, { roughness: 0.6 }), dome = gfx.std(0x1c8fa8, { roughness: 0.25, metalness: 0.7 });
        b.add(gfx.box(30, 10, 24), stone, cx, 5, cz);
        b.add(new T.CylinderGeometry(8, 8, 3, 24), stone, cx, 11.5, cz);
        b.add(new T.SphereGeometry(8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dome, cx, 13, cz);
        for (const [dx, dz] of [[-19, -15], [19, -15], [-19, 15], [19, 15]]) {
          b.add(new T.CylinderGeometry(1, 1.4, 24, 10), stone, cx + dx, 12, cz + dz);
          b.add(new T.ConeGeometry(1.5, 4, 10), dome, cx + dx, 26, cz + dz);
          grid.add({ t: 'c', x: cx + dx, z: cz + dz, r: 1.4, kind: 'wall' });
        }
        W.rectCol(grid, cx - 15, cz - 12, cx + 15, cz + 12, 'wall');
      } else {
        const downtown = Math.hypot(cx, cz) < 130;
        for (const [dx, dz] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
          if (Math.random() < 0.12) { W.tree(b, tm, cx + dx, cz + dz, 1.4); grid.add({ t: 'c', x: cx + dx, z: cz + dz, r: 0.35, kind: 'post' }); continue; }
          building(cx + dx + G.rand(-1.5, 1.5), cz + dz + G.rand(-1.5, 1.5), G.rand(17, 25), G.rand(17, 25), downtown ? G.rand(20, 52) : G.rand(9, 24));
        }
      }
      /* тротуардағы ағаштар мен шамдар */
      for (let k = -24; k <= 24; k += 16) {
        for (const [x, z, dx, dz] of [[cx + k, cz - 30.6, 0, -1], [cx + k, cz + 30.6, 0, 1], [cx - 30.6, cz + k, -1, 0], [cx + 30.6, cz + k, 1, 0]]) {
          if (k % 32 === 8 || k % 32 === -24) {
            b.add(new T.CylinderGeometry(0.1, 0.13, 6, 6), metal, x, 3, z);
            b.add(gfx.box(dx ? 1.4 : 0.14, 0.12, dz ? 1.4 : 0.14), metal, x + dx * 0.65, 6, z + dz * 0.65);
            lampPos.push([x + dx * 1.3, z + dz * 1.3]);
            grid.add({ t: 'c', x, z, r: 0.16, kind: 'post' });
          } else {
            W.tree(b, tm, x, z, 0.85); grid.add({ t: 'c', x, z, r: 0.22, kind: 'post' });
          }
        }
      }
    }
  }

  /* жол таңбалары */
  for (const l of LINES) {
    for (let s = -290; s < 290; s += 6) {
      if (LINES.some((m) => Math.abs(s + 1.5 - m) < 12)) continue;
      const n = bat(l, s), e = bat(s, l);
      n.add(gfx.flat(0.18, 3), white, l, 0.012, s + 1.5);
      e.add(gfx.flat(3, 0.18), white, s + 1.5, 0.012, l);
    }
  }
  for (const x of LINES) {
    for (const z of LINES) {
      const b = bat(x, z);
      for (const sd of [-1, 1]) {
        for (let k = -6; k <= 6; k += 1.5) {
          b.add(gfx.flat(0.7, 2.6), white, x + k, 0.014, z + sd * 9);
          b.add(gfx.flat(2.6, 0.7), white, x + sd * 9, 0.014, z + k);
        }
        b.add(gfx.flat(6.6, 0.35), white, x - sd * 3.5, 0.015, z + sd * 11);
        b.add(gfx.flat(0.35, 6.6), white, x + sd * 11, 0.015, z + sd * 3.5);
      }
    }
  }
  /* сыртқы трасса */
  for (const s of [-1, 1]) {
    for (let k = -285; k < 285; k += 8) {
      batches[s > 0 ? 3 : 0].add(gfx.flat(4, 0.2), yellow, k, 0.013, s * 280);
      batches[s > 0 ? 3 : 0].add(gfx.flat(0.2, 4), yellow, s * 280, 0.013, k);
    }
    const wall = gfx.std(0xc9ced6, { roughness: 0.6 });
    batches[0].add(gfx.box(EDGE * 2, 1, 0.6), wall, 0, 0.5, s * EDGE);
    batches[3].add(gfx.box(0.6, 1, EDGE * 2), wall, s * EDGE, 0.5, 0);
    W.rectCol(grid, -EDGE, s * EDGE - 1, EDGE, s * EDGE + 1, 'wall');
    W.rectCol(grid, s * EDGE - 1, -EDGE, s * EDGE + 1, EDGE, 'wall');
  }
  W.sign(scene, 9, 40, 0, 'limit', '60');
  W.sign(scene, -9, -40, Math.PI, 'limit', '60');
  W.sign(scene, -40, 9, Math.PI / 2, 'blue', 'P');
  batches.forEach((b) => b.build(scene));

  /* түнгі шам жарығы */
  const glowTex = gfx.canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,215,140,.85)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  const pools = new T.InstancedMesh(gfx.flat(11, 11), new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.55 }), lampPos.length);
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(0.22, 8, 6), gfx.glow(0xffe2a8), lampPos.length);
  const m4 = new T.Matrix4();
  lampPos.forEach(([x, z], i) => {
    m4.makeTranslation(x, 0.16, z); pools.setMatrixAt(i, m4);
    m4.makeTranslation(x, 5.95, z); bulbs.setMatrixAt(i, m4);
  });
  pools.frustumCulled = bulbs.frustumCulled = false;
  scene.add(pools, bulbs);

  /* бағдаршамдар (орталық қиылыстар) */
  const nsMats = W.lightMats(), ewMats = W.lightMats();
  const lit = (x, z) => Math.abs(x) <= 80 && Math.abs(z) <= 80;
  const tl = new gfx.Batch();
  for (const x of [-80, 0, 80]) {
    for (const z of [-80, 0, 80]) {
      W.trafficLight(scene, x - 8, z - 11, Math.PI, nsMats, tl);
      W.trafficLight(scene, x + 8, z + 11, 0, nsMats, tl);
      W.trafficLight(scene, x - 11, z + 8, -Math.PI / 2, ewMats, tl);
      W.trafficLight(scene, x + 11, z - 8, Math.PI / 2, ewMats, tl);
    }
  }
  tl.build(scene, { cast: false });
  let phase = 0, ns = 'g', ew = 'r';
  function lights(dt) {
    phase = (phase + dt) % 24;
    ns = phase < 10 ? 'g' : phase < 12 ? 'y' : 'r';
    ew = phase < 12 ? 'r' : phase < 22 ? 'g' : 'y';
    W.setLight(nsMats, ns); W.setLight(ewMats, ew);
  }

  /* ---------- трафик ---------- */
  const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const cars = [];
  const colors = ['#e8eaec', '#15171a', '#8d949c', '#d3121f', '#1c2a44', '#f5b800', '#00a6c4', '#1f5c3a'];
  const protos = ['cobalt', 'camry', 'lx570', 'cobalt', 'eclass', 'camry'];
  const N = G.save.quality === 'low' ? 10 : G.save.quality === 'high' ? 26 : 18;
  const valid = (i, j, d) => i + DIRS[d][0] >= 0 && i + DIRS[d][0] <= 6 && j + DIRS[d][1] >= 0 && j + DIRS[d][1] <= 6;
  const lane = (x, z, d, off) => ({ x: x - DIRS[d][1] * 3.5 + DIRS[d][0] * off, z: z + DIRS[d][0] * 3.5 + DIRS[d][1] * off });
  for (let k = 0; k < N; k++) {
    let i, j, d;
    do { i = (Math.random() * 7) | 0; j = k < N / 2 ? 2 + ((Math.random() * 3) | 0) : (Math.random() * 7) | 0; d = (Math.random() * 4) | 0; } while (!valid(i, j, d));
    const spec = G.carById(protos[k % protos.length]);
    const model = G.buildCar(spec, { lite: true, color: colors[(k * 3 + 1) % colors.length], rimColor: '#b9bec6', rim: 0 });
    scene.add(model.group);
    const c = { model, spec, i, j, d, s: 16 + Math.random() * 40, v: 0, turn: null, x: 0, z: 0, h: 0, col: { t: 'b', x: 0, z: 0, hw: spec.W / 2, hd: spec.L / 2, a: 0, kind: 'car' } };
    c.col.id = -k - 1; c.col.owner = c;
    cars.push(c);
    place(c);
    if (Math.hypot(c.x - 3.5, c.z - 40) < 25) { c.s = 62; place(c); }
  }

  function place(c) {
    if (c.turn) {
      const t = c.turn, u = t.u, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), e = u * u;
      c.x = a * t.p0.x + b * t.p1.x + e * t.p2.x;
      c.z = a * t.p0.z + b * t.p1.z + e * t.p2.z;
      const dx = (1 - u) * (t.p1.x - t.p0.x) + u * (t.p2.x - t.p1.x), dz = (1 - u) * (t.p1.z - t.p0.z) + u * (t.p2.z - t.p1.z);
      c.h = Math.atan2(dx, dz);
    } else {
      const p = lane(LINES[c.i], LINES[c.j], c.d, c.s);
      c.x = p.x; c.z = p.z; c.h = Math.atan2(DIRS[c.d][0], DIRS[c.d][1]);
    }
    c.model.group.position.set(c.x, 0, c.z);
    c.model.group.rotation.y = c.h;
    Object.assign(c.col, { x: c.x, z: c.z, a: c.h });
  }

  function traffic(dt, player) {
    for (const c of cars) {
      let target = c.turn ? 6 : 11;
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      const check = (x, z) => {
        const dx = x - c.x, dz = z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (ahead > 0 && ahead < 6 + c.v * 1.1 && side < 2.2) target = Math.min(target, Math.max(0, (ahead - 6) * 0.9));
      };
      check(player.x, player.z);
      for (const o of cars) if (o !== c && Math.abs(o.x - c.x) < 25 && Math.abs(o.z - c.z) < 25) check(o.x, o.z);
      const ni = c.i + DIRS[c.d][0], nj = c.j + DIRS[c.d][1];
      if (!c.turn && lit(LINES[ni], LINES[nj])) {
        const state = c.d % 2 === 0 ? ns : ew, dist = 80 - 13.5 - c.s;
        if (state !== 'g' && dist > -1.5 && dist < 24) target = Math.min(target, Math.max(0, dist * 0.7));
      }
      c.v = target < c.v ? Math.max(target, c.v - 11 * dt) : Math.min(target, c.v + 3 * dt);
      if (c.turn) {
        c.turn.u += (c.v * dt) / c.turn.len;
        if (c.turn.u >= 1) { c.i = ni; c.j = nj; c.d = c.turn.nd; c.s = 9; c.turn = null; }
      } else {
        c.s += c.v * dt;
        if (c.s >= 80 - 9) {
          const opts = [c.d, c.d, (c.d + 1) % 4, (c.d + 3) % 4].filter((d) => valid(ni, nj, d));
          const nd = opts.length ? opts[(Math.random() * opts.length) | 0] : (c.d + 2) % 4;
          const x = LINES[ni], z = LINES[nj];
          const p0 = lane(x, z, c.d, -9), p2 = lane(x, z, nd, 9);
          let p1 = { x: (p0.x + p2.x) / 2, z: (p0.z + p2.z) / 2 };
          if (nd % 2 !== c.d % 2) p1 = c.d % 2 === 0 ? { x: p0.x, z: p2.z } : { x: p2.x, z: p0.z };
          else if (nd !== c.d) p1 = { x: x + DIRS[c.d][0] * 6, z: z + DIRS[c.d][1] * 6 };
          c.turn = { u: 0, p0, p1, p2, nd, len: nd % 2 === c.d % 2 ? 18 : 19 };
        }
      }
      place(c);
    }
  }

  const mini = W.miniCanvas(-EDGE, -EDGE, EDGE, EDGE, 2, (c) => {
    c.fillStyle = '#1d232b'; c.fillRect(-EDGE, -EDGE, EDGE * 2, EDGE * 2);
    c.fillStyle = '#4b525c';
    for (const l of LINES) { c.fillRect(l - 7, -287, 14, 574); c.fillRect(-287, l - 7, 574, 14); }
    c.strokeStyle = '#5c636d'; c.lineWidth = 14; c.strokeRect(-280, -280, 560, 560);
    c.fillStyle = '#2b333e';
    for (const [x, z] of blocks) c.fillRect(x - 32, z - 32, 64, 64);
    c.fillStyle = '#d9a62e'; c.beginPath(); c.arc(40, 40, 9, 0, 7); c.fill();
  });

  let night = G.save.night, rain = G.save.rain, redCool = 0, prevPos = null;
  function setEnv(n, r) {
    night = n; rain = r;
    sky.set(n, r); hills(n, r);
    pools.visible = bulbs.visible = n;
    facades.forEach((m) => { m.emissiveIntensity = n ? 0.95 : 0; });
    asphalt.roughness = r ? 0.24 : 0.92; asphalt.metalness = r ? 0.22 : 0;
  }
  setEnv(night, rain);
  session.instruct('Қала ашық: қалаған жаққа жүре беріңіз. Қиылыста бағдаршамды сақтаңыз, шекті жылдамдық 60 км/сағ');

  return {
    scene, sky, mini, setEnv,
    get mu() { return rain ? 0.68 : 1; },
    spawn: { x: -3.5, z: 40, h: Math.PI },
    heightAt(x, z) {
      if (Math.abs(x) > 240 || Math.abs(z) > 240) return 0;
      const fx = (((x + 240) % 80) + 80) % 80, fz = (((z + 240) % 80) + 80) % 80;
      if (fx < 8 || fx > 72 || fz < 8 || fz > 72) return 0;
      if (x > -80 && x < 0 && z > 0 && z < 80) return 0;
      return 0.12;
    },
    near(x, z) {
      const out = grid.near(x, z);
      for (const c of cars) if (Math.abs(c.x - x) < 12 && Math.abs(c.z - z) < 12) out.push(c.col);
      return out;
    },
    onHit(col, power) {
      if (col.kind === 'car') { col.owner.v = 0; if (power > 1.5) session.toast('Көлікпен соқтығыс!', 'bad'); }
    },
    markers: () => cars.map((c) => ({ x: c.x, z: c.z, color: '#ffffff' })),
    update(dt) {
      const car = session.car;
      lights(dt);
      traffic(dt, car);
      redCool -= dt;
      if (prevPos && redCool <= 0 && car.speed > 2) {
        for (const l of [-80, 0, 80]) {
          for (const m of [-80, 0, 80]) {
            const ran = (axis, state) => {
              const along = axis ? 'z' : 'x', across = axis ? 'x' : 'z', la = axis ? m : l, lc = axis ? l : m;
              if (Math.abs(car[across] - lc) > 7 || state !== 'r') return false;
              const a = prevPos[along] - la, b = car[along] - la;
              return (a < -11 && b >= -11) || (a > 11 && b <= 11);
            };
            if (ran(true, ns) || ran(false, ew)) { redCool = 3; session.toast('Қызыл бағдаршамға өттіңіз! Нақты жолда бұл — айыппұл', 'bad'); session.sound('bad'); }
          }
        }
      }
      prevPos = { x: car.x, z: car.z };
    }
  };
};
