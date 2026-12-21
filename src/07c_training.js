const TR_DUMMY_HP = 80;   // 훈련장 표적 체력 (v6.7.3: 조금 낮춤)
// ================= 훈련장 모드 =================
// 전용 맵(고정 시드)에서 모든 무기·아이템·기능을 체험. 보급 무한, 쓰러지면 부활, 기록에 남지 않음.
const TR_SEED = 424242, TR_C = 4500;
const TR_SPAWN = { x: 4500, y: 4730 };
const TR_BOT_SPOTS = [[5480, 2930], [6270, 2930], [6270, 3570], [5480, 3570]];
const TR_ARENA = { x: 5875, y: 3250, r: 430 };
let TRAIN = null;

const TR_STATIONS = () => [
  { id: 'armory', x: 3990, y: 4270, w: 1020, h: 340, name: Lg('무기고', 'ARMORY'), tip: Lg('모든 무기와 장비', 'Every weapon and item') },
  { id: 'range', x: 3990, y: 2960, w: 1020, h: 1190, name: Lg('사격장', 'SHOOTING RANGE'), tip: Lg('거리별 표적 · F 30초 도전', 'Targets at range · F 30s challenge') },
  { id: 'nade', x: 5300, y: 3950, w: 1060, h: 1000, name: Lg('투척 훈련장', 'THROWING RANGE'), tip: Lg('투척물 연습', 'Throwable practice') },
  { id: 'tower', x: 2950, y: 4050, w: 820, h: 820, name: Lg('감시탑 · 점프대', 'TOWER & PADS'), tip: Lg('F 감시탑 · 점프대', 'F tower · jump pads') },
  { id: 'cqb', x: 3000, y: 5050, w: 820, h: 650, name: Lg('실내 전투', 'CLOSE QUARTERS'), tip: Lg('섬광탄 후 진입', 'Flashbang, then breach') },
  { id: 'mines', x: 5350, y: 5150, w: 900, h: 650, name: Lg('지뢰밭', 'MINEFIELD'), tip: Lg('가까이 가야 보임', 'Visible only up close') },
  { id: 'drive', x: 3300, y: 5880, w: 2520, h: 1170, name: Lg('주행 코스', 'DRIVING COURSE'), tip: Lg('차량 · SHIFT 부스터', 'Vehicles · SHIFT boost') },
  { id: 'arena', x: 5300, y: 2750, w: 1160, h: 1010, name: Lg('대전장', 'SPARRING ARENA'), tip: Lg('연습 봇 3명 · 전투', '3 sparring bots · combat') },
  ...TR_EXTRA_STATIONS(),
];
function trStationAt(x, y) { for (const s of TR_STATIONS()) if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s; return null; }

// ---------- 지형 ----------
function trRoundRect(x0, y0, x1, y1, r) {
  const pts = [], arc = (cx, cy, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); } };
  arc(x1 - r, y0 + r, -Math.PI / 2); arc(x1 - r, y1 - r, 0); arc(x0 + r, y1 - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI);
  pts.push({ x: pts[0].x, y: pts[0].y });
  return pts;
}
function genTrainingLayout() {
  newWorldState();
  world.special = 'training';
  const C = WORLD / 3, biomes = ['forest', 'plains', 'forest', 'plains', 'military', 'plains', 'desert', 'plains', 'farm'];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const biome = biomes[j * 3 + i], center = biome === 'military';
    world.regions.push({ biome, bi: BIOME_KEYS.indexOf(biome), nk: center ? '훈련 기지' : '외곽 들판', ne: center ? 'Training Base' : 'Outskirts', get name() { return Lg(this.nk, this.ne); },
      cx: center ? TR_C : (i + 0.5) * C, cy: center ? TR_C : (j + 0.5) * C, i, j, scale: center ? 0.62 : 1, edge: -1 });
  }
  computeBiomes();
  world.river = { pts: [], segs: [], horiz: true };
  // 도로: 기지 십자로 + 주행 코스
  addRoad([{ x: TR_C, y: 4610 }, { x: TR_C, y: 5890 }], 150, 'highway');
  addRoad([{ x: 3780, y: 4700 }, { x: 5300, y: 4700 }], 130, 'street');
  addRoad(trRoundRect(3450, 6050, 5650, 6900, 260), 150, 'highway');
  world.ramps.push({ x: 4000, y: 6050, a: Math.PI, len: 90, wid: 110 }, { x: 5050, y: 6050, a: 0, len: 90, wid: 110 }, { x: 4500, y: 6900, a: 0, len: 90, wid: 110 });
  // 사격장: 옆벽과 뒤쪽 방호벽
  addObstacle(makeWall(3975, 2960, 18, 1190, 'concrete'));
  addObstacle(makeWall(5007, 2960, 18, 1190, 'concrete'));
  addObstacle(makeWall(3975, 2942, 1050, 22, 'mwall'));
  for (let k = 0; k < 4; k++) addObstacle(makeWall(4180 + k * 200, 4168, 40, 20, 'sandbag'));
  // 투척 훈련장
  addObstacle(makeWall(5900, 4250, 22, 300, 'concrete'));
  addObstacle(makeWall(5480, 4520, 160, 26, 'sandbag'));
  buildBuilding('shed', 6060, 4020, 0);
  // 감시탑 · 점프대
  addTower(3250, 4300);
  world.pads.push({ x: 3350, y: 4700, a: -Math.PI / 2, d: 1150, tx: 3350, ty: 3550 });
  world.pads.push({ x: 3620, y: 4430, a: Math.PI, d: 1100, tx: 2520, ty: 4430 });
  // 미사일 사일로 (훈련장에서는 탄약 없이 · 짧은 재장전)
  for (const [sx, sy] of [[2900, 5300], [5900, 4500], [3000, 3300], [6000, 5600]]) if (addMissileSilo(sx, sy)) break;
  // 실내 전투
  buildBuilding('house', 3200, 5200, 0);
  addObstacle(makeWall(3300, 5600, 120, 26, 'sandbag'));
  addObstacle(makeWall(3680, 5560, 26, 110, 'sandbag'));
  // 대전장: 네 벽(가운데 입구) + 엄폐물
  const A0 = { x: 5350, y: 2800, x1: 6400, y1: 3700 }, gap = 140, mx = (A0.x + A0.x1) / 2, my = (A0.y + A0.y1) / 2;
  addObstacle(makeWall(A0.x, A0.y, mx - gap / 2 - A0.x, 20, 'mwall')); addObstacle(makeWall(mx + gap / 2, A0.y, A0.x1 - mx - gap / 2, 20, 'mwall'));
  addObstacle(makeWall(A0.x, A0.y1, mx - gap / 2 - A0.x, 20, 'mwall')); addObstacle(makeWall(mx + gap / 2, A0.y1, A0.x1 - mx - gap / 2 + 20, 20, 'mwall'));
  addObstacle(makeWall(A0.x, A0.y, 20, my - gap / 2 - A0.y, 'mwall')); addObstacle(makeWall(A0.x, my + gap / 2, 20, A0.y1 - my - gap / 2, 'mwall'));
  addObstacle(makeWall(A0.x1, A0.y, 20, my - gap / 2 - A0.y, 'mwall')); addObstacle(makeWall(A0.x1, my + gap / 2, 20, A0.y1 - my - gap / 2, 'mwall'));
  addObstacle(makeWall(5690, 3190, 170, 20, 'concrete')); addObstacle(makeWall(5980, 3290, 20, 170, 'concrete'));
  addObstacle(makeWall(5800, 2960, 150, 26, 'sandbag')); addObstacle(makeWall(5760, 3520, 150, 26, 'sandbag'));
  addObstacle(makeRock(6150, 3050, 40)); addObstacle(makeRock(5560, 3330, 36));
  // 무기고 뒤 담장
  addObstacle(makeWall(3990, 4250, 1020, 16, 'fence'));
  // 보트 연습장 호수
  world.lakes.push({ x: 6750, y: 6650, R: 620, p1: 0.7, p2: 2.1, frozen: false });
  trLayoutExtra();
  // 바깥 들판: 나무와 덤불 (훈련 구역·길은 비움)
  for (let i = 0, n = 0; i < 2400 && n < 190; i++) {
    const x = rand(250, WORLD - 250), y = rand(250, WORLD - 250);
    if (dist(x, y, TR_C, TR_C) < 2350 || trKeepClear(x, y) || !circleFree(x, y, 18, 40)) continue;
    addObstacle(makeTree(x, y, biomeAt(x, y) === 'forest' ? pick(['oak', 'pine']) : 'oak')); n++;
  }
  for (let i = 0, n = 0; i < 800 && n < 60; i++) { const x = rand(250, WORLD - 250), y = rand(250, WORLD - 250); if (dist(x, y, TR_C, TR_C) < 2300 || trKeepClear(x, y)) continue; if (tryBush(x, y, 0)) n++; }
  genCaches();
}

