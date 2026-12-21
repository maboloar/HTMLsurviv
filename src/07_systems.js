// ================= 시스템 =================

// ---------- 파티클 / 데칼 ----------
const PART_POOL = [];
function pmax() { return GFX().part; }
function spawnP(p) {
  if (particles.length >= pmax()) return null;
  const o = PART_POOL.length ? PART_POOL.pop() : {};
  for (const k in o) if (o[k] !== undefined) o[k] = undefined;
  Object.assign(o, p);
  o.max = p.life;
  if (o.vx === undefined) o.vx = 0;
  if (o.vy === undefined) o.vy = 0;
  if (o.layer === undefined) o.layer = 0;
  if (o.rot === undefined) o.rot = 0;
  particles.push(o);
  return o;
}
function updateParticles(dt) {
  let w = 0;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { if (PART_POOL.length < 512) PART_POOL.push(p); continue; }
    if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.vz !== undefined) {
      p.vz -= 900 * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz = -p.vz * 0.3; p.vx *= 0.55; p.vy *= 0.55; if (Math.abs(p.vz) < 40) p.vz = 0; }
    }
    if (p.vr) p.rot += p.vr * dt;
    if (p.grav) p.vy += p.grav * dt;
    particles[w++] = p;
  }
  particles.length = w;
}
function addDecal(type, x, y, r) {
  decals.push({ type, x, y, r, rot: rand(0, TAU), v: randi(0, 2), t: game.time });
  while (decals.length > GFX().decals) decals.shift();
}
function spawnCasing(e, d) {
  if (!GFX().npcFx && !isPlayerView(e)) return;
  const a = e.angle, side = a + Math.PI / 2, sp = rand(80, 140);
  spawnP({ kind: 'casing', x: e.x + Math.cos(a) * (PR + 6), y: e.y + Math.sin(a) * (PR + 6),
    vx: Math.cos(side) * sp + rand(-20, 20), vy: Math.sin(side) * sp + rand(-20, 20), drag: 4.5, life: 2.4,
    rot: a, vr: rand(-16, 16), color: d.cls === 'shotgun' ? '#c0392b' : '#d9ad3c', size: d.cls === 'shotgun' ? 4 : 3, layer: 0 });
  // 내 탄피가 땅에 떨어지는 소리 (연사 총은 가끔만)
  if (isPlayerView(e) && !e.inWater && (!d.auto || Math.random() < 0.35)) schedule(rand(0.28, 0.4), () => Sfx.play('casing', null, null, d.cls === 'shotgun' ? 0.7 : 1));
}
// 발소리: 실내 바닥·도로·눈·모래·얼음·풀
function stepSound(e) {
  if (!isPlayerView(e) && dist2(e.x, e.y, cam.x, cam.y) > 1100 * 1100) return 'step';
  if (e.building) return 'stepWood';
  if (e.onIce) return 'stepIce';
  if (onRoad(e.x, e.y)) return 'stepHard';
  const b = biomeAt(e.x, e.y);
  return b === 'snow' ? 'stepSnow' : b === 'desert' ? 'stepSand' : b === 'city' || b === 'port' || b === 'military' ? 'stepHard' : 'step';
}
// 주변 소리: 해변 파도, 낮의 새·갈매기, 밤 귀뚜라미, 폭풍 천둥
function updateAmbience(dt, v) {
  const on = !game.demo && v && v.alive && v.state === 'ground' && !game.paused;
  const cd = on ? coastDist(v.x, v.y) : 9999;
  Sfx.setLoop('surf', on && cd < 900, { kind: 'wash', gain: on ? clamp(1 - cd / 900, 0, 1) * 0.07 : 0, cut: 700 });
  if (!on) return;
  game.ambT = (game.ambT || rand(3, 6)) - dt;
  if (game.ambT > 0) return;
  game.ambT = rand(2.5, 6);
  const a = rand(0, TAU), d = rand(250, 700), x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d, night = !!MUT.night;
  if (MUT.storm && Math.random() < 0.3) { Sfx.play('thunder', null, null, rand(0.4, 0.8)); return; }
  if (v.building) return;
  if (night) { if (!seaAt(x, y)) Sfx.play('cricket', x, y, 1, 900); return; }
  if (cd < 700 && Math.random() < 0.6) { Sfx.play('gull', x, y, 1, 1200); return; }
  const b = biomeAt(clamp(x, 0, WORLD - 1), clamp(y, 0, WORLD - 1));
  if (b === 'forest' || b === 'plains' || b === 'farm') Sfx.play('bird', x, y, 1, 1000);
}
function bloodFx(x, y, dx, dy, n) {
  for (let i = 0; i < n; i++) {
    const a = (dx || dy) ? Math.atan2(dy, dx) + rand(-0.7, 0.7) : rand(0, TAU), sp = rand(40, 190);
    spawnP({ kind: 'blood', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 6, life: rand(0.4, 0.9), size: rand(1.5, 3.4), layer: 0 });
  }
}
function sparkFx(x, y, dx, dy, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(dy, dx) + rand(-1, 1), sp = rand(150, 420);
    spawnP({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.15, 0.35), color: color || '#ffd27a', layer: 1 });
  }
}
// 장난감 총 색종이: 떨어지며 빙글빙글 도는 작은 조각
const TOY_COLS = ['#ff5fa2', '#ffd23f', '#3fd5ff', '#7dff6a', '#b18cff', '#ffffff'];
function toyFx(x, y, a0, n) {
  if (n > 4 && gfxLevel() === 'low') n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = a0 + rand(-0.9, 0.9), sp = rand(60, 230);
    spawnP({ kind: 'chip', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: 6, vz: rand(90, 240), drag: 2.4, life: rand(0.7, 1.3), size: rand(2, 3.4), rot: rand(0, TAU), vr: rand(-16, 16), color: pick(TOY_COLS), layer: 1 });
  }
}
function chipFx(x, y, dx, dy, n, cols) {
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(dy, dx) + rand(-1.1, 1.1), sp = rand(60, 200);
    spawnP({ kind: 'chip', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: 4, vz: rand(80, 220), drag: 2, life: rand(0.6, 1.2), size: rand(2, 4), rot: rand(0, TAU), vr: rand(-12, 12), color: pick(cols), layer: 0 });
  }
}
function matOf(o) {
  const t = o.type;
  if (o.metal || t === 'barrel' || t === 'airdrop') return 'metal';
  if (t === 'crate' || t === 'logs' || (t === 'furn' && (o.kind === 'counter' || o.kind === 'shelf'))) return 'wood';
  if (t === 'tree' || t === 'cactus') return 'plant';
  if (t === 'hay' || (t === 'furn' && o.kind === 'hay')) return 'hay';
  if (t === 'snowman') return 'snow';
  if (t === 'wall' && (o.style === 'house' || o.style === 'shed' || o.style === 'cabin' || o.style === 'barn' || o.style === 'wood' || o.style === 'barracks')) return 'wood';
  if (t === 'wall' && o.style === 'sandbag') return 'sand';
  return 'stone';
}
function hitObstacleFx(o, x, y, dx, dy, quiet) {
  const m = matOf(o);
  if (typeof REC !== 'undefined' && REC.on) recEventHit(x, y, dx, dy, m === 'metal' ? 1 : 2);
  if (m === 'metal') { sparkFx(x, y, dx, dy, 5); if (!quiet) Sfx.play('metal', x, y, 1, 1000); }
  else if (m === 'wood') { chipFx(x, y, dx, dy, 4, o.type === 'crate' ? ['#c08a4a', '#8a5a2b'] : ['#8a6a4f', '#5b4636']); if (!quiet) Sfx.play('wood', x, y, 1, 1000); }
  else if (m === 'plant') { chipFx(x, y, dx, dy, 3, o.type === 'cactus' ? ['#4f8a3f', '#2f6a2a'] : ['#6b4a2b', '#4f8f3f', '#3c7a33']); if (!quiet) Sfx.play('wood', x, y, 0.7, 900); }
  else if (m === 'hay') { chipFx(x, y, dx, dy, 5, ['#e3c565', '#c9a447', '#f0d98a']); if (!quiet) Sfx.play('wood', x, y, 0.5, 700); }
  else if (m === 'snow') { chipFx(x, y, dx, dy, 6, ['#ffffff', '#dfefff']); if (!quiet) Sfx.play('step', x, y, 0.8, 700); }
  else if (m === 'sand') { chipFx(x, y, dx, dy, 5, ['#c8b07a', '#a8915a']); if (!quiet) Sfx.play('step', x, y, 0.7, 700); }
  else { chipFx(x, y, dx, dy, 4, o.tint === 'sand' ? ['#c9a878', '#9c7f55'] : ['#b3b7bd', '#80848a']); if (o.type === 'rock') sparkFx(x, y, dx, dy, 2, '#fff3c0'); if (!quiet) Sfx.play('stone', x, y, 1, 1000); }
}
function explosionFx(x, y, r, small) {
  spawnP({ kind: 'flash', x, y, life: 0.22, size: r * 2.6, layer: 1 });
  spawnP({ kind: 'ring', x, y, life: 0.45, size: 12, size2: r * 1.3, color: 'rgba(255,240,200,0.9)', width: 6, layer: 1 });
  const nF = small ? 10 : 18;
  for (let i = 0; i < nF; i++) {
    const a = rand(0, TAU), sp = rand(30, r * 1.7);
    spawnP({ kind: 'fire', x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3.5,
      life: rand(0.35, 0.75), size: rand(r * 0.35, r * 0.62), size2: rand(r * 0.1, r * 0.25), layer: 1 });
  }
  for (let i = 0; i < (small ? 6 : 11); i++) {
    const a = rand(0, TAU), sp = rand(30, r * 1.1);
    spawnP({ kind: 'smoke', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 1.8, life: rand(1.2, 2.4), size: r * 0.18, size2: r * rand(0.38, 0.55), alpha: 0.32, color: 'dark', layer: 1 });
  }
  for (let i = 0; i < (small ? 8 : 16); i++) {
    const a = rand(0, TAU), sp = rand(250, 700);
    spawnP({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.5, life: rand(0.3, 0.8), color: pick(['#ffd27a', '#ffae42', '#fff1c1']), layer: 1 });
  }
  chipFx(x, y, 1, 0, 6, ['#3a3a3a', '#5a4a3a']);
  addDecal('scorch', x, y, r * 0.42);
}

