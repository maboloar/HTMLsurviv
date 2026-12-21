// ---------- v6.3 무장 차량 ----------
// 기관총 트럭: 짐칸 기관총 (탑재 탄 60발을 다 쓰면 운전자의 5.56mm 사용), 운전자는 총알에 노출
// 미사일 차량: 커서 근처 적을 0.5초 잠그고 발사하면 추적 (탑재 2발, 그다음은 운전자의 미사일 탄약), 차체가 운전자를 보호
// 장갑차: 무기 없음, 총알 피해 40%만 받음, 무겁고 느림, 가로등·작은 장애물을 밀고 지나감
const VEH_WPN = {
  mg:  { ammo: '556', load: 60, rate: 0.09, spread: 0.045, turn: 5,   range: 1100, gid: 'vehmg' },
  msl: { ammo: 'msl', load: 2,  rate: 1.6,  turn: 3,     lock: 0.5, range: 1700 },
};
function vehWpnName(D) { return D.wpn === 'mg' ? Lg('기관총', 'Machine gun') : Lg('미사일', 'Missiles'); }
// 쏠 수 있는 탄 = 차에 실린 탄 + 운전자 탄약
function vehAmmo(v, drv) { const W = VEH_WPN[VEHICLES[v.type].wpn]; return (v.load == null ? W.load : v.load) + (drv ? drv.inv.ammo[W.ammo] || 0 : 0); }
function vehTakeAmmo(v, drv) {
  const W = VEH_WPN[VEHICLES[v.type].wpn];
  if (v.load == null) v.load = W.load;
  if (v.load > 0) { v.load--; return true; }
  if (drv && drv.inv.ammo[W.ammo] > 0) { drv.inv.ammo[W.ammo]--; return true; }
  return false;
}
// 포탑 위치: 차 뒤쪽 짐칸 위
function vehGunPos(v, D) { const c = Math.cos(v.angle), s = Math.sin(v.angle), off = -D.len * 0.16; return { x: v.x + c * off, y: v.y + s * off }; }
function vehMslCandidate(drv, v, ax, ay) {
  let cand = null, bd = 150;
  for (const o of entities) {
    if (o === drv || !o.alive || o.state !== 'ground' || isConcealed(o) || isHiddenFrom(o, drv)) continue;
    const d = dist(o.x, o.y, ax, ay);
    if (d < bd && dist(v.x, v.y, o.x, o.y) < VEH_WPN.msl.range && hasLOS(v.x, v.y, o.x, o.y, true)) { bd = d; cand = o; }
  }
  return cand;
}
function spawnVehMissile(drv, x, y, a, target) {
  const v = drv.vehicle; if (v) { const sp = mslSpawnPt(v.x, v.y, Math.atan2(y - v.y, x - v.x), Math.max(1, dist(v.x, v.y, x, y))); x = sp.x; y = sp.y; }
  missiles.push({ x, y, a, spd: 420, target: target || null, owner: drv, life: 5.5, lost: !target, trailT: 0, z: 30, armT: 0.3, beepT: 0, hp: MSL_HP, hitT: 0 });
  Sfx.play('launch', isPlayerView(drv) ? null : x, isPlayerView(drv) ? null : y, 1, 2600);
  if (target && target === player && !game.demo) announce(Lg('차량 미사일 락온! 건물·덤불·연막으로 숨으세요', 'Vehicle missile lock! Hide in buildings, bushes or smoke'), '#ff5d5d', 2.5);
  breakCloak(drv);
}
function updateVehWeapon(v, D, drv, dt) {
  const W = VEH_WPN[D.wpn];
  if (v.load == null) v.load = W.load;
  if (v.tur == null) v.tur = v.angle;
  v.gunCd = (v.gunCd || 0) - dt; v.firing = false;
  if (!drv || !drv.alive) return;
  let aim = null, fire = false;
  if (drv === player && !game.demo) {
    if (!game.paused && !game.overlayShown && !game.fullmap && !game.drone) {
      const w = aimPoint(drv); aim = Math.atan2(w.y - v.y, w.x - v.x); fire = mouse.down;
      if (D.wpn === 'msl') {
        const c = vehAmmo(v, drv) > 0 ? vehMslCandidate(drv, v, w.x, w.y) : null;
        if (c && drv.vlock && drv.vlock.target === c) { const b = drv.vlock.t; drv.vlock.t += dt; if (b < W.lock && drv.vlock.t >= W.lock) Sfx.play('lock'); }
        else drv.vlock = c ? { target: c, t: 0 } : null;
      }
    }
  } else if (drv.ai && drv.ai.drive) {
    const dr = drv.ai.drive; aim = dr.aim; fire = !!dr.fire;
    if (D.wpn === 'msl') { const T = drv.ai.target; if (T && dr.aim != null) { if (drv.vlock && drv.vlock.target === T) drv.vlock.t += dt; else drv.vlock = { target: T, t: 0 }; } else drv.vlock = null; }
  }
  if (aim != null) { const d = angDiff(v.tur, aim), st = W.turn * dt; v.tur += clamp(d, -st, st); }
  if (D.wpn === 'msl' && fire && drv.ai && !(drv.vlock && drv.vlock.t >= W.lock)) fire = false;   // 봇은 잠근 뒤에만 발사
  if (!fire || v.gunCd > 0) return;
  if (!vehTakeAmmo(v, drv)) {
    v.gunCd = 0.6;
    if (drv === player && !game.demo) { Sfx.play('dry'); toast(Lg(`${AMMO[W.ammo].name} 탄약이 없습니다`, `Out of ${AMMO[W.ammo].name} ammo`)); }
    return;
  }
  const pv = isPlayerView(drv), p = vehGunPos(v, D);
  v.gunCd = W.rate; v.firing = true;
  if (D.wpn === 'mg') {
    const G = GUNS.vehmg, sp = Math.hypot(v.vx, v.vy), a = v.tur + (Math.random() + Math.random() - 1) * W.spread * (sp > 80 ? 1.6 : 1);
    bullets.push({ x: p.x, y: p.y, vx: Math.cos(a), vy: Math.sin(a), spd: G.speed, dmg: G.dmg, owner: drv, wid: 'vehmg', range: G.range, trav: 0, md: 30, color: AMMO['556'].color, high: false, bounces: 0 });
    Sfx.play('lmg', pv ? null : p.x, pv ? null : p.y, 0.85, 2300);
    if (pv) { shake(0.7); game.shotsFired++; } else pings.push({ x: p.x, y: p.y, t: 1.4 });
    if (inView(p.x, p.y, 60)) spawnP({ kind: 'spark', x: p.x + Math.cos(v.tur) * 30, y: p.y + Math.sin(v.tur) * 30, vx: Math.cos(v.tur) * 220, vy: Math.sin(v.tur) * 220, drag: 6, life: 0.07, size: 5, color: '#ffd27a', layer: 1 });
  } else {
    const T = drv.vlock && drv.vlock.t >= W.lock && drv.vlock.target.alive ? drv.vlock.target : null, off = D.len / 2 + 24;
    spawnVehMissile(drv, p.x + Math.cos(v.tur) * off, p.y + Math.sin(v.tur) * off, v.tur, T);
    drv.vlock = null; v.recoilT = 1;
    if (pv) shake(2.2); else pings.push({ x: p.x, y: p.y, t: 1.4 });
  }
}
// 봇: 무장 차량 운전 중 사격 계획. 이동은 aiDrive가 하고, 표적을 돌며 쏨 (기관총은 380 거리, 미사일은 700 이상)
function aiVehCombat(e, v, D, dr) {
  dr.aim = null; dr.fire = false; dr.orbit = null;
  const ai = e.ai, T = ai.target, W = VEH_WPN[D.wpn];
  if (!W || !T || !T.alive || !ai.visible || T.state !== 'ground' || vehAmmo(v, e) <= 0) return false;
  const d = dist(v.x, v.y, T.x, T.y); if (d > W.range * 0.92) return false;
  const lead = D.wpn === 'mg' ? clamp(d / GUNS.vehmg.speed, 0, 0.6) * ai.lead : 0;
  dr.aim = Math.atan2(T.y + (T.vy || 0) * lead - v.y, T.x + (T.vx || 0) * lead - v.x) + (Math.random() - 0.5) * ai.aimErr;
  dr.fire = Math.abs(angDiff(v.tur == null ? v.angle : v.tur, dr.aim)) < 0.22 && hasLOS(v.x, v.y, T.x, T.y, true);
  const R = D.wpn === 'mg' ? 380 : 760, a = Math.atan2(v.y - T.y, v.x - T.x) + (D.wpn === 'mg' ? 0.55 : 0.25) * (ai.avoidSide || 1);
  dr.orbit = { x: clamp(T.x + Math.cos(a) * R, 200, WORLD - 200), y: clamp(T.y + Math.sin(a) * R, 200, WORLD - 200) };
  return true;
}
// 봇: 가까운 무장 차량 (탄이 있고, 공격적인 봇일수록)
function aiArmedVehicle(e) {
  if (e.ai.aggro < 0.4) return null;
  let bv = null, bd = 620;
  for (const v of vehicles) {
    const D = VEHICLES[v.type];
    if (!D.wpn || v.dead || v.driver || v.hp < D.hp * 0.4 || (v.fuel != null && v.fuel < 0.1) || vehAmmo(v, e) <= 0) continue;
    const d = dist(e.x, e.y, v.x, v.y); if (d < bd) { bd = d; bv = v; }
  }
  return bv;
}
// 차량 미사일 락온 표시 (플레이어)
function drawVehLock(p) {
  const v = p.vehicle; if (!v || VEHICLES[v.type].wpn !== 'msl') return;
  const L = p.vlock;
  if (!L || !L.target.alive) { if (vehAmmo(v, p) > 0) fadeHint('vm' + vehicles.indexOf(v), Lg('조준선을 적 근처에 유지해 락온', 'Keep the crosshair near an enemy to lock'), mouse.x, mouse.y + 30, '#ffb27a'); else txt(Lg('미사일 탄약 없음', 'No missiles'), mouse.x, mouse.y + 30, 11, '#ffb27a', 'center', 800, 3); return; }
  drawMslLock(p, L.target, clamp(L.t / VEH_WPN.msl.lock, 0, 1));
}
// 포탑 그리기: 기관총은 방패 달린 총, 미사일은 2연장 발사관
function drawVehTurret(v, D, z) {
  if (!D.wpn || v.dead) return;
  const p = vehGunPos(v, D), T = P3.T, a = v.tur == null ? v.angle : v.tur;
  // 2.5D: 짐칸 바닥 위 받침대 위에 (VEH3 차체 높이 기준)
  const M = VEH3[v.type], mz = M ? M.body[1] + 12 : D.vh + 8;
  if (M && T > 1e-3) { ctx.strokeStyle = '#2a2e29'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y - (z + M.body[1]) * T); ctx.lineTo(p.x, p.y - (z + mz) * T); ctx.stroke(); }
  ctx.save(); ctx.translate(p.x, p.y - (z + mz) * T); ctx.rotate(a);
  if (D.wpn === 'mg') {
    ctx.fillStyle = '#2f342d'; circle(ctx, 0, 0, 9); ctx.fill(); ctx.strokeStyle = '#151814'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#4a5146'; ctx.fillRect(6, -10, 4, 20);   // 방패
    ctx.fillStyle = '#23272a'; ctx.fillRect(4, -2.5, 32, 5); ctx.fillStyle = '#121416'; ctx.fillRect(34, -3, 5, 6);
    if (v.firing && Math.sin(game.time * 80) > 0) { ctx.fillStyle = 'rgba(255,214,120,0.9)'; ctx.beginPath(); ctx.moveTo(39, -4); ctx.lineTo(50, 0); ctx.lineTo(39, 4); ctx.closePath(); ctx.fill(); }
  } else {
    const kick = (v.recoilT || 0) * 4, n = vehAmmo(v, v.driver);
    ctx.fillStyle = '#39443c'; rrect(ctx, -12, -13, 24, 26, 3); ctx.fill(); ctx.strokeStyle = '#1a201b'; ctx.lineWidth = 2; ctx.stroke();
    for (const sy of [-6.5, 6.5]) { ctx.fillStyle = '#4f5d52'; ctx.fillRect(-8 - kick, sy - 5, 34, 10); ctx.fillStyle = '#1b201c'; ctx.fillRect(24 - kick, sy - 4, 3, 8); }
    ctx.fillStyle = n > 0 ? '#ff8a3c' : '#333'; circle(ctx, 27 - kick, -6.5, 2.6); ctx.fill(); ctx.fillStyle = n > 1 ? '#ff8a3c' : '#333'; circle(ctx, 27 - kick, 6.5, 2.6); ctx.fill();
  }
  ctx.restore();
}