// ---------- 훈련장 상태 ----------
function trLoot(x, y, item) {
  const L = { id: LID++, x, y, vx: 0, vy: 0, item, age: 0, phase: Math.random() * TAU, settle: false };
  loots.push(L); return L;
}
function trArmoryItems() {
  const rows = [GUN_KEYS.map(id => ({ kind: 'gun', id, mag: GUNS[id].mag }))];
  rows.push([...THROW_KEYS.map(id => ({ kind: 'throw', id, n: 2 })), ...HEAL_KEYS.map(id => ({ kind: 'heal', id, n: 2 })), ...Object.keys(MELEE).filter(k => k !== 'fists').map(id => ({ kind: 'melee', id }))]);
  rows.push([...['helmet', 'vest', 'pack'].map(id => ({ kind: 'gear', id, lv: 3 })), { kind: 'gear', id: 'nvg', lv: 1 }, ...[2, 4, 8].map(lv => ({ kind: 'scope', lv })), ...GADGET_KEYS.map(id => ({ kind: 'gadget', id, n: GADGETS[id].charges }))]);
  return rows;
}
function trMakeDummy(x, y, kind, o) {
  const e = makeEntity(Lg('표적', 'Target'), true);
  e.ai = null; e.state = 'ground'; e.x = x; e.y = y; e.angle = Math.PI / 2; e.noDrop = true;
  e.hp = TR_DUMMY_HP;
  e.dummy = Object.assign({ kind, x0: x, y0: y, downT: 0, upT: 0, t: rand(0, 3), lastHitT: -99 }, o || {});
  if (e.dummy.armor) { e.inv.helmet = 3; e.inv.vest = 3; }
  entities.push(e);
  return e;
}
function trPlaceMine(type, x, y) {
  mines.push({ type, x, y, owner: TRAIN.range, armT: 0, trig: -1, known: new Set(), rot: rand(0, TAU), t: rand(0, 5), training: true });
}
function trSpawnVehicle(s) { const v = makeVehicle(s.type, s.x, s.y, s.a); vehicles.push(v); s.v = v; s.idleT = 0; }

