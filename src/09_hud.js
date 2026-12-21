// ================= HUD =================
function toast(msg, color) { hud.toast = msg; hud.toastColor = color || '#ffffff'; hud.toastT = 1.9; }
function announce(msg, color, dur) {
  hud.banners.push({ msg, color: color || '#ffffff', t: dur || 3, max: dur || 3 });
  if (hud.banners.length > 3) hud.banners.shift();
}
function updateHud(dt) {
  hud.hitmark -= dt; hud.killmark -= dt; hud.toastT -= dt; hud.townT -= dt;
  hud.dmgFlash = Math.max(0, hud.dmgFlash - dt * 1.6); hud.healFx = Math.max(0, hud.healFx - dt); hud.swapFx = Math.max(0, hud.swapFx - dt * 0.8);
  for (let i = hud.indicators.length - 1; i >= 0; i--) { hud.indicators[i].t -= dt; if (hud.indicators[i].t <= 0) hud.indicators.splice(i, 1); }
  if (hud.indicators.length > 8) hud.indicators.splice(0, hud.indicators.length - 8);
  if (hud.killNotice) { hud.killNotice.t -= dt; if (hud.killNotice.t <= 0) hud.killNotice = null; }
  if (hud.intro) { const I = hud.intro; I.t -= dt; if (I.t <= 0) { I.i++; if (I.i >= I.rows.length) hud.intro = null; else { I.t = INTRO_ROW_T; Sfx.play('ui'); } } }
  // 시작 안내: 위쪽 알림이 비면 시작, 보이는 동안 다른 알림은 기다림 (빨리 감기 중에도 겹치지 않음)
  if (hud.introQ && !hud.intro && !hud.banners.length) { hud.intro = { rows: hud.introQ, i: 0, t: INTRO_ROW_T }; hud.introQ = null; Sfx.play('ui'); }
  if (hud.banners.length && !hud.intro) { hud.banners[0].t -= dt; if (hud.banners[0].t <= 0) hud.banners.shift(); }
  if (player) { if (hud.hpLag === undefined || hud.hpLag < player.hp) hud.hpLag = player.hp; else hud.hpLag += (player.hp - hud.hpLag) * Math.min(1, dt * 2.5); }
}
function txt(s, x, y, size, color, align, weight, stroke) {
  ctx.font = `${weight || 800} ${size}px ${FONT}`; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function panel(x, y, w, h, r, a) { ctx.fillStyle = `rgba(9,12,17,${a == null ? 0.7 : a})`; rrect(ctx, x, y, w, h, Math.min(r == null ? 3 : r, 4)); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.07)"; ctx.lineWidth = 1; ctx.stroke(); }
function drawImageClipped(img, sx, sy, sw, sh, dx, dy, dw, dh) {
  const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(img.width, sx + sw), y1 = Math.min(img.height, sy + sh);
  if (x1 <= x0 || y1 <= y0) return;
  const kx = dw / sw, ky = dh / sh;
  ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
}

function drawHUD() {
  const p = player, vt = viewerEntity();
  hud.hits.length = 0; hud.hover = null;
  if (typeof RP !== 'undefined' && RP.active) {
    if (!world) return;
    if (game.fullmap) { drawReplayFullMap(vt); return; }
    if (RP.hideHud) { drawToast(); return; }
    const mm = Math.round(clamp(Math.min(W, H) * 0.22, 140, 210));
    drawMinimap(W - mm - 14, 14, mm);
    const rv = vt && vt.alive ? vt : (entities.find(e => e.alive) || p);
    if (rv) {
      drawStatus(W - mm - 14, 14 + mm + 8, mm, rv);
      drawMatchInfo(W - mm - 14, 14 + mm + 66, mm);
      if (settings.miniLb && !keys.Tab) drawMiniBoard(W - mm - 14, 14 + mm + 98, mm);
      drawMatchTip();
    }
    drawKillFeed();
    drawBanners();
    if (vt && vt.alive) {
      drawDmgIndicators(vt);
      if (vt.state === 'ground') {
        drawWeaponPanel(vt); drawInventory(vt);
      }
      ctx.save(); ctx.translate(0, -88);
      if (vt.state === 'ground') {
        drawHpBar(vt); drawActionBar(vt); drawVehicleDash(vt);
      } else if (vt.state === 'air') {
        drawAltimeter(vt);
      }
      drawToast();
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(0, -88); drawToast(); ctx.restore();
    }
    if (typeof drawReplayControlsHud === 'function' && !RP.hideHud && !game.fullmap && !RP.menuOpen) drawReplayControlsHud();
    drawFlashFx();
    return;
  }
  if (!p || !world) return;
  if (game.fullmap) { drawFullMap(vt); return; }
  const mm = Math.round(clamp(Math.min(W, H) * 0.22, 140, 210));
  drawMarkers(vt);
  drawTrackMarkers(vt); drawSiloMarkers(vt); drawStrikeCountdowns();
  drawMinimap(W - mm - 14, 14, mm);
  const sp = !p.alive && game.spectating && game.spectate && game.spectate.alive ? game.spectate : null;
  if (game.training) { drawTrainingStatus(W - mm - 14, 14 + mm + 8, mm); drawTrainingHud(); }
  else { drawStatus(W - mm - 14, 14 + mm + 8, mm, sp || p); const ih = drawMatchInfo(W - mm - 14, 14 + mm + 66, mm); if (settings.miniLb && !keys.Tab) drawMiniBoard(W - mm - 14, 14 + mm + 74 + ih, mm); drawMatchTip(); }
  drawCheatHud();
  drawKillFeed();
  drawBanners();
  drawMatchIntro();
  if (sp) {
    // 관전 대상의 현재 UI
    if (sp.state === 'ground') { drawHpBar(sp); drawWeaponPanel(sp); drawInventory(sp); drawActionBar(sp); }
    else if (sp.state === 'air') { drawAirPrompt(sp); drawAltimeter(sp); }
    updateSpecLive();
    drawSpectateControlsHud();
  } else if (p.alive) {
    if (p.state === 'plane') drawPlanePrompt();
    else if (p.state === 'air') { drawAirPrompt(p); drawAltimeter(p); }
    else if (game.drone) { drawDroneHud(); drawHpBar(p); }
    else if (game.siloCam) { drawSiloCamHud(p, game.siloCam); drawHpBar(p); drawDmgIndicators(p); }
    else if (game.ulCam && p.uplink) { drawUplinkHud(p, p.uplink); drawHpBar(p); drawDmgIndicators(p); hud.warnY = 70; drawMissileWarning(p); drawBallisticWarning(p); drawLockWarning(p); }
    else {
      hud.collect = !game.paused && !game.overlayShown;
      drawDmgIndicators(p);
      hud.warnY = 64;
      drawMissileWarning(p);
      drawBallisticWarning(p);
      drawLockWarning(p);
      drawLaserWarning(p);
      drawShockPrompt(p);
      drawVehBoomWarning(p);
      drawHpBar(p);
      drawWeaponPanel(p);
      drawInventory(p);
      drawActionBar(p);
      drawTrackedWarning(p, W / 2, 40);
      drawPrompt(p);
      drawVehicleDash(p);
      drawLock(p);
      drawVehLock(p);
      drawGadgetLock(p);
      drawHealing(p);
      drawGrapplePreview(p);
      hud.collect = false;
    }
    drawKillNotice();
    drawToast();
    drawTown();
    if (p.state === 'ground' && !game.drone && !game.ulCam && !game.siloCam) drawStaminaWheel(p);
    if (typeof drawQuickWheel === 'function') drawQuickWheel();
    if (!game.drone && !game.ulCam && !game.siloCam) { if (p.state === 'ground' && !(typeof WHEEL !== 'undefined' && WHEEL.open)) drawItemHover(p); drawCrosshair(p); }
  } else if (game.spectating) { updateSpecLive(); drawSpectateControlsHud(); }
  drawFlashFx();
}
// 월드 위 표시: 드론으로 발견한 적 / 현상수배 대상
function drawMarkers(vt) {
  if (game.demo) return;
  const t = game.time;
  for (const e of entities) {
    if (!e.alive || e === player || e.state !== 'ground') continue;
    const spotted = e.spottedT > t, bounty = e === game.bounty;
    if (!spotted && !bounty) continue;
    const sp = worldToScreen(e.x, e.y, viewHeight(e) + LEG_H + PR + 14);
    if (sp.x < -40 || sp.y < -40 || sp.x > W + 40 || sp.y > H + 40) continue;
    const bob = Math.sin(t * 5 + e.id) * 3;
    ctx.save(); ctx.translate(sp.x, sp.y - 18 + bob);
    ctx.fillStyle = bounty ? '#ffcf5c' : '#ff4d4d'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-7, -2); ctx.lineTo(0, -10); ctx.lineTo(7, -2); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }
}
// 나를 잠그는 중인 추적 미사일 (휴대용·미사일 차량) 중 가장 많이 찬 것
function lockOn(e) {
  let best = null;
  for (const o of entities) {
    if (o === e || !o.alive) continue;
    let p = 0;
    if (o.lock && o.lock.target === e) p = o.lock.t / 0.6;
    else if (o.vlock && o.vlock.target === e) p = o.vlock.t / VEH_WPN.msl.lock;
    if (p > 0.02 && (!best || p > best.p)) best = { by: o, p: Math.min(1, p) };
  }
  return best;
}
function drawLockWarning(p) {
  const L = lockOn(p); if (!L) { hud.lockNext = 0; return; }
  const full = L.p >= 1, blink = Math.sin(game.time * (full ? 24 : 10)) > 0;
  if (!game.paused && game.time >= (hud.lockNext || 0)) { Sfx.play(full ? 'lockwarnHi' : 'lockwarn'); hud.lockNext = game.time + (full ? 0.12 : 0.42 - L.p * 0.22); }
  const w = 300, x = W / 2 - w / 2, h = 48, y = hudWarnSlot(h);
  panel(x, y, w, h, 4, 0.85);
  ctx.fillStyle = full ? (blink ? '#ff3b3b' : '#8a1f1f') : '#ff9f43'; ctx.fillRect(x, y, 3, h);
  drawIcon('missile', x + 14, y + 12, 22, full ? (blink ? '#ff5d5d' : '#ff9f9f') : '#ffb36b', 2.2);
  txt(full ? Lg('미사일 락온됨', 'MISSILE LOCKED') : Lg('미사일 락온 중', 'MISSILE LOCKING'), x + 46, y + 16, 13, full ? '#ff8d8d' : '#ffc58a', 'left', 900);
  txt(Lg(`${L.by.name} — 시야를 끊으세요`, `${L.by.name} — break line of sight`), x + 46, y + 33, 10.5, 'rgba(255,255,255,0.65)', 'left', 600);
  // 잠금 진행 막대
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 46, y + h - 7, w - 60, 3);
  ctx.fillStyle = full ? '#ff4d4d' : '#ff9f43'; ctx.fillRect(x + 46, y + h - 7, (w - 60) * L.p, 3);
  // 조준하는 쪽 방향 표시
  const sp = worldToScreen(p.x, p.y, LEG_H), a = Math.atan2(L.by.y - p.y, L.by.x - p.x);
  ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(a);
  ctx.strokeStyle = full ? (blink ? 'rgba(255,70,70,0.95)' : 'rgba(255,70,70,0.45)') : 'rgba(255,170,90,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 70, -0.32, 0.32); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(86, 0); ctx.lineTo(74, -7); ctx.lineTo(74, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// 영혼 교환기 잠금 · 자동 조준 대상 표시