// ---------- 폭발 ----------
function explode(x, y, radius, maxDmg, src, label, opt) {
  opt = opt || {};
  if (typeof REC !== 'undefined' && REC.on) recEventExpl(x, y, radius, opt.small);
  if (src && src.alive && src.ai !== undefined) addNoise(x, y, src, 1800);
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground' || e === opt.skip) continue;
    const d = dist(x, y, e.x, e.y); if (d > radius + PR) continue;
    if (opt.flat === undefined && !opt.coord && raycast(x, y, e.x, e.y, solidWallFilter)) continue;
    const f = clamp(1 - Math.max(0, d - PR) / radius, 0, 1);
    if (f <= 0) continue;
    const jeep = e.vehicle && VEHICLES[e.vehicle.type].protect;
    if (opt.flat !== undefined) hurt(e, opt.flat, src, label, { blast: true, bx: x, by: y, bf: f, noArmor: true });   // 탄도 미사일: 범위 안이면 같은 숫자
    else if (opt.coord) hurt(e, maxDmg * (0.15 + 0.85 * f) * (siloCovered(e) ? SILO.inRate : 1), src, label, { blast: true, ballistic: true, bx: x, by: y, bf: f, noArmor: true });   // 좌표 타격: 벽 무시, 실내 70%
    else hurt(e, maxDmg * (0.15 + 0.85 * f) * (jeep ? 0.5 : 1) * (e.hop ? HOP.blast : 1), src, label, { blast: true, bx: x, by: y, bf: f });
    if (!e.vehicle && d > 1) { e.kx += (e.x - x) / d * 420 * f; e.ky += (e.y - y) / d * 420 * f; }
  }
  for (const v of vehicles) {
    if (v.dead) continue;
    const d = dist(x, y, v.x, v.y), D = VEHICLES[v.type];
    const vm = opt.vehMul != null ? opt.vehMul : 1, am = D.armor ? (opt.armorMul != null ? opt.armorMul : 1) : 1;
    if (d < radius + 30) damageVehicle(v, maxDmg * 1.1 * vm * am * clamp(1 - d / (radius + 30), 0, 1), src);
  }
  const oR = opt.objR || radius;   // 물체·지뢰를 부수는 범위 (아주 큰 폭발은 가운데만 — 수백 개가 한꺼번에 터지지 않게)
  for (const o of queryRect(x - oR - 30, y - oR - 30, x + oR + 30, y + oR + 30)) {
    if (o.dead || !o.destructible) continue;
    const ox = o.shape === 'rect' ? o.x + o.w / 2 : o.x, oy = o.shape === 'rect' ? o.y + o.h / 2 : o.y;
    const d = dist(x, y, ox, oy); if (d > oR + 20) continue;
    damageObstacle(o, maxDmg * 1.5 * clamp(1 - d / (oR + 20), 0.2, 1), src, 'blast');
  }
  for (const g of grenades) { const d = dist(x, y, g.x, g.y); if (d < radius && d > 1) { g.vx += (g.x - x) / d * 300; g.vy += (g.y - y) / d * 300; } }
  chainOpt = opt; chainOrdnance(x, y, oR); chainOpt = {};
  explosionFx(x, y, radius, opt.small);
  shake(clamp(22 - dist(x, y, cam.x, cam.y) / 60, 0, 16) * (opt.small ? 0.6 : 1));
  Sfx.play(opt.small ? 'bomb' : 'explosion', x, y, 1.2, 3200);
}
function damageObstacle(o, dmg, src, kind) {
  if (o.dead || !o.destructible) return;
  o.hp -= dmg; o.lastHit = src; o.hitT = 0.12;
  if (kind) o.lastHitKind = kind;
  if (o.type === 'window') { if (o.hp <= 0) breakWindow(o, src); return; }
  if (o.type === 'console' || o.type === 'uplink') { if (o.hp <= 0) wreckConsole(o, src); return; }
  if (o.hp <= 0) destroyObstacle(o, src); else propDamaged(o);
}
function wreckSmoke(o, dt) {
  if (!o || !o.broken) return;
  o.smokeT = (o.smokeT || 0) - dt; if (o.smokeT > 0 || !inView(o.x + o.w / 2, o.y + o.h / 2, 400)) return;
  o.smokeT = 0.22;
  spawnP({ kind: 'smoke', x: o.x + o.w / 2 + rand(-8, 8), y: o.y + o.h / 2, vx: rand(-8, 8) + 10, vy: rand(-30, -18), drag: 0.3, life: 2.2, size: 6, size2: 26, alpha: 0.4, color: 'dark', layer: 1 });
}
// 사일로·궤도 레이저 조작반 파괴: 작게 터지고, 잔해는 그대로 남아 막지만 다시는 못 씀
function wreckConsole(o, src) {
  if (o.broken) return;
  o.broken = true; o.destructible = false; o.hp = 0; o.smokeT = 0;
  if (typeof REC !== 'undefined' && REC.on) recEventObs(o.id, 4, 0);
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  if (o.silo && o.silo.op) siloCancel(o.silo, Lg('조작반이 파괴되었습니다', 'The console was destroyed'));
  if (o.uplink && o.uplink.op) uplinkEnd(o.uplink, Lg('조작반이 파괴되었습니다', 'The console was destroyed'));
  schedule(0.05, () => explode(cx, cy, 95, 28, src, o.silo ? Lg('사일로 조작반 폭발', 'Silo Console Blast') : Lg('관제 콘솔 폭발', 'Uplink Console Blast'), { small: true }));
  Sfx.play('breakMetal', cx, cy, 1.3, 1600); Sfx.play('spark', cx, cy, 1, 1400);
  sparkFx(cx, cy, 0, -1, 14, '#ffd36b');
  addDecal('scorch', cx, cy, 34);
  if (!game.demo) {
    const near = player && player.alive && dist(player.x, player.y, cx, cy) < 1400;
    if (near || src === player) toast(o.silo ? Lg('미사일 사일로 조작반이 파괴되었습니다', 'Missile silo console destroyed') : Lg('궤도 레이저 관제 콘솔이 파괴되었습니다', 'Orbital laser console destroyed'), '#ff6b6b');
  }
}
function destroyObstacle(o, src) {
  if (o.dead) return;
  removeObstacle(o);
  smokers.delete(o);
  if (o.type === 'potato') { potatoBroken(o, src); return; }
  if (o.type === 'crate') {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    Sfx.play('breakWood', cx, cy, 1.3, 1600); Sfx.play('crate', cx, cy, 0.8, 1400);
    chipFx(cx, cy, 1, 0, 8, ['#c08a4a', '#8a5a2b', '#6b4420']);
    chipFx(cx, cy, -1, 0, 8, ['#c08a4a', '#8a5a2b', '#6b4420']);
    for (let i = 0; i < 5; i++) spawnP({ kind: 'smoke', x: cx, y: cy, vx: rand(-50, 50), vy: rand(-50, 50), drag: 2, life: 0.8, size: 12, size2: 30, alpha: 0.3, color: 'dust', layer: 1 });
    spawnLootItem(cx, cy, rollItem('crate'), true);
    if (chance(0.45 + 0.2 * lootK())) spawnLootItem(cx, cy, rollItem('crate'), true);
  } else {
    if (propBlast(o, src) && (o.type === 'barrel' || o.type === 'pump')) return;
    const cx = o.shape === 'rect' ? o.x + o.w / 2 : o.x, cy = o.shape === 'rect' ? o.y + o.h / 2 : o.y, m = matOf(o);
    const cols = { metal: ['#9aa3ad', '#6c737c'], wood: ['#a07a4f', '#6b4a2b'], plant: ['#4f8a3f', '#2f6a2a'], hay: ['#e3c565', '#c9a447'], snow: ['#ffffff', '#dfefff'], sand: ['#c8b07a', '#a8915a'], stone: ['#b3b7bd', '#80848a'] }[m];
    chipFx(cx, cy, 1, 0, 9, cols); chipFx(cx, cy, -1, 0, 9, cols);
    Sfx.play({ metal: 'breakMetal', stone: 'breakStone', wood: 'breakWood', plant: 'breakPlant' }[m] || 'breakSoft', cx, cy, 1.3, 1600);
    for (let i = 0; i < 4; i++) spawnP({ kind: 'smoke', x: cx, y: cy, vx: rand(-50, 50), vy: rand(-50, 50), drag: 2, life: 0.8, size: 10, size2: 26, alpha: 0.28, color: 'dust', layer: 1 });
    if (o.type === 'lamp') propPoleDown(o, src);
    if (o.type === 'snowman') { spawnLootItem(cx, cy, chance(0.35) ? rollItem('gadget') : rollItem('crate'), true); if (chance(0.5)) spawnLootItem(cx, cy, { kind: 'heal', id: 'soda', n: 1 }, true); }
    if (o.type === 'hay' && chance(0.3)) spawnLootItem(cx, cy, rollItem('ground'), true);
  }
}

