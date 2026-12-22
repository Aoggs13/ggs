/* Сенсорлық және пернетақта басқаруы: руль/стрелка, педальдар, беріліс, батырмалар */
'use strict';
G.controls = (() => {
  const st = { wheel: 0, wheelHeld: false, left: false, right: false, steer: 0, gasT: 0, brakeT: 0, clutch: false, keys: {} };
  let cb = {}, wheelEl = null;

  /* көп саусақпен басуға төзімді «басып тұру» */
  function hold(el, on, off, move) {
    let pid = null;
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; el.classList.remove('down'); off(); };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch (x) { /* */ }
      el.classList.add('down'); G.audio.init(); on(e);
    });
    if (move) el.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }
  const tap = (el, fn) => el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); G.audio.init(); el.classList.add('down');
    setTimeout(() => el.classList.remove('down'), 140); fn();
  });

  function init(callbacks) {
    cb = callbacks;
    const $ = G.$;
    wheelEl = $('#wheel');
    let last = 0;
    const angle = (e) => { const r = wheelEl.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
    hold(wheelEl, (e) => { st.wheelHeld = true; last = angle(e); }, () => { st.wheelHeld = false; }, (e) => {
      const a = angle(e);
      let d = a - last;
      if (d > 180) d -= 360; if (d < -180) d += 360;
      last = a;
      st.wheel = G.clamp(st.wheel + d, -135, 135);
    });
    hold($('#arL'), () => { st.left = true; }, () => { st.left = false; });
    hold($('#arR'), () => { st.right = true; }, () => { st.right = false; });

    /* педаль: жоғары жағын басса — күштірек */
    const pedal = (el, key) => {
      const set = (e) => { const r = el.getBoundingClientRect(); st[key] = G.clamp(1.05 - ((e.clientY - r.top) / r.height) * 0.75, 0.35, 1); };
      hold(el, set, () => { st[key] = 0; }, set);
    };
    pedal($('#pGas'), 'gasT');
    pedal($('#pBrake'), 'brakeT');
    hold($('#pClutch'), () => { st.clutch = true; }, () => { st.clutch = false; });

    G.$$('[data-g]').forEach((b) => tap(b, () => cb.shift(b.dataset.g)));
    tap($('#bStart'), () => cb.start());
    tap($('#bBelt'), () => cb.belt());
    /* ручник: қысқа басу — қосу/өшіру, ұзақ басу — тек басып тұрғанда (дрифт) */
    let handAt = 0;
    hold($('#bHand'), () => { handAt = performance.now(); cb.handbrake(); }, () => { if (performance.now() - handAt > 350) cb.handbrake(false); });
    tap($('#bLeft'), () => cb.blink('left'));
    tap($('#bRight'), () => cb.blink('right'));
    tap($('#bHaz'), () => cb.blink('hazard'));
    tap($('#bLight'), () => cb.lights());
    hold($('#bHorn'), () => cb.horn(true), () => cb.horn(false));
    tap($('#bCam'), () => cb.camera());

    const map = {
      KeyQ: () => cb.blink('left'), KeyE: () => cb.blink('right'), KeyX: () => cb.blink('hazard'), Space: () => cb.handbrake(),
      KeyL: () => cb.lights(), KeyB: () => cb.belt(), Enter: () => cb.start(), KeyC: () => cb.camera(), Escape: () => cb.pause(),
      KeyP: () => cb.shift('P'), KeyR: () => cb.shift('R'), KeyN: () => cb.shift('N'), KeyF: () => cb.shift('D'),
      Digit1: () => cb.shift('1'), Digit2: () => cb.shift('2'), Digit3: () => cb.shift('3'), Digit4: () => cb.shift('4'), Digit5: () => cb.shift('5')
    };
    addEventListener('keydown', (e) => {
      if (!cb.active()) return;
      if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault();
      if (e.repeat) return;
      st.keys[e.code] = true;
      G.audio.init();
      if (map[e.code]) map[e.code]();
      if (e.code === 'KeyH') cb.horn(true);
    });
    addEventListener('keyup', (e) => { st.keys[e.code] = false; if (e.code === 'KeyH') cb.horn(false); });
    addEventListener('blur', reset);
  }

  function reset() {
    Object.assign(st, { wheel: 0, wheelHeld: false, left: false, right: false, steer: 0, gasT: 0, brakeT: 0, clutch: false, keys: {} });
    G.$$('.down').forEach((e) => e.classList.remove('down'));
  }

  function update(dt, input, speed) {
    const k = st.keys, sens = G.save.sens;
    const kl = k.KeyA || k.ArrowLeft, kr = k.KeyD || k.ArrowRight;
    const left = st.left || kl, right = st.right || kr;
    if (G.save.steer === 'wheel' && !kl && !kr) {
      if (!st.wheelHeld) st.wheel = G.damp(st.wheel, 0, speed > 1 ? 7 : 2.5, dt);
      st.steer = G.clamp((st.wheel / 135) * (0.65 + sens * 0.35), -1, 1);
    } else {
      const t = (right ? 1 : 0) - (left ? 1 : 0);
      const rate = t === 0 ? 3.8 : (Math.sign(t) !== Math.sign(st.steer) ? 4.5 : 1.7 * sens);
      st.steer += G.clamp(t - st.steer, -rate * dt, rate * dt);
      st.wheel = st.steer * 135;
    }
    wheelEl.style.transform = 'rotate(' + st.wheel.toFixed(1) + 'deg)';
    const gas = k.KeyW || k.ArrowUp ? 1 : st.gasT;
    const brake = k.KeyS || k.ArrowDown ? 1 : st.brakeT;
    input.throttle = G.damp(input.throttle, gas, gas > input.throttle ? 7 : 14, dt);
    input.brake = G.damp(input.brake, brake, 12, dt);
    input.clutchPedal = st.clutch || !!k.ShiftLeft || !!k.ShiftRight;
    input.steer = st.steer;
  }

  return { init, update, reset };
})();
