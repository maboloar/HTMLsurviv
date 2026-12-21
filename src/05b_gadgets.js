// ================= 수직 요소 / 특수 장비 / 미사일 / 영혼 교환 =================
let missiles = [], orbs = [], barricades = [];
const TOWER_Z = 130;

// ---------- 감시탑 ----------
function towerNear(e, r) { for (const t of world.towers) if (dist(e.x, e.y, t.ladder.x, t.ladder.y) < r) return t; return null; }
function climbTower(e, t) {
  if (!canAct(e) || e.elev || e.cook || (t.occupant && t.occupant.alive && t.occupant !== e && t.occupant.elev === t)) return false;
  t.occupant = e; e.elev = t; e.x = t.x; e.y = t.y + 18; e.vx = e.vy = e.kx = e.ky = 0; e.heal = null;
  if (isPlayerView(e)) { Sfx.play('climb'); toast(hopAllowed() ? Lg('F로 내려가기 · SPACE로 뛰어내리기', 'F to climb down · SPACE to jump off') : Lg('F로 내려가기', 'F to climb down'), '#9fe7ff'); }
  return true;
}
function descendTower(e) {
  const t = e.elev; if (!t) return;
  if (t.occupant === e) t.occupant = null;
  e.elev = null; e.x = t.ladder.x; e.y = t.ladder.y; e.vx = e.vy = 0;
  resolveEntity(e);
  if (isPlayerView(e)) Sfx.play('climb');
}
// 감시탑에서 뛰어내리기 (2.5D에서 SPACE): 바라보는 쪽으로 뛰어내림, 아주 약한 낙하 피해 (v6.6)
const TOWER_LEAP = { out: 150, dur: 0.7, h: 36, dmg: [5, 8] };
function canTowerLeap(e) { return hopAllowed() && e.alive && !!e.elev && e.state === 'ground' && !e.heal && !e.cook && !e.vehicle; }
function towerLeap(e, a) {
  if (!canTowerLeap(e)) return false;
  const t = e.elev; if (a == null) a = e.angle;
  const ok = (x, y) => x > 60 && y > 60 && x < WORLD - 60 && y < WORLD - 60 && !circleBlocked(x, y, PR + 4) && !deepSea(x, y);
  let tx = null, ty = null;
  find: for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) for (const d of [t.s / 2 + TOWER_LEAP.out, t.s / 2 + 90, t.s / 2 + 210]) {
    const x = t.x + Math.cos(a + da) * d, y = t.y + Math.sin(a + da) * d;
    if (ok(x, y)) { tx = x; ty = y; break find; }
  }
  if (tx == null) return false;
  if (t.occupant === e) t.occupant = null;
  e.elev = null; e.state = 'jump'; e.hop = null;
  e.jump = { sx: e.x, sy: e.y, tx, ty, t: 0, dur: TOWER_LEAP.dur, h: TOWER_LEAP.h, z0: TOWER_Z, leap: true };
  Sfx.play('jump', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
  return true;
}
function clampToTower(e) { const t = e.elev, m = t.s / 2 - PR + 2; e.x = clamp(e.x, t.x - m, t.x + m); e.y = clamp(e.y, t.y - m, t.y + m); }