// ---------- 총알 (엔티티 공간 격자 사용) ----------
const EGRID = { cs: 256, cells: new Map(), ready: false };
const _qEnts = [];
function rebuildEntityGrid() {
  for (const arr of EGRID.cells.values()) arr.length = 0;
  const cs = EGRID.cs;
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (!e.alive || e.state !== 'ground') continue;
    const key = ((Math.floor(e.x / cs) & 0xfff) << 12) | (Math.floor(e.y / cs) & 0xfff);
    let cell = EGRID.cells.get(key);
    if (!cell) { cell = []; EGRID.cells.set(key, cell); }
    cell.push(e);
  }
  EGRID.ready = true;
}
function queryEntities(x0, y0, x1, y1, out) {
  out.length = 0;
  if (!EGRID.ready) { for (let i = 0; i < entities.length; i++) out.push(entities[i]); return out; }
  const cs = EGRID.cs, cx0 = Math.floor(x0 / cs), cx1 = Math.floor(x1 / cs), cy0 = Math.floor(y0 / cs), cy1 = Math.floor(y1 / cs);
  for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
    const cell = EGRID.cells.get(((cx & 0xfff) << 12) | (cy & 0xfff));
    if (cell) for (let i = 0; i < cell.length; i++) out.push(cell[i]);
  }
  return out;
}
const highFilter = o => o.height >= 80 && o.type !== 'leg';
function updateBullets(dt) {
  if (bullets.length) rebuildEntityGrid();
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    let step = b.spd * dt, end = false;
    const rem = b.range - b.trav;
    if (step >= rem) { step = rem; end = true; }
    let remStep = step, sub = 0, alive = true;
    while (remStep > 0.25 && sub++ < 6) {
      const dx = b.vx * remStep, dy = b.vy * remStep, x2 = b.x + dx, y2 = b.y + dy;
      let bestT = Infinity, hitE = null, hitV = null, hitO = null, hitM = -1;
      const obsFilter = (o) => (!b.piercedObs || !b.piercedObs.has(o)) && (!b.high || highFilter(o));
      const r = raycast(b.x, b.y, x2, y2, obsFilter);
      if (r) { bestT = r.t; hitO = r.o; }
      const near = queryEntities(Math.min(b.x, x2) - PR - 4, Math.min(b.y, y2) - PR - 4, Math.max(b.x, x2) + PR + 4, Math.max(b.y, y2) + PR + 4, _qEnts);
      for (let ei = 0; ei < near.length; ei++) {
        const e = near[ei];
        if (!e.alive || e.state !== 'ground' || (e === b.owner && !b.bounces)) continue;
        if (b.hitSet && b.hitSet.has(e)) continue;
        if (e.vehicle && VEHICLES[e.vehicle.type].protect) continue;
        const t = rayCircle(b.x, b.y, dx, dy, e.x, e.y, PR);
        if (t < bestT) { bestT = t; hitE = e; hitO = null; hitV = null; }
      }
      for (const v of vehicles) {
        if (v.dead || (v.driver === b.owner && !b.bounces) || (b.high && !(v.z > 0))) continue;
        const D = VEHICLES[v.type];
        if (Math.abs(v.x - b.x) > remStep + D.len || Math.abs(v.y - b.y) > remStep + D.len) continue;
        const t = rayOBB(b.x, b.y, dx, dy, v.x, v.y, v.angle, D.len / 2, D.wid / 2);
        if (t < bestT) { bestT = t; hitV = v; hitE = null; hitO = null; }
      }
      for (let k = 0; !b.toy && k < missiles.length; k++) {   // 장난감 탄은 미사일·지뢰를 못 맞힘
        const m = missiles[k]; if (m.owner === b.owner && m.armT > 0) continue;
        const t = rayCircle(b.x, b.y, dx, dy, m.x, m.y, 16);
        if (t < bestT) { bestT = t; hitM = k; hitE = null; hitO = null; hitV = null; }
      }
      const hitOrd = !b.toy && (mines.length || grenades.length || (typeof c4s !== 'undefined' && c4s.length)) ? bulletOrdnanceHit(b, dx, dy, bestT) : null;
      if (hitOrd) { bestT = hitOrd.t; hitM = -1; hitE = null; hitO = null; hitV = null; }
      if (sub === 1 && b.rocket && chance(0.85) && inView(b.x, b.y, 80)) spawnP({ kind: 'smoke', x: b.x, y: b.y, vx: rand(-18, 18), vy: rand(-18, 18), life: 0.55, size: 5, size2: 16, alpha: 0.45, color: 'dark', layer: 1 });
      if (bestT <= 1) {
        const hx = b.x + dx * bestT, hy = b.y + dy * bestT, used = remStep * bestT;
        b.trav += used; b.x = hx; b.y = hy;
        if (b.rocket) {
          if (hitV) {
            const hd = VEHICLES[hitV.type];
            damageVehicle(hitV, b.blastDmg * 0.55 * ((GUNS[b.wid] && GUNS[b.wid].vehMul) || 2.4) * (hd.armor ? 1.45 : 1), b.owner);
          }
          if (hitO && hitO.destructible) damageObstacle(hitO, b.blastDmg * ((GUNS[b.wid] && GUNS[b.wid].objMul) || 2), b.owner, 'gun');
          explode(hx, hy, b.blastR || 160, b.blastDmg || 92, b.owner, 'RPG-7', { blast: true, vehMul: 2.0, armorMul: 1.55 });
          alive = false;
          break;
        }
        if (hitOrd) { shootOrdnance(hitOrd, b.owner); sparkFx(hx, hy, -b.vx, -b.vy, 4); alive = false; break; }
        if (hitM >= 0) { shootMissile(hitM, b, hx, hy); alive = false; break; }
        if (hitE) {
          if (bulletHitEntity(b, hitE, hx, hy) === 'deflect') break;
          if (b.pierce && !end) {
            if (b.hitSet) b.hitSet.add(hitE);
            b.dmg *= 0.82;
            const adv = 4;
            b.x = hx + b.vx * adv; b.y = hy + b.vy * adv;
            remStep = Math.max(0, remStep - used - adv);
            continue;
          }
          alive = false; break;
        }
        if (hitV) { damageVehicle(hitV, b.dmg * 0.7 * (GUNS[b.wid].vehMul || 1) * (VEHICLES[hitV.type].armor || 1), b.owner); sparkFx(hx, hy, -b.vx, -b.vy, 4); Sfx.play('metal', hx, hy, 0.8, 900); alive = false; break; }
        if (hitO) {
          const canWallPierce = b.pierce && !b.wallPierced && !end && (hitO.destructible || hitO.type === 'window' || hitO.type === 'fence' || hitO.type === 'bush' || hitO.type === 'rail' || (hitO.type === 'wall' && Math.min(hitO.w || 999, hitO.h || 999) <= 28));
          if (canWallPierce) {
            b.wallPierced++;
            b.piercedObs = b.piercedObs || new Set();
            b.piercedObs.add(hitO);
            hitObstacleFx(hitO, hx, hy, -b.vx, -b.vy);
            if (hitO.destructible) damageObstacle(hitO, b.dmg * (GUNS[b.wid].objMul || 1.8) * (hitO.hitMul || 1), b.owner, 'gun');
            b.dmg *= 0.80;
            b.x = hx + b.vx * 1.5; b.y = hy + b.vy * 1.5;
            remStep = Math.max(0, remStep - used - 1.5);
            continue;
          }
          // 철제 표면 도탄 · 리볼버 탄은 1회 도탄
          if (!b.pierce && ((hitO.metal && b.bounces < 2) || (b.rico && !b.bounces)) && b.trav < b.range - 30 && !b.toy) {
            const n = surfaceNormal(hitO, hx, hy), dot = b.vx * n.x + b.vy * n.y, cosI = -dot;
            if (dot < 0 && (cosI < 0.8 || chance(0.15) || (b.rico && !b.bounces))) {
              b.vx -= 2 * dot * n.x; b.vy -= 2 * dot * n.y;
              const jit = rand(-0.06, 0.06), c = Math.cos(jit), sn = Math.sin(jit), vx = b.vx * c - b.vy * sn; b.vy = b.vx * sn + b.vy * c; b.vx = vx;
              b.x = hx + n.x * 2; b.y = hy + n.y * 2; b.bounces++; b.dmg *= 0.65; b.spd *= 0.85; b.whiz = false;
              b.range = Math.min(b.range, b.trav + 900);
              sparkFx(hx, hy, n.x, n.y, 7, '#fff1c1');
              spawnP({ kind: 'flash', x: hx, y: hy, life: 0.08, size: 26, layer: 1 });
              Sfx.play('ricochet', hx, hy, 0.9, 1100);
              if (hitO.destructible) damageObstacle(hitO, b.dmg * 0.5, b.owner, 'gun');
              break;
            }
          }
          if (b.toy) { toyFx(hx, hy, Math.atan2(-b.vy, -b.vx), 5); alive = false; break; }
          hitObstacleFx(hitO, hx, hy, -b.vx, -b.vy); damageObstacle(hitO, b.dmg * (GUNS[b.wid].objMul || 1) * (hitO.hitMul || 1), b.owner, 'gun');
        }
        alive = false;
        break;
      }
      if (!b.whiz && player && player.alive && b.owner !== player && player.state === 'ground' && !game.demo) {
        const px = player.x - b.x, py = player.y - b.y, t = clamp((px * dx + py * dy) / (remStep * remStep || 1), 0, 1);
        if (dist2(player.x, player.y, b.x + dx * t, b.y + dy * t) < 75 * 75) { b.whiz = true; Sfx.play('whiz', b.x + dx * t, b.y + dy * t, 0.9, 400); }
      }
      b.x = x2; b.y = y2; b.trav += remStep;
      break;
    }
    if (!alive || end || b.x < -50 || b.y < -50 || b.x > WORLD + 50 || b.y > WORLD + 50) {
      if (alive && b.rocket && end) explode(b.x, b.y, b.blastR || 160, b.blastDmg || 92, b.owner, 'RPG-7', { blast: true });
      bullets.splice(i, 1);
    }
  }
}
function bulletHitEntity(b, t, hx, hy) {
  const G = GUNS[b.wid];
  if (t.inv.melee === 'katana' && t.slot === 2 && (t.parryT || 0) > game.time && !b.rocket && !b.pierce && !b.toy) {
    const from = Math.atan2(-b.vy, -b.vx);
    if (Math.abs(angDiff(t.angle, from)) < 1.35) {
      const aimA = Math.atan2(Math.sin(t.angle) - b.vy * 0.65, Math.cos(t.angle) - b.vx * 0.65);
      b.vx = Math.cos(aimA); b.vy = Math.sin(aimA);
      b.owner = t; b.dmg *= 1.15; b.bounces = (b.bounces || 0) + 1; b.trav = 0;
      b.x = hx + b.vx * 10; b.y = hy + b.vy * 10;
      Sfx.play('parry', hx, hy, 1, 1300);
      sparkFx(hx, hy, b.vx, b.vy, 9, '#fff1c1');
      if (isPlayerView(t)) toast(Lg('카타나 탄환 패링!', 'Katana Parry!'), '#ffe08a');
      if (typeof REC !== 'undefined' && REC.on && typeof recEventParry === 'function') recEventParry(hx, hy, aimA);
      return 'deflect';
    }
  }
  if (t.inv.melee === 'pan') {
    const from = Math.atan2(-b.vy, -b.vx), rel = Math.abs(angDiff(t.angle, from)), active = t.slot === 2;
    if ((active && rel < 0.45) || (!active && rel > Math.PI - 0.55)) {   // v6.6.1: 막는 각도 좁힘
      Sfx.play('ping', hx, hy, 1, 1200); sparkFx(hx, hy, -b.vx, -b.vy, 6, '#ffffff');
      return;
    }
  }
  if (isPlayerView(b.owner)) game.shotsHit++;
  if (b.toy) {   // 장난감 총: 1 피해 + 색종이 + 맞은 사람이 살짝 펄쩍
    if (typeof REC !== 'undefined' && REC.on) recEventHit(hx, hy, b.vx, b.vy, 3);
    hurt(t, 1, b.owner, G.name, { gun: b.wid, trav: b.trav, dx: b.vx, dy: b.vy });
    toyFx(hx, hy, Math.atan2(b.vy, b.vx), 14); t.toyT = 0.45;
    if (!t.vehicle) { t.kx += b.vx * 60; t.ky += b.vy * 60; }
    Sfx.play('toy', hx, hy, 0.8, 700);
    return;
  }
  hurt(t, b.dmg, b.owner, b.bounces ? G.name + Lg(' (도탄)', ' (ricochet)') : G.name, { gun: b.wid, rico: b.bounces > 0, trav: b.trav, dx: b.vx, dy: b.vy });
  if (b.stun && t.alive && (t.stunImmT || 0) <= game.time) {
    t.stunT = Math.max(t.stunT || 0, game.time + b.stun);
    t.stunImmT = game.time + 5.5;
    t.heal = null; t.cook = null; t.search = null;
    sparkFx(hx, hy, b.vx, b.vy, 10, '#9fe7ff');
    if (isPlayerView(t)) toast(Lg('감전! 잠시 둔화됩니다', 'Tased! Movement slowed'), '#9fe7ff');
  }
  if (!t.vehicle) { t.kx += b.vx * 28; t.ky += b.vy * 28; }
  if (typeof REC !== 'undefined' && REC.on) recEventHit(hx, hy, b.vx, b.vy, 0);
  bloodFx(hx, hy, b.vx, b.vy, 5);
  Sfx.play('hit', hx, hy, 0.7, 900);
}

