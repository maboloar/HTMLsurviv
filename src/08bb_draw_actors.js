// ================= 차량 · 캐릭터 · 탄환 · 하늘 · 야간/날씨 렌더 =================
// ---------- 차량 ----------
function drawCarTop(col, L, Wd, dead) {
  const hl = L / 2, hw = Wd / 2;
  ctx.fillStyle = dead ? '#2b2725' : shadeHex(col, -30); rrect(ctx, -hl, -hw, L, Wd, 9); ctx.fill();
  ctx.fillStyle = dead ? '#1a1716' : col; rrect(ctx, -hl + 3, -hw + 3, L - 6, Wd - 6, 7); ctx.fill();
  if (dead) return;
  ctx.fillStyle = 'rgba(30,40,55,0.85)'; rrect(ctx, hl * 0.12, -hw + 5, L * 0.18, Wd - 10, 3); ctx.fill(); rrect(ctx, -hl * 0.62, -hw + 6, L * 0.12, Wd - 12, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rrect(ctx, -hl * 0.45, -hw + 5, L * 0.5, Wd - 10, 4); ctx.fill();
  ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 4, -hw + 4, 3, 7); ctx.fillRect(hl - 4, hw - 11, 3, 7);
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-hl + 1, -hw + 4, 3, 6); ctx.fillRect(-hl + 1, hw - 10, 3, 6);
}
function drawVehicleTop(v, D) {
  const hl = D.len / 2, hw = D.wid / 2;
  if (v.dead) { ctx.fillStyle = '#2b2725'; rrect(ctx, -hl, -hw, D.len, D.wid, 6); ctx.fill(); ctx.fillStyle = '#1a1716'; rrect(ctx, -hl + 6, -hw + 4, D.len - 12, D.wid - 8, 4); ctx.fill(); return; }
  if (v.type === 'jeep') {
    ctx.fillStyle = '#151515';
    for (const sx of [-hl + 10, hl - 22]) for (const sy of [-hw - 3, hw - 6]) ctx.fillRect(sx, sy, 13, 9);
    ctx.fillStyle = shadeHex(D.color, -25); rrect(ctx, -hl, -hw, D.len, D.wid, 7); ctx.fill();
    ctx.fillStyle = D.color; rrect(ctx, -hl + 3, -hw + 3, D.len - 6, D.wid - 6, 5); ctx.fill();
    ctx.fillStyle = shadeHex(D.color, 18); rrect(ctx, hl - 24, -hw + 5, 19, D.wid - 10, 4); ctx.fill();
    ctx.fillStyle = 'rgba(160,215,240,0.85)'; ctx.fillRect(hl - 30, -hw + 5, 5, D.wid - 10);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, -hl + 8, -hw + 6, D.len - 42, D.wid - 12, 4); ctx.fill();
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-hl + 22, -hw + 3, 4, D.wid - 6);
    ctx.fillStyle = '#222'; circle(ctx, -hl + 1, 0, 8); ctx.fill();
    ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 3, -hw + 4, 3, 6); ctx.fillRect(hl - 3, hw - 10, 3, 6);
  } else if (v.type === 'sports') {
    ctx.fillStyle = '#111'; for (const sx of [-hl + 8, hl - 22]) for (const sy of [-hw - 2, hw - 6]) ctx.fillRect(sx, sy, 14, 8);
    ctx.fillStyle = shadeHex(D.color, -35); rrect(ctx, -hl, -hw, D.len, D.wid, 12); ctx.fill();
    ctx.fillStyle = D.color; ctx.beginPath(); ctx.moveTo(hl - 2, -hw + 6); ctx.quadraticCurveTo(hl + 2, 0, hl - 2, hw - 6); ctx.lineTo(-hl + 4, hw - 3); ctx.lineTo(-hl + 4, -hw + 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b1d22'; rrect(ctx, -hl * 0.35, -hw + 6, D.len * 0.42, D.wid - 12, 6); ctx.fill();
    ctx.fillStyle = 'rgba(140,200,240,0.55)'; rrect(ctx, hl * 0.04, -hw + 7, D.len * 0.12, D.wid - 14, 4); ctx.fill();
    ctx.fillStyle = '#111'; ctx.fillRect(-hl * 0.95, -6, 6, 12); ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(-hl + 2, -hw + 2, 6, D.wid - 4);
    ctx.fillStyle = 'rgba(20,20,20,0.75)'; ctx.fillRect(-hl * 0.95, -3, D.len * 0.95, 2.5); ctx.fillRect(-hl * 0.95, 1, D.len * 0.95, 2.5);
    ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 5, -hw + 6, 4, 5); ctx.fillRect(hl - 5, hw - 11, 4, 5);
  } else if (v.type === 'buggy') {
    ctx.fillStyle = '#111'; for (const sx of [-hl + 2, hl - 20]) for (const sy of [-hw - 4, hw - 8]) { rrect(ctx, sx, sy, 18, 12, 4); ctx.fill(); }
    ctx.fillStyle = shadeHex(D.color, -30); rrect(ctx, -hl + 6, -hw + 6, D.len - 12, D.wid - 12, 5); ctx.fill();
    ctx.fillStyle = D.color; rrect(ctx, hl * 0.2, -hw + 7, hl * 0.7, D.wid - 14, 4); ctx.fill();
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 3.5; ctx.strokeRect(-hl * 0.55, -hw + 6, D.len * 0.55, D.wid - 12);
    ctx.beginPath(); ctx.moveTo(-hl * 0.55, -hw + 6); ctx.lineTo(hl * 0.0, hw - 6); ctx.moveTo(-hl * 0.55, hw - 6); ctx.lineTo(hl * 0.0, -hw + 6); ctx.stroke();
    ctx.fillStyle = '#3a3a3a'; circle(ctx, -hl + 4, 0, 6); ctx.fill();
    ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 6, -5, 4, 10);
  } else if (v.type === 'apc') {
    // 장갑차: 바퀴 8개, 경사진 장갑, 위쪽 해치
    ctx.fillStyle = '#151515'; for (const sx of [-hl + 8, -hl + 28, hl - 42, hl - 22]) for (const sy of [-hw - 4, hw - 6]) { rrect(ctx, sx, sy, 15, 10, 3); ctx.fill(); }
    ctx.fillStyle = shadeHex(D.color, -32); ctx.beginPath(); ctx.moveTo(hl, -hw + 10); ctx.lineTo(hl - 14, -hw); ctx.lineTo(-hl + 4, -hw); ctx.lineTo(-hl, -hw + 4); ctx.lineTo(-hl, hw - 4); ctx.lineTo(-hl + 4, hw); ctx.lineTo(hl - 14, hw); ctx.lineTo(hl, hw - 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = D.color; ctx.beginPath(); ctx.moveTo(hl - 6, -hw + 11); ctx.lineTo(hl - 17, -hw + 5); ctx.lineTo(-hl + 6, -hw + 5); ctx.lineTo(-hl + 6, hw - 5); ctx.lineTo(hl - 17, hw - 5); ctx.lineTo(hl - 6, hw - 11); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; for (const x of [-hl + 24, -hl + 46, hl - 30]) { ctx.beginPath(); ctx.moveTo(x, -hw + 5); ctx.lineTo(x, hw - 5); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(hl - 22, -hw + 9, 4, 8); ctx.fillRect(hl - 22, hw - 17, 4, 8);   // 시야창
    ctx.fillStyle = shadeHex(D.color, 14); circle(ctx, -hl * 0.25, 0, 9); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 4, -hw + 12, 3, 5); ctx.fillRect(hl - 4, hw - 17, 3, 5);
  } else if (v.type === 'mgtruck' || v.type === 'misl') {
    // 픽업 트럭 (기관총) / 군용 트럭 (미사일): 앞 운전석 + 뒤 짐칸 (포탑은 drawVehTurret)
    const mil = v.type === 'misl';
    ctx.fillStyle = '#151515'; for (const sx of [-hl + 8, hl - 24]) for (const sy of [-hw - 3, hw - 6]) ctx.fillRect(sx, sy, 15, 9);
    if (mil) for (const sy of [-hw - 3, hw - 6]) ctx.fillRect(-hl + 26, sy, 15, 9);
    ctx.fillStyle = shadeHex(D.color, -28); rrect(ctx, -hl, -hw, D.len, D.wid, 5); ctx.fill();
    ctx.fillStyle = D.color; rrect(ctx, hl * 0.18, -hw + 3, hl * 0.78, D.wid - 6, 4); ctx.fill();   // 운전석
    ctx.fillStyle = 'rgba(160,215,240,0.85)'; ctx.fillRect(hl * 0.62, -hw + 5, 5, D.wid - 10);
    ctx.fillStyle = shadeHex(D.color, -12); ctx.fillRect(-hl + 3, -hw + 3, hl * 1.1, D.wid - 6);   // 짐칸
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(-hl + 3, -hw + 3, hl * 1.1, D.wid - 6);
    if (!mil) { ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { const x = -hl + 3 + hl * 1.1 * i / 4; ctx.beginPath(); ctx.moveTo(x, -hw + 4); ctx.lineTo(x, hw - 4); ctx.stroke(); } }
    ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 3, -hw + 4, 3, 6); ctx.fillRect(hl - 3, hw - 10, 3, 6);
  } else {
    ctx.fillStyle = '#151515'; rrect(ctx, hl - 16, -4, 16, 8, 3); ctx.fill(); rrect(ctx, -hl, -4.5, 16, 9, 3); ctx.fill();
    ctx.fillStyle = shadeHex(D.color, -30); rrect(ctx, -hl + 10, -hw + 2, D.len - 22, D.wid - 4, 6); ctx.fill();
    ctx.fillStyle = D.color; rrect(ctx, -hl + 12, -hw + 4, D.len - 26, D.wid - 8, 5); ctx.fill();
    ctx.fillStyle = '#222'; rrect(ctx, -hl + 12, -4, 16, 8, 3); ctx.fill();
    ctx.strokeStyle = '#bbb'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hl - 14, -hw - 1); ctx.lineTo(hl - 14, hw + 1); ctx.stroke();
    ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 3, -2, 3, 4);
  }
}
// ---------- 2.5D 차량 모델 ----------
// body: 차체 아래·위 높이 · cab: 지붕이 있는 객실 [앞, 뒤, 높이] (차 길이 비율) · wheels: 바퀴 위치(길이 비율)·반지름
const VEH3 = {
  jeep:    { body: [6, 17], cab: [0.22, -0.55, 30], wheels: [0.6, -0.6], r: 9 },
  sports:  { body: [5, 12], cab: [0.18, -0.4, 19], wheels: [0.6, -0.62], r: 8, low: true },
  buggy:   { body: [7, 13], cage: [0.05, -0.55, 25], wheels: [0.66, -0.66], r: 10 },
  apc:     { body: [7, 27], wheels: [0.62, 0.2, -0.2, -0.62], r: 9 },
  mgtruck: { body: [6, 16], cab: [0.92, 0.18, 28], bed: 22, wheels: [0.62, -0.62], r: 9 },
  misl:    { body: [6, 18], cab: [0.95, 0.2, 30], wheels: [0.62, -0.2, -0.62], r: 9 },
};
const LIGHT3 = { x: -0.55, y: -0.83 };
// 한 상자의 보이는 옆면 (월드 좌표 사각형 pts, 아래 zb ~ 위 zt). 면 방향에 따라 밝기가 다름
function sides3(pts, zb, zt, col, glass) {
  const T = P3.T, cx = (pts[0][0] + pts[2][0]) / 2, cy = (pts[0][1] + pts[2][1]) / 2;
  for (let i = 0; i < 4; i++) {
    const a = pts[i], b = pts[(i + 1) % 4];
    let nx = b[1] - a[1], ny = -(b[0] - a[0]);
    const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
    if (ny <= 0.02) continue;
    const lit = nx * LIGHT3.x + ny * LIGHT3.y;   // -1(그늘) ~ 1(빛)
    ctx.fillStyle = shadeHex(col, Math.round(-30 + lit * 22));
    ctx.beginPath(); ctx.moveTo(a[0], a[1] - zb * T); ctx.lineTo(b[0], b[1] - zb * T); ctx.lineTo(b[0], b[1] - zt * T); ctx.lineTo(a[0], a[1] - zt * T); ctx.closePath(); ctx.fill();
    if (glass && zt - zb > 6) {   // 옆 유리창
      const g0 = zb + (zt - zb) * 0.3, g1 = zt - 2.5, t0 = 0.08, t1 = 0.92;
      const p = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - z * T];
      const q = [p(t0, g0), p(t1, g0), p(t1, g1), p(t0, g1)];
      ctx.fillStyle = lit > 0 ? 'rgba(120,165,195,0.95)' : 'rgba(52,70,88,0.95)';
      ctx.beginPath(); q.forEach((w, j) => j ? ctx.lineTo(w[0], w[1]) : ctx.moveTo(w[0], w[1])); ctx.closePath(); ctx.fill();
    }
  }
}
// 바퀴: 옆면에 세워진 원판 (dirX, dirY = 차 진행 방향)
function wheel3(x, y, z, r, dx, dy, spin) {
  const T = P3.T;
  // 타이어 두께: 옆으로 조금 비켜 한 번 더 (위에서 보면 폭이 보임)
  ctx.save(); ctx.transform(dx, dy, 0, -T, x - dy * 2.5, y + dx * 2.5 - z * T); ctx.fillStyle = '#0c0c0c'; circle(ctx, 0, 0, r); ctx.fill(); ctx.restore();
  ctx.save(); ctx.transform(dx, dy, 0, -T, x, y - z * T);
  ctx.fillStyle = '#141414'; circle(ctx, 0, 0, r); ctx.fill();
  ctx.fillStyle = '#5d6168'; circle(ctx, 0, 0, r * 0.5); ctx.fill();
  ctx.strokeStyle = '#2a2d31'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(Math.cos(spin) * r * 0.5, Math.sin(spin) * r * 0.5); ctx.lineTo(-Math.cos(spin) * r * 0.5, -Math.sin(spin) * r * 0.5); ctx.stroke();
  ctx.restore();
}
function rectPts(v, x0, x1, y0, y1) {
  const c = Math.cos(v.angle), s = Math.sin(v.angle);
  return [[x1, y1], [x0, y1], [x0, y0], [x1, y0]].map(q => [v.x + c * q[0] - s * q[1], v.y + s * q[0] + c * q[1]]);
}
// 오토바이: 세워진 두 바퀴, 가는 차체, 연료통·안장, 앞 포크와 핸들
function drawMoto3D(v, D, z) {
  const T = P3.T, c = Math.cos(v.angle), s = Math.sin(v.angle), hl = D.len / 2, r = 9;
  const P = (lx, ly, lz) => [v.x + c * lx - s * ly, v.y + s * lx + c * ly - (z + lz) * T];
  v.spin = (v.spin || 0) + (v.fwd || 0) * 0.0006;
  const fx = hl * 0.62, rx = -hl * 0.6;
  // 바퀴 (뒤 → 앞)
  for (const wx of [rx, fx]) wheel3(v.x + c * wx, v.y + s * wx, z + r, r, c, s, v.spin);
  if (v.dead) { const q = P(0, 0, 8); ctx.fillStyle = '#2b2725'; circle(ctx, q[0], q[1], 8); ctx.fill(); return; }
  // 배기관
  ctx.strokeStyle = '#9aa0a8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  let a1 = P(-hl * 0.55, 5, 8), a2 = P(hl * 0.05, 5, 7); ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
  // 차체 상자 (엔진·프레임)
  sides3(rectPts(v, -hl * 0.15, hl * 0.22, -5.5, 5.5).map(q => [q[0], q[1] - z * T]), 6, 14, '#6d737b');   // 엔진
  sides3(rectPts(v, -hl * 0.45, hl * 0.38, -3.5, 3.5).map(q => [q[0], q[1] - z * T]), 13, 19, shadeHex(D.color, -45));   // 프레임
  // 앞 포크: 앞바퀴 축 → 핸들
  ctx.strokeStyle = '#b9bec5'; ctx.lineWidth = 2.6;
  for (const sy of [-3, 3]) { a1 = P(fx, sy, r); a2 = P(hl * 0.44, sy, 25); ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke(); }
  // 윗면: 연료통(차 색) + 안장(검정)
  ctx.save(); ctx.translate(v.x, v.y - (z + 19) * T); ctx.rotate(v.angle);
  ctx.fillStyle = '#1b1c1f'; rrect(ctx, -hl * 0.5, -4.5, hl * 0.5, 9, 4); ctx.fill();   // 안장
  ctx.fillStyle = D.color; ctx.beginPath(); ctx.ellipse(hl * 0.2, 0, hl * 0.24, 6.5, 0, 0, TAU); ctx.fill();   // 연료통
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(hl * 0.22, -2.5, hl * 0.12, 1.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = shadeHex(D.color, -30); rrect(ctx, -hl * 0.62, -4, hl * 0.18, 8, 3); ctx.fill();   // 뒤 펜더
  ctx.restore();
  // 핸들바 + 전조등
  ctx.strokeStyle = '#2a2d31'; ctx.lineWidth = 3;
  a1 = P(hl * 0.44, -11, 26); a2 = P(hl * 0.44, 11, 26); ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
  ctx.lineCap = 'butt';
  const hlp = P(hl * 0.52, 0, 21); ctx.fillStyle = '#fff7c2'; circle(ctx, hlp[0], hlp[1], 3.2); ctx.fill();
}
// 볼록 기둥/뿔대: 아래 다각형 b(zb) → 위 다각형 t(zt). 화면에 투영한 면의 감김 방향으로 보이는 면만 그림 (비스듬한 면도 정확)
function prism3(v, z, b, t, zb, zt, col, face) {
  const T = P3.T, c = Math.cos(v.angle), s = Math.sin(v.angle), n = b.length;
  const S = (p, lz) => [v.x + c * p[0] - s * p[1], v.y + s * p[0] + c * p[1] - (z + lz) * T];
  const B = b.map(p => S(p, zb)), U = t.map(p => S(p, zt));
  let ref = 0; for (let i = 0; i < n; i++) { const a = U[i], d = U[(i + 1) % n]; ref += a[0] * d[1] - d[0] * a[1]; }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, q = [B[i], B[j], U[j], U[i]];
    let ar = 0; for (let k = 0; k < 4; k++) { const a = q[k], d = q[(k + 1) % 4]; ar += a[0] * d[1] - d[0] * a[1]; }
    if (ar * ref <= 0) continue;
    // 빛: 면의 바깥 방향(월드)
    let nx = b[j][1] - b[i][1], ny = -(b[j][0] - b[i][0]); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const mx = (b[i][0] + b[j][0]) / 2, my = (b[i][1] + b[j][1]) / 2; if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    const lit = (c * nx - s * ny) * LIGHT3.x + (s * nx + c * ny) * LIGHT3.y;
    ctx.fillStyle = shadeHex(col, Math.round(-28 + lit * 24));
    ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]); ctx.closePath(); ctx.fill();
    if (face) face(i, q, lit);
  }
}
// 스포츠카: 낮은 쐐기 차체, 앞쪽이 좁아지는 모서리, 비스듬한 앞유리, 앞면 전조등·공기 흡입구·립, 뒤 날개
function drawSports3D(v, D, z) {
  const T = P3.T, hl = D.len / 2, hw = D.wid / 2, c = Math.cos(v.angle), s = Math.sin(v.angle), M = VEH3.sports;
  const base = v.dead ? '#2b2725' : D.color;
  const W = (lx, ly, lz) => [v.x + c * lx - s * ly, v.y + s * lx + c * ly - (z + lz) * T];
  const quad = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
  v.spin = (v.spin || 0) + (v.fwd || 0) * 0.0005;
  const side = c >= 0 ? 1 : -1;
  for (const f of M.wheels) { const lx = hl * f, ly = -side * (hw - 3); wheel3(v.x + c * lx - s * ly, v.y + s * lx + c * ly, z + M.r, M.r, c, s, v.spin); }
  // 차체: 아래는 조금 좁고(옆 치마) 위는 앞이 둥글게 좁아짐
  const body = (k, f) => [[hl, -hw * f], [hl * 0.9, -hw * k], [-hl * 0.94, -hw * k], [-hl, -hw * 0.88 * k], [-hl, hw * 0.88 * k], [-hl * 0.94, hw * k], [hl * 0.9, hw * k], [hl, hw * f]];
  const lo = body(0.94, 0.62), hi = body(1, 0.7);
  prism3(v, z, lo, hi, 3, 9, base, (i, q, lit) => {
    if (v.dead) return;
    if (i === 7) {   // 앞면: 공기 흡입구(검정) + 아래 립
      const P = (u, w) => [q[0][0] + (q[1][0] - q[0][0]) * u + (q[3][0] - q[0][0]) * w + ((q[2][0] - q[1][0]) - (q[3][0] - q[0][0])) * u * w, q[0][1] + (q[1][1] - q[0][1]) * u + (q[3][1] - q[0][1]) * w + ((q[2][1] - q[1][1]) - (q[3][1] - q[0][1])) * u * w];
      quad([P(0.18, 0.25), P(0.82, 0.25), P(0.78, 0.75), P(0.22, 0.75)], '#121316');
      quad([P(0.0, 0), P(1, 0), P(1, 0.16), P(0, 0.16)], '#1c1d20');
    }
    if (i === 3) {   // 뒷면: 미등 띠 + 디퓨저
      const P = (u, w) => [q[0][0] + (q[1][0] - q[0][0]) * u + (q[3][0] - q[0][0]) * w, q[0][1] + (q[1][1] - q[0][1]) * u + (q[3][1] - q[0][1]) * w];
      quad([P(0.05, 0.55), P(0.95, 0.55), P(0.95, 0.85), P(0.05, 0.85)], v.fwd < -20 || v.brake ? '#ff3b3b' : '#a3121a');
      quad([P(0.2, 0), P(0.8, 0), P(0.8, 0.3), P(0.2, 0.3)], '#141414');
    }
  });
  // 보닛·뒷부분: 앞으로 낮아지는 쐐기 (차체 위 9 → 앞 끝 10, 뒤 12)
  const hood = body(1, 0.7).map(p => [p[0], p[1]]);
  prism3(v, z, hood, hood.map(p => [p[0] - (p[0] > 0 ? 1.5 : 0), p[1] * 0.97]), 9, 12, shadeHex(base, 4));
  for (const f of M.wheels) { const lx = hl * f, ly = side * (hw + 1); wheel3(v.x + c * lx - s * ly, v.y + s * lx + c * ly, z + M.r, M.r, c, s, v.spin); }
  // 윗면 그림 (보닛 높이)
  ctx.save(); ctx.translate(v.x, v.y - (z + 12) * T); ctx.rotate(v.angle); drawVehicleTop(v, D); drawVehicleWet(v, D); ctx.restore();
  if (v.dead) return;
  // 앞 전조등: 보닛 앞 모서리에 비스듬한 흰 띠 (위에서도, 앞에서도 보임)
  for (const sg of [-1, 1]) {
    const a = W(hl * 0.97, sg * hw * 0.42, 11.5), b = W(hl * 0.86, sg * hw * 0.88, 11.5), d = W(hl * 0.8, sg * hw * 0.8, 11.5), e = W(hl * 0.92, sg * hw * 0.38, 11.5);
    quad([a, b, d, e], '#fff7c2');
    const f0 = W(hl, sg * hw * 0.42, 8.5), f1 = W(hl * 0.92, sg * hw * 0.86, 8.5);
    ctx.strokeStyle = 'rgba(255,247,194,0.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(f0[0], f0[1]); ctx.lineTo(f1[0], f1[1]); ctx.stroke();
  }
  // 객실: 비스듬한 앞유리와 뒷유리 (뿔대), 옆창은 유리색
  const yb = hw - 5, yt = hw - 8;
  const cb = [[hl * 0.22, -yb], [-hl * 0.42, -yb], [-hl * 0.42, yb], [hl * 0.22, yb]], ct = [[hl * -0.02, -yt], [-hl * 0.3, -yt], [-hl * 0.3, yt], [hl * -0.02, yt]];
  prism3(v, z, cb, ct, 12, 21, base, (i, q, lit) => {
    const glass = lit > 0 ? 'rgba(125,170,200,0.95)' : 'rgba(48,66,84,0.95)';
    const P = (u, w) => [q[0][0] + (q[1][0] - q[0][0]) * u + (q[3][0] - q[0][0]) * w + ((q[2][0] - q[1][0]) - (q[3][0] - q[0][0])) * u * w, q[0][1] + (q[1][1] - q[0][1]) * u + (q[3][1] - q[0][1]) * w + ((q[2][1] - q[1][1]) - (q[3][1] - q[0][1])) * u * w];
    quad([P(0.08, 0.15), P(0.92, 0.15), P(0.9, 0.85), P(0.1, 0.85)], glass);
  });
  ctx.save(); ctx.translate(v.x, v.y - (z + 21) * T); ctx.rotate(v.angle);
  ctx.fillStyle = shadeHex(base, -18); rrect(ctx, -hl * 0.3, -yt, hl * 0.28, yt * 2, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rrect(ctx, -hl * 0.26, -yt + 2, hl * 0.18, 3, 1.5); ctx.fill();
  ctx.restore();
  // 사이드미러
  for (const sg of [-1, 1]) { const m = W(hl * 0.16, sg * (hw + 2), 15); ctx.fillStyle = shadeHex(base, -25); ctx.fillRect(m[0] - 2, m[1] - 1.5, 4, 3); }
  // 뒤 날개: 기둥 두 개 + 가로 날개
  const wx = -hl * 0.86, wz = 19;
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2;
  for (const sg of [-1, 1]) { const a = W(wx, sg * hw * 0.55, 12), b = W(wx, sg * hw * 0.55, wz); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  quad([W(wx + 4, -hw * 0.95, wz), W(wx + 4, hw * 0.95, wz), W(wx - 5, hw * 0.95, wz + 1.5), W(wx - 5, -hw * 0.95, wz + 1.5)], '#1d1e21');
}
function drawCar3D(v, D, z) {
  const T = P3.T, M = VEH3[v.type], hl = D.len / 2, hw = D.wid / 2, c = Math.cos(v.angle), s = Math.sin(v.angle);
  const base = v.dead ? '#2b2725' : D.color, lift0 = pts => pts.map(q => [q[0], q[1] - z * T]);
  v.spin = (v.spin || 0) + (v.fwd || 0) * 0.0005;
  // 차 밑 그늘 + 반대쪽 바퀴 (차체 뒤로 살짝 보임)
  const nyL = c, side = nyL >= 0 ? 1 : -1;   // 왼쪽(+y 로컬) 면이 화면 아래쪽이면 그쪽이 보임
  for (const f of M.wheels) { const lx = hl * f, ly = -side * (hw - 3); wheel3(v.x + c * lx - s * ly, v.y + s * lx + c * ly, z + M.r, M.r, c, s, v.spin); }
  // 차체
  sides3(lift0(rectPts(v, -hl, hl, -hw, hw)), M.body[0], M.body[1], base);
  // 보이는 쪽 바퀴: 차체 옆면 위에
  for (const f of M.wheels) { const lx = hl * f, ly = side * (hw + 1); wheel3(v.x + c * lx - s * ly, v.y + s * lx + c * ly, z + M.r, M.r, c, s, v.spin); }
  // 차체 윗면 (기존 위에서 본 그림을 차체 높이에)
  ctx.save(); ctx.translate(v.x, v.y - (z + M.body[1]) * T); ctx.rotate(v.angle); drawVehicleTop(v, D); drawVehicleWet(v, D); ctx.restore();
  if (v.dead) return;
  // 짐칸 옆벽 (트럭)
  if (M.bed) {
    const x0 = -hl + 3, x1 = -hl + 3 + hl * 1.1;
    for (const y of [-hw + 3, hw - 5]) sides3(lift0(rectPts(v, x0, x1, y, y + 2)), M.body[1], M.bed, shadeHex(base, -10));
    sides3(lift0(rectPts(v, x0, x0 + 2, -hw + 3, hw - 3)), M.body[1], M.bed, shadeHex(base, -10));
  }
  // 객실: 유리창이 있는 옆면 + 지붕
  if (M.cab) {
    const x1 = hl * M.cab[0], x0 = hl * M.cab[1], top = M.cab[2], in1 = 4;
    const cp = lift0(rectPts(v, x0, x1 - 6, -hw + in1, hw - in1));
    sides3(cp, M.body[1], top, base, true);
    // 앞유리: 객실 앞면을 비스듬히 (윗면 앞쪽 띠)
    ctx.save(); ctx.translate(v.x, v.y - (z + top) * T); ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(60,85,110,0.95)'; rrect(ctx, x1 - 12, -hw + in1, 8, D.wid - in1 * 2, 2); ctx.fill();
    ctx.fillStyle = shadeHex(base, 10); rrect(ctx, x0, -hw + in1, x1 - x0 - 12, D.wid - in1 * 2, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rrect(ctx, x0 + 3, -hw + in1 + 2, (x1 - x0 - 12) * 0.6, 4, 2); ctx.fill();
    ctx.restore();
  }
  // 롤케이지 (버기)
  if (M.cage) {
    const x1 = hl * M.cage[0], x0 = hl * M.cage[1], y = hw - 6, zt = M.cage[2], zb = M.body[1];
    const P = (lx, ly, lz) => [v.x + c * lx - s * ly, v.y + s * lx + c * ly - (z + lz) * T];
    ctx.strokeStyle = '#26282b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const L = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
    for (const lx of [x0, x1]) for (const ly of [-y, y]) L(P(lx, ly, zb), P(lx, ly, zt));
    L(P(x0, -y, zt), P(x1, -y, zt)); L(P(x0, y, zt), P(x1, y, zt)); L(P(x0, -y, zt), P(x0, y, zt)); L(P(x1, -y, zt), P(x1, y, zt));
    L(P(x0, -y, zt), P(x1, y, zt));
    ctx.lineCap = 'butt';
    // 좌석
    ctx.save(); ctx.translate(v.x, v.y - (z + zb + 3) * T); ctx.rotate(v.angle); ctx.fillStyle = '#222'; rrect(ctx, x0 + 6, -hw + 9, 12, D.wid - 18, 3); ctx.fill(); ctx.restore();
  }
}
function drawVehicle(v, k) {
  // 가라앉는 차: 멀쩡한 모습으로 그리되 점점 물빛에 잠기며 작아짐
  if (v.sunk != null) {
    if (v.sunkDraw) return;
    const q = clamp(v.sunk, 0, 1), sp0 = wts(v.x, v.y), sx = sp0.x, sy = sp0.y, Dk = VEHICLES[v.type];
    ctx.save(); ctx.globalAlpha = (1 - q) * 0.95;
    ctx.translate(sx, sy); ctx.scale(1 - q * 0.18, 1 - q * 0.18); ctx.translate(-sx, -sy);
    v.dead = false; v.sunkDraw = true; v.z = 0;
    try { drawVehicle(v, k); } finally { v.dead = true; v.sunkDraw = false; }
    ctx.restore();
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(v.angle);
    ctx.fillStyle = `rgba(40,110,170,${0.25 + q * 0.55})`; rrect(ctx, -Dk.len / 2 - 4, -Dk.wid / 2 - 4, Dk.len + 8, Dk.wid + 8, 8); ctx.fill();
    ctx.strokeStyle = `rgba(220,240,255,${0.55 * (1 - q)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, Dk.len / 2 + 8 + q * 30, Dk.wid / 2 + 8 + q * 30, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    return;
  }
  const D = VEHICLES[v.type], hl = D.len / 2, hw = D.wid / 2, wc = D.boat || D.hover, z = (v.z || 0) + (wc && v.onWater ? Math.sin(v.bob || 0) * 1.6 - (D.boat ? 6 : 0) : 0), Hh = D.vh, T = P3.T;
  const c = Math.cos(v.angle), s = Math.sin(v.angle);
  const sc = 1 + z * 0.0016 * (1 - P3.k3);
  // 2.5D 입체 모델
  if (T > 1e-3 && D.boat) {
    drawBoat3D(v, D, z);
    if (v.driver && v.driver.alive) { ctx.save(); lift(z + Hh - 2); drawBody(v.driver, 0.88, true); ctx.restore(); }
    drawDriveByArm(v, D, z);   // 제트스키·고속정: 2.5D에서도 팔과 총
    if (D.gun) drawBoatTurret(v, D, z);
    return;
  }
  if (T > 1e-3 && v.type === 'hover') {
    drawHover3D(v, D, z);
    if (v.driver && v.driver.alive) { ctx.save(); lift(z + 16); drawBody(v.driver, 0.88, true); ctx.restore(); }
    drawDriveByArm(v, D, z);
    return;
  }
  if (T > 1e-3 && !wc && (v.type === 'moto' || VEH3[v.type])) {
    const moto = v.type === 'moto', ride = moto ? 18 : v.type === 'sports' ? 14 : (VEH3[v.type].cab ? VEH3[v.type].cab[2] - 6 : VEH3[v.type].body[1] + 6);
    if (moto) drawMoto3D(v, D, z); else if (v.type === 'sports') drawSports3D(v, D, z); else drawCar3D(v, D, z);
    if (v.driver && v.driver.alive) { ctx.save(); lift(z + ride); drawBody(v.driver, 0.88, true); ctx.restore(); }
    drawDriveByArm(v, D, z);
    if (D.wpn) drawVehTurret(v, D, z);
    return;
  }
  if (T > 1e-3) {
    const pts = [[hl, hw], [-hl, hw], [-hl, -hw], [hl, -hw]].map(q => [v.x + c * q[0] - s * q[1], v.y + s * q[0] + c * q[1]]);
    const zb = z + 5, zt = z + Hh;
    // 바퀴
    ctx.fillStyle = wc ? 'rgba(0,0,0,0)' : '#111';
    for (const q of [[hl * 0.65, hw], [hl * 0.65, -hw], [-hl * 0.65, hw], [-hl * 0.65, -hw]]) { const wx = v.x + c * q[0] - s * q[1], wy = v.y + s * q[0] + c * q[1]; ctx.beginPath(); ctx.ellipse(wx, wy - (z + 7) * T, 7, 7, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = v.dead ? '#1d1a19' : v.type === 'hover' ? '#1d1f22' : shadeHex(D.color, -55);   // 호버크래프트 옆면은 고무 스커트
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4];
      const ny = -(b[0] - a[0]), mx = (a[0] + b[0]) / 2 - v.x, my = (a[1] + b[1]) / 2 - v.y, nx = b[1] - a[1];
      const sg = (nx * mx + ny * my) > 0 ? 1 : -1;
      if (ny * sg <= 0) continue;
      ctx.beginPath(); ctx.moveTo(a[0], a[1] - zb * T); ctx.lineTo(b[0], b[1] - zb * T); ctx.lineTo(b[0], b[1] - zt * T); ctx.lineTo(a[0], a[1] - zt * T); ctx.closePath(); ctx.fill();
    }
  }
  ctx.save(); ctx.translate(v.x, v.y - (z + Hh) * T); ctx.rotate(v.angle); if (sc !== 1) ctx.scale(sc, sc);
  if (wc) drawBoatTop(v, D); else { drawVehicleTop(v, D); drawVehicleWet(v, D); }
  ctx.restore();
  if (v.driver && v.driver.alive) { ctx.save(); lift(z + Hh - 2); if (sc !== 1) { ctx.translate(v.x, v.y); ctx.scale(sc, sc); ctx.translate(-v.x, -v.y); } drawBody(v.driver, 0.88, true); ctx.restore(); }
  drawDriveByArm(v, D, z);
  if (D.gun) drawBoatTurret(v, D, z);
  if (D.wpn) drawVehTurret(v, D, z);
}
// 드라이브바이 사격 시 차량별 창문/측면으로 팔과 총을 내민 그래픽 (2D & 2.5D 공용)
function drawDriveByArm(v, D, z) {
  const drv = v.driver;
  if (!drv || !drv.alive || v.dead || typeof canDriveByVeh !== 'function' || !canDriveByVeh(v)) return;
  const g = driveByGun(drv);
  if (!g) return;
  const G = GUNS[g.id];
  const aim = drv.dbAim != null ? drv.dbAim : v.angle;
  const pose = driveByPose(v, D, drv, aim);
  const ap = pose.A, T = P3.T, gz = (z || 0) + (T > 1e-3 ? ap.z3 : 0);
  const kick = (drv.recoilT || 0) * 4;
  ctx.save();
  lift(gz);
  if (ap.cabin) {
    // 창틀 열림 음영 (운전자 쪽 측면 유리창)
    const cs = Math.cos(v.angle), sn = Math.sin(v.angle), wx = v.x + cs * ap.lx - sn * ((ap.ly - 1) * pose.side), wy = v.y + sn * ap.lx + cs * ((ap.ly - 1) * pose.side);
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(12,16,22,0.85)'; ctx.fillRect(-7, -1.8, 14, 3.6);
    ctx.restore();
  }
  ctx.translate(pose.x, pose.y);
  ctx.rotate(aim);
  // 창 밖으로 자연스럽게 뻗은 어깨 · 소매 · 전완 + 손
  const reach = G.cls === 'smg' ? 14 : 11;
  ctx.lineCap = 'round';
  ctx.fillStyle = shadeHex(drv.outfit, -16); circle(ctx, -1, 0, 4.6); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.48)'; ctx.lineWidth = 8.0;
  ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(reach * 0.45, 1.2); ctx.lineTo(reach - kick * 0.5, 0); ctx.stroke();
  ctx.strokeStyle = drv.outfit; ctx.lineWidth = 5.6;
  ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(reach * 0.45, 1.2); ctx.lineTo(reach * 0.72 - kick * 0.5, 0.3); ctx.stroke();
  // 손
  drawHand(reach - kick * 0.6, 0, drv.skin, 4.5);
  // 총신 (손잡이 위치에 맞춰 앞으로)
  const gx = reach - 1 - kick, gl = Math.max(13, G.len * 0.8), gw = Math.max(4.5, G.w * 0.85);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(gx - 1, -gw / 2 - 1, gl + 2, gw + 2);
  ctx.fillStyle = G.color; ctx.fillRect(gx, -gw / 2, gl, gw);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(gx + gl - 5, -gw / 2, 5, gw);
  if (drv.flashT > 0) {
    const mx = gx + gl + 2, k = clamp(drv.flashT / 0.06, 0, 1);
    ctx.globalCompositeOperation = 'lighter';
    if (ASSETS && ASSETS.glow) ctx.drawImage(ASSETS.glow, mx - 18 * k, -18 * k, 36 * k, 36 * k);
    ctx.fillStyle = 'rgba(255,230,150,0.95)';
    ctx.beginPath(); ctx.moveTo(mx - 2, -4); ctx.lineTo(mx + 14 * k, 0); ctx.lineTo(mx - 2, 4); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}
function drawGrenade(g) {
  const sc = 1 + g.z / 120 * (1 - P3.k3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; circle(ctx, g.x + 3 + g.z * 0.3 * (1 - P3.k3), g.y + 4 + g.z * 0.4 * (1 - P3.k3), 6); ctx.fill();
  ctx.save(); lift(g.z + 6); ctx.translate(g.x, g.y); ctx.scale(sc, sc); ctx.rotate(g.rot);
  if (drawOrdGrenade(g)) { /* 새 투척물 */ }
  else if (g.type === 'frag') {
    ctx.fillStyle = '#4d5e34'; circle(ctx, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#1f2614'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#9aa'; ctx.fillRect(-2, -10, 4, 4);
    if (g.fuse < 1.2 ? Math.sin(game.time * 30) > 0 : Math.sin(game.time * 10) > 0.3) { ctx.fillStyle = 'rgba(255,60,60,0.9)'; circle(ctx, 0, 0, 2.6); ctx.fill(); }
  } else { ctx.fillStyle = '#8f99a3'; ctx.fillRect(-5, -8, 10, 16); ctx.fillStyle = '#e9edf2'; ctx.fillRect(-5, -2, 10, 4); }
  ctx.restore();
}

// ---------- 캐릭터 ----------
function drawHand(x, y, skin, r) { ctx.fillStyle = skin; circle(ctx, x, y, r || 6.6); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke(); }
function drawBody(e, sc, inVehicle) {
  const a = e.angle;
  ctx.save(); ctx.translate(e.x, e.y); if (sc !== 1) ctx.scale(sc, sc);
  if (e.toyT > 0) { const k = e.toyT / 0.45, w = Math.sin(k * 22) * 0.2 * k; ctx.scale(1 + w, 1 - w); }   // 장난감 총에 맞으면 말랑하게 출렁
  const ca = Math.cos(a), sa = Math.sin(a);
  if (e.inv.pack > 0 && !inVehicle) { ctx.fillStyle = PACK_COL[e.inv.pack]; circle(ctx, -ca * PR * 0.72, -sa * PR * 0.72, PR * 0.66); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke(); }
  if (e.inv.melee !== 'fists' && e.inv.melee !== 'pan' && e.slot !== 2 && !inVehicle) { ctx.save(); ctx.translate(-ca * PR * 0.55, -sa * PR * 0.55); ctx.rotate(a + 2.4); drawMeleeWeapon(e.inv.melee, 20); ctx.restore(); }
  if (e.inv.melee === 'pan' && e.slot !== 2 && !inVehicle) { ctx.fillStyle = '#2b2f36'; circle(ctx, -ca * PR * 0.8, -sa * PR * 0.8, PR * 0.62); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.rotate(a);
  const g = curGun(e), kick = e.recoilT * 5;
  if (!inVehicle && e.slot < 2 && g && !e.heal) {
    const G = GUNS[g.id];
    // 쌍권총: 양손에 한 자루씩 (방금 쏜 손만 반동)
    for (const oy of g.dual ? [-8, 8] : [0]) {
      const x0 = PR * 0.35 - (g.dual && (oy > 0) !== !!e.hand ? kick * 0.2 : kick);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x0 - 1, oy - G.w / 2 - 1, G.len + PR * 0.65 + 2, G.w + 2);
      ctx.fillStyle = G.color; ctx.fillRect(x0, oy - G.w / 2, G.len + PR * 0.65, G.w);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 + G.len + PR * 0.65 - 6, oy - G.w / 2, 6, G.w);
    }
    const x0 = PR * 0.35 - kick;
    if (G.cls === 'sniper' || G.cls === 'dmr') { ctx.fillStyle = '#1d1f22'; ctx.fillRect(x0 + PR * 0.5, -G.w / 2 - 3, 14, 3); }
    // 리볼버: 불룩한 원통 탄창 + 홈, 뒤쪽 공이치기, 가늠쇠
    if (g.id === 'python') for (const oy of g.dual ? [-8, 8] : [0]) {
      const rx = PR * 0.35 - (g.dual && (oy > 0) !== !!e.hand ? kick * 0.2 : kick) + PR * 0.62 + 8, end = rx - PR * 0.62 - 8 + G.len + PR * 0.65;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, rx - 1, oy - G.w / 2 - 3, 10, G.w + 6, 2.5); ctx.fill();
      ctx.fillStyle = '#767c85'; rrect(ctx, rx, oy - G.w / 2 - 2, 8, G.w + 4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(rx + 2.2, oy - G.w / 2 - 1, 1.2, G.w + 2); ctx.fillRect(rx + 4.8, oy - G.w / 2 - 1, 1.2, G.w + 2);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(rx + 9, oy - G.w / 2, end - rx - 10, 1.2);
      ctx.fillStyle = '#2a2d31'; ctx.fillRect(end - 4, oy - G.w / 2 - 1.8, 3, 1.8);
    }
    if (G.missile) { ctx.fillStyle = '#2f3a24'; ctx.fillRect(x0 + PR * 0.3, -G.w / 2 - 4, 18, 4); ctx.fillStyle = g.mag > 0 ? '#ff8a3c' : '#222'; circle(ctx, x0 + G.len + PR * 0.65 - 2, 0, 3.5); ctx.fill(); }
    if (G.rarity >= 3) { ctx.fillStyle = RARITY[Math.min(4, G.rarity)].color; ctx.fillRect(x0 + PR * 0.7, -1, 6, 2); }
  }
  ctx.rotate(-a);
  ctx.fillStyle = e.outfit; circle(ctx, 0, 0, PR); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = 2.5; ctx.stroke();
  if (e.inv.vest) { ctx.strokeStyle = VEST_COL[e.inv.vest]; ctx.lineWidth = 4; circle(ctx, 0, 0, PR - 2.5); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; circle(ctx, -PR * 0.3, -PR * 0.3, PR * 0.45); ctx.fill();
  if (e.inv.helmet) {
    ctx.fillStyle = HELMET_COL[e.inv.helmet]; circle(ctx, -ca * 2, -sa * 2, PR * 0.64); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; circle(ctx, -ca * 2 - 3, -sa * 2 - 3, PR * 0.25); ctx.fill();
  }
  if (e.inv.nvg) {   // 야간투시경: 머리띠 + 앞쪽으로 내민 쌍안 렌즈
    ctx.strokeStyle = '#2b3026'; ctx.lineWidth = 3.5; circle(ctx, 0, 0, PR * 0.62); ctx.stroke();
    ctx.rotate(a);
    ctx.fillStyle = '#2b3026'; ctx.fillRect(PR * 0.35, -PR * 0.5, PR * 0.5, PR);
    for (const s of [-1, 1]) { ctx.fillStyle = '#1b1f18'; circle(ctx, PR * 0.85, s * PR * 0.28, PR * 0.22); ctx.fill(); ctx.fillStyle = MUT.night ? '#7dff8e' : '#3f7a49'; circle(ctx, PR * 0.92, s * PR * 0.28, PR * 0.12); ctx.fill(); }
    ctx.rotate(-a);
  }
  ctx.rotate(a);
  const skin = e.skin;
  if (inVehicle) { drawHand(PR * 0.85, -PR * 0.55, skin); drawHand(PR * 0.85, PR * 0.55, skin); }
  else if (e.heal) {
    const wob = Math.sin(game.time * 12) * 2;
    drawHand(PR * 0.9, -PR * 0.45 + wob, skin); drawHand(PR * 0.9, PR * 0.45 - wob, skin);
    ctx.drawImage(getIcon({ kind: 'heal', id: e.heal.type }), PR * 0.55, -9, 18, 18);
  } else if (e.slot < 2 && g) {
    const G = GUNS[g.id];
    const fy = g.dual ? (e.hand ? 8 : -8) : 0;
    if (g.dual) { drawHand(PR + 2 - (e.hand ? kick * 0.2 : kick), -8, skin); drawHand(PR + 2 - (e.hand ? kick : kick * 0.2), 8, skin); }
    else if (G.cls === 'pistol') { drawHand(PR + 2 - kick, -3, skin); drawHand(PR + 4 - kick, 3, skin); }
    else { drawHand(PR * 0.85 - kick, 5, skin); drawHand(PR * 0.85 + G.len * 0.48 - kick, -1, skin); }
    if (e.flashT > 0) {
      const mx = PR * 0.35 + G.len + PR * 0.65 + 4 - kick, k = e.flashT / 0.06;
      ctx.globalCompositeOperation = 'lighter';
      if (ASSETS && ASSETS.glow) ctx.drawImage(ASSETS.glow, mx - 26 * k, fy - 26 * k, 52 * k, 52 * k);
      ctx.fillStyle = 'rgba(255,230,150,0.95)'; ctx.beginPath(); ctx.moveTo(mx - 3, fy - 5); ctx.lineTo(mx + 18 * k, fy); ctx.lineTo(mx - 3, fy + 5); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  } else if (e.slot === 3) {
    const pull = e.cook ? -6 : 0;
    drawHand(PR * 0.75, -PR * 0.6, skin);
    const throwAnim = e.punchT > 0 ? Math.sin((1 - e.punchT / 0.28) * Math.PI) * 14 : 0;
    const hx = PR * 0.8 + pull + throwAnim, hy = PR * 0.6;
    if (e.inv[e.throwType] > 0 || e.cook) { ctx.fillStyle = ORD[e.cook ? e.cook.type : e.throwType].hand; circle(ctx, hx + 5, hy, 5.5); ctx.fill(); }
    drawHand(hx, hy, skin);
  } else {
    drawMeleeHands(e, skin);
  }
  ctx.rotate(-a);
  if (e.hitFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${clamp(e.hitFlash * 5, 0, 0.7)})`; circle(ctx, 0, 0, PR); ctx.fill(); }
  ctx.restore();
}
const LEG_H = 20;
// 근접 무기 동작: 주먹은 번갈아 뻗기, 단검은 곧게 찌르기, 휘두르는 무기는 호를 그리며, 오함마는 뒤로 젖혔다 내려찍기
function drawMeleeWeapon(id, len, c) {
  c = c || ctx;
  if (id === 'knife') { c.fillStyle = '#3a2d22'; c.fillRect(0, -2.5, 9, 5); c.fillStyle = '#d7dde4'; c.beginPath(); c.moveTo(9, -3); c.lineTo(9 + len, 0); c.lineTo(9, 3); c.closePath(); c.fill(); return; }
  if (id === 'bat') { c.strokeStyle = '#b98a52'; c.lineCap = 'round'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.5, 0); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(len * 0.5, 0); c.lineTo(len, 0); c.stroke(); return; }
  if (id === 'machete') { c.fillStyle = '#2a2a2a'; c.fillRect(0, -2.5, 10, 5); c.fillStyle = '#c3cad2'; c.beginPath(); c.moveTo(10, -3); c.lineTo(len, -5); c.lineTo(len + 3, 1); c.lineTo(10, 3); c.closePath(); c.fill(); return; }
  if (id === 'pan') { c.strokeStyle = '#6b4a2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(13, 0); c.stroke(); c.fillStyle = '#2b2f36'; circle(c, 24, 0, 11); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2; c.stroke(); return; }
  if (id === 'sledge') { c.strokeStyle = '#8a6a46'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke(); c.fillStyle = '#4a4f57'; c.fillRect(len - 4, -9, 12, 18); c.strokeStyle = '#22262b'; c.lineWidth = 1.5; c.strokeRect(len - 4, -9, 12, 18); return; }
  if (id === 'katana') {
    c.fillStyle = '#25282e'; c.fillRect(0, -2.2, 10, 4.4);
    c.fillStyle = '#d4a644'; c.fillRect(9.5, -5.5, 2.6, 11);
    c.strokeStyle = '#cfd8e3'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(12, 0); c.quadraticCurveTo(12 + len * 0.55, -2.5, 12 + len + 4, -4.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(13, -1); c.quadraticCurveTo(12 + len * 0.55, -3.5, 12 + len + 3, -5.2); c.stroke();
  }
}
function drawMeleeHands(e, skin) {
  const id = e.inv.melee, m = MELEE[id], T = e.punchMax || m.swing, p = e.punchT > 0 ? clamp(1 - e.punchT / T, 0, 1) : 0;
  if (m.anim === 'punch') {
    const t = p > 0 ? Math.sin(p * Math.PI) : 0, ext = t * m.reach * 0.75;
    const lx = PR * 0.78 + (e.punchSide < 0 ? ext : 0), rx = PR * 0.78 + (e.punchSide > 0 ? ext : 0);
    const ly = -PR * 0.62 * (e.punchSide < 0 ? 1 - t * 0.7 : 1), ry = PR * 0.62 * (e.punchSide > 0 ? 1 - t * 0.7 : 1);
    drawHand(lx, ly, skin); drawHand(rx, ry, skin); return;
  }
  if (m.anim === 'stab') {
    const t = p > 0 ? Math.sin(p * Math.PI) : 0, hx = PR * 0.8 + t * m.reach * 0.7, hy = PR * 0.45 * (1 - t);
    drawHand(PR * 0.6, -PR * 0.65, skin);
    ctx.save(); ctx.translate(hx, hy); drawMeleeWeapon(id, 16); ctx.restore(); drawHand(hx, hy, skin); return;
  }
  // swing / smash: 손이 몸 둘레를 따라 돌고 무기는 바깥을 향함
  let ang;
  if (m.anim === 'smash') { const wind = m.windup / T; ang = p < wind ? lerp(0.5, 1.5, p / wind) : lerp(1.5, -0.25, Math.min(1, (p - wind) / 0.25)); if (p === 0) ang = 0.55; }
  else { const half = m.arc * 0.55, side = e.punchSide; ang = p === 0 ? 0.6 : side * lerp(half, -half, Math.pow(p, 0.7)); }
  const hx = Math.cos(ang) * PR * 0.85, hy = Math.sin(ang) * PR * 0.85;
  drawHand(Math.cos(ang - 0.9) * PR * 0.7, Math.sin(ang - 0.9) * PR * 0.7, skin);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang * 0.6); drawMeleeWeapon(id, id === 'sledge' ? 30 : id === 'bat' ? 30 : 24); ctx.restore();
  drawHand(hx, hy, skin);
}
function drawPawn(e, vt, z) {
  if (e.dummy) { drawDummy(e, z); return; }
  const T = P3.T;
  let alpha = 1;
  if (isCloaked(e)) {
    if (e === vt) alpha = 0.35 + 0.1 * Math.sin(game.time * 8);
    else { const d = vt ? dist(e.x, e.y, vt.x, vt.y) : 9999; if (d > 240) return; alpha = 0.08 + 0.06 * Math.sin(game.time * 9 + e.id); }
  }
  ctx.globalAlpha = alpha;
  const sc = 1 + z * 0.0012 * (1 - P3.k3);
  if (e.hop && z > 1) { ctx.fillStyle = `rgba(0,0,0,${0.28 - z * 0.003})`; ctx.beginPath(); ctx.ellipse(e.x, e.y, PR * (1 - z * 0.004), PR * 0.8 * (1 - z * 0.004), 0, 0, TAU); ctx.fill(); }
  if (T > 1e-3) {
    ctx.save(); lift(z);
    ctx.fillStyle = shadeHex(e.outfit, -55); ctx.fillRect(e.x - PR * 0.72, e.y - LEG_H * T, PR * 1.44, LEG_H * T); circle(ctx, e.x, e.y, PR * 0.72); ctx.fill();
    ctx.restore();
  }
  ctx.save(); lift(z + LEG_H); drawBody(e, sc, false);
  // 물에 잠김: 바깥부터 물이 차오르듯 어두운 고리 (깊을수록 머리 가까이까지)
  if (e.inWater && z < 1) {
    const k = e.deep ? 1 : clamp(waterDepth(e.x, e.y), 0.15, 1), R = PR + 3, ri = PR * (0.95 - 0.6 * k) + Math.sin(game.time * 3 + e.id) * 0.8;
    ctx.fillStyle = `rgba(14,44,66,${0.3 + 0.35 * k})`;
    ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, TAU); ctx.arc(e.x, e.y, ri, 0, TAU, true); ctx.fill();
    ctx.strokeStyle = `rgba(190,230,255,${0.25 + 0.2 * k})`; ctx.lineWidth = 1.2; circle(ctx, e.x, e.y, ri); ctx.stroke();
  }
  if (e.shieldT > game.time) {
    const k = (e.shieldT - game.time) / LAND_SHIELD;
    ctx.strokeStyle = 'rgba(255,215,110,0.25)'; ctx.lineWidth = 4; circle(ctx, e.x, e.y, PR + 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,110,0.95)'; ctx.beginPath(); ctx.arc(e.x, e.y, PR + 7, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  } else if (e.invulnT > game.time) { ctx.strokeStyle = `rgba(210,150,255,${0.5 + 0.4 * Math.sin(game.time * 20)})`; ctx.lineWidth = 3; circle(ctx, e.x, e.y, PR + 6); ctx.stroke(); }
  if (e.heal) {
    const k = e.heal.t / e.heal.total;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 5; circle(ctx, e.x, e.y, PR + 8); ctx.stroke();
    ctx.strokeStyle = HEALS[e.heal.type].boost ? '#ffcf5c' : '#7dff8a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(e.x, e.y, PR + 8, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  }
  if (e.cook && e === vt && ORD[e.cook.type].cook) {
    const k = clamp(e.cook.t / ORD[e.cook.type].fuse, 0, 1);
    ctx.strokeStyle = `rgba(255,${Math.round(220 - k * 200)},60,0.9)`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(e.x, e.y, PR + 9, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)); ctx.stroke();
  }
  if (e === game.bounty) { ctx.strokeStyle = `rgba(255,207,92,${0.55 + 0.35 * Math.sin(game.time * 6)})`; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); circle(ctx, e.x, e.y, PR + 13); ctx.stroke(); ctx.setLineDash([]); }
  if ((e.parryT || 0) > game.time && e.inv.melee === 'katana' && e.slot === 2) {
    const k = clamp((e.parryT - game.time) / 0.28, 0, 1);
    ctx.strokeStyle = `rgba(255,244,210,${0.35 + 0.55 * k})`; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(e.x, e.y, PR + 12, e.angle - 1.15, e.angle + 1.15); ctx.stroke();
  }
  if ((e.stunT || 0) > game.time) {
    ctx.strokeStyle = 'rgba(159,231,255,0.8)'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const a = game.time * 11 + i * TAU / 3, rx = e.x + Math.cos(a) * (PR + 6), ry = e.y + Math.sin(a) * (PR + 6);
      ctx.beginPath(); ctx.moveTo(rx - 4, ry - 2); ctx.lineTo(rx, ry + 3); ctx.lineTo(rx + 4, ry - 2); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function drawBullets() {
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const T = P3.T;
  for (const b of bullets) {
    const tl = Math.min(b.trav - b.md, b.spd * 0.04);
    if (tl <= 2 || !inView(b.x, b.y, 80)) continue;
    const zo = (b.high ? TOWER_Z + LEG_H + 6 : LEG_H + 6) * T;
    // 쏜 사람이 움직이는 동안 막 나간 총알이 총구에서 떨어져 보이지 않게: 쏜 뒤 움직인 만큼 잠깐 같이 옮겨 그림
    let ox = 0, oy = 0;
    const o = b.owner, age = game.time - (b.t0 === undefined ? -9 : b.t0);
    if (o && o.alive && !b.bounces && age < 0.12) { const k = 1 - age / 0.12; ox = (o.x - b.fx) * k; oy = (o.y - b.fy) * k; }
    const hx = b.x + ox, hy = b.y + oy, x2 = hx - b.vx * tl, y2 = hy - b.vy * tl;
    const G = GUNS[b.wid];
    if (b.rocket) {
      ctx.save(); ctx.translate(hx, hy - zo); ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.fillStyle = '#5f6f46'; rrect(ctx, -10, -3.5, 16, 7, 2); ctx.fill();
      ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.moveTo(6, -3.5); ctx.lineTo(13, 0); ctx.lineTo(6, 3.5); ctx.closePath(); ctx.fill();
      ctx.restore();
      continue;
    }
    ctx.strokeStyle = b.bounces ? 'rgba(255,240,180,0.45)' : b.pierce ? 'rgba(170,215,245,0.65)' : b.stun ? 'rgba(140,225,255,0.65)' : AMMO_GLOW[G.ammo];
    ctx.lineWidth = b.pierce ? 7 : G.cls === 'sniper' ? 6 : 4.5;
    ctx.beginPath(); ctx.moveTo(x2, y2 - zo); ctx.lineTo(hx, hy - zo); ctx.stroke();
    ctx.strokeStyle = b.pierce ? 'rgba(240,248,255,0.98)' : 'rgba(255,250,225,0.95)'; ctx.lineWidth = G.cls === 'sniper' ? 2.4 : 1.7;
    ctx.beginPath(); ctx.moveTo(x2, y2 - zo); ctx.lineTo(hx, hy - zo); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- 높은 레이어: 덤불 / 밀밭 / 나무 꼭대기 / 감시탑 / 구조물 ----------
function drawHigh(vis, vt) {
  const T = P3.T;
  for (const b of world.bushes) {
    if (!inView(b.x, b.y, b.r * 1.3)) continue;
    const inside = vt && vt.bush === b;
    ctx.globalAlpha = inside ? 0.55 : 0.97;
    ctx.save(); lift(14); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    const sz = b.r * 2.35; ctx.drawImage(ASSETS.bushes[b.variant], -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (const f of world.fields) {
    if (f.x > view.x1 || f.x + f.w < view.x0 || f.y > view.yb || f.y + f.h < view.y0) continue;
    const inside = vt && vt.field === f;
    ctx.globalAlpha = inside ? 0.5 : 0.93;
    if (T > 1e-3) { ctx.fillStyle = '#a8862f'; ctx.fillRect(f.x, f.y + f.h - 14 * T, f.w, 14 * T); }
    ctx.save(); lift(14); ctx.fillStyle = pat('wheat'); ctx.fillRect(f.x, f.y, f.w, f.h); ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (const o of vis) {
    if (o.dead || o.type !== 'tree') continue;
    const under = vt && dist2(vt.x, vt.y, o.x, o.y) < (o.canopy * 0.92) ** 2 && !vt.elev;
    const baseA = under ? 0.42 : 0.98;
    const spr = ASSETS.trees[o.kind] || ASSETS.trees.oak, img = spr[o.variant % spr.length];
    const sway = Math.sin(game.time * 0.8 + o.x) * 0.02, sz0 = o.canopy * 2.08;
    if (T > 0.08) {
      // 2.5D 다층 입체 수관(소나무 원추 3단 · 활엽수 둥근 수관 3단 · 야자수 2단 잎)
      const tiers = (o.kind === 'pine' || o.kind === 'snowpine')
        ? [[44, 1.06, 0, 0.96], [67, 0.79, 0.55, 0.98], [89, 0.50, 1.1, 1.0]]
        : o.kind === 'palm'
          ? [[76, 0.98, 0, 0.94], [88, 0.84, 0.48, 0.99]]
          : [[54, 0.96, 0, 0.94], [73, 0.92, 0.65, 0.98], [87, 0.64, 1.3, 0.99]];
      for (const [z, sc, rOff, ak] of tiers) {
        ctx.globalAlpha = baseA * ak;
        ctx.save(); lift(z); ctx.translate(o.x, o.y); ctx.rotate(o.rot + sway + rOff);
        const sz = sz0 * sc;
        ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    } else {
      ctx.globalAlpha = baseA;
      ctx.save(); lift(o.kind === 'oak' ? 74 : 84); ctx.translate(o.x, o.y); ctx.rotate(o.rot + sway);
      ctx.drawImage(img, -sz0 / 2, -sz0 / 2, sz0, sz0);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  for (const t of world.towers) if (inView(t.x, t.y, 200)) drawTower(t, vt);
  for (const o of world.overheads) if (o.x < view.x1 + 50 && o.x + o.w > view.x0 - 50 && o.y < view.yb + 300 && o.y + o.h > view.y0 - 50) drawOverhead(o, vt);
}
function drawTower(t, vt) {
  const T = P3.T, z = TOWER_Z, s = t.s / 2;
  const under = vt && !vt.elev && vt.state === 'ground' && Math.abs(vt.x - t.x) < s + 6 && Math.abs(vt.y - t.y) < s + 6;
  const lx = t.ladder.x, ly = t.ladder.y;
  // 사다리
  ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3;
  if (T > 1e-3) {
    for (const sx of [-9, 9]) { ctx.beginPath(); ctx.moveTo(lx + sx, ly); ctx.lineTo(lx + sx, t.y + s - z * T); ctx.stroke(); }
    ctx.lineWidth = 2; for (let k = 1; k < 10; k++) { const yy = lerp(ly, t.y + s - z * T, k / 10); ctx.beginPath(); ctx.moveTo(lx - 9, yy); ctx.lineTo(lx + 9, yy); ctx.stroke(); }
  } else {
    ctx.fillStyle = 'rgba(60,40,20,0.6)'; ctx.fillRect(lx - 11, t.y + s - 4, 22, ly - t.y - s + 10);
    ctx.lineWidth = 2; for (let yy = t.y + s; yy < ly + 6; yy += 6) { ctx.beginPath(); ctx.moveTo(lx - 10, yy); ctx.lineTo(lx + 10, yy); ctx.stroke(); }
  }
  ctx.globalAlpha = under ? 0.4 : 1;
  if (T > 1e-3) { ctx.fillStyle = '#5a3d22'; ctx.fillRect(t.x - s, t.y + s - z * T, t.s, 12 * T); }
  ctx.save(); lift(z);
  const sc2 = 1 + 0.12 * (1 - P3.k3);
  ctx.translate(t.x, t.y); ctx.scale(sc2, sc2); ctx.translate(-t.x, -t.y);
  ctx.fillStyle = t.light ? '#e9e6df' : pat('planks'); ctx.fillRect(t.x - s, t.y - s, t.s, t.s);
  ctx.strokeStyle = t.light ? '#b8342a' : '#3b2814'; ctx.lineWidth = 6; ctx.strokeRect(t.x - s + 3, t.y - s + 3, t.s - 6, t.s - 6);
  ctx.fillStyle = '#2b1c10'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.fillRect(t.x + a * (s - 6) - 5, t.y + b * (s - 6) - 5, 10, 10); }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(lx - 12, t.y + s - 16, 24, 16);
  ctx.restore();
  ctx.globalAlpha = 1;
  if (t.occupant && t.occupant.alive && t.occupant.elev === t) {
    const e = t.occupant;
    ctx.save(); if (P3.k3 < 1) { const sc3 = 1 + 0.12 * (1 - P3.k3); const yy = e.y - (z) * T; ctx.translate(e.x, yy); ctx.scale(sc3, sc3); ctx.translate(-e.x, -yy); }
    drawPawn(e, vt, z); ctx.restore();
  }
  // 난간 (앞쪽)
  ctx.globalAlpha = under ? 0.4 : 1;
  ctx.save(); lift(z + 22); ctx.strokeStyle = 'rgba(70,45,25,0.9)'; ctx.lineWidth = 4; ctx.strokeRect(t.x - s + 2, t.y - s + 2, t.s - 4, t.s - 4); ctx.restore();
  ctx.globalAlpha = 1;
  if (t.light) {   // 등대: 도는 불빛
    ctx.save(); lift(z + 34);
    const a = game.time * 0.7 + t.x * 0.01, R = 760;
    ctx.fillStyle = `rgba(255,240,180,${MUT.night ? 0.16 : 0.06})`;
    for (const o of [0, Math.PI]) { ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.arc(t.x, t.y, R, a + o - 0.08, a + o + 0.08); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#b8342a'; circle(ctx, t.x, t.y, 13); ctx.fill(); ctx.fillStyle = '#fff3c4'; circle(ctx, t.x, t.y, 7); ctx.fill();
    ctx.restore();
  }
}
function drawOverhead(o, vt) {
  const T = P3.T, under = vt && vt.state === 'ground' && vt.x > o.x && vt.x < o.x + o.w && vt.y > o.y && vt.y < o.y + o.h;
  if (o.kind === 'canopy') {
    for (const [px, py] of [[o.x + 20, o.y + 20], [o.x + o.w - 20, o.y + 20], [o.x + 20, o.y + o.h - 20], [o.x + o.w - 20, o.y + o.h - 20]]) cyl(px, py, 7, o.z, '#9aa0a6');
    ctx.globalAlpha = under ? 0.3 : 0.97;
    if (T > 1e-3) { ctx.fillStyle = shadeHex(o.color, -40); ctx.fillRect(o.x, o.y + o.h - o.z * T, o.w, 14 * T); }
    ctx.save(); lift(o.z);
    ctx.fillStyle = '#e8eaec'; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = o.color; ctx.fillRect(o.x, o.y, o.w, 22); ctx.fillRect(o.x, o.y + o.h - 22, o.w, 22);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3; ctx.strokeRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3);
    ctx.fillStyle = 'rgba(0,0,0,0.08)'; for (let x = o.x + 30; x < o.x + o.w; x += 60) ctx.fillRect(x, o.y + 22, 2, o.h - 44);
    ctx.restore();
  } else {
    // 항구 대형 갠트리 크레인 (지면 레일 + 2.5D A프레임 교각 + 트러스 주형 + 운전실 트롤리 + 흔들리는 컨테이너)
    const ph = game.time * 0.25 + o.x, tx = o.x + o.w * (0.5 + 0.34 * Math.sin(ph)), sway = Math.cos(ph) * 5;
    const legs = [[o.x + 22, o.y + 12], [o.x + o.w - 22, o.y + 12], [o.x + 22, o.y + o.h - 12], [o.x + o.w - 22, o.y + o.h - 12]];
    // 지면 레일 트랙 + 그림자
    ctx.globalAlpha = 0.85;
    for (const ry of [o.y + 10, o.y + o.h - 14]) {
      ctx.fillStyle = '#363c44'; ctx.fillRect(o.x - 16, ry - 4, o.w + 32, 8);
      ctx.fillStyle = '#5c6570'; ctx.fillRect(o.x - 16, ry - 1.5, o.w + 32, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let rx = o.x - 10; rx < o.x + o.w + 16; rx += 18) ctx.fillRect(rx, ry - 5, 4, 10);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(o.x + 10, o.y + 16, o.w, 20); ctx.fillRect(o.x + 10, o.y + o.h - 18, o.w, 20);
    ctx.fillRect(tx - 34 + sway * 0.5, o.y + o.h * 0.35, 68, 42);
    // 4개 대차 + 2.5D 교각
    for (const [lx, ly] of legs) {
      ctx.fillStyle = '#252a30'; rrect(ctx, lx - 16, ly - 9, 32, 18, 3); ctx.fill();
      ctx.fillStyle = '#d9a514'; for (let s = -12; s <= 6; s += 10) ctx.fillRect(lx + s, ly - 9, 5, 4);
      if (T > 1e-3) {
        const ty = ly - o.z * T;
        ctx.strokeStyle = '#9c7810'; ctx.lineWidth = 6.5;
        ctx.beginPath(); ctx.moveTo(lx - 7, ly); ctx.lineTo(lx - 2, ty); ctx.moveTo(lx + 7, ly); ctx.lineTo(lx + 2, ty); ctx.stroke();
        ctx.strokeStyle = '#d9a514'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(lx - 6, ly); ctx.lineTo(lx + 5, (ly + ty) * 0.5); ctx.lineTo(lx - 3, ty); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lx + 6, ly); ctx.lineTo(lx - 5, (ly + ty) * 0.5); ctx.lineTo(lx + 3, ty); ctx.stroke();
      }
    }
    ctx.globalAlpha = under ? 0.34 : 0.94;
    // 매달린 컨테이너 & 스프레더 (지상 위 z ≈ 85)
    const cz = o.z * 0.38, cyC = o.y + o.h / 2;
    if (T > 1e-3) {
      ctx.strokeStyle = 'rgba(30,36,42,0.75)'; ctx.lineWidth = 1.6;
      for (const ox of [-22, 22]) for (const oy of [-12, 12]) {
        ctx.beginPath(); ctx.moveTo(tx + ox * 0.65, cyC + oy * 0.65 - o.z * T); ctx.lineTo(tx + sway + ox, cyC + oy - cz * T); ctx.stroke();
      }
    }
    ctx.save(); lift(cz);
    ctx.fillStyle = '#1f5b66'; rrect(ctx, tx + sway - 28, cyC - 16, 56, 32, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.6; ctx.strokeRect(tx + sway - 28, cyC - 16, 56, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; for (let sx = -22; sx <= 22; sx += 7) ctx.fillRect(tx + sway + sx, cyC - 14, 2, 28);
    ctx.fillStyle = '#e6b800'; ctx.fillRect(tx + sway - 30, cyC - 5, 60, 10);
    ctx.restore();
    // 상단 거더 브릿지 + 트러스 + 트롤리 + 항공등
    ctx.save(); lift(o.z);
    for (const [x1, y1, x2, y2] of [[o.x + 14, o.y + 24, o.x + 14, o.y + o.h - 24], [o.x + o.w - 14, o.y + 24, o.x + o.w - 14, o.y + o.h - 24]]) {
      ctx.strokeStyle = '#9c7810'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    for (const yy of [o.y, o.y + o.h - 28]) {
      ctx.fillStyle = '#c89812'; ctx.fillRect(o.x, yy, o.w, 28);
      ctx.fillStyle = '#f2c63d'; ctx.fillRect(o.x, yy + 2, o.w, 6); ctx.fillRect(o.x, yy + 20, o.w, 6);
      ctx.strokeStyle = '#6f5308'; ctx.lineWidth = 2.2;
      ctx.beginPath(); for (let x = o.x; x < o.x + o.w; x += 26) { ctx.moveTo(x, yy + 4); ctx.lineTo(x + 13, yy + 24); ctx.lineTo(x + 26, yy + 4); } ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.48)'; ctx.lineWidth = 2; ctx.strokeRect(o.x, yy, o.w, 28);
      ctx.fillStyle = '#1d2228'; ctx.fillRect(o.x - 4, yy + 2, 6, 24); ctx.fillRect(o.x + o.w - 2, yy + 2, 6, 24);
    }
    // 트롤리 브리지 · 기계실 · 운전석 캐빈
    ctx.fillStyle = '#3b444f'; rrect(ctx, tx - 32, o.y + 6, 64, o.h - 12, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#53606e'; rrect(ctx, tx - 24, cyC - 26, 48, 52, 3); ctx.fill();
    ctx.fillStyle = '#222830'; for (let lx = -16; lx <= 16; lx += 8) ctx.fillRect(tx + lx - 2, cyC - 20, 4, 12);
    ctx.fillStyle = '#7ed0f0'; rrect(ctx, tx + 10, cyC + 8, 16, 16, 2); ctx.fill();
    ctx.strokeStyle = '#1b2026'; ctx.lineWidth = 1.5; ctx.stroke();
    // 모서리 항공 경고등
    if (Math.sin(game.time * 4.5 + o.x) > 0.15) {
      ctx.fillStyle = '#ff4b4b';
      for (const [bx, by] of [[o.x + 5, o.y + 5], [o.x + o.w - 5, o.y + 5], [o.x + 5, o.y + o.h - 5], [o.x + o.w - 5, o.y + o.h - 5]]) {
        circle(ctx, bx, by, 3.2); ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------- 효과 ----------
function drawSmokes() {
  for (const s of smokes) {
    if (!inView(s.x, s.y, s.maxR + 40) || s.r < 2) continue;
    const fade = clamp((s.life - s.t) / 2.5, 0, 1);
    for (const p of s.puffs) {
      const a = p.a + s.t * p.sp, d = p.d * s.r, sz = p.s * s.r * 1.3;
      ctx.globalAlpha = 0.9 * fade * p.sh;
      ctx.drawImage(ASSETS.gray, s.x + Math.cos(a) * d - sz, s.y + Math.sin(a) * d - sz - (20 + p.d * 40) * P3.T, sz * 2, sz * 2);
    }
  }
  ctx.globalAlpha = 1;
}
const ADDITIVE = { fire: 1, flash: 1, spark: 1 };
function drawParticles(layer) {
  const T = P3.T;
  for (let pass = 0; pass < 2; pass++) for (const p of particles) {
    if (p.layer !== layer || (ADDITIVE[p.kind] ? 1 : 0) !== pass || !inView(p.x, p.y, 120)) continue;
    const k = p.life / p.max, zo = ((p.z || 0) + (layer === 1 ? 14 : 0)) * T;
    switch (p.kind) {
      case 'smoke': {
        const sz = lerp(p.size2, p.size, k), spr = p.color === 'dark' ? ASSETS.dark : p.color === 'dust' ? ASSETS.dust : p.color === 'red' ? ASSETS.red : p.color === 'snow' ? ASSETS.snowP : ASSETS.gray;
        ctx.globalAlpha = (p.alpha || 0.5) * Math.min(1, k * 1.6);
        ctx.drawImage(spr, p.x - sz, p.y - sz - zo - (1 - k) * 30 * T, sz * 2, sz * 2);
        break;
      }
      case 'fire': {
        const sz = lerp(p.size2, p.size, k);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 1.5);
        ctx.drawImage(ASSETS.fire, p.x - sz, p.y - sz - zo, sz * 2, sz * 2);
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'flash': {
        const sz = p.size * (1.2 - k * 0.4);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
        ctx.drawImage(ASSETS.glow, p.x - sz, p.y - sz - zo, sz * 2, sz * 2);
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'spark': {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 2);
        ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y - zo); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03 - zo); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'ring': {
        const r = lerp(p.size2, p.size, k);
        ctx.globalAlpha = k; ctx.strokeStyle = p.color; ctx.lineWidth = (p.width || 2) * k + 0.5;
        circle(ctx, p.x, p.y, r); ctx.stroke();
        break;
      }
      case 'blood': ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = '#8e1414'; circle(ctx, p.x, p.y, p.size); ctx.fill(); break;
      case 'chip': case 'casing': {
        ctx.globalAlpha = Math.min(1, k * 2.5);
        ctx.save(); ctx.translate(p.x, p.y - (p.z || 0) * (0.4 * (1 - P3.k3) + T)); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
        ctx.restore();
        break;
      }
      case 'plus': {
        ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = p.color; const yy = p.y - 30 * T;
        ctx.fillRect(p.x - p.size / 2, yy - p.size / 6, p.size, p.size / 3); ctx.fillRect(p.x - p.size / 6, yy - p.size / 2, p.size / 3, p.size);
        break;
      }
      case 'confetti': {
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.save(); ctx.translate(p.x, p.y - 40 * T); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
        break;
      }
      case 'rail': {
        const rz = (p.high ? TOWER_Z + LEG_H + 6 : LEG_H + 6) * T;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = k * 0.7; ctx.strokeStyle = '#9ac6e6'; ctx.lineWidth = 6 * k;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - rz); ctx.lineTo(p.x2, p.y2 - rz); ctx.stroke();
        ctx.globalAlpha = k; ctx.strokeStyle = '#f4f9ff'; ctx.lineWidth = 2.2 * k;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - rz); ctx.lineTo(p.x2, p.y2 - rz); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawFireZones() {
  if (!fireZones || !fireZones.length) return;
  for (const f of fireZones) {
    if (!inView(f.x, f.y, f.r + 40)) continue;
    const rem = clamp((f.life - f.t) / 1.2, 0, 1);
    const pulse = 0.88 + 0.12 * Math.sin(game.time * 12 + f.x);
    ctx.save();
    ctx.fillStyle = `rgba(220,90,25,${0.22 * rem * pulse})`;
    circle(ctx, f.x, f.y, f.r * (0.95 + 0.05 * pulse)); ctx.fill();
    ctx.strokeStyle = `rgba(255,155,60,${0.48 * rem})`; ctx.lineWidth = 2;
    circle(ctx, f.x, f.y, f.r); ctx.stroke();
    ctx.restore();
  }
}
function drawC4s() {
  if (!c4s || !c4s.length) return;
  const T = P3.T;
  for (const c of c4s) {
    if (!inView(c.x, c.y, 40)) continue;
    ctx.save();
    ctx.translate(c.x, c.y - (c.z || 0) * T);
    ctx.fillStyle = '#3b424a'; rrect(ctx, -6, -4.5, 12, 9, 2); ctx.fill();
    ctx.strokeStyle = '#15181c'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#d4b84a'; ctx.fillRect(-4, -3, 5, 2.5);
    const armed = c.armT <= 0, blink = armed ? Math.sin(game.time * 10 + c.id) > 0 : Math.sin(game.time * 24) > 0;
    if (blink) { ctx.fillStyle = armed ? '#ff3b3b' : '#ffcf5c'; circle(ctx, 3, -1.5, 1.8); ctx.fill(); }
    ctx.restore();
  }
}
function drawGrappleRopes() {
  const T = P3.T;
  for (const e of entities) {
    if (!e.alive || !e.grapple) continue;
    const g = e.grapple;
    if (g.dual && !g.lead) continue;
    if (!inView(e.x, e.y, 620) && !inView(g.hx, g.hy, 200)) continue;
    const ex = e.x, ey = e.y - ((e.z || 0) + LEG_H) * T;
    const hx = g.hx, hy = g.hy - (g.dual ? ((g.ent && g.ent.z || 0) + LEG_H) : 18) * T;
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = '#aab4be'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    // 금속 갈고리 삼각형
    ctx.translate(hx, hy); ctx.rotate(g.ang);
    ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-4, -5); ctx.lineTo(-2, 0); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
function drawOrbsMissiles() {
  for (const o of orbs) {
    if (!inView(o.x, o.y, 60)) continue;
    ctx.save(); lift(o.high ? TOWER_Z + 30 : 30);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ASSETS.purple, o.x - 30, o.y - 30, 60, 60); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#f3e3ff'; circle(ctx, o.x, o.y, 7); ctx.fill();
    ctx.restore();
  }
  for (const m of missiles) {
    if (!inView(m.x, m.y, 80)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(m.x + 6, m.y + 8, 14, 5, m.a, 0, TAU); ctx.fill();
    ctx.save(); lift(m.z); ctx.translate(m.x, m.y); ctx.rotate(m.a);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ASSETS.glow, -36, -12, 24, 24); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#56653f'; rrect(ctx, -14, -4.5, 26, 9, 3); ctx.fill();
    ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.moveTo(12, -4.5); ctx.lineTo(19, 0); ctx.lineTo(12, 4.5); ctx.fill();
    ctx.fillStyle = '#3a4430'; ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-19, -9); ctx.lineTo(-10, -4); ctx.moveTo(-14, 4); ctx.lineTo(-19, 9); ctx.lineTo(-10, 4); ctx.fill();
    if (!m.lost && Math.sin(game.time * 24) > 0) { ctx.fillStyle = '#ff3b3b'; circle(ctx, 4, 0, 2.2); ctx.fill(); }
    ctx.restore();
  }
}
function drawLaser() { for (const L of allLasers()) drawLaserBeam(L); }
function drawStormLightning() {
  if (typeof lightnings === 'undefined' || !lightnings.length) return;
  const T = P3.T;
  for (const L of lightnings) {
    if (!inView(L.x, L.y, 640)) continue;
    if (L.warn > 0) {
      const k = 1 - L.warn / L.warnMax;
      ctx.save(); ctx.translate(L.x, L.y);
      ctx.fillStyle = `rgba(140,215,255,${(0.1 + 0.16 * k).toFixed(3)})`;
      circle(ctx, 0, 0, 62); ctx.fill();
      ctx.strokeStyle = `rgba(210,242,255,${(0.45 + 0.5 * k).toFixed(3)})`;
      ctx.lineWidth = 2.6; ctx.setLineDash([10, 7]);
      circle(ctx, 0, 0, 64 * (1.28 - 0.35 * k)); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      const a = game.time * 16;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.lineTo(Math.cos(a + 2.1) * 32, Math.sin(a + 2.1) * 32); ctx.stroke();
      ctx.restore();
    } else if (L.boltT > 0) {
      const k = clamp(L.boltT / 0.36, 0, 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(140,220,255,${(0.85 * k).toFixed(3)})`; ctx.lineWidth = 9 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < L.segs.length; i++) {
        const s = L.segs[i], x0 = L.x + s[0], y0 = L.y + s[1] * (0.45 + 0.55 * T), x1 = L.x + s[2], y1 = L.y + s[3] * (0.45 + 0.55 * T);
        if (i === 0) ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
      }
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${k.toFixed(3)})`; ctx.lineWidth = 3.2 * k; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    }
  }
}
function drawLaserBeam(L) {
  const T = P3.T;
  if (L.x < view.x0 - L.r * 3 || L.x > view.x1 + L.r * 3 || L.y < view.y0 - L.r * 3 || L.y > view.yb + 3800 * T + 200) return;
  const t = game.time, fa = L.dead ? clamp(L.fade, 0, 1) : 1, man = !!L.manual;
  const beamTop = Math.min(L.y - 3600, view.y0 - 400), hgt = Math.max(0, L.y - beamTop), colFade = clamp(T * 1.35, 0, 1);
  if (L.warn > 0) {
    const k = 1 - L.warn / (L.warnMax || 2.4);
    ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(t * 2);
    ctx.strokeStyle = man ? `rgba(201,133,255,${(0.42 + k * 0.5) * fa})` : `rgba(125,249,255,${(0.4 + k * 0.5) * fa})`; ctx.lineWidth = 4; ctx.setLineDash([16, 12]); circle(ctx, 0, 0, L.r * (2.2 - k * 1.2)); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(Math.cos(a) * L.r * 0.5, Math.sin(a) * L.r * 0.5); ctx.lineTo(Math.cos(a) * L.r * 1.4, Math.sin(a) * L.r * 1.4); } ctx.stroke();
    ctx.restore();
    if (man && T > 1e-3 && hgt > 0) { ctx.globalAlpha = k * 0.6 * fa * colFade; ctx.fillStyle = '#e5c4ff'; ctx.fillRect(L.x - 1.5, beamTop, 3, hgt); ctx.globalAlpha = 1; }
    return;
  }
  const flick = (0.85 + 0.15 * Math.sin(t * 40)) * fa;
  ctx.globalCompositeOperation = 'lighter';
  const glw = man ? (ASSETS.purple || ASSETS.cyan) : ASSETS.cyan;
  ctx.globalAlpha = 0.9 * fa; if (glw) ctx.drawImage(glw, L.x - L.r * 2.4, L.y - L.r * 2.4, L.r * 4.8, L.r * 4.8);
  if (T > 1e-3 && hgt > 0) {
    const gr = ctx.createLinearGradient(L.x - L.r, 0, L.x + L.r, 0);
    if (man) {
      gr.addColorStop(0, 'rgba(140,65,235,0)'); gr.addColorStop(0.3, 'rgba(195,125,255,0.58)'); gr.addColorStop(0.5, 'rgba(248,236,255,0.95)'); gr.addColorStop(0.7, 'rgba(195,125,255,0.58)'); gr.addColorStop(1, 'rgba(140,65,235,0)');
    } else {
      gr.addColorStop(0, 'rgba(60,200,255,0)'); gr.addColorStop(0.3, 'rgba(120,240,255,0.55)'); gr.addColorStop(0.5, 'rgba(240,255,255,0.95)'); gr.addColorStop(0.7, 'rgba(120,240,255,0.55)'); gr.addColorStop(1, 'rgba(60,200,255,0)');
    }
    ctx.globalAlpha = flick * colFade; ctx.fillStyle = gr; ctx.fillRect(L.x - L.r * 0.8, beamTop, L.r * 1.6, hgt);
  }
  ctx.globalAlpha = flick; ctx.fillStyle = man ? 'rgba(246,232,255,0.95)' : 'rgba(230,255,255,0.95)'; circle(ctx, L.x, L.y, L.r * 0.45); ctx.fill();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = fa;
  ctx.strokeStyle = man ? 'rgba(201,133,255,0.85)' : 'rgba(125,249,255,0.8)'; ctx.lineWidth = 3; circle(ctx, L.x, L.y, L.r); ctx.stroke();
  if (man && !L.dead) {
    // 조종 레이저: 보라빛 회전 눈금 + 남은 에너지 호
    ctx.save(); ctx.translate(L.x, L.y);
    ctx.strokeStyle = 'rgba(229,196,255,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) { const a = t * 1.4 + i * TAU / 12; ctx.beginPath(); ctx.moveTo(Math.cos(a) * L.r * 1.25, Math.sin(a) * L.r * 1.25); ctx.lineTo(Math.cos(a) * L.r * 1.4, Math.sin(a) * L.r * 1.4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(201,133,255,0.92)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, L.r * 1.55, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(L.t / UPLINK.maxT, 0, 1)); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawParachute(x, y, sc, col) {
  const R = 38 * sc;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? col : '#f4f4f4';
    ctx.beginPath(); ctx.moveTo(x, y - 6 * sc); ctx.arc(x, y - 6 * sc, R, i / 8 * TAU, (i + 1) / 8 * TAU); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; circle(ctx, x, y - 6 * sc, R); ctx.stroke();
}
function drawAirEntities(vt) {
  const k2 = 1 - P3.k3;
  for (const e of entities) {
    if (!e.alive || e.state !== 'air' || !inView(e.x, e.y, 200 + 700 * P3.T)) continue;
    const sc = 1 + e.air * 0.8 * k2, z = e.air * 700;
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; circle(ctx, e.x + e.air * 70 * k2, e.y + e.air * 90 * k2, PR * (1 - e.air * 0.3)); ctx.fill();
    ctx.save(); lift(z); drawBody(e, sc, true);
    ctx.globalAlpha = 0.93; drawParachute(e.x, e.y - 30 * P3.T, sc, e === player && !game.demo ? '#ffcf5c' : e.outfit); ctx.globalAlpha = 1;
    ctx.restore();
  }
}
function drawDrops() {
  const k2 = 1 - P3.k3;
  for (const d of drops) {
    if (!inView(d.x, d.y, 160 + 700 * P3.T)) continue;
    if (d.landed) { if (d.opened) drawAirdropBox(d.x, d.y, 1, true); continue; }
    const sc = 1 + d.z * 1.1 * k2, sw = Math.sin(d.sway) * 10 * d.z;
    ctx.fillStyle = `rgba(0,0,0,${0.3 - d.z * 0.15})`; const ss = 60 * (1 - d.z * 0.4); ctx.fillRect(d.x - ss / 2 + d.z * 90 * k2, d.y - ss / 2 + d.z * 110 * k2, ss, ss);
    ctx.save(); lift(d.z * 700);
    drawAirdropBox(d.x + sw, d.y, sc * 0.9, false);
    ctx.globalAlpha = 0.92; drawParachute(d.x + sw, d.y - 60 * P3.T, sc * 1.7, d.special ? '#ffcf5c' : '#ff7a3c'); ctx.globalAlpha = 1;
    ctx.restore();
  }
}
function drawBalloons() {
  const k2 = 1 - P3.k3;
  for (const B of balloons) {
    if (!inView(B.x, B.y, 300 + B.z * P3.T)) continue;
    const z = B.z + Math.sin(B.bob) * 10, sc = 1.15 + 0.4 * k2;
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(B.x + 70 * k2, B.y + 90 * k2, 44, 40, 0, 0, TAU); ctx.fill();
    ctx.save(); lift(z); ctx.translate(B.x, B.y); ctx.scale(sc, sc);
    const up = 30 * P3.T + 22 * k2;
    ctx.strokeStyle = 'rgba(60,40,20,0.8)'; ctx.lineWidth = 1.5; for (const sx of [-12, 12]) { ctx.beginPath(); ctx.moveTo(sx * 0.6, 0); ctx.lineTo(sx * 1.8, -up); ctx.stroke(); }
    ctx.fillStyle = '#7a5530'; ctx.fillRect(-11, -8, 22, 16); ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 2; ctx.strokeRect(-11, -8, 22, 16);
    ctx.fillStyle = '#2e6db4'; ctx.fillRect(-7, -5, 14, 10); ctx.fillStyle = '#ffcf3f'; ctx.fillRect(-7, -1, 14, 2);
    const by = -up - 34;
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#e74c3c' : '#f1c40f'; ctx.beginPath(); ctx.moveTo(0, by + 46); ctx.ellipse(0, by, 40, 44, 0, -Math.PI / 2 + i * Math.PI / 8 - Math.PI / 2, -Math.PI / 2 + (i + 1) * Math.PI / 8 - Math.PI / 2); ctx.closePath(); ctx.fill(); }
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#c0392b' : '#e1b40c'; ctx.beginPath(); ctx.moveTo(0, by + 46); ctx.ellipse(0, by, 40, 44, 0, -Math.PI / 2 + i * Math.PI / 8, -Math.PI / 2 + (i + 1) * Math.PI / 8); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(-14, by - 14, 10, 16, -0.4, 0, TAU); ctx.fill();
    if (B.hitT > 0) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(0, by, 40, 44, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    if (B.hp < B.max) {
      ctx.save(); lift(z + 130); const w = 70;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(B.x - w / 2, B.y - 8, w, 7); ctx.fillStyle = '#ffcf5c'; ctx.fillRect(B.x - w / 2, B.y - 8, w * clamp(B.hp / B.max, 0, 1), 7);
      ctx.restore();
    }
  }
}
function drawShocks() {
  for (const S of shocks) {
    if (S.t < 0) {   // 경고: 진원지에서 박동하는 고리
      if (!inView(S.x, S.y, 200)) continue;
      const k = 1 + S.t / SHOCK.warn, p = (game.time * 3) % 1;
      ctx.strokeStyle = `rgba(255,70,60,${0.25 + 0.5 * k})`; ctx.lineWidth = 3; circle(ctx, S.x, S.y, 30 + p * 90); ctx.stroke();
      ctx.fillStyle = `rgba(255,70,60,${0.15 + 0.3 * k})`; circle(ctx, S.x, S.y, 22); ctx.fill();
      continue;
    }
    if (!inView(S.x, S.y, S.r + 40)) continue;
    // 화면과 겹치지 않으면 건너뜀 (고리가 화면보다 크면 안쪽에 화면이 통째로 들어가는 경우도 제외)
    const cx = (view.x0 + view.x1) / 2, cy = (view.y0 + view.yb) / 2, hd = Math.hypot(view.x1 - view.x0, view.yb - view.y0) / 2 + 60, dc = dist(cx, cy, S.x, S.y);
    if (S.r + 40 < dc - hd || S.r - 40 > dc + hd) continue;
    // 진원에 가까울수록(=피해가 클수록) 진하고 두꺼운 빨강
    const pw = shockPower(S.r);
    ctx.strokeStyle = `rgba(${Math.round(150 + 90 * pw)},${Math.round(40 + 30 * (1 - pw))},40,${0.22 + 0.62 * pw})`; ctx.lineWidth = SHOCK.band * (0.6 + 0.5 * pw); circle(ctx, S.x, S.y, S.r); ctx.stroke();
    ctx.strokeStyle = `rgba(255,190,180,${0.2 + 0.4 * pw})`; ctx.lineWidth = 3; circle(ctx, S.x, S.y, S.r + SHOCK.band * (0.3 + 0.25 * pw)); ctx.stroke();
  }
}
function drawMeteors() {
  const t = game.time, T = P3.T, k2 = 1 - P3.k3;
  for (const m of meteors) {
    if (!inView(m.x, m.y, m.r + 900 * T)) continue;
    const k = 1 - m.t / m.max;
    ctx.fillStyle = `rgba(0,0,0,${0.1 + k * 0.35})`; circle(ctx, m.x, m.y, m.r * (0.2 + k * 0.5)); ctx.fill();
    ctx.strokeStyle = `rgba(255,${120 - k * 80 | 0},60,${0.45 + k * 0.5 * (0.6 + 0.4 * Math.sin(t * 20))})`; ctx.lineWidth = 4; circle(ctx, m.x, m.y, m.r); ctx.stroke();
    ctx.setLineDash([12, 10]); ctx.lineWidth = 2; circle(ctx, m.x, m.y, m.r * (1 - k * 0.6)); ctx.stroke(); ctx.setLineDash([]);
    // 낙하 중인 운석
    const h = (1 - k) * 900, ox = Math.cos(m.a) * -h * 0.35 * (k2 + 0.4), oy = Math.sin(m.a) * -h * 0.2 * k2;
    const sc = (m.big ? 1.6 : 1) * (1 + (1 - k) * 1.2 * k2);
    ctx.save(); lift(h); ctx.translate(m.x + ox, m.y + oy);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(ASSETS.glow, -40 * sc, -40 * sc, 80 * sc, 80 * sc);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#3a2620'; circle(ctx, 0, 0, 10 * sc); ctx.fill(); ctx.fillStyle = '#ff8a3c'; circle(ctx, -3 * sc, -3 * sc, 4 * sc); ctx.fill();
    ctx.restore();
  }
}
// 수송기: 고익 4발 프로펠러기 (위에서 본 모습). shadow면 같은 윤곽을 반투명 검정으로
// 대형 수송기 (고익·T자 꼬리·터보프롭 4발). 기수 +x, 단위는 월드 좌표 × sc
const PLANE_ENG = [-128, -68, 68, 128];
function planeFuse(c) {
  c.beginPath(); c.moveTo(176, 0);
  c.bezierCurveTo(176, -16, 160, -25, 136, -26); c.lineTo(-92, -26);
  c.bezierCurveTo(-130, -24, -160, -14, -178, -5); c.lineTo(-182, 0); c.lineTo(-178, 5);
  c.bezierCurveTo(-160, 14, -130, 24, -92, 26); c.lineTo(136, 26);
  c.bezierCurveTo(160, 25, 176, 16, 176, 0); c.closePath();
}
function planeWing(c) {
  c.beginPath(); c.moveTo(44, -22); c.lineTo(4, -206); c.lineTo(-22, -212); c.lineTo(-36, -206); c.lineTo(-24, -22);
  c.lineTo(-24, 22); c.lineTo(-36, 206); c.lineTo(-22, 212); c.lineTo(4, 206); c.lineTo(44, 22); c.closePath();
}
function planeTail(c) {
  c.beginPath(); c.moveTo(-140, -6); c.lineTo(-166, -84); c.lineTo(-184, -86); c.lineTo(-186, -6);
  c.lineTo(-186, 6); c.lineTo(-184, 86); c.lineTo(-166, 84); c.lineTo(-140, 6); c.closePath();
}
function planeOutline(c) { planeFuse(c); c.fill(); planeWing(c); c.fill(); planeTail(c); c.fill(); }
function drawPlaneShape(x, y, ang, sc, shadow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; planeOutline(ctx); ctx.restore(); return; }
  const t = game.time;
  // 꼬리날개 (주익 아래 층)
  ctx.fillStyle = '#a7afb8'; planeTail(ctx); ctx.fill();
  ctx.fillStyle = '#939ba5'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-172, 8 * sd); ctx.lineTo(-180, 84 * sd); ctx.lineTo(-185, 85 * sd); ctx.lineTo(-186, 8 * sd); ctx.closePath(); ctx.fill(); }
  // 동체: 아래쪽 그늘 → 위쪽 밝은 등
  ctx.fillStyle = '#9ea7b1'; planeFuse(ctx); ctx.fill();
  ctx.save(); planeFuse(ctx); ctx.clip();
  ctx.fillStyle = '#b9c1ca'; ctx.fillRect(-190, -22, 380, 44);
  ctx.fillStyle = '#c9d0d8'; ctx.fillRect(-190, -14, 380, 28);
  ctx.fillStyle = '#d8dee4'; ctx.fillRect(-190, -6, 380, 12);
  // 패널 선 · 화물 램프 · 비상구
  ctx.strokeStyle = 'rgba(40,48,58,0.22)'; ctx.lineWidth = 1;
  for (let px = -80; px <= 120; px += 28) { ctx.beginPath(); ctx.moveTo(px, -24); ctx.lineTo(px, 24); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(30,36,44,0.45)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-118, -20); ctx.lineTo(-168, -9); ctx.lineTo(-168, 9); ctx.lineTo(-118, 20); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = 'rgba(30,36,44,0.18)'; ctx.fill();
  ctx.fillStyle = '#7b848f'; for (const px of [96, -60]) for (const sd of [-1, 1]) ctx.fillRect(px, 20 * sd - 3, 10, 6);
  // 동체 옆 노란 띠
  ctx.fillStyle = '#d9a514'; for (const sd of [-1, 1]) ctx.fillRect(-40, 22 * sd - 2, 120, 4);
  ctx.restore();
  // 날개 뿌리 페어링 (동체 위로 올라온 고익)
  ctx.fillStyle = '#aab2bb'; planeWing(ctx); ctx.fill();
  ctx.save(); planeWing(ctx); ctx.clip();
  ctx.fillStyle = '#c3cad2'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(44, 22 * sd); ctx.lineTo(4, 206 * sd); ctx.lineTo(-6, 206 * sd); ctx.lineTo(28, 22 * sd); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = 'rgba(40,48,58,0.3)'; ctx.lineWidth = 1.2;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-14, 26 * sd); ctx.lineTo(-28, 196 * sd); ctx.stroke(); for (const r of [60, 110, 160]) { const fx = -14 - (r - 26) * 0.082; ctx.beginPath(); ctx.moveTo(fx, r * sd); ctx.lineTo(fx - 10, r * sd); ctx.stroke(); } }
  ctx.restore();
  ctx.fillStyle = '#bcc4cc'; ctx.beginPath(); ctx.ellipse(10, 0, 40, 20, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(40,48,58,0.25)'; ctx.lineWidth = 1; ctx.stroke();
  // 수직 꼬리날개 (위에서 보면 두꺼운 판) + 꼬리 위 수평날개
  ctx.fillStyle = '#7f8892'; ctx.beginPath(); ctx.moveTo(-112, -3); ctx.lineTo(-176, -4); ctx.lineTo(-184, 0); ctx.lineTo(-176, 4); ctx.lineTo(-112, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9a514'; ctx.fillRect(-176, -4, 12, 8);
  // 조종석 유리
  ctx.fillStyle = '#1f2a36'; ctx.beginPath(); ctx.moveTo(146, -15); ctx.quadraticCurveTo(166, -10, 168, 0); ctx.quadraticCurveTo(166, 10, 146, 15); ctx.lineTo(140, 13); ctx.lineTo(140, -13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(200,215,230,0.35)'; ctx.lineWidth = 1; for (const yy of [-6, 6]) { ctx.beginPath(); ctx.moveTo(142, yy); ctx.lineTo(164, yy * 0.8); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(147, -11, 5, 3);
  // 엔진 4발: 나셀 · 배기구 · 6날 프로펠러
  for (const ey of PLANE_ENG) {
    const ex = 30 - Math.abs(ey) * 0.08;
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(ex - 4, ey + 3, 30, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8c949d'; ctx.beginPath(); ctx.moveTo(ex + 26, ey - 8); ctx.quadraticCurveTo(ex + 34, ey, ex + 26, ey + 8); ctx.lineTo(ex - 30, ey + 6); ctx.lineTo(ex - 36, ey); ctx.lineTo(ex - 30, ey - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9b1ba'; ctx.fillRect(ex - 28, ey - 3, 50, 3);
    ctx.fillStyle = '#4a5058'; ctx.fillRect(ex - 22, ey + 5, 12, 3);
    ctx.fillStyle = 'rgba(35,40,48,0.2)'; ctx.beginPath(); ctx.ellipse(ex + 33, ey, 3.5, 24, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(28,32,38,0.5)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    const r = t * 38 + ey;
    for (let k = 0; k < 3; k++) { const s2 = Math.sin(r + k * Math.PI / 3) * 22; ctx.beginPath(); ctx.moveTo(ex + 33, ey - s2); ctx.lineTo(ex + 33, ey + s2); ctx.stroke(); }
    ctx.fillStyle = '#d9a514'; circle(ctx, ex + 34, ey, 3.4); ctx.fill();
    ctx.fillStyle = '#30353c'; circle(ctx, ex + 35, ey, 1.6); ctx.fill();
  }
  ctx.lineCap = 'butt';
  // 항법등: 왼쪽 빨강, 오른쪽 초록, 꼬리·등 흰색 점멸
  const blink = (t * 1.3) % 1 < 0.1, beacon = (t * 0.9 + 0.5) % 1 < 0.08;
  ctx.fillStyle = '#ff3b3b'; circle(ctx, -24, -210, 3.6); ctx.fill();
  ctx.fillStyle = '#3bff6b'; circle(ctx, -24, 210, 3.6); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  if (blink) { ctx.drawImage(ASSETS.glow, -200, -18, 36, 36); ctx.drawImage(ASSETS.glow, -42, -228, 36, 36); ctx.drawImage(ASSETS.glow, -42, 192, 36, 36); }
  if (beacon) ctx.drawImage(ASSETS.glow, -30, -18, 36, 36);
  ctx.globalCompositeOperation = 'source-over';
  if (blink) { ctx.fillStyle = '#ffffff'; circle(ctx, -182, 0, 3.4); ctx.fill(); }
  if (beacon) { ctx.fillStyle = '#ff6b5a'; circle(ctx, -12, 0, 3); ctx.fill(); }
  ctx.restore();
}
// 2.5D 수송기: 높이를 가진 입체 (동체는 원통을 층으로 쌓고, 고익·엔진·T자 꼬리를 높이별로)
const PLANE3 = { body: 52, wing: 50, fin: 74 };
function drawPlane3D(x, y, ang, sc) {
  const T = P3.T, ca = Math.cos(ang), sa = Math.sin(ang), t = game.time;
  const at = (lx, ly, z) => [x + (ca * lx - sa * ly) * sc, y + (sa * lx + ca * ly) * sc - z * sc * T];
  const layer = (z, wk, fn) => { ctx.save(); ctx.translate(x, y - z * sc * T); ctx.rotate(ang); ctx.scale(sc, sc * wk); fn(); ctx.restore(); };
  const poly = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((q, i) => { const w = at(q[0], q[1], q[2]); if (i) ctx.lineTo(w[0], w[1]); else ctx.moveTo(w[0], w[1]); }); ctx.closePath(); ctx.fill(); };
  const B = PLANE3.body, R = B / 2;
  // 1) 엔진 나셀 (날개 아래에 매달림) — 동체보다 먼저: 서로 거의 겹치지 않음
  for (const ey of PLANE_ENG) {
    const ex = 30 - Math.abs(ey) * 0.08;
    for (let i = 0; i <= 4; i++) {
      const z = PLANE3.wing - 16 + i * 3.2, sh = 0.72 + i * 0.07;
      layer(z, 1, () => { ctx.fillStyle = `rgb(${Math.round(140 * sh)},${Math.round(148 * sh)},${Math.round(157 * sh)})`; ctx.beginPath(); ctx.moveTo(ex + 26, ey - 8); ctx.quadraticCurveTo(ex + 34, ey, ex + 26, ey + 8); ctx.lineTo(ex - 30, ey + 6); ctx.lineTo(ex - 36, ey); ctx.lineTo(ex - 30, ey - 6); ctx.closePath(); ctx.fill(); });
    }
  }
  // 2) 동체: 원통 단면을 아래(어두움)→위(밝음)로 쌓음
  const N = 11;
  for (let i = 0; i <= N; i++) {
    const z = i / N * B, h = (z - R) / R, wk = Math.max(0.22, Math.sqrt(Math.max(0, 1 - h * h))), sh = 0.55 + 0.45 * (i / N);
    layer(z, wk, () => { ctx.fillStyle = `rgb(${Math.round(196 * sh + 20)},${Math.round(204 * sh + 20)},${Math.round(214 * sh + 20)})`; planeFuse(ctx); ctx.fill(); });
    // 옆면 창문 줄 · 노란 띠 (중간 높이)
    if (i === 6) layer(z, wk, () => {
      ctx.fillStyle = '#d9a514'; for (const sd of [-1, 1]) ctx.fillRect(-40, 24 * sd - 2, 120, 3.5);
      ctx.fillStyle = '#2a3440'; for (let px = -70; px <= 110; px += 22) for (const sd of [-1, 1]) ctx.fillRect(px, 24.5 * sd - 1.5, 6, 3);
    });
  }
  // 동체 위 등판: 패널 선 · 화물 램프 · 조종석 유리
  layer(B, 0.62, () => {
    ctx.save(); planeFuse(ctx); ctx.clip();
    ctx.fillStyle = '#e1e6eb'; ctx.fillRect(-190, -8, 380, 16);
    ctx.strokeStyle = 'rgba(40,48,58,0.2)'; ctx.lineWidth = 1;
    for (let px = -80; px <= 120; px += 28) { ctx.beginPath(); ctx.moveTo(px, -26); ctx.lineTo(px, 26); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(30,36,44,0.45)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-118, -20); ctx.lineTo(-168, -9); ctx.lineTo(-168, 9); ctx.lineTo(-118, 20); ctx.closePath(); ctx.stroke();
    ctx.restore();
  });
  // 조종석 유리: 앞쪽 위로 비스듬히
  layer(B * 0.72, 0.86, () => {
    ctx.fillStyle = '#1f2a36'; ctx.beginPath(); ctx.moveTo(146, -17); ctx.quadraticCurveTo(168, -11, 170, 0); ctx.quadraticCurveTo(168, 11, 146, 17); ctx.lineTo(138, 15); ctx.lineTo(138, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(190,215,240,0.45)'; ctx.fillRect(148, -12, 6, 3); ctx.fillRect(156, -8, 4, 2);
  });
  // 3) 고익: 아랫면(어두움) → 윗면, 날개 뿌리 페어링
  layer(PLANE3.wing - 5, 1, () => { ctx.fillStyle = '#7d8690'; planeWing(ctx); ctx.fill(); });
  layer(PLANE3.wing, 1, () => {
    ctx.fillStyle = '#b2bac3'; planeWing(ctx); ctx.fill();
    ctx.save(); planeWing(ctx); ctx.clip();
    ctx.fillStyle = '#cbd2d9'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(44, 22 * sd); ctx.lineTo(4, 206 * sd); ctx.lineTo(-6, 206 * sd); ctx.lineTo(28, 22 * sd); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(40,48,58,0.3)'; ctx.lineWidth = 1.2;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-14, 26 * sd); ctx.lineTo(-28, 196 * sd); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#c4cbd3'; ctx.beginPath(); ctx.ellipse(10, 0, 40, 18, 0, 0, TAU); ctx.fill();
  });
  // 4) 프로펠러: 나셀 앞 세로 원판 (회전 날 3개 = 6날)
  ctx.lineCap = 'round';
  for (const ey of PLANE_ENG) {
    const ex = 30 - Math.abs(ey) * 0.08, zc = PLANE3.wing - 10, r = t * 38 + ey;
    const hub = at(ex + 34, ey, zc);
    ctx.fillStyle = 'rgba(35,40,48,0.16)'; ctx.beginPath(); ctx.ellipse(hub[0], hub[1], 24 * sc * Math.max(Math.abs(sa), 0.25), 24 * sc * T * 0.9 + 3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(28,32,38,0.55)'; ctx.lineWidth = 2.6;
    for (let k = 0; k < 3; k++) {
      const ph = r + k * Math.PI / 3, cy = Math.cos(ph) * 22, cz = Math.sin(ph) * 22;
      const p1 = at(ex + 34, ey - cy, zc - cz), p2 = at(ex + 34, ey + cy, zc + cz);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    ctx.fillStyle = '#d9a514'; circle(ctx, hub[0], hub[1], 3.6 * sc); ctx.fill();
  }
  ctx.lineCap = 'butt';
  // 5) 수직 꼬리날개: 세로 판 (양면 색을 보는 방향에 따라)
  const fz = B - 6, top = B + PLANE3.fin, side = Math.sin(ang) > 0 ? '#8c95a0' : '#a3abb5';
  poly([[-112, 0, fz], [-186, 0, fz], [-192, 0, top], [-166, 0, top]], side);
  poly([[-178, 0, top - 18], [-192, 0, top], [-180, 0, top]], '#d9a514');
  // T자 수평 꼬리날개: 꼬리 꼭대기
  layer(top - 3, 1, () => { ctx.fillStyle = '#868f99'; planeTail(ctx); ctx.fill(); });
  layer(top, 1, () => { ctx.fillStyle = '#b4bcc5'; planeTail(ctx); ctx.fill(); ctx.fillStyle = '#9aa2ac'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-172, 8 * sd); ctx.lineTo(-180, 84 * sd); ctx.lineTo(-185, 85 * sd); ctx.lineTo(-186, 8 * sd); ctx.closePath(); ctx.fill(); } });
  // 6) 불빛: 날개 끝 빨강/초록, 꼬리 흰 점멸, 등 붉은 경고등
  const blink = (t * 1.3) % 1 < 0.1, beacon = (t * 0.9 + 0.5) % 1 < 0.08;
  const lw = at(-24, -210, PLANE3.wing), rw = at(-24, 210, PLANE3.wing), tl = at(-190, 0, top), bk = at(-12, 0, B);
  ctx.fillStyle = '#ff3b3b'; circle(ctx, lw[0], lw[1], 3.6 * sc); ctx.fill();
  ctx.fillStyle = '#3bff6b'; circle(ctx, rw[0], rw[1], 3.6 * sc); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  if (blink) for (const q of [tl, lw, rw]) ctx.drawImage(ASSETS.glow, q[0] - 22, q[1] - 22, 44, 44);
  if (beacon) ctx.drawImage(ASSETS.glow, bk[0] - 22, bk[1] - 22, 44, 44);
  ctx.globalCompositeOperation = 'source-over';
  if (blink) { ctx.fillStyle = '#ffffff'; circle(ctx, tl[0], tl[1], 3.4 * sc); ctx.fill(); }
  if (beacon) { ctx.fillStyle = '#ff6b5a'; circle(ctx, bk[0], bk[1], 3 * sc); ctx.fill(); }
}
function drawPlanes() {
  const list = [], k2 = 1 - P3.k3;
  if (plane) list.push({ x: plane.x, y: plane.y, a: Math.atan2(plane.dy, plane.dx) });
  for (const p of planes) list.push({ x: p.x, y: p.y, a: Math.atan2(p.dy, p.dx) });
  for (const p of list) {
    if (!inView(p.x, p.y, 500 + 900 * P3.T)) continue;
    drawPlaneShape(p.x + 170 * k2, p.y + 240 * k2, p.a, 1.25, true);
    ctx.save(); lift(900);
    ctx.lineCap = 'round';
    const bx = -Math.cos(p.a), by = -Math.sin(p.a), px = -by, py = bx;
    for (const s of PLANE_ENG) { const o = s * 1.25; for (const [w, al, L] of [[9, 0.08, 520], [4, 0.22, 380]]) { ctx.strokeStyle = `rgba(255,255,255,${al})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x + px * o + bx * 40, p.y + py * o + by * 40); ctx.lineTo(p.x + px * o + bx * L, p.y + py * o + by * L); ctx.stroke(); } }
    if (P3.T > 0.05) drawPlane3D(p.x, p.y, p.a, 1.25); else drawPlaneShape(p.x, p.y, p.a, 1.25, false);
    ctx.restore();
  }
}
function drawZone(vt) {
  const Z = zone; if (!Z) return;
  ctx.beginPath();
  ctx.rect(view.x0 - 50, view.y0 - 50, view.x1 - view.x0 + 100, view.yb - view.y0 + 400);
  ctx.arc(Z.x, Z.y, Math.max(0, Z.r), 0, TAU, true);
  ctx.fillStyle = 'rgba(160,30,85,0.28)'; ctx.fill();
  if (Z.r > 0) {
    ctx.strokeStyle = 'rgba(255,70,130,0.18)'; ctx.lineWidth = 26; circle(ctx, Z.x, Z.y, Z.r + 13); ctx.stroke();
    if (P3.T > 1e-3) for (let i = 1; i <= 4; i++) { ctx.strokeStyle = `rgba(255,90,150,${0.22 - i * 0.045})`; ctx.lineWidth = 3 / cam.scale; ctx.beginPath(); ctx.arc(Z.x, Z.y - i * 40 * P3.T, Z.r, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,120,170,0.95)'; ctx.lineWidth = 3.5 / cam.scale; circle(ctx, Z.x, Z.y, Z.r); ctx.stroke();
  }
  if (Z.state !== 'done' && Z.nr > 0) {
    ctx.setLineDash([20, 14]); ctx.lineDashOffset = -game.time * 18;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5 / cam.scale; circle(ctx, Z.nx, Z.ny, Z.nr); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }
  if (!game.demo && vt && vt.alive && vt.state === 'ground' && Z.state !== 'done' && dist(vt.x, vt.y, Z.nx, Z.ny) > Z.nr) {
    const a = Math.atan2(Z.ny - vt.y, Z.nx - vt.x), d = dist(vt.x, vt.y, Z.nx, Z.ny) - Z.nr;
    ctx.setLineDash([10, 12]); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2 / cam.scale;
    ctx.beginPath(); ctx.moveTo(vt.x + Math.cos(a) * 40, vt.y + Math.sin(a) * 40); ctx.lineTo(vt.x + Math.cos(a) * (d + 40), vt.y + Math.sin(a) * (d + 40)); ctx.stroke();
    ctx.setLineDash([]);
  }
}
function drawRedzone() {
  if (redzone) {
    const R = redzone, pulse = 0.5 + 0.5 * Math.sin(game.time * 8);
    ctx.fillStyle = `rgba(255,40,40,${R.state === 'warn' ? 0.08 + pulse * 0.06 : 0.14})`; circle(ctx, R.x, R.y, R.r); ctx.fill();
    ctx.strokeStyle = `rgba(255,60,60,${0.5 + pulse * 0.5})`; ctx.lineWidth = 4 / cam.scale; ctx.setLineDash([16, 10]); circle(ctx, R.x, R.y, R.r); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const s of shells) {
    if (!inView(s.x, s.y, 100)) continue;
    const k = 1 - s.t / s.max;
    ctx.fillStyle = `rgba(0,0,0,${0.1 + k * 0.35})`; circle(ctx, s.x, s.y, 12 + k * 30); ctx.fill();
    ctx.strokeStyle = `rgba(255,70,70,${0.4 + k * 0.6})`; ctx.lineWidth = 2; circle(ctx, s.x, s.y, 95 * (1 - k * 0.3)); ctx.stroke();
  }
}

// ---------- 화면 공간: 이름 / 피해 숫자 / 화면 효과 ----------
function nameHidden(e, vt) {
  if (!vt || e === vt) return false;
  if (isCloaked(e)) return true;
  const nightDark = MUT.night || (typeof isWeatherDark === 'function' && isWeatherDark());
  if (nightDark && !wearsNvg(vt) && e.revealT <= 0 && e.flashT <= 0 && dist(e.x, e.y, vt.x, vt.y) > (MUT.night ? 260 : 420) && !inFlashlight(vt, e.x, e.y) && !(e.spottedT > game.time) && !litByBeams(e.x, e.y) && !beamOn(e.vehicle)) return true;
  if (e.spottedT > game.time && vt === player) return false;
  if (isHiddenFrom(e, vt)) return true;
  if (e.building && e.building.canvas && e.building.roofAlpha > 0.5) return true;
  for (const s of smokes) if (s.r > 40 && dist2(e.x, e.y, s.x, s.y) < (s.r * 0.75) ** 2) return true;
  return false;
}
function entityTopZ(e) {
  if (e.state === 'air') return e.air * 700 + 40;
  return viewHeight(e) + LEG_H + PR + (e.vehicle ? VEHICLES[e.vehicle.type].vh : 0);
}
function drawNames(vt) {
  if (typeof RP !== 'undefined' && RP.active && RP.xray) return;
  ctx.font = `700 12.5px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for (const e of entities) {
    if (!e.alive || e.state === 'plane' || !inView(e.x, e.y, 80)) continue;
    const me = e === player && !game.demo;
    if (me && e !== game.bounty) continue;
    if (!me && (e.state === 'ground' || e.state === 'jump') && nameHidden(e, vt)) continue;
    const z = entityTopZ(e), sp = wts(e.x, e.y, z);
    let y = sp.y - (e.state === 'air' ? PR * (1 + e.air * 0.8) * cam.scale * (1 - P3.k3) : PR * cam.scale * (1 - P3.k3)) - 10;
    if (e === game.bounty) bountyDiamond(sp.x, me ? y + 2 : y - 18, 6);   // 현상금: 순위표와 같은 노란 마름모 (내 캐릭터 위에도)
    if (me) continue;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.fillStyle = e === vt ? '#ffcf5c' : e === game.bounty ? '#ffe08a' : 'rgba(255,255,255,0.92)';
    ctx.strokeText(e.name, sp.x, y); ctx.fillText(e.name, sp.x, y);
    if (e.hpShowT > 0 && e.state === 'ground') {
      const w = 42, h = 5, by = y + 4;
      ctx.globalAlpha = clamp(e.hpShowT, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sp.x - w / 2, by, w, h);
      ctx.fillStyle = e.hp > 30 ? '#ff6b6b' : '#ff3b3b'; ctx.fillRect(sp.x - w / 2, by, w * e.hp / 100, h);
      ctx.globalAlpha = 1;
    }
  }
  for (const v of vehicles) {
    const D = VEHICLES[v.type];
    if (v.dead || v.hp >= D.hp || !(v.hpShowT > 0) || !inView(v.x, v.y, 80)) continue;
    const sp = wts(v.x, v.y, (v.z || 0) + D.vh), w = 46, y = sp.y - D.wid * cam.scale - 6;
    ctx.globalAlpha = clamp(v.hpShowT, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(sp.x - w / 2, y, w, 5);
    ctx.fillStyle = v.hp < D.hp * 0.25 ? '#ff5d5d' : '#ffcf5c'; ctx.fillRect(sp.x - w / 2, y, w * clamp(v.hp / D.hp, 0, 1), 5);
    ctx.globalAlpha = 1;
  }
}
function drawDmgTexts() {
  for (const d of dmgTexts) {
    const k = d.age / 0.9, fs = (15 + Math.min(12, d.v / 6)) * (k < 0.15 ? 1 + (0.15 - k) * 3 : 1);
    const t = d.target, z = t ? viewHeight(t) + LEG_H + 30 : 30, sp = wts(d.x, d.y + PR + 8, z);
    ctx.font = `900 ${fs.toFixed(1)}px ${FONT}`; ctx.textAlign = 'center';
    ctx.globalAlpha = 1 - Math.max(0, k - 0.5) * 2;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.fillStyle = d.v >= 50 ? '#ff5d5d' : d.v >= 25 ? '#ffcf5c' : '#ffffff';
    const txt = String(Math.max(1, Math.round(d.v)));
    ctx.strokeText(txt, sp.x, sp.y); ctx.fillText(txt, sp.x, sp.y);
  }
  ctx.globalAlpha = 1;
}
// ---------- 뮤테이터 화면 효과: 야간 / 폭풍 ----------
let nightCanvas = null, rainDrops = null;
function inFlashlight(vt, x, y) {
  const d = dist(vt.x, vt.y, x, y); if (d > 720) return false;
  return Math.abs(angDiff(vt.angle, Math.atan2(y - vt.y, x - vt.x))) < 0.38;
}
// 야간전의 어둠은 천천히 더 짙어졌다가 원래대로 돌아옴 (0 = 기본 밤, 1 = 가장 어두움)
const NIGHT_CYCLE = 170;
function nightDeep() { return MUT.night ? (1 - Math.cos((game.time || 0) * TAU / NIGHT_CYCLE)) / 2 : 0; }
function wearsNvg(vt) { return !!(vt && vt.alive && vt.inv && vt.inv.nvg && vt.state === 'ground' && isWeatherDark()); }   // 어두울 때만 켜짐 (시간 흐름의 낮에는 꺼짐)
function drawNight(vt) {
  const ws = MUT.daycycle && typeof weatherState === 'function' ? weatherState(game.time, world && world.seed) : null;
  if (!MUT.night && (!ws || ws.darkness <= 0.03)) return;
  if (!vt || wearsNvg(vt)) return;
  const xr = typeof RP !== 'undefined' && RP.active && RP.xray;
  const darkAlpha = MUT.night ? (xr ? 0.42 : 0.87 + 0.105 * nightDeep()) : (xr ? ws.darkness * 0.48 : ws.darkness);
  const sc = GFX().nightSc, w = Math.ceil(W * sc), h = Math.ceil(H * sc);
  if (!nightCanvas || nightCanvas.width !== w || nightCanvas.height !== h) nightCanvas = makeCanvas(w, h);
  const g = nightCanvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  g.fillStyle = `rgba(4,7,18,${darkAlpha.toFixed(3)})`; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  const light = (x, y, z, r, a) => {
    const p = wts(x, y, z), R = Math.max(2, r * cam.scale * sc), px = p.x * sc, py = p.y * sc;
    if (px < -R || py < -R || px > w + R || py > h + R) return;
    const gr = g.createRadialGradient(px, py, 0, px, py, R); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(px - R, py - R, R * 2, R * 2);
  };
  const vz = viewHeight(vt);
  light(vt.x, vt.y, vz + 20, vt.state === 'plane' || vt.state === 'air' ? 900 : 250, 1);
  if (vt.alive && vt.state === 'ground' && !vt.vehicle) {
    const p = wts(vt.x, vt.y, vz + 20), px = p.x * sc, py = p.y * sc, Lr = 720 * cam.scale * sc;
    const a0 = Math.atan2(Math.sin(vt.angle) * P3.cyk, Math.cos(vt.angle));
    const gr = g.createRadialGradient(px, py, 0, px, py, Lr); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(px, py); g.arc(px, py, Lr, a0 - 0.38, a0 + 0.38); g.closePath(); g.fill();
  }
  // 차량 전조등: 하이빔은 길고 좁은 원뿔, 끄면 내 차 주변만 희미하게
  const beams = [];
  for (const v of vehicles) {
    if (!beamOn(v)) continue;
    const ca = Math.cos(v.angle), sa = Math.sin(v.angle), fl = VEHICLES[v.type].len / 2;
    const ax = v.x + ca * fl, ay = v.y + sa * fl;
    if (!inView(ax, ay, BEAM_LEN)) continue;
    const pts = [];
    for (let i = 0; i <= 8; i++) { const a = v.angle - BEAM_HALF + i / 8 * BEAM_HALF * 2; pts.push(wts(ax + Math.cos(a) * BEAM_LEN, ay + Math.sin(a) * BEAM_LEN, 0)); }
    const ap = wts(ax, ay, 0), mid = pts[4], R = Math.max(4, Math.hypot(mid.x - ap.x, mid.y - ap.y));
    beams.push({ ap, pts, R });
    const gr = g.createRadialGradient(ap.x * sc, ap.y * sc, 0, ap.x * sc, ap.y * sc, R * sc);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(ap.x * sc, ap.y * sc); for (const p of pts) g.lineTo(p.x * sc, p.y * sc); g.closePath(); g.fill();
    light(ax, ay, 0, 80, 0.9);
  }
  if (vt.vehicle && !beamOn(vt.vehicle)) { const v = vt.vehicle; light(v.x + Math.cos(v.angle) * 70, v.y + Math.sin(v.angle) * 70, 0, 170, 0.75); }
  for (const o of queryRect(view.x0 - 200, view.y0 - 200, view.x1 + 200, view.yb + 200)) if (!o.dead && o.type === 'lamp') light(o.x, o.y, 0, 190, 0.9);
  for (const l of world.lava) light(l.x, l.y, 0, l.R * 2.4, 0.95);
  for (const e of entities) if (e.alive && e.flashT > 0) light(e.x, e.y, 20, 220, 0.95);
  let n = 0;
  for (const p of particles) { if (n > 70) break; if (p.kind === 'flash') { light(p.x, p.y, p.z || 0, p.size * 1.3, 0.95); n++; } else if (p.kind === 'fire' && n % 2 === 0) { light(p.x, p.y, p.z || 0, p.size * 2.2, 0.45); n++; } }
  for (const L of allLasers()) if (L.warn <= 0) light(L.x, L.y, 0, 480, L.dead ? Math.max(0, L.fade) : 1);
  for (const d of drops) if (d.landed && !d.opened) light(d.x, d.y, 0, 220, 0.8);
  for (const m of missiles) light(m.x, m.y, m.z, 160, 0.8);
  g.globalCompositeOperation = 'source-over';
  ctx.drawImage(nightCanvas, 0, 0, W, H);
  // 빛줄기 자체를 살짝 보이게 (먼 곳에서도 하이빔 위치가 드러남)
  if (beams.length) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of beams) {
      const gr = ctx.createRadialGradient(b.ap.x, b.ap.y, 0, b.ap.x, b.ap.y, b.R);
      gr.addColorStop(0, 'rgba(255,236,170,0.22)'); gr.addColorStop(0.5, 'rgba(255,228,150,0.07)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(b.ap.x, b.ap.y); for (const p of b.pts) ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
function drawStorm(dt) {
  const ws = (MUT.daycycle || MUT.weather) && typeof weatherState === 'function' ? weatherState(game.time, world && world.seed) : null;
  if (MUT.daycycle && ws && ws.dusk > 0.02 && !MUT.night) {
    ctx.fillStyle = `rgba(180,85,35,${(ws.dusk * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const rainK = MUT.storm ? 1 : (MUT.weather && ws ? ws.rain : 0);
  if (rainK > 0.04) {
    if (!rainDrops) { rainDrops = []; for (let i = 0; i < 260; i++) rainDrops.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 }); }
    ctx.fillStyle = `rgba(18,26,44,${(0.2 * rainK).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `rgba(190,210,240,${(0.32 * rainK).toFixed(3)})`; ctx.lineWidth = 1.2; ctx.beginPath();
    const count = Math.round(rainDrops.length * clamp(rainK, 0.2, 1));
    for (let i = 0; i < count; i++) {
      const d = rainDrops[i];
      d.y += dt * 1.6 * d.s; d.x -= dt * 0.25 * d.s; if (d.y > 1) { d.y -= 1; d.x = Math.random() * 1.2; } if (d.x < 0) d.x += 1;
      const x = d.x * W, y = d.y * H; ctx.moveTo(x, y); ctx.lineTo(x - 7 * d.s, y + 22 * d.s);
    }
    ctx.stroke();
  }
  if (ws && ws.fog > 0.04) {
    const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.18, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    gr.addColorStop(0, `rgba(195,208,220,${(ws.fog * 0.12).toFixed(3)})`);
    gr.addColorStop(1, `rgba(180,196,210,${(ws.fog * 0.46).toFixed(3)})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  if (!MUT.storm) return;
  game.lightT = (game.lightT === undefined ? 6 : game.lightT) - dt;
  if (game.lightT <= 0) { game.lightT = 8 + Math.random() * 12; game.lightA = Math.max(game.lightA || 0, 0.55); if (!game.demo) Sfx.play('thunder', null, null, 0.45); }
  if (game.lightA > 0) { ctx.fillStyle = `rgba(230,240,255,${(game.lightA * 0.48).toFixed(3)})`; ctx.fillRect(0, 0, W, H); game.lightA = Math.max(0, game.lightA - dt * 3.5); }
}
// 야간투시경 화면: 초록 단색 + 살짝 밝힘 + 주사선 + 잡음 + 둥근 시야 (어둠은 그리지 않음)
let nvgScan = null, nvgNoise = null;
function drawNVG(vt) {
  if (!wearsNvg(vt)) return;
  if (!nvgScan) {
    nvgScan = makeCanvas(4, 4); const s = nvgScan.getContext('2d'); s.fillStyle = 'rgba(0,0,0,0.5)'; s.fillRect(0, 0, 4, 1);
    nvgNoise = makeCanvas(128, 128); const n = nvgNoise.getContext('2d'), im = n.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = v * 0.6; im.data[i + 1] = v; im.data[i + 2] = v * 0.6; im.data[i + 3] = Math.random() < 0.5 ? 60 : 0; }
    n.putImageData(im, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = 0.42; ctx.globalCompositeOperation = 'color'; ctx.fillStyle = '#4dff74'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;   // 초록은 약하게 (v7.0.1)
  ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(18,70,26,0.16)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.1; ctx.fillStyle = ctx.createPattern(nvgScan, 'repeat'); ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.18; const ox = (Math.random() * 128) | 0, oy = (Math.random() * 128) | 0;
  ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(nvgNoise, 'repeat'); ctx.fillRect(0, 0, W + 128, H + 128); ctx.translate(ox, oy);
  ctx.globalAlpha = 1;
  const R = Math.hypot(W, H) * 0.5, gr = ctx.createRadialGradient(W / 2, H / 2, R * 0.55, W / 2, H / 2, R);
  gr.addColorStop(0, 'rgba(0,10,0,0)'); gr.addColorStop(1, 'rgba(0,10,0,0.6)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function drawScreenFx(vt, dt) {
  drawNight(vt);
  drawNVG(vt);
  drawStorm(dt || 0);
  if (vignetteCanvas) ctx.drawImage(vignetteCanvas, 0, 0, W, H);
  if (game.ulCam) drawUplinkScreenFx();
  if (game.drone) {
    ctx.fillStyle = 'rgba(20,60,80,0.18)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(159,231,255,0.06)'; ctx.lineWidth = 1;
    for (let y = (game.time * 40) % 4; y < H; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }
  if (game.demo || !vt) return;
  if (vt.alive && vt.outZone) { ctx.fillStyle = `rgba(150,20,80,${0.16 + Math.sin(game.time * 5) * 0.06})`; ctx.fillRect(0, 0, W, H); }
  const lowHp = vt.alive && vt.hp < 35 ? (1 - vt.hp / 35) * (0.55 + 0.45 * Math.sin(game.time * 6)) : 0;
  const red = Math.max(lowHp * 0.8, hud.dmgFlash);
  if (red > 0.01) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(200,0,0,${clamp(red * 0.55, 0, 0.6)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (hud.healFx > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, 'rgba(80,255,120,0)'); g.addColorStop(1, `rgba(80,255,120,${hud.healFx * 0.3})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (hud.swapFx > 0) {
    ctx.fillStyle = `rgba(160,90,255,${hud.swapFx * 0.35})`; ctx.fillRect(0, 0, W, H);
  }
  if (isCloaked(vt)) { ctx.fillStyle = 'rgba(80,255,200,0.06)'; ctx.fillRect(0, 0, W, H); }
  if (vt.alive && (vt.adrenT || 0) > 0 && vt === player && !game.demo) {
    const ak = clamp(Math.min((ADREN.dur - vt.adrenT) / 0.15, vt.adrenT / 0.25), 0, 1);
    const ag = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    ag.addColorStop(0, 'rgba(210,145,55,0)');
    ag.addColorStop(0.72, `rgba(210,145,55,${(0.11 * ak).toFixed(3)})`);
    ag.addColorStop(1, `rgba(18,12,6,${(0.32 * ak).toFixed(3)})`);
    ctx.fillStyle = ag; ctx.fillRect(0, 0, W, H);
    // 겉부분 미세 집중 속도선
    ctx.save(); ctx.strokeStyle = `rgba(242,182,50,${(0.14 * ak).toFixed(3)})`; ctx.lineWidth = 1.5;
    const rIn = Math.min(W, H) * 0.44, rOut = Math.hypot(W, H) * 0.58;
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + Math.sin(game.time * 4 + i) * 0.04;
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * rIn, H / 2 + Math.sin(a) * rIn);
      ctx.lineTo(W / 2 + Math.cos(a) * rOut, H / 2 + Math.sin(a) * rOut); ctx.stroke();
    }
    ctx.restore();
  }
}

function bountyDiamond(x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffcf5c'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
  ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
  ctx.restore();
}