// ---------- 점프 패드 ----------
function launchFromPad(e, p) {
  if (e.cook) e.cook = null;
  e.heal = null; e.state = 'jump'; // 재장전은 점프 중에도 계속
  const lg = MUT.lowgrav, k = lg ? 1.35 : 1;
  const tx = clamp(p.x + (p.tx - p.x) * k, 200, WORLD - 200), ty = clamp(p.y + (p.ty - p.y) * k, 200, WORLD - 200);
  e.jump = { sx: e.x, sy: e.y, tx: tx + rand(-50, 50), ty: ty + rand(-50, 50), t: 0, dur: (1.1 + p.d / 1900) * (lg ? 1.5 : 1), h: (260 + p.d * 0.15) * (lg ? 1.7 : 1) };
  Sfx.play('pad', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 1600);
  for (let i = 0; i < 12; i++) { const a = rand(0, TAU); spawnP({ kind: 'spark', x: p.x, y: p.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, drag: 3, life: 0.4, color: '#7df9ff', layer: 1 }); }
}
function updateJump(e, dt) {
  const j = e.jump, t = Math.min(1, (j.t += dt / j.dur));
  e.x = lerp(j.sx, j.tx, t); e.y = lerp(j.sy, j.ty, t); e.z = (j.z0 || 0) * (1 - t * t) + 4 * j.h * t * (1 - t);
  e.vx = (j.tx - j.sx) / j.dur; e.vy = (j.ty - j.sy) / j.dur;
  e.angle = Math.atan2(e.vy, e.vx);
  if (t >= 1) {
    e.jump = null; e.z = 0; land(e);
    if (j.leap && e.alive) { hurt(e, rand(TOWER_LEAP.dmg[0], TOWER_LEAP.dmg[1]), null, Lg('낙하', 'Fall'), { noArmor: true, fall: true }); if (isPlayerView(e)) shake(3); }
  }
}
function checkPads(e) {
  for (const p of world.pads) if (dist2(e.x, e.y, p.x, p.y) < 26 * 26) { launchFromPad(e, p); return true; }
  return false;
}

// ---------- 특수 장비 ----------
function useGadget(e, tx, ty) {
  const gd = e.inv.gadget;
  if (!gd || gd.n <= 0 || (!canAct(e) && !e.elev) || e.cook || (e.gadgetCd || 0) > game.time) return false;
  let ok = false;
  if (gd.id === 'drone') ok = isPlayerView(e) && startDrone(e);
  else if (gd.id === 'swap') ok = fireOrb(e, swapTarget(e));
  else if (gd.id === 'aimbot') { e.aimT = game.time + AIMBOT_T; e.aimLock = null; ok = true; Sfx.play('lock', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 700); if (isPlayerView(e)) toast(Lg('자동 조준 8초 — 커서를 적 근처에 두고 쏘세요', 'Auto-aim for 8s — point near an enemy and fire'), '#ff5a5a'); }
  else if (gd.id === 'barricade') ok = placeBarricade(e);
  else if (gd.id === 'tracker') ok = fireDart(e);
  else if (gd.id === 'grapple') ok = fireGrapple(e, tx);
  else if (gd.id === 'adrenaline') ok = activateAdrenaline(e);
  else if (gd.id === 'cloak') {
    e.cloakT = game.time + 7; ok = true;
    Sfx.play('cloak', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 700);
    for (let i = 0; i < 14; i++) { const a = rand(0, TAU); spawnP({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, drag: 4, life: 0.5, color: '#7dffcf', layer: 1 }); }
    if (isPlayerView(e)) toast(Lg('광학 위장 7초 — 공격하면 해제됩니다', 'Optical camo for 7s — attacking breaks it'), '#7dffcf');
  }
  if (ok) { gd.n--; if (gd.n <= 0) e.inv.gadget = null; e.gadgetCd = game.time + 0.6; e.heal = null; e.grappleAim = false; }
  return ok;
}
function isCloaked(e) { return e.cloakT > game.time; }
function breakCloak(e) {
  if (e.shieldT > game.time) { e.shieldT = 0; if (e.invulnT > game.time) e.invulnT = 0; }
  if (e.cloakT > game.time) { e.cloakT = 0; Sfx.play('decloak', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.8, 700); }
}
function placeBarricade(e) {
  const a = e.angle, c = Math.cos(a), s = Math.sin(a), horiz = Math.abs(s) > Math.abs(c);
  const px = e.x + c * 58, py = e.y + s * 58, w = horiz ? 92 : 18, h = horiz ? 18 : 92, x = px - w / 2, y = py - h / 2;
  let blocked = e.elev || x < 20 || y < 20 || x + w > WORLD - 20 || y + h > WORLD - 20;
  for (const o of queryRect(x - 2, y - 2, x + w + 2, y + h + 2)) if (!o.dead) { if (o.shape === 'rect' ? (x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y) : dist2(clamp(o.x, x, x + w), clamp(o.y, y, y + h), o.x, o.y) < o.r * o.r) blocked = true; }
  for (const o of entities) if (o.alive && o.state === 'ground' && dist2(clamp(o.x, x, x + w), clamp(o.y, y, y + h), o.x, o.y) < PR * PR) blocked = true;
  for (const v of vehicles) if (!v.dead && dist(v.x, v.y, px, py) < 70) blocked = true;
  if (blocked) { if (isPlayerView(e)) toast(Lg('설치할 공간이 없습니다', 'No room to deploy'), '#ff9f6b'); return false; }
  const o = addObstacle(makeBarricade(x, y, horiz));
  o.expire = game.time + 75; barricades.push(o);
  Sfx.play('deploy', isPlayerView(e) ? null : px, isPlayerView(e) ? null : py, 1, 900);
  sparkFx(px, py, -c, -s, 8, '#dfe6ee');
  return true;
}
function updateBarricades() {
  for (let i = barricades.length - 1; i >= 0; i--) {
    const o = barricades[i];
    if (o.dead) { barricades.splice(i, 1); continue; }
    if (game.time > o.expire) { removeObstacle(o); barricades.splice(i, 1); chipFx(o.x + o.w / 2, o.y + o.h / 2, 0, 1, 8, ['#9aa3ad', '#6c737c']); }
  }
}

