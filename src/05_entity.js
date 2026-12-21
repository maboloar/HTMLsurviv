// ================= 엔티티 / 전투 / 인벤토리 =================
let entities = [], bullets = [], loots = [], vehicles = [], grenades = [], smokes = [], particles = [], decals = [];
let dmgTexts = [], killFeed = [], planes = [], drops = [], shells = [], pending = [], pings = [];
let player = null, plane = null, zone = null, redzone = null;
let EID = 1, LID = 1;
const OUTFITS = ['#e76f51', '#f4a261', '#2a9d8f', '#9b5de5', '#f15bb5', '#90be6d', '#e9c46a', '#adb5bd', '#ef476f', '#06d6a0', '#ff9f1c', '#8d99ae', '#c77dff', '#80ed99', '#ffadad', '#b5838d'];
const SKINS = ['#f6d1a8', '#eabf91', '#d6a27a', '#b9825c', '#8d5a3b', '#f1c7a1'];

const game = {
  demo: true, time: 0, paused: false, finished: false, playerDead: false, winner: null,
  timeScale: 1, slowT: 0, slowScale: 1, overlayT: -1, overlayKind: null, overlayShown: false,
  spectate: null, spectating: false, fullmap: false, autopilot: true,
  streak: 0, lastKillT: -99, deathInfo: null, shotsFired: 0, shotsHit: 0, st: { walk: 0, drive: 0, heals: 0, throws: 0, longKill: 0, guns: {}, firstKillT: 0 },
  demoRestartT: 0, lastTown: null, airdropsDone: 0, endT: 0,
  drone: null, bounty: null, events: [], eventT: 0, view3d: false,
};
const hud = { hitmark: 0, killmark: 0, dmgFlash: 0, indicators: [], killNotice: null, banners: [], toast: '', toastT: 0, town: '', townT: 0, healFx: 0, swapFx: 0 };

function makeEntity(name, isBot) {
  const e = {
    id: EID++, name, isBot, x: WORLD / 2, y: WORLD / 2, vx: 0, vy: 0, kx: 0, ky: 0, angle: rand(0, TAU),
    hp: 100, boost: 0, alive: true, state: 'plane', air: 0,
    inv: { guns: [null, null], melee: 'fists', ammo: { '9mm': 0, '556': 0, '762': 0, '12g': 0, 'msl': 0 }, frag: 0, smoke: 0, flash: 0, cluster: 0, molotov: 0, seeker: 0, cas: 0, c4: 0, mine: 0, atmine: 0,
           bandage: 0, medkit: 0, soda: 0, pills: 0, helmet: 0, vest: 0, pack: 0, nvg: 0, scopes: [1], scope: 1, gadget: null },
    slot: 2, lastSlot: 2, throwType: 'frag', casMode: 0, blindT: 0, tracks: null,
    adrenT: 0, adrenMax: 2.5, grapple: null, grappleAim: false, stunT: 0, stunImmT: 0, burnT: 0, burnSrc: null, parryT: 0, dbAim: null, hijackCd: 0,
    fireCd: 0, deployT: 0, trigBuf: 0, heal: null, cook: null, punchT: 0, punchSide: 1, meleeT: -1,
    recoilT: 0, hitFlash: 0, revealT: 0, hpShowT: 0, flashT: 0,
    kills: 0, dmg: 0, lastHit: null, vehicle: null, inWater: false, building: null, bush: null,
    stepT: 0, moveX: 0, moveY: 0, speedNow: 0, deathT: 0, rank: 0, ramCd: 0, killer: null, killLabel: '',
    stam: STAM.caps[0], stamLv: 1, exhausted: false, sprinting: false, sprintIn: false, diveIn: false, fall: 1,
    elev: null, jump: null, z: 0, cloakT: 0, invulnT: 0, spottedT: 0, lock: null, field: null, onIce: false, gadgetCd: 0, footT: 0,
    outfit: pick(OUTFITS), skin: pick(SKINS), ai: null,
  };
  if (isBot) e.ai = makeAI();
  return e;
}

const curGun = e => e.slot < 2 ? e.inv.guns[e.slot] : null;
function capOf(e, key) { return CAPS[key][e.inv.pack]; }
function canAct(e) { return e.alive && e.state === 'ground' && !e.vehicle && !e.jump && !e.hop && !e.grapple; }
function countAlive() { let n = 0; for (const e of entities) if (e.alive) n++; return n; }
function schedule(t, fn) { pending.push({ t, fn }); }
function isPlayerView(e) { return e === player && !game.demo; }

// ---------- 무기 교체 ----------
function equip(e, slot, quiet) {
  if (!e.alive || e.cook || e.grapple) return false;
  if (e.vehicle) {
    if (!canDriveByVeh(e.vehicle) || slot >= 2) return false;
    const dg = e.inv.guns[slot];
    if (!dg || (GUNS[dg.id].cls !== 'pistol' && GUNS[dg.id].cls !== 'smg')) return false;
  }
  if (slot === e.slot) {
    // 4번을 다시 누르면 다음 투척물로
    if (slot === 3) {
      const next = nextThrowType(e, e.throwType, 1);
      if (next !== e.throwType) { e.throwType = next; e.deployT = Math.max(e.deployT, 0.12); if (isPlayerView(e) && !quiet) Sfx.play('throwSel'); }
    }
    return false;
  }
  if (slot < 2 && !e.inv.guns[slot]) return false;
  if (slot === 3) {
    if (throwTotal(e) <= 0) return false;
    fixThrowType(e);
  }
  const g = curGun(e); if (g) g.reloadT = 0;
  e.heal = null; e.grappleAim = false;
  e.lastSlot = e.slot; e.slot = slot;
  e.deployT = slot === 2 ? 0.12 : slot === 3 ? 0.2 : 0.3;
  e.fireCd = 0;
  if (isPlayerView(e) && !quiet) equipSound(e);
  if (slot < 2) { const ng = curGun(e); if (ng && ng.mag <= 0) startReload(e); }   // 빈 총으로 바꾸면 바로 장전
  return true;
}
function fallbackSlot(e) { return e.inv.guns[0] ? 0 : e.inv.guns[1] ? 1 : 2; }

