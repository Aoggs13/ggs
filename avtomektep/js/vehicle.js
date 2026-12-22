/* Көлік физикасы: қозғалтқыш, беріліс (автомат/механика), ілінісу, тежеу, дрифт, амортизация */
'use strict';
(() => {
  const GR = 9.81;
  const MAN_TOP = [0.2, 0.35, 0.52, 0.74, 1.0];
  const MAN_PULL = [1.25, 1.0, 0.8, 0.62, 0.48];

  class Vehicle {
    constructor(spec, gearbox) {
      this.spec = spec;
      this.gearbox = gearbox;
      this.model = G.buildCar(spec);
      this.model.group.rotation.order = 'YXZ';
      this.input = { throttle: 0, brake: 0, clutchPedal: false, steer: 0, handbrake: false };
      this.redline = spec.sound.cyl === 4 ? 6500 : 7200;
      this.hw = spec.W / 2; this.hd = spec.L / 2;
      this.events = [];
      this.place(0, 0, 0);
      this.engineOn = false;
      this.gear = gearbox === 'auto' ? 'P' : 'N';
    }
    place(x, z, h) {
      Object.assign(this, { x, z, y: 0, h, vf: 0, vr: 0, yawRate: 0, rpm: 0, clutch: 0, stallT: 0, roll: 0, pitch: 0, rollV: 0, pitchV: 0, grade: 0, spinA: 0, slip: 0, steerA: 0 });
    }
    get speed() { return Math.hypot(this.vf, this.vr); }
    get kmh() { return this.speed * 3.6; }
    box() { return { x: this.x, z: this.z, hw: this.hw, hd: this.hd, a: this.h }; }

    start() {
      if (this.engineOn) { this.engineOn = false; return null; }
      if (this.gearbox === 'auto' && this.gear !== 'P' && this.gear !== 'N') return 'Қозғалтқышты P немесе N режимінде от алдырыңыз';
      if (this.gearbox === 'manual' && this.gear !== 'N' && this.clutch < 0.25) return 'Ілінісу (сцепление) педалін басыңыз';
      this.engineOn = true;
      this.rpm = 1400;
      return null;
    }
    shift(g) {
      if (g === this.gear) return null;
      if (this.gearbox === 'manual') {
        if (this.clutch < 0.25) { this.events.push('grind'); return 'Алдымен сцепление педалін басыңыз'; }
        if (g === 'R' && this.vf > 1) { this.events.push('grind'); return 'Артқа беріліс тек тоқтағанда қосылады'; }
      } else {
        if ((g === 'P' && this.speed > 1) || (g === 'R' && this.vf > 1.2) || (g === 'D' && this.vf < -1.2)) return 'Алдымен толық тоқтаңыз';
      }
      this.gear = g;
      return null;
    }

    update(dt, map) {
      const s = this.spec, inp = this.input;
      const mu = map.mu;
      const auto = this.gearbox === 'auto';
      this.clutch = inp.clutchPedal ? 1 : Math.max(0, this.clutch - dt * 0.65);
      const engage = auto ? 1 : G.smooth((1 - this.clutch) * 1.25);
      const v = Math.abs(this.vf);
      const oldVf = this.vf;
      const gear = this.gear;
      const dir = gear === 'R' ? -1 : gear === 'P' || gear === 'N' ? 0 : 1;

      /* тарту күші */
      let drive = 0, engBrake = 0, wheelRpm = 0;
      const idle = 850;
      let free = idle + inp.throttle * (this.redline - idle) * 0.82;
      if (this.engineOn && dir !== 0) {
        if (auto) {
          const top = dir < 0 ? 9 : s.top;
          const acc = dir < 0 ? Math.min(2.6, s.accel * 0.7) : s.accel;
          drive = inp.throttle * acc * Math.max(0, 1 - Math.pow(v / top, 2));
          const tops = [0.16, 0.28, 0.42, 0.58, 0.76, 1.02];
          let i = 0;
          while (i < 5 && v > s.top * tops[i] * 0.94) i++;
          wheelRpm = Math.max(idle + inp.throttle * 900, (v / (s.top * tops[i])) * this.redline);
          if (inp.brake < 0.05 && !inp.handbrake && this.vf * dir < 1.7) drive += 0.72;
          if (inp.throttle < 0.05) engBrake = 0.35;
        } else {
          const n = gear === 'R' ? 0 : +gear - 1;
          const top = gear === 'R' ? 10 : s.top * MAN_TOP[n];
          const pull = gear === 'R' ? 0.8 : MAN_PULL[n];
          wheelRpm = (v / top) * this.redline;
          const lug = n === 0 ? 1 : G.clamp((wheelRpm - 500) / 2000, 0.1, 1);
          drive = wheelRpm < this.redline ? inp.throttle * s.accel * pull * lug * engage : 0;
          if (inp.throttle < 0.05 && engage > 0.9) engBrake = 0.7 * pull;
          free = G.lerp(free, Math.max(idle, wheelRpm), engage);
          /* мотордың өшіп қалуы (глохнуть) */
          const minV = n === 0 || gear === 'R' ? 0.85 : 2.8 + n * 1.2;
          if (engage > 0.8 && v < minV && (inp.throttle < 0.12 || n >= 2)) {
            this.stallT += dt;
            if (this.stallT > 0.45) { this.engineOn = false; this.stallT = 0; drive = 0; this.events.push('stall'); }
          } else this.stallT = 0;
        }
      }
      const rpmT = !this.engineOn ? 0 : dir === 0 ? free : auto ? wheelRpm : free;
      this.rpm = G.damp(this.rpm, Math.min(rpmT, this.redline), 7, dt);

      /* бойлық жылдамдық */
      this.vf += dir * drive * dt;
      const front = G.local2world(this.x, this.z, this.h, 0, s.wb / 2);
      const back = G.local2world(this.x, this.z, this.h, 0, -s.wb / 2);
      const hf = map.heightAt(front.x, front.z), hr = map.heightAt(back.x, back.z);
      this.grade = (hf - hr) / s.wb;
      this.vf -= (GR * this.grade / Math.sqrt(1 + this.grade * this.grade)) * dt;

      let decel = 0.12 + 0.0004 * v * v + inp.brake * 8.8 * mu + engBrake;
      if (inp.handbrake) decel += 4.6 * mu;
      if (gear === 'P') decel += 14;
      if (!auto && !this.engineOn && gear !== 'N' && this.clutch < 0.3) decel += 5;
      const red = decel * dt;
      this.vf = Math.abs(this.vf) <= red ? 0 : this.vf - Math.sign(this.vf) * red;

      /* рөл және бұрылу */
      this.steerA = inp.steer * s.steer / (1 + Math.abs(this.vf) / 17);
      let yawT = (-this.vf * Math.tan(this.steerA)) / s.wb;
      const hb = inp.handbrake && Math.abs(this.vf) > 5;
      let lim = (mu * GR * s.grip * 1.02) / Math.max(Math.abs(this.vf), 1);
      let latMax = mu * GR * s.grip * 1.05;
      if (hb) { lim *= 2.1; yawT *= 1.55; latMax *= 0.28; }
      if (s.drive === 'rwd' && inp.throttle > 0.85 && Math.abs(inp.steer) > 0.55 && this.vf > 7 && this.vf < 32) {
        latMax *= 0.5; lim *= 1.35; yawT *= 1.2;
      }
      yawT = G.clamp(yawT, -lim, lim);
      this.yawRate = G.damp(this.yawRate, yawT, hb ? 4 : 11, dt);

      const sn = Math.sin(this.h), cs = Math.cos(this.h);
      const vx = this.vf * sn - this.vr * cs, vz = this.vf * cs + this.vr * sn;
      this.h += this.yawRate * dt;
      const sn2 = Math.sin(this.h), cs2 = Math.cos(this.h);
      this.vf = vx * sn2 + vz * cs2;
      this.vr = -vx * cs2 + vz * sn2;
      const cut = G.clamp(this.vr * 10 * dt, -latMax * dt, latMax * dt);
      this.vr -= Math.abs(cut) > Math.abs(this.vr) ? this.vr : cut;
      if (this.speed < 0.4) this.vr *= 0.8;
      this.x += (this.vf * sn2 - this.vr * cs2) * dt;
      this.z += (this.vf * cs2 + this.vr * sn2) * dt;
      this.y = (hf + hr) / 2;

      this.slip = Math.max(Math.abs(this.vr) - 0.9, inp.brake > 0.7 && v > 9 ? 2.2 * inp.brake : 0, hb ? 2.5 : 0);

      /* амортизация */
      const along = (this.vf - oldVf) / dt;
      const rollT = G.clamp(this.vf * this.yawRate * 0.0062, -0.075, 0.075);
      const pitchT = G.clamp(-along * 0.0055, -0.05, 0.05);
      const soft = s.boxy || s.id === 'lx570' ? 60 : 110;
      this.rollV += ((rollT - this.roll) * soft - this.rollV * 11) * dt;
      this.pitchV += ((pitchT - this.pitch) * soft - this.pitchV * 11) * dt;
      this.roll += this.rollV * dt;
      this.pitch += this.pitchV * dt;

      const m = this.model;
      m.group.position.set(this.x, this.y, this.z);
      m.group.rotation.set(-Math.atan(this.grade), this.h, 0);
      m.chassis.rotation.set(this.pitch, 0, this.roll);
      const bob = this.engineOn && this.speed < 0.3 ? Math.sin(performance.now() * 0.09) * 0.0018 : 0;
      m.chassis.position.y = bob;
      this.spinA += (this.vf / s.wr) * dt;
      for (const w of m.wheels) {
        w.spin.rotation.x = this.spinA;
        if (w.front) w.pivot.rotation.y = -this.steerA;
      }
      if (m.steering) m.steering.rotation.z = inp.steer * 2.3;
    }

    /* кедергімен соқтығысу: соққы күшін қайтарады */
    push(hit) {
      this.x += hit.nx * hit.depth;
      this.z += hit.nz * hit.depth;
      const sn = Math.sin(this.h), cs = Math.cos(this.h);
      let vx = this.vf * sn - this.vr * cs, vz = this.vf * cs + this.vr * sn;
      const vn = vx * hit.nx + vz * hit.nz;
      if (vn >= 0) return 0;
      vx -= hit.nx * vn * 1.18; vz -= hit.nz * vn * 1.18;
      vx *= 0.93; vz *= 0.93;
      this.vf = vx * sn + vz * cs;
      this.vr = -vx * cs + vz * sn;
      this.yawRate *= 0.5;
      return -vn;
    }
  }
  G.Vehicle = Vehicle;
})();
