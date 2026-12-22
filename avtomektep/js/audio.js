/* WebAudio арқылы синтезделген дыбыстар: мотор, шиқыл, поворотник, сигнал, соққы, жаңбыр */
'use strict';
G.audio = (() => {
  let ctx = null, master = null, noiseBuf = null;
  let engine = null, skid = null, rain = null, horn = null;

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      // iPhone-да дыбыссыз режим қосулы болса да ойын дыбысы шығуы үшін
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) { /* ignore */ }
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = G.save.volume;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.resume().catch(() => {});
  }

  const noise = () => {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    return s;
  };
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to || master); return g; };
  const filter = (type, f, q, to) => {
    const n = ctx.createBiquadFilter();
    n.type = type; n.frequency.value = f; n.Q.value = q || 1;
    n.connect(to); return n;
  };
  const osc = (type, f, to) => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o;
  };

  function startEngine(spec) {
    if (!ctx) return;
    stopEngine();
    const out = gain(0);
    const lp = filter('lowpass', 500, 2.5, out);
    const sh = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * spec.sound.grit); }
    sh.curve = curve; sh.connect(lp);
    const g1 = gain(0.5, sh), g2 = gain(0.45, sh), g3 = gain(0.18, sh);
    const o1 = osc('sawtooth', 30, g1), o2 = osc('square', 15, g2), o3 = osc('triangle', 60, g3);
    const ng = gain(0.05, lp), ns = noise(); ns.connect(ng); ns.start();
    engine = { out, lp, o1, o2, o3, ns, ng, spec, starter: 0 };
  }
  function stopEngine() {
    if (!engine) return;
    const e = engine; engine = null;
    e.out.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => { [e.o1, e.o2, e.o3, e.ns].forEach((o) => { try { o.stop(); } catch (x) { /* */ } }); e.out.disconnect(); }, 400);
  }
  function setEngine(on, rpm, throttle) {
    if (!engine) return;
    const t = ctx.currentTime, s = engine.spec.sound;
    const f = Math.max(10, (rpm / 60) * (s.cyl / 2));
    engine.o1.frequency.setTargetAtTime(f, t, 0.04);
    engine.o2.frequency.setTargetAtTime(f * 0.5 * s.detune, t, 0.04);
    engine.o3.frequency.setTargetAtTime(f * 2.01, t, 0.04);
    engine.lp.frequency.setTargetAtTime(s.tone + rpm * s.bright + throttle * 500, t, 0.05);
    engine.ng.gain.setTargetAtTime(0.02 + throttle * 0.09, t, 0.05);
    engine.out.gain.setTargetAtTime(on ? s.vol * (0.55 + throttle * 0.45 + rpm / 22000) : 0, t, 0.07);
  }

  function loop(kind, f, q, type) {
    const g = gain(0);
    const fl = filter(type, f, q, g);
    const s = noise(); s.connect(fl); s.start();
    return { g, fl, s };
  }
  function setSkid(level) {
    if (!ctx) return;
    if (!skid) {
      if (level <= 0.01) return;
      skid = loop('skid', 1100, 9, 'bandpass');
    }
    skid.g.gain.setTargetAtTime(G.clamp(level, 0, 1) * 0.6, ctx.currentTime, 0.05);
    skid.fl.frequency.setTargetAtTime(850 + level * 500 + Math.random() * 120, ctx.currentTime, 0.03);
  }
  function setRain(on) {
    if (!ctx) return;
    if (!rain) { if (!on) return; rain = loop('rain', 1800, 0.5, 'highpass'); }
    rain.g.gain.setTargetAtTime(on ? 0.09 : 0, ctx.currentTime, 0.3);
  }

  function blip(f, dur, type, vol, when) {
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const g = gain(0), o = ctx.createOscillator();
    o.type = type || 'sine'; o.frequency.value = f; o.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function burst(f, dur, vol, type) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = gain(0), fl = filter(type || 'lowpass', f, 1, g), s = noise();
    s.connect(fl);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  return {
    init, startEngine, stopEngine, setEngine, setSkid, setRain,
    setVolume(v) { if (master) master.gain.value = v; },
    tick(high) { burst(high ? 3200 : 2100, 0.025, 0.35, 'bandpass'); },
    click() { blip(660, 0.05, 'triangle', 0.12); },
    good() { blip(660, 0.12, 'triangle', 0.2); blip(990, 0.22, 'triangle', 0.2, 0.1); },
    bad() { blip(220, 0.18, 'square', 0.12); blip(165, 0.3, 'square', 0.12, 0.14); },
    beep(f) { blip(f || 700, 0.2, 'square', 0.12); },
    crash(power) { burst(700, 0.35, G.clamp(power, 0.15, 1)); blip(70, 0.25, 'sine', G.clamp(power, 0.2, 0.8)); },
    grind() { burst(2600, 0.25, 0.3, 'bandpass'); },
    bell() { for (let i = 0; i < 6; i++) blip(1180, 0.25, 'sine', 0.14, i * 0.32); },
    starter() { for (let i = 0; i < 9; i++) { blip(62 + (i % 2) * 9, 0.09, 'sawtooth', 0.25, i * 0.075); } },
    horn(on, spec) {
      if (!ctx) return;
      if (on && !horn) {
        const g = gain(0.16), lp = filter('lowpass', 2400, 1, g);
        horn = { g, o: [osc('sawtooth', spec.sound.horn, lp), osc('sawtooth', spec.sound.horn * 1.26, lp)] };
      } else if (!on && horn) {
        horn.o.forEach((o) => o.stop()); horn.g.disconnect(); horn = null;
      }
    },
    silence() { stopEngine(); setSkid(0); setRain(false); this.horn(false); }
  };
})();
