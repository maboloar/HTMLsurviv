// ================= 봇 전술 두뇌 =================
// 기억(본 적·들은 총성·맞은 방향)과 체력 추정 → 전황 판단(stance) → 엄폐·엿보기, 측면 우회, 매복,
// 회복·재장전 틈 기습, 차량 도주·돌진, 숨은 적 옆 폭발물 사격, 끝판 자리 잡기,
// 적 사거리 판단(사거리 안에서는 회복하지 않고 엄폐·반격·이탈), 나를 노린 적 추격 사살.
// 난이도는 ai.iq(쉬움 0.3 · 보통 0.65 · 어려움 1)로 전술의 빈도와 정확도를 정한다.

// ---------- 소리 ----------
let noises = [];
function addNoise(x, y, src, r) {
  if (!src) return;
  noises.push({ x, y, src, r, t: game.time });
  if (noises.length > 90) noises.splice(0, noises.length - 90);
}
let aliveMemo = { t: -1, n: 0 };
function aiAliveN() { if (aliveMemo.t !== game.time) { aliveMemo.t = game.time; aliveMemo.n = countAlive(); } return aliveMemo.n; }

// ---------- 기억 ----------
function memLife(e) { return 6 + 22 * e.ai.iq; }
function aiMem(e) { return e.ai.mem || (e.ai.mem = new Map()); }
function memRec(e, o) {
  const M = aiMem(e); let r = M.get(o.id);
  if (!r) { r = { e: o, x: o.x, y: o.y, t: -99, seenT: -99, hp: 100, err: 0, errT: 0, healT: -99, vx: 0, vy: 0, gid: undefined }; M.set(o.id, r); }
  return r;
}
function memSee(e, o) {
  const r = memRec(e, o), iq = e.ai.iq;
  const dtv = game.time - r.seenT;
  if (dtv > 0.05 && dtv < 1) { r.vx = (o.x - r.x) / dtv; r.vy = (o.y - r.y) / dtv; } else if (dtv >= 1) { r.vx = 0; r.vy = 0; }
  r.x = o.x; r.y = o.y; r.t = r.seenT = game.time;
  // 체력은 직접 보이지 않으므로 추정: 어려울수록 정확, 가끔 다시 어림
  if (game.time > r.errT) { r.err = rand(-1, 1) * 30 * (1 - iq); r.errT = game.time + rand(3, 6); }
  r.hp = clamp(o.hp + r.err, 4, 100);
  if (o.heal) r.healT = game.time;
  const g = curGun(o);
  r.armed = isArmed(o); r.cls = g ? GUNS[g.id].cls : null; r.gid = g ? g.id : null; r.reload = !!(g && g.reloadT > 0); r.veh = !!o.vehicle;
}
function memHear(e, o, x, y, acc) {
  if (!o || o === e || !o.alive || o.dummy) return;
  const r = memRec(e, o);
  if (game.time - r.seenT < 0.5) return;   // 방금 본 위치가 더 정확
  r.x = x + rand(-acc, acc); r.y = y + rand(-acc, acc); r.t = game.time;
}
// 살아 있고 오래되지 않은 기억 (본 지 오래면 회복했을 것으로 보고 체력을 올려 잡음)
function memGet(e, o) {
  const M = e.ai.mem; if (!M || !o) return null;
  const r = M.get(o.id);
  if (!r || !o.alive || game.time - r.t > memLife(e)) return null;
  return r;
}
function memHp(e, o) {
  const r = memGet(e, o); if (!r) return 100;
  return Math.min(100, r.hp + Math.max(0, game.time - r.seenT - 2) * 1.5);
}
function memPrune(e) {
  const M = e.ai.mem; if (!M) return;
  const life = memLife(e);
  for (const [id, r] of M) if (!r.e.alive || game.time - r.t > life) M.delete(id);
}
// 가장 가까운 기억 속 적 (maxAge 초 이내)
function memNearest(e, maxD, maxAge) {
  const M = e.ai.mem; if (!M) return null;
  let best = null, bd = maxD * maxD;
  for (const r of M.values()) {
    if (!r.e.alive || game.time - r.t > maxAge || (e.trBot && r.e.trBot)) continue;
    const d2 = dist2(e.x, e.y, r.x, r.y); if (d2 < bd) { bd = d2; best = r; }
  }
  return best;
}
// 총성·폭발 듣기 (0.4초마다)
function aiHear(e) {
  const ai = e.ai;
  if (game.time < (ai.hearT || 0)) return;
  ai.hearT = game.time + 0.4;
  memPrune(e);
  const R = 650 + 650 * ai.iq;
  for (const n of noises) {
    if (n.src === e || game.time - n.t > 1.2 || !n.src.alive || (e.trBot && n.src.trBot)) continue;
    const rr = Math.min(R, n.r);
    if (dist2(e.x, e.y, n.x, n.y) > rr * rr) continue;
    memHear(e, n.src, n.x, n.y, 50 + 140 * (1 - ai.iq));
  }
}