// ---------- 사격 ----------
// 깊은 바다에서는 헤엄치느라 쏘거나 던질 수 없음
// 깊은 바다: 깊을수록 빨리 체력이 줄어 곧 익사 (강·호수는 해당 없음)
function drownTick(e, dt) {
  hurt(e, (3 + 11 * seaDepthK(e.x, e.y)) * dt, null, Lg('익사', 'Drowning'), { noArmor: true, zone: true, drown: true });
  if (e.alive && isPlayerView(e) && !game.demo && (hud.drownT || 0) < game.time) { hud.drownT = game.time + 4; toast(Lg('깊은 바다 — 체력이 줄어듭니다. 뭍으로 나가세요', 'Deep sea — you are drowning. Get back to shore'), '#ff6b6b'); }
}
function deepBlocked(e) {
  if (!e.deep || !deepSea(e.x, e.y)) return false;
  if (e === player && !game.demo && (hud.deepT || 0) < game.time) { hud.deepT = game.time + 2.5; toast(Lg('깊은 물 — 헤엄치는 중에는 공격할 수 없습니다', 'Deep water — you cannot attack while swimming'), '#7cc4dc'); }
  return true;
}
let TOY_MSL = 1 / 50;   // 장난감 총이 가끔 쏘는 진짜 미사일 확률 (설명에는 안 씀)
function fireWeapon(e) {
  if (!canAct(e) || deepBlocked(e)) return false;
  if (interruptSprint(e)) return false;
  if (e.deployT > 0 || e.fireCd > 0 || e.cook) return false;
  if (e.slot === 2) return meleeAttack(e);
  if (e.slot === 3) return false;
  const g = curGun(e); if (!g) { e.burstLeft = 0; return false; }
  const d = GUNS[g.id];
  if (!d.burst) e.burstLeft = 0;
  // 재장전 중 발사 → 재장전을 끊고 남은 탄으로 즉시 사격
  if (g.reloadT > 0) { if (g.mag > 0) g.reloadT = 0; else return false; }
  if (g.mag <= 0) {
    if (!startReload(e) && isPlayerView(e)) { Sfx.play('dry'); e.fireCd = 0.3; e.dryAt = game.time; toast(AMMO[d.ammo].name + Lg(' 탄약이 없습니다', ' ammo is empty')); }
    return false;
  }
  e.heal = null;
  g.mag--;
  // 점사: 한 번 당기면 burst발을 burstGap 간격으로 (나머지는 updateEntity에서 이어 쏨)
  let cd = d.rate * (g.dual ? DUAL.rate : 1);
  if (g.dual) e.hand = !e.hand;   // 쌍권총: 좌우 번갈아
  if (d.burst) { e.burstLeft = e.burstLeft > 0 ? e.burstLeft - 1 : d.burst - 1; if (e.burstLeft > 0 && g.mag > 0) cd = d.burstGap; else e.burstLeft = 0; }
  e.fireCd = cd; e.revealT = d.silent ? 0.35 : 1.6; e.flashT = d.silent ? 0.02 : 0.06; e.recoilT = 1;
  // 반동: 쏜 방향 반대로 살짝 밀림 (탑승·공중 제외)
  if (d.kick && !e.vehicle && e.state === 'ground') { e.kx -= Math.cos(e.angle) * d.kick; e.ky -= Math.sin(e.angle) * d.kick; }
  breakCloak(e);
  const spread = (e.speedNow > 40 ? d.moveSpread : d.spread) * (g.dual ? DUAL.spread : 1);
  const pel = d.pellets || 1, md = PR + d.len;
  const hs = g.dual ? (e.hand ? 8 : -8) : 0, hx = -Math.sin(e.angle) * hs, hy = Math.cos(e.angle) * hs;   // 쏘는 손 위치
  if (d.toy && Math.random() < TOY_MSL) {   // 장난감 총의 비밀: 가끔 진짜 미사일 (추적 없음, 탄 소모와 무관)
    spawnMissile(e, null);
  } else if (d.missile) {
    const tgt = e.lock && e.lock.t >= 0.6 && e.lock.target.alive ? e.lock.target : null;
    spawnMissile(e, tgt); e.lock = null;
  } else for (let i = 0; i < pel; i++) {
    const ab = aimbotAngle(e, d.speed);
    const a = (ab != null ? ab : e.angle) + (pel > 1 ? rand(-spread, spread) : (Math.random() + Math.random() - 1) * spread) * (ab != null ? 0.35 : 1);
    bullets.push({ x: e.x + hx, y: e.y + hy, sx: e.x + hx, sy: e.y + hy, vx: Math.cos(a), vy: Math.sin(a), spd: d.speed * (pel > 1 ? rand(0.88, 1.04) : 1),
      dmg: d.dmg, owner: e, wid: g.id, range: d.range * (pel > 1 ? rand(0.85, 1) : 1) * (e.elev ? 1.25 : 1), trav: 0, md, color: AMMO[d.ammo].color,
      high: !!e.elev, bounces: 0, rico: !!d.rico, toy: !!d.toy, rocket: !!d.rocket, blastR: d.blastR || 0, blastDmg: d.blastDmg || 0, fx: e.x, fy: e.y, t0: game.time,
      pierce: !!d.pierce, wallPierced: 0, hitSet: d.pierce ? new Set() : null, stun: d.stun || 0 });
  }
  if (d.pierce) {
    const ab = aimbotAngle(e, d.speed), ba = ab != null ? ab : e.angle;
    const x0 = e.x + hx, y0 = e.y + hy, dxB = Math.cos(ba) * 650, dyB = Math.sin(ba) * 650;
    let ex = x0 + dxB, ey = y0 + dyB;
    const r1 = raycast(x0, y0, ex, ey, o => !e.elev || highFilter(o));
    if (r1 && r1.t <= 1) {
      const p1 = r1.o;
      const canP = p1.destructible || p1.type === 'window' || p1.type === 'fence' || p1.type === 'bush' || p1.type === 'rail' || (p1.type === 'wall' && Math.min(p1.w || 999, p1.h || 999) <= 28);
      if (canP) {
        const r2 = raycast(x0, y0, ex, ey, o => o !== p1 && (!e.elev || highFilter(o)));
        if (r2 && r2.t <= 1) { ex = x0 + dxB * r2.t; ey = y0 + dyB * r2.t; }
      } else { ex = x0 + dxB * r1.t; ey = y0 + dyB * r1.t; }
    }
    spawnP({ kind: 'rail', x: x0, y: y0, x2: ex, y2: ey, life: 0.22, layer: 1, high: !!e.elev });
    if (typeof REC !== 'undefined' && REC.on && typeof recEventRail === 'function') recEventRail(x0, y0, ex, ey, e.elev ? TOWER_Z + LEG_H : LEG_H);
  }
  const mx = e.x + hx + Math.cos(e.angle) * md, my = e.y + hy + Math.sin(e.angle) * md;
  if (typeof REC !== 'undefined' && REC.on) recEventFire(e, g.id, e.x, e.y, e.angle, e.hand);
  if (isPlayerView(e)) { shake(d.recoil * 0.9); game.shotsFired += pel; }
  else if (!d.silent && !d.toy) pings.push({ x: e.x, y: e.y, t: 1.4 });
  addNoise(e.x, e.y, e, d.silent ? 280 : d.toy ? 400 : d.cls === 'sniper' || d.rocket ? 2200 : 1500);   // 봇이 듣는 총성
  Sfx.play(d.sound, isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, d.silent ? 650 : d.toy ? 900 : d.cls === 'sniper' || d.rocket ? 3400 : 2300);
  if (d.toy) toyFx(mx, my, e.angle, 9);
  if (!d.missile && !d.rocket) spawnCasing(e, d);
  spawnP({ kind: 'smoke', x: mx, y: my, vx: Math.cos(e.angle) * 40 + rand(-10, 10), vy: Math.sin(e.angle) * 40 + rand(-10, 10), life: 0.5, size: 6, size2: 18, alpha: 0.25, layer: 1 });
  if (d.pump || d.bolt) schedule(0.32, () => { if (e.alive) Sfx.play('pump', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.8, 900); });
  if (g.mag === 0) startReload(e);
  return true;
}
function startReload(e) {
  const g = curGun(e); if (!g || g.reloadT > 0 || e.cook || (!canAct(e) && !(e.vehicle && canDriveByVeh(e.vehicle) && driveByGun(e)))) return false;
  const d = GUNS[g.id];
  if (g.mag >= gunMag(g) || (!d.free && e.inv.ammo[d.ammo] <= 0)) return false;
  e.heal = null; e.burstLeft = 0;
  const rt = d.reload * (g.dual ? DUAL.reload : 1);
  g.reloadT = rt; g.reloadMax = rt; g.rStage = 0;
  interruptSprint(e);
  Sfx.play(d.shell ? 'shellOpen' : 'magOut', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.9, 700);
  return true;
}
function tickReload(e, dt) {
  const g = curGun(e); if (!g || g.reloadT <= 0) return;
  g.reloadT -= dt;
  const d = GUNS[g.id];
  // 탄창 교체 소리: 빼기(시작) → 끼우기(60%) → 장전(끝)
  if (g.reloadT > 0) { if (!d.shell && !g.rStage && g.reloadT < g.reloadMax * 0.42) { g.rStage = 1; Sfx.play('magIn', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.9, 600); } return; }
  const res = d.free ? 999 : e.inv.ammo[d.ammo];
  if (d.free) { g.mag = gunMag(g); g.reloadT = 0; Sfx.play('toy', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.6, 500); return; }
  if (d.shell) {
    if (res > 0 && g.mag < d.mag) { g.mag++; e.inv.ammo[d.ammo]--; Sfx.play('shell', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.8, 600); }
    if (g.mag < d.mag && e.inv.ammo[d.ammo] > 0) { g.reloadT = d.reload; g.reloadMax = d.reload; } else g.reloadT = 0;
  } else {
    const take = Math.min(gunMag(g) - g.mag, res);
    g.mag += take; e.inv.ammo[d.ammo] -= take; g.reloadT = 0;
    Sfx.play(d.bolt || d.cls === 'sniper' ? 'bolt' : 'charge', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.9, 600);
    if (isPlayerView(e)) hud.reloadDone = 0.35;
  }
}