function trainingPopulate() {
  TRAIN = game.training = {
    botMode: 2, bots: [], slots: [], vehSlots: [], mineSlots: [], obsSlots: [], range: makeEntity(Lg('훈련 교관', 'Range Officer'), true),
    log: [], total: 0, shots0: 0, deaths: 0, refillT: 0, scanT: 0, station: null, hintShown: {}, lastHitT: -99, best: 0, lastTtk: null, wpnTtk: {},
  };
  TRAIN.range.alive = false; TRAIN.range.ai = null; TRAIN.range.state = 'ground';
  // 무기고
  trArmoryItems().forEach((row, j) => {
    const gap = Math.min(64, 960 / row.length), x0 = TR_C - (row.length - 1) * gap / 2;
    row.forEach((it, i) => TRAIN.slots.push({ x: x0 + i * gap, y: 4330 + j * 95, item: it, L: null, t: 0 }));
  });
  for (const s of TRAIN.slots) s.L = trLoot(s.x, s.y, Object.assign({}, s.item));
  // 사격장 표적
  [[4100, 150], [4300, 300], [4500, 500, true], [4700, 800], [4900, 1100]].forEach(([x, d, armor]) => trMakeDummy(x, 4150 - d, 'static', { dist: d, armor }));
  trMakeDummy(4100, 3750, 'rail', { x0: 4060, x1: 4940, spd: 130, dist: 400 });
  trMakeDummy(4900, 3500, 'rail', { x0: 4060, x1: 4940, spd: -240, dist: 650 });
  trMakeDummy(4220, 3900, 'popup', { dist: 250 });
  trMakeDummy(4780, 3900, 'popup', { dist: 250 });
  // 투척 훈련장
  for (const [x, y] of [[5560, 4250], [5620, 4660], [6000, 4330], [6000, 4480], [6150, 4110], [5740, 4800], [5850, 4840], [5800, 4730]]) trMakeDummy(x, y, 'static');
  // 실내 전투
  for (const [x, y] of [[3280, 5280], [3515, 5275], [3380, 5440]]) trMakeDummy(x, y, 'static', { armor: true });
  // 지뢰밭
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) TRAIN.mineSlots.push({ type: 'mine', x: 5520 + i * 200 + rand(-40, 40), y: 5320 + j * 200 + rand(-40, 40), t: 0 });
  trPopulateExtra();
  for (const s of TRAIN.mineSlots) trPlaceMine(s.type, s.x, s.y);
  // 차량
  ['moto', 'buggy', 'jeep', 'sports', 'apc', 'mgtruck', 'misl', 'moto'].forEach((type, i) => TRAIN.vehSlots.push({ type, x: 3880 + i * 180, y: 6250, a: -Math.PI / 2 }));
  [['jetski', 6500, 6520], ['speedboat', 6760, 6440], ['gunboat', 6920, 6760], ['hover', 6050, 6650]].forEach(([type, x, y]) => TRAIN.vehSlots.push({ type, x, y, a: 0 }));
  for (const s of TRAIN.vehSlots) trSpawnVehicle(s);
  // 다시 생기는 장애물 (폭발 드럼통, 상자)
  const respawnable = [[makeBarrel, 5440, 4430], [makeBarrel, 5700, 4090], [makeBarrel, 6220, 4700], [x => makeCrate(x[0], x[1], false), 5600, 3000], [x => makeCrate(x[0], x[1], false), 6120, 3480]];
  for (const [mk, x, y] of respawnable) {
    const make = mk === makeBarrel ? () => makeBarrel(x, y) : () => makeCrate(x, y, false);
    TRAIN.obsSlots.push({ make, o: addObstacle(make()), t: 0 });
  }
}
function trGiveKit(p) {
  const inv = p.inv;
  inv.guns[0] = { id: 'm416', mag: GUNS.m416.mag, reloadT: 0, reloadMax: 1 };
  inv.guns[1] = { id: 'm870', mag: GUNS.m870.mag, reloadT: 0, reloadMax: 1 };
  inv.helmet = 2; inv.vest = 2; inv.pack = 3;
  inv.scopes = [1, 2, 4]; inv.scope = 2;
  for (const k of HEAL_KEYS) inv[k] = capOf(p, k);
  for (const k of ['frag', 'smoke', 'flash']) inv[k] = capOf(p, k);
  for (const k of AMMO_KEYS) inv.ammo[k] = capOf(p, k);
  inv.gadget = { id: 'tracker', n: GADGETS.tracker.charges };
  p.slot = 0; p.throwType = 'frag';
}
function startTraining() {
  blurActive();
  const nm = $('nameInput').value.trim().slice(0, 12);
  settings.name = nm || 'Player'; Store.set('name', settings.name);
  Sfx.init(); Sfx.stopLoops(); Sfx.setEnabled(true);
  for (const id of ['menu', 'result', 'pause', 'setup']) showScreen(id, false);
  $('spectateBar').classList.remove('show');
  game.paused = true;
  withLoading(Lg('훈련장을 준비하는 중…', 'Preparing the training grounds…'), () => {
    resetState();
    game.demo = false; game.autopilot = false;
    MUT = {};
    game.match = { seed: TR_SEED, special: 'training', muts: [], code: Lg('훈련장', 'TRAINING') };
    game.lastCode = '';
    withSeed(TR_SEED, genTrainingLayout);
    buildNav();
    buildWorldAssets();
    player = makeEntity(settings.name, false);
    player.outfit = '#4cc9f0'; player.skin = '#f6d1a8';
    entities.push(player);
    zone = { x: TR_C, y: TR_C, r: WORLD * 2, nx: TR_C, ny: TR_C, nr: WORLD * 2, ox: TR_C, oy: TR_C, or: WORLD * 2, phase: PHASES.length, state: 'done', t: Infinity, total: 1, dps: 0 };
    withSeed(TR_SEED + 1, trainingPopulate);
    player.state = 'ground'; player.x = TR_SPAWN.x; player.y = TR_SPAWN.y; player.angle = -Math.PI / 2;
    trGiveKit(player);
    game.cheat = settings.cheatOn && settings.cheatUnlocked ? CHEAT : null;
    cam.x = player.x; cam.y = player.y; cam.scale = Math.min(W, H) / 1250;
    prebakeTiles(cam.x, cam.y, 0, 6);
    canvas.classList.add('play');
    Sfx.play('ui');
    announce(Lg('훈련장 — 무한 보급 · 바로 부활', 'Training — unlimited supplies · instant respawn'), '#ffcf5c', 4.5);
    schedule(5, () => { if (game.training) announce(Lg('M 지도에서 구역 확인', 'Map (M) shows each station'), '#9fe7ff', 4); });
    lastFrame = performance.now();
  });
}