// ---------- 전황 판단 ----------
function effHp(o, hp) { return (hp == null ? o.hp : hp) + (o.inv.vest || 0) * 9 + (o.inv.helmet || 0) * 5 + (o.boost || 0) * 0.12; }
function aiAssess(e, T) {
  const ai = e.ai, iq = ai.iq;
  let adv = (effHp(e) - effHp(T, memHp(e, T))) / 100;
  const g = curGun(e), tg = curGun(T);
  adv += ((g && isArmed(e) ? slotScore(e, g) : -12) - (tg ? gunScore(T, tg.id) : -12)) / 80;
  if (!isArmed(T)) adv += 0.7;
  if (!isArmed(e)) adv -= 0.9;
  if (T.heal) adv += 0.45 * iq;
  if (tg && tg.reloadT > 0) adv += 0.3 * iq;
  if (g && g.reloadT > 0) adv -= 0.25;
  if (T.vehicle) adv -= 0.2;
  if (aiGrudge(e) === T) adv += 0.35;   // 원한: 처치를 빼앗았거나 차로 친 상대에겐 더 공격적으로
  // 근처에 다른 적이 있으면 끼어들 수 있으므로 불리하게 (잘 보는 봇일수록 신경 씀)
  if (ai.mem) {
    let others = 0;
    for (const r of ai.mem.values()) if (r.e !== T && r.e.alive && game.time - r.t < 3 && dist2(r.x, r.y, e.x, e.y) < 520 * 520) others++;
    adv -= Math.min(2, others) * 0.22 * (0.4 + iq * 0.6);
  }
  return adv + (ai.aggro - 0.5) * 0.6;
}
// 교전 자세: push(밀어붙임) · duel(맞대응) · cover(엄폐하며 엿보기) · retreat(이탈)
function aiStance(e, T, g) {
  const ai = e.ai, iq = ai.iq;
  ai.foe = T;
  if (game.time < (ai.stanceT || 0) && ai.stance) return ai.stance;
  ai.stanceT = game.time + rand(0.4, 0.7);
  const adv = ai.adv = aiAssess(e, T), prev = ai.stance;
  const keep = s => prev === s && game.time - (ai.stanceSince || 0) < 3 ? 0.15 : 0;
  const tg = curGun(T), G = g ? GUNS[g.id] : null;
  let s = 'duel';
  if (!isArmed(e)) s = isArmed(T) ? 'retreat' : 'push';
  else if ((T.heal || (tg && tg.reloadT > 0.5)) && iq >= 0.45 && e.hp > 40 && chance(0.35 + iq * 0.55)) s = 'push';   // 회복·재장전 틈 기습
  else if (adv < -0.45 + keep('retreat') && e.hp < 65) s = 'retreat';
  else if (adv > 0.38 - keep('push')) s = 'push';
  else if (iq >= 0.4 && (adv < 0.05 + keep('cover') || (g && g.reloadT > 0) || (G && (G.cls === 'sniper' || G.cls === 'dmr')))) s = 'cover';
  if (ai.pursue && ai.pursue.e === T && e.hp >= 35 && isArmed(e)) s = 'push';   // 약해진 적을 끝까지 몰아붙임
  if (s !== prev) { ai.stance = s; ai.stanceSince = game.time; ai.peek = null; if (s === 'retreat') ai.fled = false; }
  return s;
}
function aiClearStance(e) { const ai = e.ai; ai.stance = null; ai.foe = null; ai.peek = null; ai.flank = null; ai.cov = null; }

