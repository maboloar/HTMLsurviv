// ================= 봇 AI: 새 투척물 · 지뢰 · 위치추적 활용과 대응 =================
// 숙련도 0(쉬움) ~ 1(어려움): 반응 속도로 판단
function aiSkill(e) { return clamp((0.85 - e.ai.react) / 0.55, 0, 1); }

// ---------- 위험 감지 (도망칠 지점) ----------
function aiOrdDanger(e) {
  for (const g of grenades) {
    const d2 = dist2(e.x, e.y, g.x, g.y);
    if (g.type === 'frag' && g.fuse < 2.3 && d2 < 210 * 210) return g;
    if (g.type === 'cluster' && g.fuse < 1.8 && d2 < 290 * 290) return g;
    if (g.type === 'bomblet' && d2 < 125 * 125) return g;
    if (g.type === 'seeker' && (g.chase ? g.target === e && d2 < 520 * 520 : g.age > 0.4 && d2 < (SEEK_R + 30) ** 2 && g.owner !== e)) return g;
  }
  for (const m of minesNear(e.x, e.y, 150)) if (m.trig >= 0 && dist2(e.x, e.y, m.x, m.y) < 150 * 150) return m;
  for (const f of fireZones) if (dist2(e.x, e.y, f.x, f.y) < (f.r + 32) ** 2) return f;
  for (const c of c4s) if (c.owner !== e && dist2(e.x, e.y, c.x, c.y) < 165 * 165) return c;
  return null;
}
// 나를 쫓는 추적탄 (쏴서 맞히기): 숙련도에 따라 시도 여부를 한 번 정함
function seekerOn(e) {
  for (const g of grenades) {
    if (g.type !== 'seeker' || !g.chase || g.target !== e || dist2(e.x, e.y, g.x, g.y) > 420 * 420) continue;
    if (g.shootTry === undefined) g.shootTry = chance(0.25 + 0.6 * aiSkill(e));
    return g.shootTry ? g : null;
  }
  return null;
}
// 공습 구역 안이면 빠져나갈 방향의 기준점
function strikeHazard(e) {
  for (const s of strikes) {
    if (s.mode === 'gun' && (!s.felt.has(e.id) || (e.building && e.building.roofStyle))) continue;   // 기총 소사는 표시가 없어 맞은 봇만 피함 · 지붕 아래는 안전
    if (strikeHits(s, e.x, e.y, 70)) return strikeNearest(s, e.x, e.y);
  }
  return null;
}
// 섬광탄이 곧 터지면 고개를 돌린다 (숙련도가 높을수록 잘 함, 자기가 던진 건 항상)
function aiFlashAvoid(e) {
  for (const g of grenades) {
    if (g.type !== 'flash' || g.fuse > 0.55 || dist2(e.x, e.y, g.x, g.y) > FLASH_R * FLASH_R) continue;
    if (!g.dodge) g.dodge = new Map();
    let ok = g.dodge.get(e.id);
    if (ok === undefined) { ok = g.owner === e || chance(0.15 + 0.75 * aiSkill(e)); g.dodge.set(e.id, ok); }
    if (ok && hasLOS(g.x, g.y, e.x, e.y, true)) return Math.atan2(e.y - g.y, e.x - g.x);
  }
  return null;
}
// 눈이 먼 동안: 섬광 반대로 비틀거리며 물러나고, 공격적인 봇은 마지막 위치로 마구 쏜다
function aiBlind(e, dt) {
  const ai = e.ai, bf = e.blindFrom || { x: e.x - 1, y: e.y };
  const a = Math.atan2(e.y - bf.y, e.x - bf.x) + Math.sin(game.time * 2.6 + ai.wob) * 0.7;
  aiSteer(e, e.x + Math.cos(a) * 140, e.y + Math.sin(a) * 140, dt);
  e.moveX *= 0.7; e.moveY *= 0.7; e.sprintIn = false;
  if (ai.lastSeen && ai.aggro > 0.5 && curGun(e)) {
    const face = Math.atan2(ai.lastSeen.y - e.y, ai.lastSeen.x - e.x) + Math.sin(game.time * 5 + ai.wob) * 0.5;
    const diff = angDiff(e.angle, face), mx = ai.turn * 0.5 * dt; e.angle += clamp(diff, -mx, mx);
    if (chance(dt * 4)) fireWeapon(e);
  } else if (e.moveX || e.moveY) { const f = Math.atan2(e.moveY, e.moveX), diff = angDiff(e.angle, f); e.angle += clamp(diff, -ai.turn * dt, ai.turn * dt); }
}