// ---------- 표적 (데미지 + 무기별 TTK 리포트) ----------
function trWeaponLabel(src, label) {
  if (label) return label;
  if (!src) return Lg('기타', 'Other');
  if (src.vehicle) { const D = VEHICLES[src.vehicle.type]; if (D.gun || D.wpn) return D.name; }
  const g = curGun(src);
  if (g) return GUNS[g.id].name;
  return src.slot === 2 ? MELEE[src.inv.melee].name : Lg('특수/투척', 'Ordnance');
}
function trDummyHit(t, dmg, src, label) {
  const D = t.dummy;
  D.lastHitT = game.time; t.hpShowT = 3;
  if (src === player) {
    const wpn = trWeaponLabel(src, label);
    if (t.hp + dmg >= 99.5 || !D.engageT || game.time - (D.prevHitT || 0) > 2.5) { D.engageT = game.time; D.engageShots = 1; }
    else D.engageShots = (D.engageShots || 0) + 1;
    D.prevHitT = game.time; D.engageWpn = wpn;
    TRAIN.log.push({ t: game.time, d: dmg }); TRAIN.total += dmg; TRAIN.lastHitT = game.time; TRAIN.lastDmg = dmg;
    TRAIN.lastDist = Math.round(dist(src.x, src.y, t.x, t.y));
  }
}
function trDummyDown(t, src, label) {
  const D = t.dummy;
  t.hp = 0; t.state = 'down'; D.downT = 2.4;
  if (src === player) {
    hud.killmark = 0.3; Sfx.play('target'); TRAIN.downs = (TRAIN.downs || 0) + 1;
    const wpn = D.engageWpn || trWeaponLabel(src, label);
    const ttk = Math.max(0.01, game.time - (D.engageT || game.time));
    TRAIN.wpnTtk = TRAIN.wpnTtk || {};
    TRAIN.wpnTtk[wpn] = Math.min(TRAIN.wpnTtk[wpn] != null ? TRAIN.wpnTtk[wpn] : 999, ttk);
    TRAIN.lastTtk = { wpn, ttk, shots: D.engageShots || 1, armor: !!D.armor };
  }
  D.engageT = 0; D.engageShots = 0; D.engageWpn = '';
  if (TRAIN.chal) trChalDown(t);
  t.tracks = null;
}
function trUpdateDummies(dt) {
  for (const e of entities) {
    const D = e.dummy; if (!D) continue;
    D.t += dt; e.hitFlash -= dt; e.hpShowT -= dt; e.flashT -= dt; e.revealT -= dt;
    if (TRAIN.chal && D.range) {
      // 사격 도전: 정해진 때만 올라옴, 시간이 지나면 다시 숨음
      if (e.state === 'ground') { D.upT -= dt; if (D.upT <= 0) { e.state = 'down'; D.downT = 99; } }
    } else if (e.state === 'down') {
      D.downT -= dt;
      if (D.downT <= 0) { e.state = 'ground'; e.hp = TR_DUMMY_HP; D.upT = rand(1.3, 2.2); Sfx.play('ui', e.x, e.y, 0.45, 650); }
    } else if (D.kind === 'popup') {
      // 잠깐 올라왔다가 다시 숨음
      D.upT -= dt;
      if (D.upT <= 0) { e.state = 'down'; D.downT = rand(1.4, 3); }
    }
    if (D.kind !== 'rail') { e.x = D.x0; e.y = D.y0; } else e.y = D.y0;
    if (D.kind === 'rail' && e.state === 'ground') {
      e.x += D.spd * dt; e.vx = D.spd; e.vy = 0;
      if (e.x > D.x1) { e.x = D.x1; D.spd = -Math.abs(D.spd); } else if (e.x < D.x0) { e.x = D.x0; D.spd = Math.abs(D.spd); }
      e.angle = D.spd > 0 ? 0 : Math.PI;
    } else { e.vx = 0; e.vy = 0; }
    // 맞지 않으면 빨리 회복 (다음 연습을 위해)
    if (e.state === 'ground' && e.hp < TR_DUMMY_HP && game.time - D.lastHitT > 2.5) e.hp = Math.min(TR_DUMMY_HP, e.hp + 60 * dt);
    e.speedNow = Math.abs(e.vx);
  }
}

