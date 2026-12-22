/* Графика көмекшілері: геометрия біріктіру, материалдар, мәтін текстуралары, аспан, жарық */
'use strict';
G.gfx = (() => {
  const T = THREE;

  /* Бір материалды геометрияларды біріктіріп, draw call санын азайтады */
  class Batch {
    constructor() { this.map = new Map(); }
    add(geo, mat, x, y, z, ry, rx, rz) {
      const m = new T.Matrix4().compose(
        new T.Vector3(x || 0, y || 0, z || 0),
        new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')),
        new T.Vector3(1, 1, 1));
      return this.addM(geo, mat, m);
    }
    addM(geo, mat, matrix) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(matrix);
      if (!this.map.has(mat)) this.map.set(mat, []);
      this.map.get(mat).push(g);
      return this;
    }
    build(parent, opts) {
      const o = opts || {};
      for (const [mat, list] of this.map) {
        let n = 0;
        for (const g of list) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        let i = 0;
        for (const g of list) {
          pos.set(g.attributes.position.array, i * 3);
          if (g.attributes.normal) nor.set(g.attributes.normal.array, i * 3);
          if (g.attributes.uv) uv.set(g.attributes.uv.array, i * 2);
          i += g.attributes.position.count;
          g.dispose();
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
        geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
        const mesh = new T.Mesh(geo, mat);
        mesh.castShadow = o.cast !== false && !mat.transparent;
        mesh.receiveShadow = o.receive !== false;
        parent.add(mesh);
      }
      this.map.clear();
    }
  }

  const boxCache = {};
  const box = (w, h, d) => {
    const k = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3);
    return boxCache[k] || (boxCache[k] = new T.BoxGeometry(w, h, d));
  };
  /* Жерге жатқан тіктөртбұрыш */
  const flat = (w, d) => { const g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return g; };

  const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, o));
  const glow = (color, o) => new T.MeshBasicMaterial(Object.assign({ color }, o));

  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }

  function asphaltTex(base, repeat) {
    return canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        const v = Math.random() < 0.5 ? 0 : 255;
        c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + G.rand(0.02, 0.11) + ')';
        c.fillRect(Math.random() * w, Math.random() * h, G.rand(1, 3), G.rand(1, 3));
      }
    }, repeat);
  }

  /* Мәтіні бар жазық белгі (жерге немесе тақтаға) */
  function label(text, o) {
    o = Object.assign({ w: 512, h: 128, color: '#fff', bg: null, size: 76 }, o);
    return canvasTex(o.w, o.h, (c, w, h) => {
      if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); }
      c.fillStyle = o.color;
      let size = o.size;
      do { c.font = '700 ' + size + 'px Oswald, Arial Narrow, sans-serif'; size -= 4; }
      while (c.measureText(text).width > w - 24 && size > 16);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 + 3);
    });
  }

  /* Жақсы шағылысу үшін студиялық орта картасы */
  function makeEnv(renderer) {
    const s = new T.Scene();
    s.background = new T.Color(0x1b222b);
    const panel = (color, w, h, x, y, z) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), glow(color, { side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    panel(0xffffff, 8, 3, 0, 9, 0);
    panel(0xbfdcff, 3, 7, -9, 3, 2);
    panel(0xfff0d8, 3, 7, 9, 3, -2);
    panel(0x8fa3b8, 14, 2, 0, 2, -10);
    panel(0x6f7d8c, 14, 2, 0, 1, 10);
    panel(0x3a3d42, 30, 30, 0, -4, 0);
    const pm = new T.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.03).texture;
    pm.dispose();
    return tex;
  }

  /* Градиентті аспан күмбезі + күн + жұлдыздар */
  function makeSky(scene) {
    const uni = { top: { value: new T.Color() }, bot: { value: new T.Color() } };
    const sky = new T.Mesh(new T.SphereGeometry(900, 24, 12), new T.ShaderMaterial({
      uniforms: uni, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 p; void main(){ float h = clamp(normalize(p).y * 1.6, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, pow(h, 0.7)), 1.0); \n #include <colorspace_fragment>\n }'
    }));
    sky.frustumCulled = false; sky.renderOrder = -10;
    scene.add(sky);
    const sp = [];
    for (let i = 0; i < 420; i++) {
      const a = Math.random() * 6.283, e = G.rand(0.08, 1.5);
      sp.push(Math.cos(a) * Math.cos(e) * 800, Math.sin(e) * 800, Math.sin(a) * Math.cos(e) * 800);
    }
    const sg = new T.BufferGeometry();
    sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false }));
    scene.add(stars);

    const hemi = new T.HemisphereLight(0xffffff, 0x555555, 1);
    const sun = new T.DirectionalLight(0xffffff, 2);
    sun.castShadow = G.save.quality !== 'low';
    const res = G.save.quality === 'high' ? 2048 : 1024;
    sun.shadow.mapSize.set(res, res);
    const c = sun.shadow.camera;
    c.left = -28; c.right = 28; c.top = 28; c.bottom = -28; c.near = 5; c.far = 140;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(hemi, sun, sun.target);
    scene.fog = new T.Fog(0xaabbcc, 90, 420);

    /* Жаңбыр тамшылары */
    const N = G.save.quality === 'low' ? 500 : 1100;
    const rp = new Float32Array(N * 6);
    const drops = [];
    for (let i = 0; i < N; i++) drops.push([G.rand(-22, 22), G.rand(0, 16), G.rand(-22, 22)]);
    const rg = new T.BufferGeometry();
    rg.setAttribute('position', new T.BufferAttribute(rp, 3));
    const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xaec6dd, transparent: true, opacity: 0.45 }));
    rain.frustumCulled = false; rain.visible = false;
    scene.add(rain);

    let night = false, wet = false;
    return {
      set(isNight, isRain) {
        night = isNight; wet = isRain;
        const top = night ? (wet ? 0x070a10 : 0x050a1c) : (wet ? 0x66717e : 0x2f7fd6);
        const bot = night ? (wet ? 0x141a24 : 0x1c2644) : (wet ? 0xa5adb6 : 0xcfe6f7);
        uni.top.value.setHex(top); uni.bot.value.setHex(bot);
        scene.fog.color.setHex(bot);
        scene.fog.near = wet ? 45 : 110; scene.fog.far = wet ? 230 : 470;
        hemi.color.setHex(night ? 0xa6b6e6 : 0xdcecff);
        hemi.groundColor.setHex(night ? 0x363b4c : 0x6d6455);
        hemi.intensity = night ? 1.25 : (wet ? 1.5 : 1.15);
        sun.color.setHex(night ? 0x9fb4ff : 0xfff1da);
        sun.intensity = night ? 0.8 : (wet ? 0.7 : 2.5);
        stars.visible = night && !wet;
        rain.visible = wet;
      },
      get night() { return night; },
      get wet() { return wet; },
      update(dt, x, z, cam) {
        sun.position.set(x + 24, 46, z + 18);
        sun.target.position.set(x, 0, z);
        sky.position.copy(cam.position);
        stars.position.copy(cam.position);
        if (!wet) return;
        for (let i = 0; i < N; i++) {
          const d = drops[i];
          d[1] -= 19 * dt;
          if (d[1] < 0) d[1] += 16;
          const px = cam.position.x + d[0], py = d[1], pz = cam.position.z + d[2];
          rp.set([px, py, pz, px, py + 0.45, pz], i * 6);
        }
        rg.attributes.position.needsUpdate = true;
      }
    };
  }

  function dispose(root) {
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }
    });
    for (const k in boxCache) delete boxCache[k];
  }

  return { Batch, box, flat, std, glow, canvasTex, asphaltTex, label, makeEnv, makeSky, dispose };
})();