// ---------- 투척물 고르기 ----------
function aiThrowType(e, type, tx, ty) {
  if (!canAct(e) || !(e.inv[type] > 0) || e.cook || e.fireCd > 0) return false;
  const O = ORD[type], base = Math.atan2(ty - e.y, tx - e.x), d0 = clamp(dist(e.x, e.y, tx, ty), 70, O.maxD || 600);
  const fuse = O.cook ? Math.max(0.6, O.fuse - rand(0.5, 1.4)) : O.fuse;
  const flight = type === 'seeker' ? 2 : type === 'c4' ? 0.9 : type === 'molotov' ? 1.1 : fuse, safe = type === 'flash' ? 230 : type === 'cas' ? 0 : O.r + 30;
  let best = null, bs = 1e9;
  for (const [da, dk] of [[0, 1], [0, 0.85], [0, 1.15], [0.08, 1], [-0.08, 1], [0, 0.7]]) {
    const dd = clamp(d0 * dk, 70, O.maxD || 640), r = predictGrenade(e.x, e.y, base + da, dd, flight, AI_PRED);
    if (dist(r.x, r.y, e.x, e.y) < safe) continue;
    if (type === 'cas' && casSelfRisk(e, r.x, r.y, base + da)) continue;
    const miss = dist(r.x, r.y, tx, ty);
    if (miss < bs) { bs = miss; best = { a: base + da, d: dd }; }
    if (miss < 45) break;
  }
  if (!best || bs > (type === 'cas' ? 220 : 150)) return false;
  e.angle = best.a;
  throwSound(e, type);
  throwOne(e, type, best.a, best.d, fuse);
  if (type === 'flash') e.ai.pushT = game.time + 2.8;
  return true;
}
// 공습이 나를 덮치지 않는가
function casSelfRisk(e, x, y, a) {
  const M = CAS_MODES[e.casMode || 0];
  const s = M.r ? { r: M.r, x, y } : { x0: x - Math.cos(a) * 130, y0: y - Math.sin(a) * 130, x1: x - Math.cos(a) * 130 + Math.cos(a) * M.len, y1: y - Math.sin(a) * 130 + Math.sin(a) * M.len, wid: M.wid };
  return strikeHits(s, e.x, e.y, 180);
}
function aiUseThrowable(e, T, d, tx, ty, visible) {
  const inv = e.inv, ai = e.ai;
  if (e.heal || e.elev || !canAct(e)) return false;
  const opts = [];
  const camping = T && (T.building || T.elev || T.speedNow < 50);
  const crowd = T ? entities.filter(o => o !== e && o.alive && o.state === 'ground' && dist2(o.x, o.y, T.x, T.y) < 260 * 260).length : 0;
  if (inv.cas > 0 && d > 300 && d < 640 && (camping || crowd >= 2 || !visible)) opts.push([5, 'cas']);
  if (inv.flash > 0 && visible && d > 230 && d < 430 && (T.building || ai.aggro > 0.5)) opts.push([3, 'flash']);
  if (inv.seeker > 0 && d > 180 && d < 480) opts.push([3, 'seeker']);
  if (inv.cluster > 0 && d > 220 && d < 520) opts.push([camping || !visible ? 4 : 2, 'cluster']);
  if (inv.frag > 0 && d > 170 && d < 500) opts.push([3, 'frag']);
  if (inv.molotov > 0 && d > 150 && d < 540 && (camping || crowd >= 1 || !visible)) opts.push([camping ? 4 : 3, 'molotov']);
  if (inv.c4 > 0 && d > 130 && d < 320 && countOwnC4(e) < 3 && (camping || (T && T.vehicle))) opts.push([2, 'c4']);
  if (!opts.length) return false;
  const type = weighted(opts);
  if (type === 'cas') e.casMode = T && (T.elev || (T.building && T.building.roofStyle)) ? 2 : crowd >= 2 ? 1 : (T && T.building && T.building.roofStyle) ? 2 : 0;
  return aiThrowType(e, type, tx, ty);
}

