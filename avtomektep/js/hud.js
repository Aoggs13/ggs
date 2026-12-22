/* HUD: спидометр, тахометр, миникарта, хабарламалар */
'use strict';
G.hud = (() => {
  let gauge, gc, mini, mc, toastT = 0, penT = 0, bigT = 0, miniT = 0, insT = 0;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  function init() {
    gauge = G.$('#gauge'); mini = G.$('#mini');
    gauge.width = 210 * DPR; gauge.height = 78 * DPR;
    mini.width = mini.height = 128 * DPR;
    gc = gauge.getContext('2d'); mc = mini.getContext('2d');
    gc.scale(DPR, DPR); mc.scale(DPR, DPR);
  }

  function dial(cx, frac, big, unit, color, hot) {
    const cy = 41, r = 34;
    gc.lineWidth = 6; gc.lineCap = 'round';
    gc.strokeStyle = 'rgba(255,255,255,.16)';
    gc.beginPath(); gc.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); gc.stroke();
    gc.strokeStyle = frac > hot ? '#ff4d4f' : color;
    gc.beginPath(); gc.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * G.clamp(frac, 0.001, 1))); gc.stroke();
    gc.fillStyle = '#fff'; gc.textAlign = 'center';
    gc.font = '700 23px Oswald, Arial Narrow, sans-serif'; gc.fillText(big, cx, cy + 6);
    gc.fillStyle = '#9fb0c3'; gc.font = '600 9px Onest, sans-serif'; gc.fillText(unit, cx, cy + 22);
  }

  function drawGauge(car) {
    gc.clearRect(0, 0, 210, 78);
    gc.fillStyle = 'rgba(8,12,18,.66)';
    gc.beginPath();
    if (gc.roundRect) gc.roundRect(0, 0, 210, 78, 18); else gc.rect(0, 0, 210, 78);
    gc.fill();
    dial(43, car.kmh / 260, String(Math.round(car.kmh)), 'км/сағ', '#12c3e0', 0.8);
    dial(167, car.rpm / car.redline, (car.rpm / 1000).toFixed(1), 'айн/мин×1000', '#fec50c', 0.86);
    gc.fillStyle = car.engineOn ? '#fff' : '#ff7a7a';
    gc.font = '700 34px Oswald, Arial Narrow, sans-serif'; gc.textAlign = 'center';
    gc.fillText(car.gear, 105, 46);
    gc.font = '600 9px Onest, sans-serif'; gc.fillStyle = '#9fb0c3';
    gc.fillText(car.engineOn ? (car.gearbox === 'auto' ? 'АВТОМАТ' : 'МЕХАНИКА') : 'ӨШІРУЛІ', 105, 64);
  }

  function drawMini(map, car) {
    const S = 128, m = map.mini;
    const k = map.mini.zoom || 1;
    mc.save();
    mc.clearRect(0, 0, S, S);
    mc.beginPath(); mc.arc(S / 2, S / 2, S / 2 - 2, 0, 7); mc.clip();
    mc.fillStyle = '#10161e'; mc.fillRect(0, 0, S, S);
    mc.translate(S / 2, S / 2);
    mc.rotate(-Math.PI / 2 - Math.atan2(Math.cos(car.h), Math.sin(car.h)));
    const zoom = 1.45 / m.scale * k;
    mc.scale(zoom * m.scale, zoom * m.scale);
    mc.translate(-car.x, -car.z);
    mc.drawImage(m.canvas, m.ox, m.oz, m.canvas.width / m.scale, m.canvas.height / m.scale);
    const dot = (x, z, color, r) => { mc.fillStyle = color; mc.beginPath(); mc.arc(x, z, r, 0, 7); mc.fill(); };
    const px = 1 / (zoom * m.scale);
    if (map.markers) for (const o of map.markers()) dot(o.x, o.z, o.color, 3.2 * px);
    const t = map.target && map.target();
    if (t) dot(t.x, t.z, '#fec50c', 5 * px);
    mc.restore();
    mc.fillStyle = '#ff4d4f'; mc.strokeStyle = '#fff'; mc.lineWidth = 1.5;
    mc.beginPath(); mc.moveTo(S / 2, S / 2 - 8); mc.lineTo(S / 2 + 6, S / 2 + 7); mc.lineTo(S / 2, S / 2 + 3); mc.lineTo(S / 2 - 6, S / 2 + 7); mc.closePath(); mc.fill(); mc.stroke();
    mc.strokeStyle = 'rgba(255,255,255,.3)'; mc.lineWidth = 2;
    mc.beginPath(); mc.arc(S / 2, S / 2, S / 2 - 2, 0, 7); mc.stroke();
  }

  function toast(text, type) {
    const t = G.$('#toast');
    t.textContent = text; t.className = 'show ' + (type || 'warn');
    toastT = 2.8;
  }
  function penalty(points, text, score) {
    const p = G.$('#penalty');
    G.$('#penPts').textContent = '−' + points;
    G.$('#penTxt').textContent = text;
    p.classList.add('show');
    penT = 3.4;
    G.$('#score').textContent = score;
    const box = G.$('#scoreBox');
    box.classList.remove('hit'); void box.offsetWidth; box.classList.add('hit');
    box.classList.toggle('fail', score < 90);
  }
  function instruct(text, i, n) {
    insT = i ? 0 : 8; // нөмірсіз нұсқау өзі жабылады
    G.$('#instruct').hidden = !text;
    G.$('#stepNum').textContent = i ? i + '/' + n : '';
    G.$('#stepNum').hidden = !i;
    G.$('#stepTxt').textContent = text || '';
  }
  function big(text) {
    const b = G.$('#big');
    b.textContent = text; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    bigT = 1;
  }

  function update(dt, map, car) {
    if (toastT > 0 && (toastT -= dt) <= 0) G.$('#toast').className = '';
    if (penT > 0 && (penT -= dt) <= 0) G.$('#penalty').classList.remove('show');
    if (bigT > 0 && (bigT -= dt) <= 0) G.$('#big').classList.remove('show');
    if (insT > 0 && (insT -= dt) <= 0) G.$('#instruct').hidden = true;
    miniT += dt;
    if (miniT > 0.05) { miniT = 0; drawMini(map, car); drawGauge(car); }
  }
  function clear() {
    toastT = penT = bigT = 0;
    G.$('#toast').className = '';
    G.$('#penalty').classList.remove('show');
    G.$('#big').classList.remove('show');
    G.$('#scoreBox').classList.remove('fail', 'hit');
  }

  return { init, update, toast, penalty, instruct, big, clear };
})();
