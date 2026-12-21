// ================= 그리기: 새 투척물 · 지뢰 · 공습 · 추적 다트 · 섬광 =================

// ---------- 투척 미리보기 (종류마다 다른 범위 표시) ----------
function drawThrowPreview(vt) {
  const p = player;
  if (game.demo || !p || vt !== p || !p.alive || p.state !== 'ground' || p.vehicle || game.drone || game.fullmap || game.paused || (p.slot !== 3 && !p.cook) || hud.hover) return;
  const t = p.cook ? p.cook.type : p.inv[p.throwType] > 0 ? p.throwType : null; if (!t) return;
  const O = ORD[t];
  if (O.place) { drawPlacePreview(p, t); return; }
  const w = aimPoint(p), maxD = O.maxD || 640, d = clamp(dist(p.x, p.y, w.x, w.y), 55, maxD), maxF = O.fuse;
  const fuseNow = throwFuse(t, p.cook ? p.cook.t : 0);
  // 추적탄은 멈출 때까지만, 나머지는 신관만큼 궤적을 그린다
  const flight = t === 'seeker' ? 2 : maxF;
  const key = `${Math.round(p.x)},${Math.round(p.y)},${p.angle.toFixed(3)},${Math.round(d)},${t},${MUT.lowgrav ? 1 : 0}`;
  if (key !== PRED.key) { PRED.key = key; PRED.res = predictGrenade(p.x, p.y, p.angle, d, flight, PRED.pts); }
  const pts = PRED.pts, nAll = pts.length / 3, nUse = Math.max(2, Math.min(nAll, Math.ceil((t === 'seeker' ? flight : fuseNow) * 30) + 1));
  const ex = pts[(nUse - 1) * 3], ey = pts[(nUse - 1) * 3 + 1];
  const R = O.r, danger = O.lethal && R > 0 && dist(ex, ey, p.x, p.y) < R * 0.85;
  const col = danger ? '255,77,109' : O.col;
  ctx.save();
  ctx.lineWidth = 2.5; ctx.setLineDash([7, 7]); ctx.lineDashOffset = -game.time * 30; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
  for (let i = 0; i < nUse; i++) { const s = wts(pts[i * 3], pts[i * 3 + 1], 0); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }
  ctx.stroke();
  ctx.strokeStyle = `rgba(${col},0.95)`; ctx.beginPath();
  for (let i = 0; i < nUse; i++) { const s = wts(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }
  ctx.stroke(); ctx.setLineDash([]);
  const c = wts(ex, ey, 0), pulse = 0.5 + 0.5 * Math.sin(game.time * 7);
  if (t === 'cas') drawCasPreview(p, ex, ey, pulse);
  else if (R > 0) {
    const rx = R * cam.scale, ry = R * cam.scale * P3.cyk;
    ctx.fillStyle = `rgba(${col},${0.08 + pulse * 0.06})`; ctx.strokeStyle = `rgba(${col},0.8)`; ctx.lineWidth = 2;
    if (t === 'flash') ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    if (t === 'seeker') { ctx.strokeStyle = `rgba(${col},0.35)`; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.ellipse(c.x, c.y, SEEK_R * cam.scale, SEEK_R * cam.scale * P3.cyk, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  }
  ctx.fillStyle = `rgba(${col},1)`; ctx.beginPath(); ctx.ellipse(c.x, c.y, 5, 5 * P3.cyk, 0, 0, TAU); ctx.fill();
  if (danger) txt(Lg('내 위치가 폭발 범위 안', 'You are inside the blast'), c.x, c.y - R * cam.scale * P3.cyk - 12, 12, '#ff4d6d', 'center', 900, 3);
  else if (O.cook && p.cook) txt(fuseNow.toFixed(1) + 's', c.x, c.y - R * cam.scale * P3.cyk - 12, 12, '#ffcf5c', 'center', 900, 3);
  ctx.restore();
}
// CAS: 착탄 지점 기준 실제 공습 범위를 바닥에 미리 그려 준다
function drawCasPreview(p, ex, ey, pulse) {
  const M = CAS_MODES[p.casMode || 0], a = p.angle;
  ctx.fillStyle = `rgba(255,70,70,${0.08 + pulse * 0.06})`; ctx.strokeStyle = 'rgba(255,90,90,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([9, 7]);
  ctx.beginPath();
  if (M.r) { const c = wts(ex, ey, 0); ctx.ellipse(c.x, c.y, M.r * cam.scale, M.r * cam.scale * P3.cyk, 0, 0, TAU); }
  else polyStrip(ex - Math.cos(a) * 130, ey - Math.sin(a) * 130, a, M.len, M.wid);
  ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  const c = wts(ex, ey, 0);
  txt(M.name() + Lg('  ·  R 변경', '  ·  R to switch'), c.x, c.y + 22, 12, '#ff9b9b', 'center', 900, 3);
}
// 바닥 위 직사각형 띠 (화면 좌표로 변환해서 경로만 만든다)
function polyStrip(x0, y0, a, len, wid) {
  const c = Math.cos(a), s = Math.sin(a), nx = -s * wid / 2, ny = c * wid / 2;
  const P = [[x0 + nx, y0 + ny], [x0 + c * len + nx, y0 + s * len + ny], [x0 + c * len - nx, y0 + s * len - ny], [x0 - nx, y0 - ny]];
  P.forEach((q, i) => { const w = wts(q[0], q[1], 0); if (i) ctx.lineTo(w.x, w.y); else ctx.moveTo(w.x, w.y); });
  ctx.closePath();
}
function drawPlacePreview(p, t) {
  const a = p.angle, x = p.x + Math.cos(a) * 30, y = p.y + Math.sin(a) * 30, c = wts(x, y, 0);
  const trig = t === 'mine' ? 28 : 40, R = ORD[t].r, col = ORD[t].col;
  ctx.save();
  ctx.strokeStyle = `rgba(${col},0.5)`; ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.ellipse(c.x, c.y, R * cam.scale, R * cam.scale * P3.cyk, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = `rgba(${col},0.22)`; ctx.strokeStyle = `rgba(${col},0.95)`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, trig * cam.scale, trig * cam.scale * P3.cyk, 0, 0, TAU); ctx.fill(); ctx.stroke();
  const own = mines.filter(m => m.owner === p && m.type === t).length;
  txt(Lg(`클릭: 설치  (${own}/${MINE_CAP[t]})`, `Click: place  (${own}/${MINE_CAP[t]})`), c.x, c.y + trig * cam.scale * P3.cyk + 14, 12, `rgb(${col})`, 'center', 900, 3);
  ctx.restore();
}

// ---------- 새 투척물 모양 ----------
function drawOrdGrenade(g) {
  const blink = (fast) => Math.sin(game.time * (fast ? 30 : 10)) > 0.2;
  switch (g.type) {
    case 'flash':
      ctx.fillStyle = '#c9ced4'; ctx.fillRect(-4.5, -8, 9, 16); ctx.fillStyle = '#2a2e33'; ctx.fillRect(-4.5, -3, 9, 2); ctx.fillRect(-4.5, 2, 9, 2);
      ctx.fillStyle = '#e8eaed'; ctx.fillRect(-2, -10, 4, 3);
      return true;
    case 'cluster':
      ctx.fillStyle = '#7a3b2e'; circle(ctx, 0, 0, 8); ctx.fill(); ctx.strokeStyle = '#2b130e'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#e0a060'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; circle(ctx, Math.cos(a) * 4.5, Math.sin(a) * 4.5, 1.6); ctx.fill(); }
      if (g.fuse < 1 && blink(true)) { ctx.fillStyle = 'rgba(255,60,60,0.9)'; circle(ctx, 0, 0, 2.4); ctx.fill(); }
      return true;
    case 'bomblet':
      ctx.fillStyle = '#5a2c22'; circle(ctx, 0, 0, 4.2); ctx.fill(); ctx.fillStyle = blink(true) ? '#ff5a3c' : '#c08050'; circle(ctx, 0, 0, 1.8); ctx.fill();
      return true;
    case 'seeker':
      ctx.fillStyle = '#2c6b8a'; circle(ctx, 0, 0, 7.5); ctx.fill(); ctx.strokeStyle = '#0f2a38'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#9fe7ff'; ctx.fillRect(-6, -1.2, 12, 2.4);
      if (g.chase ? blink(true) : blink(false)) { ctx.fillStyle = g.chase ? '#ff3b3b' : '#6fd7ff'; circle(ctx, 0, 0, 2.6); ctx.fill(); }
      return true;
    case 'cas':
      ctx.fillStyle = '#c0392b'; ctx.fillRect(-4, -9, 8, 18); ctx.fillStyle = '#f5d76e'; ctx.fillRect(-4, -9, 8, 3);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ASSETS.glow, -10, -18, 20, 20); ctx.globalCompositeOperation = 'source-over';
      return true;
    case 'molotov':
      ctx.fillStyle = '#9a4f24'; ctx.fillRect(-4, -4, 8, 12); ctx.fillStyle = '#b86832'; ctx.fillRect(-2, -9, 4, 5);
      ctx.fillStyle = '#ffd06b'; circle(ctx, 0, -11, 3.2); ctx.fill();
      return true;
    case 'c4':
      ctx.fillStyle = '#3b424a'; ctx.fillRect(-6, -4.5, 12, 9); ctx.fillStyle = '#d4b84a'; ctx.fillRect(-4, -2.5, 5, 2.5);
      ctx.fillStyle = blink(false) ? '#ff3b3b' : '#702020'; circle(ctx, 3, -1, 1.8); ctx.fill();
      return true;
  }
  return false;
}
// 추적탄이 대상을 쫓을 때: 땅 위 추적선 (모두에게 보임 → 피할 기회)
function drawSeekerLinks() {
  for (const g of grenades) {
    if (g.type !== 'seeker' || !g.chase || !g.target || !inView(g.x, g.y, 300)) continue;
    const t = g.target;
    ctx.strokeStyle = `rgba(255,70,70,${0.35 + 0.25 * Math.sin(game.time * 20)})`; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(t.x, t.y); ctx.stroke(); ctx.setLineDash([]);
  }
}

// ---------- 지뢰 (바닥) ----------
// 지뢰밭 경고 표지판 (말뚝 + 붉은 삼각형) · 테두리 줄
function drawMinefieldSigns() {
  for (const F of world.minefields || []) {
    const r = Math.hypot(F.w, F.h) / 2 + 30;
    if (!inView(F.x, F.y, r)) continue;
    // 테두리: 말뚝 사이 낮은 줄 (짧은 점선)
    const lh = 26 * Math.max(P3.T, 0.35);
    const corner = (su, sv, m, dz) => { const u = su * (F.w / 2 + m), v = sv * (F.h / 2 + m); return [F.x + u * F.c - v * F.s, F.y + u * F.s + v * F.c - dz]; };
    const quad = (m, dz) => { ctx.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([su, sv], i) => { const [x, y] = corner(su, sv, m, dz); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); };
    // 바닥: 옅은 붉은 위험 구역 + 빗금 (멀리서도 보임)
    quad(14, 0); ctx.fillStyle = 'rgba(200,56,47,0.10)'; ctx.fill();
    ctx.save(); quad(14, 0); ctx.clip();
    ctx.strokeStyle = 'rgba(200,56,47,0.16)'; ctx.lineWidth = 10;
    for (let k = -r; k < r; k += 46) { ctx.beginPath(); ctx.moveTo(F.x + k - r, F.y - r); ctx.lineTo(F.x + k + r, F.y + r); ctx.stroke(); }
    ctx.restore();
    // 테두리: 노랑·검정 경고 줄
    quad(14, lh * 0.4); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,20,20,0.75)'; ctx.stroke();
    ctx.setLineDash([12, 10]); ctx.strokeStyle = 'rgba(255,200,60,0.95)'; ctx.stroke(); ctx.setLineDash([]);
    for (const s of F.signs) {
      const tx = s.x, ty = s.y - lh, z = 12;
      ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = '#c8382f'; ctx.beginPath(); ctx.moveTo(tx, ty - z); ctx.lineTo(tx + z, ty + z * 0.7); ctx.lineTo(tx - z, ty + z * 0.7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f1e6d0'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#f1e6d0'; ctx.fillRect(tx - 1, ty - z * 0.45, 2, z * 0.6); ctx.fillRect(tx - 1, ty + z * 0.3, 2, 2);
    }
  }
}
// 지도용 지뢰밭 영역
function drawMinefieldMap(toS, k) {
  for (const F of world.minefields || []) {
    ctx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([su, sv], i) => { const u = su * F.w / 2, v = sv * F.h / 2, [x, y] = toS(F.x + u * F.c - v * F.s, F.y + u * F.s + v * F.c); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.fillStyle = 'rgba(200,56,47,0.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,120,100,0.8)'; ctx.lineWidth = 1; ctx.stroke();
  }
}
function drawMines(vt) {
  if (world.minefields && world.minefields.length) drawMinefieldSigns();
  if (!mines.length) return;
  const viewer = game.demo ? null : (player && player.alive ? player : vt);
  for (const m of mines) {
    if (!inView(m.x, m.y, 30)) continue;
    let a = game.demo ? 0.35 : mineAlpha(m, viewer);
    if (m.trig >= 0) a = 1;
    if (a <= 0.01) continue;
    const own = viewer && m.owner === viewer, at = m.type === 'atmine';
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot); ctx.globalAlpha = a;
    const r = at ? 15 : 10;
    ctx.fillStyle = at ? '#4a4f57' : '#5b6447'; circle(ctx, 0, 0, r); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = at ? '#353a40' : '#444c34'; circle(ctx, 0, 0, r * 0.55); ctx.fill();
    if (at) { ctx.fillStyle = '#2a2d31'; for (let i = 0; i < 4; i++) { const q = i / 4 * TAU; circle(ctx, Math.cos(q) * r * 0.78, Math.sin(q) * r * 0.78, 1.8); ctx.fill(); } }
    // 작동 중 표시등 (가까이 있거나 설치자에게만 보임)
    const armed = m.armT <= 0;
    if (m.trig >= 0 || (armed && a > 0.5 && Math.sin(m.t * 4) > 0.6) || (!armed && own)) {
      ctx.fillStyle = m.trig >= 0 ? '#ff2a2a' : armed ? '#ff4d4d' : '#ffcf5c';
      circle(ctx, 0, 0, 2.6); ctx.fill();
    }
    ctx.restore();
    if (own) {
      ctx.strokeStyle = at ? 'rgba(255,170,60,0.55)' : 'rgba(255,90,90,0.55)'; ctx.lineWidth = 1.5 / Math.max(0.4, cam.scale); ctx.setLineDash([4, 5]);
      circle(ctx, m.x, m.y, at ? 40 : 28); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- 공습 경고 구역 (바닥) + 전투기 (하늘) ----------
function drawStrikeZones() {
  if (!strikes.length) return;
  const t = game.time;
  for (const s of strikes) {
    if (s.mode === 'gun' || !inView(s.x, s.y, (s.r || s.wid + 800))) continue;   // 기총 소사는 구역을 보여 주지 않음
    const k = clamp(1 - s.t / s.max, 0, 1), blink = 0.55 + 0.45 * Math.sin(t * (s.t < 1 ? 22 : 9));
    ctx.save();
    ctx.beginPath();
    if (s.r) circle(ctx, s.x, s.y, s.r);
    else {
      const c = Math.cos(s.a), sn = Math.sin(s.a), nx = -sn * s.wid / 2, ny = c * s.wid / 2;
      ctx.moveTo(s.x0 + nx, s.y0 + ny); ctx.lineTo(s.x1 + nx, s.y1 + ny); ctx.lineTo(s.x1 - nx, s.y1 - ny); ctx.lineTo(s.x0 - nx, s.y0 - ny); ctx.closePath();
    }
    ctx.fillStyle = `rgba(255,40,40,${0.07 + k * 0.12})`; ctx.fill();
    ctx.strokeStyle = `rgba(255,70,70,${0.5 + 0.4 * blink})`; ctx.lineWidth = 4; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -t * 60; ctx.stroke(); ctx.setLineDash([]);
    // 사선 해칭
    ctx.clip();
    ctx.strokeStyle = `rgba(255,60,60,${0.12 + 0.1 * blink})`; ctx.lineWidth = 10;
    const ext = s.r || Math.max(Math.abs(s.x1 - s.x0), Math.abs(s.y1 - s.y0)) / 2 + s.wid, cx = s.r ? s.x : (s.x0 + s.x1) / 2, cy = s.r ? s.y : (s.y0 + s.y1) / 2;
    ctx.beginPath(); for (let d = -ext * 2; d < ext * 2; d += 46) { ctx.moveTo(cx + d - ext, cy - ext); ctx.lineTo(cx + d + ext, cy + ext); } ctx.stroke();
    ctx.restore();
  }
}
// 남은 시간 숫자는 연기에 가리지 않도록 HUD 층에서 그린다
function drawStrikeCountdowns() {
  for (const s of strikes) {
    if (s.t <= 0 || s.mode === 'gun' || !inView(s.x, s.y, 200)) continue;
    const sc = worldToScreen(s.x, s.y, 0), big = s.t < 1;
    txt(s.t.toFixed(1), sc.x, sc.y - 46, big ? 22 : 18, big ? '#ffffff' : '#ff8080', 'center', 900, 4);
  }
}
function drawStrikeJets() {
  for (const s of strikes) {
    if (!s.jet || s.jet.k > 1.05) continue;
    // 활주선을 따라 화면 밖에서 들어와 밖으로 빠져나감
    const ax = s.r ? s.x - Math.cos(s.a) * 2600 : s.x0 - Math.cos(s.a) * 1800, ay = s.r ? s.y - Math.sin(s.a) * 2600 : s.y0 - Math.sin(s.a) * 1800;
    const bx = s.r ? s.x + Math.cos(s.a) * 2600 : s.x1 + Math.cos(s.a) * 1800, by = s.r ? s.y + Math.sin(s.a) * 2600 : s.y1 + Math.sin(s.a) * 1800;
    const x = lerp(ax, bx, s.jet.k), y = lerp(ay, by, s.jet.k);
    if (!inView(x, y, 600 + 700 * P3.T)) continue;
    const k2 = 1 - P3.k3;
    drawPlaneShape(x + 120 * k2, y + 170 * k2, s.a, 0.35, true);
    ctx.save(); lift(650); drawJetShape(x, y, s.a); ctx.restore();
  }
}
function drawJetShape(x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#4b5560';
  ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(10, -8); ctx.lineTo(-10, -44); ctx.lineTo(-22, -44); ctx.lineTo(-14, -8); ctx.lineTo(-40, -6); ctx.lineTo(-52, -22); ctx.lineTo(-58, -22); ctx.lineTo(-54, 0);
  ctx.lineTo(-58, 22); ctx.lineTo(-52, 22); ctx.lineTo(-40, 6); ctx.lineTo(-14, 8); ctx.lineTo(-22, 44); ctx.lineTo(-10, 44); ctx.lineTo(10, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd6ff'; ctx.beginPath(); ctx.ellipse(28, 0, 10, 4, 0, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ASSETS.glow, -80, -14, 28, 28); ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

// ---------- 다트 ----------
function drawDarts() {
  for (const o of darts) {
    if (!inView(o.x, o.y, 60)) continue;
    ctx.save(); lift(o.high ? TOWER_Z + 26 : 26);
    ctx.strokeStyle = 'rgba(255,139,224,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(o.x - o.vx * 40, o.y - o.vy * 40); ctx.lineTo(o.x, o.y); ctx.stroke();
    ctx.fillStyle = '#ffd6f4'; circle(ctx, o.x, o.y, 3); ctx.fill();
    ctx.restore();
  }
}

// ---------- 섬광 화면 ----------
function drawFlashFx() {
  if (hud.flashT <= 0) return;
  const k = hud.flashT / (hud.flashMax || 1);           // 1 → 0
  const white = k > 0.45 ? 1 : k / 0.45;
  if (flashSnap && k > 0.1) { ctx.globalAlpha = clamp(k * 0.8, 0, 0.75); ctx.drawImage(flashSnap, 0, 0, W, H); ctx.globalAlpha = 1; }
  ctx.fillStyle = `rgba(255,255,250,${clamp(white * 0.97, 0, 0.97)})`; ctx.fillRect(0, 0, W, H);
}

// ---------- 위치추적: 화면 표시 ----------
// 추적 중인 적은 아무리 멀어도 강조. 화면 밖이면 가장자리 화살표 + 거리
function drawTrackMarkers(vt) {
  if (game.demo || !vt) return;
  const t = game.time, placed = [];
  for (const e of entities) {
    if (!e.alive || e === vt || !e.tracks || !isTrackedBy(e, vt)) continue;
    const left = trackLeft(e, vt), pulse = 0.6 + 0.4 * Math.sin(t * 6 + e.id);
    const wx = e.state === 'plane' && plane ? plane.x : e.x, wy = e.state === 'plane' && plane ? plane.y : e.y;
    const sp = worldToScreen(wx, wy, viewHeight(e) + LEG_H + PR + 14);
    const m = 46, on = sp.x > m && sp.y > m && sp.x < W - m && sp.y < H - m;
    const d = Math.round(dist(vt.x, vt.y, wx, wy));
    if (on) {
      ctx.save(); ctx.translate(sp.x, sp.y - 20);
      ctx.strokeStyle = `rgba(255,139,224,${pulse})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, 0); ctx.lineTo(0, 12); ctx.lineTo(-10, 0); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#ff8be0'; circle(ctx, 0, 0, 3.5); ctx.fill();
      ctx.restore();
      txt(Math.ceil(left) + 's', sp.x, sp.y - 44, 11, '#ffc4ef', 'center', 900, 3);
      // 벽 너머로도 윤곽이 보이게
      const g = worldToScreen(wx, wy, viewHeight(e) + LEG_H);
      ctx.strokeStyle = `rgba(255,139,224,${0.35 + 0.3 * pulse})`; ctx.lineWidth = 2; circle(ctx, g.x, g.y, PR * cam.scale + 6); ctx.stroke();
    } else {
      const cx = W / 2, cy = H / 2, a = Math.atan2(sp.y - cy, sp.x - cx);
      const k = Math.min((W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = cx + Math.cos(a) * k, ay = cy + Math.sin(a) * k;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
      ctx.fillStyle = `rgba(255,139,224,${0.75 + 0.25 * pulse})`; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
      // 같은 방향에 여러 명이면 이름표가 겹치지 않게 안쪽으로 밀어낸다
      let lx = ax - Math.cos(a) * 30, ly = ay - Math.sin(a) * 26;
      const dir = ly < H / 2 ? 1 : -1;
      for (let n = 0; n < 8 && placed.some(q => Math.abs(q.x - lx) < 110 && Math.abs(q.y - ly) < 14); n++) ly += 15 * dir;
      placed.push({ x: lx, y: ly });
      txt(`${e.name}  ${d}m`, lx, ly, 11, '#ffc4ef', 'center', 800, 3);
    }
  }
}
// 내가 추적당하는 중: 체력바 위 경고
function drawTrackedWarning(p, x, y) {
  const left = trackLeft(p); if (left <= 0) return;
  const s = Lg(`위치 노출 ${Math.ceil(left)}초 · 구급상자로 제거`, `Tracked ${Math.ceil(left)}s · a medkit removes it`);
  ctx.font = `800 12px ${FONT}`; const w = ctx.measureText(s).width + 30;
  const a = 0.75 + 0.25 * Math.sin(game.time * 6);
  panel(x - w / 2, y, w, 22, 11, 0.7);
  ctx.strokeStyle = `rgba(255,139,224,${a})`; ctx.lineWidth = 1.5; rrect(ctx, x - w / 2, y, w, 22, 11); ctx.stroke();
  ctx.fillStyle = '#ff8be0'; circle(ctx, x - w / 2 + 12, y + 11, 3.5); ctx.fill();
  txt(s, x + 7, y + 11.5, 12, '#ffd6f4', 'center', 800);
}
// 미니맵 · 지도: 추적 대상(분홍), 공습 구역(빨강)
function drawOrdMarkers(toS, k, big) {
  drawMinefieldMap(toS, k);
  for (const s of strikes) {
    if (s.mode === 'gun') continue;
    ctx.fillStyle = `rgba(255,60,60,${0.3 + 0.2 * Math.sin(game.time * 10)})`;
    if (s.r) { const [x, y] = toS(s.x, s.y); circle(ctx, x, y, Math.max(3, s.r * k)); ctx.fill(); }
    else { const [ax, ay] = toS(s.x0, s.y0), [bx, by] = toS(s.x1, s.y1); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(3, s.wid * k); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
  }
  if (game.demo || !player) return;
  const vt = viewerEntity();
  for (const e of entities) {
    if (!e.alive || e === vt || !e.tracks || !isTrackedBy(e, vt)) continue;
    const [x, y] = toS(e.state === 'plane' && plane ? plane.x : e.x, e.state === 'plane' && plane ? plane.y : e.y);
    ctx.fillStyle = '#ff8be0'; ctx.strokeStyle = '#2a0a22'; ctx.lineWidth = 1.5;
    circle(ctx, x, y, (3.5 + Math.sin(game.time * 6) * 1) * big); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = `rgba(255,139,224,${0.5 + 0.5 * Math.sin(game.time * 6)})`; circle(ctx, x, y, 8 * big); ctx.stroke();
  }
}