// ---------- 사거리 판단 (v6.5) ----------
// 적의 총이 실제로 위협이 되는 거리(탄이 퍼지는 것까지 감안). 총을 모르면(소리만 들음) 소총으로 가정
const REACH = { pistol: 560, smg: 520, shotgun: 300, ar: 820, lmg: 820, dmr: 1150, sniper: 1500, launcher: 1300 };
function gunReach(id) { const G = id && GUNS[id]; return G ? Math.min(G.range * 0.9, REACH[G.cls] || 700) : 70; }
function memReach(r) { return r.armed === false ? 70 : r.gid === undefined ? 820 : gunReach(r.gid); }
function myReach(e) { let m = 70; for (const g of e.inv.guns) if (g && (g.mag > 0 || e.inv.ammo[GUNS[g.id].ammo] > 0)) m = Math.max(m, gunReach(g.id)); return m; }
function entReach(o) { const g = curGun(o); return isArmed(o) ? (g ? gunReach(g.id) : myReach(o)) : 70; }
// 지금 자리에서 나를 쏠 수 있는 적 (기억 기준, 0.25초마다): 사거리 안이고 시야가 트여 있음. 방금 나를 맞힌 적은 사거리와 상관없이
function aiExposure(e) {
  const ai = e.ai;
  if (ai.expoT > game.time) return ai.expo;
  ai.expoT = game.time + 0.25; ai.expo = null;
  const M = ai.mem; if (!M) return null;
  const lh = e.lastHit, hitBy = lh && !lh.remote && game.time - lh.t < 1.5 && lh.e && lh.e !== e ? lh.e : null;
  let best = null, bs = Infinity;
  for (const r of M.values()) {
    const o = r.e;
    if (!o.alive || o === e || o.dummy || game.time - r.t > 3.5 || (e.trBot && o.trBot)) continue;
    const reach = memReach(r), d = dist(e.x, e.y, r.x, r.y);
    if (d > reach + 60 && o !== hitBy) continue;
    if (!hasLOS(r.x, r.y, e.x, e.y, o !== hitBy, !!(o.elev || e.elev))) continue;
    const sc = d / reach - (o === hitBy ? 1 : 0);
    if (sc < bs) { bs = sc; best = { r, foe: o, d, reach }; }
  }
  ai.expo = best;
  return best;
}
// 다친 몸을 숨길 자리: 그 적에게서 가려지는 엄폐물 뒤 → 가까운 지붕 있는 건물 → 사거리 밖
function aiSafeSpot(e, X) {
  const ai = e.ai, S = ai.safe;
  if (S && S.foe === X.foe && game.time < S.until) return S.p;
  const p = aiSafeSpot0(e, X);
  ai.safe = { foe: X.foe, p, until: game.time + (p && p.o ? 0.6 : 1.2) };   // 사거리 밖 지점은 매 프레임 바꾸지 않음
  return p;
}
function aiSafeSpot0(e, X) {
  const cov = aiCoverFrom(e, X.foe, 380);
  if (cov) return cov;
  const B = nearestRoofedBuilding(e.x, e.y, 360);
  if (B && e.building !== B) return { x: B.x + B.w / 2, y: B.y + B.h / 2 };
  const out = X.reach + 140 - X.d;
  if (out > 0 && out < 750) return fleePoint(e, X.r, Math.max(220, out));
  return null;
}
// 회복해도 되는가: 쏠 수 있는 적이 있으면 안 됨 (둔한 봇은 가끔 그냥 함)
function aiHealSafe(e) {
  if (!e.ai || e.ai.iq < 0.35 && chance(0.45)) return true;
  return !aiExposure(e);
}
// 보이는 적이 교전 거리 밖일 때: 그 적의 사거리 안이면 반격·선제타격·이탈 중 하나를 고름
//  fight: 내 총이 닿고 해볼 만함 (또는 내가 더 멀리 쏨) · evade: 엄폐하거나 사거리 밖으로 · ignore: 신경 쓰지 않음
function aiRangeResponse(e, T, d) {
  const ai = e.ai, tr = entReach(T), mr = isArmed(e) ? myReach(e) : 0, inTheirs = isArmed(T) && d < tr + 40;
  if (ai.iq < 0.35 && chance(0.5)) return 'ignore';
  const adv = aiAssess(e, T);
  if (mr >= d * 0.95) {
    if (adv > -0.1 || (d > tr + 60 && ai.iq >= 0.5)) return 'fight';   // 반격 / 내가 더 멀리 쏘면 먼저 때림
    const r = memGet(e, T), closing = r && (r.vx || r.vy) && (r.vx * (e.x - T.x) + r.vy * (e.y - T.y)) > 60 * d;
    if (closing && adv > -0.3 && e.hp > 55) return 'fight';   // 다가오는 적에게 선제타격
  }
  return inTheirs ? 'evade' : 'ignore';
}
// ---------- 나를 노린 적 추격 (v6.5) ----------
// 최근 나에게 큰 피해를 준 적이 약해졌고 이길 만하면 끝까지 쫓아가 처치, 위험해지면 물러남
function aiCrowded(e, except) {
  const M = e.ai.mem; if (!M) return false;
  for (const r of M.values()) if (r.e !== except && r.e.alive && r.armed !== false && game.time - r.t < 3 && dist2(r.x, r.y, e.x, e.y) < 520 * 520) return true;
  return false;
}
function aiPursuePlan(e) {
  const ai = e.ai, P = ai.pursue;
  if (P) {
    const o = P.e, r = memGet(e, o);
    let quit = !o.alive || !r || game.time > P.until || !isArmed(e) || ai.zoneUrgent || o.vehicle || o.state !== 'ground';
    if (!quit && game.time >= P.checkT) {
      P.checkT = game.time + 1;
      const adv = aiAssess(e, o);
      if (e.hp < 35 || adv < -0.2 || (ai.iq >= 0.5 && aiCrowded(e, o))) { quit = true; if (o.alive && e.hp < 50) { ai.stance = 'retreat'; ai.stanceSince = game.time; ai.stanceT = game.time + 2; } }
    }
    if (quit) ai.pursue = null;
    return;
  }
  if (ai.iq < 0.35 || !isArmed(e) || e.hp < 55 || ai.zoneUrgent || !e.dmgBy || game.time < (ai.pursueCd || 0)) return;
  ai.pursueCd = game.time + 0.8;
  for (const [o, rec] of e.dmgBy) {
    if (!o.alive || o === e || o.dummy || game.time - rec.t > 30 || rec.d < 25 || o.vehicle) continue;
    if (!memGet(e, o)) continue;
    const hp = memHp(e, o);
    if (hp < 50 && effHp(e) > effHp(o, hp) + 20 && aiAssess(e, o) > 0.2 && !(ai.iq >= 0.5 && aiCrowded(e, o))) {
      ai.pursue = { e: o, until: game.time + 18 + 14 * ai.iq, checkT: game.time + 1 };
      aiSetGrudge(e, o, 25);
      return;
    }
  }
}
// 보이지 않는 추격 대상: 마지막으로 본 자리에서 달아나던 방향으로 조금 앞을 짚어 감
function aiPursueMove(e) {
  const P = e.ai.pursue; if (!P) return null;
  const r = memGet(e, P.e); if (!r) return null;
  const age = Math.min(1.6, game.time - r.t);
  let x = r.x + (r.vx || 0) * age, y = r.y + (r.vy || 0) * age;
  if (inWater(x, y) || !inZoneSafe(x, y)) { x = r.x; y = r.y; }
  if (dist2(e.x, e.y, x, y) < 40 * 40) { r.vx = (r.vx || 0) * 0.5; r.vy = (r.vy || 0) * 0.5; }
  e.ai.faceA = Math.atan2(y - e.y, x - e.x);
  return { x, y };
}