// ---------- 수류탄 / 연막 ----------
const THROW_K = 3.3;   // 클수록 빨리 날아가 같은 거리에 더 빨리 도착 (v6.6.1: 2.4 → 3.3)
function spawnGrenade(e, type, a, d, fuse) {
  const k = THROW_K, v0 = d * k;
  let sx = e.x + Math.cos(a) * (PR + 4), sy = e.y + Math.sin(a) * (PR + 4);
  if (raycast(e.x, e.y, sx, sy)) { sx = e.x; sy = e.y; }
  const g = { type, x: sx, y: sy, vx: Math.cos(a) * v0, vy: Math.sin(a) * v0, z: 8, vz: 250 + d * 0.3, fuse, owner: e, rot: 0, k, age: 0 };
  grenades.push(g);
  return g;
}
function surfaceNormal(o, hx, hy) {
  if (o.shape === 'circle') { const dx = hx - o.x, dy = hy - o.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
  const dl = Math.abs(hx - o.x), dr = Math.abs(o.x + o.w - hx), dtp = Math.abs(hy - o.y), db = Math.abs(o.y + o.h - hy);
  const m = Math.min(dl, dr, dtp, db);
  if (m === dl) return { x: -1, y: 0 }; if (m === dr) return { x: 1, y: 0 }; if (m === dtp) return { x: 0, y: -1 }; return { x: 0, y: 1 };
}
function updateGrenades(dt) {
  for (let i = grenades.length - 1; i >= 0; i--) {
    const g = grenades[i];
    g.age = (g.age || 0) + dt;
    g.vz -= 900 * (MUT.lowgrav ? 0.4 : 1) * dt; g.z += g.vz * dt;
    if (g.z <= 0) {
      g.z = 0;
      if (ORD[g.type] && ORD[g.type].impact && g.age > 0.06) g.fuse = 0;
      else if (g.vz < -90) { g.vz = -g.vz * 0.35; if (!g.chase) Sfx.play('bounce', g.x, g.y, 0.7, 600); } else g.vz = 0;
    }
    const f = Math.exp(-g.k * dt); g.vx *= f; g.vy *= f;
    const nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
    // C4: 날아가는 동안 차량 옆·지붕에 닿으면 즉시 부착
    if (ORD[g.type] && ORD[g.type].stick && g.age > 0.04) {
      for (const v of vehicles) {
        if (v.dead || (v.driver === g.owner && g.age < 0.14)) continue;
        if (pointInVehicle(v, nx, ny, 7)) {
          g.x = nx; g.y = ny; g.hitVeh = v; g.fuse = 0;
          break;
        }
      }
    }
    if (g.fuse > 0) {
      const hit = raycast(g.x, g.y, nx, ny, g.z > THROW_CLEAR_Z ? throwBlockFilter : null);
      if (hit) {
        const hx = g.x + (nx - g.x) * hit.t, hy = g.y + (ny - g.y) * hit.t, n = surfaceNormal(hit.o, hx, hy);
        if (ORD[g.type] && ORD[g.type].impact) {
          g.x = hx + n.x * 2; g.y = hy + n.y * 2; g.hitObs = hit.o; g.fuse = 0;
        } else {
          const dot = g.vx * n.x + g.vy * n.y;
          if (dot < 0) { g.vx -= 2 * dot * n.x; g.vy -= 2 * dot * n.y; }
          g.vx *= 0.45; g.vy *= 0.45;
          g.x = hx + n.x * 2; g.y = hy + n.y * 2;
          if (Math.hypot(g.vx, g.vy) > 60 && !g.chase) Sfx.play('bounce', g.x, g.y, 0.7, 600);
        }
      } else { g.x = nx; g.y = ny; }
    }
    g.x = clamp(g.x, 4, WORLD - 4); g.y = clamp(g.y, 4, WORLD - 4);
    g.rot += Math.hypot(g.vx, g.vy) * dt * 0.06;
    g.fuse -= dt;
    tickOrdnance(g, dt);
    if (g.fuse <= 0) {
      const j = grenades.indexOf(g);   // 폭발 연쇄로 배열이 바뀌었을 수 있음
      if (j >= 0) grenades.splice(j, 1);
      detonateGrenade(g);
    }
  }
}
function spawnSmoke(x, y) {
  const puffs = [];
  for (let i = 0; i < 18; i++) puffs.push({ a: i / 18 * TAU + rand(-0.2, 0.2), d: rand(0.1, 0.72), s: rand(0.5, 0.85), sp: rand(-0.18, 0.18), sh: rand(0.85, 1) });
  smokes.push({ x, y, r: 0, maxR: 175, t: 0, life: 15, puffs });
  Sfx.play('smoke', x, y, 1, 1500);
}
function updateSmokes(dt) {
  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes[i]; s.t += dt;
    s.r = s.maxR * smooth(Math.min(1, s.t / 2.4)) * (s.t > s.life - 2.5 ? Math.max(0, (s.life - s.t) / 2.5) : 1);
    if (s.t > s.life) smokes.splice(i, 1);
  }
}

