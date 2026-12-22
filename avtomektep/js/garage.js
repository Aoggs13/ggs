/* 3D гараж (шоурум) және көлік таңдау экраны */
'use strict';
G.garage = (() => {
  const T = THREE;
  let scene, camera, car = null, yaw = 0.7, drag = null, mode = 'menu', idle = 0;

  function build(env) {
    const gfx = G.gfx;
    scene = new T.Scene();
    scene.background = new T.Color(0x0b0f15);
    scene.fog = new T.Fog(0x0b0f15, 30, 62);
    scene.environment = env;
    camera = new T.PerspectiveCamera(40, 1, 0.1, 120);

    const b = new gfx.Batch();
    const floor = gfx.std(0x1b2029, { roughness: 0.28, metalness: 0.55 });
    const wall = gfx.std(0x1c222c, { roughness: 0.85 });
    const dark = gfx.std(0x262d38, { roughness: 0.5, metalness: 0.5 });
    const red = gfx.std(0xb8252c, { roughness: 0.35, metalness: 0.5 });
    const tyre = gfx.std(0x121316, { roughness: 0.9 });
    const sky = gfx.glow(0x12c3e0), white = gfx.glow(0xdfeaf5), gold = gfx.glow(0xfec50c);

    b.add(gfx.flat(90, 90), floor, 0, 0, 0);
    b.add(new T.CylinderGeometry(3.6, 3.75, 0.12, 64), dark, 0, 0.06, 0);
    const ring = new T.TorusGeometry(3.65, 0.025, 6, 96); ring.rotateX(Math.PI / 2);
    b.add(ring, gold, 0, 0.13, 0);
    const R = 15;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R;
      /* камера жағындағы қабырға қалдырылмайды */
      b.add(gfx.box(3.5, 0.06, 0.1), i % 2 ? sky : white, Math.sin(a) * (R - 0.4), 6.4, Math.cos(a) * (R - 0.4), a);
      b.add(gfx.box(3.45, 0.05, 0.05), dark, x, 0.03, z, a);
      if (i % 2 === 0) b.add(gfx.box(0.09, 4.6, 0.05), i % 4 ? sky : white, Math.sin(a + 0.11) * (R - 0.35), 3, Math.cos(a + 0.11) * (R - 0.35), a);
    }
    for (let i = -2; i <= 2; i++) b.add(gfx.box(1.1, 0.08, 9), white, i * 3.4, 8, 0);
    /* артқы қабырғадағы жабдық */
    for (let i = 14 - 6; i <= 14 + 6; i += 2) {
      const a = (i / 28) * Math.PI * 2, x = Math.sin(a) * 13, z = Math.cos(a) * 13;
      if (i % 4 === 0) {
        b.add(gfx.box(2.2, 1.3, 0.8), red, x, 0.65, z, a);
        for (let k = 0; k < 3; k++) b.add(gfx.box(1.9, 0.05, 0.05), white, x - Math.sin(a) * 0.42, 0.35 + k * 0.35, z - Math.cos(a) * 0.42, a);
      } else {
        for (let k = 0; k < 4; k++) { const t = new T.TorusGeometry(0.48, 0.2, 8, 20); t.rotateX(Math.PI / 2); b.add(t, tyre, x, 0.22 + k * 0.4, z); }
      }
    }
    b.build(scene, { cast: false });
    const cyl = new T.Mesh(new T.CylinderGeometry(R, R, 9, 56, 1, true), wall);
    cyl.material.side = T.BackSide; cyl.position.y = 4.5; scene.add(cyl);
    scene.add(new T.HemisphereLight(0xbcd2ee, 0x1a1d24, 0.9));
    const key = new T.DirectionalLight(0xfff3e0, 2.2);
    key.position.set(5, 11, 6); key.castShadow = G.save.quality !== 'low';
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 2, far: 30 });
    key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
    const rim = new T.DirectionalLight(0x55c8ff, 1.6);
    rim.position.set(-7, 4, -6);
    scene.add(key, rim);
    refresh();
  }

  function refresh() {
    if (car) { scene.remove(car.group); G.gfx.dispose(car.group); }
    car = G.buildCar(G.carById(G.save.carId), { noInterior: true });
    car.group.position.y = 0.12;
    car.setLights({ head: true });
    scene.add(car.group);
  }

  function update(dt, w, h) {
    idle += dt;
    if (!drag && idle > 1.5) yaw += dt * 0.22;
    if (car) car.group.rotation.y = yaw;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = 40;
    const hHalf = Math.atan(Math.tan((20 * Math.PI) / 180) * aspect);
    let dist, ox = 0, oy = 0;
    if (aspect < 1) {
      dist = G.clamp(2.9 / Math.tan(hHalf), 9, 19);
      oy = mode === 'garage' ? 0.25 : 0.1;
    } else {
      dist = 10.5;
      ox = mode === 'garage' ? 0.2 : -0.2;
      oy = 0.02;
    }
    camera.position.set(0, 1.0 + dist * 0.2, dist);
    camera.lookAt(0, 0.8, 0);
    camera.setViewOffset(w, h, ox * w, oy * h, w, h);
  }

  function bindDrag(canvas) {
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, id: e.pointerId }; });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      yaw += (e.clientX - drag.x) * 0.01; drag.x = e.clientX; idle = 0;
    });
    const end = () => { drag = null; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  /* ---------- таңдау панелі ---------- */
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  function setCfg(patch) {
    const id = G.save.carId;
    G.save.cars[id] = Object.assign(G.carCfg(id), patch);
    G.persist(); refresh(); panel();
  }
  function choices(box, list, isOn, make) {
    box.textContent = '';
    list.forEach((item, i) => {
      const b = el('button', { type: 'button' });
      make(b, item, i);
      if (isOn(item, i)) b.classList.add('on');
      box.append(b);
    });
  }
  function panel() {
    const spec = G.carById(G.save.carId), cfg = G.carCfg(spec.id);
    choices(G.$('#carList'), G.cars, (c) => c.id === spec.id, (b, c) => {
      b.textContent = c.name;
      b.onclick = () => { G.save.carId = c.id; G.persist(); G.audio.init(); G.audio.click(); refresh(); panel(); };
    });
    G.$('#carName').textContent = spec.name;
    G.$('#carTag').textContent = spec.tag + ' · ' + ({ fwd: 'алдыңғы жетек', rwd: 'артқы жетек', awd: 'толық жетек' })[spec.drive];
    const stats = G.$('#stats');
    stats.textContent = '';
    [['Жылдамдық', spec.top / 83, Math.round(spec.top * 3.6) + ' км/сағ'], ['Үдеу', spec.accel / 7.6, Math.round(29 / spec.accel * 1.2 * 10) / 10 + ' с'], ['Басқару', spec.grip / 1.25, Math.round(spec.grip * 80) + '%']].forEach(([name, f, val]) => {
      const row = el('div', { className: 'stat' });
      const bar = el('i'), fill = el('u');
      fill.style.width = Math.round(f * 100) + '%'; bar.append(fill);
      row.append(el('span', { textContent: name }), bar, el('b', { textContent: val }));
      stats.append(row);
    });
    choices(G.$('#paints'), G.paints, (c) => c === cfg.color, (b, c) => { b.style.background = c; b.setAttribute('aria-label', 'Түс ' + c); b.onclick = () => setCfg({ color: c }); });
    choices(G.$('#rims'), ['5 шабақ', '10 шабақ', 'Қос', 'Торлы'], (n, i) => i === cfg.rim, (b, n, i) => { b.textContent = n; b.onclick = () => setCfg({ rim: i }); });
    choices(G.$('#rimColors'), G.rimColors, (c) => c === cfg.rimColor, (b, c) => { b.style.background = c; b.setAttribute('aria-label', 'Диск түсі ' + c); b.onclick = () => setCfg({ rimColor: c }); });
    choices(G.$('#tints'), G.tints, (t) => t === cfg.tint, (b, t) => { b.textContent = t ? Math.round(t * 100) + '%' : 'Жоқ'; b.onclick = () => setCfg({ tint: t }); });
  }

  return {
    build, update, refresh, panel, bindDrag,
    setMode(m) { mode = m; },
    get scene() { return scene; },
    get camera() { return camera; }
  };
})();