// ---------- 엄폐 지점 ----------
// T에게서 가려지는 장애물 뒤쪽 자리 (0.6초 캐시)
function aiCoverFrom(e, T, maxD) {
  const ai = e.ai;
  if (ai.cov && game.time < ai.cov.until && ai.cov.from === T && dist2(ai.cov.tx, ai.cov.ty, T.x, T.y) < 120 * 120) return ai.cov.o.dead ? null : ai.cov;
  ai.cov = null;
  let best = null, bs = Infinity, n = 0;
  for (const o of queryRect(e.x - maxD, e.y - maxD, e.x + maxD, e.y + maxD)) {
    if (o.dead || o.open || o.type === 'window' || o.type === 'leg' || (o.height || 0) < 36 || (o.destructible && o.hp < 50) || blastOf(o)) continue;
    if (++n > 60) break;
    let px, py;
    if (o.shape === 'circle') {
      const a = Math.atan2(o.y - T.y, o.x - T.x), rr = o.r + PR + 6;
      px = o.x + Math.cos(a) * rr; py = o.y + Math.sin(a) * rr;
    } else {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2, dx = T.x - cx, dy = T.y - cy;
      if (Math.abs(dx) / o.w > Math.abs(dy) / o.h) { px = dx > 0 ? o.x - PR - 6 : o.x + o.w + PR + 6; py = clamp(e.y, o.y + PR * 0.6, o.y + o.h - PR * 0.6); }
      else { py = dy > 0 ? o.y - PR - 6 : o.y + o.h + PR + 6; px = clamp(e.x, o.x + PR * 0.6, o.x + o.w - PR * 0.6); }
    }
    const de = dist(e.x, e.y, px, py); if (de > maxD) continue;
    const dT = dist(T.x, T.y, px, py);
    if (dT < 120 || inWater(px, py) || !inZoneSafe(px, py) || fieldCell(px, py)) continue;
    if (!raycast(T.x, T.y, px, py)) continue;   // 실제로 가려져야 함
    if (circleBlocked(px, py, PR - 4)) continue;   // 서 있을 수 있는 자리
    const sc = de + Math.max(0, 260 - dT) * 0.8;
    if (sc < bs) { bs = sc; best = { x: px, y: py, o }; }
  }
  if (best) ai.cov = { x: best.x, y: best.y, o: best.o, from: T, tx: T.x, ty: T.y, until: game.time + 0.6 };
  return ai.cov;
}
// 엄폐 지점에서 T가 보이는 옆자리 (엿보기)
function aiPeekPoint(e, cov, T) {
  const a = Math.atan2(T.y - cov.y, T.x - cov.x), px = -Math.sin(a), py = Math.cos(a);
  for (const off of [36, -36, 58, -58]) {
    const x = cov.x + px * off, y = cov.y + py * off;
    if (circleBlocked(x, y, PR - 4) || !hasLOS(x, y, T.x, T.y, false)) continue;
    if (raycast(cov.x, cov.y, x, y)) continue;
    return { x, y };
  }
  return null;
}