// ---------- 차량 ----------
let VID = 1;
function makeVehicle(type, x, y, angle) {
  return { id: VID++, type, x, y, angle: angle === undefined ? rand(0, TAU) : angle, vx: 0, vy: 0, fwd: 0, z: 0, vz: 0, hp: VEHICLES[type].hp, dead: false, driver: null, lastDriver: null, lastHit: null, steer: 0, wheel: 0, fxT: 0, terrT: 0, tMul: 1, tGrip: 1, surf: 'road', airT: 0, fuel: 1 };
}
// 연료: 대부분 80~100%로 생성, 가끔 거의 빈 차. 주유소 주유기 근처에서만 다시 참 (주유기가 부서지면 안 됨)
const FUEL = { burn: 1 / 150, boost: 2.5, refill: 0.14, pumpR: 80, low: 0.15 };
function rollFuel() { return chance(0.14) ? rand(0.02, 0.12) : rand(0.8, 1); }
function livePumps() { if (!world.pumps) world.pumps = world.obstacles.filter(o => o.type === 'pump'); return world.pumps.filter(o => !o.dead); }
function pumpNear(x, y, r) { for (const o of livePumps()) if (dist2(x, y, o.x + o.w / 2, o.y + o.h / 2) < r * r) return o; return null; }
function spawnVehicles() {
  const target = MUT.cars ? 90 : 30;
  for (const s of shuffle(world.vehSpots.slice())) {
    if (vehicles.length >= target) break;
    if (circleBlocked(s.x, s.y, 40) || vehicles.some(v => dist(v.x, v.y, s.x, s.y) < 110)) continue;
    const nv = makeVehicle(s.type, s.x, s.y, s.angle); nv.fuel = rollFuel(); vehicles.push(nv);
  }
  for (let i = 0; i < 2400 && vehicles.length < target; i++) {
    const x = rand(300, WORLD - 300), y = rand(300, WORLD - 300);
    if (!circleFree(x, y, 46, 28, { allowRoad: true }) || inWater(x, y) || inLava(x, y) || vehicles.some(v => dist(v.x, v.y, x, y) < (MUT.cars ? 300 : 600))) continue;
    const b = biomeAt(x, y);
    const nv = makeVehicle(chance(0.07) ? pick(['apc', 'mgtruck', 'mgtruck']) : b === 'desert' ? 'buggy' : b === 'city' ? pick(['sports', 'jeep']) : pick(['moto', 'jeep', 'buggy', 'moto']), x, y); nv.fuel = rollFuel(); vehicles.push(nv);
  }
}
// 차가 장애물 안에 박혀 있으면(점프 착지 등) 가장 가까운 빈자리로 옮김
function vehStuckAt(v, x, y) {
  const D = VEHICLES[v.type], c = Math.cos(v.angle), s = Math.sin(v.angle), off = D.len / 2 - D.wid / 2, r = D.wid / 2;
  return circleBlocked(x + c * off, y + s * off, r * 0.7) || circleBlocked(x - c * off, y - s * off, r * 0.7);
}
function unstickVehicle(v) {
  if (v.dead || v.z > 0 || v.elev || !vehStuckAt(v, v.x, v.y)) return false;
  const D = VEHICLES[v.type], free = (x, y) => {
    if (x < 40 || y < 40 || x > WORLD - 40 || y > WORLD - 40) return false;
    const c = Math.cos(v.angle), s = Math.sin(v.angle), off = D.len / 2 - D.wid / 2, r = D.wid / 2 + 2;
    return !circleBlocked(x + c * off, y + s * off, r) && !circleBlocked(x - c * off, y - s * off, r) && (waterCraft(v) || !deepSea(x, y));
  };
  for (let r = 24; r <= 480; r += 24) for (let i = 0; i < 20; i++) {
    const a = i / 20 * TAU, x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r;
    if (free(x, y)) { v.x = x; v.y = y; v.vx *= 0.3; v.vy *= 0.3; v.fwd *= 0.3; return true; }
  }
  return false;
}
function vehicleCircles(v) {
  const D = VEHICLES[v.type], c = Math.cos(v.angle), s = Math.sin(v.angle), off = D.len / 2 - D.wid / 2, r = D.wid / 2;
  return [{ x: v.x + c * off, y: v.y + s * off, r }, { x: v.x - c * off, y: v.y - s * off, r }];
}
function pointInVehicle(v, px, py, pad) {
  const D = VEHICLES[v.type], c = Math.cos(v.angle), s = Math.sin(v.angle), dx = px - v.x, dy = py - v.y;
  return Math.abs(dx * c + dy * s) < D.len / 2 + pad && Math.abs(-dx * s + dy * c) < D.wid / 2 + pad;
}
function enterVehicle(e, v) {
  if (!v || v.dead || v.trTarget || v.driver || !canAct(e) || e.cook) return false;
  if (e.ai && e !== player && game.vehBoomT && !game.vehBoomDone) return false;   // 곧 모든 차량이 터짐: 봇은 안 탐
  v.driver = e; e.vehicle = v; e.heal = null; e.grappleAim = false; // 재장전은 탑승 중에도 계속
  e.vx = 0; e.vy = 0; e.kx = 0; e.ky = 0; e.x = v.x; e.y = v.y;
  if (isPlayerView(e)) Sfx.play(waterCraft(v) ? 'boatIn' : 'enter');
  return true;
}
// ---------- 하이빔 (야간전) ----------
const BEAM_LEN = 950, BEAM_HALF = 0.3;
function beamOn(v) { return !!((MUT.night || (typeof isWeatherDark === 'function' && isWeatherDark())) && v && !v.dead && v.driver && v.beam !== false); }
function inBeam(v, x, y) {
  const dx = x - v.x, dy = y - v.y, d2 = dx * dx + dy * dy;
  if (d2 > BEAM_LEN * BEAM_LEN || d2 < 100) return false;
  return Math.abs(angDiff(v.angle, Math.atan2(dy, dx))) < BEAM_HALF;
}
function litByBeams(x, y) {
  if (!MUT.night && !(typeof isWeatherDark === 'function' && isWeatherDark())) return false;
  for (const v of vehicles) if (beamOn(v) && inBeam(v, x, y) && !raycast(v.x, v.y, x, y)) return true;
  return false;
}
function exitVehicle(e, forced) {
  const v = e.vehicle; if (!v) return;
  v.driver = null; v.lastDriver = e; e.vehicle = null; e.exitVT = game.time;
  const D = VEHICLES[v.type], c = Math.cos(v.angle), s = Math.sin(v.angle);
  const side = D.wid / 2 + PR + 6, end = D.len / 2 + PR + 6;
  const cands = [[-s * side, c * side], [s * side, -c * side], [-c * end, -s * end], [c * end, s * end]];
  let placed = false;
  for (const q of cands) {
    const x = v.x + q[0], y = v.y + q[1];
    if (x < PR || y < PR || x > WORLD - PR || y > WORLD - PR) continue;
    if (!circleBlocked(x, y, PR)) { e.x = x; e.y = y; placed = true; break; }
  }
  if (!placed) { e.x = v.x + cands[0][0]; e.y = v.y + cands[0][1]; }
  resolveEntity(e);
  e.vx = v.vx * 0.45; e.vy = v.vy * 0.45;
  // 공중에서 내리면 낙하산으로 내려옴 (비행기 강하와 같은 방식, 착지 보호막은 없음)
  if ((v.z || 0) > 12) { e.state = 'air'; e.air = clamp(v.z / 700, 0.04, 1); e.fall = 1; e.z = 0; e.carDrop = true; e.heal = null; e.cook = null; }
  if (isPlayerView(e) && !forced) Sfx.play('enter');
}
function damageVehicle(v, dmg, src) {
  if (v.dead || !(dmg > 0)) return;
  v.hp -= dmg; if (src) v.lastHit = src;
  v.hpShowT = 3.5;
  if (v.hp <= 0) destroyVehicle(v);
}
function destroyVehicle(v) {
  if (v.dead) return;
  v.dead = true; v.hp = 0;
  const drv = v.driver;
  if (drv) exitVehicle(drv, true);
  const src = v.lastHit || drv || v.lastDriver || null;
  // 연료가 많을수록 큰 폭발 (빈 차 ≈ 예전보다 조금 작게, 가득 찬 차는 훨씬 크게)
  const fk = clamp(v.fuel == null ? 0.5 : v.fuel, 0, 1);
  schedule(0.05, () => explode(v.x, v.y, 140 + 140 * fk, 70 + 45 * fk, src, VEHICLES[v.type].name + Lg(' 폭발', ' Explosion')));
}
function vehicleTerrain(v, D) {
  if (boatTerrain(v, D)) return;
  if (inWater(v.x, v.y)) { v.surf = 'water'; v.tMul = 0.45; v.tGrip = 1; return; }
  if (onIce(v.x, v.y)) { v.surf = 'ice'; v.tMul = 1.05; v.tGrip = 0.16; return; }
  if (onRoad(v.x, v.y) || onBridge(v.x, v.y)) { v.surf = 'road'; v.tMul = 1.12; v.tGrip = 1; return; }
  const b = biomeAt(v.x, v.y);
  v.surf = b;
  if (b === 'desert' || b === 'snow' || b === 'volcano') { v.tMul = D.offroad * 0.8; v.tGrip = b === 'snow' ? 0.7 : 0.82; }
  else if (b === 'forest') { v.tMul = D.offroad * 0.88; v.tGrip = 0.95; }
  else if (b === 'city' || b === 'port' || b === 'military') { v.tMul = 1; v.tGrip = 1; }
  else { v.tMul = D.offroad * 0.94; v.tGrip = 0.95; }
}
function speed0(v) { return Math.abs(v.vx) + Math.abs(v.vy); }
function updateVehicles(dt) {
  for (const v of vehicles) {
    if (v.dead) continue;
    if (v.hpShowT > 0) v.hpShowT = Math.max(0, v.hpShowT - dt);
    const D = VEHICLES[v.type];
    const drv = v.driver && v.driver.alive ? v.driver : null;
    let thr = 0, steer = 0, brake = false, boost = false;
    if (drv && drv === player && !game.demo) {
      if (!game.drone && !game.paused && !game.overlayShown) {
        thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
        steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        brake = !!keys.Space; boost = !!(keys.ShiftLeft || keys.ShiftRight) && thr > 0;
      }
    } else if (drv && drv.ai && drv.ai.drive) { thr = drv.ai.drive.thr; steer = drv.ai.drive.steer; brake = drv.ai.drive.brake; boost = !!drv.ai.drive.boost; }
    // 연료
    if (game.training) v.fuel = 1;
    else {
      if (drv && thr !== 0 && v.fuel > 0) { v.fuel = Math.max(0, v.fuel - FUEL.burn * (isBoat(v) ? 0.6 : 1) * Math.abs(thr) * (boost ? FUEL.boost : 1) * dt); if (v.fuel === 0 && drv === player && !game.demo) { toast(Lg('연료가 떨어졌습니다', 'Out of fuel'), '#ff9f6b'); Sfx.play('dry'); } }
      if (v.fuel < 1 && speed0(v) < 60 && (isBoat(v) ? boatFuelSpot(v) : pumpNear(v.x, v.y, FUEL.pumpR))) { const was = v.fuel; v.fuel = Math.min(1, v.fuel + FUEL.refill * dt); if (drv === player && was < 1 && v.fuel >= 1) toast(Lg('주유 완료', 'Tank full'), '#7dff8a'); }
    }
    if (v.fuel <= 0) { thr = 0; boost = false; }
    tickBoost(v, boost && !brake, dt);
    if (v.z > 0) steer *= 0.25;
    v.steer += (steer - v.steer) * (1 - Math.exp(-10 * dt));
    v.terrT -= dt;
    if (v.terrT <= 0) {
      v.terrT = 0.12; vehicleTerrain(v, D);
      if (MUT.weather && typeof weatherState === 'function') {
        const ws = weatherState(game.time, world && world.seed);
        if (ws.rain > 0.2) v.tGrip *= (1 - 0.16 * ws.rain);
      }
    }
    const speed = Math.hypot(v.vx, v.vy);
    // 점프대 / 경사로
    if (v.z <= 0) {
      for (const p of world.pads) if (dist2(v.x, v.y, p.x, p.y) < 34 * 34) { v.vz = 700; v.z = 1; v.vx *= 1.12; v.vy *= 1.12; Sfx.play('pad', v.x, v.y, 1, 1600); break; }
      if (v.z <= 0 && speed > 180) for (const r of world.ramps) {
        const c = Math.cos(r.a), sn = Math.sin(r.a), dx = v.x - r.x, dy = v.y - r.y, lx = dx * c + dy * sn, ly = -dx * sn + dy * c;
        if (lx > r.len * 0.1 && lx < r.len * 0.55 && Math.abs(ly) < r.wid / 2 && (v.vx * c + v.vy * sn) > 160) {
          v.vz = clamp(speed * 0.85, 200, 470); v.z = 1; Sfx.play('jump', v.x, v.y, 1, 1200);
          break;
        }
      }
    }
    if (v.z > 0 || v.vz > 0) {
      v.airT += dt; v.vz -= 900 * (MUT.lowgrav ? 0.42 : 1) * dt; v.z += v.vz * dt;
      if (v.z <= 0) {
        const imp = -v.vz; v.z = 0; v.vz = 0;
        if (imp > 260) {
          damageVehicle(v, (imp - 260) * 0.05 + (v.airT > 1 ? 4 : 0), null);
          Sfx.play('crash', v.x, v.y, Math.min(1, imp / 600), 1400);
          for (let i = 0; i < 8; i++) { const a = rand(0, TAU); spawnP({ kind: 'smoke', x: v.x, y: v.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, drag: 3, life: 0.6, size: 9, size2: 24, alpha: 0.35, color: 'dust', layer: 0 }); }
          if (drv === player) shake(Math.min(12, imp / 60));
        }
        v.airT = 0;
        unstickVehicle(v);   // 벽·건물 위에 내려앉으면 가까운 빈자리로
      }
    }
    if (v.z <= 0 && (v.stuckT = (v.stuckT || 0) - dt) <= 0) { v.stuckT = 0.5; unstickVehicle(v); }
    const n = Math.max(1, Math.ceil(speed * dt / 8)), h = dt / n;
    const dmgd = vehDamaged(v, D);
    const effSteer = dmgd && speed > 70 && v.z <= 0 ? v.steer + Math.sin(game.time * 9.5 + v.x * 0.01) * 0.22 * clamp(speed / 300, 0.3, 1) : v.steer;
    for (let k = 0; k < n; k++) vehicleStep(v, D, thr, effSteer, brake, !drv, h);
    vehicleEntities(v, D, drv);
    if (waterCraft(v)) updateBoat(v, D, drv, dt); else vehicleWater(v, D, dt);
    if (D.wpn) updateVehWeapon(v, D, drv, dt);
    else if (!D.gun && typeof updateDriveBy === 'function') updateDriveBy(v, D, drv, dt);
    v.fxT -= dt;
    const cH = Math.cos(v.angle), sH = Math.sin(v.angle), hx = v.x + cH * D.len * 0.32, hy = v.y + sH * D.len * 0.32;
    if (v.hp < D.hp * 0.2) {
      v.hp -= 3.5 * dt;
      if (v.fxT <= 0) { v.fxT = 0.05; spawnP({ kind: 'fire', x: hx + rand(-6, 6), y: hy + rand(-6, 6), vx: rand(-20, 20), vy: rand(-40, -10), drag: 1, life: 0.5, size: 16, size2: 5, layer: 1 }); spawnP({ kind: 'smoke', x: hx, y: hy, vx: rand(-15, 15), vy: rand(-40, -15), drag: 0.5, life: 1.6, size: 10, size2: 34, alpha: 0.45, color: 'dark', layer: 1 }); }
    } else if (dmgd && v.fxT <= 0) {
      v.fxT = 0.09;
      spawnP({ kind: 'smoke', x: hx + rand(-4, 4), y: hy + rand(-4, 4), vx: rand(-15, 15), vy: rand(-38, -12), drag: 0.6, life: 1.35, size: 8, size2: 28, alpha: 0.38, color: chance(0.45) ? 'gray' : 'dark', layer: 1 });
    } else if (speed > 200 && v.z <= 0 && (v.surf === 'desert' || v.surf === 'snow' || v.surf === 'farm' || v.surf === 'plains') && v.fxT <= 0) {
      v.fxT = 0.05; const c = Math.cos(v.angle), sn = Math.sin(v.angle);
      spawnP({ kind: 'smoke', x: v.x - c * D.len * 0.45, y: v.y - sn * D.len * 0.45, vx: -v.vx * 0.1 + rand(-20, 20), vy: -v.vy * 0.1 + rand(-20, 20), drag: 1.6, life: 0.9, size: 8, size2: 26, alpha: v.surf === 'snow' ? 0.5 : 0.3, color: v.surf === 'snow' ? 'snow' : 'dust', layer: 0 });
    }
    if (v.hp <= 0) destroyVehicle(v);
    v.wheel += v.fwd * dt * 0.12;
    if (v.driver) { v.driver.x = v.x; v.driver.y = v.y; v.driver.angle = v.angle; v.driver.z = v.z; }
  }
  const pv = player && player.alive && !game.demo ? player.vehicle : null;
  const pvs = pv ? Math.hypot(pv.vx, pv.vy) : 0;
  Sfx.setLoop('wash', !!(pv && waterCraft(pv) && pv.onWater && pvs > 20), { kind: 'wash', gain: 0.04 + Math.min(0.14, pvs / 2600), cut: (isHover(pv || { type: 'moto' }) ? 1600 : 420) + pvs * 1.6 });
  if (pv) Sfx.setLoop('engine', true, { kind: 'engine', gain: 0.11, freq: engineBase(pv) + Math.abs(pv.fwd) * 0.3 + (pv.z > 0 ? 30 : 0) + (pv.boostOn ? 22 : 0), cut: 600 + Math.abs(pv.fwd) * 4 + (pv.boostOn ? 900 : 0) });
  else Sfx.setLoop('engine', false);
  otherEngineSounds(pv);
}
// 다른 사람이 모는 차량 엔진음: 가까운 2대까지, 다가오면 높게·멀어지면 낮게 (도플러)
const DOPPLER_C = 1150, OTHER_ENG_D = 1500;
let otherEngT = 0;
function otherEngineSounds(pv) {
  if (game.demo || !Sfx.ready) return;
  otherEngT -= 1 / 60; if (otherEngT > 0) return; otherEngT = 1 / 30;   // 30Hz면 충분
  const lx = cam.x, ly = cam.y, near = [];
  for (const v of vehicles) {
    if (v.dead || !v.driver || v === pv) continue;
    const d2 = dist2(v.x, v.y, lx, ly); if (d2 > OTHER_ENG_D * OTHER_ENG_D) continue;
    near.push({ v, d2 });
  }
  near.sort((a, b) => a.d2 - b.d2);
  for (let i = 0; i < 2; i++) {
    const it = near[i];
    if (!it) { Sfx.setLoop('veh' + i, false); continue; }
    const v = it.v, d = Math.sqrt(it.d2) || 1;
    const vr = ((lx - v.x) * v.vx + (ly - v.y) * v.vy) / d;            // 듣는 사람 쪽으로 다가오는 속도
    const dop = clamp(DOPPLER_C / (DOPPLER_C - clamp(vr, -700, 700)), 0.6, 1.8);
    const base = engineBase(v) + Math.abs(v.fwd) * 0.3 + (v.boostOn ? 22 : 0);
    Sfx.setLoop('veh' + i, true, { kind: 'engine', gain: 0.09 + Math.min(0.06, Math.abs(v.fwd) / 6000), x: v.x, y: v.y, maxD: OTHER_ENG_D, freq: base * dop, cut: (500 + Math.abs(v.fwd) * 3) * dop });
  }
}
function engineBase(v) { return { moto: 72, sports: 58, jetski: 84, speedboat: 50, gunboat: 40, hover: 66 }[v.type] || 46; }
function vehDamaged(v, D) { D = D || VEHICLES[v.type]; return !v.dead && v.hp > 0 && v.hp < D.hp * 0.3; }
function vehicleStep(v, D, thr, steer, brake, idle, dt) {
  const air = v.z > 0;
  const sf = clamp(Math.abs(v.fwd) / 110, 0, 1) * (v.fwd >= 0 ? 1 : -1);
  v.angle += steer * D.turn * sf * dt * (brake ? 1.3 : 1);
  const c = Math.cos(v.angle), s = Math.sin(v.angle);
  let fwd = v.vx * c + v.vy * s, side = -v.vx * s + v.vy * c;
  const bo = v.boostOn, maxS = D.maxSpeed * v.tMul * (bo ? BOOST.mul : 1) * (v.firing ? MINIGUN.slow : 1) * (vehDamaged(v, D) ? 0.78 : 1);
  const glide = v.surf === 'water' ? 0.45 : 1;   // 물 위에서는 오래 미끄러짐
  if (!air) {
    if (thr > 0) { if (fwd < maxS) fwd = Math.min(maxS, fwd + D.accel * (bo ? BOOST.accel : 1) * dt * (fwd < 0 ? 2.2 : 1) * (v.surf === 'ice' ? 0.5 : 1)); }
    else if (thr < 0) fwd -= (fwd > 20 ? D.accel * 1.7 : D.accel * 0.6) * dt * (v.surf === 'ice' ? 0.35 : 1);
    else if (idle) {
      // 하차/공회전 활주: 빠르고 가벼우며 마찰이 낮은 탈것일수록 운동량을 오래 유지하며 멀리 미끄러짐
      const gripK = clamp((D.grip * v.tGrip) / 4.5, 0.24, 1.02);
      const massK = clamp(0.66 + (D.mass || 1.5) * 0.24, 0.78, 1.45);
      const speedCarry = lerp(1.18, 0.44, clamp(Math.abs(fwd) / 520, 0, 1));
      fwd -= fwd * Math.min(1, 0.56 * gripK * massK * speedCarry * glide * dt * (v.surf === 'ice' ? 0.25 : 1));
      if (Math.abs(fwd) < 28) fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 55 * dt);
    } else fwd -= fwd * Math.min(1, 0.8 * glide * dt * (v.surf === 'ice' ? 0.3 : 1));
    if (brake) fwd -= fwd * Math.min(1, 2.4 * dt * (v.surf === 'ice' ? 0.3 : 1));
    if (fwd > maxS) fwd += (maxS - fwd) * Math.min(1, 4 * dt);
    if (fwd < -D.rev) fwd = -D.rev;
    side -= side * Math.min(1, (brake ? D.grip * 0.22 : D.grip * (idle ? 0.55 : 1)) * v.tGrip * dt);
  }
  v.vx = c * fwd - s * side; v.vy = s * fwd + c * side; v.fwd = fwd;
  v.x += v.vx * dt; v.y += v.vy * dt;
  if (!air && (brake || v.surf === 'ice') && Math.abs(side) > 60 && chance(0.5)) spawnP({ kind: 'smoke', x: v.x - c * D.len * 0.4, y: v.y - s * D.len * 0.4, vx: 0, vy: 0, life: 0.6, size: 8, size2: 20, alpha: 0.25, color: v.surf === 'ice' || v.surf === 'snow' ? 'snow' : 'dust', layer: 0 });
  vehicleSmash(v, D, air);
  // 장애물 / 다른 차량 충돌 (공중에서는 낮은 장애물 위로 통과)
  let cx = 0, cy = 0, hits = 0;
  for (const C of vehicleCircles(v)) {
    const p = { x: C.x, y: C.y };
    resolveCircle(p, C.r, air ? v.z + 10 : 0);
    if (p.x !== C.x || p.y !== C.y) { cx += p.x - C.x; cy += p.y - C.y; hits++; }
  }
  for (const o of vehicles) {
    if (o === v || o.dead || dist2(v.x, v.y, o.x, o.y) > 120 * 120 || Math.abs(o.z - v.z) > 30) continue;
    if (isBoat(v) !== isBoat(o) && (onBridge(v.x, v.y) || onBridge(o.x, o.y))) continue;   // 다리 위 차 ↔ 다리 밑 배
    for (const A of vehicleCircles(v)) for (const B of vehicleCircles(o)) {
      const dx = A.x - B.x, dy = A.y - B.y, rr = A.r + B.r, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), p = (rr - d) / d * 0.5; cx += dx * p; cy += dy * p; o.x -= dx * p; o.y -= dy * p; o.vx += (v.vx - o.vx) * 0.3; o.vy += (v.vy - o.vy) * 0.3; hits++; }
    }
  }
  v.x = clamp(v.x, 30, WORLD - 30); v.y = clamp(v.y, 30, WORLD - 30);
  if (hits) {
    v.x += cx; v.y += cy;
    const cl = Math.hypot(cx, cy);
    if (cl > 0.01) {
      const nx = cx / cl, ny = cy / cl, vn = v.vx * nx + v.vy * ny;
      if (vn < 0) {
        v.vx -= 1.3 * vn * nx; v.vy -= 1.3 * vn * ny;
        if (-vn > 130) {
          damageVehicle(v, (-vn - 130) * 0.1, null);
          Sfx.play('crash', v.x, v.y, Math.min(1, -vn / 300), 1200);
          sparkFx(v.x - nx * D.wid / 2, v.y - ny * D.wid / 2, nx, ny, 6);
          if (v.driver === player) shake(Math.min(10, -vn / 40));
        }
      }
      v.fwd = v.vx * Math.cos(v.angle) + v.vy * Math.sin(v.angle);
    }
  }
}
function vehicleEntities(v, D, drv) {
  const speed = Math.hypot(v.vx, v.vy);
  if (v.z > 24) return;
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground' || e.vehicle || e.elev) continue;
    if (Math.abs(e.x - v.x) > D.len || Math.abs(e.y - v.y) > D.len) continue;
    if (D.boat && onBridge(e.x, e.y)) continue;
    const pr = pushCircleOBB(e, PR, v.x, v.y, v.angle, D.len / 2, D.wid / 2);
    if (!pr) continue;
    resolveCircle(e, PR);
    const ownT = !v.driver && v.lastDriver === e ? game.time - (e.exitVT || -9) : 99;
    if (ownT < 0.45) continue;   // 막 내린 내 차: 잠깐은 아예 안 치임 (관성으로 같이 미끄러짐)
    if (speed > 110 && e.ramCd <= 0) {
      e.ramCd = 0.7;
      const src = drv || v.lastDriver || null;
      const own = ownT < 2.5;   // 막 내린 내 차에 치임: 피해 크게 줄임 (안 죽지는 않음)
      hurt(e, speed * D.ram * (own ? 0.25 : 1), src === e ? null : src, D.name, { ram: true, vx: v.vx, vy: v.vy });
      e.kx += pr.nx * speed * 0.9 + v.vx * 0.4; e.ky += pr.ny * speed * 0.9 + v.vy * 0.4;
      damageVehicle(v, 4, null);
      v.vx *= 0.82; v.vy *= 0.82;
      Sfx.play('thud', e.x, e.y, 1, 1000);
      bloodFx(e.x, e.y, v.vx, v.vy, 8);
    }
  }
}