function lockBrackets(sp, s, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(sp.x + sx * s, sp.y + sy * (s - 9)); ctx.lineTo(sp.x + sx * s, sp.y + sy * s); ctx.lineTo(sp.x + sx * (s - 9), sp.y + sy * s); ctx.stroke(); }
}
function drawGadgetLock(p) {
  if (aimbotOn(p)) {
    const left = p.aimT - game.time, T = p.aimLock;
    txt(Lg(`자동 조준 ${left.toFixed(1)}초`, `Auto-aim ${left.toFixed(1)}s`), mouse.x, mouse.y + 30, 11, '#ff7a7a', 'center', 900, 3);
    if (T && T.alive) { const sp = worldToScreen(T.x, T.y, viewHeight(T) + LEG_H); lockBrackets(sp, 24, '#ff5a5a', 3); ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.moveTo(sp.x, sp.y - 34); ctx.lineTo(sp.x - 5, sp.y - 42); ctx.lineTo(sp.x + 5, sp.y - 42); ctx.closePath(); ctx.fill(); }
    else fadeHint('aim' + Math.round(p.aimT * 10), Lg('적 근처를 가리키세요', 'Point near an enemy'), mouse.x, mouse.y + 44, 'rgba(255,255,255,0.75)');
  }
  if (p.swapAim && !(p.gLock && p.gLock.target.alive)) txt(Lg('영혼 교환: 대상에 커서를 두세요 · E 취소', 'Soul Swap: hover a target · E to cancel'), mouse.x, mouse.y + 30, 11, '#d7b3ff', 'center', 800, 3);
  const L = p.gLock;
  if (L && L.target.alive) {
    const sp = worldToScreen(L.target.x, L.target.y, viewHeight(L.target) + LEG_H), k = clamp(L.t / SWAP_LOCK, 0, 1), ok = k >= 1;
    lockBrackets(sp, lerp(40, 24, k), ok ? '#c27dff' : 'rgba(194,125,255,0.55)', ok ? 3 : 2);
    if (ok) txt(Lg('LMB — 영혼 교환 · E 취소', 'LMB — swap souls · E cancel'), sp.x, sp.y + 40, 11.5, '#d7b3ff', 'center', 900, 3);
  }
}