// ---------- 근접 ----------
function meleeAttack(e) {
  const m = MELEE[e.inv.melee];
  e.fireCd = m.rate; e.punchT = m.swing; e.punchMax = m.swing; e.punchSide = -e.punchSide; e.meleeT = m.windup; e.heal = null;
  if (m.parry) e.parryT = game.time + m.parry;
  breakCloak(e);
  if (typeof REC !== 'undefined' && REC.on) recEventMelee(e, e.inv.melee, e.x, e.y, e.angle);
  const sw = { fists: 'punch', knife: 'knifeSwing', bat: 'batSwing', machete: 'macheteSwing', pan: 'panSwing', sledge: 'sledgeSwing', katana: 'macheteSwing' }[e.inv.melee] || 'swoosh';
  Sfx.play(sw, isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 800);
  return true;
}
function resolveMelee(e) {
  const m = MELEE[e.inv.melee], reach = PR + m.reach;
  const fx = Math.cos(e.angle), fy = Math.sin(e.angle);
  const hits = [];
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || !!o.elev !== !!e.elev || o.hop) continue;
    const d = dist(e.x, e.y, o.x, o.y); if (d > reach + PR) continue;
    const a = Math.atan2(o.y - e.y, o.x - e.x);
    const tol = m.arc / 2 + Math.asin(Math.min(1, PR / Math.max(d, PR))) * 0.6;
    if (Math.abs(angDiff(e.angle, a)) > tol) continue;
    if (raycast(e.x, e.y, o.x, o.y, solidWallFilter)) continue;
    hits.push({ o, d });
  }
  if (hits.length) {
    hits.sort((a, b) => a.d - b.d);
    for (const { o: best } of hits.slice(0, m.multi)) {
      if (best.vehicle && VEHICLES[best.vehicle.type].protect) { damageVehicle(best.vehicle, m.dmg * (m.veh || 1), e); continue; }
      // 단검: 등 뒤에서 찌르면 2배
      const back = m.backstab && Math.abs(angDiff(best.angle, e.angle)) < 0.9;
      hurt(best, m.dmg * (back ? m.backstab : 1), e, m.name, { melee: true });
      if (back && isPlayerView(e)) toast(Lg('기습! 피해 2배', 'Backstab! Double damage'), '#ffcf5c');
      if (m.bleed && best.alive) { best.bleedT = game.time + 3; best.bleedSrc = e; best.bleedDps = m.bleed / 3; best.bleedLbl = m.name; }
      best.kx += fx * m.kb; best.ky += fy * m.kb;
      bloodFx(best.x - fx * 6, best.y - fy * 6, fx, fy, back ? 12 : 6);
    }
    const id = e.inv.melee;
    Sfx.play({ pan: 'panHit', knife: 'knifeHit', machete: 'slash', katana: 'slash', bat: 'batHit', sledge: 'sledgeHit' }[id] || 'punchHit', hits[0].o.x, hits[0].o.y, 1, 1000);
    if (id === 'sledge' && isPlayerView(e)) shake(5);
    return;
  }
  if (e.elev) return;
  const px = e.x + fx * (PR + m.reach * 0.7), py = e.y + fy * (PR + m.reach * 0.7), id = e.inv.melee;
  const grp = id === 'pan' ? 'pan' : (id === 'knife' || id === 'machete' || id === 'katana') ? 'blade' : (id === 'bat' || id === 'sledge') ? 'blunt' : 'fist';
  for (const v of vehicles) if (!v.dead && pointInVehicle(v, px, py, 6)) {
    damageVehicle(v, m.dmg * 0.5 * (m.veh || 1), e);
    Sfx.play(grp === 'pan' ? 'panWall' : grp + 'Metal', px, py, 1, 750);
    return;
  }
  for (const o of queryRect(px - 14, py - 14, px + 14, py + 14)) {
    if (o.dead) continue;
    const inside = o.shape === 'rect' ? (px > o.x - 12 && px < o.x + o.w + 12 && py > o.y - 12 && py < o.y + o.h + 12) : dist(px, py, o.x, o.y) < o.r + 12;
    if (!inside) continue;
    hitObstacleFx(o, px, py, -fx, -fy, true);
    const mat = matOf(o);
    const mc = mat === 'metal' ? 'Metal' : (mat === 'wood' || mat === 'plant' || mat === 'hay') ? 'Wood' : 'Stone';
    Sfx.play(grp === 'pan' ? 'panWall' : grp + mc, px, py, 0.95, 750);
    if (o.destructible) damageObstacle(o, m.dmg * m.obst * (o.hitMul || 1), e, 'melee');
    break;
  }
}