// ---------- 안전 구역 ----------
function initZone() {
  const ic = world.isle || { cx: WORLD / 2, cy: WORLD / 2 }, cx = ic.cx + rand(-260, 260), cy = ic.cy + rand(-260, 260);
  let r = 0; for (const [x, y] of [[0, 0], [WORLD, 0], [0, WORLD], [WORLD, WORLD]]) r = Math.max(r, dist(cx, cy, x, y));
  zone = { x: cx, y: cy, r: r + 40, nx: cx, ny: cy, nr: 0, ox: cx, oy: cy, or: r, phase: 0, state: 'wait', t: PHASES[0].wait, total: PHASES[0].wait, dps: 0.8 };
  computeNextZone();
}
function computeNextZone() {
  const P = PHASES[zone.phase], nr = P.r;
  let nx = zone.x, ny = zone.y, best = Infinity;
  // 자기장은 섬 위로: 원 안의 바다 비율이 작아야 함 (첫 단계는 조금 더 너그럽게). 끝내 못 찾으면 바다가 가장 적은 후보
  const lim = zone.phase === 0 ? 0.4 : 0.25;
  for (let i = 0; i < 90; i++) {
    const p = randInCircle(zone.x, zone.y, Math.max(0, zone.r - nr) * (zone.phase === 0 ? 0.55 : 0.85));
    const m = Math.min(nr * 0.7, 900) + 150;
    if (p.x < m || p.y < m || p.x > WORLD - m || p.y > WORLD - m) continue;
    if (nr < 400 && inWater(p.x, p.y)) continue;
    if (world.landF && seaAt(p.x, p.y)) continue;
    const sf = zoneSeaFrac(p.x, p.y, nr);
    if (sf < best) { best = sf; nx = p.x; ny = p.y; }
    if (sf <= lim && (!world.landF || i >= 60 || (onMainland(p.x, p.y) && coastDist(p.x, p.y) >= Math.min(nr * 0.3, 600)))) break;
  }
  const d = dist(nx, ny, zone.x, zone.y);
  if (d > zone.r - nr && d > 0) { const k = Math.max(0, zone.r - nr) / d; nx = zone.x + (nx - zone.x) * k; ny = zone.y + (ny - zone.y) * k; }
  zone.nx = nx; zone.ny = ny; zone.nr = nr;
}
// 원 안 바다 비율 (가운데 + 동심원 3겹 표본)
function zoneSeaFrac(x, y, r) {
  if (!world.landF || r <= 0) return seaAt(x, y) ? 1 : 0;
  let n = 1, sea = seaAt(x, y) ? 1 : 0;
  for (const k of [0.35, 0.7, 0.98]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + k; n++; if (seaAt(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k)) sea++; }
  return sea / n;
}
function updateZone(dt) {
  const Z = zone;
  const prev = Z.t;
  Z.t -= dt;
  if (Z.state === 'wait') {
    if (!game.demo) {
      if (prev > 30 && Z.t <= 30) announce(Lg('30초 후 안전 구역이 줄어듭니다', 'Safe zone shrinks in 30 seconds'), '#9fe7ff');
      if (prev > 10 && Z.t <= 10) { announce(Lg('10초 후 안전 구역이 줄어듭니다!', 'Safe zone shrinks in 10 seconds!'), '#ffcf5c'); Sfx.play('zone'); }
    }
    if (Z.t <= 0) {
      const P = PHASES[Z.phase];
      Z.state = 'shrink'; Z.ox = Z.x; Z.oy = Z.y; Z.or = Z.r; Z.t = Z.total = P.shrink; Z.dps = P.dps;
      if (!game.demo) { announce(Lg('안전 구역이 줄어들고 있습니다!', 'The safe zone is shrinking!'), '#ff6b8a'); Sfx.play('zone'); }
    }
  } else if (Z.state === 'shrink') {
    const k = 1 - clamp(Z.t / Z.total, 0, 1);
    Z.x = lerp(Z.ox, Z.nx, k); Z.y = lerp(Z.oy, Z.ny, k); Z.r = lerp(Z.or, Z.nr, k);
    if (Z.t <= 0) {
      Z.x = Z.nx; Z.y = Z.ny; Z.r = Z.nr; Z.phase++;
      if (Z.phase < PHASES.length) {
        Z.state = 'wait'; Z.t = Z.total = PHASES[Z.phase].wait;
        computeNextZone(); onZonePhase(Z.phase);
        if (!game.demo) announce(Lg('다음 안전 구역이 지도에 표시되었습니다', 'Next safe zone marked on the map'), '#ffffff');
      } else { Z.state = 'done'; Z.t = Infinity; }
    }
  }
  const r2 = Z.r * Z.r;
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground') continue;
    if (dist2(e.x, e.y, Z.x, Z.y) > r2) { e.outZone = true; hurt(e, Z.dps * dt, null, Lg('자기장', 'The zone'), { zone: true, noArmor: true }); }
    else e.outZone = false;
  }
}
function onZonePhase(phase) {
  if (phase <= 4 && chance(phase === 0 ? 0.5 : 0.65)) game.rzAt = game.time + rand(12, Math.max(14, PHASES[phase].wait - 4));
  if (phase === 1 || phase === 3 || phase === 5) schedule(rand(4, 12), launchAirdrop);
  if (phase === PHASES.length - 2) startVehBoom();
  if (MUT.storm && phase >= 1 && phase <= 5) schedule(rand(14, 24), launchAirdrop);
  scheduleEvent(phase);
  if (MUT.chaos) scheduleEvent(phase);
}

