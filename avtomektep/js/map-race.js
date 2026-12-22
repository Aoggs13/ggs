/* Жарыс трассасы: уақытқа немесе боттармен, дрифт аймақтары */
'use strict';
G.maps.race = (session) => {
  const T = THREE, gfx = G.gfx, W = G.world;
  const scene = new T.Scene();
  const sky = gfx.makeSky(scene);
  const hills = W.mountains(scene, 560);
  sky.set(G.save.night, G.save.rain);
  hills(G.save.night, G.save.rain);
  const grid = new W.Grid(16);
  const mode = session.mode;
  const LAPS = 3, HALF = 7, WALL = 11.5;

  const ctrl = [[-60, 90], [20, 90], [105, 88], [155, 60], [152, 12], [108, -2], [82, -34], [112, -72], [86, -110], [28, -112], [-14, -66], [-66, -48], [-100, -96], [-150, -100], [-176, -50], [-132, -4], [-166, 42], [-140, 86]];
  const spline = new T.CatmullRomCurve3(ctrl.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
  const N = 640;
  const P = spline.getSpacedPoints(N).slice(0, N);
  const LEN = spline.getLength(), DS = LEN / N;
  const S = P.map((p, i) => {
    const a = P[(i - 1 + N) % N], b = P[(i + 1) % N];
    const d = new T.Vector3().subVectors(b, a).normalize();
    return { x: p.x, z: p.z, tx: d.x, tz: d.z, rx: -d.z, rz: d.x, h: Math.atan2(d.x, d.z) };
  });
  S.forEach((s, i) => { s.k = G.angDiff(S[(i + 4) % N].h, S[(i - 4 + N) % N].h) / (8 * DS); });
  const at = (i, off) => ({ x: S[i].x + S[i].rx * off, z: S[i].z + S[i].rz * off });

  function ribbon(o0, o1, y, mat, filter, uvScale) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i < N; i++) {
      if (filter && !filter(i)) continue;
      const j = (i + 1) % N, base = pos.length / 3;
      for (const [k, v] of [[i, i], [j, i + 1]]) {
        const a = at(k, o0), b = at(k, o1);
        pos.push(a.x, y, a.z, b.x, y, b.z);
        uv.push(0, v * (uvScale || 0.1), 1, v * (uvScale || 0.1));
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  const field = new T.Mesh(gfx.flat(1500, 1500), gfx.std(0x3f7038, { roughness: 1 }));
  field.position.y = -0.06; field.receiveShadow = true; scene.add(field);
  const wet = G.save.rain;
  const road = gfx.std(0xffffff, { map: gfx.asphaltTex('#3b3e45', [2, 1]), roughness: wet ? 0.2 : 0.88, metalness: wet ? 0.4 : 0, side: T.DoubleSide });
  const flatStd = (c) => gfx.std(c, { side: T.DoubleSide, roughness: 0.7 });
  ribbon(-WALL, WALL, -0.02, flatStd(0x8a7b62));
  ribbon(-HALF, HALF, 0, road, null, 0.6);
  ribbon(-HALF + 0.15, -HALF + 0.45, 0.012, flatStd(0xf0f0f0));
  ribbon(HALF - 0.45, HALF - 0.15, 0.012, flatStd(0xf0f0f0));
  const curvy = (i) => Math.abs(S[i].k) > 0.018;
  const red = flatStd(0xd9342b), white = flatStd(0xf4f4f4);
  for (const [a, b] of [[HALF, HALF + 1.2], [-HALF - 1.2, -HALF]]) {
    ribbon(a, b, 0.018, red, (i) => curvy(i) && (i >> 1) % 2 === 0);
    ribbon(a, b, 0.018, white, (i) => curvy(i) && (i >> 1) % 2 === 1);
  }
  const driftZone = (i) => Math.abs(S[i].k) > 0.03;
  ribbon(-HALF + 0.6, HALF - 0.6, 0.008, new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }), driftZone);

  const b = new gfx.Batch();
  const tyre = gfx.std(0x17181b, { roughness: 0.9 }), rail = gfx.std(0xd5dae2, { roughness: 0.4, metalness: 0.6 }), blue = gfx.std(0x00a6c4), gold = gfx.std(0xfec50c);
  for (let i = 0; i < N; i += 2) {
    const s = S[i];
    for (const side of [-1, 1]) {
      const p = at(i, side * (WALL + 0.35));
      b.add(gfx.box(0.3, 0.75, DS * 2.15), (i >> 3) % 2 ? rail : side > 0 ? blue : gold, p.x, 0.42, p.z, s.h);
      if (curvy(i) && i % 4 === 0 && side * s.k < 0) { const q = at(i, side * (WALL - 0.4)); b.add(new T.TorusGeometry(0.42, 0.18, 6, 12), tyre, q.x, 0.19, q.z, 0, Math.PI / 2, 0); }
    }
  }
  /* трибуналар, ағаштар, DRIFT белгілері */
  const tm = W.treeMats();
  const stand = gfx.std(0x39414d), seats = [gfx.std(0xd3121f), gfx.std(0x00a6c4), gfx.std(0xfec50c)];
  for (let k = 0; k < 4; k++) {
    for (let x = -54; x <= 34; x += 22) b.add(gfx.box(20, 1, 3), k === 3 ? stand : seats[(k + ((x + 54) / 22)) % 3 | 0], x, 0.5 + k * 1.1, 106 + k * 2.6);
  }
  b.add(gfx.box(110, 0.3, 11), stand, -10, 7.6, 111);
  for (let x = -64; x <= 44; x += 18) b.add(gfx.box(0.3, 7.6, 0.3), rail, x, 3.8, 115);
  for (let i = 0; i < 240; i++) {
    const x = G.rand(-230, 215), z = G.rand(-160, 150);
    if (S.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < 290) || (z > 98 && x > -75 && x < 55)) continue;
    W.tree(b, tm, x, z, G.rand(1, 2));
  }
  b.build(scene);
  let zoneStart = false;
  for (let i = 0; i < N; i++) {
    const z = driftZone(i);
    if (z && !zoneStart) { const p = at(i, (S[i].k > 0 ? 1 : -1) * (WALL + 2)); W.sign(scene, p.x, p.z, S[i].h + Math.PI, 'blue', 'DRIFT'); }
    zoneStart = z;
  }
  /* старт қақпасы */
  const gate = 6;
  {
    const s = S[gate], g = new T.Group();
    g.position.set(s.x, 0, s.z); g.rotation.y = s.h;
    for (const x of [-WALL, WALL]) { const m = new T.Mesh(gfx.box(0.5, 7, 0.5), rail); m.position.set(x, 3.5, 0); g.add(m); }
    const top = new T.Mesh(gfx.box(WALL * 2 + 0.5, 1.6, 0.4), gfx.std(0x10151d)); top.position.y = 6.6; g.add(top);
    const sign = new T.Mesh(new T.PlaneGeometry(14, 1.4), new T.MeshBasicMaterial({ map: gfx.label('АВТОДРОМ KZ  GRAND PRIX', { w: 1024, h: 104, color: '#fec50c', size: 80 }), transparent: true }));
    sign.position.set(0, 6.6, -0.22); sign.rotation.y = Math.PI; g.add(sign);
    for (let i = 0; i < 28; i++) for (let j = 0; j < 2; j++) {
      const q = new T.Mesh(gfx.flat(0.5, 0.5), (i + j) % 2 ? white : tyre);
      q.position.set(-6.75 + i * 0.5, 0.02, -0.25 + j * 0.5); g.add(q);
    }
    scene.add(g);
  }

  const startIdx = 0;
  const startPos = (row, col) => {
    const i = (startIdx + N - row * 6) % N, p = at(i, col * 3.2);
    return { x: p.x, z: p.z, h: S[i].h, idx: i };
  };

  /* боттардың жылдамдық профилі */
  const vmax = S.map((s) => Math.min(50, Math.sqrt(10.5 / Math.max(Math.abs(s.k), 1e-4))));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = N - 1; i >= 0; i--) vmax[i] = Math.min(vmax[i], Math.sqrt(vmax[(i + 1) % N] ** 2 + 2 * 6.5 * DS));
  }

  const bots = [];
  if (mode === 'bots') {
    [['porsche', '#00a6c4', 0.82, 0, 1], ['supra', '#f5b800', 0.77, 1, -1], ['eclass', '#8d949c', 0.72, 1, 1]].forEach(([id, color, skill, row, col]) => {
      const spec = G.carById(id);
      const model = G.buildCar(spec, { lite: true, color, rimColor: '#4a4e55' });
      scene.add(model.group);
      const sp = startPos(row, col);
      const bot = { model, spec, skill, s: -row * 6 * DS, v: 0, off: col * 3.2, lane: col * 2.6, x: sp.x, z: sp.z, h: sp.h, col: { t: 'b', x: sp.x, z: sp.z, hw: spec.W / 2, hd: spec.L / 2, a: sp.h, kind: 'car', id: -row * 10 - col - 100 }, done: 0 };
      bot.col.owner = bot;
      model.group.position.set(sp.x, 0, sp.z); model.group.rotation.y = sp.h;
      bots.push(bot);
    });
  }

  const R = { count: mode === 'free' ? 0 : 3.8, lastBeep: 4, time: 0, lapTime: 0, lap: 1, idx: 0, progress: 0, half: false, drift: 0, combo: 0, comboT: 0, best: G.save.bestLap, finished: false, wrong: 0 };
  const spawn = startPos(0, mode === 'bots' ? -1 : 0);
  R.idx = spawn.idx;

  function nearest(x, z, from) {
    let best = from, bd = 1e9;
    for (let k = -14; k <= 14; k++) {
      const i = (from + k + N) % N, d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  const mini = W.miniCanvas(-200, -135, 180, 120, 2, (c) => {
    c.lineJoin = 'round';
    const path = () => { c.beginPath(); S.forEach((s, i) => (i ? c.lineTo(s.x, s.z) : c.moveTo(s.x, s.z))); c.closePath(); };
    path(); c.strokeStyle = '#11151b'; c.lineWidth = 20; c.stroke();
    path(); c.strokeStyle = '#6a727e'; c.lineWidth = 12; c.stroke();
    c.fillStyle = '#fec50c'; c.fillRect(S[gate].x - 3, S[gate].z - 8, 6, 16);
  });

  session.instruct(mode === 'bots' ? '3 айналым: боттардан бұрын мәреге жетіңіз' : mode === 'time' ? '3 айналым уақытқа. Қызғылт сары аймақтарда дрифт жасап ұпай жинаңыз' : 'Еркін жаттығу: қалағаныңызша жүріңіз');

  return {
    scene, sky, mini,
    spawn: { x: spawn.x, z: spawn.z, h: spawn.h },
    race: R,
    get mu() { return (G.save.rain ? 0.7 : 1.05); },
    heightAt: () => 0,
    near(x, z) {
      const out = grid.near(x, z);
      for (const bot of bots) if (Math.abs(bot.x - x) < 12 && Math.abs(bot.z - z) < 12) out.push(bot.col);
      return out;
    },
    onHit(col) { if (col.kind === 'car') { col.owner.v *= 0.85; col.owner.off += (col.owner.x - session.car.x) * 0.05; } },
    locked: () => R.count > 0.8,
    markers: () => bots.map((o) => ({ x: o.x, z: o.z, color: o.model.mats.paint.color.getStyle() })),
    reset() {
      const s = S[R.idx];
      session.car.place(s.x, s.z, s.h);
    },
    rank() {
      return 1 + bots.filter((o) => (o.done ? o.done : 0) > 0 ? !R.finished || o.done < R.time : o.s > R.progress).length;
    },
    update(dt) {
      const car = session.car;
      if (R.count > 0) {
        R.count -= dt;
        const n = Math.ceil(R.count - 0.8);
        if (n < R.lastBeep && n >= 0) {
          R.lastBeep = n;
          session.big(n > 0 ? String(n) : 'АЛҒА!');
          G.audio.beep(n > 0 ? 520 : 1040);
        }
      }
      const go = R.count <= 0.8;
      /* ойыншының трассадағы орны */
      const i = nearest(car.x, car.z, R.idx);
      let step = i - R.idx;
      if (step > N / 2) step -= N;
      if (step < -N / 2) step += N;
      R.idx = i;
      R.progress += step * DS;
      const s = S[i];
      const lat = (car.x - s.x) * s.rx + (car.z - s.z) * s.rz;
      const limit = WALL - car.hw - 0.1;
      if (Math.abs(lat) > limit) {
        const sign = Math.sign(lat);
        const power = car.push({ nx: -s.rx * sign, nz: -s.rz * sign, depth: Math.abs(lat) - limit });
        if (power > 2) G.audio.crash(power / 14);
      }
      if (Math.abs(lat) > HALF + 1.2) car.vf *= 1 - 0.55 * dt;

      if (go && !R.finished && mode !== 'free') {
        R.time += dt; R.lapTime += dt;
        if (R.progress >= R.lap * LEN) {
          if (!R.best || R.lapTime < R.best) { R.best = R.lapTime; G.save.bestLap = R.best; G.persist(); session.toast('Жаңа рекорд: ' + G.fmtTime(R.best), 'ok'); }
          else session.toast('Айналым уақыты: ' + G.fmtTime(R.lapTime), 'ok');
          session.sound('good');
          R.lapTime = 0; R.lap++;
          if (R.lap > LAPS) { R.finished = true; R.lap = LAPS; session.finishRace(R, this.rank()); }
        }
      }
      const dir = car.vf * (Math.sin(car.h) * s.tx + Math.cos(car.h) * s.tz);
      R.wrong = dir < -4 ? R.wrong + dt : 0;
      if (R.wrong > 1.5) { session.toast('Қате бағыт! Кері бұрылыңыз', 'warn'); R.wrong = -1.5; }

      /* дрифт */
      const sliding = Math.abs(car.vr) > 1.6 && car.speed > 9;
      if (sliding) { R.combo += Math.abs(car.vr) * car.speed * dt * (driftZone(i) ? 1.6 : 0.4); R.comboT = 0.7; }
      else if (R.combo > 0) {
        R.comboT -= dt;
        if (R.comboT <= 0) { R.drift += Math.round(R.combo); R.combo = 0; }
      }

      for (const bot of bots) {
        const k = ((Math.round(bot.s / DS) % N) + N) % N;
        const target = !go ? 0 : Math.min(vmax[(k + 3) % N] * bot.skill, bot.spec.top * 0.8);
        bot.v = target > bot.v ? Math.min(target, bot.v + bot.spec.accel * 0.85 * dt) : Math.max(target, bot.v - 14 * dt);
        bot.s += bot.v * dt;
        bot.off = G.damp(bot.off, bot.lane, 0.7, dt);
        const u = (((bot.s / DS) % N) + N) % N, i0 = Math.floor(u), f = u - i0, i1 = (i0 + 1) % N;
        const a = at(i0, bot.off), c = at(i1, bot.off);
        bot.x = G.lerp(a.x, c.x, f); bot.z = G.lerp(a.z, c.z, f);
        bot.h = S[i0].h + G.angDiff(S[i1].h, S[i0].h) * f;
        bot.model.group.position.set(bot.x, 0, bot.z);
        bot.model.group.rotation.y = bot.h;
        Object.assign(bot.col, { x: bot.x, z: bot.z, a: bot.h });
        if (!bot.done && bot.s >= LAPS * LEN) bot.done = R.time;
      }
    }
  };
};