// ---------- 교전 중 이동 ----------
function aiStrafeTick(e, d) {
  const ai = e.ai;
  if (ai.strafeT > 0) return;
  // 멀수록 천천히 방향을 바꾸고, 가끔 짧게 반대로 꺾는 속임 동작(페이크)
  if (ai.juke) { ai.juke = false; ai.strafe = -ai.strafe; ai.strafeT = rand(0.5, 1.4) * (d > 450 ? 1.7 : 1); return; }
  ai.strafe = -ai.strafe;
  if (d < 500 && chance(ai.iq * 0.4)) { ai.juke = true; ai.strafeT = rand(0.14, 0.26); }
  else ai.strafeT = rand(0.45, 1.5) * (d > 450 ? 1.8 : 1) * (1.25 - ai.iq * 0.35);
}
function aiCombatMove(e, T, d, g, stance, dt) {
  const ai = e.ai;
  if (e.slot === 2) return { x: T.x, y: T.y };
  if (e.elev) return null;
  if (e.heal) {
    const cov = aiCoverFrom(e, T, 260);
    if (cov && dist2(e.x, e.y, cov.x, cov.y) > 20 * 20) return cov;
    if (ai.visible) {
      const a = Math.atan2(e.y - T.y, e.x - T.x) + ai.strafe * 0.65;
      return { x: e.x + Math.cos(a) * 140, y: e.y + Math.sin(a) * 140 };
    }
    return cov || { x: e.x + Math.cos(e.angle + 1.5) * 40, y: e.y + Math.sin(e.angle + 1.5) * 40 };
  }
  const G = g ? GUNS[g.id] : null;
  let ideal = G ? IDEAL_RANGE[G.cls] : 200;
  if (ai.pushT > game.time) ideal = Math.min(ideal, 90);
  if (stance === 'push') ideal = G && (G.cls === 'shotgun' || G.cls === 'smg' || G.cls === 'pistol') ? Math.min(ideal, 90) : ideal * 0.6;
  if (g && g.reloadT > 0) ideal += 120;
  // 엄폐하며 엿보기 (같은 자리에 멈춰 교착되면 즉시 교전 전환)
  if (stance === 'cover') {
    const cov = aiCoverFrom(e, T, 300);
    if (cov) {
      const loaded = g && g.reloadT <= 0 && g.mag > 0, hurt = e.hp < 45;
      if (dist2(e.x, e.y, cov.x, cov.y) < 16 * 16) ai.coverStallT = (ai.coverStallT || 0) + dt; else ai.coverStallT = 0;
      if (!ai.peek) ai.peek = { out: false, t: game.time + rand(0.3, 0.7) };
      if (game.time > ai.peek.t) { ai.peek.out = !ai.peek.out; ai.peek.t = game.time + (ai.peek.out ? rand(0.7, 1.5) : rand(0.4, 1.0)); }
      const pk = aiPeekPoint(e, cov, T);
      if (ai.coverStallT > 1.1 || (ai.peek.out && !pk)) { ai.stance = 'duel'; ai.cov = null; ai.coverStallT = 0; }
      else if (!loaded || hurt || !ai.peek.out) { ai.coverUntil = game.time + 0.3; return cov; }
      else if (pk) return pk;
    }
  }
  const toA = Math.atan2(T.y - e.y, T.x - e.x);
  aiStrafeTick(e, d);
  // 거리 유지: 띠 안에서는 그대로 (앞뒤로 흔들리지 않게)
  if (ai.rangeMode === 'in' && d < ideal) ai.rangeMode = null;
  if (ai.rangeMode === 'out' && d > ideal) ai.rangeMode = null;
  if (!ai.rangeMode && d > ideal + 90) ai.rangeMode = 'in';
  if (!ai.rangeMode && d < ideal - 90) ai.rangeMode = 'out';
  let ax = Math.cos(toA + Math.PI / 2 * ai.strafe) * 0.85, ay = Math.sin(toA + Math.PI / 2 * ai.strafe) * 0.85;
  if (ai.rangeMode === 'in') { ax += Math.cos(toA); ay += Math.sin(toA); }
  else if (ai.rangeMode === 'out') { ax -= Math.cos(toA); ay -= Math.sin(toA); }
  // 벽에 막힌 방향으로는 옆걸음하지 않음
  if (!clearPath(e.x, e.y, Math.atan2(ay, ax), 46)) { ai.strafe = -ai.strafe; ai.strafeT = rand(0.5, 1.1); ax = Math.cos(toA + Math.PI / 2 * ai.strafe); ay = Math.sin(toA + Math.PI / 2 * ai.strafe); }
  return { x: e.x + ax * 120, y: e.y + ay * 120 };
}