// ---------- 미니맵 / 전체 지도 ----------
function drawMinimap(x, y, S) {
  const vt = viewerEntity(), ulC = game.ulCam && player && player.uplink ? game.ulCam : null, span = ulC ? Math.max(UPLINK.view * 1.45, 2100) : vt && vt.vehicle ? 2800 : 2100, k = S / span;
  const cx = ulC ? ulC.x : game.drone ? game.drone.x : !vt ? cam.x : (vt.state === 'plane' && plane) ? plane.x : vt.x;
  const cy = ulC ? ulC.y : game.drone ? game.drone.y : !vt ? cam.y : (vt.state === 'plane' && plane) ? plane.y : vt.y;
  const toS = (wx, wy) => [x + (wx - cx + span / 2) * k, y + (wy - cy + span / 2) * k];
  ctx.save();
  rrect(ctx, x, y, S, S, 4); ctx.fillStyle = '#1d5c88'; ctx.fill(); ctx.clip();
  drawImageClipped(world.mapCanvas, (cx - span / 2) / MAPS, (cy - span / 2) / MAPS, span / MAPS, span / MAPS, x, y, S, S);
  const Z = zone, [zx, zy] = toS(Z.x, Z.y);
  ctx.beginPath(); ctx.rect(x, y, S, S); ctx.arc(zx, zy, Math.max(0, Z.r * k), 0, TAU, true);
  ctx.fillStyle = 'rgba(160,30,85,0.38)'; ctx.fill();
  ctx.strokeStyle = '#ff7aa8'; ctx.lineWidth = 2; circle(ctx, zx, zy, Math.max(0, Z.r * k)); ctx.stroke();
  if (Z.state !== 'done') { const [nx, ny] = toS(Z.nx, Z.ny); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); circle(ctx, nx, ny, Z.nr * k); ctx.stroke(); ctx.setLineDash([]); }
  if (redzone) { const [rx, ry] = toS(redzone.x, redzone.y); ctx.fillStyle = 'rgba(255,50,50,0.35)'; circle(ctx, rx, ry, redzone.r * k); ctx.fill(); }
  for (const pg of pings) { const [px, py] = toS(pg.x, pg.y); ctx.fillStyle = `rgba(255,90,90,${clamp(pg.t, 0, 1) * 0.8})`; circle(ctx, px, py, 3 + (1.4 - pg.t) * 3); ctx.fill(); }
  for (const v of vehicles) { if (v.dead) continue; const [vx, vy] = toS(v.x, v.y); ctx.fillStyle = '#d7dde5'; ctx.fillRect(vx - 2.5, vy - 2.5, 5, 5); }
  for (const d of drops) { if (d.opened) continue; const [dx, dy] = toS(d.x, d.y); drawDropMarker(dx, dy, 7); }
  drawEventMarkers(toS, k, 1);
  if (plane) {
    const [ax, ay] = toS(plane.x0 + plane.dx * plane.len * plane.tIn, plane.y0 + plane.dy * plane.len * plane.tIn), [bx, by] = toS(plane.x0 + plane.dx * plane.len * plane.tOut, plane.y0 + plane.dy * plane.len * plane.tOut);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
  }
  if (game.drone) { const [dx, dy] = toS(game.drone.x, game.drone.y); ctx.strokeStyle = 'rgba(159,231,255,0.6)'; ctx.lineWidth = 1.5; circle(ctx, dx, dy, 1000 * k); ctx.stroke(); }
  if (ulC) {
    const [ux, uy] = toS(ulC.x, ulC.y), uv = uplinkViewSize(), uw = uv.w * k, uh = uv.h * k;
    ctx.strokeStyle = 'rgba(201,133,255,0.72)'; ctx.lineWidth = 1.5; ctx.strokeRect(ux - uw / 2, uy - uh / 2, uw, uh);
  }
  if (vt) {
    const [px, py] = toS(vt.state === 'plane' && plane ? plane.x : vt.x, vt.state === 'plane' && plane ? plane.y : vt.y);
    drawArrow(px, py, vt.angle, 7, vt === player ? '#4cc9f0' : '#ffcf5c');
  }
  if (typeof RP !== 'undefined' && RP.active && RP.xray) {
    const pid = RP.data.meta.playerId;
    for (const e of entities) {
      if (!e.alive || e === vt || e.state === 'plane') continue;
      const [ex, ey] = toS(e.x, e.y);
      ctx.fillStyle = e.id === pid ? '#f2b632' : '#ffffff';
      circle(ctx, ex, ey, 2.5); ctx.fill();
    }
  }
  ctx.restore();
  const rx = ulC ? ulC.x : game.drone ? game.drone.x : vt ? vt.x : cam.x, ry = ulC ? ulC.y : game.drone ? game.drone.y : vt ? vt.y : cam.y;
  const R = regionAt(clamp(rx, 0, WORLD - 1), clamp(ry, 0, WORLD - 1));
  if (R) { ctx.font = `800 11px ${FONT}`; const tw = ctx.measureText(R.name).width + 16; panel(x + 6, y + S - 24, tw, 18, 9, 0.6); txt(R.name, x + 14, y + S - 14.5, 11, '#ffffff', 'left', 800); }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; rrect(ctx, x, y, S, S, 4); ctx.stroke();
}
// 미니맵/지도 공용: 현상수배 · 발견된 적 · 기구 · 레이저 · 감시탑
function drawEventMarkers(toS, k, big) {
  for (const t of world.towers) { const [tx, ty] = toS(t.x, t.y); ctx.fillStyle = t.occupant && t.occupant.alive && t.occupant.elev === t ? '#ff9f6b' : 'rgba(139,98,57,0.95)'; ctx.fillRect(tx - 3 * big, ty - 3 * big, 6 * big, 6 * big); }
  for (const B of balloons) { const [bx, by] = toS(B.x, B.y); ctx.fillStyle = '#e74c3c'; circle(ctx, bx, by, 5 * big); ctx.fill(); ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2; ctx.stroke(); }
  for (const L of allLasers()) { if (L.dead) continue; const [lx, ly] = toS(L.x, L.y), a = 0.6 + 0.4 * Math.sin(game.time * 10); ctx.strokeStyle = L.manual ? `rgba(201,133,255,${a})` : `rgba(125,249,255,${a})`; ctx.lineWidth = 2.5; circle(ctx, lx, ly, Math.max(4, L.r * k)); ctx.stroke(); }
  drawOrdMarkers(toS, k, big);
  drawSiloMapLayer(toS, k, big);
  drawUplinkMapLayer(toS, k, big);
  drawCheatMarkers(toS, big);
  for (const S of shocks) { const [sx, sy] = toS(S.x, S.y); ctx.strokeStyle = `rgba(255,70,60,${S.t < 0 ? 0.5 + 0.4 * Math.sin(game.time * 10) : 0.3 + 0.6 * shockPower(S.r)})`; ctx.lineWidth = 2; circle(ctx, sx, sy, Math.max(3, S.r * k)); ctx.stroke(); }
  if (game.meteorShower) for (const m of meteors) { const [mx, my] = toS(m.x, m.y); ctx.fillStyle = 'rgba(255,138,60,0.7)'; circle(ctx, mx, my, Math.max(2, m.r * k)); ctx.fill(); }
  if (!game.demo) for (const e of entities) {
    if (!e.alive || e === player) continue;
    const b = e === game.bounty, sp = e.spottedT > game.time;
    if (!b && !sp) continue;
    const [ex, ey] = toS(e.x, e.y);
    ctx.fillStyle = b ? '#ffcf5c' : '#ff4d4d'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ex, ey - 6 * big); ctx.lineTo(ex + 5 * big, ey); ctx.lineTo(ex, ey + 6 * big); ctx.lineTo(ex - 5 * big, ey); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function drawArrow(x, y, a, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = col; ctx.strokeStyle = '#0b0f15'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(s * 1.3, 0); ctx.lineTo(-s, -s * 0.9); ctx.lineTo(-s * 0.45, 0); ctx.lineTo(-s, s * 0.9); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
}
function drawDropMarker(x, y, s) {
  const p = 0.6 + 0.4 * Math.sin(game.time * 6);
  ctx.fillStyle = `rgba(255,207,92,${p})`; ctx.strokeStyle = '#1b1407'; ctx.lineWidth = 2;
  ctx.fillRect(x - s, y - s, s * 2, s * 2); ctx.strokeRect(x - s, y - s, s * 2, s * 2);
  ctx.fillStyle = '#1b1407'; ctx.fillRect(x - s, y - 1, s * 2, 2); ctx.fillRect(x - 1, y - s, 2, s * 2);
}
function drawFullMap(vt) {
  ctx.fillStyle = 'rgba(5,8,12,0.78)'; ctx.fillRect(0, 0, W, H);
  const MR = siloMapRect(), S = MR.S, x = MR.x, y = MR.y, k = MR.k;   // 아래 범례 자리
  const toS = (wx, wy) => [x + wx * k, y + wy * k];
  ctx.save(); rrect(ctx, x, y, S, S, 4); ctx.fillStyle = '#1d5c88'; ctx.fill(); ctx.clip();
  ctx.drawImage(world.mapCanvas, x, y, S, S);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) { const g = i * WORLD / 8 * k; ctx.beginPath(); ctx.moveTo(x + g, y); ctx.lineTo(x + g, y + S); ctx.moveTo(x, y + g); ctx.lineTo(x + S, y + g); ctx.stroke(); }
  for (let i = 0; i < 8; i++) { txt('ABCDEFGH'[i], x + (i + 0.5) * S / 8, y + 12, 11, 'rgba(255,255,255,0.5)', 'center', 800); txt(String(i + 1), x + 9, y + (i + 0.5) * S / 8, 11, 'rgba(255,255,255,0.5)', 'center', 800); }
  if (game.training) drawTrainingMap(toS, k);
  else for (const R of world.regions) { const [tx, ty] = toS(R.cx, R.cy); txt(R.name, tx, ty - 8, clamp(S / 44, 12, 18), '#ffffff', 'center', 900, 4); txt(BIOMES[R.biome].name, tx, ty + 10, clamp(S / 70, 9, 12), 'rgba(255,255,255,0.7)', 'center', 800, 3); }
  const Z = zone, [zx, zy] = toS(Z.x, Z.y);
  ctx.beginPath(); ctx.rect(x, y, S, S); ctx.arc(zx, zy, Math.max(0, Z.r * k), 0, TAU, true); ctx.fillStyle = 'rgba(160,30,85,0.4)'; ctx.fill();
  ctx.strokeStyle = '#ff7aa8'; ctx.lineWidth = 2.5; circle(ctx, zx, zy, Math.max(0, Z.r * k)); ctx.stroke();
  if (Z.state !== 'done') { const [nx, ny] = toS(Z.nx, Z.ny); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); circle(ctx, nx, ny, Z.nr * k); ctx.stroke(); ctx.setLineDash([]); }
  if (redzone) { const [rx, ry] = toS(redzone.x, redzone.y); ctx.fillStyle = 'rgba(255,50,50,0.4)'; circle(ctx, rx, ry, redzone.r * k); ctx.fill(); }
  for (const v of vehicles) { if (v.dead) continue; const [vx, vy] = toS(v.x, v.y); ctx.fillStyle = '#d7dde5'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.fillRect(vx - 3, vy - 3, 6, 6); ctx.strokeRect(vx - 3, vy - 3, 6, 6); }
  for (const d of drops) { if (d.opened) continue; const [dx, dy] = toS(d.x, d.y); drawDropMarker(dx, dy, 8); }
  for (const p of world.pads) { const [px, py] = toS(p.x, p.y); ctx.fillStyle = '#4ff3ff'; circle(ctx, px, py, 3.5); ctx.fill(); }
  drawMinefieldMap(toS, k);
  drawEventMarkers(toS, k, 1.3);
  for (const p of planes) { const [px, py] = toS(p.x, p.y); drawArrow(px, py, Math.atan2(p.dy, p.dx), 8, '#e0e6ee'); }
  if (plane) {
    const [ax, ay] = toS(plane.x0 + plane.dx * plane.len * plane.tIn, plane.y0 + plane.dy * plane.len * plane.tIn), [bx, by] = toS(plane.x0 + plane.dx * plane.len * plane.tOut, plane.y0 + plane.dy * plane.len * plane.tOut);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    const [px, py] = toS(plane.x, plane.y); drawArrow(px, py, Math.atan2(plane.dy, plane.dx), 11, '#ffffff');
  }
  if (vt && (vt.alive || vt === player)) { const [px, py] = toS(vt.x, vt.y); drawArrow(px, py, vt.angle, 9, vt === player ? '#4cc9f0' : '#ffcf5c'); }
  drawSiloTargeting();
  drawUplinkTargeting(toS, k);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; rrect(ctx, x, y, S, S, 4); ctx.stroke();
  txt(Lg('전체 지도', 'Full Map'), W / 2, y - 18, 18, '#ffffff', 'center', 900, 4);
  drawMapLegend(W / 2, y + S + 18, S);
}
// 지도 아래 범례: 지도에 실제로 그리는 기호를 그대로 그려서 설명 (이번 판에 없는 것은 뺌)
function drawMapLegend(cx, cy, maxW) {
  const dia = (x, y, r, col) => { ctx.fillStyle = col; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.85, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.85, y); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  const sq = (x, y, r, col) => { ctx.fillStyle = col; ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.strokeRect(x - r, y - r, r * 2, r * 2); };
  const items = [
    [(x, y) => drawArrow(x, y, -Math.PI / 2, 6, '#4cc9f0'), Lg('나', 'You')],
    [(x, y) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); circle(ctx, x, y, 6); ctx.stroke(); ctx.setLineDash([]); }, Lg('다음 안전 구역', 'Next safe zone')],
    [(x, y) => sq(x, y, 4, 'rgba(139,98,57,0.95)'), Lg('감시탑', 'Tower')],
    [(x, y) => sq(x, y, 3, '#d7dde5'), Lg('차량', 'Vehicle')],
    [(x, y) => { ctx.fillStyle = '#4ff3ff'; circle(ctx, x, y, 4); ctx.fill(); }, Lg('점프대', 'Jump pad')],
    [(x, y) => drawDropMarker(x, y, 5), Lg('보급', 'Airdrop')],
    [(x, y) => dia(x, y, 6, '#ffcf5c'), Lg('현상금', 'Bounty')],
    [(x, y) => dia(x, y, 6, '#ff4d4d'), Lg('발견한 적', 'Spotted')],
  ];
  if (world.silos.length) items.push([(x, y) => { sq(x, y, 5, '#d9a514'); ctx.fillStyle = '#111'; circle(ctx, x, y, 2.3); ctx.fill(); }, Lg('미사일 사일로', 'Missile silo')]);
  if (world.uplinks && world.uplinks.length) items.push([(x, y) => { dia(x, y, 6, UL_COL); ctx.fillStyle = '#111'; circle(ctx, x, y, 1.8); ctx.fill(); }, Lg('레이저 관제소', 'Laser uplink')]);
  ctx.font = `700 12px ${FONT}`;
  const ws = items.map(it => 16 + ctx.measureText(it[1]).width), gap = 16, close = Lg('M · ESC 닫기', 'M · ESC to close');
  const rows = [[]]; let rw = 0;
  for (let i = 0; i < items.length; i++) { if (rw + ws[i] > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push(i); rw += ws[i] + gap; }
  rows.forEach((row, ri) => {
    const tw = row.reduce((t, i) => t + ws[i], 0) + gap * (row.length - 1); let x = cx - tw / 2; const y = cy + ri * 20;
    for (const i of row) { items[i][0](x + 6, y); txt(items[i][1], x + 16, y + 1, 12, 'rgba(255,255,255,0.75)', 'left', 700); x += ws[i] + gap; }
  });
  txt(close, cx, cy + rows.length * 20 + 2, 11, 'rgba(255,255,255,0.45)', 'center', 700);
}