// ---------- 투척물 ----------
function startCook(e, quick) {
  if (deepBlocked(e)) return false;
  if (!canAct(e) || (e.slot !== 3 && !quick) || e.cook || (e.deployT > 0 && !quick) || e.fireCd > 0) return false;
  fixThrowType(e);
  const t = e.throwType; if (!(e.inv[t] > 0)) return false;
  interruptSprint(e);
  if (ORD[t].place) { const ok = placeMine(e, t); if (ok && quick) e.fireCd = 0.65; return ok; }   // 지뢰는 누르면 바로 설치
  e.cook = { t: 0, type: t, quick: !!quick }; e.heal = null; e.grappleAim = false;
  throwSound(e, t);
  return true;
}
function releaseThrow(e, tx, ty) {
  if (!e.cook) return;
  const c = e.cook; e.cook = null;
  if (e.inv[c.type] <= 0) return;
  const maxD = (ORD[c.type] && ORD[c.type].maxD) || 640;
  throwOne(e, c.type, e.angle, clamp(dist(e.x, e.y, tx, ty), 55, maxD), throwFuse(c.type, c.t));
}
// 실제 투척 (플레이어·봇 공통)
function throwOne(e, type, a, d, fuse) {
  if (e === player && !game.demo) game.st.throws++;
  e.inv[type]--; e.fireCd = 0.45; e.punchT = 0.28; e.punchSide = 1; e.heal = null;
  if (ORD[type].lethal || type === 'flash' || type === 'cas') breakCloak(e);
  const g = spawnGrenade(e, type, a, d, fuse);
  if (type === 'cas') { g.mode = e.casMode || 0; g.dir = a; }
  Sfx.play('toss', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 700);
  afterThrowCheck(e);
  return g;
}
function afterThrowCheck(e) {
  if (throwTotal(e) <= 0) { if (e.slot === 3) { e.slot = fallbackSlot(e); e.lastSlot = 2; e.deployT = 0.25; e.fireCd = 0; } }
  else fixThrowType(e);
}
function tickCook(e, dt) {
  if (!e.cook) return;
  e.cook.t += dt;
  const O = ORD[e.cook.type];
  if (O.cook && e.cook.t >= O.fuse) {
    const type = e.cook.type;
    e.cook = null; e.inv[type] = Math.max(0, e.inv[type] - 1);
    detonateInHand(e, type);
    if (e.alive) afterThrowCheck(e);
  }
}
// ---------- 회복 ----------
function startHeal(e, type) {
  if (!canAct(e) || e.cook) return false;
  const Hd = HEALS[type];
  if (e.heal) { if (e.heal.type === type) { e.heal = null; return false; } }
  if (e.inv[type] <= 0) { if (isPlayerView(e)) toast(Hd.name + Lg('이(가) 없습니다', ': none left')); return false; }
  if (Hd.hp && e.hp >= 99.5 && !(type === 'medkit' && trackLeft(e) > 0)) { if (isPlayerView(e)) toast(Lg('체력이 가득 찼습니다', 'Health is full')); return false; }
  if (Hd.boost && e.boost >= 99.5) { if (isPlayerView(e)) toast(Lg('부스트가 가득 찼습니다', 'Boost is full')); return false; }
  const g = curGun(e); if (g) g.reloadT = 0;
  e.heal = { type, t: 0, total: Hd.time }; e.grappleAim = false;
  if (isPlayerView(e)) Sfx.play(type === 'soda' ? 'canOpen' : type === 'pills' ? 'pillsRattle' : type === 'medkit' ? 'medkitOpen' : 'bandage');
  return true;
}
function autoHeal(e) {
  const inv = e.inv;
  if (e.hp < 60 && inv.medkit > 0) return startHeal(e, 'medkit');
  if (e.hp < 99.5 && inv.bandage > 0 && e.hp < 85) return startHeal(e, 'bandage');
  if (e.boost < 50 && inv.pills > 0 && e.hp < 99.5) return startHeal(e, 'pills');
  if (e.boost < 75 && inv.soda > 0) return startHeal(e, 'soda');
  if (e.hp < 99.5 && inv.medkit > 0) return startHeal(e, 'medkit');
  if (e.hp < 99.5 && inv.bandage > 0) return startHeal(e, 'bandage');
  if (isPlayerView(e)) toast(Lg('사용할 회복 아이템이 없습니다', 'No healing items'));
  return false;
}
function tickHeal(e, dt) {
  if (!e.heal) return;
  if ((e.inv[e.heal.type] || 0) <= 0) { e.heal = null; return; }
  e.heal.t += dt;
  if (e.heal.t < e.heal.total) return;
  const type = e.heal.type, Hd = HEALS[type];
  e.heal = null;
  if (e.inv[type] <= 0) return;
  if (e === player && !game.demo) game.st.heals++;
  e.inv[type]--;
  if (Hd.hp) { const h0 = e.hp; e.hp = Math.min(100, e.hp + Hd.hp); e.bleedT = 0; if (e === player && !game.demo) game.st.healHp = (game.st.healHp || 0) + (e.hp - h0); }   // 붕대·구급상자는 출혈도 멈춤
  if (Hd.boost) { e.boost = Math.min(100, e.boost + Hd.boost); refillStamina(e, type === 'pills' ? 2 : 1); }
  if (type === 'medkit') clearTracks(e);
  for (let i = 0; i < 8; i++) spawnP({ kind: 'plus', x: e.x + rand(-14, 14), y: e.y + rand(-14, 14), vx: rand(-15, 15), vy: rand(-60, -30), life: 0.9, size: 7, color: Hd.boost ? '#ffcf5c' : '#7dff8a', layer: 1 });
  if (isPlayerView(e)) { Sfx.play('healDone'); hud.healFx = 0.6; }
}

