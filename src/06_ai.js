// ================= 봇 AI =================
function makeAI() {
  const D = DIFF[settings.difficulty] || DIFF.normal;
  const v = () => rand(0.75, 1.3);
  return {
    aimErr: D.aimErr * v() * (MUT.golden ? 0.82 : 1), react: D.react * v() * (MUT.golden ? 0.8 : 1), lead: D.lead * rand(0.7, 1.1), view: D.view * rand(0.92, 1.08),
    burst: D.burst * rand(0.8, 1.2), aggro: clamp(D.aggro * v(), 0.1, 0.95), nade: D.nade * v(), turn: D.turn * rand(0.85, 1.15),
    target: null, visible: false, seenT: -99, lastSeen: null, think: rand(0, 0.2), reactT: 0, wob: rand(0, 100),
    mode: 'wander', dest: null, destLoot: null, destCrate: null, strafe: chance(0.5) ? 1 : -1, strafeT: rand(0.5, 1.5),
    chkT: 0.8, chkX: 0, chkY: 0, stuckN: 0, unstuckT: 0, unstuckA: 0, avoidSide: chance(0.5) ? 1 : -1,
    steerT: 0, steerA: 0, ban: new Map(), jumpAt: 0.5, landX: WORLD / 2, landY: WORLD / 2,
    nadeCd: rand(4, 9), burstT: 0, pauseT: 0, switchCd: 0, airdrop: null, zoneDest: null, zoneUrgent: false,
    semiT: 0, wanderT: 0, healCd: 0, crateT: 0, rzAvoid: false, lootScanT: rand(0, 0.5), crateScanT: rand(0, 1),
    faceA: null, idleFire: false, smokeCd: 0, path: null, pathI: 0, pathGoal: null, pathCd: rand(0, 0.3), pathAge: 0, directT: 0, direct: false,
    drive: null, vehGo: null, vehCd: rand(4, 12), driveDest: null, driveStuck: 0, revT: 0, towerGo: null, towerT: 0, lockT: 0, gadCd: rand(3, 8),
    hunt: null, huntT: 0, towerCd: rand(10, 25),
    diveErr: rand(-1, 1) * (D.aimErr > 0.1 ? 0.05 : 0.015), pushT: 0, mineCd: rand(8, 20),
    // 전술 두뇌 (06c_ai_brain.js): iq = 전술 수준
    iq: clamp((D.iq || 0.65) * rand(0.88, 1.12) + (MUT.golden ? 0.15 : 0), 0.15, 1), mem: new Map(), stance: null, foe: null,
  };
}

// 비행기에서 뛰어내릴 지점/시점 결정
function aiPlanJump(e) {
  const ai = e.ai, p = plane;
  let tx = world.isle ? world.isle.core.x : WORLD / 2, ty = world.isle ? world.isle.core.y : WORLD / 2, bs = -Infinity;
  const spots = game.landSpots || (game.landSpots = []);
  const glide = AIR_TIME * 240 * 0.8;
  for (let i = 0; i < 14; i++) {
    // 비행 경로 위 한 점에서 활강 가능한 범위 안의 후보
    const tt = rand(p.tIn + 0.02, p.tOut - 0.02), side = rand(-1, 1) * glide * 0.95;
    let cx = clamp(p.x0 + p.dx * p.len * tt - p.dy * side, 200, WORLD - 200), cy = clamp(p.y0 + p.dy * p.len * tt + p.dx * side, 200, WORLD - 200);
    if (chance(0.7)) {
      let bb = null, bd = 380;
      for (const b of world.buildings) { const d = dist(cx, cy, b.x + b.w / 2, b.y + b.h / 2); if (d < bd) { bd = d; bb = b; } }
      if (bb) { cx = bb.x + bb.w / 2 + rand(-20, 20); cy = bb.y + bb.h / 2 + rand(-20, 20); }
    }
    if (coastDist(cx, cy) < 90 || inWater(cx, cy)) continue;   // 바다·물에는 내리지 않음
    let md = 3000; for (const s of spots) md = Math.min(md, dist(cx, cy, s.x, s.y));
    const sc = Math.min(md, 900) + rand(0, 160);
    if (sc > bs) { bs = sc; tx = cx; ty = cy; }
  }
  let t = ((tx - p.x0) * p.dx + (ty - p.y0) * p.dy) / p.len;
  t = clamp(t, p.tIn + 0.01, p.tOut - 0.01);
  const cx = p.x0 + p.dx * p.len * t, cy = p.y0 + p.dy * p.len * t;
  const maxGlide = AIR_TIME * 240 * 0.8, d = dist(cx, cy, tx, ty);
  if (d > maxGlide) { const k = maxGlide / d * rand(0.55, 1); tx = cx + (tx - cx) * k; ty = cy + (ty - cy) * k; }
  ai.landX = clamp(tx, 120, WORLD - 120); ai.landY = clamp(ty, 120, WORLD - 120);
  spots.push({ x: ai.landX, y: ai.landY });
  ai.jumpAt = clamp(t + rand(-0.015, 0.015), p.tIn, p.tOut);
}