// ---------- 정찰 드론 ----------
function startDrone(e) {
  if (game.drone || e.elev) return false;
  game.drone = { x: e.x, y: e.y, t: 10, max: 10, spotT: 0, found: 0 };
  e.moveX = 0; e.moveY = 0;
  Sfx.play('drone');
  toast(Lg('드론 조종: WASD 이동 · E 또는 RMB로 복귀', 'Drone: WASD to fly · E or RMB to return'), '#9fe7ff');
  return true;
}
function endDrone(reason) {
  if (!game.drone) return;
  const n = game.drone.found;
  game.drone = null;
  Sfx.setLoop('drone', false);
  toast(reason || (n ? Lg(`드론 복귀 · 적 ${n}명 위치 표시`, `Drone returned · ${n} enemies marked`) : Lg('드론 복귀', 'Drone returned')), '#9fe7ff');
}
function updateDrone(dt) {
  const d = game.drone; if (!d) return;
  if (!player.alive || player.state !== 'ground') { endDrone(); return; }
  d.t -= dt;
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const l = Math.hypot(mx, my); if (l > 0) { mx /= l; my /= l; }
  if (game.paused || game.overlayShown) { mx = 0; my = 0; }
  d.x = clamp(d.x + mx * 560 * dt, 0, WORLD); d.y = clamp(d.y + my * 560 * dt, 0, WORLD);
  const dd = dist(d.x, d.y, player.x, player.y); if (dd > 2000) { d.x = player.x + (d.x - player.x) * 2000 / dd; d.y = player.y + (d.y - player.y) * 2000 / dd; }
  d.spotT -= dt;
  if (d.spotT <= 0) {
    d.spotT = 0.25;
    let newly = 0;
    for (const e of entities) if (e !== player && e.alive && e.state !== 'plane' && dist2(e.x, e.y, d.x, d.y) < 1000 * 1000) {
      if (!(e.spottedT > game.time)) { d.found++; newly++; }
      e.spottedT = game.time + 15;
    }
    if (newly > 0) for (let k = 0; k < Math.min(newly, 8); k++) {
      if (k === 0) Sfx.play('droneDing');
      else schedule(k * 0.075, () => { if (game.drone) Sfx.play('droneDing'); });
    }
  }
  Sfx.setLoop('drone', true, { kind: 'engine', gain: 0.07, freq: 190, cut: 2400 });
  if (d.t <= 0) endDrone();
}