// ---------- 피해 / 사망 ----------
function hurt(t, amount, src, label, opt) {
  opt = opt || {};
  if (!t.alive || !(amount > 0)) return 0;
  if (game.finished && !game.demo) return 0;   // 승부가 난 뒤에는 피해 없음
  if (t.state !== 'ground' && !opt.zone) return 0;
  if (t.invulnT > game.time && !opt.zone) return 0;
  if (game.cheat && game.cheat.god && t === player) return 0;
  let dmg = amount;
  if (game.cheat && game.cheat.onehit && src === player && t !== player) dmg = 9999;
  else if (!opt.noArmor) dmg *= (1 - HELMET_RED[t.inv.helmet]) * (1 - VEST_RED[t.inv.vest]);
  if (opt.blast && t.boomShield > game.time) dmg *= 0.35;   // 차량 일제 폭발 직전에 튕겨 나온 사람
  dmg = Math.min(dmg, t.hp);
  t.hp -= dmg; t.lastDmg = dmg; t.taken = (t.taken || 0) + dmg;
  if (typeof REC !== 'undefined' && REC.on && dmg >= 1) recEventDmg(t, src, t.x, t.y, dmg);
  if (!opt.zone) t.hitFlash = 0.12;
  if (src && src !== t) {
    src.dmg += dmg; t.lastHit = { e: src, t: game.time, label, remote: !!opt.remote };
    // 누가 얼마나 때렸는지 (처치를 빼앗긴 봇의 원한, 나를 노린 적 추격에 씀)
    { const M = t.dmgBy || (t.dmgBy = new Map()), r = M.get(src); if (r && game.time - r.t < 10) { r.d += dmg; r.t = game.time; } else M.set(src, { d: dmg, t: game.time }); }
  }
  if (t === player && game.siloCam && !opt.zone) game.siloCam = null;   // 미사일 카메라 보는 중에 맞으면 바로 복귀
  if (isPlayerView(t) && !opt.zone) {
    shake(Math.min(9, 2 + dmg * 0.14)); hud.dmgFlash = Math.min(1, hud.dmgFlash + 0.25 + dmg / 80);
    if (src && src !== t) hud.indicators.push({ x: src.x, y: src.y, t: 1.4 });
    Sfx.play('hurt');
  }
  // 맞으면 짧은 '큭' — 내 캐릭터만 들림 (자기장·익사 틱은 빼고, 너무 잦지 않게)
  if (!opt.zone && dmg >= 4 && isPlayerView(t) && (t.gruntT || 0) < game.time) {
    t.gruntT = game.time + 0.3;
    Sfx.play(dmg >= 30 || t.hp - dmg <= 0 ? 'gruntBig' : 'grunt', null, null, 1);
  }
  if (isPlayerView(src) && t !== src) {
    hud.hitmark = 0.2; t.hpShowT = 3;
    const last = dmgTexts.find(d => d.target === t && d.age < 0.14);
    if (last) { last.v += dmg; last.age = 0; } else dmgTexts.push({ target: t, x: t.x + rand(-6, 6), y: t.y - PR - 8, v: dmg, age: 0 });
    Sfx.play('hitmark');
  }
  if (t.dummy) trDummyHit(t, dmg, src, label);
  if (t.hp <= 0.001) { t.hp = 0; killEntity(t, src, label, opt); }
  else if (t.ai) aiOnHurt(t, dmg, src, opt);
  return dmg;
}
function killEntity(t, src, label, opt) {
  if (!t.alive) return;
  if (t.dummy) { trDummyDown(t, src, label); return; }
  if (game.training && t === player) { trainingRespawn(t, src, label); return; }
  if (t === player && !game.demo) t.deathCtx = deathContext(t, src, opt);
  t.alive = false; t.hp = 0; t.deathT = game.time; t.heal = null; t.sprinting = false; t.sprintIn = false;
  if (t.cook && ORD[t.cook.type].cook) {
    // 쿠킹 중이던 수류탄은 발밑에 떨어진다
    const ty = t.cook.type;
    grenades.push({ type: ty, x: t.x, y: t.y, vx: 0, vy: 0, z: 0, vz: 0, fuse: throwFuse(ty, t.cook.t), owner: t, rot: 0, k: 3, age: 0 });
    t.inv[ty] = Math.max(0, t.inv[ty] - 1);
  }
  t.cook = null; t.lock = null; t.cloakT = 0; t.grapple = null; t.grappleAim = false; t.adrenT = 0; t.stunT = 0; t.burnT = 0; t.parryT = 0;
  if (t.vehicle) exitVehicle(t, true);
  if (t.elev) { if (t.elev.occupant === t) t.elev.occupant = null; t.elev = null; }
  if (t.jump) { t.jump = null; t.z = 0; t.state = 'ground'; }
  if (t === player && game.drone) endDrone();
  const killer = (src && src !== t && src.name) ? src : null;
  if (killer) killer.kills++;
  aiOnKill(killer, t);
  t.dmgBy = null;
  if (killer && opt && opt.gun && MUT.potato) potatoOnKill(killer, opt.gun);
  t.killer = killer; t.killLabel = label;
  t.rank = countAlive() + 1;
  if (!t.noDrop) dropAll(t);
  spawnRagdoll(t, src, opt, t.lastDmg);
  if (typeof onBountyDeath === 'function') onBountyDeath(t, killer);
  bloodFx(t.x, t.y, 0, 0, 18);
  addDecal('blood', t.x, t.y, rand(28, 38));
  addFeed(killer, t, label, opt);
  if (typeof REC !== 'undefined' && REC.on) recEventKill(killer, t, label, opt);
  if (!game.demo) {
    if (isPlayerView(killer) && t !== player) onPlayerKill(t, label);
    if (t === player) onPlayerDeath(killer, label);
  }
  checkWinner();
}
function addFeed(killer, victim, label, opt) {
  killFeed.unshift({ k: killer ? killer.name : null, v: victim.name, w: label || '', t: 7,
    kp: !!killer && killer === player && !game.demo, vp: victim === player && !game.demo, zone: !!(opt && opt.zone && !opt.drown) });
  if (killFeed.length > 6) killFeed.length = 6;
}
function dropAll(t) {
  const items = [], inv = t.inv;
  for (const g of inv.guns) if (g) items.push(...gunItems(g));
  for (const k of AMMO_KEYS) if (inv.ammo[k] > 0) items.push({ kind: 'ammo', id: k, n: inv.ammo[k] });
  for (const k of HEAL_KEYS) if (inv[k] > 0) items.push({ kind: 'heal', id: k, n: inv[k] });
  for (const k of THROW_KEYS) if (inv[k] > 0) items.push({ kind: 'throw', id: k, n: inv[k] });
  for (const k of ['helmet', 'vest', 'pack', 'nvg']) if (inv[k] > 0) items.push({ kind: 'gear', id: k, lv: inv[k] });
  const bs = Math.max(...inv.scopes); if (bs > 1) items.push({ kind: 'scope', lv: bs });
  if (inv.melee !== 'fists') items.push({ kind: 'melee', id: inv.melee });
  if (inv.gadget && inv.gadget.n > 0) items.push({ kind: 'gadget', id: inv.gadget.id, n: inv.gadget.n });
  items.forEach((it, i) => {
    const a = i * 2.39996 + rand(-0.2, 0.2), sp = 110 + Math.sqrt(i) * 55 + rand(0, 30);   // 조금 넓게 흩어 집기 쉽게
    dropItem(t.x, t.y, it, Math.cos(a) * sp, Math.sin(a) * sp);
  });
}
function dropItem(x, y, item, vx, vy) {
  if (vx === undefined) { const a = rand(0, TAU); vx = Math.cos(a) * 80; vy = Math.sin(a) * 80; }
  const L = { id: LID++, x, y, vx, vy, item, age: 0, phase: Math.random() * TAU, settle: true };
  loots.push(L);
  if (typeof REC !== 'undefined' && REC.on) recLootAdd(L);
  return L;
}
function spawnLootItem(x, y, item, scatter) {
  const L = { id: LID++, x, y, vx: 0, vy: 0, item, age: 0, phase: Math.random() * TAU, settle: true };
  if (scatter) { const a = rand(0, TAU), s = rand(50, 110); L.vx = Math.cos(a) * s; L.vy = Math.sin(a) * s; }
  loots.push(L);
  if (typeof REC !== 'undefined' && REC.on) recLootAdd(L);
  if (item.kind === 'gun') {
    const am = GUNS[item.id].ammo;
    for (let i = 0; i < 2; i++) {
      const a = rand(0, TAU);
      const aL = { id: LID++, x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
        item: { kind: 'ammo', id: am, n: AMMO[am].stack }, age: 0, phase: Math.random() * TAU, settle: true };
      loots.push(aL);
      if (typeof REC !== 'undefined' && REC.on) recLootAdd(aL);
    }
  }
  return L;
}