// ---------- 상태 / 알림 ----------
function drawMatchInfo(x, y, w) {
  const M = game.match; if (!M) return;
  const icons = [M.special || 'normal', ...M.muts];
  // 아이콘이 많으면 맵 코드를 숨기고, 그래도 넘치면 두 줄로
  ctx.font = `800 10.5px ${FONT}`;
  const clock = (MUT.daycycle || MUT.weather) && typeof weatherClockStr === 'function' ? weatherClockStr() : '';   // 시간 흐름·날씨: 맵 코드 자리에 시계
  const codeW = ctx.measureText(clock || M.code).width + 14, room = w - 14, fitsWithCode = icons.length * 20 <= room - codeW;
  const perRow = Math.max(1, Math.floor((room + 4) / 20)), rows = fitsWithCode ? 1 : Math.ceil(icons.length / perRow), h = 6 + rows * 20 - 2;
  panel(x, y, w, h, 8, 0.45);
  let tip = null;
  for (let i = 0; i < icons.length; i++) {
    const id = icons[i], ix = x + 7 + (i % perRow) * 20, iy = y + 3 + Math.floor(i / perRow) * 20;
    if (!drawIcon(id, ix, iy + 1, 16, i === 0 ? '#ffcf5c' : '#c9b3ff', 2.2)) txt(id.slice(0, 2), ix + 8, iy + 9.5, 10, '#fff', 'center', 800);
    if (mouse.x >= ix - 2 && mouse.x < ix + 18 && mouse.y >= iy - 1 && mouse.y < iy + 19) { const m = i ? MUTATORS.find(q => q.id === id) : null; tip = { t: i ? (m ? mutName(m) : id) : terrainName(id), x: ix + 8, y: iy - 3 }; }
  }
  if (fitsWithCode) txt(clock || M.code, x + w - 8, y + 12.5, 10.5, clock ? '#9fe7ff' : 'rgba(255,255,255,0.55)', 'right', 800);
  hud.matchTip = tip;
  return h;
}
// 호버: 이름만 짧게 (아이콘 아래, 미니 순위표 위에 겹쳐 그림)
function drawMatchTip() {
  const tip = hud.matchTip; hud.matchTip = null;
  if (tip) { const y = tip.y;
    ctx.font = '800 11px ' + FONT; const tw = ctx.measureText(tip.t).width + 14, tx = clamp(tip.x - tw / 2, 4, W - tw - 4);
    ctx.fillStyle = 'rgba(10,14,20,0.92)'; ctx.fillRect(tx, y + 27, tw, 20); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(tx + 0.5, y + 27.5, tw - 1, 19);
    txt(tip.t, tx + tw / 2, y + 37.5, 11, '#ffffff', 'center', 800);
  }
}
function drawStatus(x, y, w, who) {
  who = who || player;
  panel(x, y, w, 52, 10, 0.6);
  const alive = countAlive();
  txt(Lg('생존', 'ALIVE'), x + 12, y + 16, 11, '#8b95a7', 'left', 800);
  txt(String(alive), x + 12, y + 35, 20, '#ffffff', 'left', 900);
  txt(Lg('처치', 'KILLS'), x + w * 0.38, y + 16, 11, '#8b95a7', 'left', 800);
  txt(String(who.kills), x + w * 0.38, y + 35, 20, '#ffcf5c', 'left', 900);
  const Z = zone;
  let label, val, col = '#9fe7ff';
  if (Z.state === 'wait') { label = Lg('축소까지', 'SHRINK IN'); val = fmtTime(Z.t); if (Z.t < 11) col = '#ffcf5c'; }
  else if (Z.state === 'shrink') { label = Lg('축소 중', 'SHRINKING'); val = fmtTime(Z.t); col = '#ff7aa8'; }
  else { label = Lg('최종', 'FINAL'); val = '—'; col = '#ff7aa8'; }
  txt(label, x + w - 12, y + 16, 11, '#8b95a7', 'right', 800);
  txt(val, x + w - 12, y + 35, 18, col, 'right', 900);
}
function drawKillFeed() {
  let y = 16;
  for (const k of killFeed) {
    const a = clamp(k.t, 0, 1);
    ctx.globalAlpha = a;
    const parts = k.msl ? [[k.k, k.kp ? '#ffcf5c' : '#ffffff'], [Lg(' ▸ 탄도 미사일 ▸ ', ' ▸ ballistic ▸ '), '#ff9f3c'], [k.v, k.vp ? '#ffcf5c' : '#ffffff']] : k.swap ? [[k.k, k.kp ? '#ffcf5c' : '#ffffff'], [Lg(' ⇄ 영혼 교환 ⇄ ', ' ⇄ soul swap ⇄ '), '#d3a6ff'], [k.v, '#ffffff']] : k.k ? [[k.k, k.kp ? '#ffcf5c' : '#ffffff'], [' ▸ ' + k.w + ' ▸ ', '#ff8d8d'], [k.v, k.vp ? '#ffcf5c' : '#ffffff']]
      : [[k.v, k.vp ? '#ffcf5c' : '#ffffff'], [k.zone ? Lg('  · 자기장에 쓰러짐', '  · lost to the zone') : '  · ' + k.w + Lg('(으)로 사망', ' killed them'), '#c79cff']];
    ctx.font = `800 13px ${FONT}`;
    let tw = 0; for (const p of parts) tw += ctx.measureText(p[0]).width;
    panel(12, y, tw + 20, 24, 7, (k.kp || k.vp) ? 0.75 : 0.5);
    if (k.kp || k.vp) { ctx.fillStyle = k.vp ? '#ff4d6d' : '#ffcf5c'; ctx.fillRect(12, y + 5, 3, 14); }
    let x = 22;
    for (const p of parts) { txt(p[0], x, y + 12.5, 13, p[1], 'left', 800); x += ctx.measureText(p[0]).width; }
    y += 28;
  }
  ctx.globalAlpha = 1;
}
// 경기 시작 안내: 지형 → 뮤테이터를 하나씩, 맨 위 (비행기 안내 자리). 왼쪽 색 띠와 이름표로 일반 알림과 구분
const INTRO_ROW_T = 2.4;
function drawMatchIntro() {
  const I = hud.intro; if (!I || game.fullmap) return;
  const r = I.rows[I.i]; if (!r) return;
  const el = INTRO_ROW_T - I.t, a = clamp(Math.min(el * 5, I.t * 2.5), 0, 1);
  const col = r.kind === 'terrain' ? '#ffcf5c' : '#c9b3ff';
  const tag = r.kind === 'terrain' ? Lg('지형', 'TERRAIN') : Lg('뮤테이터', 'MUTATOR');
  const nS = clamp(W / 42, 20, 30), dS = clamp(W / 90, 13, 16), tS = clamp(W / 80, 14, 17), isz = Math.round(nS * 1.25);
  ctx.save();
  ctx.font = `900 ${tS}px ${FONT}`; const tw = ctx.measureText(tag).width + 18;
  ctx.font = `900 ${nS}px ${FONT}`; const nw = ctx.measureText(r.name).width;
  ctx.font = `700 ${dS}px ${FONT}`; let d = r.desc ? r.desc.charAt(0).toUpperCase() + r.desc.slice(1) : '';
  const maxD = Math.min(W - 80, 720);
  while (d.length > 4 && ctx.measureText(d).width > maxD) d = d.slice(0, -2);
  if (d.length < (r.desc || '').length) d = d.replace(/.$/, '…');
  const dw = ctx.measureText(d).width;
  const top = 22 + tw + 12 + isz + 12 + nw + 24, w = Math.round(Math.max(top, dw + 44)), h = Math.round(nS + dS + 34);
  const x = Math.round(W / 2 - w / 2), y = Math.round((game.spectating ? 130 : 46) + (1 - Math.min(1, el * 6)) * -10);
  ctx.globalAlpha = a;
  panel(x, y, w, h, 4, 0.82);
  ctx.fillStyle = col; ctx.fillRect(x, y, 4, h);
  const ry = y + 10 + nS / 2;
  ctx.strokeStyle = col; ctx.lineWidth = 1.5; rrect(ctx, x + 22.5, ry - tS * 0.95, tw, tS * 1.9, 3); ctx.stroke();
  txt(tag, x + 22 + tw / 2 + 0.5, ry + 0.5, tS, col, 'center', 900);
  const ix = x + 22 + tw + 12;
  if (ICONS[r.icon]) drawIcon(r.icon, ix, ry - isz / 2, isz, col, 2.2);
  txt(r.name, ix + isz + 12, ry + 1, nS, '#ffffff', 'left', 900);
  txt(d, W / 2, y + h - 10 - dS / 2, dS, '#c3ccd8', 'center', 700);
  ctx.restore();
}
function drawBanners() {
  const b = hud.banners[0]; if (!b || hud.intro) return;
  const t = b.max - b.t, a = Math.min(1, t * 4, b.t * 2);
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.font = `900 ${clamp(W / 50, 15, 22)}px ${FONT}`;
  const w = ctx.measureText(b.msg).width + 44, y = (game.spectating ? 150 : 70) + (1 - Math.min(1, t * 5)) * -10;
  panel(W / 2 - w / 2, y - 21, w, 42, 21, 0.72);
  ctx.strokeStyle = b.color; ctx.globalAlpha *= 0.6; ctx.lineWidth = 1.5; rrect(ctx, W / 2 - w / 2, y - 21, w, 42, 4); ctx.stroke();
  ctx.globalAlpha = clamp(a, 0, 1);
  txt(b.msg, W / 2, y + 1, clamp(W / 50, 15, 22), b.color, 'center', 900);
  ctx.globalAlpha = 1;
}
// 회복 아이템 사용 중: 고정 폭 패널(숫자 변동 시 가로폭 흔들림 없음)
function drawHealing(p) {
  const h = p.heal; if (!h || !HEALS[h.type]) return;
  const H0 = HEALS[h.type], left = Math.max(0, h.total - h.t), frac = clamp(h.t / h.total, 0, 1);
  const w = 236, hgt = 36, x = Math.round(W / 2 - w / 2), y = Math.min(Math.round(H / 2 + 84), H - 186);
  const acc = H0.boost ? '#ffcf5c' : '#7dff8a', label = Lg(`${H0.name} 사용 중`, `Using ${H0.name}`);
  panel(x, y, w, hgt, 4, 0.82);
  ctx.fillStyle = acc; ctx.fillRect(x, y, 3, hgt);
  ctx.strokeStyle = H0.boost ? 'rgba(255,207,92,0.32)' : 'rgba(125,255,138,0.32)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, hgt - 1);
  ctx.fillStyle = H0.boost ? 'rgba(255,207,92,0.16)' : 'rgba(125,255,138,0.16)';
  ctx.fillRect(x + 3, y + 1, (w - 4) * frac, hgt - 5);
  ctx.fillStyle = acc; ctx.fillRect(x + 3, y + hgt - 3, (w - 4) * frac, 2);
  ctx.drawImage(getIcon({ kind: 'heal', id: h.type }), x + 11, y + 8, 18, 18);
  txt(label, x + 36, y + 17, 13, '#e8f5ec', 'left', 800);
  ctx.save(); ctx.font = `900 13px ${FONT}`; if ('fontVariantNumeric' in ctx) ctx.fontVariantNumeric = 'tabular-nums';
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = acc; ctx.fillText(left.toFixed(1) + 's', x + w - 12, y + 17);
  ctx.restore();
  txt(Lg('X 취소', 'X cancel'), W / 2, y + hgt + 12, 10.5, 'rgba(255,255,255,0.58)', 'center', 700, 3);
}
function drawToast() {
  if (hud.toastT <= 0) return;
  ctx.globalAlpha = clamp(hud.toastT * 2, 0, 1);
  txt(hud.toast, W / 2, H - 190, 15, hud.toastColor || '#fff', 'center', 800, 4);
  ctx.globalAlpha = 1;
}
function drawTown() {
  if (hud.townT <= 0) return;
  const a = clamp(Math.min(hud.townT, 3.2 - hud.townT) * 1.5, 0, 1);
  ctx.globalAlpha = a;
  const ty = Math.max(H * 0.2, hud.intro ? (game.spectating ? 130 : 46) + 112 : 0);   // 시작 안내와 안 겹치게
  txt(hud.town, W / 2, ty, clamp(W / 28, 22, 40), '#ffffff', 'center', 900, 6);
  txt(hud.townSub || Lg('— 지역 진입 —', '— entering —'), W / 2, ty + 30, 13, 'rgba(255,255,255,0.75)', 'center', 700, 3);
  ctx.globalAlpha = 1;
}
function drawKillNotice() {
  const k = hud.killNotice; if (!k) return;
  const t = 2.6 - k.t, sc = t < 0.15 ? 1 + (0.15 - t) * 3 : 1, a = clamp(k.t * 2, 0, 1);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H * 0.3); ctx.scale(sc, sc);
  if (k.streak >= 2) txt(['', '', Lg('더블 킬!', 'DOUBLE KILL!'), Lg('트리플 킬!', 'TRIPLE KILL!'), Lg('쿼드라 킬!', 'QUADRA KILL!')][Math.min(4, k.streak)] || Lg('멀티 킬!', 'MULTI KILL!'), 0, -30, 26, '#ff9f1c', 'center', 900, 5);
  txt(Lg('처치  ', 'Eliminated  ') + k.name, 0, 4, 20, '#ffffff', 'center', 900, 5);
  txt(Lg(`${k.w} · ${k.count}킬`, `${k.w} · ${k.count} kills`), 0, 28, 13, '#ffcf5c', 'center', 800, 3);
  ctx.restore();
}
function drawDmgIndicators(p) {
  const sp = worldToScreen(p.x, p.y, viewHeight(p) + LEG_H), cx = sp.x, cy = sp.y;
  for (const ind of hud.indicators) {
    const a = Math.atan2(ind.y - p.y, ind.x - p.x), al = clamp(ind.t / 1.4, 0, 1);
    ctx.strokeStyle = `rgba(255,50,50,${al * 0.85})`; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, 78, a - 0.28, a + 0.28); ctx.stroke();
  }
}

