/* Экрандар, ойын сессиясы, камера және негізгі цикл */
'use strict';
(() => {
  const T = THREE, $ = G.$;
  const canvas = $('#gl');
  let renderer, env;
  let screen = 'menu', returnTo = 'menu';
  let game = null;      // ағымдағы сессия
  let paused = false;
  let pr = 1, frames = 0, frameT = 0;
  const camera = new T.PerspectiveCamera(60, 1, 0.08, 1400);
  const view = { w: 1, h: 1 };

  /* ---------- рендер ---------- */
  function maxPR() {
    const d = window.devicePixelRatio || 1;
    return Math.min(d, G.save.quality === 'high' ? 2 : G.save.quality === 'mid' ? 1.6 : 1.1);
  }
  function resize() {
    view.w = window.innerWidth || 390; view.h = window.innerHeight || 700;
    renderer.setPixelRatio(pr);
    renderer.setSize(view.w, view.h, false);
  }

  /* ---------- рөлдегі айналар ---------- */
  const mirrors = (() => {
    let rt, cam, scene, ortho, quads, tick = 0;
    function init() {
      rt = new T.WebGLRenderTarget(512, 128);
      cam = new T.PerspectiveCamera(24, 4, 0.3, 300);
      scene = new T.Scene();
      ortho = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
      quads = [[0.72, 0.28], [1.0, 0.72], [0.28, 0.0]].map(([u0, u1]) => {
        const g = new T.PlaneGeometry(1, 1);
        const uv = g.attributes.uv;
        uv.setXY(0, u0, 1); uv.setXY(1, u1, 1); uv.setXY(2, u0, 0); uv.setXY(3, u1, 0);
        const frame = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x0a0b0d, depthTest: false }));
        const glass = new T.Mesh(g, new T.MeshBasicMaterial({ map: rt.texture, depthTest: false }));
        glass.renderOrder = 2;
        scene.add(frame, glass);
        return { frame, glass };
      });
    }
    function place(i, x, y, w, h) {
      const q = quads[i];
      q.frame.position.set(x + w / 2, view.h - y - h / 2, 0); q.frame.scale.set(w + 8, h + 8, 1);
      q.glass.position.copy(q.frame.position); q.glass.scale.set(w, h, 1);
    }
    function render(car) {
      const m = car.model;
      if (tick++ % 2 === 0) {
        const eyeY = m.eye.y + 0.15;
        cam.position.copy(m.chassis.localToWorld(new T.Vector3(0, eyeY, -0.4)));
        cam.lookAt(m.chassis.localToWorld(new T.Vector3(0, eyeY - 0.7, -10)));
        const vis = m.interior.visible;
        m.interior.visible = false;
        renderer.setRenderTarget(rt);
        renderer.render(game.map.scene, cam);
        renderer.setRenderTarget(null);
        m.interior.visible = vis;
      }
      const portrait = view.w < view.h;
      const top = $('#instruct').hidden ? 64 : $('#instruct').getBoundingClientRect().bottom + 12;
      const cw = Math.min(portrait ? view.w * 0.42 : view.w * 0.22, 210);
      place(0, portrait ? 14 : (view.w - cw) / 2, top, cw, cw * 0.3);
      const sw = portrait ? 84 : 104, sy = portrait ? view.h * 0.37 : view.h * 0.3;
      place(1, 6, sy, sw, sw * 0.66);
      place(2, view.w - sw - 6, sy, sw, sw * 0.66);
      ortho.right = view.w; ortho.top = view.h; ortho.updateProjectionMatrix();
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, ortho);
      renderer.autoClear = true;
    }
    return { init, render };
  })();

  /* ---------- экрандар ---------- */
  function show(name) {
    screen = name;
    for (const id of ['menu', 'garage', 'test', 'settings']) $('#' + id).hidden = id !== name;
    $('#hud').hidden = name !== 'game';
    G.garage.setMode(name);
    if (name === 'menu') refreshMenu();
    if (name === 'garage') G.garage.panel();
    if (name === 'settings') refreshSettings();
  }

  function refreshMenu() {
    const open = G.save.pddPassed || G.save.unlocked;
    $('#mExam').classList.toggle('locked', !open);
    $('#mTest').classList.toggle('done', G.save.pddPassed);
    $('#examInfo').textContent = !open ? 'Алдымен тесттен өтіңіз' : G.save.bestExam ? 'Үздік нәтиже: ' + G.save.bestExam + '/120' : '120 балдық емтихан';
    $('#testInfo').textContent = G.save.pddPassed ? 'Өтілді: ' + G.save.pddBest + '/' + G.pdd.EXAM_COUNT : '20 сұрақ · 20 минут';
    $('#unlock').checked = G.save.unlocked;
    $('#menuCar').textContent = 'Көлігіңіз: ' + G.carById(G.save.carId).name;
  }

  function refreshSettings() {
    G.$$('[data-set]').forEach((seg) => {
      const key = seg.dataset.set;
      G.$$('button', seg).forEach((b) => {
        const v = key === 'night' || key === 'rain' ? (G.save[key] ? '1' : '0') : G.save[key];
        b.classList.toggle('on', b.dataset.v === v);
      });
    });
    $('#sens').value = G.save.sens;
    $('#vol').value = G.save.volume;
  }

  function applySettings() {
    const gm = $('#hud');
    gm.classList.toggle('manual', G.save.gearbox === 'manual');
    $('#gearAuto').hidden = G.save.gearbox !== 'auto';
    $('#gearMan').hidden = G.save.gearbox !== 'manual';
    $('#pClutch').hidden = G.save.gearbox !== 'manual';
    $('#wheel').hidden = G.save.steer !== 'wheel';
    $('#arrows').hidden = G.save.steer !== 'arrows';
    G.audio.setVolume(G.save.volume);
    pr = maxPR(); resize();
    if (game && game.car.gearbox !== G.save.gearbox) {
      game.car.gearbox = G.save.gearbox;
      game.car.gear = G.save.gearbox === 'auto' ? (game.car.speed < 1 ? 'P' : 'D') : 'N';
      markGear();
    }
    if (game && game.map.setEnv) { game.map.setEnv(G.save.night, G.save.rain); envButtons(); }
  }

  /* ---------- модаль терезе ---------- */
  function modal(build) {
    const card = $('#card');
    card.textContent = '';
    const add = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; card.append(e); return e; };
    const btn = (text, fn, primary) => {
      const b = add('button', text, 'btn wide' + (primary ? ' primary' : ''));
      b.type = 'button';
      b.onclick = () => { G.audio.init(); G.audio.click(); fn(); };
      return b;
    };
    build(add, btn, card);
    $('#modal').hidden = false;
    card.scrollTop = 0;
    paused = !!game;
    if (game) { G.controls.reset(); G.audio.setEngine(false, 0, 0); G.audio.setSkid(0); G.audio.horn(false); }
  }
  const closeModal = () => { $('#modal').hidden = true; paused = false; };

  function pauseMenu() {
    if (!game) return;
    modal((add, btn) => {
      add('h2', 'Пауза');
      btn('Жалғастыру', closeModal, true);
      btn('Көлікті жолға қайтару', () => { resetCar(); closeModal(); });
      btn('Қайта бастау', () => { const { mapId, mode } = game; closeModal(); startGame(mapId, mode); });
      btn('Баптаулар', () => { $('#modal').hidden = true; returnTo = 'game'; show('settings'); });
      btn('Басты мәзір', quit);
    });
  }

  function chooseExam() {
    const open = G.save.pddPassed || G.save.unlocked;
    modal((add, btn) => {
      add('h2', 'Автодром');
      add('p', 'Емтиханда 120 балл беріледі, 90-нан төмен түссе өтпейсіз. Қателер: белдік (−20), поворотник (−10), стоп-сызық (−10), конус не бордюр (−10), қызыл шам (−30), эстакадада кері сырғу (−20).');
      add('p', 'Реті: белдік → ' + (G.save.gearbox === 'manual' ? 'сцепление басып Start → 1-беріліс' : 'Start → D') + ' → ручникті түсіру → сол поворотник → жолға шығу.');
      const b = btn(open ? 'Емтихан бастау' : 'Емтихан жабық: алдымен ПДД тест', () => { if (open) { closeModal(); startGame('autodrome', 'exam'); } else { closeModal(); openTest(); } }, true);
      if (!open) b.classList.remove('primary');
      btn('Жаттығу (бағасыз)', () => { closeModal(); startGame('autodrome', 'practice'); });
      btn('Артқа', closeModal);
    });
  }

  function chooseRace() {
    modal((add, btn) => {
      add('h2', 'Гонка');
      add('p', (G.save.bestLap ? 'Үздік айналым: ' + G.fmtTime(G.save.bestLap) + '. ' : '') + 'Көлікті гараждан таңдауға болады. Дрифт үшін бұрылыста ручникті қысқа басыңыз.');
      btn('Боттармен жарыс (3 айналым)', () => { closeModal(); startGame('race', 'bots'); }, true);
      btn('Уақытқа жарыс', () => { closeModal(); startGame('race', 'time'); });
      btn('Еркін жаттығу', () => { closeModal(); startGame('race', 'free'); });
      btn('Артқа', closeModal);
    });
  }

  function openTest() {
    show('test');
    G.pdd.start($('#test'), { exit: () => show('menu'), practice: () => { show('menu'); chooseExam(); } });
  }

  /* ---------- ойын сессиясы ---------- */
  function markGear() {
    G.$$('[data-g]').forEach((b) => b.classList.toggle('on', b.dataset.g === game.car.gear));
  }
  function markButtons() {
    const c = game.car;
    $('#bBelt').classList.toggle('on', game.belt);
    $('#bHand').classList.toggle('on', c.input.handbrake);
    $('#bLight').classList.toggle('on', game.head);
    $('#bStart').classList.toggle('on', c.engineOn);
    $('#bLeft').classList.toggle('on', game.blinker === 'left');
    $('#bRight').classList.toggle('on', game.blinker === 'right');
    $('#bHaz').classList.toggle('on', game.blinker === 'hazard');
  }
  function envButtons() {
    $('#bNight').classList.toggle('on', G.save.night);
    $('#bRain').classList.toggle('on', G.save.rain);
  }

  function disposeGame() {
    if (!game) return;
    G.audio.silence();
    G.gfx.dispose(game.map.scene);
    G.world.resetShared();
    renderer.renderLists.dispose();
    game = null;
  }
  function quit() { closeModal(); disposeGame(); G.hud.clear(); show('menu'); }

  function startGame(mapId, mode) {
    G.audio.init();
    $('#loadText').textContent = 'Карта құрылуда…';
    $('#loading').hidden = false;
    setTimeout(() => {
      try {
        build(mapId, mode);
      } catch (e) {
        console.error(e);
        disposeGame(); show('menu');
        modal((add, btn) => { add('h2', 'Карта ашылмады'); add('p', String(e && e.message || e)); btn('Жабу', closeModal, true); });
      }
      $('#loading').hidden = true;
    }, 60);
  }

  function build(mapId, mode) {
    disposeGame();
    G.hud.clear();
    G.controls.reset();
    const s = {
      mapId, mode, belt: false, blinker: null, blinkT: 0, blinkOn: false, head: G.save.night, horn: false,
      cam: 'chase', camYaw: 0, orbit: 0, history: [], histT: 0, car: null, map: null,
      penalty(points, text) { G.hud.penalty(points, text, s.map.exam.score); G.audio.bad(); if (navigator.vibrate) navigator.vibrate(120); },
      toast: (t, type) => G.hud.toast(t, type),
      instruct: (t, i, n) => G.hud.instruct(t, i, n),
      clusterT: 0,
      big: (t) => G.hud.big(t),
      sound(n) { if (n === 'good') G.audio.good(); else if (n === 'bell') G.audio.bell(); else if (n === 'cone') G.audio.crash(0.25); else G.audio.bad(); },
      finishExam,
      finishRace
    };
    game = s;
    const spec = G.carById(G.save.carId);
    $('#instruct').hidden = true;
    s.map = G.maps[mapId](s);
    s.map.scene.environment = env;
    s.car = new G.Vehicle(spec, G.save.gearbox);
    const car = s.car, sp = s.map.spawn;
    car.place(sp.x, sp.z, sp.h);
    s.map.scene.add(car.model.group);
    s.camYaw = sp.h;

    const lamp = new T.SpotLight(0xfff0d0, 0, 55, 0.62, 0.55, 1.1);
    lamp.position.set(0, 0.95, spec.L / 2);
    lamp.target.position.set(0, -0.4, spec.L / 2 + 14);
    car.model.group.add(lamp, lamp.target);
    s.lamp = lamp;

    if (mapId === 'autodrome') {
      car.input.handbrake = true;
    } else {
      s.belt = true;
      car.engineOn = true;
      car.gear = G.save.gearbox === 'auto' ? 'D' : 'N'; // механикада берілісті жүргізуші өзі қосады
      if (mapId === 'race') car.input.handbrake = false;
    }
    $('#scoreBox').hidden = mapId !== 'autodrome';
    $('#score').textContent = '120';
    $('#raceBox').textContent = '';
    $('#bNight').hidden = $('#bRain').hidden = mapId !== 'city';
    envButtons();
    paused = false;
    $('#bLeft').classList.remove('flash'); $('#bRight').classList.remove('flash');
    applySettings();
    show('game');
    G.audio.startEngine(spec);
    G.audio.setRain(G.save.rain);
    markGear(); markButtons();
    camera.userData.snap = true;
  }

  function resetCar() {
    const s = game;
    if (s.map.reset) { s.map.reset(); return; }
    const h = s.history.length ? s.history[0] : s.map.spawn;
    s.car.place(h.x, h.z, h.h);
    s.history.length = 0;
    if (s.map.exam) s.map.exam.prevFront = null;
  }

  /* ---------- нәтижелер ---------- */
  function finishExam(ex) {
    const exam = game.mode === 'exam';
    const pass = ex.score >= 90;
    if (exam) { G.save.bestExam = Math.max(G.save.bestExam, ex.score); G.persist(); }
    if (pass) G.audio.good(); else G.audio.bad();
    modal((add, btn, card) => {
      if (!exam) add('h2', 'Жаттығу аяқталды: ' + ex.score + '/120');
      else if (pass) add('h2', 'Құттықтаймыз, жүргізуші куәлігін алдыңыз!');
      else add('h2', 'Емтихан тапсырылмады');
      if (exam && pass) {
        const lic = add('div', null, 'licence');
        const put = (tag, text) => { const e = document.createElement(tag); e.textContent = text; lic.append(e); };
        put('small', 'АВТОДРОМ KZ · ОЙЫН КУӘЛІГІ (ресми құжат емес)');
        put('strong', 'B санаты');
        put('b', String(ex.score));
        put('span', G.carById(G.save.carId).name);
        put('span', new Date().toLocaleDateString('ru-RU') + ' · ' + G.fmtTime(ex.clock));
      }
      add('p', 'Жалпы балл: ' + ex.score + ' / 120. ' + (pass ? 'Өту шегі — 90.' : 'Өту үшін кемінде 90 балл керек.'));
      if (ex.penalties.length) {
        const ul = document.createElement('ul'); ul.className = 'penlist';
        for (const p of ex.penalties) { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = '−' + p.points; li.append(b, p.text); ul.append(li); }
        card.append(ul);
      } else add('p', 'Бірде-бір қате жоқ. Өте жақсы!');
      btn('Қалаға шығу', () => { closeModal(); startGame('city', 'free'); }, pass);
      btn('Қайта тапсыру', () => { closeModal(); startGame('autodrome', exam ? 'exam' : 'practice'); }, !pass);
      btn('Басты мәзір', quit);
    });
  }

  function finishRace(R, rank) {
    const bots = game.mode === 'bots';
    const drift = R.drift + Math.round(R.combo);
    modal((add, btn) => {
      add('h2', bots ? (rank === 1 ? 'Жеңіс! 1-орын' : rank + '-орын') : 'Мәре!');
      add('p', 'Жалпы уақыт: ' + G.fmtTime(R.time) + '. Үздік айналым: ' + G.fmtTime(R.best) + '. Дрифт ұпайы: ' + drift + '.');
      btn('Қайта жарысу', () => { const m = game.mode; closeModal(); startGame('race', m); }, true);
      btn('Басты мәзір', quit);
    });
  }

  /* ---------- камера ---------- */
  const tmp = new T.Vector3(), look = new T.Vector3();
  function updateCamera(dt) {
    const s = game, car = s.car, m = car.model;
    const portrait = view.w < view.h;
    camera.aspect = view.w / view.h;
    m.setView(s.cam);
    m.group.updateMatrixWorld(true);
    if (!s.dragging && car.speed > 2) s.orbit = G.damp(s.orbit, 0, 2.5, dt);
    camera.up.set(0, 1, 0);
    if (s.cam === 'chase') {
      camera.fov = portrait ? 68 : 56;
      s.camYaw += G.angDiff(car.h, s.camYaw) * (1 - Math.exp(-4.5 * dt));
      const a = s.camYaw + s.orbit;
      const L = car.spec.L;
      const dist = (portrait ? 3.7 : 2.9) + L * 0.8 + car.speed * 0.025;
      tmp.set(car.x - Math.sin(a) * dist, car.y + (portrait ? 3.5 : 2.7), car.z - Math.cos(a) * dist);
      if (camera.userData.snap) { camera.position.copy(tmp); s.camYaw = car.h; }
      else camera.position.lerp(tmp, 1 - Math.exp(-14 * dt));
      look.set(car.x + Math.sin(a) * 1.6, car.y + 0.95, car.z + Math.cos(a) * 1.6);
      camera.lookAt(look);
    } else {
      const inside = s.cam === 'cockpit';
      const gl = car.spec.glass;
      camera.fov = inside ? (portrait ? 84 : 66) : (portrait ? 78 : 62);
      const eye = inside ? tmp.copy(m.eye) : tmp.set(0, gl[4][1] + 0.34, gl[4][0] + 0.2);
      look.copy(eye);
      look.x += Math.sin(s.orbit) * 5; look.z += Math.cos(s.orbit) * 5; look.y -= inside ? 0.55 : 0.6;
      m.chassis.localToWorld(look);
      m.chassis.localToWorld(eye);
      camera.position.copy(eye);
      camera.up.set(0, 1, 0).transformDirection(m.chassis.matrixWorld);
      camera.lookAt(look);
    }
    camera.userData.snap = false;
    /* төменгі басқару батырмалары көріністі жаппауы үшін кадрды жоғары ығыстыру */
    const shift = s.cam === 'cockpit' ? (portrait ? 0.19 : 0.12) : (portrait ? 0.13 : 0.17);
    camera.setViewOffset(view.w, view.h, 0, view.h * shift, view.w, view.h);
  }

  /* ---------- физика қадамы ---------- */
  function collide() {
    const s = game, car = s.car, map = s.map;
    for (const col of map.near(car.x, car.z)) {
      const hit = col.t === 'c' ? G.circleHit(car.box(), col.x, col.z, col.r) : G.obbHit(car.box(), col);
      if (!hit) continue;
      if (col.kind === 'cone') { map.onHit(col, car.speed); car.vf *= 0.92; continue; }
      const power = car.push(hit);
      if (power > 0.4 && !(s.crashT > performance.now())) {
        s.crashT = performance.now() + 250;
        G.audio.crash(power / 10);
        if (navigator.vibrate) navigator.vibrate(60);
      }
      if (map.onHit) map.onHit(col, power);
    }
  }

  function step(dt) {
    const s = game, car = s.car, map = s.map;
    G.controls.update(dt, car.input, car.speed);
    if (map.locked && map.locked()) { car.input.throttle = 0; car.input.brake = 1; }
    const n = 3;
    for (let i = 0; i < n; i++) { car.update(dt / n, map); collide(); }
    for (const e of car.events) {
      if (e === 'grind') G.audio.grind();
      if (e === 'stall') { s.toast('Мотор өшіп қалды! Сцепление басып, Start басыңыз', 'bad'); G.audio.bad(); if (map.onStall) map.onStall(); markButtons(); }
    }
    car.events.length = 0;
    map.update(dt);
    if (game !== s) return;

    s.histT += dt;
    if (s.histT > 1) { s.histT = 0; s.history.push({ x: car.x, z: car.z, h: car.h }); if (s.history.length > 5) s.history.shift(); }

    /* поворотник */
    let on = false;
    if (s.blinker) { s.blinkT += dt; on = Math.floor(s.blinkT / 0.38) % 2 === 0; }
    if (on !== s.blinkOn) {
      s.blinkOn = on;
      if (s.blinker) G.audio.tick(on);
      $('#bLeft').classList.toggle('flash', on && (s.blinker === 'left' || s.blinker === 'hazard'));
      $('#bRight').classList.toggle('flash', on && (s.blinker === 'right' || s.blinker === 'hazard'));
    }
    car.model.setLights({
      head: s.head, brake: car.input.brake > 0.1, reverse: car.gear === 'R' && car.engineOn,
      left: on && (s.blinker === 'left' || s.blinker === 'hazard'),
      right: on && (s.blinker === 'right' || s.blinker === 'hazard')
    });
    s.lamp.intensity = s.head ? (map.sky.night ? 130 : 14) : 0;

    G.audio.setEngine(car.engineOn && !paused, car.rpm, car.input.throttle);
    G.audio.setSkid(car.speed > 4 ? car.slip / 5 : 0);

    if (s.cam === 'cockpit') {
      s.clusterT = (s.clusterT || 0) + dt;
      if (s.clusterT > 0.1) { s.clusterT = 0; car.model.drawCluster(car.kmh, car.rpm, car.gear, car.redline); }
    }
    G.hud.update(dt, map, car);
    if (map.race && s.mode !== 'free') {
      const R = map.race;
      $('#raceBox').textContent = 'Айналым ' + R.lap + '/3\n' + G.fmtTime(R.time) + '\nҮздік ' + (R.best ? G.fmtTime(R.best) : '—') + (s.mode === 'bots' ? '\nОрын ' + map.rank() + '/4' : '') + '\nДрифт ' + (R.drift + Math.round(R.combo));
    } else if (map.race) {
      $('#raceBox').textContent = 'Дрифт ' + (map.race.drift + Math.round(map.race.combo));
    }
  }

  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    const inGame = game && (screen === 'game' || (screen === 'settings' && returnTo === 'game'));
    if (inGame) {
      if (!paused && screen === 'game') step(dt);
      if (!game) return;
      updateCamera(paused ? 0 : dt);
      game.map.sky.update(paused ? 0 : dt, game.car.x, game.car.z, camera);
      renderer.render(game.map.scene, camera);
      if (game.cam === 'cockpit') mirrors.render(game.car);
      /* кадр баяуласа, ажыратымдылықты автоматты түсіру */
      if (!paused) {
        frames++; frameT += dt;
        if (frameT > 2.5) {
          const fps = frames / frameT;
          if (fps < 40 && pr > 0.8) { pr = Math.max(0.8, pr - 0.2); resize(); }
          else if (fps > 56 && pr < maxPR()) { pr = Math.min(maxPR(), pr + 0.1); resize(); }
          frames = 0; frameT = 0;
        }
      }
    } else if (screen === 'menu' || screen === 'garage' || screen === 'settings') {
      G.garage.update(dt, view.w, view.h);
      renderer.render(G.garage.scene, G.garage.camera);
    }
  }

  /* ---------- іске қосу ---------- */
  function bindUI() {
    const click = (id, fn) => $(id).addEventListener('click', () => { G.audio.init(); G.audio.click(); fn(); });
    click('#mTest', openTest);
    click('#mExam', chooseExam);
    click('#mCity', () => startGame('city', 'free'));
    click('#mRace', chooseRace);
    click('#mGarage', () => show('garage'));
    click('#mSettings', () => { returnTo = 'menu'; show('settings'); });
    click('#gBack', () => show('menu'));
    click('#gDone', () => show('menu'));
    click('#sBack', () => { if (returnTo === 'game' && game) { show('game'); applySettings(); pauseMenu(); } else show('menu'); });
    $('#unlock').addEventListener('change', (e) => { G.save.unlocked = e.target.checked; G.persist(); refreshMenu(); });
    G.$$('[data-set]').forEach((seg) => seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const key = seg.dataset.set;
      G.save[key] = key === 'night' || key === 'rain' ? b.dataset.v === '1' : b.dataset.v;
      G.persist(); G.audio.init(); G.audio.click(); refreshSettings(); applySettings();
    }));
    $('#sens').addEventListener('input', (e) => { G.save.sens = +e.target.value; G.persist(); });
    $('#vol').addEventListener('input', (e) => { G.save.volume = +e.target.value; G.persist(); G.audio.setVolume(G.save.volume); });

    $('#bPause').addEventListener('click', pauseMenu);
    const toggleEnv = (key) => () => { G.save[key] = !G.save[key]; G.persist(); game.map.setEnv(G.save.night, G.save.rain); if (key === 'night') game.head = G.save.night; G.audio.setRain(G.save.rain); envButtons(); markButtons(); };
    $('#bNight').addEventListener('click', toggleEnv('night'));
    $('#bRain').addEventListener('click', toggleEnv('rain'));

    G.controls.init({
      active: () => !!game && screen === 'game' && !paused,
      shift(g) { if (!game) return; const err = game.car.shift(g); if (err) game.toast(err); else G.audio.click(); markGear(); },
      start() {
        const was = game.car.engineOn;
        const err = game.car.start();
        if (err) game.toast(err);
        else if (!was) G.audio.starter();
        markButtons();
      },
      belt() { game.belt = !game.belt; G.audio.tick(true); game.toast(game.belt ? 'Белдік тағылды' : 'Белдік шешілді', game.belt ? 'ok' : 'warn'); markButtons(); },
      handbrake(force) { game.car.input.handbrake = force === false ? false : !game.car.input.handbrake; G.audio.tick(false); markButtons(); },
      blink(side) { game.blinker = game.blinker === side ? null : side; game.blinkT = 0; game.blinkOn = false; if (game.blinker) G.audio.tick(true); $('#bLeft').classList.remove('flash'); $('#bRight').classList.remove('flash'); markButtons(); },
      lights() { game.head = !game.head; G.audio.tick(true); markButtons(); },
      horn(on) { if (game) G.audio.horn(on, game.car.spec); },
      camera() {
        const order = ['chase', 'hood', 'cockpit'];
        game.cam = order[(order.indexOf(game.cam) + 1) % 3];
        game.orbit = 0; camera.userData.snap = true;
        game.toast({ chase: 'Камера: сыртынан', hood: 'Камера: капоттан', cockpit: 'Камера: рөлден' }[game.cam], 'ok');
      },
      pause: pauseMenu
    });

    /* экранды сырғытып, камераны айналдыру */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { if (game && screen === 'game') { drag = { id: e.pointerId, x: e.clientX }; game.dragging = true; } });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || !game || e.pointerId !== drag.id) return;
      game.orbit = G.clamp(game.orbit - (e.clientX - drag.x) * 0.008, -2.8, 2.8); drag.x = e.clientX;
    });
    const end = (e) => { if (drag && e.pointerId === drag.id) { drag = null; if (game) game.dragging = false; } };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { G.controls.reset(); if (game && screen === 'game' && !paused) pauseMenu(); G.audio.setEngine(false, 0, 0); G.audio.horn(false); }
    });
  }

  function boot() {
    if (!window.THREE) { $('#loadText').textContent = '3D кітапханасы жүктелмеді. Интернетті тексеріп, бетті жаңартыңыз.'; return; }
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: G.save.quality !== 'low', powerPreference: 'high-performance' });
    } catch (e) {
      $('#loadText').textContent = 'Бұл құрылғы 3D графиканы (WebGL) қоса алмады.';
      return;
    }
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    pr = maxPR();
    resize();
    addEventListener('resize', resize);
    env = G.gfx.makeEnv(renderer);
    mirrors.init();
    G.hud.init();
    G.garage.build(env);
    G.garage.bindDrag(canvas);
    bindUI();
    applySettings();
    show('menu');
    $('#loading').hidden = true;
    requestAnimationFrame(frame);
    G.debug = { get game() { return game; }, startGame, show };
  }
  boot();
})();