function aiUpdate(e, dt) {
  const ai = e.ai;
  if (e.state === 'plane') { if (plane && plane.t >= ai.jumpAt) jumpFromPlane(e); return; }
  if (e.state === 'air') {
    const dx = ai.landX - e.x, dy = ai.landY - e.y, d = Math.hypot(dx, dy);
    if (d > 20) { e.moveX = dx / d; e.moveY = dy / d; } else { e.moveX = 0; e.moveY = 0; }
    // 급강하: 목표 위에 거의 도달했고 고도가 남으면 빨리 내려가 먼저 착지, 안전 고도 전에 놓는다
    const glideLeft = Math.max(0, e.air - 0.1) * AIR_TIME * 170;
    const brake = diveBrakeAir(Math.min(DIVE.max, e.fall + DIVE.up * 0.2)) + 0.05 + ai.diveErr;
    e.diveIn = d < glideLeft && e.air > brake;
    return;
  }
  if (e.state === 'jump') { e.moveX = 0; e.moveY = 0; return; }
  if (!e.vehicle) aiHop(e, dt);
  if (aimbotOn(e)) e.aimLock = ai.target && ai.target.alive && ai.visible ? ai.target : null;
  if (e.vehicle) {
    ai.think -= dt; if (ai.think <= 0) { ai.think = rand(0.13, 0.21); aiPerceive(e); aiPlan(e); }
    // 야간: 평소엔 하이빔으로 길을 밝히고, 적을 발견하면 위치를 숨기려 끈다
    if (isWeatherDark()) e.vehicle.beam = !((ai.target && ai.target.alive && game.time - ai.seenT < 3) || (ai.threat && ai.threat.alive && game.time - (ai.threatT || -9) < 3));
    aiDrive(e, dt); return;
  }
  if (ai.passive) { aiPassiveMove(e, dt); return; }
  if (e.silo && aiSiloOperate(e)) return;
  if (e.uplink && aiUplinkOperate(e)) return;
  ai.gadCd -= dt; ai.vehCd -= dt; ai.towerCd -= dt;
  ai.think -= dt; ai.nadeCd -= dt; ai.switchCd -= dt; ai.strafeT -= dt; ai.reactT -= dt; ai.semiT -= dt;
  ai.healCd -= dt; ai.steerT -= dt; ai.wanderT -= dt; ai.lootScanT -= dt; ai.crateScanT -= dt; ai.smokeCd -= dt;
  if (ai.think <= 0) { ai.think = rand(0.13, 0.21); aiPerceive(e); aiPlan(e); }
  const T = ai.target;
  let move = null, face = null, fire = false;
  ai.idleFire = false; ai.faceA = null;

  let urgent = false;
  const danger = e.elev ? null : aiOrdDanger(e);
  if (danger) { const a = Math.atan2(e.y - danger.y, e.x - danger.x); move = { x: e.x + Math.cos(a) * 220, y: e.y + Math.sin(a) * 220 }; urgent = true; }
  // 추적 미사일 회피: 엄폐물로 숨거나 격추
  const msl = incomingMissile(e);
  let mslFace = null;
  if (msl) {
    if (e.elev && !towerLeap(e, Math.atan2(e.y - msl.y, e.x - msl.x) + (chance(0.5) ? 1.2 : -1.2))) descendTower(e);   // 2.5D면 미사일 옆으로 뛰어내림
    const d = dist(e.x, e.y, msl.x, msl.y), eta = d / Math.max(300, msl.spd);
    const cov = coverNear(e, Math.min(380, eta * moveSpeed(e) * 1.1 + 40));
    urgent = true;
    if (cov) move = cov;
    else {
      if (e.inv.smoke > 0 && ai.smokeCd <= 0 && canAct(e)) { ai.smokeCd = 6; e.inv.smoke--; spawnGrenade(e, 'smoke', Math.atan2(msl.y - e.y, msl.x - e.x), 40, 0.25); afterThrowCheck(e); }
      const a = Math.atan2(msl.y - e.y, msl.x - e.x) + Math.PI / 2 * ai.strafe;
      if (!move) move = { x: e.x + Math.cos(a) * 160, y: e.y + Math.sin(a) * 160 };
      if (curGun(e) && !GUNS[curGun(e).id].missile && d < 650) mslFace = Math.atan2(msl.y - e.y, msl.x - e.x);
    }
  }
  // 미사일에 조준당하는 중: 발사 전에 시야를 끊을 엄폐물로
  if (!move && !msl && !e.vehicle) { const lk = lockOn(e); if (lk && lk.p > 0.3) { const cov = coverNear(e, 300); if (cov) { move = cov; urgent = true; } } }
  // 탄도 미사일 표적: 회복하며 가까운 건물 안으로
  if (!move) { const bal = aiBallisticReact(e); if (bal) { move = bal; urgent = true; } }
  if (isBlind(e) && !danger && !msl) { aiBlind(e, dt); return; }
  // 나를 쫓는 추적탄: 물러나며 쏴서 맞힌다
  const sk = seekerOn(e);
  if (sk && curGun(e) && !GUNS[curGun(e).id].missile && isArmed(e)) mslFace = Math.atan2(sk.y - e.y, sk.x - e.x) + aimNoise(e) * 1.6;
  ai.seaPlanCd = Math.max(0, (ai.seaPlanCd || 0) - dt);
  if (e.deep && !ai.vehGo && !ai.seaSwimCommit) {
    let foundBoat = null;
    if (ai.seaPlanCd <= 0) {
      ai.seaPlanCd = 1.5;
      foundBoat = aiPickBoat(e, ai.zoneUrgent ? ai.zoneDest : ai.dest);
      if (foundBoat) { ai.vehGo = foundBoat.v; ai.vehGoT = game.time + 24; ai.boatDest = foundBoat.dest ? { x: foundBoat.dest.x, y: foundBoat.dest.y } : null; ai.shoreEscapeT = 0; }
    }
    if (!foundBoat && !ai.vehGo) ai.shoreEscapeT = game.time + 2.5;
  }
  // 깊은 바다에 빠지면 배를 타거나 완전히 뭍 안쪽(coastDist >= 45)까지 탈출해 재진입 ping-pong 방지
  if (!move && !ai.vehGo && !ai.seaSwimCommit && (e.deep || ((ai.shoreEscapeT || 0) > game.time && coastDist(e.x, e.y) < 45))) {
    const n = coastNormal(e.x, e.y); move = { x: e.x - n.x * 320, y: e.y - n.y * 320 }; urgent = true;
  } else if ((ai.shoreEscapeT || 0) > 0 && coastDist(e.x, e.y) >= 45) {
    ai.shoreEscapeT = 0; ai.path = null;
    if (ai.dest && needSeaCross(e.x, e.y, ai.dest.x, ai.dest.y)) ai.dest = null;
  }
  if (!move) { const hz = hazardNear(e); if (hz) { const a = Math.atan2(e.y - hz.y, e.x - hz.x); move = { x: e.x + Math.cos(a) * 240, y: e.y + Math.sin(a) * 240 }; urgent = true; } }

  // 착지 보호막 동안은 교전보다 파밍: 바로 옆 적이 아니면 전투 분기를 건너뜀
  const looting = e.shieldT > game.time && T && dist2(e.x, e.y, T.x, T.y) > 200 * 200;
  // 가까운 느린 적 차량 탈취 (측면에서만)
  if (!e.vehicle && !e.elev && !((e.stunT || 0) > game.time) && !e.heal && !ai.flee && ai.aggro > 0.4 && e.hp > 40 && !(ai.hijackCd > game.time) && !(game.vehBoomT && !game.vehBoomDone)) {
    const hj = findHijackCandidate(e);
    if (hj && hj.ok && hj.v.driver && hj.v.driver !== e) { ai.hijackCd = game.time + 2; if (tryHijack(e)) return; }
  }
  if (T && T.alive && ai.visible && !looting) {
    if (e.speedNow < 14 && !e.heal) ai.combatIdleT = (ai.combatIdleT || 0) + dt; else ai.combatIdleT = 0;
    if (ai.combatIdleT > 0.9) { ai.combatIdleT = 0; ai.coverStallT = 0; ai.cov = null; ai.strafe = -ai.strafe; ai.unstuckT = 0.4; ai.unstuckA = Math.atan2(T.y - e.y, T.x - e.x) + Math.PI / 2 * ai.strafe; }
    const d = dist(e.x, e.y, T.x, T.y);
    if (ai.switchCd <= 0) aiChooseWeapon(e, d);
    const g = curGun(e);
    const spd = g ? GUNS[g.id].speed : 1e9, lt = d / spd * ai.lead;
    const px = T.x + T.vx * lt, py = T.y + T.vy * lt;
    face = Math.atan2(py - e.y, px - e.x) + aimNoise(e);
    // 적 옆의 폭발물(통·주유기·불붙은 물체)을 대신 쏴서 터뜨림
    const xp = aiExplosiveNear(e, T, d); if (xp) face = Math.atan2(xp.y - e.y, xp.x - e.x) + aimNoise(e) * 0.5;
    // 전황 판단 (체력 추정·무기·주변 적) → 교전 자세
    const stance = aiStance(e, T, g);
    ai.ambush = null;
    // 회복 중 그 적의 사거리 안이면: 거의 끝났으면 마저, 아니면 반격하거나 끊고 엄폐 (둔한 봇은 멀면 그냥 회복)
    if (e.heal && e.heal.total - e.heal.t > 0.5 && d < entReach(T) + 40 && !(ai.iq < 0.35 && d > 300)) {
      e.heal = null;
      if (!(isArmed(e) && (e.hp > 45 || d < 220) && (ai.adv || 0) > -0.35)) { ai.stance = 'retreat'; ai.stanceSince = game.time; ai.stanceT = game.time + 1.5; }
    }
    // 위급하면 연막 후 후퇴
    if (e.hp < 35 && e.inv.smoke > 0 && ai.smokeCd <= 0 && d < 450) { ai.smokeCd = 12; aiThrowSmoke(e, T); }
    // 체력이 낮거나 비무장이면 후퇴 (회복 후 재교전)
    const canHeal = e.inv.bandage + e.inv.medkit > 0;
    const retreat = (e.hp < 38 && canHeal && d > 110) || (!isArmed(e) && isArmed(T) && d > 70) || (stance === 'retreat' && d > 90);
    if (!move) {
      if (ai.zoneUrgent && ai.zoneDest) move = ai.zoneDest;
      else if (retreat) { move = aiRetreatMove(e, T, d); urgent = true; }
      else { move = aiCombatMove(e, T, d, g, stance, dt); if (stance === 'push' && d > 260 && !(g && g.mag > 0 && d < GUNS[g.id].range * 0.8)) urgent = true; }
    }
    if (g && GUNS[g.id].missile) ai.lockT += dt * (isConcealed(T) ? 0 : 1); else ai.lockT = 0;
    // 봇도 조준하는 동안 잠금이 차오름 → 표적 화면에 락온 경고
    if (g && GUNS[g.id].missile && ai.lockT > 0.05) e.lock = { target: T, t: Math.min(0.6, ai.lockT / 0.9 * 0.6) }; else if (e.lock) e.lock = null;
    if (ai.reactT <= 0 && Math.abs(angDiff(e.angle, face)) < 0.35 && (!retreat || d < 200)) fire = decideFire(e, T, d, g, dt);
    if (retreat && !fire) face = null;
    if (ai.gadCd <= 0) aiGadget(e, T, d, retreat, face);
    aiMines(e, T, retreat);
    if (ai.nadeCd <= 0 && !e.heal && throwTotal(e) > 0) {
      ai.nadeCd = rand(5, 10);
      if (chance(ai.nade * 0.5 + (e.inv.cas > 0 ? 0.25 : 0))) aiUseThrowable(e, T, d, px, py, true);
    }
  } else {
    // 밀리던 적이 시야 밖으로 달아나면 도발
    if (!move && !ai.zoneUrgent && !ai.rzAvoid) {
      const ts = aiOutOfSight(e, dt);
      if (ts) move = ts;
      else if (ai.stance && ((e.heal && !aiExposure(e)) || ai.idleFire || (curGun(e) && curGun(e).reloadT > 0))) ai.holdStill = true;
    }
    if (!move && !ai.holdStill && ai.lastSeen && game.time - ai.seenT < 5 && !ai.zoneUrgent && !ai.rzAvoid) {
      const ls = ai.lastSeen, d = dist(e.x, e.y, ls.x, ls.y);
      face = Math.atan2(ls.y - e.y, ls.x - e.x);
      if (ai.nadeCd <= 0 && throwTotal(e) > 0 && d > 170 && d < 640 && game.time - ai.seenT < 2.5) {
        ai.nadeCd = rand(6, 12);
        if (chance(ai.nade)) aiUseThrowable(e, null, d, ls.x, ls.y, false);
      }
      const chase = ai.aggro > 0.55 && e.hp > 50 && isArmed(e);
      if (d <= 40) ai.lastSeen = null;
      else if (chase) move = ls;
      else {
        // 쫓지 않을 거면 그 적에게서 가려지는 곳으로 가서 회복
        const X = ai.iq >= 0.35 ? aiExposure(e) : null, sp = X && aiSafeSpot(e, X);
        if (sp) { move = sp; urgent = true; }
        else if (e.hp < 75 && ai.healCd <= 0) maybeHeal(e);
      }
    }
    const th = ai.threat;
    if (!move && th && th.alive && game.time - ai.threatT < 2.5 && !isArmed(e) && isArmed(th) && dist(e.x, e.y, th.x, th.y) < 450 && !ai.zoneUrgent) {
      const a = Math.atan2(e.y - th.y, e.x - th.x);
      move = { x: e.x + Math.cos(a) * 200, y: e.y + Math.sin(a) * 200 };
      if (ai.destLoot && dist(ai.destLoot.x, ai.destLoot.y, th.x, th.y) > dist(e.x, e.y, th.x, th.y)) move = ai.destLoot;
    }
    ai.lockT = Math.max(0, ai.lockT - dt * 2); if (e.lock) e.lock = null;
    // 교전 거리 밖 적의 사거리 안: 엄폐하거나 사거리 밖으로
    if (!move && ai.evade && !ai.zoneUrgent) {
      const V = ai.evade;
      if (game.time > V.until || !V.foe.alive) ai.evade = null;
      else { const X = aiExposure(e); if (X) { const sp = aiSafeSpot(e, X); if (sp) { move = sp; urgent = true; aiHealCancelFar(e, sp); } } else ai.evade = null; }
    }
    // 나를 노리다 약해진 적: 보이지 않아도 기억을 따라 쫓아감
    if (!move && ai.pursue && !ai.zoneUrgent) { const pm = aiPursueMove(e); if (pm) { move = pm; urgent = true; ai.mode = 'pursue'; } }
    if (!move && !ai.holdStill && !ai.zoneUrgent && aiAmbushing(e)) ai.holdStill = true;
    if (!move && !ai.holdStill) move = aiIdleMove(e, dt);
    ai.holdStill = false;
    if (!th || !th.alive) { aiMines(e, null, false); aiClearMinefield(e); if ((ai.fieldWait || 0) > game.time) move = null; }
    aiMineShoot(e);
    if (ai.faceA != null) face = ai.faceA;
  }
  ai.wasVis = !!(T && T.alive && ai.visible);
  // 감정 표현: 사건에 대한 반응이 움직임에도 드러남
  const fa = aiFlashAvoid(e);
  if (fa != null) { face = fa; fire = false; mslFace = null; }
  move = aiAvoidMines(e, move);
  move = aiDeepGuard(e, move);
  if (mslFace != null) { face = mslFace; if (Math.abs(angDiff(e.angle, face)) < 0.12 && ai.semiT <= 0) { fire = true; ai.semiT = 0.12; } }
  if (e.elev) {
    // 감시탑 위: 좁게 움직이며 저격, 필요하면 내려옴
    ai.towerT -= dt;
    const gg = curGun(e);
    const out = ai.zoneUrgent || ai.towerT <= 0 || (!isArmed(e)) || (e.hp < 35 && e.inv.bandage + e.inv.medkit <= 0) || (ai.rzAvoid) || laserNear(e, 300);
    if (out) {
      // 급할 때(자기장·레이저·위험)는 2.5D면 바로 뛰어내림: 자기장 쪽으로, 아니면 사다리
      const hurry = ai.zoneUrgent || laserNear(e, 300) || (e.lastHit && game.time - e.lastHit.t < 1.5);
      const za = zone ? Math.atan2(zone.y - e.y, zone.x - e.x) : e.angle;
      if (!(hurry && ai.iq >= 0.3 && towerLeap(e, za))) descendTower(e);
      ai.towerCd = rand(25, 50); move = null;
    }
    else { move = { x: e.elev.x + Math.sin(game.time * 0.7 + ai.wob) * 22, y: e.elev.y + Math.cos(game.time * 0.5 + ai.wob) * 18 }; if (gg && gg.mag === 0) startReload(e); }
  }
  if (move && e.elev) { const dx = move.x - e.x, dy = move.y - e.y, dl = Math.hypot(dx, dy); e.moveX = dl > 6 ? dx / dl * 0.6 : 0; e.moveY = dl > 6 ? dy / dl * 0.6 : 0; }
  else if (move) aiSteer(e, move.x, move.y, dt); else { e.moveX = 0; e.moveY = 0; }
  if (face == null && (e.moveX || e.moveY)) face = Math.atan2(e.moveY, e.moveX);
  if (face != null) { const diff = angDiff(e.angle, face), mx = ai.turn * dt; e.angle += clamp(diff, -mx, mx); }
  e.sprintIn = aiWantSprint(e, move, urgent, fire, T);
  if (fire) fireWeapon(e);
  else if (ai.idleFire && face != null && Math.abs(angDiff(e.angle, face)) < 0.2) fireWeapon(e);
  else if (e.inv.melee === 'katana' && e.slot === 2 && e.fireCd <= 0 && T && ai.visible && dist(e.x, e.y, T.x, T.y) < 380 && Math.abs(angDiff(e.angle, Math.atan2(T.y - e.y, T.x - e.x))) < 0.5) fireWeapon(e);
  // 탄창이 비면 재장전, 탄약이 없으면 즉시 무기 교체
  const g = curGun(e);
  if (g && g.mag === 0 && g.reloadT <= 0 && !startReload(e)) aiChooseWeapon(e, T ? dist(e.x, e.y, T.x, T.y) : 300);
}

