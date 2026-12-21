// ---------- 부서지는 물체 · 차량 충돌 파괴 · 침수 (v5.8) ----------
// 폭발물: 맞을수록 연기 → 불꽃 → 스스로 타들어가 폭발. 크기·피해는 종류별
const BLAST = {
  barrel: { r: 150, dmg: 80, lbl: () => Lg('폭발물 통', 'Explosive Barrel') },
  pump:   { r: 210, dmg: 95, lbl: () => Lg('주유기 폭발', 'Gas Pump Blast') },
  car:    { r: 170, dmg: 75, lbl: () => Lg('폐차 폭발', 'Wreck Explosion') },
  stove:  { r: 130, dmg: 60, lbl: () => Lg('가스레인지 폭발', 'Stove Explosion') },
  fridge: { r: 90,  dmg: 35, lbl: () => Lg('냉장고 폭발', 'Fridge Blowout') },
  cooler: { r: 90,  dmg: 35, lbl: () => Lg('냉장고 폭발', 'Cooler Blowout') },
};
function blastOf(o) { return o.type === 'furn' ? BLAST[o.kind] || null : (o.type === 'car' && o.burnt) ? null : BLAST[o.type] || null; }
const smokers = new Set();
// 피해를 받은 폭발물은 연기 목록에 올림 (60% 아래부터)
function propDamaged(o) { if (!o.dead && blastOf(o) && o.maxHp && o.hp < o.maxHp * 0.6) smokers.add(o); }
function propCenter(o) { return o.shape === 'rect' ? { x: o.x + o.w / 2, y: o.y + o.h / 2 } : { x: o.x, y: o.y }; }
function updateSmokers(dt) {
  if (!smokers.size) return;
  const far = 1500 / Math.max(0.35, cam.scale);
  for (const o of smokers) {
    if (o.dead) { smokers.delete(o); continue; }
    const k = 1 - o.hp / o.maxHp, c = propCenter(o), seen = Math.abs(c.x - cam.x) < far && Math.abs(c.y - cam.y) < far;
    // 25% 아래: 불이 붙어 스스로 타들어감 → 약 4초 뒤 폭발
    if (k > 0.75) { o.hp -= o.maxHp * 0.0625 * dt; o.hitT = Math.max(o.hitT || 0, 0.02); if (o.hp <= 0) { destroyObstacle(o, o.lastHit); continue; } }
    if (!seen) continue;
    o.smokeT = (o.smokeT || 0) - dt;
    if (o.smokeT > 0) continue;
    o.smokeT = 0.32 - k * 0.24;
    const h = (o.height || 40) * 0.8;
    spawnP({ kind: 'smoke', x: c.x + rand(-6, 6), y: c.y + rand(-6, 6) - h * P3.T, vx: rand(-12, 12), vy: rand(-45, -20), drag: 0.6, life: 1.2 + k, size: 6 + k * 6, size2: 22 + k * 20, alpha: 0.18 + k * 0.25, color: 'dark', layer: 1 });
    if (k > 0.75) {
      spawnP({ kind: 'fire', x: c.x + rand(-8, 8), y: c.y + rand(-8, 8) - h * P3.T, vx: rand(-15, 15), vy: rand(-50, -20), drag: 1, life: 0.45, size: 14, size2: 4, layer: 1 });
      if (chance(0.12)) Sfx.play('spark', c.x, c.y, 0.6, 900);
    }
  }
}
// 폭발물이 부서질 때 (destroyObstacle에서 호출). 폭발했으면 true
function propBlast(o, src) {
  const B = blastOf(o); if (!B) return false;
  const c = propCenter(o);
  schedule(o.type === 'barrel' ? 0.08 : 0.12, () => explode(c.x, c.y, B.r, B.dmg, src, B.lbl(), { small: B.r < 120 }));
  if (o.type === 'furn') { Sfx.play('spark', c.x, c.y, 1, 1200); Sfx.play('glass', c.x, c.y, 0.8, 1200); }
  if (o.type === 'car') { addObstacle(Object.assign(makeCar(o.x, o.y, o.horiz, '#2b2b2b'), { x: o.x, y: o.y, w: o.w, h: o.h, burnt: true, destructible: false, hp: undefined })); if (typeof REC !== 'undefined' && REC.on) recEventObs(o.id, 3, 0); }
  return true;
}
// 가로등: 쓰러지며 불꽃
function propPoleDown(o, src) {
  const a = src && src.x !== undefined ? Math.atan2(o.y - src.y, o.x - src.x) : rand(0, TAU);
  world.fallen.push({ x: o.x, y: o.y, a, len: o.height * 0.9, t: game.time });
  if (world.fallen.length > 120) world.fallen.shift();
  if (typeof REC !== 'undefined' && REC.on) recEventObs(o.id, 2, a);
  Sfx.play('pole', o.x, o.y, 1, 1400); Sfx.play('spark', o.x, o.y, 1, 1000);
  sparkFx(o.x, o.y, Math.cos(a), Math.sin(a), 10);
}

