// ================= 특수 이벤트: 유성우 / 궤도 레이저 / 보급 기구 / 현상금 =================
let meteors = [], laser = null, balloons = [];

function scheduleEvent(phase) {
  if (phase >= PHASES.length) return;
  const P = PHASES[Math.min(phase, PHASES.length - 1)];
  let kind;
  if (phase === 0) kind = 'balloon';
  else {
    const opts = phase <= 1 ? [[3, 'meteor'], [3, 'balloon'], [1, 'laser']] : phase >= 5 ? [[3, 'meteor'], [3, 'laser'], [1, 'balloon']] : [[3, 'meteor'], [2, 'laser'], [2, 'balloon']];
    kind = weighted(opts.filter(o => o[1] !== game.lastEvent));
  }
  game.lastEvent = kind;
  const at = phase === 0 ? rand(48, 62) : rand(10, Math.max(12, P.wait - 6));
  schedule(at, () => startEvent(kind));
}
function startEvent(kind) {
  if (game.finished || !zone) return;
  if (kind === 'meteor') startMeteors();
  else if (kind === 'laser') startLaser();
  else startBalloon();
}

// ---------- 유성우 ----------
function startMeteors() {
  game.meteorShower = { t: 11, spawnT: 1.5 };
  if (typeof REC !== 'undefined' && REC.on) recMajor('meteor', zone.x, zone.y, Lg('유성우', 'Meteor shower'));
  if (!game.demo) { announce(Lg('유성우 접근! 붉은 경고 원을 피하세요 — 운석 파편엔 귀한 전리품이!', 'Meteor shower! Avoid the red circles — fragments hold rare loot!'), '#ff9f6b', 4); Sfx.play('alarm'); }
}
function updateMeteors(dt) {
  const M = game.meteorShower;
  if (M) {
    M.t -= dt; M.spawnT -= dt;
    while (M.spawnT <= 0 && M.t > 0) {
      M.spawnT += rand(0.22, 0.42);
      let p = null;
      const alive = entities.filter(e => e.alive && e.state === 'ground');
      if (alive.length && chance(0.45)) { const e = pick(alive); p = randInCircle(e.x, e.y, 380); }
      else p = randInCircle(zone.x, zone.y, Math.max(200, Math.min(zone.r, WORLD * 0.6)));
      p.x = clamp(p.x, 60, WORLD - 60); p.y = clamp(p.y, 60, WORLD - 60);
      const big = chance(0.18);
      meteors.push({ x: p.x, y: p.y, t: big ? 2.2 : 1.7, max: big ? 2.2 : 1.7, r: big ? 170 : 115, big, a: rand(-0.6, 0.6) - Math.PI / 2 });
      if (!game.demo && dist(p.x, p.y, cam.x, cam.y) < 1200) Sfx.play('meteor', p.x, p.y, 0.8, 1800);
    }
    if (M.t <= 0) game.meteorShower = null;
  }
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i]; m.t -= dt;
    const k = 1 - m.t / m.max;
    if (k > 0.3 && chance(0.6)) { const z = (1 - k) * 900; spawnP({ kind: 'fire', x: m.x + Math.cos(m.a) * -z * 0.35, y: m.y - z * 0.0 + Math.sin(m.a) * -z * 0.35, vx: 0, vy: 0, life: 0.25, size: m.big ? 30 : 20, size2: 6, layer: 2, z }); }
    if (m.t > 0) continue;
    meteors.splice(i, 1);
    explode(m.x, m.y, m.r, m.big ? 110 : 72, null, m.lava ? Lg('화산탄', 'Lava Bomb') : Lg('유성', 'Meteor'));
    addDecal('crater', m.x, m.y, m.r * 0.55);
    for (let j = 0; j < 10; j++) { const a = rand(0, TAU); spawnP({ kind: 'chip', x: m.x, y: m.y, vx: Math.cos(a) * rand(80, 260), vy: Math.sin(a) * rand(80, 260), z: 4, vz: rand(150, 380), drag: 1.5, life: rand(0.8, 1.4), size: rand(3, 6), rot: rand(0, TAU), vr: rand(-12, 12), color: pick(['#3a2a2a', '#6b3a2a', '#ff8a3c']), layer: 0 }); }
    if (!m.lava && (m.big || chance(0.28))) {
      if (!inWater(m.x, m.y)) spawnLootItem(m.x, m.y, rollItem('meteor'), true);
      spawnP({ kind: 'ring', x: m.x, y: m.y, life: 1.2, size: 10, size2: 70, color: 'rgba(255,170,90,0.9)', width: 4, layer: 1 });
    }
  }
}