function aiPerceive(e) {
  const ai = e.ai;
  aiSpotMines(e);
  if (isBlind(e)) { ai.visible = false; if (ai.target && game.time - ai.seenT > 0.8) ai.target = null; return; }
  let best = null, bs = Infinity;
  const dark = isWeatherDark(), wScale = weatherVisionScale();
  const view = ai.view * wScale * (e.elev ? 1.45 : 1) * (e.vehicle ? 0.8 : 1), nightView = dark && !e.inv.nvg ? 300 * wScale * (1 - 0.25 * darkDeep()) : Infinity;
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || o.dummy || (e.trBot && o.trBot) || (o === player && game.cheat && game.cheat.invis)) continue;
    const dx = o.x - e.x, dy = o.y - e.y, d2 = dx * dx + dy * dy;
    if (d2 > view * view) continue;
    const d = Math.sqrt(d2);
    if (d > nightView && o.revealT <= 0 && o.flashT <= 0 && !(o.vehicle && d < (beamOn(o.vehicle) ? 1400 : 700)) && !litByBeams(o.x, o.y)) continue;
    if (isHiddenFrom(o, e, d)) continue;
    if (o.building && o.building !== e.building && o.building.roofStyle && o.revealT <= 0 && d > 240 && !e.elev) continue;
    if (!hasLOS(e.x, e.y, o.x, o.y, true, !!(e.elev || o.elev))) continue;
    memSee(e, o);
    let s = d;
    if (o === ai.target) s *= 0.6;
    if (o === game.bounty) s *= 0.75;
    if (e.lastHit && e.lastHit.e === o && game.time - e.lastHit.t < 3) s *= 0.5;
    if (ai.pursue && ai.pursue.e === o) s *= 0.4;
    if (s < bs) { bs = s; best = o; }
  }
  if (best) {
    const d = dist(e.x, e.y, best.x, best.y);
    const armed = isArmed(e), tArmed = isArmed(best);
    const provoked = e.lastHit && e.lastHit.e === best && game.time - e.lastHit.t < 4;
    let er = armed ? lerp(150, ai.view * 0.8, ai.aggro * 0.7) : (tArmed ? 90 : 150);
    if (e.landT !== undefined && game.time - e.landT < 40) er = Math.min(er, 125);
    if (e.elev && armed) er = view * 0.95;
    if (best === game.bounty && armed && e.hp > 50) er = Math.max(er, ai.view * 0.85);
    if (e.vehicle && VEHICLES[e.vehicle.type].gun && !e.vehicle.over) er = Math.max(er, 900);   // 미니건 보트는 멀리서도 교전
    const sticky = best === ai.target && game.time - ai.seenT < 1.5;
    const hunted = ai.pursue && ai.pursue.e === best;
    if (!(provoked || d < er || sticky || hunted)) {
      // 교전 거리 밖이어도 그 적의 사거리 안이면 반격·선제타격·이탈 중 하나
      const resp = e.vehicle ? 'ignore' : aiRangeResponse(e, best, d);
      if (resp !== 'fight') {
        if (resp === 'evade') ai.evade = { foe: best, until: game.time + 2.5 };
        ai.threat = best; ai.threatT = game.time; best = null;
      }
    }
  }
  ai.visible = !!best;
  if (best) {
    if (best !== ai.target) {
      const provoked = e.lastHit && e.lastHit.e === best && game.time - e.lastHit.t < 2;
      ai.reactT = ai.react * (ai.target ? 0.5 : 1) * (provoked ? 0.6 : 1);
      // 매복 중 겨누던 쪽에서 나타나면 훨씬 빨리 반응
      if (ai.ambush && Math.abs(angDiff(ai.ambush.a, Math.atan2(best.y - e.y, best.x - e.x))) < 0.7) { ai.reactT *= 0.35; ai.ambush = null; }
    }
    ai.target = best; ai.seenT = game.time; ai.lastSeen = { x: best.x, y: best.y };
  } else {
    if (ai.target && (!ai.target.alive || game.time - ai.seenT > 0.8)) ai.target = null;
    const lh = e.lastHit;
    if (lh && !lh.remote && game.time - lh.t < 0.4 && lh.e && lh.e.alive && lh.e !== e) {
      memHear(e, lh.e, lh.e.x, lh.e.y, 60);
      ai.lastSeen = { x: lh.e.x + rand(-60, 60), y: lh.e.y + rand(-60, 60) };
      ai.seenT = game.time - 0.5;
    }
  }
  aiUseTrackerInfo(e);
  aiHear(e);
}

function aiPlan(e) {
  const ai = e.ai, Z = zone;
  let urgent = false;
  if (dist(e.x, e.y, Z.x, Z.y) > Z.r - 50) urgent = true;
  else if (Z.state !== 'done') {
    const dn = dist(e.x, e.y, Z.nx, Z.ny);
    if (dn > Z.nr * 0.85) {
      const tl = Z.state === 'wait' ? Z.t + PHASES[Z.phase].shrink * 0.5 : Z.t * 0.7;
      const need = (dn - Z.nr * 0.5) / (BASE_SPEED * 0.8);
      if (need > tl - 12) urgent = true;
    }
  }
  // 한번 자기장 안으로 가기로 했으면 목적지에 닿을 때까지 밀고 들어감 (경계에서 왔다 갔다 하지 않게)
  if (urgent) ai.zoneLatch = game.time + 6;
  else if (ai.zoneLatch > game.time && ai.zoneDest && dist(e.x, e.y, ai.zoneDest.x, ai.zoneDest.y) > 60) urgent = true;
  ai.zoneUrgent = urgent;
  if (urgent) {
    const done = Z.state === 'done';
    const tx = done ? Z.x : Z.nx, ty = done ? Z.y : Z.ny, tr = done ? Z.r : Z.nr;
    if (!ai.zoneDest || dist(ai.zoneDest.x, ai.zoneDest.y, tx, ty) > Math.max(30, tr * 0.7)) ai.zoneDest = randInCircle(tx, ty, Math.max(8, tr * 0.5));
  }
  ai.rzAvoid = !!(redzone && dist(e.x, e.y, redzone.x, redzone.y) < redzone.r + 40 && !(e.building && e.building.roofStyle));
  if (ai.hunt && (!ai.hunt.alive || (ai.hunt !== game.bounty && !(ai.huntSilo && siloExposed(ai.hunt))) || game.time > ai.huntT || e.hp < 45)) { ai.hunt = null; ai.huntSilo = false; }
  aiSiloPlan(e);
  aiUplinkPlan(e);
  aiPursuePlan(e);
  if (!ai.hunt && game.bounty && game.bounty !== e && game.bounty.alive && isArmed(e) && e.hp > 60 && dist(e.x, e.y, game.bounty.x, game.bounty.y) < 1500 && chance(ai.aggro * 0.08)) { ai.hunt = game.bounty; ai.huntT = game.time + 25; }
  if (game.vehBoomT && ai.vehGo) ai.vehGo = null;
  if (e.vehicle && vehBoomLeft() >= 0 && vehBoomLeft() < 7 && !e.vehicle.z) exitVehicle(e);   // 곧 차량이 모두 터짐: 미리 내림
  const dest = urgent ? ai.zoneDest : ai.dest;
  const cross = !!(world.landF && dest && needSeaCross(e.x, e.y, dest.x, dest.y));
  if (!e.vehicle && !e.elev && !ai.vehGo && cross && !game.vehBoomT) {
    let boat = null;
    if ((ai.seaPlanCd || 0) <= 0) {
      ai.seaPlanCd = 1.5;
      boat = aiPickBoat(e, dest);
      if (boat) { ai.vehGo = boat.v; ai.vehGoT = game.time + 28; ai.boatDest = boat.dest ? { x: boat.dest.x, y: boat.dest.y } : null; ai.patrol = null; ai.seaSwimCommit = false; }
    }
    if (!ai.vehGo) {
      if (urgent && ai.zoneDest && needSeaCross(e.x, e.y, ai.zoneDest.x, ai.zoneDest.y)) ai.seaSwimCommit = true;
      else { ai.seaSwimCommit = false; if (ai.dest && needSeaCross(e.x, e.y, ai.dest.x, ai.dest.y)) ai.dest = null; }
    }
  } else if (!cross) { ai.seaSwimCommit = false; }
  if (!e.vehicle && !e.elev && !ai.vehGo && ai.vehCd <= 0 && !ai.target && !game.vehBoomT) {
    ai.vehCd = rand(3, 7);
    const far = dest ? dist(e.x, e.y, dest.x, dest.y) : 0;
    const boat = aiPickBoat(e, dest);
    const armedV = boat ? null : aiArmedVehicle(e);
    if (boat) { ai.vehGo = boat.v; ai.vehGoT = game.time + 20; ai.boatDest = boat.dest ? { x: boat.dest.x, y: boat.dest.y } : null; ai.patrol = null; }
    else if (armedV && !entities.some(o => o !== e && o.ai && o.ai.vehGo === armedV)) { ai.vehGo = armedV; ai.vehGoT = game.time + 12; }
    else if (far > 1100 || (urgent && far > 700)) {
      let bv = null, bd = 420;
      for (const v of vehicles) { if (v.dead || v.driver || v.hp < VEHICLES[v.type].hp * 0.35 || isBoat(v) || (inWater(v.x, v.y) && !isHover(v)) || (v.fuel < 0.1 && !pumpNear(v.x, v.y, 400))) continue; const d = dist(e.x, e.y, v.x, v.y); if (d < bd && !entities.some(o => o !== e && o.ai && o.ai.vehGo === v)) { bd = d; bv = v; } }
      if (bv) { ai.vehGo = bv; ai.vehGoT = game.time + 12; }
    }
  }
  if (!e.elev && !ai.towerGo && ai.towerCd <= 0 && !urgent && !ai.target && isArmed(e)) {
    ai.towerCd = rand(6, 14);
    const g = e.inv.guns.find(g => g && GUNS[g.id].range >= 1000 && !GUNS[g.id].missile);
    if (g && chance(0.5)) for (const t of world.towers) {
      if ((t.occupant && t.occupant.alive && t.occupant.elev === t) || dist(e.x, e.y, t.x, t.y) > 650 || !inZoneSafe(t.x, t.y)) continue;
      if (entities.some(o => o !== e && o.ai && o.ai.towerGo === t)) continue;
      ai.towerGo = t; ai.towerGoT = game.time + 14; break;
    }
  }
  if (ai.airdrop && (ai.airdrop.opened || !drops.includes(ai.airdrop))) ai.airdrop = null;
  if (!ai.airdrop && !ai.target) for (const d of drops) {
    if (d.opened || !d.landed || dropLocked(d, e) || !inZoneSafe(d.x, d.y)) continue;
    const dd = dist(e.x, e.y, d.x, d.y);
    if (dd < 1100 && chance(0.03 * ai.aggro * (dd < 500 ? 3 : 1))) { ai.airdrop = d; break; }
  }
}