// ---------- 연습 봇 ----------
function trSetBotMode(m) {
  TRAIN.botMode = (m + 3) % 3;
  if (TRAIN.botMode === 0) {
    for (const b of TRAIN.bots) { if (b === player) continue; b.alive = false; const i = entities.indexOf(b); if (i >= 0) entities.splice(i, 1); }
    TRAIN.bots = [];
  } else {
    while (TRAIN.bots.filter(b => b.alive).length < 3) trSpawnBot();
    for (const b of TRAIN.bots) if (b.ai) b.ai.passive = TRAIN.botMode === 1;
  }
  const names = [Lg('끔', 'off'), Lg('움직이기 (공격 안 함)', 'moving (no shooting)'), Lg('전투', 'fighting')];
  toast(Lg('연습 봇: ', 'Sparring bots: ') + names[TRAIN.botMode], TRAIN.botMode === 2 ? '#ff8d8d' : '#9fe7ff');
  Sfx.play('ui');
}
function trSpawnBot() {
  const names = shuffle(botNames());
  const b = makeEntity(names[0] + '_' + randi(1, 99), true);
  const sp = TR_BOT_SPOTS[randi(0, TR_BOT_SPOTS.length - 1)];
  b.state = 'ground'; b.x = sp[0] + rand(-30, 30); b.y = sp[1] + rand(-30, 30); resolveEntity(b);
  b.noDrop = true; b.trBot = true;
  const G = pick(['m416', 'ak47', 'mp5', 'm870', 'scar'].filter(id => GUNS[id]));
  b.inv.guns[0] = { id: G, mag: GUNS[G].mag, reloadT: 0, reloadMax: 1 };
  b.inv.ammo[GUNS[G].ammo] = capOf(b, GUNS[G].ammo);
  b.inv.helmet = 1; b.inv.vest = 2; b.inv.bandage = 3; b.inv.frag = 1; b.inv.flash = 1; b.slot = 0;
  b.ai.leash = TR_ARENA; b.ai.passive = TRAIN.botMode === 1;
  b.invulnT = game.time + 1.5;
  entities.push(b); TRAIN.bots.push(b);
  for (let i = 0; i < 10; i++) spawnP({ kind: 'smoke', x: b.x, y: b.y, vx: rand(-60, 60), vy: rand(-60, 60), drag: 2, life: 0.7, size: 10, size2: 30, alpha: 0.4, color: 'dust', layer: 1 });
  return b;
}
function trUpdateBots(dt) {
  if (!TRAIN.botMode) return;
  // 연습 봇은 항상 전투 모드로 3명 (쓰러지면 3.5초 뒤 다시 나옴)
  if (TRAIN.bots.length < 3 && player && player.alive && player.state === 'ground') trSpawnBot();
  for (let i = TRAIN.bots.length - 1; i >= 0; i--) {
    const b = TRAIN.bots[i];
    if (b.alive) { const g = b.inv.guns[0]; if (g) b.inv.ammo[GUNS[g.id].ammo] = capOf(b, GUNS[g.id].ammo); continue; }
    b.trDeadT = (b.trDeadT || 0) + dt;
    if (b.trDeadT > 3.5) { TRAIN.bots.splice(i, 1); const j = entities.indexOf(b); if (j >= 0) entities.splice(j, 1); trSpawnBot(); }
  }
}