// ---------- 궤도 레이저 ----------
function laserTarget(exclude) {
  if (game.bounty && game.bounty.alive && game.bounty.state === 'ground' && game.bounty !== exclude) return game.bounty;
  let best = null, bk = -1;
  for (const e of entities) if (e.alive && e.state === 'ground' && e !== exclude) { const k = e.kills + Math.random() * 1.5; if (k > bk) { bk = k; best = e; } }
  return best;
}
function startLaser() {
  const t = laserTarget();
  if (!t) return;
  const a = rand(0, TAU);
  laser = { x: t.x + Math.cos(a) * 420, y: t.y + Math.sin(a) * 420, target: t, t: 14, warn: 2.4, retT: 3.5, burnT: 0, r: 58 };
  laser.x = clamp(laser.x, 80, WORLD - 80); laser.y = clamp(laser.y, 80, WORLD - 80);
  if (typeof REC !== 'undefined' && REC.on) recMajor('laser', laser.x, laser.y, Lg('궤도 레이저 포격', 'Orbital laser strike'));
  if (!game.demo) {
    if (t === player) announce(Lg('궤도 레이저가 당신을 노립니다! 계속 달리세요!', 'The orbital laser is hunting YOU! Keep running!'), '#7df9ff', 4);
    else announce(Lg(`궤도 레이저 포격! 표적: ${t.name}`, `Orbital laser strike! Target: ${t.name}`), '#7df9ff', 3.5);
    Sfx.play('alarm');
  }
}
function updateLaser(dt) {
  const L = laser; if (!L) return;
  if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) Sfx.play('laser', L.x, L.y, 1, 3200); return; }
  L.t -= dt; L.retT -= dt;
  if (!L.target || !L.target.alive || L.target.state !== 'ground' || L.retT <= 0) {
    L.retT = 3.5;
    let best = null, bd = 900;
    for (const e of entities) if (e.alive && e.state === 'ground') { const d = dist(e.x, e.y, L.x, L.y); if (d < bd) { bd = d; best = e; } }
    L.target = best || laserTarget();
  }
  if (L.target) {
    const dx = L.target.x - L.x, dy = L.target.y - L.y, d = Math.hypot(dx, dy), sp = UPLINK.speed;   // 걷기(228)보다 살짝 빠름
    if (d > 1) { L.x += dx / d * Math.min(d, sp * dt); L.y += dy / d * Math.min(d, sp * dt); }
  }
  laserBurn(L, dt, { dps: 52, label: Lg('궤도 레이저', 'Orbital Laser') });
  if (!game.demo) Sfx.setLoop('laser', true, { kind: 'plane', gain: 0.16, x: L.x, y: L.y, maxD: 1800 });
  if (L.t <= 0) { laser = null; Sfx.setLoop('laser', false); }
}