// ---------- 하단 UI ----------
function drawHpBar(p) {
  const w = Math.round(clamp(W * 0.32, 240, 380)), h = 24, x = Math.round(W / 2 - w / 2), y = H - 42;
  panel(x - 6, y - 18, w + 12, h + 24, 10, 0.58);
  const segW = (w - 9) / 4;
  for (let i = 0; i < 4; i++) {
    const f = clamp((p.boost - i * 25) / 25, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + i * (segW + 3), y - 11, segW, 6);
    if (f > 0) { ctx.fillStyle = i < 2 ? '#ff9f1c' : '#ffcf5c'; ctx.fillRect(x + i * (segW + 3), y - 11, segW * f, 6); }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(ctx, x, y, w, h, 4); ctx.fill();
  const lag = clamp((hud.hpLag || p.hp) / 100, 0, 1), hk = clamp(p.hp / 100, 0, 1);
  if (lag > hk) { ctx.fillStyle = 'rgba(255,90,90,0.75)'; rrect(ctx, x, y, w * lag, h, 4); ctx.fill(); }
  const col = p.hp > 50 ? '#eef3f8' : p.hp > 25 ? '#ffb547' : (Math.sin(game.time * 10) > 0 ? '#ff4d6d' : '#ff7088');
  if (hk > 0) { ctx.fillStyle = col; rrect(ctx, x, y, Math.max(8, w * hk), h, 4); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 4, y + 3, Math.max(0, w * hk - 8), 3);
  txt(String(Math.ceil(p.hp)), W / 2, y + h / 2 + 1, 15, '#ffffff', 'center', 900, 4);
  // 장비
  let gx = x - 14;
  for (const k of ['pack', 'vest', 'helmet', 'nvg']) {
    const lv = p.inv[k]; if (!lv) continue;
    gx -= 40; panel(gx, y - 14, 36, 36, 8, 0.6);
    ctx.drawImage(getIcon({ kind: 'gear', id: k, lv }), gx + 3, y - 11, 30, 30);
    hudHit(gx, y - 14, 36, 36, { act: 'gear', drop: { kind: 'gear', id: k }, item: { kind: 'gear', id: k, lv } });
  }
}
function drawWeaponPanel(p) {
  const w = 240, rh = 42, gap = 5, x = W - w - 14;
  let y = H - 14 - rh * 4 - gap * 3;
  for (let s = 0; s < 4; s++, y += rh + gap) {
    const active = p.slot === s;
    let name = '', icon = null, col = '#5d6676', mag = '', res = '', g = null, dim = false;
    if (s < 2) {
      g = p.inv.guns[s];
      if (g) { const G = GUNS[g.id]; name = gunName(g); icon = { kind: 'gun', id: g.id, dual: !!g.dual }; col = RARITY[G.rarity].color; mag = String(g.mag); res = String(p.inv.ammo[G.ammo]); }
      else { name = Lg('— 비어 있음 —', '— empty —'); dim = true; }
    } else if (s === 2) { const M = MELEE[p.inv.melee]; name = M.name; col = RARITY[M.rarity].color; if (p.inv.melee !== 'fists') icon = { kind: 'melee', id: p.inv.melee }; }
    else {
      if (throwTotal(p) > 0) {
        const t = p.inv[p.throwType] > 0 ? p.throwType : nextThrowType(p, p.throwType, 1);
        name = THROWS[t].name + (t === 'cas' ? ' · ' + CAS_MODES[p.casMode || 0].name() : ''); icon = { kind: 'throw', id: t }; mag = String(p.inv[t]); col = 'rgb(' + ORD[t].col + ')';
      } else { name = Lg('— 투척물 없음 —', '— no throwables —'); dim = true; }
    }
    panel(x, y, w, rh, 9, active ? 0.82 : 0.56);
    if (!dim) hudHit(x, y, w, rh, { act: 'slot', slot: s, drop: s < 2 ? { kind: 'gun', slot: s } : s === 2 ? (p.inv.melee !== 'fists' ? { kind: 'melee' } : null) : { kind: 'throw' },
      item: s < 2 ? { kind: 'gun', id: g.id } : s === 2 ? { kind: 'melee', id: p.inv.melee } : { kind: 'throw', id: icon.id } });
    if (active) { ctx.strokeStyle = 'rgba(255,207,92,0.9)'; ctx.lineWidth = 2; rrect(ctx, x + 1, y + 1, w - 2, rh - 2, 4); ctx.stroke(); }
    ctx.fillStyle = col; ctx.fillRect(x + 1, y + 8, 3, rh - 16);
    txt(String(s + 1), x + 15, y + rh / 2, 12, active ? '#ffcf5c' : '#7d8797', 'center', 900);
    if (icon) ctx.drawImage(getIcon(icon), x + 26, y + 3, 36, 36);
    ctx.globalAlpha = dim ? 0.45 : 1;
    txt(name, x + (icon ? 68 : 30), y + rh / 2, 14, active ? '#ffffff' : '#c3cad5', 'left', 800);
    ctx.globalAlpha = 1;
    if (mag) {
      const lowMag = g && g.mag <= Math.ceil(gunMag(g) * 0.25);
      txt(mag, x + w - (res ? 52 : 12), y + rh / 2, 18, lowMag ? '#ff6b6b' : '#ffffff', 'right', 900);
      if (res) txt(s < 2 ? '/ ' + res : res, x + w - 10, y + rh / 2 + 1, 11.5, '#8b95a7', 'right', 800);
    }
    if (g && g.reloadT > 0 && active) {
      const k = 1 - g.reloadT / (g.reloadMax || 1);
      // 칸 배경 전체가 왼쪽부터 차오름 (글자는 그대로 보이게 옅은 음영 + 앞쪽 경계선)
      const fw = (w - 2) * clamp(k, 0, 1);
      ctx.fillStyle = 'rgba(255,207,92,0.22)'; ctx.fillRect(x + 1, y + 1, fw, rh - 2);
      ctx.fillStyle = 'rgba(255,207,92,0.9)'; ctx.fillRect(x + 1 + fw - 1.5, y + 1, 1.5, rh - 2);
    }
  }
  const top = H - 14 - rh * 4 - gap * 3;
  const gd = p.inv.gadget;
  if (gd) {
    const G = GADGETS[gd.id], gy = top - 46, cd = (p.gadgetCd || 0) > game.time, gAim = !!p.grappleAim && gd.id === 'grapple';
    panel(x, gy, w, 38, 9, gAim ? 0.84 : 0.66);
    hudHit(x, gy, w, 38, { act: 'gadget', drop: { kind: 'gadget' }, item: { kind: 'gadget', id: gd.id } });
    if (gAim) { ctx.fillStyle = 'rgba(143,211,255,0.16)'; ctx.fillRect(x + 1, gy + 1, w - 2, 36); }
    ctx.strokeStyle = gAim ? '#ffffff' : G.color; ctx.globalAlpha = gAim ? 0.95 : 0.7; ctx.lineWidth = gAim ? 2 : 1.5; rrect(ctx, x + 1, gy + 1, w - 2, 36, 4); ctx.stroke(); ctx.globalAlpha = 1;
    txt('E', x + 15, gy + 19, 12, gAim ? '#8fd3ff' : '#ffcf5c', 'center', 900);
    ctx.drawImage(getIcon({ kind: 'gadget', id: gd.id }), x + 26, gy + 3, 32, 32);
    txt(G.name, x + 64, gy + 19, 13.5, cd ? '#7d8797' : '#ffffff', 'left', 800);
    txt('×' + gd.n, x + w - 12, gy + 19, 15, G.color, 'right', 900);
    if (isCloaked(p)) { const k = clamp((p.cloakT - game.time) / 7, 0, 1); ctx.fillStyle = G.color; ctx.fillRect(x + 6, gy + 33, (w - 12) * k, 2.5); }
  }
  // 스코프: 아이콘 + 배율 칩 (클릭/Z로 변경, 두 개 이상일 때 점으로 개수 표시)
  const sy = top - (gd ? 46 : 0) - 30, sw = 74, sx = x + w - sw, multi = p.inv.scopes.length > 1;
  panel(sx, sy, sw, 24, 3, 0.66);
  drawIcon('scope', sx + 6, sy + 4, 16, p.inv.scope > 1 ? '#9fe7ff' : '#c5ccd6', 2);
  txt(p.inv.scope + '×', sx + 28, sy + 12.5, 13, p.inv.scope > 1 ? '#9fe7ff' : '#e6e9ee', 'left', 900);
  if (multi) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(sx + sw - 20, sy + 5, 15, 14); txt('Z', sx + sw - 12.5, sy + 12.5, 10, '#c5ccd6', 'center', 900); }
  hudHit(sx, sy, sw, 24, { act: 'scope', item: { kind: 'scope', lv: p.inv.scope } });
  if (isCloaked(p) && !gd) { const k = clamp((p.cloakT - game.time) / 7, 0, 1); txt(Lg(`위장 ${(k * 7).toFixed(1)}s`, `Camo ${(k * 7).toFixed(1)}s`), x + 4, top - 12, 12, '#7dffcf', 'left', 800, 3); }
}
function drawInventory(p) {
  const x = 14, cw = 98, ch = 36;
  const baseY = H - 14 - ch * 2 - 4 - 40;
  HEAL_KEYS.forEach((k, i) => {
    const cx = x + (i % 2) * (cw + 4), cy = baseY + Math.floor(i / 2) * (ch + 4), n = p.inv[k];
    const healing = p.heal && p.heal.type === k;
    panel(cx, cy, cw, ch, 8, healing ? 0.85 : 0.52);
    if (n > 0) hudHit(cx, cy, cw, ch, { act: 'heal', id: k, drop: { kind: 'heal', id: k }, item: { kind: 'heal', id: k } });
    if (healing) {
      const fw = (cw - 2) * clamp(p.heal.t / p.heal.total, 0, 1), hc = HEALS[k].boost ? '255,159,107' : '125,255,138';
      ctx.fillStyle = `rgba(${hc},0.24)`; ctx.fillRect(cx + 1, cy + 1, fw, ch - 2);
      ctx.fillStyle = `rgba(${hc},0.9)`; ctx.fillRect(cx + 1 + fw - 1.5, cy + 1, 1.5, ch - 2);
      ctx.strokeStyle = `rgb(${hc})`; ctx.lineWidth = 1; ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
    }
    ctx.globalAlpha = n > 0 ? 1 : 0.35;
    ctx.drawImage(getIcon({ kind: 'heal', id: k }), cx + 4, cy + 3, 30, 30);
    txt('×' + n, cx + 38, cy + ch / 2, 14, '#ffffff', 'left', 900);
    ctx.globalAlpha = 1;
    txt(HEALS[k].key, cx + cw - 9, cy + ch / 2, 11, '#7d8797', 'right', 900);
  });
  const ay = H - 14 - 34;
  panel(x, ay, cw * 2 + 4, 34, 8, 0.52);
  AMMO_KEYS.forEach((k, i) => {
    const ax = x + 7 + i * ((cw * 2 - 8) / AMMO_KEYS.length);
    if (p.inv.ammo[k] > 0) hudHit(ax - 4, ay + 2, (cw * 2 - 8) / AMMO_KEYS.length, 30, { act: 'ammo', drop: { kind: 'ammo', id: k }, item: { kind: 'ammo', id: k } });
    // 막대: 현재 가방 기준 최대 소지량 대비 보유량 (아래에서 위로 채움)
    const n = p.inv.ammo[k], used = p.inv.guns.some(g => g && GUNS[g.id].ammo === k), cap = Math.max(1, capOf(p, k)), fk = clamp(n / cap, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(ctx, ax, ay + 5, 6, 24, 2); ctx.fill();
    if (fk > 0) { ctx.fillStyle = AMMO[k].color; rrect(ctx, ax, ay + 5 + 24 * (1 - fk), 6, Math.max(2, 24 * fk), 2); ctx.fill(); }
    if (n >= cap) { ctx.strokeStyle = AMMO[k].color; ctx.lineWidth = 1; rrect(ctx, ax - 1, ay + 4, 8, 26, 3); ctx.stroke(); }
    txt(String(n), ax + 11, ay + 13, 13, n > 0 ? '#ffffff' : '#5d6676', 'left', 900);
    txt(({ '9mm': '9mm', '556': '5.56', '762': '7.62', '12g': '12G', msl: 'MSL' })[k] || k, ax + 11, ay + 26, 8.5, used ? '#c3cad5' : '#5d6676', 'left', 800);
  });
}
function drawActionBar(p) {
  let label = '', k = 0, col = '#ffcf5c';
  if (p.cook) {
    const O = ORD[p.cook.type], nm = THROWS[p.cook.type].name, left = throwFuse(p.cook.type, p.cook.t);
    label = O.cook ? Lg(`${nm} 쿠킹  ${left.toFixed(1)}s`, `Cooking ${nm}  ${left.toFixed(1)}s`) : Lg(`${nm} — 놓으면 투척`, `${nm} — release to throw`);
    k = O.cook ? p.cook.t / O.fuse : 1; col = O.cook ? '#ff8d5c' : 'rgb(' + O.col + ')';
  } else if ((p.adrenT || 0) > 0) {
    label = Lg(`아드레날린 집중  ${p.adrenT.toFixed(1)}s`, `Adrenaline Focus  ${p.adrenT.toFixed(1)}s`);
    k = clamp(p.adrenT / (p.adrenMax || 2.5), 0, 1); col = '#f2b632';
  } else if (p.grapple) {
    label = Lg('그래플 이동 중 — SPACE · E 취소', 'Grappling — SPACE · E to release');
    k = 1 - p.grapple.t; col = '#8fd3ff';
  } else if (p.grappleAim && p.inv.gadget && p.inv.gadget.id === 'grapple') {
    label = Lg('그래플 조준 중 — LMB 발사 · E/RMB 취소', 'Grapple ready — LMB fire · E/RMB cancel');
    k = 1; col = '#8fd3ff';
  }
  const c4n = typeof countOwnC4 === 'function' ? countOwnC4(p) : 0;
  if (c4n > 0) {
    const cw = 136, cx = W / 2 - cw / 2, cy = label ? H - 144 : H - 102;
    panel(cx, cy, cw, 24, 6, 0.72);
    ctx.fillStyle = '#ff5a5a'; ctx.fillRect(cx + 1, cy + 4, 3, 16);
    txt(`[B] C4 ×${c4n} ${Lg('기폭', 'Detonate')}`, W / 2, cy + 12.5, 11.5, '#ffcf5c', 'center', 900);
  }
  if (!label) return;
  const w = 236, x = W / 2 - w / 2, y = H - 112;
  panel(x, y, w, 30, 8, 0.65);
  ctx.fillStyle = col; ctx.globalAlpha = 0.85; rrect(ctx, x + 4, y + 22, (w - 8) * clamp(k, 0, 1), 4, 2); ctx.fill(); ctx.globalAlpha = 1;
  txt(label, W / 2, y + 12, 13, '#ffffff', 'center', 800);
}
function drawPrompt(p) {
  let msg = '', col = '#ffffff', sub = '';
  if (p.vehicle) return;   // 차량 계기판에 조작 안내가 있음
  if (p.elev) { msg = hopAllowed() ? Lg('[F] 내려가기  ·  [SPACE] 뛰어내리기', '[F] Climb down  ·  [SPACE] Jump off') : Lg('[F] 감시탑에서 내려가기', '[F] Climb down'); col = '#9fe7ff'; }
  else {
    for (const d of drops) if (d.landed && !d.opened && dist(p.x, p.y, d.x, d.y) < PR + 64) { msg = dropLocked(d, p) ? Lg(`${d.owner.name}의 보상 — ${Math.ceil(d.lockT - game.time)}초`, `${d.owner.name}'s reward — ${Math.ceil(d.lockT - game.time)}s`) : d.special ? Lg('[F] 현상금 보급 열기', '[F] Open bounty supplies') : Lg('[F] 보급상자 열기', '[F] Open airdrop'); col = '#ffcf5c'; break; }
    if (!msg) { const sp = drawSiloPrompt(p) || drawUplinkPrompt(p) || (game.training && trPrompt(p)); if (sp) { msg = sp.msg; col = sp.col; sub = sp.sub || ''; } }
    if (!msg) {
      const L = cacheFirst(p) ? null : nearestLoot(p, PR + 38);
      if (L) {
        const ok = canTakeManual(p, L.item);
        const k = L.item.kind;
        const why = k === 'gear' ? Lg('더 좋은 장비 착용 중', 'Better gear equipped') : (k === 'scope' || k === 'melee') ? Lg('이미 보유', 'Already owned') : Lg('가득 참', 'Full');
        msg = ok ? Lg(`[F] ${itemName(L.item)} 줍기`, `[F] Pick up ${itemName(L.item)}`) : `${itemName(L.item)} — ${why}`;
        if (!ok && vehicles.some(v => !v.dead && !v.driver && dist(p.x, p.y, v.x, v.y) < 70)) msg = '';
        col = ok ? itemColor(L.item) : '#7d8797';
              }
    }
    if (!msg && !cacheFirst(p) && typeof findHijackCandidate === 'function') {
      const hj = findHijackCandidate(p);
      if (hj) {
        const D = VEHICLES[hj.v.type];
        msg = hj.ok ? Lg(`[F] ${D.name} 탈취`, `[F] Hijack ${D.name}`) : Lg(`${D.name} 탈취 불가 — 너무 빠름!`, `${D.name} too fast to hijack!`);
        col = hj.ok ? '#ffcf5c' : '#ff6b6b';
      }
    }
    if (!msg && !cacheFirst(p)) {
      for (const v of vehicles) if (!v.dead && !v.driver && dist(p.x, p.y, v.x, v.y) < 70) { msg = Lg(`[F] ${VEHICLES[v.type].name} 탑승`, `[F] Drive ${VEHICLES[v.type].name}`); col = '#9fe7ff'; break; }
    }
    if (!msg && p.search) { const c = p.search.c; msg = Lg(`${cacheName(c)} 수색 중… ${Math.round(p.search.t / CACHE[c.kind].dur * 100)}%`, `Searching ${cacheName(c)}… ${Math.round(p.search.t / CACHE[c.kind].dur * 100)}%`); col = CACHE[c.kind].alarm ? '#ff6b6b' : '#ffcf5c'; sub = Lg('[F] 그만두기', '[F] Stop'); }
    if (!msg) { const c = cacheNear(p, 62); if (c) { msg = Lg(`[F] ${cacheName(c)} 수색`, `[F] Search ${cacheName(c)}`); col = c.bonus ? '#ffcf5c' : '#e6e9ee'; if (CACHE[c.kind].alarm) { col = '#ff9a9a'; sub = Lg('여는 동안 경보가 울려 위치가 드러납니다', 'Opening sets off an alarm that reveals you'); } } }
    if (!msg) {
      const t = towerNear(p, 48);
      if (t) { const occ = t.occupant && t.occupant.alive && t.occupant.elev === t; msg = occ ? Lg('감시탑 — 누군가 올라가 있음!', 'Tower — someone is up there!') : Lg('[F] 감시탑 오르기', '[F] Climb tower'); col = occ ? '#ff9f6b' : '#9fe7ff'; }
    }
  }
  if (!msg) return;
  ctx.font = `800 14px ${FONT}`;
  const w = ctx.measureText(msg).width + 30, y = H - 150;
  panel(W / 2 - w / 2, y - 15, w, 30, 15, 0.7);
  txt(msg, W / 2, y + 1, 14, col, 'center', 800);
  if (sub) txt(sub, W / 2, y + 26, 11, 'rgba(255,255,255,0.65)', 'center', 700, 3);
}
function drawPlanePrompt() {
  if (!plane) return;
  const k = clamp((plane.t - plane.tIn) / (plane.tOut - plane.tIn), 0, 1);
  const w = Math.min(420, W * 0.6), x = W / 2 - w / 2, y = H - 120;
  panel(x, y, w, 76, 14, 0.7);
  const ready = planeReady(), blink = ready ? 0.75 + 0.25 * Math.sin(game.time * 6) : 0.45;
  ctx.globalAlpha = blink;
  txt(ready ? Lg('SPACE 또는 클릭 — 강하!', 'SPACE or click — JUMP!') : Lg(`강하 준비 중… ${Math.max(0, PLANE_HOLD - (plane.age || 0)).toFixed(1)}`, `Get ready… ${Math.max(0, PLANE_HOLD - (plane.age || 0)).toFixed(1)}`), W / 2, y + 24, 20, '#ffcf5c', 'center', 900);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; rrect(ctx, x + 18, y + 46, w - 36, 8, 4); ctx.fill();
  ctx.fillStyle = '#4cc9f0'; rrect(ctx, x + 18, y + 46, (w - 36) * k, 8, 4); ctx.fill();
  let onb = 0, tot = 0; for (const e of entities) if (e.alive) { tot++; if (e.state === 'plane') onb++; }
  txt(Lg(`기내 남은 인원 ${onb} / ${tot}`, `Still on board ${onb} / ${tot}`), x + 18, y + 66, 12, onb < tot * 0.35 ? '#ffcf5c' : '#ffffff', 'left', 800);
  const ff = planeFastForward() > 1;
  txt(ff ? Lg(`빨리 감기 ×${PLANE_FF}`, `Fast-forward ×${PLANE_FF}`) : Lg('SHIFT 빨리 감기 · M 지도', 'SHIFT fast-forward · M map'), x + w - 18, y + 66, 11, ff ? '#ffcf5c' : 'rgba(255,255,255,0.6)', 'right', ff ? 900 : 700);
}
const DROP_ALT = 800; // 강하 시작 고도(m)
function drawAirPrompt(p) {
  const w = 300, x = W / 2 - w / 2, y = H - 74;
  panel(x, y, w, 36, 12, 0.65);
  txt(Lg('WASD 방향 조정  ·  SHIFT 급강하', 'WASD to steer  ·  SHIFT to dive'), W / 2, y + 18, 14, '#ffffff', 'center', 800);
}
function drawCrosshair(p) {
  const mx = mouse.x, my = mouse.y;
  const dbGun = p.vehicle && typeof canDriveByVeh === 'function' && canDriveByVeh(p.vehicle) ? driveByGun(p) : null;
  if (p.state !== 'ground' || (p.vehicle && !dbGun) || hud.hover) {
    ctx.fillStyle = '#ffffff'; circle(ctx, mx, my, 3); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke();
    return;
  }
  const g = dbGun || curGun(p);
  let spread = 0.03;
  if (g) { const G = GUNS[g.id]; spread = p.speedNow > 40 ? G.moveSpread : G.spread; if (dbGun) spread *= 1.3; spread += p.recoilT * 0.02; }
  const ps = worldToScreen(p.x, p.y, viewHeight(p) + LEG_H), px = ps.x, py = ps.y;
  const d = Math.max(30, dist(px, py, mx, my));
  const gap = clamp(Math.tan(spread) * d + 4, 5, 70), L = 8;
  ctx.lineCap = 'round';
  for (const [w, c] of [[4.5, 'rgba(0,0,0,0.6)'], [2, p.grappleAim ? '#8fd3ff' : p.slot === 3 ? '#ff9f6b' : '#ffffff']]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
    ctx.moveTo(mx - gap - L, my); ctx.lineTo(mx - gap, my); ctx.moveTo(mx + gap, my); ctx.lineTo(mx + gap + L, my);
    ctx.moveTo(mx, my - gap - L); ctx.lineTo(mx, my - gap); ctx.moveTo(mx, my + gap); ctx.lineTo(mx, my + gap + L);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff'; circle(ctx, mx, my, 1.6); ctx.fill();
  if (hud.hitmark > 0) {
    const a = clamp(hud.hitmark / 0.2, 0, 1), kill = hud.killmark > 0, s = 7 + (1 - a) * 3;
    ctx.strokeStyle = kill ? `rgba(255,70,70,${a})` : `rgba(255,255,255,${a})`; ctx.lineWidth = kill ? 3 : 2.2;
    ctx.beginPath();
    ctx.moveTo(mx - s - 6, my - s - 6); ctx.lineTo(mx - s, my - s); ctx.moveTo(mx + s + 6, my - s - 6); ctx.lineTo(mx + s, my - s);
    ctx.moveTo(mx - s - 6, my + s + 6); ctx.lineTo(mx - s, my + s); ctx.moveTo(mx + s + 6, my + s + 6); ctx.lineTo(mx + s, my + s);
    ctx.stroke();
  }
  drawReloadRing(p, mx, my);
  if (p.slot === 3) {
    const wp = screenToWorld(mx, my, 16), dd = dist(p.x, p.y, wp.x, wp.y);
    if (dd > 640) txt(Lg('최대 사거리', 'Max range'), mx, my + 26, 11, '#ff9f6b', 'center', 800, 3);
  }
}
function drawSpectateControlsHud() {
  if (!game.spectating || game.fullmap || game.paused || game.overlayShown || W < 820) return;
  const x = 12, w = 236, sp = game.specSpeed || 1;
  const rows = [
    ['← / →', Lg('이전 / 다음 플레이어', 'Prev / Next player')],
    ['Space', Lg('다음 플레이어', 'Next player')],
    ['LMB', Lg('클릭한 대상 관전', 'Click player to watch')],
    ['- / =', Lg('배속 내림 / 올림', 'Speed down / up')],
    ['1 ~ 6', Lg('배속 선택 (0.25~8×)', 'Direct speed (0.25~8×)')],
    ['Shift', Lg('배속 순환', 'Cycle speed')],
    ['V / M / Tab', Lg('2.5D / 지도 / 순위표', '2.5D / Map / Ranks')],
    ['Esc', Lg('일시정지 · 설정', 'Pause · settings')],
  ];
  const h = 38 + rows.length * 21 + 8;
  let y = Math.max(96, Math.min(Math.round(clamp(H * 0.24, 134, 200)), H - 148 - h));
  panel(x, y, w, h, 4, 0.58);
  ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x, y + 10, 3, 16);
  txt(Lg('관전 조작', 'SPECTATE CONTROLS'), x + 12, y + 18, 13, '#ffffff', 'left', 900);
  txt(`${sp}×`, x + w - 10, y + 18, 11, '#ffcf5c', 'right', 900);
  y += 40;
  for (const [k, label] of rows) {
    ctx.font = `800 10.5px ${FONT}`;
    const kw = Math.max(22, ctx.measureText(k).width + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(ctx, x + 10, y - 8, kw, 16, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 10, y + 6, kw, 2);
    txt(k, x + 10 + kw / 2, y, 10.5, '#ffffff', 'center', 800);
    txt(label, x + 16 + kw, y, 11.5, '#c9d1dc', 'left', 700);
    y += 21;
  }
}

function drawGrapplePreview(p) {
  if (!p.grappleAim || !p.inv.gadget || p.inv.gadget.id !== 'grapple' || p.inv.gadget.n <= 0 || p.grapple || p.vehicle || p.cook) return;
  const w = aimPoint(p), aimA = Math.atan2(w.y - p.y, w.x - p.x);
  const anc = typeof findGrappleAnchor === 'function' ? findGrappleAnchor(p, aimA) : null;
  const ps = worldToScreen(p.x, p.y, viewHeight(p) + LEG_H);
  const ex = anc ? anc.x : p.x + Math.cos(aimA) * GRAPPLE.range, ey = anc ? anc.y : p.y + Math.sin(aimA) * GRAPPLE.range;
  const ez = anc ? (anc.ent ? LEG_H : anc.veh ? 18 : 22) : 12;
  const es = worldToScreen(ex, ey, ez);
  const col = !anc ? 'rgba(255,255,255,0.28)' : anc.ent ? '#ff6b7d' : anc.veh ? '#ffcf5c' : '#8fd3ff';
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = anc ? 2 : 1.5; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(ps.x, ps.y); ctx.lineTo(es.x, es.y); ctx.stroke();
  ctx.setLineDash([]);
  if (anc) {
    const pulse = 1 + 0.1 * Math.sin(game.time * 10);
    lockBrackets(es, 13 * pulse, col, 2.2);
    ctx.fillStyle = col; circle(ctx, es.x, es.y, 4); ctx.fill();
    ctx.strokeStyle = '#0b0f15'; ctx.lineWidth = 1.5; ctx.stroke();
    if (anc.ent) {
      const ms = worldToScreen((p.x + anc.ent.x) / 2, (p.y + anc.ent.y) / 2, LEG_H);
      ctx.strokeStyle = 'rgba(255,207,92,0.88)'; ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]); circle(ctx, ms.x, ms.y, 11); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(ms.x - 4, ms.y - 4); ctx.lineTo(ms.x + 4, ms.y + 4); ctx.moveTo(ms.x + 4, ms.y - 4); ctx.lineTo(ms.x - 4, ms.y + 4); ctx.stroke();
    }
    const lb = anc.ent ? Lg(`적 견인 · ${Math.round(anc.d)}m`, `DUEL · ${Math.round(anc.d)}m`) : anc.veh ? Lg(`차량 · ${Math.round(anc.d)}m`, `VEH · ${Math.round(anc.d)}m`) : `${Math.round(anc.d)}m`;
    ctx.font = `900 10.5px ${FONT}`;
    const lw = ctx.measureText(lb).width + 14;
    const bx = clamp(es.x - lw / 2, 6, W - lw - 6), by = clamp(es.y - 34, 8, H - 24);
    panel(bx, by, lw, 18, 3, 0.86);
    ctx.fillStyle = col; ctx.fillRect(bx, by, 2.5, 18);
    txt(lb, bx + lw / 2 + 1, by + 9, 10.5, '#ffffff', 'center', 900);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    circle(ctx, es.x, es.y, 6); ctx.stroke();
  }
  ctx.restore();
}