// ---------- 이탈 ----------
function aiFleeVehicle(e, T) {
  const ai = e.ai;
  if (ai.iq < 0.35 || game.time < (ai.fleeVehT || 0)) return ai.vehGo && ai.vehFlee ? ai.vehGo : null;
  ai.fleeVehT = game.time + 1;
  let bv = null, bd = 280;
  for (const v of vehicles) {
    if (v.dead || v.driver || isBoat(v) || (inWater(v.x, v.y) && !isHover(v)) || v.fuel < 0.12 || v.hp < VEHICLES[v.type].hp * 0.35) continue;
    const d = dist(e.x, e.y, v.x, v.y);
    if (d < bd && dist(v.x, v.y, T.x, T.y) > d * 0.8 && !entities.some(o => o !== e && o.ai && o.ai.vehGo === v)) { bd = d; bv = v; }
  }
  if (bv) { ai.vehGo = bv; ai.vehGoT = game.time + 6; ai.vehFlee = true; }
  return bv;
}
function fleePoint(e, from, dd) {
  const a0 = Math.atan2(e.y - from.y, e.x - from.x);
  for (let i = 0; i < 12; i++) {
    const a = a0 + rand(-0.9, 0.9), p = { x: clamp(e.x + Math.cos(a) * dd, 150, WORLD - 150), y: clamp(e.y + Math.sin(a) * dd, 150, WORLD - 150) };
    if (inZoneSafe(p.x, p.y) && !inWater(p.x, p.y)) return p;
  }
  return pickDriveDest(e);
}
function aiRetreatMove(e, T, d) {
  const ai = e.ai;
  // 가까운 차량으로 달아남
  const v = aiFleeVehicle(e, T);
  if (v && !v.dead && !v.driver) {
    if (dist(e.x, e.y, v.x, v.y) < VEHICLES[v.type].len / 2 + PR + 26 && enterVehicle(e, v)) {
      ai.flee = { from: T, until: game.time + 14 }; ai.driveDest = fleePoint(e, T, 1300); ai.driveStuck = 0; ai.path = null; ai.vehT = game.time; ai.vehGo = null; ai.vehFlee = false;
      return null;
    }
    return { x: v.x, y: v.y };
  }
  // 가려지는 곳으로 (멀리까지 찾음) → 거기서 회복
  const cov = aiCoverFrom(e, T, 420);
  if (cov) return cov;
  const a = Math.atan2(e.y - T.y, e.x - T.x) + ai.strafe * 0.5;
  return { x: e.x + Math.cos(a) * 200, y: e.y + Math.sin(a) * 200 };
}