// ---------- 차량이 장애물을 들이받을 때 ----------
// 무거운 차(지프)는 가로등·선인장·눈사람·건초·상자를 부수고 지나감(차는 조금 상함). 가벼운 차는 예전처럼 튕김.
// 폭발물은 어떤 차든 빠르게(230 이상) 들이받으면 바로 폭발.
const SMASH = { cactus: 1, snowman: 1, hay: 1, crate: 1, lamp: 2 };
function vehicleSmash(v, D, air) {
  const tank = (D.mass || 1) >= 3, spd = Math.hypot(v.vx, v.vy); if (spd < (tank ? 60 : 140) || air) return;   // 장갑차는 천천히 가도 밀고 지나감
  const heavy = (D.mass || 1) >= 1.5, drv = v.driver && v.driver.alive ? v.driver : (v.lastDriver || null);
  for (const C of vehicleCircles(v)) {
    const list = queryRect(C.x - C.r - 30, C.y - C.r - 30, C.x + C.r + 30, C.y + C.r + 30);
    for (const o of list) {
      if (o.dead || !o.destructible) continue;
      const touch = o.shape === 'circle' ? dist2(C.x, C.y, o.x, o.y) < (C.r + o.r + 3) ** 2 : dist2(C.x, C.y, clamp(C.x, o.x, o.x + o.w), clamp(C.y, o.y, o.y + o.h)) < (C.r + 3) ** 2;
      if (!touch) continue;
      if (blastOf(o) && spd > 230) { o.lastHit = drv; destroyObstacle(o, drv); damageVehicle(v, 6, null); continue; }
      const cls = SMASH[o.type] || (tank && o.hp > 0 && o.hp <= 160 ? 1 : 0); if (!cls || !heavy) continue;
      destroyObstacle(o, drv);
      const keep = tank ? 0.96 : cls === 2 ? 0.8 : 0.9; v.vx *= keep; v.vy *= keep;
      damageVehicle(v, (cls === 2 ? 9 : 3) * (tank ? 0.4 : 1), null);
      if (drv === player && !game.demo) shake(cls === 2 ? 5 : 2);
    }
  }
}