// ---------- 폭격 구역 ----------
function startRedzone() {
  const r = 340;
  let p = null;
  for (let i = 0; i < 30; i++) {
    const c = randInCircle(zone.x, zone.y, Math.max(0, zone.r - r * 0.6));
    if (c.x > 200 && c.y > 200 && c.x < WORLD - 200 && c.y < WORLD - 200) { p = c; break; }
  }
  if (!p) return;
  redzone = { x: p.x, y: p.y, r, state: 'warn', t: 5.5, shellT: 0, dur: 9 };
  if (!game.demo) { announce(Lg('폭격 구역 발생! 지붕 있는 건물로 대피하세요', 'Red zone! Take cover under a roof'), '#ff5d5d', 4); Sfx.play('alarm'); }
}
function updateRedzone(dt) {
  if (game.rzAt && game.time >= game.rzAt) { game.rzAt = 0; if (!redzone) startRedzone(); }
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i]; s.t -= dt;
    if (s.t > 0) continue;
    shells.splice(i, 1);
    const b = buildingAt(s.x, s.y);
    if (b && b.roofStyle) {
      for (let k = 0; k < 6; k++) spawnP({ kind: 'smoke', x: s.x, y: s.y, vx: rand(-60, 60), vy: rand(-60, 60), drag: 2, life: 1, size: 14, size2: 40, alpha: 0.4, color: 'dust', layer: 1 });
      Sfx.play('bomb', s.x, s.y, 0.6, 2400); shake(clamp(10 - dist(s.x, s.y, cam.x, cam.y) / 80, 0, 6));
    } else explode(s.x, s.y, 95, 75, null, Lg('폭격', 'Bombardment'), { small: true });
  }
  if (!redzone) return;
  const R = redzone;
  R.t -= dt;
  if (R.state === 'warn') { if (R.t <= 0) { R.state = 'active'; R.t = R.dur; } }
  else {
    R.shellT -= dt;
    while (R.shellT <= 0) {
      R.shellT += rand(0.16, 0.34);
      const p = randInCircle(R.x, R.y, R.r);
      shells.push({ x: p.x, y: p.y, t: 1.1, max: 1.1 });
      if (chance(0.5)) Sfx.play('whistle', p.x, p.y, 0.7, 1500);
    }
    if (R.t <= 0) redzone = null;
  }
}