// ---------- 무한 보급 · 재배치 ----------
function trRefill(p, dt) {
  TRAIN.refillT -= dt;
  if (TRAIN.refillT > 0) return;
  TRAIN.refillT = 0.6;
  for (const c of world.caches) if (c.opened && game.time - c.openT > 15) c.opened = false;   // 수색 지점 다시 채움
  const inv = p.inv;
  for (const k of AMMO_KEYS) inv.ammo[k] = capOf(p, k);
  if (!p.heal) for (const k of HEAL_KEYS) if (inv[k] > 0 || TRAIN['had_' + k]) { TRAIN['had_' + k] = true; inv[k] = capOf(p, k); }
  if (!p.cook) for (const k of THROW_KEYS) { if (inv[k] > 0) TRAIN['had_' + k] = true; if (TRAIN['had_' + k]) inv[k] = capOf(p, k); }
  if (inv.gadget && GADGETS[inv.gadget.id]) { const mx = Math.max(GADGETS[inv.gadget.id].charges, 3); if (inv.gadget.n < mx && !game.drone) inv.gadget.n = mx; }
}
function trUpdateSlots(dt) {
  TRAIN.scanT += dt;
  if (TRAIN.scanT < 0.5) return;
  TRAIN.scanT = 0;
  const have = new Set(loots);
  for (const s of TRAIN.slots) {
    if (s.L && have.has(s.L) && dist2(s.L.x, s.L.y, s.x, s.y) < 40 * 40) continue;
    s.t += 0.5;
    if (s.t >= 1.5) { s.t = 0; s.L = trLoot(s.x, s.y, Object.assign({}, s.item)); sparkFx(s.x, s.y, 0, -1, 4, '#ffcf5c'); }
  }
  // 바닥에 버린 물건이 쌓이지 않게 (무기고 밖, 오래된 것)
  if (loots.length > 160) { const keep = new Set(TRAIN.slots.map(s => s.L)); for (let i = loots.length - 1; i >= 0 && loots.length > 140; i--) if (!keep.has(loots[i]) && loots[i].age > 20) loots.splice(i, 1); }
  for (const s of TRAIN.vehSlots) {
    const v = s.v;
    const away = v && !v.dead && !v.driver && dist(v.x, v.y, s.x, s.y) > 200;
    if (v && !v.dead && !away) { s.idleT = 0; continue; }
    if (v && !v.dead && v.driver) { s.idleT = 0; continue; }
    s.idleT += 0.5;
    if (s.idleT > (v && v.dead ? 4 : 25)) {
      if (v) { const i = vehicles.indexOf(v); if (i >= 0 && !v.driver) vehicles.splice(i, 1); }
      if (!vehicles.some(o => !o.dead && dist(o.x, o.y, s.x, s.y) < 90) && !entities.some(e => e.alive && dist(e.x, e.y, s.x, s.y) < 70)) trSpawnVehicle(s);
    }
  }
  for (const s of TRAIN.mineSlots) {
    if (mines.some(m => m.training && dist2(m.x, m.y, s.x, s.y) < 10)) { s.t = 0; continue; }
    s.t += 0.5;
    if (s.t > 8 && !entities.some(e => e.alive && dist(e.x, e.y, s.x, s.y) < 160)) { s.t = 0; trPlaceMine(s.type, s.x, s.y); }
  }
  for (const s of TRAIN.obsSlots) {
    if (!s.o.dead) { s.t = 0; continue; }
    s.t += 0.5;
    if (s.t < 8) continue;
    const o = s.make();
    if (!circleBlocked(o.shape === 'circle' ? o.x : o.x + o.w / 2, o.shape === 'circle' ? o.y : o.y + o.h / 2, 30) && !entities.some(e => e.alive && dist(e.x, e.y, o.x, o.y) < 90)) { s.o = addObstacle(o); s.t = 0; }
  }
}
function trResetAll() {
  for (const e of entities) if (e.dummy) { e.state = e.dummy.kind === 'popup' ? 'down' : 'ground'; e.hp = TR_DUMMY_HP; e.x = e.dummy.x0; e.y = e.dummy.y0; e.dummy.downT = 0; e.dummy.upT = 0; e.dummy.engageT = 0; e.dummy.engageShots = 0; e.tracks = null; }
  for (const s of TRAIN.vehSlots) { if (s.v && !s.v.driver) { const i = vehicles.indexOf(s.v); if (i >= 0) vehicles.splice(i, 1); trSpawnVehicle(s); } }
  mines = mines.filter(m => !m.training);
  for (const s of TRAIN.mineSlots) trPlaceMine(s.type, s.x, s.y);
  TRAIN.log.length = 0; TRAIN.total = 0; TRAIN.downs = 0; TRAIN.best = 0; TRAIN.lastTtk = null; TRAIN.wpnTtk = {};
  trExtraReset();
  toast(Lg('표적 · 차량 · 지뢰를 처음 상태로 되돌렸습니다', 'Targets, vehicles and mines reset'), '#9fe7ff'); Sfx.play('ui');
}
function trToSpawn(p) {
  if (p.vehicle) exitVehicle(p);
  if (p.elev) descendTower(p);
  // 시작 지점이 차·사람·물건에 막혀 있으면 바로 옆 빈자리 (겹쳐 끼이지 않게)
  let sx = TR_SPAWN.x, sy = TR_SPAWN.y;
  const busy = (x, y) => circleBlocked(x, y, PR + 4) || vehicles.some(v => !v.dead && pointInVehicle(v, x, y, PR + 6)) || entities.some(o => o !== p && o.alive && o.state === 'ground' && dist2(o.x, o.y, x, y) < (PR * 2 + 4) ** 2);
  if (busy(sx, sy)) outer: for (let r = 40; r <= 320; r += 40) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = TR_SPAWN.x + Math.cos(a) * r, y = TR_SPAWN.y + Math.sin(a) * r; if (!busy(x, y) && !inWater(x, y)) { sx = x; sy = y; break outer; } }
  p.x = sx; p.y = sy; p.vx = p.vy = p.kx = p.ky = 0; p.state = 'ground'; p.z = 0; p.jump = null; p.hop = null; p.dive = null; p.rag = null;
  if (TRAIN) TRAIN.run = null;
  if (p.uplink) uplinkEnd(p.uplink);
  shake(3); Sfx.play('ui');
}
// J: 새 캐릭터로 다시 시작 (장비·상태를 처음처럼, 쓰러짐 횟수는 그대로)
function trNewCharacter(p) {
  if (!TRAIN || !p) return;
  if (p.vehicle) exitVehicle(p, true);
  if (p.elev) { if (p.elev.occupant === p) p.elev.occupant = null; p.elev = null; }
  if (game.drone) endDrone();
  const f = makeEntity(p.name, false);
  p.inv = f.inv; if (f.skin) p.skin = f.skin;
  trGiveKit(p);
  p.alive = true; p.cook = null; p.heal = null; p.lock = null; p.tracks = null; p.cloakT = 0; p.blindT = 0; p.bleed = null; hud.flashT = 0;
  p.hp = 100; p.boost = 0; p.stamLv = 1; p.stam = STAM.caps[0]; p.exhausted = false; p.reloadT = 0; p.fireCd = 0;
  trToSpawn(p);
  p.invulnT = game.time + 1.5;
  announce(Lg('새 캐릭터로 다시 시작', 'Fresh start — new character'), '#9fe7ff', 2);
}
function trainingRespawn(p, src, label) {
  TRAIN.deaths++;
  if (p.vehicle) exitVehicle(p, true);
  if (p.elev) { if (p.elev.occupant === p) p.elev.occupant = null; p.elev = null; }
  if (p.cook) { p.cook = null; }
  if (game.drone) endDrone();
  p.heal = null; p.lock = null; p.tracks = null; p.cloakT = 0; p.blindT = 0; hud.flashT = 0;
  bloodFx(p.x, p.y, 0, 0, 14);
  addDecal('blood', p.x, p.y, rand(24, 32));
  p.hp = 100; p.boost = 0; p.stamLv = 1; p.stam = STAM.caps[0]; p.exhausted = false;
  trToSpawn(p);
  p.invulnT = game.time + 2;
  hud.dmgFlash = 1;
  const by = src && src !== p && src.name ? src.name : null;
  announce(Lg(`쓰러졌습니다${by ? ' — ' + by : ''}${label ? ' · ' + label : ''}  ·  시작 지점에서 다시 시작`, `Down${by ? ' — ' + by : ''}${label ? ' · ' + label : ''}  ·  back at spawn`), '#ff8d8d', 3);
  Sfx.play('hurt');
}
function trainingUpdate(dt) {
  const p = player;
  trUpdateDummies(dt);
  trUpdateBots(dt);
  trUpdateSlots(dt);
  if (p) trExtraUpdate(dt);
  if (p && p.alive) {
    trRefill(p, dt);
    if (p.state === 'ground') {
      const s = trStationAt(p.x, p.y);
      if (s !== TRAIN.station) {
        TRAIN.station = s;
        if (s) { hud.town = s.name; hud.townSub = '— ' + s.tip + ' —'; hud.townT = TRAIN.hintShown[s.id] ? 2.2 : 3.6; TRAIN.hintShown[s.id] = true; }
      }
    }
  }
  // 3초 DPS
  const cut = game.time - 3;
  while (TRAIN.log.length && TRAIN.log[0].t < cut) TRAIN.log.shift();
  const dps = TRAIN.log.reduce((a, l) => a + l.d, 0) / 3;
  TRAIN.dps = dps; if (dps > TRAIN.best) TRAIN.best = dps;
}
function trainingKey(code) {
  if (!TRAIN) return false;
  if (code === 'KeyN') { trResetAll(); return true; }
  if (code === 'KeyK') { trToSpawn(player); return true; }
  if (code === 'KeyJ') { trNewCharacter(player); return true; }
  return false;
}
function aiLeashPoint(e, L) {
  const ai = e.ai;
  if (!ai.pw || dist(e.x, e.y, ai.pw.x, ai.pw.y) < 40 || (ai.pwT || 0) < game.time) { ai.pw = randInCircle(L.x, L.y, L.r * 0.9); ai.pwT = game.time + rand(2.5, 5); }
  return ai.pw;
}
// 연습 봇: 공격하지 않고 대전장 안을 돌아다님
function aiPassiveMove(e, dt) {
  const ai = e.ai, L = ai.leash || { x: e.x, y: e.y, r: 200 };
  aiLeashPoint(e, L);
  aiSteer(e, ai.pw.x, ai.pw.y, dt);
  e.sprintIn = chance(0.002) ? !e.sprintIn : e.sprintIn;
  if (e.moveX || e.moveY) { const f = Math.atan2(e.moveY, e.moveX), d = angDiff(e.angle, f); e.angle += clamp(d, -ai.turn * dt, ai.turn * dt); }
}