// ---------- 적이 시야에서 사라졌을 때 ----------
function aiOutOfSight(e, dt) {
  const ai = e.ai, foe = ai.foe;
  if (!ai.stance || !foe || !foe.alive) { if (ai.stance) aiClearStance(e); return null; }
  const r = memGet(e, foe);
  if (!r || game.time - r.t > 7) { aiClearStance(e); return null; }
  const d = dist(e.x, e.y, r.x, r.y);
  // 숨은 적 옆 폭발물 쏘기
  const xp = aiHiddenExplosive(e, r);
  if (xp) { ai.faceA = Math.atan2(xp.y - e.y, xp.x - e.x); ai.idleFire = true; return null; }
  if (ai.stance === 'retreat') {
    // 가려진 곳에서 회복, 다 나으면 매복
    if (!e.heal && e.hp < 80) maybeHeal(e);
    if (e.heal) return null;
    if (e.hp >= 70) { ai.stance = 'duel'; if (ai.iq >= 0.6 && chance(0.6)) aiSetAmbush(e, r); }
    return null;
  }
  if (ai.stance === 'cover') {
    const g = curGun(e);
    if (g && g.mag < gunMag(g) && g.reloadT <= 0) startReload(e);
    if (e.hp < 60 && !e.heal) maybeHeal(e);
    if (e.heal || (g && g.reloadT > 0)) return null;
    // 다시 엿보러 나감
    if (ai.cov && !ai.cov.o.dead) { const pk = aiPeekPoint(e, ai.cov, r); if (pk) return pk; }
    ai.stance = 'duel';
  }
  // 회복하던 적은 바로 덮침
  if (game.time - r.healT < 4 && e.hp > 45 && ai.iq >= 0.45) return { x: r.x, y: r.y };
  // 측면 우회: 정면 대신 옆으로 돌아 들어감
  if (ai.iq >= 0.5 && d > 160 && d < 750) {
    if (!ai.flank || ai.flank.foe !== foe || game.time > ai.flank.until) {
      const side = chance(0.5) ? 1 : -1, a = Math.atan2(e.y - r.y, e.x - r.x) + side * rand(0.7, 1.1), rr = Math.max(150, d * 0.75);
      const fx = r.x + Math.cos(a) * rr, fy = r.y + Math.sin(a) * rr;
      ai.flank = (!inWater(fx, fy) && inZoneSafe(fx, fy)) ? { x: fx, y: fy, foe, until: game.time + 6, done: false } : { x: r.x, y: r.y, foe, until: game.time + 3, done: true };
    }
    if (!ai.flank.done && dist(e.x, e.y, ai.flank.x, ai.flank.y) < 50) ai.flank.done = true;
    ai.faceA = Math.atan2(r.y - e.y, r.x - e.x);
    return ai.flank.done ? { x: r.x, y: r.y } : ai.flank;
  }
  return null;
}
// 매복: 엄폐한 자리에서 적이 나올 쪽을 겨누고 기다림
function aiSetAmbush(e, r) {
  e.ai.ambush = { x: e.x, y: e.y, a: Math.atan2(r.y - e.y, r.x - e.x), until: game.time + rand(3, 6) };
}
function aiAmbushing(e) {
  const ai = e.ai, A = ai.ambush;
  if (!A) return false;
  if (game.time > A.until || ai.zoneUrgent || dist2(e.x, e.y, A.x, A.y) > 60 * 60) { ai.ambush = null; return false; }
  ai.faceA = A.a + Math.sin(game.time * 1.3 + ai.wob) * 0.25;
  return true;
}
// 숨어 있는 적 바로 옆의 폭발물 (0.5초마다)
function aiHiddenExplosive(e, r) {
  const ai = e.ai;
  if (ai.iq < 0.55 || !curGun(e) || game.time - r.t > 1.5) return null;
  if (game.time < (ai.hxT || 0)) return ai.hx && !ai.hx.dead ? propCenter(ai.hx) : null;
  ai.hxT = game.time + 0.5; ai.hx = null;
  if (dist2(e.x, e.y, r.x, r.y) > 650 * 650) return null;
  for (const o of queryRect(r.x - 110, r.y - 110, r.x + 110, r.y + 110)) {
    if (o.dead || !o.destructible) continue;
    const B = blastOf(o); if (!B || o.hp > 90) continue;
    const c = propCenter(o);
    if (dist(c.x, c.y, r.x, r.y) > B.r * 0.6 || dist(c.x, c.y, e.x, e.y) < B.r + 50) continue;
    if (raycast(e.x, e.y, c.x, c.y, q => q !== o)) continue;
    ai.hx = o; return c;
  }
  return null;
}

// ---------- 사격선 확인: 실제로 쏠 방향이 벽에 막히면 쏘지 않음 ----------
function aiShotClear(e, d) {
  const ai = e.ai;
  if (game.time < (ai.clrT || 0)) return ai.clr;
  ai.clrT = game.time + 0.08;
  const a = e.angle, L = Math.max(20, d - PR - 4);
  const r = raycast(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L, e.elev ? highFilter : null);
  ai.clr = !r || r.o.type === 'window' || !!(r.o.destructible && r.o.hp < 25 && !blastOf(r.o));
  if (!ai.clr) ai.blockedT = game.time;
  return ai.clr;
}