// ---------- 보급 기구 ----------
function startBalloon() {
  const a = rand(0, TAU), cx = zone.state === 'done' ? zone.x : zone.nx, cy = zone.state === 'done' ? zone.y : zone.ny;
  const R = Math.min(zone.r, 2600) * 0.9, sx = cx - Math.cos(a) * R, sy = cy - Math.sin(a) * R;
  balloons.push({ x: clamp(sx, 100, WORLD - 100), y: clamp(sy, 100, WORLD - 100), vx: Math.cos(a) * 62, vy: Math.sin(a) * 62, hp: 150, max: 150, t: 2 * R / 62, z: 260, hitT: 0, bob: rand(0, TAU) });
  if (typeof REC !== 'undefined' && REC.on) recMajor('balloon', sx, sy, Lg('보급 기구', 'Supply balloon'));
  if (!game.demo) { announce(Lg('보급 기구 출현! 격추하면 보급상자가 떨어집니다', 'Supply balloon! Shoot it down for a crate'), '#ffcf5c', 4); Sfx.play('ui'); }
}
function updateBalloons(dt) {
  for (let i = balloons.length - 1; i >= 0; i--) {
    const b = balloons[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; b.bob += dt; b.hitT -= dt;
    if (b.hp <= 0) {
      balloons.splice(i, 1);
      let p = { x: b.x, y: b.y };
      for (let k = 0; k < 40 && !(circleFree(p.x, p.y, 42, 8, { allowRoad: true }) && !inWater(p.x, p.y)); k++) p = randInCircle(b.x, b.y, 60 + k * 12);
      spawnDrop(clamp(p.x, 80, WORLD - 80), clamp(p.y, 80, WORLD - 80));
      drops[drops.length - 1].z = 0.42;
      for (let k = 0; k < 18; k++) { const a = rand(0, TAU); spawnP({ kind: 'chip', x: b.x, y: b.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, z: b.z, vz: rand(-50, 120), drag: 1, life: 1.5, size: rand(4, 8), rot: rand(0, TAU), vr: rand(-8, 8), color: pick(['#e74c3c', '#f1c40f', '#ecf0f1']), layer: 2 }); }
      Sfx.play('explosion', b.x, b.y, 0.6, 2400);
      if (!game.demo) announce(b.lastHit === player ? Lg('보급 기구 격추! 상자가 떨어집니다', 'Balloon down! A crate is falling') : Lg('보급 기구가 격추되었습니다!', 'The supply balloon was shot down!'), '#ffcf5c', 3);
      continue;
    }
    if (b.t <= 0 || b.x < -200 || b.y < -200 || b.x > WORLD + 200 || b.y > WORLD + 200) balloons.splice(i, 1);
  }
}
// 총알이 기구에 맞았는지 (updateBullets 이후 별도 판정: 높은 곳의 표적)
function bulletsVsBalloons(dt) {
  if (!balloons.length) return;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    for (const B of balloons) {
      const step = b.spd * dt;
      if (rayCircle(b.x - b.vx * step, b.y - b.vy * step, b.vx * step, b.vy * step, B.x, B.y, 46) <= 1) {
        B.hp -= b.dmg; B.hitT = 0.12; B.lastHit = b.owner;
        sparkFx(b.x, b.y, -b.vx, -b.vy, 3, '#ffe08a');
        if (isPlayerView(b.owner)) { hud.hitmark = 0.2; Sfx.play('hitmark'); }
        bullets.splice(i, 1);
        break;
      }
    }
  }
}

