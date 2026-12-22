/* Автодром: 120 балдық емтихан картасы */
'use strict';
G.maps.autodrome = (session) => {
  const T = THREE, gfx = G.gfx, W = G.world;
  const scene = new T.Scene();
  const sky = gfx.makeSky(scene);
  const hills = W.mountains(scene, 520);
  sky.set(G.save.night, G.save.rain);
  hills(G.save.night, G.save.rain);
  const grid = new W.Grid(12);
  const b = new gfx.Batch();
  const exam = session.mode === 'exam';

  const asphalt = gfx.std(0xffffff, { map: gfx.asphaltTex('#4a4e55', [26, 20]), roughness: G.save.rain ? 0.22 : 0.9, metalness: G.save.rain ? 0.35 : 0 });
  const grass = gfx.std(0x3f6b37, { roughness: 1 });
  const outer = gfx.std(0x56704a, { roughness: 1 });
  const white = gfx.std(0xf2f2f2, { roughness: 0.6 });
  const yellow = gfx.std(0xfec50c, { roughness: 0.6 });
  const red = gfx.std(0xd63a32, { roughness: 0.6 });
  const concrete = gfx.std(0x8d9096, { roughness: 0.85 });
  const metal = gfx.std(0xb9bec6, { roughness: 0.35, metalness: 0.8 });
  const blue = gfx.std(0x007f99, { roughness: 0.6 });

  const ground = new T.Mesh(gfx.flat(108, 80), asphalt);
  ground.position.set(0, 0, -4); ground.receiveShadow = true; scene.add(ground);
  const field = new T.Mesh(gfx.flat(900, 900), outer);
  field.position.y = -0.05; scene.add(field);

  const line = (x, z, w, d, mat, y) => b.add(gfx.flat(w, d), mat || white, x, y || 0.012, z);

  /* бордюр: қызыл-ақ жолақты, соғылса айып */
  function curb(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2), along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, s = len / n;
      b.add(gfx.box(along ? s : 0.34, 0.24, along ? 0.34 : s), i % 2 ? white : red, G.lerp(x0, x1, t), 0.12, G.lerp(z0, z1, t));
    }
    W.rectCol(grid, Math.min(x0, x1) - (along ? 0 : 0.17), Math.min(z0, z1) - (along ? 0.17 : 0), Math.max(x0, x1) + (along ? 0 : 0.17), Math.max(z0, z1) + (along ? 0.17 : 0), 'curb');
  }
  curb(-54, 36, 54, 36); curb(-54, -44, 54, -44); curb(-54, -44, -54, 36); curb(54, -44, 54, 36);
  curb(-54, 6, 42, 6); curb(42, 6, 42, 24); curb(-54, 24, 42, 24);
  curb(-42, -6, 54, -6); curb(-42, -18, -42, -6); curb(-42, -18, 54, -18);

  /* аралдардағы көгал мен ағаштар */
  b.add(gfx.flat(95.6, 17.6), grass, -6, 0.02, 15);
  b.add(gfx.flat(95.6, 11.6), grass, 6, 0.02, -12);
  const tm = W.treeMats();
  for (let x = -50; x <= 38; x += 8) W.tree(b, tm, x, 15 + (x % 16 ? 3 : -3), G.rand(0.8, 1.1));
  for (let x = -36; x <= 50; x += 11) W.tree(b, tm, x, -12, G.rand(0.7, 0.9));
  for (let x = -62; x <= 62; x += 9) { W.tree(b, tm, x, 44 + G.rand(-2, 2), G.rand(1, 1.5)); W.tree(b, tm, x, -52 + G.rand(-2, 2), G.rand(1, 1.5)); }
  for (let z = -42; z <= 36; z += 9) { W.tree(b, tm, -61, z, G.rand(1, 1.4)); W.tree(b, tm, 61, z, G.rand(1, 1.4)); }

  /* қоршау мен басқару орталығының ғимараты */
  for (let x = -58; x <= 58; x += 3) { b.add(gfx.box(0.1, 1.5, 0.1), metal, x, 0.75, -48); b.add(gfx.box(0.1, 1.5, 0.1), metal, x, 0.75, 40); }
  b.add(gfx.box(116, 0.08, 0.06), metal, 0, 1.35, -48); b.add(gfx.box(116, 0.08, 0.06), metal, 0, 1.35, 40);
  b.add(gfx.box(30, 7, 9), gfx.std(0xe9edf0), -18, 3.5, -57);
  b.add(gfx.box(30.6, 0.6, 9.6), blue, -18, 7.3, -57);
  for (let x = -30; x <= -6; x += 4) b.add(gfx.box(2.4, 2.2, 0.1), gfx.std(0x27425c, { roughness: 0.1, metalness: 0.8 }), x, 2.6, -52.45);
  const title = new T.Mesh(new T.PlaneGeometry(16, 2), new T.MeshBasicMaterial({ map: gfx.label('АВТОДРОМ KZ · ЖАТТЫҒУ ОРТАЛЫҒЫ', { w: 1024, h: 128, bg: '#0b2a38' }) }));
  title.position.set(-18, 5.4, -52.4); scene.add(title);

  const ground_label = (text, x, z, w, ry) => {
    const m = new T.Mesh(gfx.flat(w, w / 4), new T.MeshBasicMaterial({ map: gfx.label(text), transparent: true, opacity: 0.85, depthWrite: false }));
    m.position.set(x, 0.03, z); m.rotation.y = ry; scene.add(m);
  };

  /* 1. Старт */
  line(-43, 30, 0.35, 11.4, yellow);
  ground_label('СТАРТ', -40.5, 30, 6, -Math.PI / 2);

  /* 2. Жаяу жүргіншілер өткелі */
  for (let z = 24.8; z < 36; z += 1.2) line(-24, z, 3, 0.6);
  line(-27.6, 30, 0.4, 11.6);
  W.sign(scene, -28.5, 36.8, -Math.PI / 2, 'blue', '🚶');
  const ped = W.pedestrian(scene, 0xfec50c);
  ped.group.position.set(-24, 0, 37.5);
  let pedState = 'wait';

  /* 3. Бағдаршам */
  line(-8, 30, 0.4, 11.6);
  for (let z = 24.8; z < 36; z += 1.2) line(-4, z, 2.4, 0.55);
  const lm = W.lightMats();
  W.trafficLight(scene, -6.5, 36.7, -Math.PI / 2, lm);
  W.trafficLight(scene, -6.5, 23.3, -Math.PI / 2, lm);
  let light = 'g', lightT = 0, lightPhase = 0;
  W.setLight(lm, light);

  /* 4. Эстакада */
  const rampH = (x) => (x < 8 || x > 36 ? 0 : x < 18 ? (x - 8) * 0.12 : x < 26 ? 1.2 : (36 - x) * 0.12);
  {
    const s = new T.Shape();
    s.moveTo(8, 0); s.lineTo(18, 1.2); s.lineTo(26, 1.2); s.lineTo(36, 0); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false });
    const m = new T.Mesh(g, gfx.std(0x6c7078, { roughness: 0.85 }));
    m.position.z = 25.5; m.castShadow = true; m.receiveShadow = true; scene.add(m);
  }
  const ang = Math.atan(0.12);
  for (const z of [25.7, 34.3]) {
    b.add(gfx.box(10.05, 0.02, 0.22), yellow, 13, 0.615, z, 0, 0, ang);
    b.add(gfx.box(8, 0.02, 0.22), yellow, 22, 1.215, z);
    b.add(gfx.box(10.05, 0.02, 0.22), yellow, 31, 0.615, z, 0, 0, -ang);
    for (let x = 8; x <= 36; x += 2.8) b.add(gfx.box(0.09, 0.9, 0.09), metal, x, rampH(x) + 0.45, z < 30 ? 25.45 : 34.55);
    const rz = z < 30 ? 25.45 : 34.55;
    b.add(gfx.box(10.1, 0.08, 0.08), metal, 13, 1.5, rz, 0, 0, ang);
    b.add(gfx.box(8, 0.08, 0.08), metal, 22, 2.1, rz);
    b.add(gfx.box(10.1, 0.08, 0.08), metal, 31, 1.5, rz, 0, 0, -ang);
  }
  for (const x of [11.6, 16.6]) b.add(gfx.box(0.3, 0.02, 8.4), white, x, rampH(x) + 0.015, 30, 0, 0, ang);
  W.rectCol(grid, 8, 24, 36, 25.5, 'curb');
  W.rectCol(grid, 8, 34.5, 36, 36, 'curb');
  b.add(gfx.box(28, 0.14, 1.4), concrete, 22, 0.07, 24.75);
  b.add(gfx.box(28, 0.14, 1.4), concrete, 22, 0.07, 35.25);
  W.sign(scene, 7, 36.9, -Math.PI / 2, 'warn', '12%');

  /* 5. Теміржол өткелі */
  for (const x of [22.6, 24.4]) b.add(gfx.box(0.14, 0.09, 11.6), metal, x, 0.05, 0);
  for (let z = -5.5; z <= 5.5; z += 0.9) b.add(gfx.box(2.8, 0.04, 0.34), gfx.std(0x4a3426), 23.5, 0.02, z);
  line(27.6, 0, 0.4, 11.4);
  W.sign(scene, 30, -6.9, Math.PI / 2, 'warn', '🚆');
  const barrier = new T.Group();
  barrier.position.set(26, 1.1, -5.8);
  for (let i = 0; i < 9; i++) {
    const seg = new T.Mesh(gfx.box(0.12, 0.14, 1.25), i % 2 ? white : red);
    seg.position.z = 0.65 + i * 1.25; seg.castShadow = true; barrier.add(seg);
  }
  scene.add(barrier);
  b.add(gfx.box(0.3, 1.3, 0.3), concrete, 26, 0.65, -6);
  const blink = [gfx.glow(0x300808), gfx.glow(0x300808)];
  blink.forEach((m, i) => { const l = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), m); l.position.set(26.2, 2.3, -6.3 + i * 0.5); scene.add(l); });
  let rail = 'idle', railT = 0, barrierA = 1;

  /* 6. Змейка */
  const cones = [];
  const addCone = (x, z) => {
    const mesh = W.cone(scene, x, z);
    const col = grid.add({ t: 'c', x, z, r: 0.22, kind: 'cone' });
    cones.push({ mesh, col, x, z, fall: 0 });
    col.cone = cones[cones.length - 1];
  };
  const snake = [12, 1, -10, -21, -32].map((x, i) => ({ x, side: i % 2 ? 1 : -1, done: false }));
  snake.forEach((s) => { addCone(s.x, 0); line(s.x, s.side * 2.3, 1.4, 0.35, yellow); });
  ground_label('ЗМЕЙКА', 18, 3.6, 6, Math.PI / 2);

  /* 7. Параллель паркинг */
  const park = { x0: -28.4, x1: -19.6, z0: -21.7, z1: -18.15 };
  line((park.x0 + park.x1) / 2, park.z0, park.x1 - park.x0, 0.18, yellow);
  line(park.x0, (park.z0 + park.z1) / 2, 0.18, park.z1 - park.z0, yellow);
  line(park.x1, (park.z0 + park.z1) / 2, 0.18, park.z1 - park.z0, yellow);
  addCone(park.x0 - 0.25, park.z0); addCone(park.x1 + 0.25, park.z0); addCone(park.x0 - 0.25, -19.6); addCone(park.x1 + 0.25, -19.6);
  W.sign(scene, -18, -17, -Math.PI / 2, 'blue', 'P');
  ground_label('ПАРАЛЛЕЛЬ', -24, -23.2, 7, 0);

  /* 8. Бокс: артқа шегініп кіру */
  const bx = { x0: -0.1, x1: 4, z0: -40.3, z1: -33 };
  line(bx.x0, (bx.z0 + bx.z1) / 2, 0.2, bx.z1 - bx.z0, yellow);
  line(bx.x1, (bx.z0 + bx.z1) / 2, 0.2, bx.z1 - bx.z0, yellow);
  line((bx.x0 + bx.x1) / 2, bx.z0, bx.x1 - bx.x0, 0.2, yellow);
  for (const x of [bx.x0, bx.x1]) for (const z of [bx.z0, (bx.z0 + bx.z1) / 2, bx.z1]) addCone(x, z);
  addCone((bx.x0 + bx.x1) / 2, bx.z0 - 0.25);
  ground_label('БОКС · R', 2, -31.3, 5.5, 0);

  /* 9. Кері бұрылу және 10. мәре */
  ground_label('РАЗВОРОТ', 40, -31, 9, -Math.PI / 2);
  W.sign(scene, 52.8, -26, -Math.PI / 2, 'blue', '↶');
  for (let z = -43; z < -30; z += 1) line(19, z, 0.9, 0.5, Math.round(z) % 2 ? white : red);
  ground_label('МӘРЕ', 15.5, -36.5, 6, Math.PI / 2);

  b.build(scene);

  /* маршрут стрелкалары */
  const route = [[-47, 30], [-30, 30], [-6, 30], [13, 30], [22, 30], [40, 30], [47, 25], [48, 8], [44, 1], [30, 0], [19, 0], [12, -2.1], [1, 2.1], [-10, -2.1], [-21, 2.1], [-32, -2.1], [-41, 0], [-45, 0], [-48, -6], [-48, -19], [-42, -25], [-33, -25], [-24, -19.9], [-14, -26], [9, -27], [2, -36.5], [3, -28], [34, -24], [45, -27], [46, -33], [40, -37], [19, -36.5]];
  {
    const shape = new T.Shape();
    shape.moveTo(0, 0.55); shape.lineTo(0.5, -0.3); shape.lineTo(0, -0.05); shape.lineTo(-0.5, -0.3); shape.closePath();
    const ag = new T.ShapeGeometry(shape); ag.rotateX(Math.PI / 2);
    const am = new T.MeshBasicMaterial({ color: 0x33e0ff, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false });
    const bb = new gfx.Batch();
    for (let i = 1; i < route.length; i++) {
      const [x0, z0] = route[i - 1], [x1, z1] = route[i];
      const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
      for (let d = 2; d < len; d += 3.2) {
        const x = x0 + ((x1 - x0) * d) / len, z = z0 + ((z1 - z0) * d) / len;
        bb.add(ag, am, x, rampH(x) * (z > 24 ? 1 : 0) + 0.05, z, a);
      }
    }
    bb.build(scene, { cast: false, receive: false });
  }
  const marker = new T.Mesh(new T.ConeGeometry(0.55, 1.3, 4), gfx.glow(0xfec50c, { transparent: true, opacity: 0.9 }));
  marker.rotation.x = Math.PI;
  scene.add(marker);

  const mini = W.miniCanvas(-58, -48, 58, 40, 4, (c) => {
    c.fillStyle = '#3a3f47'; c.fillRect(-54, -44, 108, 80);
    c.fillStyle = '#2f5a2c'; c.fillRect(-54, 6, 96, 18); c.fillRect(-42, -18, 96, 12);
    c.strokeStyle = '#33e0ff'; c.lineWidth = 0.9; c.beginPath();
    route.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.stroke();
    c.strokeStyle = '#fec50c'; c.lineWidth = 0.6;
    for (const r of [park, bx]) c.strokeRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
  });

  /* ---------- емтихан логикасы ---------- */
  const S = {
    score: 120, penalties: [], step: 0, finished: false, clock: 0,
    signals: [
      { name: 'стартта', side: 'left', r: [-54, 24, -38, 36] },
      { name: 'солға бұрылғанда', side: 'left', r: [38, 24, 54, 36] },
      { name: 'солға бұрылғанда', side: 'left', r: [42, -6, 54, 12] },
      { name: 'оңға бұрылғанда', side: 'right', r: [-54, -6, -37, 6] },
      { name: 'оңға бұрылғанда', side: 'right', r: [-54, -30, -40, -18] },
      { name: 'паркингте', side: 'right', r: [-35, -30, -14, -18] },
      { name: 'разворотта', side: 'left', r: [30, -44, 54, -18] }
    ],
    once: {}, cool: {}, prevFront: null
  };
  function penalty(points, text, key) {
    if (S.finished) return;
    if (key) { if (S.once[key]) return; S.once[key] = true; }
    S.score = Math.max(0, S.score - points);
    S.penalties.push({ points, text });
    session.penalty(points, text);
  }

  const inRect = (car, r) => car.x > r[0] && car.z > r[1] && car.x < r[2] && car.z < r[3];
  const inside = (car, q) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([i, j]) => {
    const p = G.local2world(car.x, car.z, car.h, i * car.hw, j * car.hd);
    return p.x > q.x0 - 0.12 && p.x < q.x1 + 0.12 && p.z > q.z0 - 0.12 && p.z < q.z1 + 0.12;
  });

  let parkT = 0, boxT = 0, boxWarn = false;
  const est = { stopped: false, t: 0, hold: 0, maxX: -99 };
  const steps = [
    { text: 'Белдікті тағыңыз, Start басыңыз, сол поворотникті қосып, старттан шығыңыз', at: [-38, 30], done: (c) => c.x > -38 },
    { text: 'Жаяу жүргіншіге жол беріңіз: стоп-сызықта тоқтаңыз', at: [-24, 30], done: (c) => c.x > -20 && c.z > 20 },
    { text: 'Бағдаршам: қызылда стоп-сызық алдында тоқтаңыз', at: [-6, 30], done: (c) => c.x > -2 && c.z > 20 },
    { text: 'Эстакада: ақ сызықтар арасында тоқтап, ручник тартыңыз', at: [14, 30], done: (c) => c.x > 37 && c.z > 20 },
    { text: 'Сол поворотник: солға бұрылыңыз', at: [48, 14], done: (c) => c.z < 12 && c.x > 36 },
    { text: 'Теміржол өткелі: стоп-сызықта тоқтап, содан кейін өтіңіз', at: [27, 0], done: (c) => c.x < 19 && c.z < 8 },
    { text: 'Змейка: сары белгілер жағынан конустарды айналып өтіңіз', at: [-10, 0], done: (c) => c.x < -36 && c.z < 8 },
    { text: 'Оң поворотник: оңға бұрылыңыз', at: [-48, -14], done: (c) => c.z < -12 && c.x < -36 },
    { text: 'Тағы оңға бұрылыңыз', at: [-40, -25], done: (c) => c.x > -38 && c.z < -18 },
    { text: 'Параллель паркинг: оң поворотник, артқа шегініп орынға тұрыңыз', at: [-24, -20], done: () => false },
    { text: 'Бокс: R беріліспен артқа шегініп кіріп, тоқтаңыз', at: [2, -36], done: () => false },
    { text: 'Разворот: сол поворотникпен кері бұрылыңыз', at: [42, -30], done: (c) => c.x < 28 && c.z < -28 && Math.abs(G.angDiff(c.h, -Math.PI / 2)) < 0.8 },
    { text: 'Мәреге тоқтап, ручник тартыңыз', at: [19, -36.5], done: () => false }
  ];
  const nextStep = () => {
    S.step++;
    session.sound('good');
    if (steps[S.step]) session.instruct(steps[S.step].text, S.step + 1, steps.length);
  };

  function logic(dt, car) {
    S.clock += dt;
    const fx = car.x + Math.sin(car.h) * car.hd, fz = car.z + Math.cos(car.h) * car.hd;
    const prev = S.prevFront || { x: fx, z: fz };
    S.prevFront = { x: fx, z: fz };
    const inA = fz > 23 && fz < 37, inB = fz > -7 && fz < 7;

    if (car.speed > 1.5 && !session.belt) penalty(20, 'Қауіпсіздік белдігі тағылмаған', 'belt');
    if (car.kmh > 32 && !(S.cool.speed > S.clock)) { S.cool.speed = S.clock + 12; penalty(10, 'Автодромда жылдамдық 30 км/сағ-тан асты'); }

    S.signals.forEach((z) => {
      const now = inRect(car, z.r);
      if (z.checked) return;
      if (now) { z.inside = true; if (session.blinker === z.side && car.speed > 0.2) z.ok = true; }
      else if (z.inside) { z.checked = true; if (!z.ok) penalty(10, 'Поворотник қосылмады (' + z.name + ')'); }
    });

    /* жаяу жүргінші */
    const p = ped.group.position;
    if (pedState === 'wait' && car.x > -42 && fx < -27 && fz > 22) pedState = 'walk';
    if (pedState === 'walk') {
      p.z -= 1.9 * dt; ped.walk(dt, 1.9);
      if (p.z < 22.6) { pedState = 'done'; ped.walk(0, 0); }
    }
    const blocked = pedState === 'walk' && p.z > 23.8;
    if (inA && prev.x < -27.6 && fx >= -27.6 && blocked) penalty(20, 'Жаяу жүргіншіге жол бермедіңіз, стоп-сызықтан өттіңіз', 'ped');
    if (G.circleHit(car.box(), p.x, p.z, 0.3) && car.speed > 0.3) penalty(40, 'Жаяу жүргіншіні қақтыңыз!', 'pedhit');

    /* бағдаршам */
    if (lightPhase === 0 && car.x > -22 && fx < -10 && fz > 22) { lightPhase = 1; lightT = 0; light = 'y'; }
    if (lightPhase) {
      lightT += dt;
      if (lightPhase === 1 && lightT > 1.2) { lightPhase = 2; lightT = 0; light = 'r'; }
      else if (lightPhase === 2 && lightT > 6) { lightPhase = 3; lightT = 0; light = 'ry'; }
      else if (lightPhase === 3 && lightT > 1) { lightPhase = 4; light = 'g'; }
      W.setLight(lm, light);
    }
    if (inA && prev.x < -8 && fx >= -8 && light.includes('r')) { S.ranLine = true; penalty(10, 'Стоп-сызықтан өтіп кеттіңіз', 'stopline'); }
    if (S.ranLine && fx > -5 && light.includes('r')) penalty(30, 'Қызыл бағдаршамға өттіңіз', 'red');
    if (inA && prev.x < -8 && fx >= -8 && light === 'y' && lightPhase === 1 && car.kmh < 8) penalty(10, 'Сары шамда стоп-сызықтан өттіңіз', 'yellow');

    /* эстакада */
    const onRamp = car.z > 24 && car.x > 8 && car.x < 20;
    if (onRamp) {
      if (car.x > 10 && car.x < 18 && car.speed < 0.08 && car.input.handbrake) {
        est.t += dt;
        if (est.t > 1.2 && !est.stopped) {
          est.stopped = true; est.hold = car.x;
          if (car.x < 11.3 || car.x > 17) penalty(10, 'Эстакадада белгіленген аймақтан тыс тоқтадыңыз', 'estzone');
          session.sound('good');
          session.toast('Тоқтадыңыз! Енді кері сырғымай қозғалыңыз', 'ok');
        }
      } else est.t = 0;
      est.maxX = Math.max(est.maxX, car.x);
      if (car.x < est.maxX - 0.5 && car.x < 18) penalty(20, 'Эстакадада кері сырғып кеттіңіз', 'rollback');
    }
    if (car.z > 24 && car.x > 21 && car.x < 30 && !est.stopped) penalty(20, 'Эстакадада тоқтамадыңыз', 'eststop');

    /* теміржол */
    if (rail === 'idle' && inB && fx < 42 && fx > 29 && car.x > 0) { rail = 'closing'; railT = 0; session.sound('bell'); }
    if (rail === 'closing') { railT += dt; if (railT > 4.2) rail = 'open'; }
    const closed = rail === 'closing' && railT > 0.8;
    barrierA = G.damp(barrierA, closed ? 0 : 1, 3, dt);
    barrier.rotation.x = -barrierA * 1.45;
    blink.forEach((m, i) => m.color.setHex(rail === 'closing' && Math.floor(S.clock * 2.5) % 2 === i ? 0xff2222 : 0x300808));
    if (inB && fx >= 27.5 && fx < 31.5 && car.speed < 0.15) S.railStop = true;
    if (inB && prev.x > 27.6 && fx <= 27.6 && car.x < 34) {
      if (closed) penalty(30, 'Жабық шлагбаумнан өтуге тырыстыңыз', 'railred');
      else if (!S.railStop) penalty(20, 'Теміржол алдындағы стоп-сызықта тоқтамадыңыз', 'railstop');
    }

    /* змейка */
    for (const s of snake) {
      if (s.done || car.z > 8 || car.z < -8) continue;
      if (car.x < s.x && car.x > s.x - 3) {
        s.done = true;
        if (car.z * s.side < 0.7) penalty(10, 'Змейка дұрыс орындалмады');
      }
    }

    /* паркинг пен бокс */
    if (S.step === 9) {
      const straight = Math.abs(Math.sin(G.angDiff(car.h, Math.PI / 2))) < 0.24;
      parkT = car.speed < 0.1 && straight && inside(car, park) ? parkT + dt : 0;
      if (parkT > 1) { session.toast('Параллель паркинг орындалды', 'ok'); nextStep(); }
      else if (car.x > -5) { penalty(20, 'Параллель паркинг орындалмады', 'park'); nextStep(); }
    } else if (S.step === 10) {
      const reversedIn = Math.abs(G.angDiff(car.h, 0)) < 0.3;
      const stopped = car.speed < 0.1 && inside(car, bx);
      boxT = stopped && reversedIn ? boxT + dt : 0;
      if (stopped && !reversedIn && !boxWarn) { boxWarn = true; session.toast('Боксқа артқа шегініп (R) кіру керек', 'warn'); }
      if (boxT > 1) { session.toast('Боксқа кіру орындалды', 'ok'); nextStep(); }
      else if (car.x > 20 && car.z < -18) { penalty(20, 'Боксқа кері кіру орындалмады', 'box'); nextStep(); }
    } else if (S.step === 12) {
      if (car.x > 11 && car.x < 27 && car.z < -29 && car.speed < 0.1 && car.input.handbrake) { S.finished = true; session.finishExam(S); }
    } else if (steps[S.step] && steps[S.step].done(car)) nextStep();
  }

  session.instruct(steps[0].text, 1, steps.length);

  return {
    scene, sky, mini,
    mu: G.save.rain ? 0.7 : 1,
    exam: S,
    spawn: { x: -48, z: 30, h: Math.PI / 2 },
    heightAt: (x, z) => (z > 25 && z < 35 ? rampH(x) : 0),
    near: (x, z) => grid.near(x, z),
    onHit(col, power) {
      if (col.kind === 'cone') {
        col.dead = true; col.cone.fall = 0.01;
        col.cone.dx = col.x - session.car.x; col.cone.dz = col.z - session.car.z;
        session.sound('cone');
        penalty(10, 'Конусты қақтыңыз');
      } else if (power > 0.15) {
        if (!(S.cool.curb > S.clock)) { S.cool.curb = S.clock + 2.5; penalty(10, 'Бордюрді/қоршауды қақтыңыз'); }
      }
    },
    onStall() { penalty(5, 'Қозғалтқыш өшіп қалды'); },
    target: () => (steps[S.step] ? { x: steps[S.step].at[0], z: steps[S.step].at[1] } : null),
    update(dt) {
      logic(dt, session.car);
      for (const c of cones) {
        if (!c.fall || c.fall >= 1) continue;
        c.fall = Math.min(1, c.fall + dt * 2.4);
        const d = Math.hypot(c.dx, c.dz) || 1;
        c.mesh.position.set(c.x + (c.dx / d) * c.fall * 1.6, Math.sin(c.fall * Math.PI) * 0.7 + c.fall * 0.15, c.z + (c.dz / d) * c.fall * 1.6);
        c.mesh.rotation.set((c.dz / d) * c.fall * 1.57, 0, (-c.dx / d) * c.fall * 1.57);
      }
      const t = this.target();
      marker.visible = !!t;
      if (t) { marker.position.set(t.x, rampH(t.x) * (t.z > 24 ? 1 : 0) + 3.6 + Math.sin(S.clock * 3) * 0.25, t.z); marker.rotation.y += dt * 2; }
    },
    exam_mode: exam
  };
};