// ---------- 끝판: 기억으로 사냥하거나 엄폐 자리를 잡고 기다림 ----------
function aiStalk(e) {
  const ai = e.ai;
  if (!isArmed(e) || e.hp < 55 || ai.zoneUrgent) return null;
  // 원한이 있는 상대는 기억을 따라 쫓아감
  const gr = aiGrudge(e), gm = gr && memGet(e, gr);
  if (gm && game.time - gm.t < 15 && inZoneSafe(gm.x, gm.y) && dist2(e.x, e.y, gm.x, gm.y) < 1600 * 1600 && dist2(e.x, e.y, gm.x, gm.y) > 50 * 50) { ai.faceA = Math.atan2(gm.y - e.y, gm.x - e.x); return { x: gm.x, y: gm.y }; }
  const few = aiAliveN() <= 5;
  if (!few && !(ai.aggro > 0.6 && ai.iq >= 0.5)) return null;
  const r = memNearest(e, few ? 2200 : 1100, few ? 20 : 8);
  if (!r || r.veh) return null;
  if (!inZoneSafe(r.x, r.y)) return null;
  ai.faceA = Math.atan2(r.y - e.y, r.x - e.x);
  if (dist2(e.x, e.y, r.x, r.y) < 50 * 50) { r.t -= 4; return null; }   // 도착했는데 없으면 기억을 흐리게
  return { x: r.x, y: r.y };
}
function aiEndgameHold(e) {
  const ai = e.ai;
  if (aiAliveN() > 4 || ai.zoneUrgent || ai.target) return undefined;
  const Z = zone, done = Z.state === 'done', cx = done ? Z.x : Z.nx, cy = done ? Z.y : Z.ny, cr = done ? Z.r : Z.nr;
  if (cr > 900) return undefined;
  if (!ai.hold || !inZoneSafe(ai.hold.x, ai.hold.y) || dist(ai.hold.x, ai.hold.y, cx, cy) > cr * 0.8 || game.time > ai.hold.until) {
    // 원 안쪽 장애물 옆 자리
    let best = null, bs = Infinity;
    for (const o of queryRect(cx - cr * 0.7, cy - cr * 0.7, cx + cr * 0.7, cy + cr * 0.7)) {
      if (o.dead || (o.height || 0) < 40 || blastOf(o) || o.type === 'window') continue;
      const c = propCenter(o), a = Math.atan2(c.y - cy, c.x - cx), rr = (o.shape === 'circle' ? o.r : Math.max(o.w, o.h) / 2) + PR + 8;
      const p = { x: c.x + Math.cos(a) * rr, y: c.y + Math.sin(a) * rr };
      if (inWater(p.x, p.y) || circleBlocked(p.x, p.y, PR - 4) || dist(p.x, p.y, cx, cy) > cr * 0.7) continue;
      const s = dist(e.x, e.y, p.x, p.y) + rand(0, 120);
      if (s < bs) { bs = s; best = p; }
    }
    ai.hold = best ? { x: best.x, y: best.y, until: game.time + rand(10, 18) } : { x: cx + rand(-cr, cr) * 0.3, y: cy + rand(-cr, cr) * 0.3, until: game.time + 8 };
  }
  if (dist2(e.x, e.y, ai.hold.x, ai.hold.y) > 40 * 40) return ai.hold;
  // 자리에서 원 중심과 소리 난 쪽을 번갈아 살핌
  const r = memNearest(e, 2500, 15);
  const look = r ? Math.atan2(r.y - e.y, r.x - e.x) : Math.atan2(cy - e.y, cx - e.x);
  ai.faceA = look + Math.sin(game.time * 0.9 + ai.wob) * 0.6;
  return null;
}

// ---------- 차량: 돌진·도주 ----------
// 걷는 적을 차로 치어 버릴지 (적마다 한 번 굴려 정함)
function aiWantRam(e, v, D, T, d) {
  const ai = e.ai;
  if (ai.flee || isBoat(v) || T.vehicle || T.building || d > 600 || v.hp < D.hp * 0.45 || v.fuel < 0.05) return false;
  if (ai.ramFor !== T || game.time > ai.ramRollT) {
    ai.ramFor = T; ai.ramRollT = game.time + 6;
    const weak = memHp(e, T) < 45 || !isArmed(e);
    ai.ramYes = chance(ai.aggro * ai.iq * 0.8 + (weak ? 0.35 : 0)); ai.ramUntil = game.time + 7;
  }
  return ai.ramYes && game.time < ai.ramUntil && !raycast(v.x, v.y, T.x, T.y);
}

// ---------- 원한: 처치를 빼앗거나 차로 친 상대를 한동안 노림 ----------
function aiGrudge(e) { const g = e.ai && e.ai.grudge; return g && g.e.alive && game.time < g.until ? g.e : null; }
function aiSetGrudge(e, o, sec) { if (!e.ai || !o || o === e || !o.alive) return; e.ai.grudge = { e: o, until: game.time + sec }; memHear(e, o, o.x, o.y, 0); }
// 피해를 받았을 때 (hurt에서 호출, 살아남았을 때만)
function aiOnHurt(t, dmg, src, opt) {
  if (!t.ai || !t.alive || t === player) return;
  if (opt.ram && src && src !== t) aiSetGrudge(t, src, 20);
}
// 처치가 일어났을 때: 처치를 빼앗긴 봇은 그 상대를 노림
function aiOnKill(killer, victim) {
  if (game.training) return;
  if (killer && killer.ai && killer.ai.grudge && killer.ai.grudge.e === victim) killer.ai.grudge = null;
  for (const b of entities) {
    if (!b.ai || !b.alive || b === killer || b === player || b === victim) continue;
    const r = victim.dmgBy && victim.dmgBy.get(b);
    if (killer && r && r.d >= 40 && game.time - r.t < 8) aiSetGrudge(b, killer, 25);
  }
}