// ---------- 현상금 ----------
function updateBounty(dt) {
  game.bountyT = (game.bountyT || 0) - dt;
  if (game.bounty && (!game.bounty.alive)) game.bounty = null;
  if (game.bountyT > 0 || game.finished || game.training) return;
  game.bountyT = 8;
  let top = null;
  for (const e of entities) if (e.alive && e.state === 'ground' && e.kills >= (MUT.chaos ? 2 : 3) && (!top || e.kills > top.kills)) top = e;
  if (!top || top === game.bounty) return;
  if (game.bounty && top.kills < game.bounty.kills + 2) return;
  game.bounty = top;
  if (!game.demo) {
    if (top === player) { announce(Lg('당신에게 현상금이 걸렸습니다! 모두가 위치를 압니다', 'You have a bounty! Everyone knows where you are'), '#ffcf5c', 4); Sfx.play('alarm'); }
    else { announce(Lg(`현상수배: ${top.name} (${top.kills}킬) — 처치 시 특별 보급!`, `WANTED: ${top.name} (${top.kills} kills) — special supplies on kill!`), '#ffcf5c', 3.5); Sfx.play('ui'); }
  }
}
function onBountyDeath(t, killer) {
  if (t !== game.bounty) return;
  game.bounty = null;
  // 보상: 수송기가 쓰러진 자리로 특별 보급을 바로 내려 줌 (떨어뜨릴 수 없음 · 처음 10초는 처치한 사람만 열 수 있음)
  const owner = killer && killer !== t ? killer : null;
  let px = t.x, py = t.y;
  if (!circleFree(px, py, 42, 12) || inWater(px, py)) for (let i = 0; i < 60; i++) { const c = randInCircle(t.x, t.y, 120 + i * 8); if (circleFree(c.x, c.y, 42, 12) && !inWater(c.x, c.y)) { px = c.x; py = c.y; break; } }
  const a = rand(0, TAU), dx = Math.cos(a), dy = Math.sin(a), L = 2600;
  planes.push({ x: px - dx * L, y: py - dy * L, dx, dy, speed: 1100, tx: px, ty: py, dropped: false, life: (2 * L) / 1100 + 1, bounty: owner || true });
  spawnP({ kind: 'ring', x: t.x, y: t.y, life: 1, size: 10, size2: 120, color: 'rgba(255,207,92,0.95)', width: 5, layer: 1 });
  if (!game.demo) {
    if (killer === player) { announce(Lg('현상금 획득! 특별 보급이 곧 이곳에 내려옵니다', 'Bounty claimed! Special supplies inbound to this spot'), '#ffcf5c', 3); Sfx.play('streak'); }
    else if (t !== player) announce(Lg(`${killer ? killer.name : '누군가'}이(가) 현상금을 차지했습니다`, `${killer ? killer.name : 'Someone'} claimed the bounty`), '#ffcf5c', 3);
  }
}

// ---------- 화산: 용암 피해 / 분화 ----------
function updateVolcano(dt) {
  if (!world.lava.length) return;
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground' || e.elev || e.vehicle || !inLava(e.x, e.y)) continue;
    hurt(e, 22 * dt, null, Lg('용암', 'Lava'), { noArmor: true });
    if (chance(dt * 12)) spawnP({ kind: 'fire', x: e.x + rand(-10, 10), y: e.y + rand(-10, 10), vx: 0, vy: -20, life: 0.4, size: 14, size2: 4, layer: 1 });
    if (isPlayerView(e)) hud.dmgFlash = Math.min(0.5, hud.dmgFlash + dt);
  }
  for (const v of vehicles) if (!v.dead && !(v.z > 0) && inLava(v.x, v.y)) damageVehicle(v, 34 * dt, v.driver);
  const V = world.volcano; if (!V) return;
  if (game.eruptT === undefined) game.eruptT = rand(40, 70);
  game.eruptT -= dt;
  if (game.eruptT <= 0) {
    game.eruptT = rand(50, 80); game.erupt = 5;
    if (!game.demo && player && dist(player.x, player.y, V.x, V.y) < 2800) { announce(Lg('화산 분화! 하늘에서 화산탄이 떨어집니다', 'ERUPTION! Lava bombs incoming'), '#ff8a3c', 3.5); shake(6); }
    Sfx.play('explosion', V.x, V.y, 1.4, 5000);
  }
  if (game.erupt > 0) {
    game.erupt -= dt;
    if (chance(dt * 4)) {
      const p = randInCircle(V.x, V.y, 1150);
      meteors.push({ x: clamp(p.x, 60, WORLD - 60), y: clamp(p.y, 60, WORLD - 60), t: 1.6, max: 1.6, r: 100, big: false, a: Math.atan2(p.y - V.y, p.x - V.x) + Math.PI, lava: true });
    }
    if (chance(dt * 20)) spawnP({ kind: 'fire', x: V.x + rand(-90, 90), y: V.y + rand(-90, 90), vx: rand(-60, 60), vy: rand(-60, 60), drag: 1, life: 0.9, size: 40, size2: 10, layer: 2, z: rand(40, 220) });
  }
  if (chance(dt * 3) && inView(V.x, V.y, 600)) spawnP({ kind: 'smoke', x: V.x + rand(-60, 60), y: V.y + rand(-60, 60), vx: rand(-10, 10), vy: rand(-30, -10), drag: 0.3, life: 4, size: 40, size2: 120, alpha: 0.35, color: 'dark', layer: 2, z: 120 });
}
function updateEvents(dt) {
  updateVolcano(dt);
  updateMeteors(dt);
  updateLaser(dt);
  updateBalloons(dt);
  updateBounty(dt);
  updateShocks(dt);
  updateVehBoom();
}