// ---------- HUD 클릭 영역 · 아이템 설명 ----------
hud.hits = []; hud.collect = false; hud.hover = null;
function hudHit(x, y, w, h, o) { if (hud.collect) { o.x = x; o.y = y; o.w = w; o.h = h; hud.hits.push(o); } }
function hudHitAt(mx, my) { for (let i = hud.hits.length - 1; i >= 0; i--) { const h = hud.hits[i]; if (mx >= h.x && mx <= h.x + h.w && my >= h.y && my <= h.y + h.h) return h; } return null; }
function hudClick(h) {
  const p = player;
  if (p.vehicle) { toast(Lg('차량에서는 사용할 수 없어요', 'Not while driving')); return; }
  switch (h.act) {
    case 'slot': equip(p, h.slot); break;
    case 'gadget':
      if (p.inv.gadget && p.inv.gadget.id === 'grapple') { p.grappleAim = !p.grappleAim; Sfx.play('ui'); }
      else useGadget(p);
      break;
    case 'heal': startHeal(p, h.id); break;
    case 'scope': if (p.inv.scopes.length > 1) cycleScope(p); break;
  }
}
function hudDrop(h, all) {
  if (!h.drop) return;
  if (player.vehicle) { toast(Lg('차량에서는 버릴 수 없어요', 'Not while driving')); return; }
  dropFromInv(player, h.drop, all);
}
function hudActionHint(h) {
  const many = h.drop && (h.drop.kind === 'heal' || h.drop.kind === 'throw' || h.drop.kind === 'gadget');
  const L1 = { slot: Lg('클릭: 장착', 'Click: equip'), gadget: Lg('클릭: 사용', 'Click: use'), heal: Lg('클릭: 사용', 'Click: use'), scope: Lg('클릭: 배율 변경', 'Click: switch zoom') }[h.act] || '';
  const L2 = !h.drop ? '' : h.drop.kind === 'ammo' ? Lg(`RMB: ${AMMO[h.drop.id].stack}발 버리기 · Shift 전부`, `RMB: drop ${AMMO[h.drop.id].stack} · Shift: all`)
    : many ? Lg('RMB: 1개 버리기 · Shift 전부', 'RMB: drop 1 · Shift: all') : Lg('RMB: 버리기', 'RMB: drop');
  return [L1, L2].filter(Boolean).join('   ');
}
function lootAtCursor(p) {
  let best = null, bd = 1e9;
  const r = 15.5 * cam.scale + 5;
  for (const L of loots) {
    if (!inView(L.x, L.y, 30)) continue;
    const s = worldToScreen(L.x, L.y, 0), d = Math.hypot(s.x - mouse.x, s.y - mouse.y);
    if (d > r || d >= bd) continue;
    const b = buildingAt(L.x, L.y); if (b && b !== p.building && b.roofAlpha > 0.5) continue;
    bd = d; best = L;
  }
  return best;
}
function drawItemHover(p) {
  if (game.paused || game.overlayShown || game.drone) return;
  const h = hudHitAt(mouse.x, mouse.y);
  let tip = null, hint = '';
  if (h) {
    hud.hover = h;
    ctx.strokeStyle = 'rgba(159,231,255,0.85)'; ctx.lineWidth = 1.5; rrect(ctx, h.x + 0.5, h.y + 0.5, h.w - 1, h.h - 1, 4); ctx.stroke();
    tip = itemTip(h.item, p); hint = hudActionHint(h);
  } else {
    const L = lootAtCursor(p);
    if (L) {
      tip = itemTip(L.item, p);
      const near = dist(p.x, p.y, L.x, L.y) < 90;
      hint = near ? (canTakeManual(p, L.item) ? Lg('F: 줍기', 'F: pick up') : Lg('더 가질 수 없음', 'Can\'t carry more')) : Lg('가까이 가면 F로 줍기', 'Walk closer, then press F');
      if (tip && L.item.n > 1) tip.title += ' ×' + L.item.n;
    }
  }
  if (!tip) return;
  ctx.font = `900 14px ${FONT}`;
  let tw = ctx.measureText(tip.title).width;
  ctx.font = `700 12px ${FONT}`;
  for (const l of tip.lines) tw = Math.max(tw, ctx.measureText(l).width);
  if (hint) { ctx.font = `800 11px ${FONT}`; tw = Math.max(tw, ctx.measureText(hint).width); }
  const w = Math.min(tw + 24, W - 16), hh = 30 + tip.lines.length * 17 + (hint ? 20 : 0);
  let x, y;
  if (h) {
    // 아이템 칸 옆(화면 가장자리 쪽 칸) 또는 위(가운데 칸)에 띄워 칸을 가리지 않게
    const cx = h.x + h.w / 2;
    if (cx > W * 0.68) { x = h.x - w - 10; y = h.y + h.h / 2 - hh / 2; }
    else if (cx < W * 0.32) { x = Math.max(h.x + h.w, 14 + 98 * 2 + 4) + 10; y = h.y + h.h / 2 - hh / 2; } // 왼쪽 가방 칸 전체를 피해서
    else { x = cx - w / 2; y = h.y - hh - 10; }
  } else {
    x = mouse.x + 18; y = mouse.y + 18;
    if (x + w > W - 8) x = mouse.x - w - 12;
    if (y + hh > H - 8) y = mouse.y - hh - 12;
  }
  x = clamp(x, 8, W - w - 8); y = clamp(y, 8, H - hh - 8);
  panel(x, y, w, hh, 9, 0.9);
  ctx.fillStyle = tip.color; ctx.fillRect(x, y + 8, 3, hh - 16);
  txt(tip.title, x + 12, y + 15, 14, tip.color, 'left', 900);
  tip.lines.forEach((l, i) => txt(l, x + 12, y + 34 + i * 17, 12, '#cfd6e2', 'left', 700));
  if (hint) txt(hint, x + 12, y + hh - 12, 11, '#9fe7ff', 'left', 800);
}