// ---------- 지뢰 ----------
// 시야 안의 지뢰를 기억 (가까이 와야 발견)
function aiSpotMines(e) {
  if (!mines.length) return;
  const k = e.elev ? 1.4 : 1;
  for (const m of minesNear(e.x, e.y, 150 * k)) {
    if (m.known.has(e.id)) continue;
    const r = (m.type === 'atmine' ? 150 : 115) * k * (isWeatherDark() && !e.inv.nvg ? 0.7 : 1);
    if (dist2(e.x, e.y, m.x, m.y) < r * r && hasLOS(e.x, e.y, m.x, m.y, true)) m.known.add(e.id);
  }
}
// 알고 있는 적 지뢰를 피해서 돌아가기
function aiAvoidMines(e, move) {
  if (!mines.length || !move) return move;
  let mx = move.x - e.x, my = move.y - e.y; const ml = Math.hypot(mx, my); if (ml < 1) return move;
  mx /= ml; my /= ml;
  for (const m of minesNear(e.x, e.y, 180)) {
    if (m.type === 'atmine' || !knownMine(m, e) || m.trig >= 0) continue;
    const dx = m.x - e.x, dy = m.y - e.y, d = Math.hypot(dx, dy);
    if (d > 180 || d > ml + 40) continue;
    const along = dx * mx + dy * my; if (along < -10) continue;
    const side = dx * my - dy * mx;   // 지뢰가 진행 방향 왼쪽(+)/오른쪽(-)
    if (Math.abs(side) > 60) continue;
    const s = side >= 0 ? -1 : 1;
    return { x: m.x + my * s * 85 + mx * 40, y: m.y - mx * s * 85 + my * 40 };
  }
  return move;
}
// 한가할 때 보이는 적 지뢰를 멀리서 쏴서 제거
function aiMineShoot(e) {
  const ai = e.ai;
  if (!mines.length || !isArmed(e) || !curGun(e) || GUNS[curGun(e).id].missile || ai.faceA != null) return;
  const nearField = inMinefield(e.x, e.y, 80);
  for (const m of minesNear(e.x, e.y, 430)) {
    if (m.owner === e || !m.known.has(e.id) || m.trig >= 0 || !mineShootable(m, e) || (m.field != null && !nearField)) continue;   // 지뢰밭은 건너야 할 때만 쏨
    const d = dist(e.x, e.y, m.x, m.y);
    if (d < 150 || d > 430 || !hasLOS(e.x, e.y, m.x, m.y, true)) continue;
    ai.faceA = Math.atan2(m.y - e.y, m.x - e.x); ai.idleFire = true;
    return;
  }
}
function aiPlaceMineToward(e, type, a) {
  const keep = e.angle; e.angle = a;
  const ok = placeMine(e, type);
  if (!ok) e.angle = keep;
  return ok;
}
// 지뢰 설치 판단: 후퇴할 때 추격로에, 건물 문 앞에, 도로 위(대전차)
function aiMines(e, T, retreat) {
  // 설치한 C4 주변에 적이 들어오면 원격 기폭
  if (c4s.length && countOwnC4(e) > 0) {
    let selfRisk = false, hitEnemy = false;
    for (const c of c4s) {
      if (c.owner !== e) continue;
      if (dist2(e.x, e.y, c.x, c.y) < 175 * 175) { selfRisk = true; break; }
      for (const o of entities) if (o !== e && o.alive && o.state === 'ground' && dist2(o.x, o.y, c.x, c.y) < 145 * 145) { hitEnemy = true; break; }
    }
    if (hitEnemy && !selfRisk) detonateC4(e);
  }
  const ai = e.ai, inv = e.inv;
  if (!canAct(e) || e.heal || e.cook || e.elev) return;
  if ((ai.mineCd || 0) > game.time) return;
  if (inv.c4 > 0 && countOwnC4(e) < 3 && retreat && T && dist(e.x, e.y, T.x, T.y) > 140 && dist(e.x, e.y, T.x, T.y) < 340) {
    if (aiThrowType(e, 'c4', T.x, T.y)) { ai.mineCd = game.time + rand(7, 11); return; }
  }
  if (inv.mine > 0 && retreat && T && dist(e.x, e.y, T.x, T.y) > 150) {
    if (aiPlaceMineToward(e, 'mine', Math.atan2(T.y - e.y, T.x - e.x))) { ai.mineCd = game.time + rand(5, 9); return; }
  }
  if (inv.atmine > 0 && T && T.vehicle && dist(e.x, e.y, T.x, T.y) < 600 && onRoad(e.x, e.y)) {
    if (aiPlaceMineToward(e, 'atmine', Math.atan2(T.y - e.y, T.x - e.x))) { ai.mineCd = game.time + rand(6, 10); return; }
  }
  if (T) return;
  const near = (r, type) => mines.some(m => m.owner === e && m.type === type && dist2(m.x, m.y, e.x, e.y) < r * r);
  if (inv.mine > 0 && e.building && e.building.doors && !near(260, 'mine')) {
    for (const dr of e.building.doors) {
      if (dist2(e.x, e.y, dr.x - dr.nx * 26, dr.y - dr.ny * 26) < 55 * 55) {
        if (aiPlaceMineToward(e, 'mine', Math.atan2(dr.ny, dr.nx))) { ai.mineCd = game.time + rand(20, 40); return; }
      }
    }
  }
  if (inv.atmine > 0 && onRoad(e.x, e.y) && !near(700, 'atmine') && !vehicles.some(v => !v.dead && dist2(v.x, v.y, e.x, e.y) < 300 * 300) && chance(0.3)) {
    if (aiPlaceMineToward(e, 'atmine', e.angle)) ai.mineCd = game.time + rand(25, 50);
    else ai.mineCd = game.time + 3;
  }
}