// ---------- 침수 ----------
// 물 깊이 0(물가)~1(가장 깊은 곳)
function waterDepth(x, y) {
  if (onBridge(x, y)) return 0;
  let d = 0;
  const ri = riverInfo(x, y), hw = ri.w / 2 - 6;
  if (ri.d < hw) d = Math.max(d, clamp(1 - ri.d / hw, 0, 1));
  for (const l of world.lakes) if (!l.frozen && inLake(l, x, y)) d = Math.max(d, clamp(1.15 - dist(x, y, l.x, l.y) / l.R, 0.1, 1));
  if (world.ring && inRing(x, y)) { const R = world.ring, m = (R.r0 + R.r1) / 2, hh = (R.r1 - R.r0) / 2; d = Math.max(d, clamp(1 - Math.abs(dist(x, y, R.x, R.y) - m) / hh, 0.1, 1)); }
  if (seaAt(x, y)) d = Math.max(d, clamp(-coastDist(x, y) / SHALLOW, 0.1, 1));
  return d;
}
const WET_T = 7;
// 물속 차량: 깊이에 따라 내구도가 줄고(얕으면 거의 없음), 나오면 한동안 젖어 있고 바퀴 자국이 남음
// 침수: 폭발 없이 물속으로 가라앉음 (타고 있던 사람은 물에 빠짐)
function sinkVehicle(v) {
  if (v.dead) return;
  v.dead = true; v.hp = 0; v.sunk = 0; v.boostOn = false;
  const drv = v.driver; if (drv) exitVehicle(drv, true);
  Sfx.play('splash', v.x, v.y, 1.2, 1400);
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU); spawnP({ kind: 'smoke', x: v.x, y: v.y, vx: Math.cos(a) * rand(40, 140), vy: Math.sin(a) * rand(40, 140), drag: 2.5, life: rand(0.5, 1), size: 6, size2: 20, alpha: 0.45, color: 'snow' }); }
}
const SINK_T = 2.6;
function updateSinking(dt) {
  for (let i = vehicles.length - 1; i >= 0; i--) {
    const v = vehicles[i]; if (v.sunk == null) continue;
    v.sunk += dt / SINK_T; v.vx *= Math.pow(0.2, dt); v.vy *= Math.pow(0.2, dt); v.x += v.vx * dt; v.y += v.vy * dt; v.angle += 0.15 * dt;
    if (chance(dt * 10)) spawnP({ kind: 'smoke', x: v.x + rand(-20, 20), y: v.y + rand(-14, 14), vx: rand(-8, 8), vy: rand(-8, 8), drag: 1, life: 0.7, size: 3, size2: 7, alpha: 0.5, color: 'snow' });
    if (v.sunk >= 1) vehicles.splice(i, 1);
  }
}
function vehicleWater(v, D, dt) {
  const inW = v.surf === 'water' && v.z <= 0;
  if (inW) {
    const dep = v.depth = waterDepth(v.x, v.y), deep = deepSea(v.x, v.y);
    let dps = 0.4 + 22 * Math.pow(Math.max(0, dep - 0.2), 1.5);
    // 깊을수록 빨리 상하고 (깊은 바다는 몇 초), 내구도가 다 떨어지면 터지지 않고 가라앉음 (v6.6)
    if (deep || dep > 0.85) dps = Math.max(dps, (VEHICLES[v.type].hp || 200) / 3.2);
    if (v.hp - dps * dt <= 0) { if (v.driver === player && !game.demo) toast(Lg('차량이 침수되었습니다', 'Your vehicle flooded'), '#ff9f6b'); sinkVehicle(v); return; }
    damageVehicle(v, dps * dt, null);
    if (dep > 0.3) v.wetT = WET_T;
    const spd = Math.hypot(v.vx, v.vy);
    if (!v.inWater && spd > 110) { Sfx.play('splash', v.x, v.y, 1, 1200); for (let i = 0; i < 10; i++) { const a = rand(0, TAU); spawnP({ kind: 'smoke', x: v.x, y: v.y, vx: Math.cos(a) * rand(60, 160), vy: Math.sin(a) * rand(60, 160), drag: 3, life: 0.6, size: 6, size2: 20, alpha: 0.45, color: 'snow', layer: 1 }); } }
    if (spd > 80 && chance(dt * 18)) { const c = Math.cos(v.angle), s = Math.sin(v.angle); spawnP({ kind: 'smoke', x: v.x + c * D.len * 0.45, y: v.y + s * D.len * 0.45, vx: rand(-40, 40), vy: rand(-40, 40), drag: 3, life: 0.5, size: 5, size2: 16, alpha: 0.4, color: 'snow', layer: 1 }); }
    if (v.driver === player && !game.demo && (dep > 0.45 || deep) && (v.warnWaterT || 0) < game.time) { v.warnWaterT = game.time + 6; toast(Lg('깊은 물 — 차량이 빠르게 상합니다', 'Deep water — the vehicle is taking damage'), '#4cc9f0'); }
  } else {
    v.depth = 0;
    if (v.wetT > 0) {
      v.wetT -= dt;
      const spd = Math.hypot(v.vx, v.vy);
      if (spd > 30 && v.z <= 0) {
        v.trackD = (v.trackD || 0) + spd * dt;
        if (v.trackD > 16) {
          v.trackD = 0;
          const c = Math.cos(v.angle), s = Math.sin(v.angle), bx = v.x - c * D.len * 0.36, by = v.y - s * D.len * 0.36, ox = -s * D.wid * 0.38, oy = c * D.wid * 0.38;
          const a = clamp(v.wetT / WET_T, 0, 1);
          wetTracks.push({ x: bx + ox, y: by + oy, a: v.angle, t: game.time, k: a });
          if (D.wid > 24) wetTracks.push({ x: bx - ox, y: by - oy, a: v.angle, t: game.time, k: a });
          if (wetTracks.length > 400) wetTracks.splice(0, wetTracks.length - 400);
        }
      }
    }
  }
  v.inWater = inW;
}
let wetTracks = [];
// 물에서 나온 사람의 젖은 발자국 (몇 초 동안)
function wetFeet(e, dt) {
  if (e.inWater && e.state === 'ground' && !e.vehicle) { e.wetT = 5; return; }
  if (!(e.wetT > 0) || e.vehicle || e.state !== 'ground') return;
  e.wetT -= dt;
  const sp = Math.hypot(e.vx || 0, e.vy || 0); if (sp < 20) return;
  e.stepD = (e.stepD || 0) + sp * dt; if (e.stepD < 30) return;
  e.stepD = 0; e.stepSide = -(e.stepSide || 1);
  const a = Math.atan2(e.vy, e.vx), ox = -Math.sin(a) * 6 * e.stepSide, oy = Math.cos(a) * 6 * e.stepSide;
  wetTracks.push({ x: e.x + ox, y: e.y + oy, a, t: game.time, k: clamp(e.wetT / 5, 0, 1), foot: true });
  if (wetTracks.length > 400) wetTracks.splice(0, wetTracks.length - 400);
}
const WET_TRACK_LIFE = 9;
function drawWetTracks() {
  if (!wetTracks.length) return;
  const now = game.time;
  let w = 0;
  for (const t of wetTracks) if (now - t.t < WET_TRACK_LIFE) wetTracks[w++] = t;
  wetTracks.length = w;
  for (const t of wetTracks) {
    if (!inView(t.x, t.y, 20)) continue;
    const al = t.k * (1 - (now - t.t) / WET_TRACK_LIFE) * 0.32;
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a);
    ctx.fillStyle = `rgba(30,55,80,${al})`; if (t.foot) { ctx.beginPath(); ctx.ellipse(0, 0, 5, 3, 0, 0, TAU); ctx.fill(); } else ctx.fillRect(-8, -3, 16, 6);
    ctx.restore();
  }
}
// 젖은 차: 몸체 위 어두운 물기 + 물방울 (draw 함수 안, 차체 좌표계에서 호출)
function drawVehicleWet(v, D) {
  const k = clamp((v.wetT || 0) / WET_T, 0, 1); if (k <= 0.02) return;
  ctx.fillStyle = `rgba(20,45,70,${0.22 * k})`; ctx.fillRect(-D.len / 2, -D.wid / 2, D.len, D.wid);
  ctx.fillStyle = `rgba(200,235,255,${0.55 * k})`;
  const n = Math.round(3 + k * 6);
  for (let i = 0; i < n; i++) { const fx = ((i * 37 + v.id * 13) % 100) / 100 - 0.5, fy = ((i * 61 + v.id * 7) % 100) / 100 - 0.5; circle(ctx, fx * D.len * 0.85, fy * D.wid * 0.8, 1.6); ctx.fill(); }
}
// 쓰러진 가로등
function drawFallen() {
  for (const f of world.fallen) {
    const ex = f.x + Math.cos(f.a) * f.len, ey = f.y + Math.sin(f.a) * f.len;
    if (!inView((f.x + ex) / 2, (f.y + ey) / 2, f.len)) continue;
    ctx.strokeStyle = '#2f343a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#1f2328'; circle(ctx, ex, ey, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,194,0.25)'; circle(ctx, ex, ey, 4); ctx.fill();
  }
}
