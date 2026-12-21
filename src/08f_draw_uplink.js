// ============================================================
// 궤도 레이저 관제소 그리기 (v6.5): 콘솔, 지도 구역 선택, 위성 카메라 HUD, 지도 표시
// 색: 레이저 = 하늘빛(#7df9ff), 위험 = 빨강. 평평한 면 · 얇은 선 · 모서리 4px 이하
// ============================================================
const UL_COL = '#7df9ff', UL_DIM = 'rgba(125,249,255,0.55)', UL_MAN_COL = '#c985ff', UL_MAN_DIM = 'rgba(201,133,255,0.55)';
function drawUplinkConsole(o, Hh) {
  const S = o.uplink;
  side(o.x, o.y, o.w, o.h, Hh, '#2a3138');
  ctx.save(); lift(Hh);
  ctx.fillStyle = o.broken ? '#22272c' : '#39424b'; ctx.fillRect(o.x, o.y, o.w, o.h);
  if (o.broken) { drawConsoleWreck(o); ctx.restore(); return; }
  const hz = o.w >= o.h, n = 3;
  for (let i = 0; i < n; i++) {
    // 화면 3개: 준비 = 하늘빛 지형도, 사용 중 = 빨간 깜빡임, 재충전 = 주황 막대
    const sx = hz ? o.x + 6 + i * (o.w - 12) / n : o.x + 5, sy = hz ? o.y + 5 : o.y + 6 + i * (o.h - 12) / n;
    const sw = hz ? (o.w - 12) / n - 4 : o.w - 10, sh = hz ? o.h - 14 : (o.h - 12) / n - 4;
    ctx.fillStyle = '#0b1a22'; ctx.fillRect(sx, sy, sw, sh);
    if (!S) continue;
    if (S.op) { ctx.fillStyle = Math.sin(game.time * 10 + i) > 0 ? 'rgba(255,80,80,0.75)' : 'rgba(125,249,255,0.6)'; ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4); }
    else if (S.cd > 0) { ctx.fillStyle = '#ff9f3c'; ctx.fillRect(sx + 2, sy + sh - 5, (sw - 4) * (1 - S.cd / UPLINK.cd), 3); }
    else { ctx.strokeStyle = UL_DIM; ctx.lineWidth = 1; ctx.beginPath(); for (let q = 0; q < 3; q++) { ctx.moveTo(sx + 2, sy + 3 + q * (sh - 6) / 2); ctx.lineTo(sx + sw - 2, sy + 3 + q * (sh - 6) / 2 + Math.sin(game.time * 2 + q + i) * 2); } ctx.stroke(); }
  }
  ctx.fillStyle = S && uplinkReady(S) ? '#5dff7a' : '#ff9f3c'; circle(ctx, o.x + o.w - 6, o.y + o.h - 5, 2.5); ctx.fill();
  ctx.restore();
}
// 관제소 지붕: 평지붕 + 위성 접시 + 안테나 (지붕 굽기에서 부름)
function bakeCommandRoof(g, W2, H2, col) {
  g.fillStyle = shadeHex(col, -8); g.fillRect(10, 10, W2 - 20, H2 - 20);
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1;
  for (let x = 10; x < W2 - 10; x += 36) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, H2 - 10); g.stroke(); }
  const R = Math.min(W2, H2) * 0.27, dx = W2 * 0.68, dy = H2 * 0.48;
  g.fillStyle = 'rgba(0,0,0,0.28)'; circle(g, dx + 7, dy + 9, R); g.fill();
  g.fillStyle = '#d9dee3'; circle(g, dx, dy, R); g.fill();
  g.strokeStyle = '#9aa3ab'; g.lineWidth = 2; circle(g, dx, dy, R * 0.68); g.stroke(); circle(g, dx, dy, R * 0.36); g.stroke();
  g.strokeStyle = '#6d757c'; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; g.moveTo(dx + Math.cos(a) * R * 0.9, dy + Math.sin(a) * R * 0.9); g.lineTo(dx, dy); }
  g.stroke();
  g.fillStyle = '#4b5258'; circle(g, dx, dy, R * 0.13); g.fill();
  // 안테나 탑
  const ax = W2 * 0.2, ay = H2 * 0.3;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(ax - 9, ay - 7, 22, 22);
  g.fillStyle = '#7a838b'; g.fillRect(ax - 11, ay - 11, 22, 22);
  g.strokeStyle = '#3e454b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax - 11, ay - 11); g.lineTo(ax + 11, ay + 11); g.moveTo(ax + 11, ay - 11); g.lineTo(ax - 11, ay + 11); g.stroke();
  g.fillStyle = '#e74c3c'; circle(g, ax, ay, 3); g.fill();
  g.strokeStyle = shadeHex(col, -35); g.lineWidth = 10; g.strokeRect(5, 5, W2 - 10, H2 - 10);
}
// 미니맵·지도: 관제소 위치 (준비 = 하늘빛, 사용 중 = 빨강, 재충전 = 주황)
function drawUplinkMapLayer(toS, k, big) {
  for (const S of world.uplinks) {
    const [sx, sy] = toS(S.x, S.y), r = 5 * big;
    ctx.fillStyle = S.o.broken ? '#5a5f66' : S.op ? (Math.sin(game.time * 8) > 0 ? '#ff4d4d' : '#7a1f1f') : S.cd > 0 ? '#ff9f3c' : UL_COL;
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, sy - r - 1); ctx.lineTo(sx + r + 1, sy); ctx.lineTo(sx, sy + r + 1); ctx.lineTo(sx - r - 1, sy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111'; circle(ctx, sx, sy, r * 0.35); ctx.fill();
  }
}
function drawUplinkPrompt(p) {
  if (p.vehicle || p.uplink) return null;
  const S = uplinkNear(p); if (!S) return null;
  if (S.o.broken) return { msg: Lg('관제 콘솔 파괴됨', 'Uplink console destroyed'), col: '#ff6b6b' };
  if (S.op) return { msg: Lg('궤도 레이저 — 다른 사람이 조작 중', 'Orbital laser — someone is at the controls'), col: '#ff9f6b' };
  if (S.cd > 0) return { msg: Lg(`궤도 레이저 재충전 중 ${Math.ceil(S.cd)}초`, `Orbital laser recharging ${Math.ceil(S.cd)}s`), col: '#ff9f6b' };
  return { msg: Lg('[F] 궤도 레이저 위성 조종', '[F] Control orbital laser'), col: UL_COL, sub: Lg('조작하는 동안 무방비', 'You are exposed while operating') };
}
// 모서리 꺾쇠
function ulBrackets(x, y, w, h, s, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = lw || 2; ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx, cy + dy * s); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * s, cy); }
  ctx.stroke();
}
function ulGridRef(x, y) { return 'ABCDEFGH'[clamp(Math.floor(x / WORLD * 8), 0, 7)] + (clamp(Math.floor(y / WORLD * 8), 0, 7) + 1); }
// 안내 판 (지도·카메라 공용)
function ulTopPanel(title, sub, prog, col, y0) {
  const w = 460, x = W / 2 - w / 2, y = y0 || 14;
  panel(x, y, w, 48, 4, 0.86);
  ctx.fillStyle = col || UL_COL; ctx.fillRect(x, y, 3, 48);
  drawIcon('beam', x + 14, y + 12, 24, col || UL_COL, 2);
  txt(title, x + 48, y + 17, 14, '#ffffff', 'left', 900);
  txt(sub, x + 48, y + 35, 10.5, 'rgba(255,255,255,0.62)', 'left', 700);
  if (prog != null) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 3, y + 46, w - 3, 2); ctx.fillStyle = col || UL_COL; ctx.fillRect(x + 3, y + 46, (w - 3) * clamp(prog, 0, 1), 2); }
}
// 지도 단계: 4배율 시야 크기의 네모를 마우스로 옮겨 고름 (사람은 지도에 나오지 않음)
function drawUplinkTargeting(toS, k) {
  const p = player, S = p && p.uplink; if (!S) return;
  const [ux, uy] = toS(S.x, S.y);
  ctx.strokeStyle = UL_COL; ctx.lineWidth = 2; circle(ctx, ux, uy, 8 + Math.sin(game.time * 6) * 2); ctx.stroke();
  if (S.phase === 'map') {
    const R = siloMapRect(), v = uplinkViewSize(), w = v.w * k, h = v.h * k;
    const inMap = mouse.x >= R.x && mouse.y >= R.y && mouse.x <= R.x + R.S && mouse.y <= R.y + R.S;
    const cx = clamp(mouse.x, R.x + Math.min(w / 2, R.S / 2), R.x + R.S - Math.min(w / 2, R.S / 2)), cy = clamp(mouse.y, R.y + Math.min(h / 2, R.S / 2), R.y + R.S - Math.min(h / 2, R.S / 2));
    if (inMap) {
      ctx.fillStyle = 'rgba(125,249,255,0.1)'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.strokeStyle = 'rgba(125,249,255,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
      ulBrackets(cx - w / 2, cy - h / 2, w, h, Math.min(16, w * 0.25), UL_COL, 2.5);
      ctx.strokeStyle = UL_DIM; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy); ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6); ctx.stroke();
      const wx = (cx - R.x) / R.k, wy = (cy - R.y) / R.k;
      txt(`${ulGridRef(wx, wy)}  ·  ${Math.round(dist(S.x, S.y, wx, wy))}m`, cx, cy - h / 2 - 10, 11.5, UL_COL, 'center', 800, 3);
    }
  }
  const py = siloMapRect().y + 14;
  if (S.phase === 'boot') ulTopPanel(Lg('위성 연결 중…', 'Linking satellite…'), Lg('궤도 레이저 관제소', 'Orbital laser control'), S.t / UPLINK.boot, null, py);
  else if (S.phase === 'map') ulTopPanel(Lg('감시할 구역 선택 — 지도에서 LMB', 'Pick an area to watch — LMB on the map'), Lg(`RMB · ESC 취소  ·  움직이면 끊김  ·  ${Math.max(0, UPLINK.pick - S.pickT).toFixed(0)}초`, `RMB · ESC cancel  ·  moving disconnects  ·  ${Math.max(0, UPLINK.pick - S.pickT).toFixed(0)}s`), 1 - S.pickT / UPLINK.pick, null, py);
}
// 위성 카메라 화면 효과: 살짝 푸른 색, 가는 주사선, 가장자리 어둡게
function drawUplinkScreenFx() {
  const S = player && player.uplink, firing = !!(S && S.phase === 'fire');
  ctx.fillStyle = firing ? 'rgba(36,16,58,0.16)' : 'rgba(10,40,55,0.16)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = firing ? 'rgba(201,133,255,0.035)' : 'rgba(125,249,255,0.035)';
  for (let y = (game.time * 30) % 3; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  const m = Math.min(W, H) * 0.08;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, W, m * 0.5); ctx.fillRect(0, H - m * 0.5, W, m * 0.5);
}
// 위성 카메라 HUD (카메라 · 발사 단계)
function drawUplinkHud(p, S) {
  const B = S.beam, fire = S.phase === 'fire' && B, col = fire ? UL_MAN_COL : UL_COL, dim = fire ? UL_MAN_DIM : UL_DIM;
  // 화면 테두리 꺾쇠 + REC
  const pad = 26;
  ulBrackets(pad, pad, W - pad * 2, H - pad * 2, 34, dim, 2);
  // 왼쪽 아래: REC · 축척 / 오른쪽 아래: 좌표 (위쪽 모서리는 처치 기록·미니맵 자리)
  const sl = 100 * cam.scale, bx = pad + 14, by = H - pad - 16;
  if (Math.sin(game.time * 4) > -0.2) { ctx.fillStyle = '#ff4d4d'; circle(ctx, bx + 4, by - 34, 5); ctx.fill(); }
  txt(Lg('위성 SAT-7  ·  실시간', 'SAT-7  ·  LIVE'), bx + 16, by - 34, 11, col, 'left', 800);
  const cx = S.cam ? S.cam.x : cam.x, cy = S.cam ? S.cam.y : cam.y;
  txt(`${ulGridRef(cx, cy)}  ·  ${Math.round(cx)}, ${Math.round(cy)}`, W - pad - 14, by - 2, 11, col, 'right', 800);
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by - 5); ctx.lineTo(bx, by); ctx.lineTo(bx + sl, by); ctx.lineTo(bx + sl, by - 5); ctx.stroke();
  txt('100m', bx + sl / 2, by - 10, 10, col, 'center', 800);
  // 조준원 (커서) : 레이저 크기
  const mr = UPLINK.r * cam.scale, mx = mouse.x, my = mouse.y;
  ctx.strokeStyle = fire ? 'rgba(235,205,255,0.9)' : UL_MAN_COL; ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]); circle(ctx, mx, my, mr); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(mx - mr - 10, my); ctx.lineTo(mx - mr + 6, my); ctx.moveTo(mx + mr - 6, my); ctx.lineTo(mx + mr + 10, my); ctx.moveTo(mx, my - mr - 10); ctx.lineTo(mx, my - mr + 6); ctx.moveTo(mx, my + mr - 6); ctx.lineTo(mx, my + mr + 10); ctx.stroke();
  if (fire) {
    // 빔 → 커서 끈 (빔이 일정한 속도로 따라옴)
    const s = worldToScreen(B.x, B.y, 0), d = Math.hypot(mx - s.x, my - s.y);
    if (d > mr * 0.6) { ctx.strokeStyle = 'rgba(229,196,255,0.55)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(mx, my); ctx.stroke(); ctx.setLineDash([]); }
  }
  // 위쪽 판
  if (!fire) ulTopPanel(Lg('WASD로 시점 조정 · LMB로 레이저 발사', 'WASD to pan camera · Hold LMB to fire'), Lg(`떼면 종료  ·  RMB · M 구역 다시  ·  ESC 끊기  ·  ${Math.max(0, UPLINK.pick - S.pickT).toFixed(0)}초`, `Release to stop  ·  RMB · M re-pick  ·  ESC disconnect  ·  ${Math.max(0, UPLINK.pick - S.pickT).toFixed(0)}s`), 1 - S.pickT / UPLINK.pick);
  else if (B.warn > 0) ulTopPanel(Lg('레이저 충전 중…', 'Charging…'), Lg('놓지 마세요', 'Keep holding'), 1 - B.warn / B.warnMax, '#e5c4ff');
  else {
    const blink = Math.sin(game.time * 12) > 0;
    ulTopPanel(Lg('궤도 레이저 발사 중', 'ORBITAL LASER ACTIVE'), Lg('커서로 이끌기 · 떼면 종료', 'Steer with the cursor · release to stop'), null, blink ? '#ff5d5d' : UL_MAN_COL);
  }
  // 아래 에너지 막대 (16칸)
  const n = 16, cw = 14, gap = 3, tw = n * cw + (n - 1) * gap, x0 = W / 2 - tw / 2, y0 = H - 118;
  const e = fire ? clamp(B.t / UPLINK.maxT, 0, 1) : 1, low = e < 0.25;
  panel(x0 - 14, y0 - 24, tw + 28, 48, 4, 0.8);
  txt(Lg('레이저 에너지', 'LASER ENERGY'), x0, y0 - 11, 10, 'rgba(255,255,255,0.6)', 'left', 800);
  txt(`${(fire ? Math.max(0, B.t) : UPLINK.maxT).toFixed(1)}s`, x0 + tw, y0 - 11, 11, low ? '#ff6b6b' : col, 'right', 900);
  segBar(x0, y0 + 2, n, cw, 12, gap, e, low ? '#ff5d5d' : col);
  // 본체가 맞으면 경고
  const lh = p.lastHit;
  if (lh && !lh.remote && game.time - lh.t < 1.2) {
    const w = 260, x = W / 2 - w / 2, y = y0 - 66;
    panel(x, y, w, 30, 4, 0.88); ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x, y, 3, 30);
    txt(Lg('본체가 공격받고 있습니다! (ESC로 끊기)', 'You are under fire! (ESC to disconnect)'), W / 2, y + 15, 12, '#ff8d8d', 'center', 900);
  }
}