// ---------- 영혼 교환 ----------
function fireOrb(e, tgt) {
  const a = tgt ? Math.atan2(tgt.y - e.y, tgt.x - e.x) : e.angle;
  orbs.push({ target: tgt || null, x: e.x + Math.cos(a) * (PR + 8), y: e.y + Math.sin(a) * (PR + 8), vx: Math.cos(a), vy: Math.sin(a), spd: 780, trav: 0, range: 700, owner: e, high: !!(e.elev || e.aimHigh) });
  Sfx.play('orb', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 1200);
  breakCloak(e);
  return true;
}
function updateOrbs(dt) {
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i], step = o.spd * dt, dx = o.vx * step, dy = o.vy * step;
    let bt = Infinity, hitE = null;
    const r = raycast(o.x, o.y, o.x + dx, o.y + dy, o.high ? tallFilter : null);
    if (r) bt = r.t;
    for (const e of entities) {
      if (e === o.owner || !e.alive || e.state !== 'ground' || e.vehicle) continue;
      const t = rayCircle(o.x, o.y, dx, dy, e.x, e.y, PR + 5);
      if (t < bt) { bt = t; hitE = e; }
    }
    if (bt <= 1) {
      o.x += dx * bt; o.y += dy * bt;
      if (hitE && o.owner.alive) swapSouls(o.owner, hitE);
      else orbFizzle(o);
      orbs.splice(i, 1); continue;
    }
    o.x += dx; o.y += dy; o.trav += step;
    // 잠근 대상을 쫓아감 (초당 4.2rad까지 꺾음) · 대상이 사라지거나 숨으면 그대로 직진
    const T = o.target;
    if (T && T.alive && T.state === 'ground' && !T.vehicle && !isCloaked(T)) {
      const want = Math.atan2(T.y - o.y, T.x - o.x), cur = Math.atan2(o.vy, o.vx), na = cur + clamp(angDiff(cur, want), -4.2 * dt, 4.2 * dt);
      o.vx = Math.cos(na); o.vy = Math.sin(na);
    } else o.target = null;
    if (chance(0.7)) spawnP({ kind: 'spark', x: o.x, y: o.y, vx: rand(-40, 40), vy: rand(-40, 40), drag: 3, life: 0.35, color: '#d3a6ff', layer: 1 });
    if (o.trav > o.range) { orbFizzle(o); orbs.splice(i, 1); }
  }
}
function orbFizzle(o) {
  for (let i = 0; i < 10; i++) { const a = rand(0, TAU); spawnP({ kind: 'spark', x: o.x, y: o.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, drag: 4, life: 0.4, color: '#c27dff', layer: 1 }); }
  Sfx.play('fizzle', o.x, o.y, 0.8, 900);
}
function resetAITransient(ai) {
  ai.target = null; ai.visible = false; ai.lastSeen = null; ai.path = null; ai.dest = null; ai.destLoot = null; ai.destCrate = null;
  ai.zoneDest = null; ai.threat = null; ai.towerGo = null; ai.vehGo = null; ai.lockT = 0; ai.reactT = 0.8;
}
function swapSouls(a, b) {
  if (!a.alive || !b.alive || a.vehicle || b.vehicle || a.state !== 'ground' || b.state !== 'ground') return false;
  const wasA = player === a, wasB = player === b;
  for (const f of ['name', 'isBot', 'ai', 'kills', 'dmg']) { const t = a[f]; a[f] = b[f]; b[f] = t; }
  for (const e of [a, b]) {
    e.heal = null; e.cook = null; e.lock = null; e.invulnT = game.time + 1.2;
    const g = curGun(e); if (g) g.reloadT = 0;
    if (e.ai) resetAITransient(e.ai);
    e.moveX = 0; e.moveY = 0;
    for (let i = 0; i < 22; i++) { const an = rand(0, TAU), sp = rand(60, 260); spawnP({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 3, life: 0.7, color: pick(['#c27dff', '#f0d6ff', '#7d5cff']), layer: 1 }); }
    spawnP({ kind: 'ring', x: e.x, y: e.y, life: 0.6, size: 10, size2: 110, color: 'rgba(194,125,255,0.9)', width: 5, layer: 1 });
    Sfx.play('swap', e.x, e.y, 1, 1600);
  }
  if (wasA) player = b; else if (wasB) player = a;
  // 훈련장: 연습 봇 표시(trBot)는 '몸'이 아니라 '조종자'를 따라감 → B로 봇을 없애도 플레이어는 남음
  if (game.training && TRAIN && (wasA || wasB)) {
    const me = player, other = wasA ? a : b;
    if (me.trBot) {
      me.trBot = false; me.noDrop = false; other.trBot = true; other.noDrop = true;
      const i = TRAIN.bots.indexOf(me); if (i >= 0) TRAIN.bots[i] = other;
    }
  }
  if (game.bounty === a) game.bounty = b; else if (game.bounty === b) game.bounty = a;
  killFeed.unshift({ k: b.name, v: a.name, w: Lg('영혼 교환', 'Soul Swap'), t: 7, kp: wasA || wasB, vp: false, swap: true });
  if (killFeed.length > 6) killFeed.length = 6;
  if (wasA || wasB) {
    hud.swapFx = 1;
    Sfx.play('swap');
    if (wasA) toast(Lg(`영혼 교환! 이제 ${b.name === player.name ? '새 몸' : ''}이 당신입니다 — 체력 ${Math.ceil(player.hp)}`, `Soul swapped! New body — HP ${Math.ceil(player.hp)}`), '#d3a6ff');
    else announce(Lg(`${a.name}에게 몸을 빼앗겼다!`, `${a.name} stole your body!`), '#d3a6ff', 3.5);
  }
  return true;
}