// 총을 내려놓기 전에 탄창 속 탄을 가방으로 (넘치는 만큼은 버려짐)
function unloadGun(e, g) {
  const am = GUNS[g.id].ammo; if (!am || !(g.mag > 0)) return;
  const room = Math.max(0, capOf(e, am) - (e.inv.ammo[am] || 0));
  e.inv.ammo[am] = (e.inv.ammo[am] || 0) + Math.min(room, g.mag); g.mag = 0;
}
// ---------- 줍기 ----------
// 반환: 'all' 전부 획득, 'part' 일부 획득, false 불가
function takeLoot(e, L, manual) {
  const it = L.item, inv = e.inv;
  switch (it.kind) {
    case 'ammo': case 'heal': case 'throw': {
      const key = it.id, have = it.kind === 'ammo' ? inv.ammo[key] : inv[key];
      const room = capOf(e, key) - have; if (room <= 0) return false;
      const take = Math.min(room, it.n);
      if (it.kind === 'ammo') inv.ammo[key] += take; else inv[key] += take;
      if (it.kind === 'ammo') { const g = curGun(e); if (g && g.mag <= 0 && !(g.reloadT > 0) && !e.heal && GUNS[g.id].ammo === key) startReload(e); }   // 들고 있는 빈 총이면 바로 장전
      it.n -= take;
      return it.n <= 0 ? 'all' : 'part';
    }
    case 'gear': {
      const cur = inv[it.id] || 0; if (it.lv <= cur) return false;
      // 야간투시경과 헬멧은 같은 자리: 하나를 쓰면 다른 하나는 벗어 떨어뜨림 (자동 줍기로는 바꾸지 않음)
      const other = it.id === 'nvg' ? 'helmet' : it.id === 'helmet' ? 'nvg' : null;
      if (other && inv[other] > 0) {
        if (!manual) return false;
        dropItem(e.x, e.y, { kind: 'gear', id: other, lv: inv[other] }); inv[other] = 0;
        if (isPlayerView(e)) toast(GEAR_NAMES[other] + Lg('을(를) 벗었습니다', ' taken off'));
      }
      if (cur > 0) dropItem(e.x, e.y, { kind: 'gear', id: it.id, lv: cur });
      inv[it.id] = it.lv;
      return 'all';
    }
    case 'scope': {
      if (inv.scopes.includes(it.lv)) return false;
      inv.scopes.push(it.lv); inv.scopes.sort((a, b) => a - b);
      if (it.lv > inv.scope) inv.scope = it.lv;
      return 'all';
    }
    case 'gadget': {
      const G = GADGETS[it.id];
      if (inv.gadget && inv.gadget.id === it.id) {
        const room = G.charges * 2 - inv.gadget.n; if (room <= 0) return false;
        const take = Math.min(room, it.n); inv.gadget.n += take; it.n -= take;
        return it.n <= 0 ? 'all' : 'part';
      }
      if (inv.gadget) { if (!manual) return false; dropItem(e.x, e.y, { kind: 'gadget', id: inv.gadget.id, n: inv.gadget.n }); }
      inv.gadget = { id: it.id, n: it.n };
      if (isPlayerView(e)) schedule(1.3, () => { if (e === player && e.inv.gadget) toast(G.desc + '  [E]', G.color); });
      return 'all';
    }
    case 'melee': {
      if (inv.melee === it.id) return false;
      if (inv.melee !== 'fists') { if (!manual) return false; dropItem(e.x, e.y, { kind: 'melee', id: inv.melee }); }
      inv.melee = it.id;
      return 'all';
    }
    case 'gun': {
      // 같은 권총이 이미 있으면 쌍권총으로 합침 (자동 줍기도)
      const pair = canDual(it.id) ? inv.guns.findIndex(g => g && g.id === it.id && !g.dual) : -1;
      if (pair >= 0) {
        const g = inv.guns[pair]; g.dual = true; g.mag = clamp(g.mag, 0, gunMag(g));   // 주운 총은 빈 탄창 (v6.6.1)
        if (e.slot === pair) { e.deployT = 0.3; e.fireCd = 0; e.burstLeft = 0; }
        else if (e.slot === 2 || (e.slot === 3 && !e.cook)) equip(e, pair, true);
        if (isPlayerView(e)) { schedule(0.05, () => toast(gunName(g), '#ffd27a')); Sfx.play('dualUp'); }
        return 'all';
      }
      let slot = !inv.guns[0] ? 0 : !inv.guns[1] ? 1 : -1;
      if (slot < 0) {
        if (!manual) return false;
        slot = e.slot < 2 ? e.slot : 0;
        if (e.isBot) slot = botWorstGunSlot(e);
        const old = inv.guns[slot];
        if (old) { unloadGun(e, old); for (const gi of gunItems(old)) dropItem(e.x, e.y, gi); }
      }
      inv.guns[slot] = { id: it.id, mag: 0, reloadT: 0, reloadMax: 1 };   // 총은 항상 빈 채로 주움: 탄을 주워 장전 (v6.6.1)
      if (e.slot === slot) { e.deployT = 0.3; e.fireCd = 0; }
      else if (e.slot === 2 || (e.slot === 3 && !e.cook)) equip(e, slot, true);
      if (e.slot === slot && (inv.ammo[GUNS[it.id].ammo] || 0) > 0 && !e.heal) startReload(e);   // 탄이 있으면 바로 장전
      return 'all';
    }
  }
  return false;
}
function afterTake(e, L, res) {
  if (res === 'all') { const i = loots.indexOf(L); if (i >= 0) loots.splice(i, 1); if (typeof REC !== 'undefined' && REC.on) recLootRem(L.id); }
  if (isPlayerView(e)) {
    itemSound(L.item, 'take');
    toast(itemBaseName(L.item) + Lg(' 획득', ' acquired'), itemColor(L.item));
  }
}
function autoPickup(e) {
  if (e === player && !settings.autoLoot && !game.demo) return;   // 자동 줍기 끔: F로만
  const r2 = (PR + 14) * (PR + 14);
  for (let i = loots.length - 1; i >= 0; i--) {
    const L = loots[i]; if (!L || L.noAuto === e) continue;
    if (dist2(e.x, e.y, L.x, L.y) > r2) continue;
    const k = L.item.kind;
    if (k === 'gun' && e.inv.guns[0] && e.inv.guns[1] && !(canDual(L.item.id) && e.inv.guns.some(g => g && g.id === L.item.id && !g.dual))) continue;   // 같은 권총은 쌍권총으로
    if (k === 'gear' && L.item.lv <= e.inv[L.item.id]) continue;
    if (k === 'gadget' && e.inv.gadget && e.inv.gadget.id !== L.item.id) continue;
    const res = takeLoot(e, L, false);
    if (res) afterTake(e, L, res);
  }
}
function nearestLoot(e, range) {
  // 주울 수 있는 아이템을 우선 (가득 찬 탄약 더미가 총 줍기를 막지 않도록)
  let best = null, bd = range, any = null, ad = range;
  for (const L of loots) {
    const d = dist(e.x, e.y, L.x, L.y); if (d >= range) continue;
    if (d < ad) { ad = d; any = L; }
    if (d < bd && canTakeManual(e, L.item)) { bd = d; best = L; }
  }
  return best || any;
}
// 수동 줍기 가능 여부 (프롬프트용)
function canTakeManual(e, it) {
  const inv = e.inv;
  switch (it.kind) {
    case 'ammo': return inv.ammo[it.id] < capOf(e, it.id);
    case 'heal': case 'throw': return inv[it.id] < capOf(e, it.id);
    case 'gear': return it.lv > (inv[it.id] || 0);
    case 'scope': return !inv.scopes.includes(it.lv);
    case 'melee': return inv.melee !== it.id;
    case 'gadget': return !inv.gadget || inv.gadget.id !== it.id || inv.gadget.n < GADGETS[it.id].charges * 2;
    case 'gun': return true;
  }
  return false;
}