// ---------- 비행기 / 보급 ----------
function startPlane() {
  const a = rand(0, TAU), dx = Math.cos(a), dy = Math.sin(a), off = rand(-1500, 1500);
  const ic = world.isle || { cx: WORLD / 2, cy: WORLD / 2 }, cx = ic.cx - dy * off, cy = ic.cy + dx * off, L = WORLD * 0.85;
  plane = { x0: cx - dx * L, y0: cy - dy * L, dx, dy, len: L * 2, t: 0, speed: 560, x: 0, y: 0, tIn: 0.3, tOut: 0.7 };
  let tIn = null, tOut = null;
  for (let i = 0; i <= 600; i++) {
    const t = i / 600, x = plane.x0 + dx * plane.len * t, y = plane.y0 + dy * plane.len * t;
    if (x > 150 && x < WORLD - 150 && y > 150 && y < WORLD - 150 && coastDist(x, y) > -700) { if (tIn === null) tIn = t; tOut = t; }
  }
  if (tIn !== null) { plane.tIn = tIn; plane.tOut = tOut; }
  plane.t = Math.max(0, plane.tIn - 0.05);
  plane.x = plane.x0 + dx * plane.len * plane.t; plane.y = plane.y0 + dy * plane.len * plane.t;
}
function updatePlane(dt) {
  if (!plane) return;
  plane.t += plane.speed * dt / plane.len; plane.age = (plane.age || 0) + dt;
  plane.x = plane.x0 + plane.dx * plane.len * plane.t; plane.y = plane.y0 + plane.dy * plane.len * plane.t;
  if (plane.t >= plane.tOut) for (const e of entities) if (e.alive && e.state === 'plane') jumpFromPlane(e);
  if (plane.t > plane.tOut + 0.14) plane = null;
}
function launchAirdrop() {
  if (!zone) return;
  let p = null;
  for (let i = 0; i < 80; i++) {
    const c = randInCircle(zone.nx, zone.ny, Math.max(40, zone.nr * 0.7));
    if (circleFree(c.x, c.y, 42, 12) && !inWater(c.x, c.y)) { p = c; break; }
  }
  if (!p) return;
  const a = rand(0, TAU), dx = Math.cos(a), dy = Math.sin(a), L = WORLD * 0.9;
  planes.push({ x: p.x - dx * L, y: p.y - dy * L, dx, dy, speed: 820, tx: p.x, ty: p.y, dropped: false, life: (2 * L) / 820 + 1 });
  game.airdropsDone++;
  if (typeof REC !== 'undefined' && REC.on) recMajor('drop', p.x, p.y, Lg('보급품 투하', 'Airdrop'));
  if (!game.demo) announce(Lg('보급품 투하! 지도에 표시된 곳을 확인하세요', 'Airdrop incoming! Check the map'), '#ffcf5c', 3.5);
}
function updatePlanes(dt) {
  let near = null, nd = Infinity;
  for (let i = planes.length - 1; i >= 0; i--) {
    const pl = planes[i];
    pl.x += pl.dx * pl.speed * dt; pl.y += pl.dy * pl.speed * dt; pl.life -= dt;
    if (!pl.dropped && (pl.tx - pl.x) * pl.dx + (pl.ty - pl.y) * pl.dy <= 0) { pl.dropped = true; spawnDrop(pl.tx, pl.ty, pl.bounty); }
    if (pl.life <= 0) { planes.splice(i, 1); continue; }
    const d = dist(pl.x, pl.y, cam.x, cam.y); if (d < nd) { nd = d; near = pl; }
  }
  const src = (plane && !game.demo) ? plane : near;
  if (src && !game.demo) Sfx.setLoop('plane', true, { kind: 'plane', gain: 0.22, x: src.x, y: src.y, maxD: 3200 });
  else Sfx.setLoop('plane', false);
}
function spawnDrop(x, y, bounty) {
  const own = bounty && bounty !== true ? bounty : null;
  const d = { x, y, z: 1, landed: false, opened: false, obstacle: null, flareT: 0, sway: rand(0, TAU), special: !!bounty, owner: own, lockT: 0 };
  drops.push(d);
  if (bounty) { if (own && own.ai && own.alive) own.ai.airdrop = d; return; }   // 현상금 보급: 처치한 봇만 바로 노림
  for (const e of entities) if (e.alive && e.ai && e !== player && e.state === 'ground' && dist(e.x, e.y, x, y) < 1600 && chance(e.ai.aggro * 0.85)) e.ai.airdrop = d;
}
function updateDrops(dt) {
  for (const d of drops) {
    if (!d.landed) {
      d.z -= dt / (d.special ? 3 : 7); d.sway += dt * 1.4;
      if (d.z <= 0) {
        d.z = 0; d.landed = true; d.lockT = game.time + 10;
        d.obstacle = addObstacle({ type: 'airdrop', shape: 'rect', x: d.x - 32, y: d.y - 32, w: 64, h: 64 });
        for (const e of entities) if (e.alive && e.state === 'ground' && !e.vehicle && !e.elev) resolveEntity(e);
        for (const v of vehicles) if (!v.dead && dist(v.x, v.y, d.x, d.y) < 70) damageVehicle(v, 999, null);
        for (const L of loots) if (Math.abs(L.x - d.x) < 44 && Math.abs(L.y - d.y) < 44) L.settle = true;
        Sfx.play('thud', d.x, d.y, 1, 2200);
        for (let i = 0; i < 14; i++) { const a = rand(0, TAU); spawnP({ kind: 'smoke', x: d.x, y: d.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, drag: 2.5, life: 1, size: 12, size2: 34, alpha: 0.4, color: 'dust', layer: 1 }); }
        shake(clamp(12 - dist(d.x, d.y, cam.x, cam.y) / 80, 0, 8));
      }
    } else if (!d.opened) {
      d.flareT -= dt;
      if (d.flareT <= 0) { d.flareT = 0.08; spawnP({ kind: 'smoke', x: d.x + 26, y: d.y - 26, vx: rand(-10, 10) + 18, vy: rand(-35, -20), drag: 0.3, life: 2.6, size: 6, size2: 30, alpha: 0.55, color: 'red', layer: 1 }); }
    }
  }
}
// 현상금 보급은 떨어진 뒤 10초 동안 처치한 사람만 열 수 있음
function dropLocked(d, e) { return !!(d.special && d.owner && d.owner !== e && d.owner.alive && game.time < d.lockT); }
function openDrop(d, e) {
  if (!d.landed || d.opened) return false;
  if (dropLocked(d, e)) { if (isPlayerView(e)) { toast(Lg(`${d.owner.name}의 보상 — ${Math.ceil(d.lockT - game.time)}초 뒤 열림`, `${d.owner.name}'s reward — opens in ${Math.ceil(d.lockT - game.time)}s`), '#ffcf5c'); Sfx.play('dry'); } return false; }
  d.opened = true;
  if (d.obstacle) removeObstacle(d.obstacle);
  const items = airdropItems();
  if (d.special) { items.push({ kind: 'heal', id: 'medkit', n: 1 }, rollItem('gadget')); }
  items.forEach((it, i) => { const a = i / items.length * TAU + rand(-0.2, 0.2), sp = rand(90, 140); dropItem(d.x, d.y, it, Math.cos(a) * sp, Math.sin(a) * sp); });
  Sfx.play('open', d.x, d.y, 1, 1500);
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU); spawnP({ kind: 'spark', x: d.x, y: d.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, drag: 3, life: 0.5, color: '#ffe08a', layer: 1 }); }
  if (isPlayerView(e)) toast(Lg('보급상자를 열었습니다!', 'Airdrop opened!'), '#ffcf5c');
  return true;
}

// ---------- 기타 갱신 ----------
function updatePending(dt) {
  if (!pending.length) return;
  for (const p of pending) p.t -= dt;
  const due = pending.filter(p => p.t <= 0);
  if (!due.length) return;
  pending = pending.filter(p => p.t > 0);
  for (const p of due) p.fn();
}
// 멈춘 아이템이 아직 안 뒤진 수색 지점 위에 있으면 살짝 옆으로 (가려서 못 뒤지는 일 없게)
function nudgeOffCache(L) {
  for (const c of world.caches) {
    if (c.opened) continue;
    const dx = L.x - c.x, dy = L.y - c.y, d = Math.hypot(dx, dy);
    if (d >= 40 || (L.nudges = (L.nudges || 0) + 1) > 3) continue;   // 벽에 막히면 세 번까지만
    const a = d > 1 ? Math.atan2(dy, dx) : rand(0, TAU);
    L.vx = Math.cos(a) * 240; L.vy = Math.sin(a) * 240; L.settle = true; L.offC = false;
    return;
  }
}
function updateLoots(dt) {
  const f = Math.exp(-5 * dt);
  for (const L of loots) {
    L.age += dt;
    if (L.noAuto && (!L.noAuto.alive || dist2(L.x, L.y, L.noAuto.x, L.noAuto.y) > 85 * 85)) L.noAuto = null;
    if (L.settle || L.vx * L.vx + L.vy * L.vy > 4) {
      L.x += L.vx * dt; L.y += L.vy * dt; L.vx *= f; L.vy *= f;
      resolveCircle(L, 10);
      if (L.vx * L.vx + L.vy * L.vy <= 4) { L.settle = false; L.offC = false; }
    }
    if (!L.offC && L.vx * L.vx + L.vy * L.vy <= 4) { L.offC = true; nudgeOffCache(L); }
  }
}
function updateMisc(dt, dtReal) {
  for (let i = pings.length - 1; i >= 0; i--) { pings[i].t -= dt; if (pings[i].t <= 0) pings.splice(i, 1); }
  if (pings.length > 40) pings.splice(0, pings.length - 40);
  for (let i = dmgTexts.length - 1; i >= 0; i--) { const d = dmgTexts[i]; d.age += dtReal; d.y -= 34 * dtReal; if (d.age > 0.9) dmgTexts.splice(i, 1); }
  for (let i = killFeed.length - 1; i >= 0; i--) { killFeed[i].t -= dtReal; if (killFeed[i].t <= 0) killFeed.splice(i, 1); }
}