function aiIdleMove(e, dt) {
  const ai = e.ai, inv = e.inv;
  if (ai.zoneUrgent && ai.zoneDest) { ai.mode = 'zone'; return ai.zoneDest; }
  if (ai.rzAvoid && redzone) {
    ai.mode = 'redzone';
    const b = nearestRoofedBuilding(e.x, e.y, 420);
    if (b) return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const a = Math.atan2(e.y - redzone.y, e.x - redzone.x);
    return { x: redzone.x + Math.cos(a) * (redzone.r + 140), y: redzone.y + Math.sin(a) * (redzone.r + 140) };
  }
  // 다쳤는데 쏠 수 있는 적이 있으면 먼저 가려지는 곳으로 (회복 중이면 오래 남은 회복은 끊고 달림)
  if (ai.iq >= 0.35 && (e.heal || (e.hp < 80 && e.inv.bandage + e.inv.medkit + e.inv.pills + e.inv.soda > 0))) {
    const X = aiExposure(e);
    if (X && !(e.heal && e.heal.total - e.heal.t < 0.6)) {
      const sp = aiSafeSpot(e, X);
      if (sp) {
        aiHealCancelFar(e, sp);
        ai.mode = 'healcover'; ai.faceA = Math.atan2(X.r.y - e.y, X.r.x - e.x);
        return sp;
      }
    }
  }
  if (game.time - ai.seenT > 2.2 && !e.heal && ai.healCd <= 0) maybeHeal(e);
  if (e.heal) { ai.mode = 'heal'; return null; }
  if (aiPotato(e)) { ai.mode = 'potato'; return null; }
  const g = curGun(e);
  if (g && g.reloadT <= 0 && g.mag < gunMag(g) * 0.6 && inv.ammo[GUNS[g.id].ammo] > 0) startReload(e);
  if ((e.slot === 2 || e.slot === 3) && (inv.guns[0] || inv.guns[1]) && ai.switchCd <= 0) aiChooseWeapon(e, 300);
  if (ai.leash) { ai.mode = 'leash'; return aiLeashPoint(e, ai.leash); }
  // 끝판(4명 이하): 들은 소리·본 위치로 사냥하거나 원 안 엄폐 자리에서 기다림
  if (!e.trBot && aiAliveN() <= 4 && !ai.vehGo && !ai.siloGo && !ai.airdrop) {
    const st = aiStalk(e); if (st) { ai.mode = 'stalk'; return st; }
    const hd = aiEndgameHold(e); if (hd !== undefined) { ai.mode = 'hold'; return hd; }
  }
  // 차량 탑승
  if (ai.vehGo) {
    const v = ai.vehGo;
    const keepBoat = isBoat(v) && (ai.boatDest || e.inWater) && (!ai.target || dist(e.x, e.y, ai.target.x, ai.target.y) > 260);
    if (v.dead || v.driver || game.time > ai.vehGoT || (ai.target && !keepBoat)) ai.vehGo = null;
    else if (dist(e.x, e.y, v.x, v.y) < VEHICLES[v.type].len / 2 + PR + 26) {
      if (enterVehicle(e, v)) { ai.driveDest = ai.zoneUrgent && ai.zoneDest ? ai.zoneDest : (ai.dest || pickDriveDest(e)); ai.driveStuck = 0; ai.path = null; ai.vehT = game.time; ai.vehGo = null; }
      return null;   // 점프·투척 중이라 못 탔으면 다음 틱에 다시 (vehGoT가 지나면 포기)
    } else { ai.mode = 'vehicle'; return { x: v.x, y: v.y }; }
  }
  // 미사일 사일로
  if (ai.siloGo) { const sg = aiSiloMove(e); if (sg) return sg; if (e.silo) return null; }
  // 궤도 레이저 관제소
  if (ai.ulGo) { const ug = aiUplinkMove(e); if (ug) return ug; if (e.uplink) return null; }
  // 감시탑
  if (ai.towerGo) {
    const t = ai.towerGo;
    if ((t.occupant && t.occupant.alive && t.occupant.elev === t) || game.time > ai.towerGoT) ai.towerGo = null;
    else if (dist(e.x, e.y, t.ladder.x, t.ladder.y) < 34) { if (climbTower(e, t)) ai.towerT = rand(22, 50); ai.towerGo = null; return null; }
    else { ai.mode = 'tower'; return t.ladder; }
  }
  // 현상금 사냥
  if (ai.hunt) { ai.mode = 'hunt'; return { x: ai.hunt.x + Math.sin(game.time + ai.wob) * 80, y: ai.hunt.y + Math.cos(game.time + ai.wob) * 80 }; }
  // 보급 기구 사격
  if (isArmed(e) && balloons.length && curGun(e)) {
    for (const B of balloons) { const d = dist(e.x, e.y, B.x, B.y); if (d < 620 && d > 80 && !raycast(e.x, e.y, B.x, B.y)) { ai.faceA = Math.atan2(B.y - e.y, B.x - e.x); ai.idleFire = true; break; } }
  }
  // 보급
  if (ai.airdrop) {
    const d = ai.airdrop;
    if (d.landed) {
      if (dist(e.x, e.y, d.x, d.y) < PR + 64) { openDrop(d, e); if (!dropLocked(d, e)) ai.airdrop = null; }
      else { ai.mode = 'airdrop'; return { x: d.x, y: d.y }; }
    } else { ai.mode = 'airdrop'; return { x: d.x + 90, y: d.y + 90 }; }
  }
  // 전리품
  if (ai.destLoot && (!loots.includes(ai.destLoot) || lootValue(e, ai.destLoot.item) <= 0 || (threatNear(e, ai.destLoot.x, ai.destLoot.y, 200) && dist(e.x, e.y, ai.destLoot.x, ai.destLoot.y) > 60))) ai.destLoot = null;
  if (!ai.destLoot && ai.lootScanT <= 0) { ai.lootScanT = 0.45; ai.destLoot = aiFindLoot(e); }
  if (ai.destLoot) {
    const L = ai.destLoot;
    if (dist(e.x, e.y, L.x, L.y) < PR + 34) {
      const r = takeLoot(e, L, true);
      if (r) afterTake(e, L, r); else ai.ban.set(L.id, game.time + 30);
      ai.destLoot = null;
    } else { ai.mode = 'loot'; return L; }
  }
  // 건물 수색 지점
  const cm = aiCacheMove(e); if (cm === 'stay') return null; if (cm) return cm;
  // 상자 부수기
  if (ai.destCrate && ai.destCrate.dead) ai.destCrate = null;
  if (!ai.destCrate && ai.crateScanT <= 0) {
    ai.crateScanT = 1.3;
    if ((!inv.guns[0] && !inv.guns[1]) || chance(0.3)) ai.destCrate = aiFindCrate(e);
  }
  if (ai.destCrate) {
    const c = ai.destCrate, cx = c.x + c.w / 2, cy = c.y + c.h / 2, d = dist(e.x, e.y, cx, cy);
    const gg = curGun(e), range = gg ? 160 : PR + 23 + 26;
    const hitC = d < range ? raycast(e.x, e.y, cx, cy) : null;
    if (d < range && (!hitC || hitC.o === c)) {
      ai.crateT += dt;
      if (ai.crateT > 7) { ai.ban.set('c' + c.id, game.time + 60); ai.destCrate = null; ai.crateT = 0; }
      else {
        if (e.slot === 3) equip(e, fallbackSlot(e), true);
        ai.faceA = Math.atan2(cy - e.y, cx - e.x); ai.idleFire = true; ai.mode = 'crate';
        return null;
      }
    } else { ai.mode = 'crate'; return { x: cx, y: cy }; }
  }
  // 기억 속 적 사냥 (공격적이고 영리한 봇)
  if (!e.trBot) { const st = aiStalk(e); if (st) { ai.mode = 'stalk'; return st; } }
  // 배회
  if (!ai.dest || dist(e.x, e.y, ai.dest.x, ai.dest.y) < 60 || ai.wanderT <= 0 || !inZoneSafe(ai.dest.x, ai.dest.y) || (threatNear(e, ai.dest.x, ai.dest.y, 300) && chance(0.05))) {
    ai.dest = pickWander(e); ai.wanderT = rand(8, 16);
  }
  ai.mode = 'wander';
  return ai.dest;
}