// ---------- 엔티티 갱신 ----------
function moveSpeed(e) {
  let s = BASE_SPEED;
  const g = curGun(e);
  if (g) s *= GUNS[g.id].moveMul; else if (e.slot === 2) s *= MELEE[e.inv.melee].move;
  if (e.heal) s *= 0.5;
  if (e.inWater) s *= e.deep ? 0.45 : 0.6;
  if (e.field) s *= 0.9;
  if (e.elev) s *= 0.55;
  if (e.boost >= 50) s *= 1.1;
  if (e.cook) s *= 0.9;
  if (e.sprinting) s *= STAM.mul;
  if (e.isBot && (e.adrenT || 0) > 0) s *= 1.2;
  if ((e.stunT || 0) > game.time) s *= 0.35;
  if (MUT.rush) s *= 1.3;
  if (game.cheat && e === player) s *= game.cheat.speed;
  return s;
}
function updateEntity(e, dt) {
  if (e.state === 'plane') { if (plane) { e.x = plane.x; e.y = plane.y; } return; }
  if (e.state === 'air') { updateAir(e, dt); return; }
  e.fireCd -= dt; if (e.toyT > 0) e.toyT -= dt;
  if (e.burstLeft > 0 && e.fireCd <= 0 && !fireWeapon(e)) e.burstLeft = 0;
  e.deployT -= dt; e.trigBuf -= dt; e.punchT -= dt; e.recoilT = Math.max(0, e.recoilT - dt * 6);
  e.hitFlash -= dt; e.revealT -= dt; e.hpShowT -= dt; e.flashT -= dt; e.ramCd -= dt;
  tickAdrenalineEntity(e, dt);
  if ((e.stunT || 0) > game.time && chance(dt * 12) && inView(e.x, e.y, 80)) spawnP({ kind: 'spark', x: e.x + rand(-10, 10), y: e.y + rand(-10, 10), vx: rand(-60, 60), vy: rand(-60, 60), drag: 6, life: 0.14, color: '#9fe7ff', layer: 1 });
  if (e.grapple) { tickReload(e, dt); tickStamina(e, dt); updateGrapple(e, dt); return; }
  if (e.state === 'jump') { tickReload(e, dt); tickStamina(e, dt); if (e.jump) updateJump(e, dt); else { e.state = 'ground'; e.z = 0; } if (e.state === 'jump') return; }
  tickStamina(e, dt);
  if (e.hop) tickHop(e, dt);
  if (e.meleeT > 0) { e.meleeT -= dt; if (e.meleeT <= 0) { e.meleeT = -1; if (e.alive) resolveMelee(e); } }
  if (e.vehicle) { e.x = e.vehicle.x; e.y = e.vehicle.y; e.angle = e.vehicle.angle; e.speedNow = Math.hypot(e.vehicle.vx, e.vehicle.vy); e.vx = e.vehicle.vx; e.vy = e.vehicle.vy; }
  else {
    const sp = moveSpeed(e);
    let mx = e.moveX, my = e.moveY;
    const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    const k = 1 - Math.exp(-(e.onIce ? 2.4 : 16) * dt);
    e.vx += (mx * sp * (e.onIce ? 1.18 : 1) - e.vx) * k; e.vy += (my * sp * (e.onIce ? 1.18 : 1) - e.vy) * k;
    const kf = Math.exp(-7 * dt); e.kx *= kf; e.ky *= kf;
    const mvx = (e.vx + e.kx) * dt, mvy = (e.vy + e.ky) * dt;
    // 빠른 이동(폭발 넉백 등)은 쪼개서 얇은 벽을 뚫지 않게
    const n = Math.min(6, Math.max(1, Math.ceil(Math.hypot(mvx, mvy) / 9)));
    for (let i = 0; i < n; i++) {
      e.x += mvx / n; e.y += mvy / n;
      if (e.elev) clampToTower(e); else resolveEntity(e);
    }
    e.speedNow = Math.hypot(e.vx, e.vy);
    // 안전장치: 좁은 틈(벽 사이)에 끼어 밀어내기가 서로 상쇄되면 가장 가까운 빈자리로 옮김
    e.wedgeT = (e.wedgeT || 0) - dt;
    if (e.wedgeT <= 0) { e.wedgeT = 0.5; if (!e.elev && !(game.cheat && game.cheat.noclip && e === player)) unwedge(e); }
  }
  if (!e.alive) return;
  tickReload(e, dt);
  tickHeal(e, dt);
  if (e.bleedT > game.time) { hurt(e, e.bleedDps * dt, e.bleedSrc && e.bleedSrc.alive ? e.bleedSrc : null, e.bleedLbl, { noArmor: true }); if (chance(dt * 6)) bloodFx(e.x, e.y, 0, 0, 1); if (!e.alive) return; }
  if (e.burnT > game.time) {
    if (e.inWater) e.burnT = 0;
    else { hurt(e, 6 * dt, e.burnSrc && e.burnSrc.alive ? e.burnSrc : null, Lg('화염병', 'Molotov'), { noArmor: true, remote: true }); if (chance(dt * 8) && inView(e.x, e.y, 80)) spawnP({ kind: 'fire', x: e.x + rand(-8, 8), y: e.y + rand(-8, 8), vx: rand(-20, 20), vy: rand(-35, -10), drag: 2, life: 0.28, size: 10, size2: 4, layer: 1 }); if (!e.alive) return; }
  }
  tickCook(e, dt);
  if (!e.alive) return;
  // 부스트
  if (e.boost > 0) { e.boost = Math.max(0, e.boost - 2.1 * dt); e.hp = Math.min(100, e.hp + 1.35 * dt); if (e.boost <= 0) boostRanOut(e); }
  // 상태
  const ground = !e.vehicle && !e.elev;
  e.inWater = ground && inWater(e.x, e.y);
  e.deep = e.inWater && !e.elev && deepSea(e.x, e.y);
  // 깊은 바다: 깊을수록 빨리 체력이 줄어 곧 익사 (강·호수는 해당 없음)
  if (e.deep && e.state === 'ground') { drownTick(e, dt); if (!e.alive) return; }
  wetFeet(e, dt);
  e.onIce = ground && !e.inWater && onIce(e.x, e.y);
  e.building = e.elev ? null : buildingAt(e.x, e.y);
  e.bush = null; e.field = null;
  if (ground) {
    for (const b of world.bushes) { if (dist2(e.x, e.y, b.x, b.y) < (b.r * 0.85) ** 2) { e.bush = b; break; } }
    if (!e.bush) for (const f of world.fields) if (e.x > f.x + 6 && e.x < f.x + f.w - 6 && e.y > f.y + 6 && e.y < f.y + f.h - 6) { e.field = f; break; }
  }
  // 발소리 / 발자국
  if (!e.vehicle && e.speedNow > 70) {
    e.stepT -= dt * e.speedNow / BASE_SPEED;
    if (e.stepT <= 0) {
      e.stepT = 0.34;
      if (e.inWater) {
        Sfx.play('splash', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.6, 700);
        for (let i = 0; i < 3; i++) spawnP({ kind: 'ring', x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), life: 0.6, size: 4, size2: 26, color: 'rgba(220,240,255,0.7)', layer: 0 });
      } else {
        // 질주 발소리는 더 크고 멀리 들린다 (빠른 대신 위치가 드러남)
        Sfx.play(e.field ? 'rustle' : stepSound(e), isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, (isPlayerView(e) ? 0.35 : 0.8) * (e.sprinting ? 1.5 : 1), e.sprinting ? 1000 : 650);
        if (e.sprinting && !e.building && inView(e.x, e.y, 60)) spawnP({ kind: 'smoke', x: e.x - e.vx * 0.04, y: e.y - e.vy * 0.04, vx: -e.vx * 0.15, vy: -e.vy * 0.15, drag: 3, life: 0.45, size: 4, size2: 13, alpha: 0.28, color: biomeAt(e.x, e.y) === 'snow' ? 'snow' : 'dust', layer: 0 });
        if (ground && !e.building && !e.onIce && !isCloaked(e) && biomeAt(e.x, e.y) === 'snow' && !onRoad(e.x, e.y)) {
          e.footT = -e.footT || 1;
          const a = Math.atan2(e.vy, e.vx);
          world.footprints.push({ x: e.x - Math.sin(a) * 7 * e.footT, y: e.y + Math.cos(a) * 7 * e.footT, a, t: game.time });
          if (world.footprints.length > 420) world.footprints.splice(0, 60);
        }
      }
    }
  }
  if (ground && e.state === 'ground') { autoPickup(e); checkPads(e); }
}
function resolveEntity(e) {
  if (game.cheat && game.cheat.noclip && e === player) { e.x = clamp(e.x, PR, WORLD - PR); e.y = clamp(e.y, PR, WORLD - PR); return; }
  let pushed = false;
  for (const v of vehicles) {
    if (v.dead || v === e.vehicle || (v.z || 0) > 30) continue;
    const D = VEHICLES[v.type];
    if (Math.abs(e.x - v.x) > D.len + PR || Math.abs(e.y - v.y) > D.len + PR) continue;
    if (pushCircleOBB(e, PR, v.x, v.y, v.angle, D.len / 2, D.wid / 2)) pushed = true;
  }
  resolveCircle(e, PR, 0, e.hop ? hopSkip : null);   // 고정 장애물이 최종 우선 (점프 중엔 낮은 장애물 통과)
  if (pushed) e.x = clamp(e.x, PR, WORLD - PR), e.y = clamp(e.y, PR, WORLD - PR);
}
function unwedge(e) {
  if (!circleBlocked(e.x, e.y, PR - 4)) { e.wedgeN = 0; return false; }
  // 한 번은 일반 밀어내기에 기회를 주고, 계속 끼어 있으면 주변 빈자리 탐색
  if ((e.wedgeN = (e.wedgeN || 0) + 1) < 2) return false;
  for (let r = 40; r <= 320; r += 40) {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r;
      if (x < PR || y < PR || x > WORLD - PR || y > WORLD - PR || inWater(x, y) || circleBlocked(x, y, PR + 2)) continue;
      e.x = x; e.y = y; e.wedgeN = 0; return true;
    }
  }
  return false;
}
function separateEntities() {
  const n = entities.length;
  for (let i = 0; i < n; i++) {
    const a = entities[i]; if (!a.alive || a.state !== 'ground' || a.vehicle || a.elev) continue;
    for (let j = i + 1; j < n; j++) {
      const b = entities[j]; if (!b.alive || b.state !== 'ground' || b.vehicle || b.elev) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = PR * 2;
      if (d2 >= m * m || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), p = (m - d) / 2 / d;
      a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
      resolveCircle(a, PR); resolveCircle(b, PR);
    }
  }
}