// ---------- 지뢰밭 ----------
// 가려는 길이 지뢰밭을 가로지르면: CAS가 있으면 기총 소사로 길을 냄 (없으면 길찾기가 돌아감)
function aiClearMinefield(e) {
  const ai = e.ai;
  if (!world.minefields || !world.minefields.length || !(e.inv.cas > 0) || (ai.fieldCd || 0) > game.time || !canAct(e)) return false;
  const goal = ai.zoneUrgent && ai.zoneDest ? ai.zoneDest : ai.dest;
  if (!goal) return false;
  const gd = dist(e.x, e.y, goal.x, goal.y); if (gd < 300) return false;
  const ux = (goal.x - e.x) / gd, uy = (goal.y - e.y) / gd;
  if (inMinefield(e.x, e.y, 0)) return false;
  // 앞쪽 200~460에서 지뢰밭에 들어가는 지점 찾기
  for (let s = 200; s <= Math.min(460, gd); s += 20) {
    const px = e.x + ux * s, py = e.y + uy * s, F = inMinefield(px, py, 0);
    if (!F) continue;
    ai.fieldCd = game.time + 6;
    if (minesNear(px + ux * 120, py + uy * 120, 200).length < 3) return false;   // 이미 길이 났음
    const save = e.casMode; e.casMode = 0;
    // 탄착선이 진입 지점부터 길 방향으로 760 훑도록: 던질 지점 = 진입 지점 + 130
    if (aiThrowType(e, 'cas', px + ux * 130, py + uy * 130)) { ai.fieldWait = game.time + CAS_MODES[0].delay + 1.2; ai.path = null; ai.pathCd = 0; return true; }
    e.casMode = save; return false;
  }
  return false;
}
// ---------- 위치추적 ----------
// 내가 추적 중인 적 → 마지막 위치를 계속 갱신 (보이지 않아도 사냥)
function aiTrackedTarget(e) {
  let best = null, bd = 1700 * 1700;
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || !o.tracks) continue;
    if (!isTrackedBy(o, e)) continue;
    const d2 = dist2(e.x, e.y, o.x, o.y); if (d2 < bd) { bd = d2; best = o; }
  }
  return best;
}
function aiUseTrackerInfo(e) {
  const ai = e.ai;
  const t = aiTrackedTarget(e);
  if (t && !ai.visible) { ai.lastSeen = { x: t.x, y: t.y }; ai.seenT = Math.max(ai.seenT, game.time - 1.2); }
  // 내가 추적당하는 중: 안전하면 구급상자로 제거
  if (trackLeft(e) > 8 && !ai.visible && e.inv.medkit > 0 && !e.heal && canAct(e) && game.time - ai.seenT > 2) startHeal(e, 'medkit');
}