function isArmed(e) { return e.inv.guns.some(g => g && (g.mag > 0 || e.inv.ammo[GUNS[g.id].ammo] > 0)); }
// 관찰자 기준으로 보이지 않는가 (위장 / 덤불 / 밀밭)
function isHiddenFrom(o, viewer, d) {
  if (d === undefined) d = dist(o.x, o.y, viewer.x, viewer.y);
  if (isCloaked(o)) return d > 70;
  if (o.elev) return false;
  if (o.bush && o.revealT <= 0 && d > (viewer.elev ? 110 : 150)) return true;
  if (o.field && o.revealT <= 0 && d > (viewer.elev ? 90 : 120) && o.speedNow < 150) return true;
  return false;
}
function incomingMissile(e) {
  for (const m of missiles) if (m.target === e && !m.lost && dist2(e.x, e.y, m.x, m.y) < 1100 * 1100) return m;
  return null;
}
function coverNear(e, maxD) {
  let best = null, bd = maxD;
  for (const b of world.bushes) { const d = dist(e.x, e.y, b.x, b.y); if (d < bd) { bd = d; best = { x: b.x, y: b.y }; } }
  for (const f of world.fields) { const cx = clamp(e.x, f.x + 30, f.x + f.w - 30), cy = clamp(e.y, f.y + 30, f.y + f.h - 30), d = dist(e.x, e.y, cx, cy); if (d < bd) { bd = d; best = { x: cx, y: cy }; } }
  for (const b of world.buildings) { if (!b.roofStyle) continue; const d = dist(e.x, e.y, b.x + b.w / 2, b.y + b.h / 2); if (d < bd) { bd = d; best = { x: b.x + b.w / 2, y: b.y + b.h / 2 }; } }
  return best;
}
function hazardNear(e) {
  const sh = strikes.length ? strikeHazard(e) : null; if (sh) return sh;
  for (const m of meteors) if (m.t < 1.5 && dist2(e.x, e.y, m.x, m.y) < (m.r + 40) ** 2) return m;
  if (typeof lightnings !== 'undefined') for (const l of lightnings) if (l.warn > 0 && dist2(e.x, e.y, l.x, l.y) < 105 * 105) return l;
  for (const L of allLasers()) if (!L.dead && L.warn <= 0.3 && dist2(e.x, e.y, L.x, L.y) < 260 * 260) return L;
  for (const l of world.lava) if (dist2(e.x, e.y, l.x, l.y) < (l.R * 1.25 + 40) ** 2) return l;
  // 불붙어 곧 터질 물체
  for (const o of smokers) { if (o.dead || o.hp > o.maxHp * 0.25) continue; const c = propCenter(o), B = blastOf(o); if (B && dist2(e.x, e.y, c.x, c.y) < (B.r + 30) ** 2) return c; }
  return null;
}
// 적 바로 옆의 폭발물 (나는 폭발 범위 밖): 0.4초마다 다시 찾음
function aiExplosiveNear(e, T, d) {
  const ai = e.ai;
  if (game.time < (ai.xpT || 0)) return ai.xp && !ai.xp.dead ? propCenter(ai.xp) : null;
  ai.xpT = game.time + 0.4; ai.xp = null;
  if (d > 700 || !curGun(e)) return null;
  for (const o of queryRect(T.x - 120, T.y - 120, T.x + 120, T.y + 120)) {
    if (o.dead || !o.destructible) continue;
    const B = blastOf(o); if (!B || o.hp > 90) continue;
    const c = propCenter(o);
    if (dist(c.x, c.y, T.x, T.y) > B.r * (0.45 + 0.25 * ai.iq * (memHp(e, T) < 60 ? 1 : 0.5)) || dist(c.x, c.y, e.x, e.y) < B.r + 50) continue;
    if (raycast(e.x, e.y, c.x, c.y, q => q !== o)) continue;
    ai.xp = o; return c;
  }
  return null;
}
function laserNear(e, r) { for (const L of allLasers()) if (!L.dead && dist2(e.x, e.y, L.x, L.y) < r * r) return true; return false; }
function pickDriveDest(e) {
  const Z = zone, done = Z.state === 'done', cx = done ? Z.x : Z.nx, cy = done ? Z.y : Z.ny, cr = Math.max(60, (done ? Z.r : Z.nr) * 0.75);
  const myR = world.landF ? landRegionStrict(e.x, e.y) : 1;
  for (let i = 0; i < 25; i++) { const p = randInCircle(cx, cy, cr); if (!inWater(p.x, p.y) && (myR <= 0 || sameLandRegion(e.x, e.y, p.x, p.y)) && dist(p.x, p.y, e.x, e.y) > 700) return p; }
  for (let i = 0; i < 15; i++) { const p = randInCircle(cx, cy, cr); if (!inWater(p.x, p.y) && dist(p.x, p.y, e.x, e.y) > 700) return p; }
  return randInCircle(cx, cy, cr);
}
// ---------- 깊은 바다 ----------
// 걸어서는 깊은 바다로 들어가지 않음 (익사). 단 하나의 예외: 영혼 교환 미끼 —
// 체력이 훨씬 많은 적이 보이면 일부러 깊은 물에서 체력을 깎은 뒤 교환해, 적을 깊은 물·빈사 상태로 바꿔 놓음
function aiSwapSac(e) {
  const ai = e.ai, gd = e.inv.gadget, T = ai.target;
  if (ai.sac && (game.time > ai.sac.until || !T || !T.alive || T.vehicle || !gd || gd.id !== 'swap' || !(gd.n > 0) || e.hp < 45)) ai.sac = null;   // 체력이 충분히 깎이면 aiGadget이 교환을 씀
  if (ai.sac || !gd || gd.id !== 'swap' || !(gd.n > 0) || ai.iq < 0.6 || !T || !T.alive || T.vehicle || e.hp < 50 || e.hp > 82 || T.hp < e.hp + 30) return;
  if ((ai.sacCd || 0) > game.time) return;
  const d = dist(e.x, e.y, T.x, T.y); if (d < 180 || d > 620 || !hasLOS(e.x, e.y, T.x, T.y, false)) return;
  ai.sacCd = game.time + 4;
  for (const r of [140, 220, 300]) for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r;
    if (deepSea(x, y) && dist(x, y, T.x, T.y) < 650) { ai.sac = { x, y, until: game.time + 10 }; return; }
  }
}
function aiDeepGuard(e, move) {
  if (e.vehicle || !world.landF || e.state !== 'ground') return move;
  const ai = e.ai;
  aiSwapSac(e);
  if (ai.sac) return { x: ai.sac.x, y: ai.sac.y };
  const toBoat = p => p && vehicles.some(v => !v.dead && !v.driver && isBoat(v) && dist(v.x, v.y, p.x, p.y) < 90);
  if (toBoat(move)) return move;
  if (deepSea(e.x, e.y) && (!move || deepSea(move.x, move.y) || seaDepthK(move.x, move.y) >= seaDepthK(e.x, e.y))) {
    const n = coastNormal(e.x, e.y); return { x: e.x - n.x * 300, y: e.y - n.y * 300 };   // 뭍 쪽으로
  }
  if (move && deepSea(move.x, move.y)) {   // 목적지가 깊은 물이면 그 앞 얕은 곳까지만
    const n = Math.max(1, Math.ceil(dist(e.x, e.y, move.x, move.y) / 40));
    for (let k = 1; k <= n; k++) { const x = lerp(move.x, e.x, k / n), y = lerp(move.y, e.y, k / n); if (!deepSea(x, y)) return { x, y }; }
    return null;
  }
  return move;
}
// 특수 장비 사용
function aiGadget(e, T, d, retreat, face) {
  const ai = e.ai, gd = e.inv.gadget;
  if (!gd || !canAct(e)) return;
  ai.gadCd = rand(1.2, 2.5);
  if (gd.id === 'swap' && d < 700 && d > 120 && e.hp < 45 && T.hp > e.hp + 25 && !T.vehicle && hasLOS(e.x, e.y, T.x, T.y, false)) useGadget(e);   // 구체가 쫓아가므로 정확히 겨눌 필요 없음
  else if (gd.id === 'aimbot' && d < 750 && isArmed(e) && curGun(e) && hasLOS(e.x, e.y, T.x, T.y, false) && (T.hp > 40 || e.hp < 60)) { useGadget(e); e.aimLock = T; }
  else if (gd.id === 'cloak' && retreat && e.hp < 45) useGadget(e);
  else if (gd.id === 'barricade' && d > 220 && d < 700 && e.hp < 75 && !e.building && chance(0.5)) useGadget(e);
  else if (gd.id === 'tracker' && d > 180 && d < 1000 && !isTrackedBy(T, e) && face != null && Math.abs(angDiff(e.angle, face)) < 0.06 && hasLOS(e.x, e.y, T.x, T.y, false)) useGadget(e);
  else if (gd.id === 'adrenaline' && (e.adrenT || 0) <= 0 && e.stam >= 32 && ((d < 460 && ai.visible && (e.hp < 75 || (T && T.hp < 55))) || (retreat && d < 520))) useGadget(e);
  else if (gd.id === 'grapple' && !e.grapple && !e.vehicle && d > 150 && d < 540) {
    const ga = retreat ? Math.atan2(e.y - T.y, e.x - T.x) : Math.atan2(T.y - e.y, T.x - e.x);
    const cq = curGun(e);
    const closePref = e.slot === 2 || (cq && (GUNS[cq.id].cls === 'shotgun' || GUNS[cq.id].cls === 'smg' || cq.id === 'taser'));
    const pullDuel = !retreat && d > 170 && d < 510 && ai.visible && ((closePref && e.hp > 55) || (T.hp < 50 && ai.aggro > 0.4));
    if ((retreat && e.hp < 65 && d > 210) || pullDuel) { const keep = e.angle; e.angle = ga; if (!useGadget(e, ga)) e.angle = keep; }
  }
}
// 운전
function aiDrive(e, dt) {
  if (isBoat(e.vehicle)) { aiBoatDrive(e, dt); return; }
  const ai = e.ai, v = e.vehicle, D = VEHICLES[v.type];
  if (!ai.drive) ai.drive = { thr: 0, steer: 0, brake: false };
  const dr = ai.drive;
  dr.dbFire = false;
  const T = ai.target, sp = Math.hypot(v.vx, v.vy);
  // 깊은 물에서 차가 상하면 내림 (헤엄쳐 나감)
  if (v.depth > 0.55 && v.hp < D.hp * 0.5 && v.z <= 0) { aiLeaveVehicle(e); return; }
  // 도주 중: 쫓던 적에게서 멀리 간 뒤 내려서 회복
  if (ai.flee) {
    const F = ai.flee.from;
    if (game.time > ai.flee.until || !F || !F.alive || (dist(e.x, e.y, F.x, F.y) > 1000 && !(ai.target && ai.visible))) { ai.flee = null; ai.stance = 'retreat'; ai.foe = F && F.alive ? F : null; ai.driveDest = null; aiLeaveVehicle(e); return; }
  }
  let dest = ai.zoneUrgent && ai.zoneDest ? ai.zoneDest : ai.driveDest;
  if (!dest) dest = ai.driveDest = pickDriveDest(e);
  let ram = false, driveBy = false;
  const armedV = D.wpn ? aiVehCombat(e, v, D, dr) : false;   // 무장 차량: 내리지 않고 표적 주위를 돌며 사격
  if (armedV && !ai.zoneUrgent) dest = dr.orbit;
  else if (T && ai.visible && T.alive && !T.vehicle && !ai.flee) {
    const d = dist(e.x, e.y, T.x, T.y);
    if (canDriveByVeh(v) && (driveByGun(e) || e.inv.guns.some(g => g && (GUNS[g.id].cls === 'pistol' || GUNS[g.id].cls === 'smg') && (g.mag > 0 || e.inv.ammo[GUNS[g.id].ammo] > 0))) && d < 460 && v.hp > D.hp * 0.42) {
      if (!driveByGun(e)) { const s = e.inv.guns.findIndex(g => g && (GUNS[g.id].cls === 'pistol' || GUNS[g.id].cls === 'smg')); if (s >= 0) equip(e, s); }
      const g = driveByGun(e);
      if (g) {
        driveBy = true;
        const spd = GUNS[g.id].speed || 900, lt = d / spd * ai.lead;
        dr.dbAim = Math.atan2(T.y + T.vy * lt - e.y, T.x + T.vx * lt - e.x) + aimNoise(e);
        dr.dbFire = g.mag > 0 && d < GUNS[g.id].range * 0.9 && hasLOS(e.x, e.y, T.x, T.y, false);
        if (g.mag <= 0 && g.reloadT <= 0) startReload(e);
        const oa = Math.atan2(e.y - T.y, e.x - T.x) + (ai.strafe || 1) * 0.65;
        dest = { x: T.x + Math.cos(oa) * 240, y: T.y + Math.sin(oa) * 240 };
      }
    }
    if (!driveBy) {
      if ((!isArmed(e) || v.type === 'apc') && D.protect && d < 650 && v.hp > D.hp * 0.4) { dest = T; ram = true; }
      else if (aiWantRam(e, v, D, T, d)) { const lt = Math.min(0.6, d / Math.max(200, sp + 1)); dest = { x: T.x + T.vx * lt, y: T.y + T.vy * lt }; ram = true; }   // 걷는 적을 차로 들이받음
      else if (d < 480 && isArmed(e)) { aiLeaveVehicle(e); return; }
    }
  }
  // 연료: 바닥나면 내림, 부족하면 가까운 주유기로 가서 채움
  if (v.fuel <= 0) { aiLeaveVehicle(e); return; }
  if (!ram && !ai.zoneUrgent && (v.fuel < FUEL.low || (ai.refuel && v.fuel < 0.95))) {
    let bp = null, bd = 2400;
    for (const o of livePumps()) { const d = dist(v.x, v.y, o.x + o.w / 2, o.y + o.h / 2); if (d < bd) { bd = d; bp = o; } }
    if (bp) {
      ai.refuel = true;
      if (bd < FUEL.pumpR - 10) { dr.thr = 0; dr.brake = true; dr.steer = 0; dr.boost = false; return; }   // 주유 중
      dest = { x: bp.x + bp.w / 2 + 50, y: bp.y + bp.h / 2 };
    } else ai.refuel = false;
  } else ai.refuel = false;
  const dd = dist(e.x, e.y, dest.x, dest.y);
  if (!ram && !armedV && !driveBy && !ai.refuel && dd < 200) { if (ai.flee) { ai.foe = ai.flee.from; ai.stance = 'retreat'; ai.flee = null; } aiLeaveVehicle(e); ai.dest = null; return; }
  if (v.hp < D.hp * 0.28 || (game.time - ai.vehT > 60 && sp < 40)) { aiLeaveVehicle(e); return; }
  if (zone.r < 550 && !ai.zoneUrgent && !armedV && !ai.flee && !ram && v.z <= 0 && !inWater(v.x, v.y)) { aiLeaveVehicle(e); return; }
  if (world.landF && !isHover(v)) {
    if (needSeaCross(v.x, v.y, dest.x, dest.y) && coastDist(v.x, v.y) < 180 && seaBetween(v.x, v.y, dest.x, dest.y)) { aiLeaveVehicle(e); return; }
    if (sameLandRegion(v.x, v.y, dest.x, dest.y) && seaBetween(v.x, v.y, dest.x, dest.y)) {
      if (!ai.landF || dist(ai.landFX || 0, ai.landFY || 0, dest.x, dest.y) > 220 || game.time > (ai.landFT || 0)) {
        ai.landF = landField(dest.x, dest.y); ai.landFX = dest.x; ai.landFY = dest.y; ai.landFT = game.time + 3; nav.budget += 400;
      }
      const wp = landNext(ai.landF, v.x, v.y, 6);
      if (wp && dist(v.x, v.y, wp.x, wp.y) > 60) dest = wp;
    }
  }
  // 경로
  ai.pathCd -= dt; ai.pathAge += dt;
  let wx = dest.x, wy = dest.y;
  if (!ram) {
    if ((!ai.path || ai.pathAge > 3 || ai.pathI >= ai.path.length || dist(ai.pathGoal.x, ai.pathGoal.y, dest.x, dest.y) > 150) && ai.pathCd <= 0 && nav.budget < 22000) {
      const res = findPath(e.x, e.y, dest.x, dest.y, 9000);
      ai.pathCd = 1; ai.pathAge = 0;
      if (res && res.pts.length) { ai.path = res.pts; ai.pathI = 0; ai.pathGoal = { x: dest.x, y: dest.y }; } else ai.path = null;
    }
    if (ai.path && ai.pathI < ai.path.length) {
      const look = 70 + sp * 0.25;
      while (ai.pathI < ai.path.length - 1 && dist2(e.x, e.y, ai.path[ai.pathI].x, ai.path[ai.pathI].y) < look * look) ai.pathI++;
      wx = ai.path[ai.pathI].x; wy = ai.path[ai.pathI].y;
    }
  }
  let want = Math.atan2(wy - v.y, wx - v.x);
  // 장애물 감지
  const ahead = 50 + sp * 0.45, c = Math.cos(v.angle), s = Math.sin(v.angle);
  const probe = a => { const ca = Math.cos(a), sa = Math.sin(a); return !raycast(v.x + ca * D.len * 0.4, v.y + sa * D.len * 0.4, v.x + ca * (D.len * 0.4 + ahead), v.y + sa * (D.len * 0.4 + ahead)); };
  if (!probe(v.angle) && Math.abs(angDiff(v.angle, want)) < 0.9) {
    const l = probe(v.angle - 0.5), r = probe(v.angle + 0.5);
    if (l && !r) want = v.angle - 0.8; else if (r && !l) want = v.angle + 0.8; else if (!l && !r) want = v.angle + Math.PI * 0.6 * ai.avoidSide;
  }
  // 알고 있는 지뢰는 피해서 운전
  for (const m of minesNear(v.x, v.y, 60 + sp * 0.6)) {
    if (!knownMine(m, e)) continue;
    const dx = m.x - v.x, dy = m.y - v.y, dm = Math.hypot(dx, dy);
    if (dm > 60 + sp * 0.6) continue;
    const off = angDiff(v.angle, Math.atan2(dy, dx));
    if (Math.abs(off) < 0.45) { want = v.angle + (off > 0 ? -0.75 : 0.75); break; }
  }
  const diff = angDiff(v.angle, want);
  if (ai.revT > 0) { ai.revT -= dt; dr.thr = -1; dr.steer = -Math.sign(diff || 1); dr.brake = false; }
  else {
    dr.steer = clamp(diff * 2.6, -1, 1);
    const turnHard = Math.abs(diff) > 1.1;
    dr.thr = turnHard ? (sp > 140 ? 0 : 0.6) : 1;
    dr.brake = turnHard && sp > 230;
    if (!ram && dd < 450 && sp > 260) { dr.thr = 0; dr.brake = true; }
  }
  // 부스터: 곧게 뻗은 길에서 멀리 가거나, 들이받거나, 쫓기거나, 자기장에 늦었을 때
  const straight = ai.revT <= 0 && Math.abs(diff) < 0.22 && dr.thr >= 1 && !dr.brake && probe(v.angle);
  const chased = ai.threat && ai.threat.alive && game.time - (ai.threatT || -9) < 3;
  const why = ram ? dist(v.x, v.y, dest.x, dest.y) < 520 : (dd > 750 || ai.zoneUrgent || chased || !!ai.flee);
  dr.boost = straight && why && (v.boostOn ? v.boost > 5 : v.boost > 40);
  // 막힘 감지
  ai.chkT -= dt;
  if (ai.chkT <= 0) {
    ai.chkT = 0.9;
    if (dist(v.x, v.y, ai.chkX, ai.chkY) < 30 && ai.revT <= 0) { ai.driveStuck++; ai.revT = 0.9; ai.avoidSide = -ai.avoidSide; ai.path = null; ai.pathCd = 0; }
    else if (ai.revT <= 0) ai.driveStuck = Math.max(0, ai.driveStuck - 1);
    if (ai.driveStuck >= 4) { aiLeaveVehicle(e); return; }
    ai.chkX = v.x; ai.chkY = v.y;
  }
}
// 질주 판단: 급할 때(수류탄·미사일·위험 지대·후퇴·자기장)는 바로, 평소에는 멀리 갈 때만 하고
// 교전에 대비해 스태미나를 남긴다. 사격 중이나 적을 조준하는 중에는 하지 않는다.
function aiWantSprint(e, move, urgent, fire, T) {
  const ai = e.ai;
  if (!move || fire || e.elev || e.heal || e.cook) return false;
  if (shocks.length && (e.stam || 0) < 45 && shockEta(e.x, e.y, e.id) < 3) return false;   // 충격파 점프할 스태미나 남겨 두기
  if (urgent || ai.zoneUrgent || (e.hop && ai.hopOverT > 0)) return true;
  const fight = T && T.alive && ai.visible;
  if (fight) return false;
  const far = dist2(e.x, e.y, move.x, move.y) > 420 * 420;
  const chasing = ai.lastSeen && game.time - ai.seenT < 5 && ai.aggro > 0.55;
  const cap = stamCap(e);
  if (chasing) return e.stam > cap * 0.4;
  return far && (e.sprinting ? e.stam > cap * 0.45 : e.stam > cap * 0.9);
}
function aiLeaveVehicle(e) {
  const ai = e.ai;
  if (e.vehicle) exitVehicle(e);
  ai.drive = null; ai.boatF = null; ai.landT = 0; ai.flee = null; ai.vehCd = rand(8, 16); ai.path = null; ai.pathCd = 0; ai.driveDest = null; ai.revT = 0; ai.chkT = 0.8; ai.chkX = e.x; ai.chkY = e.y;
}
function inZoneSafe(x, y) {
  if (dist(x, y, zone.x, zone.y) > zone.r - 60) return false;
  if (zone.state === 'done') return true;
  return dist(x, y, zone.nx, zone.ny) < zone.nr + 220 || (zone.state === 'wait' && zone.t > 30);
}
function pickWander(e) {
  const Z = zone, done = Z.state === 'done';
  const cx = done ? Z.x : Z.nx, cy = done ? Z.y : Z.ny, cr = Math.max(20, (done ? Z.r : Math.min(Z.nr, Z.r)) * 0.8);
  const myR = world.landF ? landRegionStrict(e.x, e.y) : 1;
  if (game.time < 140 && chance(0.55)) {
    const cand = world.buildings.filter(b => {
      const bx = b.x + b.w / 2, by = b.y + b.h / 2;
      if (dist(bx, by, e.x, e.y) > 950 || !inZoneSafe(bx, by) || (myR > 0 && !sameLandRegion(e.x, e.y, bx, by)) || threatNear(e, bx, by, 450)) return false;
      return !entities.some(o => o !== e && o.alive && (o.building === b || (o.ai && o.ai.dest && buildingAt(o.ai.dest.x, o.ai.dest.y) === b)));
    });
    if (cand.length) { const b = pick(cand); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
  }
  for (let i = 0; i < 16; i++) {
    const p = randInCircle(e.x, e.y, 750);
    if (p.x < 100 || p.y < 100 || p.x > WORLD - 100 || p.y > WORLD - 100) continue;
    if (i < 10 && threatNear(e, p.x, p.y, 420)) continue;
    if (dist(p.x, p.y, cx, cy) < cr && !inWater(p.x, p.y) && (myR <= 0 || sameLandRegion(e.x, e.y, p.x, p.y))) return p;
  }
  for (let i = 0; i < 16; i++) { const p = randInCircle(cx, cy, cr); if (!inWater(p.x, p.y) && (myR <= 0 || sameLandRegion(e.x, e.y, p.x, p.y))) return p; }
  for (let i = 0; i < 10; i++) { const p = randInCircle(cx, cy, cr); if (!inWater(p.x, p.y)) return p; }
  return randInCircle(cx, cy, cr);
}
// 다음 원 경계 근처에서 원 밖으로 멀어지는 곳인가 (전리품 때문에 원 경계를 들락날락하지 않게)
function zoneOutward(e, x, y) {
  const Z = zone; if (Z.state === 'done') return false;
  const dl = dist(x, y, Z.nx, Z.ny);
  return dl > Z.nr * 0.85 && dl > dist(e.x, e.y, Z.nx, Z.ny) + 40;
}
function nearestRoofedBuilding(x, y, maxD) {
  let best = null, bd = maxD;
  for (const b of world.buildings) { if (!b.roofStyle) continue; const d = dist(x, y, b.x + b.w / 2, b.y + b.h / 2); if (d < bd) { bd = d; best = b; } }
  return best;
}
function nearestFragDanger(e) { return aiOrdDanger(e); }

// ---------- 전리품 판단 ----------
function gunScore(e, id) {
  const G = GUNS[id];
  if (G.toy) return -12;   // 장난감 총은 빈손보다 조금 나은 정도
  return [10, 16, 22, 30, 42, 42][G.rarity] + (id === 'railgun' ? 6 : 0) + (({ ar: 6, smg: 4, shotgun: 4, lmg: 6, dmr: 3, sniper: 2, pistol: -6, launcher: -4 })[G.cls] || 0) + (e.inv.ammo[G.ammo] > 0 ? 4 : -3);
}
// 들고 있는 칸의 가치: 쌍권총은 한 자루보다 훨씬 나음
function slotScore(e, g) { return gunScore(e, g.id) + (g.dual ? 14 : 0); }
function botWorstGunSlot(e) {
  const g = e.inv.guns; if (!g[0]) return 0; if (!g[1]) return 1;
  return slotScore(e, g[0]) <= slotScore(e, g[1]) ? 0 : 1;
}
function lootValue(e, it) {
  const inv = e.inv;
  switch (it.kind) {
    case 'gun': {
      const s = gunScore(e, it.id);
      if (GUNS[it.id].toy) return 0;
      if (canDual(it.id) && inv.guns.some(g => g && g.id === it.id && !g.dual)) return 26 + s * 0.6;   // 같은 권총 → 쌍권총
      if (inv.guns.some(g => g && g.id === it.id)) return 0;
      if (!inv.guns[0] || !inv.guns[1]) return 30 + s;
      const w = Math.min(slotScore(e, inv.guns[0]), slotScore(e, inv.guns[1]));
      return s > w + 6 ? 10 + (s - w) : 0;
    }
    case 'ammo': {
      if (inv.ammo[it.id] >= capOf(e, it.id)) return 0;
      const uses = inv.guns.some(g => g && GUNS[g.id].ammo === it.id);
      if (it.id === 'msl' && world.silos.some(S => dist(e.x, e.y, S.cx, S.cy) < 2200)) return 24;   // 사일로 탄약
      return uses ? (inv.ammo[it.id] < 60 ? 28 : 12) : 2;
    }
    case 'heal': return inv[it.id] < capOf(e, it.id) ? (it.id === 'medkit' ? 18 : 12) : 0;
    case 'throw': return inv[it.id] < capOf(e, it.id) ? 9 : 0;
    case 'gear':
      // 야간투시경: 밤에는 헬멧보다 귀함 (3레벨 헬멧이면 덜). 쓰고 있으면 헬멧은 줍지 않음
      if (it.id === 'nvg') return !inv.nvg && (MUT.night || MUT.daycycle) ? (inv.helmet >= 3 ? 26 : 48) : 0;
      if (it.id === 'helmet' && inv.nvg && (MUT.night || MUT.daycycle)) return 0;
      return it.lv > (inv[it.id] || 0) ? 22 + it.lv * 8 : 0;
    case 'scope': return inv.scopes.includes(it.lv) ? 0 : 8;
    case 'melee': return MELEE[it.id].rank > MELEE[inv.melee].rank ? 6 + (MELEE[it.id].rank - MELEE[inv.melee].rank) * 2 : 0;
    case 'gadget': return it.id === 'drone' || (inv.gadget && (inv.gadget.id !== it.id || inv.gadget.n >= GADGETS[it.id].charges * 2)) ? 0 : 14;
  }
  return 0;
}
function threatNear(e, x, y, r) {
  const th = e.ai.threat;
  return !!(th && th.alive && game.time - e.ai.threatT < 5 && dist2(x, y, th.x, th.y) < r * r);
}
function aiFindLoot(e) {
  const ai = e.ai; let best = null, bs = 0;
  for (const L of loots) {
    const d = dist(e.x, e.y, L.x, L.y); if (d > 560) continue;
    if (threatNear(e, L.x, L.y, 240) && d > 60) continue;
    const ban = ai.ban.get(L.id); if (ban && ban > game.time) continue;
    if (!inZoneSafe(L.x, L.y) || zoneOutward(e, L.x, L.y) || needSeaCross(e.x, e.y, L.x, L.y)) continue;
    if (world.ledges.length && !hopAllowed() && inLedge(L.x, L.y)) continue;   // 점프 전용 구역은 2.5D에서만
    if (fieldCell(L.x, L.y)) continue;   // 지뢰밭 안 전리품은 무시
    if (world.landF && deepSea(L.x, L.y)) continue;   // 깊은 바다(익사)에 떠 있는 전리품은 무시
    const v = lootValue(e, L.item); if (v <= 0) continue;
    const s = v / (1 + d / 140);
    if (s > bs) { bs = s; best = L; }
  }
  return best;
}
function aiFindCrate(e) {
  let best = null, bd = 400;
  for (const o of queryRect(e.x - 400, e.y - 400, e.x + 400, e.y + 400)) {
    if (o.dead || o.type !== 'crate') continue;
    const ban = e.ai.ban.get('c' + o.id); if (ban && ban > game.time) continue;
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, d = dist(e.x, e.y, cx, cy);
    if (d < bd && inZoneSafe(cx, cy) && !zoneOutward(e, cx, cy) && !needSeaCross(e.x, e.y, cx, cy)) { bd = d; best = o; }
  }
  if (best) e.ai.crateT = 0;
  return best;
}

// ---------- 전투 ----------
function aimNoise(e) {
  const ai = e.ai, t = game.time;
  let err = ai.aimErr * (Math.sin(t * 1.9 + ai.wob) * 0.6 + Math.sin(t * 4.7 + ai.wob * 1.7) * 0.4);
  if (e.speedNow > 60) err *= 1.25;
  if ((e.adrenT || 0) > 0) err *= 0.68;
  return err;
}
function decideFire(e, T, d, g, dt) {
  const ai = e.ai;
  // 착지 보호막 중인 상대는 쏴도 소용없음 · 내가 보호막 중이면 아주 가까운 적이 아니면 쏘지 않고 파밍 (쏘면 보호막이 깨짐)
  if (T && T.shieldT > game.time) return false;
  if (e.shieldT > game.time && d > 160) return false;
  if (e.slot === 2) return d < PR * 2 + MELEE[e.inv.melee].reach + 6;
  if (e.slot === 3 || !g) return false;
  if (g.reloadT > 0) {
    // 재장전 중: 가까운 적이 압박하고 재장전이 한참 남았을 때만 끊고 남은 탄으로 사격
    if (g.mag <= 0) return false;
    if (!((d < 240 || (e.hp < 45 && d < 420)) && g.reloadT > 0.45)) return false;
  }
  const G = GUNS[g.id];
  if (G.missile) {
    if (ai.lockT < 0.9 || d < 230 || d > 1500 || g.mag <= 0) return false;
    e.lock = { target: T, t: 1 }; ai.lockT = 0;
    return true;
  }
  if (g.id === 'rpg' && d < 185) return false;
  if (g.id === 'taser' && T && (T.stunT || 0) > game.time + 0.15) return false;
  if (d > G.range * (e.elev ? 1.15 : 0.92)) return false;
  if (G.cls === 'shotgun' && d > 380) return false;
  if (!aiShotClear(e, d)) return false;   // 쏠 방향이 벽·장애물에 막힘
  if (G.auto) {
    if (ai.pauseT > 0) { ai.pauseT -= dt; return false; }
    ai.burstT += dt;
    if (ai.burstT > 0.35 + ai.burst * rand(0.3, 0.9)) { ai.burstT = 0; ai.pauseT = rand(0.15, 0.5) / ai.burst; return false; }
    return true;
  }
  if (ai.semiT > 0) return false;
  ai.semiT = G.rate + rand(0.05, 0.3) / ai.burst;
  return true;
}
function aiChooseWeapon(e, d) {
  const ai = e.ai, inv = e.inv, T = ai.target;
  ai.switchCd = 1.2;
  let best = 2, bs = -1e9;
  for (let s = 0; s < 2; s++) {
    const g = inv.guns[s]; if (!g) continue;
    const G = GUNS[g.id];
    if (G.toy || (g.mag <= 0 && inv.ammo[G.ammo] <= 0)) continue;   // 장난감 총으로는 싸우지 않음
    let sc = slotScore(e, g) - Math.abs(d - IDEAL_RANGE[G.cls]) / 40;
    if (G.cls === 'shotgun' && d > 330) sc -= 30;
    if (G.cls === 'sniper' && d < 200) sc -= 12;
    if ((G.missile || g.id === 'rpg') && d < 230) sc -= 40;
    if (T && T.vehicle && (g.id === 'rpg' || G.missile) && d >= 180) sc += VEHICLES[T.vehicle.type].armor ? 38 : 24;
    if (g.id === 'taser') sc += (d < 220 && T && !((T.stunT || 0) > game.time)) ? 14 : -40;
    if (g.mag <= 0) sc -= 8;
    if (sc > bs) { bs = sc; best = s; }
  }
  if (best !== e.slot) equip(e, best);
}
const AI_PRED = [];
// 실제 궤적을 미리 계산해 벽에 튕겨 자기 발밑으로 돌아오는 투척은 피하고, 가장 가깝게 떨어지는 각도/세기를 고른다
function aiThrow(e, tx, ty) { return aiThrowType(e, 'frag', tx, ty); }
function aiThrowSmoke(e, T) {
  if (!canAct(e) || e.inv.smoke <= 0 || e.cook) return;
  const a = Math.atan2(T.y - e.y, T.x - e.x);
  e.inv.smoke--; e.fireCd = 0.4; e.punchT = 0.28; e.punchSide = 1; e.heal = null;
  spawnGrenade(e, 'smoke', a, 110, 0.6);
  Sfx.play('toss', e.x, e.y, 1, 700);
  if (e.slot === 3) afterThrowCheck(e);
}
// 보이는 곳에서 오래 걸리는 회복 중인데 엄폐가 멀면: 회복을 끊고 먼저 달림 (가까우면 회복하며 들어감)
function aiHealCancelFar(e, sp) { if (e.heal && e.heal.total - e.heal.t > 1.5 && dist2(e.x, e.y, sp.x, sp.y) > 120 * 120) e.heal = null; }
function maybeHeal(e, force) {
  const inv = e.inv, ai = e.ai;
  if (e.heal || !canAct(e)) return;
  if (!force && !aiHealSafe(e)) { ai.healCd = 0.3; return; }   // 적의 사거리·시야 안: 먼저 가려지는 곳으로 (aiIdleMove), 가려지면 곧바로 다시 시도
  ai.healCd = 1.5;
  if (e.hp < 50 && inv.medkit > 0) startHeal(e, 'medkit');
  else if (e.hp < 82 && inv.bandage > 0) startHeal(e, 'bandage');
  else if (e.hp < 95 && e.boost < 50 && inv.pills > 0) startHeal(e, 'pills');
  else if (e.hp < 100 && e.boost < 40 && inv.soda > 0) startHeal(e, 'soda');
  else if (e.hp < 70 && inv.medkit > 0) startHeal(e, 'medkit');
}

// ---------- 이동 (장애물 회피 + 문 경유) ----------
const STEER_OFFS = [0.45, 0.9, 1.35, 1.8, 2.3, 2.8];
function seaStepBlocked(x, y, a, len) {
  if (!world.landF) return false;
  const step = Math.min(Math.max(len, 24), 48), nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step;
  return seaAt(nx, ny) && !onBridge(nx, ny) && coastDist(nx, ny) < -20;
}
function aiSteer(e, tx, ty, dt) {
  const ai = e.ai;
  ai.pathCd -= dt; ai.pathAge += dt; ai.directT -= dt;
  const boardingBoat = !!(ai.vehGo && (isBoat(ai.vehGo) || isHover(ai.vehGo)) && dist(e.x, e.y, ai.vehGo.x, ai.vehGo.y) < 380);
  if (world.landF && !ai.seaSwimCommit && !boardingBoat && sameLandRegion(e.x, e.y, tx, ty) && seaBetween(e.x, e.y, tx, ty)) {
    if (!ai.landF || dist(ai.landFX || 0, ai.landFY || 0, tx, ty) > 220 || game.time > (ai.landFT || 0)) {
      ai.landF = landField(tx, ty); ai.landFX = tx; ai.landFY = ty; ai.landFT = game.time + 3; nav.budget += 400;
    }
    const wp = landNext(ai.landF, e.x, e.y, 5);
    if (wp && dist(e.x, e.y, wp.x, wp.y) > 40) { tx = wp.x; ty = wp.y; }
  }
  const d0 = dist(e.x, e.y, tx, ty);
  let wx = tx, wy = ty;
  if (d0 > 6) {
    // 직선으로 갈 수 있는지 (주기적으로 확인)
    if (ai.directT <= 0) { ai.directT = 0.3; ai.direct = d0 < 500 && navSegClear(e.x, e.y, tx, ty); }
    if (!ai.direct) {
      const stale = !ai.path || dist(ai.pathGoal.x, ai.pathGoal.y, tx, ty) > 70 || ai.pathAge > 4 || ai.pathI >= ai.path.length;
      if (stale && ai.pathCd <= 0 && nav.budget < 22000) {
        const res = findPath(e.x, e.y, tx, ty);
        ai.pathCd = 0.6; ai.pathAge = 0;
        if (res && res.pts.length) { ai.path = res.pts; ai.pathI = 0; ai.pathGoal = { x: tx, y: ty }; }
        else ai.path = null;
      }
      if (ai.path && ai.pathI < ai.path.length) {
        while (ai.pathI < ai.path.length - 1 && dist2(e.x, e.y, ai.path[ai.pathI].x, ai.path[ai.pathI].y) < 22 * 22) ai.pathI++;
        if (ai.pathI < ai.path.length - 1 && ai.steerT <= 0 && navSegClear(e.x, e.y, ai.path[ai.pathI + 1].x, ai.path[ai.pathI + 1].y)) ai.pathI++;
        const wp = ai.path[ai.pathI];
        wx = wp.x; wy = wp.y;
        if (ai.pathI === ai.path.length - 1 && dist2(e.x, e.y, wx, wy) < 20 * 20) ai.pathI++;
      }
    }
  }
  const dx = wx - e.x, dy = wy - e.y, dd = Math.hypot(dx, dy);
  if (dd > 1) ai.wantA = Math.atan2(dy, dx);
  if (d0 < 6 || dd < 1) { e.moveX = 0; e.moveY = 0; }
  else if (e.hop && ai.hopOverT > 0) {
    ai.hopOverT -= dt;
    e.moveX = Math.cos(ai.hopDir); e.moveY = Math.sin(ai.hopDir);
  }
  else if (ai.unstuckT > 0) { ai.unstuckT -= dt; e.moveX = Math.cos(ai.unstuckA); e.moveY = Math.sin(ai.unstuckA); }
  else {
    ai.hopOverT = 0;
    if (ai.steerT <= 0) {
      ai.steerT = 0.1;
      let a0 = Math.atan2(dy, dx);
      const look = Math.min(dd, ai.direct || !ai.path ? 64 : 34);
      const keepDry = world.landF && (!seaAt(e.x, e.y) || onBridge(e.x, e.y)) && !boardingBoat && !ai.seaSwimCommit;
      const stepOk = a => clearPath(e.x, e.y, a, look) && (!keepDry || !seaStepBlocked(e.x, e.y, a, look));
      if (!stepOk(a0)) {
        for (const off of STEER_OFFS) {
          const a1 = a0 + off * ai.avoidSide; if (stepOk(a1)) { a0 = a1; break; }
          const a2 = a0 - off * ai.avoidSide; if (stepOk(a2)) { a0 = a2; ai.avoidSide = -ai.avoidSide; break; }
        }
      }
      ai.steerA = a0;
    }
    e.moveX = Math.cos(ai.steerA); e.moveY = Math.sin(ai.steerA);
    if (d0 < 30) { e.moveX *= d0 / 30; e.moveY *= d0 / 30; }
  }
  ai.chkT -= dt;
  if (ai.chkT <= 0) {
    const moved = dist(e.x, e.y, ai.chkX, ai.chkY);
    if (moved < 22 && d0 > 40 && !e.heal) {
      ai.stuckN++;
      ai.path = null; ai.pathCd = 0; ai.directT = 0;
      ai.unstuckT = rand(0.3, 0.7); ai.unstuckA = Math.atan2(dy, dx) + Math.PI + rand(-1.4, 1.4);
      if (ai.stuckN >= 3) {
        ai.stuckN = 0;
        if (ai.destLoot) { ai.ban.set(ai.destLoot.id, game.time + 25); ai.destLoot = null; }
        if (ai.destCrate) { ai.ban.set('c' + ai.destCrate.id, game.time + 40); ai.destCrate = null; }
        ai.dest = null; ai.zoneDest = null;
      }
    } else ai.stuckN = 0;
    ai.chkT = 0.8; ai.chkX = e.x; ai.chkY = e.y;
  }
}
function clearPath(x, y, a, len) {
  const c = Math.cos(a), s = Math.sin(a), px = -s * PR * 0.8, py = c * PR * 0.8;
  if (raycast(x, y, x + c * len, y + s * len)) return false;
  if (raycast(x + px, y + py, x + px + c * len, y + py + s * len)) return false;
  if (raycast(x - px, y - py, x - px + c * len, y - py + s * len)) return false;
  return true;
}