// ---------- 추적 미사일 ----------
function isConcealed(t) {
  if (t.building && t.building.roofStyle) return true;
  if (t.bush || t.field || isCloaked(t)) return true;
  for (const s of smokes) if (s.r > 40 && dist2(t.x, t.y, s.x, s.y) < (s.r * 0.8) ** 2) return true;
  return false;
}
// 추적 미사일 내구도: 소총 3~4발, 산탄 1~2발, 저격 1발이면 그 자리에서 폭발
const MSL_HP = 55;
function shootMissile(k, b, hx, hy) {
  const m = missiles[k];
  m.hp -= Math.max(8, b.dmg || 10); m.hitT = 0.12;
  sparkFx(hx, hy, -b.vx, -b.vy, 3); Sfx.play('metal', hx, hy, 0.6, 900);
  if (isPlayerView(b.owner)) hud.hitmark = 0.2;
  if (m.hp > 0) return false;
  detonateMissile(k);
  if (isPlayerView(b.owner)) { toast(Lg('미사일 격추!', 'Missile shot down!'), '#7dff8a'); hud.hitmark = 0.3; }
  return true;
}
// 미사일이 부딪히는 물체: 낮은 엄폐물·폭발 드럼통·상자도 맞음 (깨진 창틀·덤불 제외)
const mslBlock = o => !o.dead && o.height >= 28 && !(o.type === 'window' && o.broken);
// 발사 지점이 벽 너머로 나가지 않게: 몸 → 총구 사이가 막히면 막힌 곳 바로 앞에서 시작 (첫 프레임에 그 자리에서 터짐)
function mslSpawnPt(x0, y0, a, len) {
  const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len, h = raycast(x0, y0, x1, y1, mslBlock);
  if (!h) return { x: x1, y: y1 };
  const k = Math.max(0, h.t - 4 / len);
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k };
}
function spawnMissile(e, target) {
  const a = e.angle, sp = e.elev ? { x: e.x + Math.cos(a) * (PR + 30), y: e.y + Math.sin(a) * (PR + 30) } : mslSpawnPt(e.x, e.y, a, PR + 30);
  missiles.push({ x: sp.x, y: sp.y, a, spd: 380, target: target || null, owner: e, life: 5.5, lost: !target, trailT: 0, z: e.elev ? TOWER_Z + 20 : 26, armT: 0.25, beepT: 0, hp: MSL_HP, hitT: 0 });
  Sfx.play('launch', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 2600);
  breakCloak(e);
}
function updateMissiles(dt) {
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    m.life -= dt; m.armT -= dt; m.spd = Math.min(680, m.spd + 650 * dt);
    m.hitT -= dt;
    // 맞은 미사일은 검은 연기를 끌며 흔들림 (몇 발 더 맞히면 터진다는 신호)
    if (m.hp < MSL_HP && Math.random() < dt * 30) { m.a += rand(-0.25, 0.25) * (1 - m.hp / MSL_HP) * dt * 10; spawnP({ kind: 'smoke', x: m.x, y: m.y, vx: rand(-20, 20), vy: rand(-20, 20), drag: 1, life: 0.8, size: 5, size2: 16, alpha: 0.6, color: 'dark', layer: 1 }); }
    if (!m.lost) {
      const t = m.target;
      if (t && t.alive && t.state === 'ground' && !isConcealed(t)) {
        const want = Math.atan2(t.y - m.y, t.x - m.x), d = angDiff(m.a, want);
        m.a += clamp(d, -2.6 * dt, 2.6 * dt);
        if (t === player && !game.demo) { m.beepT -= dt; if (m.beepT <= 0) { m.beepT = clamp(dist(m.x, m.y, t.x, t.y) / 1600, 0.12, 0.5); Sfx.play('beep'); } }
      } else {
        m.lost = true;
        if (t === player && !game.demo && t.alive) toast(Lg('미사일 추적을 따돌렸습니다!', 'You shook off the missile!'), '#7dff8a');
      }
    }
    const step = m.spd * dt, dx = Math.cos(m.a) * step, dy = Math.sin(m.a) * step;
    const hit = m.z > 60 ? raycast(m.x, m.y, m.x + dx, m.y + dy, o => o.height >= 60 && !o.dead) : raycast(m.x, m.y, m.x + dx, m.y + dy, mslBlock);
    let bt = hit ? hit.t : Infinity, hitV = null;
    for (const e of entities) {
      if (!e.alive || e.state !== 'ground' || (e === m.owner && m.armT > 0)) continue;
      const tt = rayCircle(m.x, m.y, dx, dy, e.x, e.y, PR + 6); if (tt < bt) bt = tt;
    }
    for (const v of vehicles) {
      if (v.dead || (v.driver === m.owner && m.armT > 0)) continue;
      const D = VEHICLES[v.type]; if (Math.abs(v.x - m.x) > step + D.len || Math.abs(v.y - m.y) > step + D.len) continue;
      const tt = rayOBB(m.x, m.y, dx, dy, v.x, v.y, v.angle, D.len / 2, D.wid / 2); if (tt < bt) { bt = tt; hitV = v; }
    }
    if (bt <= 1 || m.life <= 0 || m.x < 0 || m.y < 0 || m.x > WORLD || m.y > WORLD) {
      const k = Math.min(1, bt);
      missiles.splice(i, 1);
      if (hitV) damageVehicle(hitV, 95 * (VEHICLES[hitV.type].armor ? 1.65 : 1), m.owner);
      explode(m.x + dx * (k === Infinity ? 0 : k), m.y + dy * (k === Infinity ? 0 : k), 120, 80, m.owner, Lg('추적 미사일', 'Homing Missile'), { vehMul: 2.2, armorMul: 1.65 });
      continue;
    }
    m.x += dx; m.y += dy;
    m.trailT -= dt;
    if (m.trailT <= 0) {
      m.trailT = 0.025;
      spawnP({ kind: 'smoke', x: m.x - Math.cos(m.a) * 14, y: m.y - Math.sin(m.a) * 14, vx: rand(-12, 12), vy: rand(-12, 12), drag: 1, life: 1.1, size: 5, size2: 18, alpha: 0.45, layer: 1 });
      spawnP({ kind: 'fire', x: m.x - Math.cos(m.a) * 12, y: m.y - Math.sin(m.a) * 12, vx: 0, vy: 0, life: 0.12, size: 9, size2: 3, layer: 1 });
    }
  }
}
function detonateMissile(i) {
  const m = missiles[i]; missiles.splice(i, 1);
  explode(m.x, m.y, 110, 70, m.owner, Lg('추적 미사일', 'Homing Missile'), { vehMul: 2.0, armorMul: 1.5 });
}
const SWAP_LOCK = 0.35, AIMBOT_T = 8;
// 커서 근처에서 잠글 수 있는 적
function cursorTarget(e, rad) {
  const w = screenToWorld(mouse.x, mouse.y, e.elev ? TOWER_Z + 16 : 16);
  let cand = null, bd = rad;
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || o.dummy && !game.training || isConcealed(o) || isHiddenFrom(o, e)) continue;
    const d = dist(o.x, o.y, w.x, w.y);
    if (d < bd && dist(e.x, e.y, o.x, o.y) < 1600 && hasLOS(e.x, e.y, o.x, o.y, true, !!(e.elev || o.elev))) { bd = d; cand = o; }
  }
  return cand;
}
function swapTarget(e) {
  if (e.ai) { const T = e.ai.target; return T && T.alive && e.ai.visible ? T : null; }
  return e.gLock && e.gLock.t >= SWAP_LOCK && e.gLock.target.alive ? e.gLock.target : null;
}
function aimbotOn(e) { return (e.aimT || 0) > game.time; }
// 자동 조준: 총구 방향을 잠근 적(+이동 예측)으로
function aimbotAngle(e, spd) {
  const T = e.aimLock;
  if (!aimbotOn(e) || !T || !T.alive || T.state !== 'ground') return null;
  const lt = dist(e.x, e.y, T.x, T.y) / (spd || 2000);
  return Math.atan2(T.y + T.vy * lt - e.y, T.x + T.vx * lt - e.x);
}
// 플레이어 락온 갱신
function updatePlayerLock(e, dt) {
  // 영혼 교환기: 장비가 있으면 커서 근처 적을 0.35초 겨눠 잠금
  const gd = e.inv.gadget;
  if (gd && gd.id === 'swap' && gd.n > 0 && e.swapAim && !e.vehicle && e.state === 'ground') {   // T로 켰을 때만 대상 잠금
    const c = cursorTarget(e, 150);
    if (c && e.gLock && e.gLock.target === c) { const b = e.gLock.t; e.gLock.t += dt; if (b < SWAP_LOCK && e.gLock.t >= SWAP_LOCK) Sfx.play('lock'); }
    else e.gLock = c ? { target: c, t: 0 } : null;
  } else { e.gLock = null; if (!gd || gd.id !== 'swap' || gd.n <= 0 || e.vehicle || !e.alive) e.swapAim = false; }
  // 자동 조준: 지연 없이 즉시 잠금, 커서가 크게 벗어나기 전까지 유지
  if (aimbotOn(e)) {
    const keep = e.aimLock && e.aimLock.alive && cursorTarget(e, 320) === e.aimLock;
    if (!keep) e.aimLock = cursorTarget(e, 200);
  } else e.aimLock = null;
  const g = curGun(e);
  if (!g || !GUNS[g.id].missile || g.reloadT > 0 || g.mag <= 0) { e.lock = null; return; }
  const w = screenToWorld(mouse.x, mouse.y, e.elev ? TOWER_Z + 16 : 16);
  let cand = null, bd = 130;
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || isConcealed(o) || isHiddenFrom(o, e)) continue;
    const d = dist(o.x, o.y, w.x, w.y);
    if (d < bd && dist(e.x, e.y, o.x, o.y) < 1600 && hasLOS(e.x, e.y, o.x, o.y, true, !!(e.elev || o.elev))) { bd = d; cand = o; }
  }
  if (cand && e.lock && e.lock.target === cand) {
    const before = e.lock.t; e.lock.t += dt;
    if (before < 0.6 && e.lock.t >= 0.6) Sfx.play('lock');
  } else e.lock = cand ? { target: cand, t: 0 } : null;
}