// ---------- 차량 일제 폭발: 끝에서 두 번째 자기장 단계에 15초 예고 뒤 모든 차량·배가 터짐 (장갑차 캠핑 방지) ----------
const VEH_BOOM_WARN = 15;
function startVehBoom() {
  if (game.vehBoomT || game.training) return;
  game.vehBoomT = game.time + VEH_BOOM_WARN; game.vehBoomBeep = 0;
  if (!game.demo) { announce(Lg(`경고! ${VEH_BOOM_WARN}초 뒤 모든 차량이 폭발합니다`, `Warning! All vehicles explode in ${VEH_BOOM_WARN} seconds`), '#ff4d4d', 3.5); Sfx.play('vaultAlarm'); }
}
function vehBoomLeft() { return game.vehBoomT && !game.vehBoomDone ? Math.max(0, game.vehBoomT - game.time) : -1; }
function updateVehBoom() {
  if (!game.vehBoomT || game.vehBoomDone) return;
  const left = game.vehBoomT - game.time, s = Math.ceil(left);
  if (s !== game.vehBoomBeep && s <= 5 && s > 0) { game.vehBoomBeep = s; if (!game.demo) Sfx.play('ballisticWarn'); }
  if (left > 0) return;
  game.vehBoomDone = true;
  for (const v of vehicles) {
    if (v.dead) continue;
    const drv = v.driver;
    if (drv) {   // 탄 사람은 터지기 직전에 튕겨 나옴 (폭발 피해 크게 줄임)
      exitVehicle(drv, true);
      const a = Math.atan2(drv.y - v.y, drv.x - v.x) || rand(0, TAU);
      drv.kx += Math.cos(a) * 420; drv.ky += Math.sin(a) * 420; drv.boomShield = game.time + 1.2;
    }
    v.lastHit = null;
    schedule(rand(0.05, 0.6), () => { if (!v.dead) destroyVehicle(v); });
  }
  if (!game.demo) announce(Lg('모든 차량이 폭발했습니다', 'All vehicles destroyed'), '#ff4d4d', 2.5);
}