// 충격파 경고 판: 발생 5초 전부터 "n.n초 뒤 발생" → 퍼지는 중에는 "n.n초 뒤 도달", 진원 방향 화살표, 피하는 법
function drawShockWarning(p, eta) {
  let S = null;   // 나에게 아직 닿지 않은 고리 중 가장 먼저 오는 것
  for (const s of shocks) if (!s.hit.has(p.id) && (!S || s.t > S.t)) S = s;
  if (!S) return;
  const pending = S.t < 0, left = pending ? -S.t : eta;
  if (!pending && left > 6) return;
  const d = dist(p.x, p.y, S.x, S.y), dmg = shockDamage(d), rings = shocks.filter(s => s.ev === S.ev && !s.hit.has(p.id)).length;
  const urgent = left < 1.5, blink = Math.sin(game.time * (urgent ? 20 : 8)) > 0;
  const yb = 64 + (incomingBallistic(p) ? 60 : 0) + (hud.banners.length ? 52 : 0), w = 380, x = W / 2 - w / 2, h = 60;   // 상단 알림·탄도 경고와 겹치지 않게
  panel(x, yb, w, h, 4, 0.95);
  ctx.fillStyle = blink ? '#ff3b3b' : '#8a1f1f'; ctx.fillRect(x, yb, 3, h);
  // 진원 방향 화살표 (판 왼쪽 원 안)
  const a = Math.atan2(S.y - p.y, S.x - p.x), ax = x + 28, ay = yb + h / 2;
  ctx.strokeStyle = 'rgba(255,120,110,0.5)'; ctx.lineWidth = 1.5; circle(ctx, ax, ay, 17); ctx.stroke();
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.fillStyle = blink ? '#ff5d5d' : '#ff9f9f';
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  const title = pending ? Lg('충격파 경고', 'SHOCKWAVE WARNING') : Lg('충격파 접근', 'SHOCKWAVE INCOMING');
  txt(title, x + 56, yb + 16, 13, '#ff8d8d', 'left', 900);
  txt(Lg(`고리 ${rings}개 · 예상 피해 ${dmg} · ${Math.round(d / 10)}m`, `${rings} ring${rings > 1 ? 's' : ''} · ~${dmg} dmg · ${Math.round(d / 10)}m away`), x + 56, yb + 33, 10.5, 'rgba(255,255,255,0.7)', 'left', 700);
  const how = hopAllowed() ? Lg('SPACE로 점프하여 피하세요', 'Jump with SPACE to dodge') : Lg('2.5D로 전환(V)하고 점프하여 피하세요', 'Switch to 2.5D (V) and jump to dodge');
  txt(how, x + 56, yb + 48, 10.5, hopAllowed() ? '#ffd27a' : '#ffcf5c', 'left', 800);
  txt(left.toFixed(1), x + w - 14, yb + 24, 24, urgent ? '#ff4d4d' : '#ffffff', 'right', 900);
  txt(pending ? Lg('초 뒤 발생', 's to start') : Lg('초 뒤 도달', 's to impact'), x + w - 14, yb + 45, 9.5, 'rgba(255,255,255,0.6)', 'right', 800);
  // 캐릭터 둘레의 방향 화살표
  const sp = worldToScreen(p.x, p.y, 0), sq = worldToScreen(S.x, S.y, 0);
  if (dist(sp.x, sp.y, sq.x, sq.y) > 90) {
    ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(a); ctx.globalAlpha = 0.55 + 0.35 * (blink ? 1 : 0);
    ctx.fillStyle = '#ff4a42'; ctx.beginPath(); ctx.moveTo(74, 0); ctx.lineTo(58, -9); ctx.lineTo(62, 0); ctx.lineTo(58, 9); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
// 충격파가 곧 닿으면 캐릭터 아래에 SPACE 표시 (타이밍이 맞을수록 진하게)
// 차량 일제 폭발 예고: 남은 초 (차에 타고 있으면 더 눈에 띄게)
function drawVehBoomWarning(p) {
  const left = vehBoomLeft(); if (left < 0) return;
  const inV = !!p.vehicle, blink = Math.sin(game.time * (left < 5 ? 18 : 8)) > 0;
  const w = 300, h = 44, x = W / 2 - w / 2, y = hudWarnSlot(h);
  panel(x, y, w, h, 4, 0.85);
  ctx.fillStyle = blink ? '#ff3b3b' : '#8a1f1f'; ctx.fillRect(x, y, 3, h);
  txt(Lg('모든 차량 폭발', 'ALL VEHICLES EXPLODE'), x + 16, y + 16, 13, '#ff8d8d', 'left', 900);
  txt(inV ? Lg('지금 내리세요!', 'Get out now!') : Lg('차량에서 떨어지세요', 'Keep away from vehicles'), x + 16, y + 32, 10.5, inV ? '#ffffff' : 'rgba(255,255,255,0.6)', 'left', 800);
  txt(left.toFixed(1), x + w - 14, y + h / 2 + 1, 22, left < 5 ? '#ff4d4d' : '#ffffff', 'right', 900);
  if (inV && blink) { ctx.fillStyle = 'rgba(255,40,40,0.14)'; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H); }
}
function drawShockPrompt(p) {
  if (!shocks.length || p.elev || p.state !== 'ground') return;
  const eta = shockEta(p.x, p.y, p.id);
  drawShockWarning(p, eta);
  // 2.5초 안에 닿으면 화면 가장자리 붉은 경고
  if (eta < 2.5) {
    const k = clamp(1 - eta / 2.5, 0, 1), pulse = 0.6 + 0.4 * Math.sin(game.time * 14);
    ctx.fillStyle = `rgba(255,40,40,${0.16 * k * pulse})`; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H);
  }
  if (p.hop || p.vehicle || eta > 1 || !hopAllowed()) return;
  const sp = worldToScreen(p.x, p.y, 0), good = eta < 0.4, w = 66, y = sp.y + 34;
  panel(sp.x - w / 2, y, w, 22, 3, 0.8);
  ctx.fillStyle = good ? '#ff5a5a' : 'rgba(255,90,80,0.35)'; ctx.fillRect(sp.x - w / 2, y + 20, w * clamp(1 - eta, 0, 1), 2);
  txt('SPACE', sp.x, y + 11, 12, good ? '#ff6a5a' : '#e6e9ee', 'center', 900);
}