// ---------- 그리기 ----------
function drawTrainingMarks() {
  if (!TRAIN) return;
  const sts = TR_STATIONS();
  ctx.save();
  ctx.lineWidth = 6; ctx.setLineDash([26, 16]);
  for (const s of sts) {
    if (s.x > view.x1 + 40 || s.x + s.w < view.x0 - 40 || s.y > view.y1 + 40 || s.y + s.h < view.y0 - 40) continue;
    ctx.strokeStyle = s.id === 'mines' ? 'rgba(255,90,70,0.55)' : 'rgba(255,214,90,0.42)';
    ctx.strokeRect(s.x, s.y, s.w, s.h);
  }
  ctx.setLineDash([]);
  for (const s of sts) {
    if (s.x > view.x1 + 40 || s.x + s.w < view.x0 - 40 || s.y > view.y1 + 40 || s.y + s.h < view.y0 - 40) continue;
    // 바닥에 칠한 스텐실 글씨
    ctx.save(); ctx.translate(s.x + 22, s.y + 46);
    ctx.font = `900 40px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = s.id === 'mines' ? 'rgba(255,110,90,0.5)' : 'rgba(255,224,130,0.38)';
    ctx.fillText(s.name, 0, 0);
    ctx.restore();
  }
  // 사격장 거리 표시와 사선
  if (TR_C > view.x0 - 600 && TR_C < view.x1 + 600) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(3995, 4146, 1010, 6);
    ctx.font = `900 22px ${FONT}`; ctx.textAlign = 'right';
    for (const d of [150, 250, 400, 500, 650, 800, 1100]) {
      const y = 4150 - d; if (y < view.y0 - 30 || y > view.y1 + 30) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(3995, y - 1, 1010, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillText(String(d), 3985 - 8 + 0, y + 8);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3; ctx.setLineDash([18, 22]);
    for (const x of [4200, 4400, 4600, 4800]) { ctx.beginPath(); ctx.moveTo(x, 2970); ctx.lineTo(x, 4146); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  drawTrainingExtra();
  // 시작 지점
  if (inView(TR_SPAWN.x, TR_SPAWN.y, 80)) {
    ctx.strokeStyle = 'rgba(76,201,240,0.6)'; ctx.lineWidth = 5; circle(ctx, TR_SPAWN.x, TR_SPAWN.y, 46); ctx.stroke();
    ctx.fillStyle = 'rgba(76,201,240,0.12)'; ctx.fill();
  }
  // 무기고 선반
  for (const s of TRAIN.slots) {
    if (!inView(s.x, s.y, 40)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; rrect(ctx, s.x - 26, s.y - 26, 52, 52, 4); ctx.fill();
    if (s.t > 0) { ctx.strokeStyle = 'rgba(255,207,92,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * s.t / 1.5); ctx.stroke(); }
  }
  ctx.restore();
}
function drawDummy(e, z) {
  const D = e.dummy, down = e.state === 'down', flash = e.hitFlash > 0;
  ctx.save(); lift(z);
  // 받침대 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, PR * 0.9, PR * 0.5, 0, 0, TAU); ctx.fill();
  if (down) {
    // 쓰러진 표적: 납작하게 누운 판
    ctx.fillStyle = '#6b5a44'; ctx.fillRect(e.x - 4, e.y - 2, 8, 6);
    ctx.fillStyle = 'rgba(200,190,170,0.65)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, PR * 0.95, PR * 0.32, 0, 0, TAU); ctx.fill();
    ctx.restore(); return;
  }
  ctx.fillStyle = '#6b5a44'; ctx.fillRect(e.x - 3, e.y - 4, 6, 10);
  ctx.restore();
  ctx.save(); lift(z + LEG_H);
  const r = PR * 1.02;
  const rings = flash ? ['#ffffff', '#ffffff', '#ffffff'] : ['#f2ece0', '#d8423a', '#f2ece0'];
  ctx.fillStyle = D.armor ? '#2f5d8a' : '#5b4a36'; circle(ctx, e.x, e.y, r + 3); ctx.fill();
  ctx.fillStyle = rings[0]; circle(ctx, e.x, e.y, r); ctx.fill();
  ctx.fillStyle = rings[1]; circle(ctx, e.x, e.y, r * 0.66); ctx.fill();
  ctx.fillStyle = rings[2]; circle(ctx, e.x, e.y, r * 0.36); ctx.fill();
  ctx.fillStyle = flash ? '#fff' : '#d8423a'; circle(ctx, e.x, e.y, r * 0.14); ctx.fill();
  if (D.kind === 'rail') { ctx.strokeStyle = 'rgba(255,207,92,0.9)'; ctx.lineWidth = 2.5; drawChev(e.x, e.y, D.spd > 0 ? 0 : Math.PI, r + 9); }
  if (isBlind(e)) { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = game.time * 5 + k * 2.1; circle(ctx, e.x + Math.cos(a) * 12, e.y - r - 8 + Math.sin(a) * 4, 3); ctx.stroke(); } }
  ctx.restore();
}
function drawChev(x, y, a, d) {
  const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
  ctx.beginPath(); ctx.moveTo(cx - Math.cos(a - 0.6) * 7, cy - Math.sin(a - 0.6) * 7); ctx.lineTo(cx, cy); ctx.lineTo(cx - Math.cos(a + 0.6) * 7, cy - Math.sin(a + 0.6) * 7); ctx.stroke();
}
// 화면 왼쪽: 훈련장 안내와 피해 측정기
function drawTrainingHud() {
  if (!TRAIN || game.fullmap) return;
  const x = 12, w = 238;
  const keyRow = (k, label, val, vcol) => {
    ctx.font = `800 11px ${FONT}`; const kw = Math.max(20, ctx.measureText(k).width + 12);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(ctx, x + 10, y - 9, kw, 18, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 10, y + 7, kw, 2);
    txt(k, x + 10 + kw / 2, y, 11, '#fff', 'center', 800);
    txt(label, x + 18 + kw, y, 12, '#c9d1dc', 'left', 700);
    if (val) txt(val, x + w - 10, y, 12, vcol || '#ffcf5c', 'right', 900);
    y += 23;
  };
  const dpsOn = game.time - TRAIN.lastHitT < 8, hasTtk = dpsOn && !!TRAIN.lastTtk;
  const h = 34 + 23 * 4 + 18 + (dpsOn ? (hasTtk ? 92 : 74) : 0);
  let y = Math.max(92, Math.min(Math.round(clamp(H * 0.25, 140, 220)), H - 148 - h - 58));
  panel(x, y, w, h, 10, 0.58);
  if (!game.ulCam && !game.drone) drawTrainingTopHud(x, y + h + 8, w);
  ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x, y + 10, 3, 16);
  txt(Lg('훈련장', 'TRAINING'), x + 12, y + 18, 13, '#ffffff', 'left', 900);
  txt(Lg(`쓰러짐 ${TRAIN.deaths}`, `Downs ${TRAIN.deaths}`), x + w - 10, y + 18, 11, '#8b95a7', 'right', 800);
  y += 44;
  keyRow('N', Lg('표적·차량 되돌리기', 'Reset targets & cars'));
  keyRow('K', Lg('시작 지점으로', 'Back to spawn'));
  keyRow('J', Lg('새 캐릭터로 다시 시작', 'Respawn fresh'));
  keyRow('M', Lg('훈련 구역 지도', 'Station map'));
  txt(Lg('탄약·보급 무한 · 기록에 남지 않음', 'Unlimited supplies · not recorded'), x + 12, y - 2, 10.5, '#7d8796', 'left', 700);
  y += 14;
  if (dpsOn) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 10, y, w - 20, 1);
    y += 16;
    const cell = (lbl, v, cx, col) => { txt(lbl, cx, y, 10, '#8b95a7', 'left', 800); txt(v, cx, y + 20, 18, col, 'left', 900); };
    cell(Lg('마지막', 'LAST'), String(Math.round(TRAIN.lastDmg || 0)), x + 12, '#ffffff');
    cell('DPS', String(Math.round(TRAIN.dps || 0)), x + 72, '#ffcf5c');
    cell(Lg('최고', 'BEST'), String(Math.round(TRAIN.best || 0)), x + 132, '#9fe7ff');
    cell(Lg('거리', 'DIST'), String(TRAIN.lastDist || 0), x + 186, '#c9d1dc');
    y += 40;
    txt(Lg(`누적 피해 ${Math.round(TRAIN.total)} · 쓰러뜨린 표적 ${TRAIN.downs || 0}`, `Total ${Math.round(TRAIN.total)} · targets down ${TRAIN.downs || 0}`), x + 12, y, 10.5, '#7d8796', 'left', 700);
    if (TRAIN.lastTtk) {
      const k0 = TRAIN.lastTtk, bst = TRAIN.wpnTtk && TRAIN.wpnTtk[k0.wpn];
      y += 18;
      txt(Lg(`TTK ${k0.ttk.toFixed(2)}s · ${k0.shots}발 (${k0.wpn}${bst != null ? ' 최고 ' + bst.toFixed(2) + 's' : ''})`, `TTK ${k0.ttk.toFixed(2)}s · ${k0.shots} hits (${k0.wpn}${bst != null ? ' best ' + bst.toFixed(2) + 's' : ''})`), x + 12, y, 10.5, '#7dff8a', 'left', 800);
    }
  }
}
function drawTrainingStatus(x, y, w) {
  panel(x, y, w, 52, 10, 0.6);
  txt(Lg('훈련장', 'TRAINING'), x + 12, y + 16, 11, '#8b95a7', 'left', 800);
  txt(trStationAt(player.x, player.y) ? trStationAt(player.x, player.y).name : Lg('자유 이동', 'Free roam'), x + 12, y + 35, 15, '#ffffff', 'left', 900);
  txt(Lg('처치', 'KILLS'), x + w - 12, y + 16, 11, '#8b95a7', 'right', 800);
  txt(String(player.kills), x + w - 12, y + 35, 18, '#ffcf5c', 'right', 900);
}
// 전체 지도에 훈련 구역 표시
function drawTrainingMap(toS, k) {
  if (!TRAIN) return;
  for (const s of TR_STATIONS()) {
    const [x0, y0] = toS(s.x, s.y);
    ctx.strokeStyle = s.id === 'mines' ? 'rgba(255,110,90,0.9)' : 'rgba(255,214,90,0.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.strokeRect(x0, y0, s.w * k, s.h * k); ctx.setLineDash([]);
    txt(s.name, x0 + s.w * k / 2, y0 + s.h * k / 2, clamp(k * 70, 10, 14), '#ffffff', 'center', 900, 3);
  }
  drawTrainingMapExtra(toS, k);
  const [sx, sy] = toS(TR_SPAWN.x, TR_SPAWN.y); ctx.fillStyle = '#4cc9f0'; circle(ctx, sx, sy, 4); ctx.fill();
}