// ---------- 비행기 / 낙하 ----------
const PLANE_HOLD = 1;   // 출발 후 이 시간(초)이 지나야 뛰어내릴 수 있음
function planeReady() { return !!plane && (plane.age || 0) >= PLANE_HOLD; }
function jumpFromPlane(e) {
  if (e.state !== 'plane' || !plane || !planeReady()) return;
  e.state = 'air'; e.air = 1; e.fall = 1;
  e.x = clamp(plane.x + rand(-6, 6), PR, WORLD - PR); e.y = clamp(plane.y + rand(-6, 6), PR, WORLD - PR);
  e.vx = plane.dx * 90; e.vy = plane.dy * 90;
  if (isPlayerView(e)) { Sfx.play('jump'); }
}
function updateAir(e, dt) {
  tickDive(e, dt);
  e.air -= dt / AIR_TIME * e.fall;
  // 급강하 중에는 수평 이동이 느려진다 (빨리 내려가는 대신 멀리 못 감)
  const sp = 240 * (1 - 0.4 * (e.fall - 1) / (DIVE.max - 1));
  let mx = e.moveX, my = e.moveY; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  const k = 1 - Math.exp(-2.2 * dt);
  e.vx += (mx * sp - e.vx) * k; e.vy += (my * sp - e.vy) * k;
  e.x = clamp(e.x + e.vx * dt, PR, WORLD - PR); e.y = clamp(e.y + e.vy * dt, PR, WORLD - PR);
  if (Math.abs(e.vx) + Math.abs(e.vy) > 20) e.angle = Math.atan2(e.vy, e.vx);
  if (e.air <= 0) land(e);
}
const LAND_SHIELD = 2.5;
function land(e) {
  const fromJump = e.state === 'jump';
  e.air = 0; e.z = 0; e.jump = null; e.state = 'ground'; e.vx *= 0.3; e.vy *= 0.3;
  const fromCar = e.carDrop; e.carDrop = false;
  if (!fromJump) e.landT = game.time;
  resolveEntity(e);
  const f = e.fall || 1; e.fall = 1; e.diveIn = false;
  if (!fromJump) applyLandingImpact(e, f);
  // 착지 보호막: 2.5초 무적, 먼저 공격하면 즉시 해제 (착지 직후 일방적으로 당하는 것 방지)
  if (!fromJump && !fromCar && e.alive && !game.training) { e.shieldT = game.time + LAND_SHIELD; e.invulnT = Math.max(e.invulnT || 0, e.shieldT); }
  for (let i = 0; i < 10; i++) { const a = rand(0, TAU); spawnP({ kind: 'smoke', x: e.x, y: e.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, life: 0.7, size: 8, size2: 22, alpha: 0.35, color: 'dust', layer: 0 }); }
  if (isPlayerView(e)) { Sfx.play('land'); shake(3); }
}