// ---------- 점프 활용 (2.5D 시점일 때만 모두 점프 가능) ----------
// 곧 터질 수류탄·기총 소사 직선·알고 있는 지뢰 바로 앞·낮은 장애물에 막혔을 때 점프
function aiWindowBreak(e) {
  const ai = e.ai;
  if (!e.building || (ai.winCd || 0) > game.time || !canAct(e)) return false;
  const inFire = typeof fireZones !== 'undefined' && fireZones.some(f => dist2(e.x, e.y, f.x, f.y) < (f.r + 60) ** 2);
  if (!ai.zoneUrgent && !ai.rzAvoid && ai.stuckN < 1 && !inFire) return false;
  let best = null, bd = 95 * 95;
  for (const o of queryRect(e.x - 95, e.y - 95, e.x + 95, e.y + 95)) {
    if (o.dead || o.type !== 'window') continue;
    const ox = o.x + o.w / 2, oy = o.y + o.h / 2, d2 = dist2(e.x, e.y, ox, oy);
    if (d2 > bd) continue;
    const aw = Math.atan2(oy - e.y, ox - e.x);
    if (ai.wantA != null && Math.abs(angDiff(ai.wantA, aw)) > 1.05 && ai.stuckN < 2) continue;
    bd = d2; best = { o, ox, oy, a: aw };
  }
  if (!best) return false;
  if (!best.o.broken) {
    ai.winCd = game.time + 0.35;
    e.angle = best.a; e.punchT = 0.2;
    damageObstacle(best.o, 60, e, 'melee');
    return true;
  }
  if (hopAllowed() && canHop(e)) {
    const outDist = PR + 42, lx = best.ox + Math.cos(best.a) * outDist, ly = best.oy + Math.sin(best.a) * outDist;
    if (!inWater(lx, ly) && !circleBlocked(lx, ly, PR - 2)) {
      ai.hopDir = best.a;
      if (startHop(e)) {
        ai.hopOverT = HOP.dur + 0.16; ai.unstuckT = 0; ai.winCd = game.time + 0.8; ai.hopCd = 0.7;
        e.moveX = Math.cos(best.a); e.moveY = Math.sin(best.a);
        return true;
      }
    }
  }
  return false;
}
function aiHop(e, dt) {
  const ai = e.ai;
  ai.hopCd = (ai.hopCd || 0) - dt;
  if (aiWindowBreak(e)) return;
  // 충격파: 도착 직전에 점프 (난이도에 따라 가끔 타이밍을 놓침)
  if (shocks.length && canHop(e)) {
    const eta = shockEta(e.x, e.y, e.id);
    if (eta < 1.2) {
      if (ai.shockRollT === undefined || game.time - ai.shockRollT > 1) { ai.shockRollT = game.time; ai.shockMiss = chance({ easy: 0.35, normal: 0.15, hard: 0.05 }[settings.difficulty] || 0.15); ai.shockLead = rand(0.12, 0.3); }
      if (eta < ai.shockLead && !ai.shockMiss) { startHop(e); ai.hopCd = 0.4; return; }
    }
  }
  if (ai.hopCd > 0 || !canHop(e)) return;
  const mv = Math.hypot(e.moveX, e.moveY) > 0.3, a = Math.atan2(e.moveY, e.moveX);
  let why = null;
  for (const g of grenades) {
    if (!g.fuse || g.fuse > 0.45 || (g.z || 0) > 30) continue;
    const r = (ORD[g.type] && ORD[g.type].r) || 130;
    if (dist2(e.x, e.y, g.x, g.y) < (r * 0.9) ** 2 && ORD[g.type] && ORD[g.type].lethal) { why = 'blast'; break; }
  }
  if (!why) for (const s of strikes) {
    if (s.mode !== 'gun' || s.t > 0 || s.prog >= 1 || !s.felt.has(e.id) || (e.building && e.building.roofStyle) || !strikeHits(s, e.x, e.y, 40)) continue;
    const lx = s.x1 - s.x0, ly = s.y1 - s.y0, f = ((e.x - s.x0) * lx + (e.y - s.y0) * ly) / (lx * lx + ly * ly || 1);
    if (f - s.prog > 0 && f - s.prog < 0.16) { why = 'gun'; break; }   // 탄착선이 막 도달할 때
  }
  if (!why && mv) for (const m of minesNear(e.x, e.y, 62)) {
    if (m.type !== 'mine' || m.trig >= 0 || !knownMine(m, e)) continue;
    const dx = m.x - e.x, dy = m.y - e.y, d = Math.hypot(dx, dy);
    if (d > 26 && d < 62 && Math.abs(angDiff(a, Math.atan2(dy, dx))) < 0.5) { why = 'mine'; break; }
  }
  if (!why && mv) {
    // 2.5D에서 진행 목표 방향(wantA) 앞에 점프 가능한 낮은 장애물이 있으면 우회 대신 넘어감
    const tryA = [ai.wantA, a].filter((v, i, arr) => v != null && (i === 0 || Math.abs(angDiff(v, arr[0])) > 0.18));
    for (const ha of tryA) {
      const c = Math.cos(ha), s = Math.sin(ha);
      const len = PR + 40, r = raycast(e.x, e.y, e.x + c * len, e.y + s * len);
      if (r && r.o && !r.o.dead && hoppable(r.o)) {
        let landOk = false;
        for (let ld = Math.max(PR + 30, r.t * len + PR + 14); ld <= 135; ld += 18) {
          const lx = e.x + c * ld, ly = e.y + s * ld;
          if (!inWater(lx, ly) && !circleBlocked(lx, ly, PR - 2) && !raycast(e.x, e.y, lx, ly, o => !hoppable(o))) { landOk = true; break; }
        }
        if (landOk) { why = 'over'; ai.hopDir = ha; break; }
      }
    }
    if (!why && ai.stuckN >= 1) {
      const fx = e.x + Math.cos(a) * (PR + 22), fy = e.y + Math.sin(a) * (PR + 22);
      for (const o of queryRect(fx - 14, fy - 14, fx + 14, fy + 14)) if (!o.dead && hoppable(o)) { why = 'over'; ai.hopDir = a; break; }
    }
  }
  if (why && startHop(e)) {
    if (why === 'over') {
      ai.hopOverT = HOP.dur + 0.14; ai.unstuckT = 0;
      if (ai.hopDir != null) { e.moveX = Math.cos(ai.hopDir); e.moveY = Math.sin(ai.hopDir); }
      ai.hopCd = 0.65;
    } else ai.hopCd = rand(0.9, 1.6);
  }
}