// ---------- 충격파 뮤테이터: 땅을 따라 퍼지는 고리, 점프로만 피함 ----------
// 경고(SHOCK.warn초) 뒤 고리 2~3개가 차례로 퍼져 맵 전체를 휩쓴다. 진원에 가까울수록 피해가 크다(고리도 진한 빨강).
// 점프 중(e.hop)·감시탑 위·공중·물속은 안전. 점프는 2.5D 시점에서만 가능.
const SHOCK = { warn: 5, speed: 560, band: 34, dmgMax: 30, dmgMin: 4, fall: 5200, kb: 320, gap: 1.7 };
let shocks = [];
function shockSource() {
  const Z = zone, done = Z.state === 'done';
  const cx = done ? Z.x : (Z.state === 'shrink' ? Z.nx : Z.x), cy = done ? Z.y : (Z.state === 'shrink' ? Z.ny : Z.y), r = Math.max(200, Z.r * 0.7);
  for (let i = 0; i < 12; i++) { const p = randInCircle(cx, cy, r); if (!inWater(p.x, p.y)) return p; }
  return { x: cx, y: cy };
}
// 진원에서 d만큼 떨어진 곳의 세기 0~1 (피해·고리 진하기)
function shockPower(d) { return clamp(1 - d / SHOCK.fall, 0, 1) ** 1.4; }
function shockDamage(d) { return Math.round(lerp(SHOCK.dmgMin, SHOCK.dmgMax, shockPower(d))); }
function shockMaxR(S) { return Math.max(dist(S.x, S.y, 0, 0), dist(S.x, S.y, WORLD, 0), dist(S.x, S.y, 0, WORLD), dist(S.x, S.y, WORLD, WORLD)) + 100; }
function updateShocks(dt) {
  if (!MUT.shock || game.training) return;
  if (game.shockT === undefined) game.shockT = 45;
  if (!plane) game.shockT -= dt;
  if (game.shockT <= 0) {
    const late = zone.phase >= 3;
    game.shockT = late ? rand(22, 28) : rand(28, 36);
    const p = shockSource(), n = late ? 3 : chance(0.5) ? 3 : 2, ev = (game.shockEv = (game.shockEv || 0) + 1);
    for (let i = 0; i < n; i++) shocks.push({ x: p.x, y: p.y, t: -(SHOCK.warn + i * SHOCK.gap), r: 0, hit: new Set(), ev, idx: i, n, maxR: 0 });
    if (typeof REC !== 'undefined' && REC.on) recMajor('shock', p.x, p.y, Lg('충격파', 'Shockwave'));
    if (!game.demo) Sfx.play('shockSiren', null, null, 1);   // 사이렌은 한 번만 (경고 시작할 때)
  }
  for (let i = shocks.length - 1; i >= 0; i--) {
    const S = shocks[i], was = S.t;
    S.t += dt;
    if (S.t < 0) continue;
    if (!S.maxR) S.maxR = shockMaxR(S);
    if (was < 0) {   // 발생: 첫 고리는 '쿵' 하는 지진, 뒤따르는 고리는 작은 울림 (멀수록 작게)
      const d = player ? dist(player.x, player.y, S.x, S.y) : 9999, k = clamp(1.25 - d / 9000, 0.45, 1.25);
      if (!game.demo) Sfx.play(S.idx === 0 ? 'quake' : 'quakeSmall', null, null, k * (S.idx === 0 ? 1 : 0.8));
      if (player) shake((S.idx === 0 ? 9 : 4) * clamp(1.2 - d / 6000, 0.35, 1));
    }
    const r0 = S.r; S.r = S.t * SHOCK.speed;
    if (S.r > S.maxR) { shocks.splice(i, 1); continue; }
    const lo = r0 - SHOCK.band * 0.3, hi = S.r + SHOCK.band * 0.3;   // 이번 프레임에 고리 중심선이 지나간 띠 (판정은 너그럽게: 몸 반경은 무시)
    for (const e of entities) {
      if (!e.alive || e.state !== 'ground' || e.elev || e.hop || S.hit.has(e.id)) continue;
      const d = dist(e.x, e.y, S.x, S.y); if (d < lo || d > hi) continue;
      S.hit.add(e.id);
      const vh = e.vehicle, dmg = shockDamage(d), pw = shockPower(d);
      if (vh) { if (!isBoat(vh)) damageVehicle(vh, dmg * 1.1, null); continue; }
      if (e.inWater) continue;
      hurt(e, dmg, null, Lg('충격파', 'Shockwave'));
      if (d > 1) { const kb = SHOCK.kb * (0.35 + 0.65 * pw); e.kx += (e.x - S.x) / d * kb; e.ky += (e.y - S.y) / d * kb; }
      if (isPlayerView(e)) { shake(2 + 5 * pw); hud.dmgFlash = Math.min(0.6, hud.dmgFlash + 0.1 + 0.25 * pw); }
    }
    if (S.r < 2600 && inView(S.x, S.y, S.r + 60) && chance(dt * 30)) {
      const a = rand(0, TAU);
      spawnP({ kind: 'smoke', x: S.x + Math.cos(a) * S.r, y: S.y + Math.sin(a) * S.r, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, drag: 2, life: 0.7, size: 10, size2: 30, alpha: 0.3, color: 'dust', layer: 0 });
    }
  }
}
// 고리가 이 위치에 몇 초 뒤 도착하는가 (지나갔거나 없으면 Infinity)
function shockEta(x, y, id) {
  let best = Infinity;
  for (const S of shocks) {
    if (id != null && S.hit.has(id)) continue;
    const d = dist(x, y, S.x, S.y), ahead = d - Math.max(0, S.r) - SHOCK.band / 2 - PR;
    if (ahead < -SHOCK.band) continue;
    const eta = Math.max(0, ahead) / SHOCK.speed + Math.max(0, -S.t);
    if (eta < best) best = eta;
  }
  return best;
}
