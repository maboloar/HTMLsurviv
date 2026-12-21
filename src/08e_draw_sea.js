// ============================================================
// 바다 그리기 (v6.0): 배 물결, 배 모양·미니건 포탑, 다리 밑 배, 래그돌 시체
// ============================================================
function drawWakes() {
  if (!wakes.length) return;
  ctx.lineCap = 'round';
  // 투명도 4단계로 묶어서 한 번에 그림 (겹침 줄이고 빠르게)
  for (let b = 0; b < 4; b++) {
    const t0 = b * 0.6, t1 = t0 + 0.6;
    ctx.beginPath(); let any = false;
    for (const w of wakes) {
      if (w.t < t0 || w.t >= t1 || !inView(w.x, w.y, 120)) continue;
      const c = Math.cos(w.a), s = Math.sin(w.a), spread = w.w + w.t * (40 + 70 * w.sp), back = w.t * 26;
      const lx = w.x - c * back - s * spread, ly = w.y - s * back + c * spread, rx = w.x - c * back + s * spread, ry = w.y - s * back - c * spread;
      const L = 7 + w.t * 9;
      ctx.moveTo(lx - c * L, ly - s * L); ctx.lineTo(lx + c * L * 0.4, ly + s * L * 0.4);
      ctx.moveTo(rx - c * L, ry - s * L); ctx.lineTo(rx + c * L * 0.4, ry + s * L * 0.4);
      any = true;
    }
    if (!any) continue;
    ctx.strokeStyle = `rgba(235,247,252,${0.55 - b * 0.13})`; ctx.lineWidth = 3.2 - b * 0.5; ctx.stroke();
  }
  // 갓 생긴 물결의 하얀 거품 (배 뒤 가운데)
  for (const [t0, t1, al] of [[0, 0.22, 0.2], [0.22, 0.5, 0.1]]) {
    ctx.fillStyle = `rgba(240,250,255,${al})`; ctx.beginPath();
    for (const w of wakes) { if (w.t < t0 || w.t >= t1 || w.hov || !inView(w.x, w.y, 60)) continue; const r = (w.w * 0.32 + w.t * 12) * (0.5 + w.sp * 0.5); ctx.moveTo(w.x + r, w.y); ctx.arc(w.x, w.y, r, 0, TAU); }
    ctx.fill();
  }
}
// 호버크래프트 (차량 좌표계: x가 앞). skirt: 고무 스커트, fans: 위에서 본 덕트 팬
function drawHoverTop(v, D, skirt, fans) {
  const hl = D.len / 2, hw = D.wid / 2, col = D.color;
  if (skirt) {
    ctx.fillStyle = '#1d1f22'; rrect(ctx, -hl, -hw, D.len, D.wid, hw * 0.9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;   // 스커트 주름
    ctx.beginPath(); for (let x = -hl + 10; x < hl - 8; x += 7) { ctx.moveTo(x, -hw); ctx.lineTo(x, -hw + 5); ctx.moveTo(x, hw); ctx.lineTo(x, hw - 5); } ctx.stroke();
  }
  // 갑판: 앞이 둥근 선체 + 테두리 범퍼
  ctx.fillStyle = shadeHex(col, -28); rrect(ctx, -hl + 4, -hw + 5, D.len - 8, D.wid - 10, hw * 0.7); ctx.fill();
  ctx.fillStyle = col; rrect(ctx, -hl + 7, -hw + 7, D.len - 14, D.wid - 14, hw * 0.55); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-hl + 14, -hw + 8, D.len - 34, 2.5);   // 윗면 빛
  ctx.fillStyle = '#f1f1f1'; ctx.fillRect(-hl + 22, -1.5, hl * 0.9, 3);   // 가운데 흰 줄
  // 객실: 둘러싼 앞유리 + 지붕
  ctx.fillStyle = shadeHex(col, -45); rrect(ctx, -hl * 0.2, -hw + 11, hl * 0.78, D.wid - 22, 5); ctx.fill();
  ctx.fillStyle = 'rgba(70,110,140,0.95)'; rrect(ctx, hl * 0.32, -hw + 11, 8, D.wid - 22, 4); ctx.fill();
  ctx.fillStyle = shadeHex(col, 18); rrect(ctx, -hl * 0.16, -hw + 13, hl * 0.44, D.wid - 26, 4); ctx.fill();
  // 뒤 엔진 덮개 + 방향타
  ctx.fillStyle = '#3a3e44'; rrect(ctx, -hl + 8, -hw * 0.3, 12, hw * 0.6, 3); ctx.fill();
  if (fans) {
    for (const sy of [-hw * 0.5, hw * 0.5]) {
      const fx = -hl + 12;
      ctx.fillStyle = '#25282c'; ctx.fillRect(fx - 5, sy - 11, 8, 22);   // 덕트 (위에서 보면 두꺼운 고리)
      ctx.fillStyle = '#8c939a'; ctx.fillRect(fx - 1, sy - 9, 2, 18);   // 팬 날개
      ctx.fillStyle = '#d0d4d8'; ctx.fillRect(fx - 11, sy - 7, 2, 14);   // 방향타
    }
  }
  ctx.fillStyle = '#fff7c2'; ctx.fillRect(hl - 6, -hw * 0.45, 3, 5); ctx.fillRect(hl - 6, hw * 0.45 - 5, 3, 5);
  ctx.fillStyle = '#ff5a4a'; ctx.fillRect(-hl + 5, -hw + 9, 2, 3); ctx.fillStyle = '#4ade80'; ctx.fillRect(-hl + 5, hw - 12, 2, 3);
}
// 2.5D 호버크래프트: 부푼 고무 스커트(층), 갑판, 유리창 객실, 세워진 덕트 팬
function drawHover3D(v, D, z) {
  const T = P3.T, hl = D.len / 2, hw = D.wid / 2, c = Math.cos(v.angle), s = Math.sin(v.angle);
  const top = (zz, f) => { ctx.save(); ctx.translate(v.x, v.y - (z + zz) * T); ctx.rotate(v.angle); f(); ctx.restore(); };
  // 스커트: 아래로 갈수록 좁아지는 고무 층
  for (let i = 0; i <= 4; i++) {
    const k = 0.9 + i * 0.025, zz = i * 2.2;
    top(zz, () => { ctx.fillStyle = i === 4 ? '#2a2d31' : '#17191c'; rrect(ctx, -hl * k, -hw * k, D.len * k, D.wid * k, hw * k * 0.9); ctx.fill(); });
  }
  if (v.dead) { top(10, () => { ctx.fillStyle = '#2b2725'; rrect(ctx, -hl + 6, -hw + 6, D.len - 12, D.wid - 12, hw * 0.5); ctx.fill(); }); return; }
  // 갑판 옆면 + 윗면
  const lift0 = pts => pts.map(q => [q[0], q[1] - z * T]);
  sides3(lift0(rectPts(v, -hl + 6, hl - 6, -hw + 6, hw - 6)), 9, 14, D.color);
  top(14, () => drawHoverTop(v, D, false, false));
  // 객실
  sides3(lift0(rectPts(v, -hl * 0.2, hl * 0.42, -hw + 11, hw - 11)), 14, 27, shadeHex(D.color, -20), true);
  top(27, () => {
    ctx.fillStyle = 'rgba(70,110,140,0.95)'; rrect(ctx, hl * 0.3, -hw + 11, 7, D.wid - 22, 3); ctx.fill();
    ctx.fillStyle = shadeHex(D.color, 18); rrect(ctx, -hl * 0.2, -hw + 11, hl * 0.5, D.wid - 22, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-hl * 0.15, -hw + 13, hl * 0.35, 3);
  });
  // 덕트 팬: 진행 방향을 보는 세워진 고리 (뒤 → 앞 순서로 두께)
  const spin = (v.wheel || 0) * 3, R = 10;
  for (const sy of [-hw * 0.53, hw * 0.53]) {
    const fx = -hl + 12, bx = v.x + c * fx - s * sy, by = v.y + s * fx + c * sy;
    // 받침대
    ctx.strokeStyle = '#2b2e33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by - (z + 14) * T); ctx.lineTo(bx, by - (z + 18) * T); ctx.stroke();
    for (const off of [-2.5, 2]) {
      ctx.save(); ctx.transform(-s, c, 0, -T, bx + c * off, by + s * off - (z + 14 + R) * T);
      ctx.strokeStyle = off < 0 ? '#16181b' : '#3d4248'; ctx.lineWidth = off < 0 ? 5 : 3.5; circle(ctx, 0, 0, R); ctx.stroke();
      if (off > 0) {
        ctx.fillStyle = 'rgba(25,28,32,0.55)'; circle(ctx, 0, 0, R - 2); ctx.fill();
        ctx.strokeStyle = '#9aa1a8'; ctx.lineWidth = 2.2; ctx.beginPath();
        for (let b = 0; b < 3; b++) { const a = spin + b * TAU / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (R - 2), Math.sin(a) * (R - 2)); } ctx.stroke();
        ctx.fillStyle = '#d35400'; circle(ctx, 0, 0, 2.2); ctx.fill();
      }
      ctx.restore();
    }
    // 방향타
    const rx = fx - 8, rbx = v.x + c * rx - s * sy, rby = v.y + s * rx + c * sy;
    ctx.strokeStyle = '#d0d4d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rbx, rby - (z + 15) * T); ctx.lineTo(rbx, rby - (z + 14 + R * 2) * T); ctx.stroke();
  }
}
// 배 윗면 (차량 좌표계: x가 앞)
function drawBoatTop(v, D) {
  const hl = D.len / 2, hw = D.wid / 2;
  if (v.dead) { ctx.fillStyle = '#2b2725'; boatHull(hl, hw, 0.35); ctx.fill(); return; }
  if (v.type === 'hover') { drawHoverTop(v, D, true, true); return; }
  const tone = v.type === 'gunboat' ? ['#3f4a3c', '#5b6b56', '#6f7f68'] : v.type === 'jetski' ? ['#c9ccd0', '#f2f2f2', '#e74c3c'] : ['#22426e', '#f2efe6', '#2e5d9a'];
  ctx.fillStyle = tone[0]; boatHull(hl, hw, 1); ctx.fill();
  ctx.fillStyle = tone[1]; boatHull(hl - 3, hw - 3, 1); ctx.fill();
  if (v.type === 'jetski') {
    ctx.fillStyle = tone[2]; ctx.fillRect(-hl * 0.2, -hw + 3, hl * 0.9, 3); ctx.fillRect(-hl * 0.2, hw - 6, hl * 0.9, 3);
    ctx.fillStyle = '#222'; rrect(ctx, -hl * 0.55, -4.5, hl * 0.8, 9, 4); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(hl * 0.3, -hw + 2); ctx.lineTo(hl * 0.3, hw - 2); ctx.stroke();
  } else if (v.type === 'speedboat') {
    ctx.fillStyle = tone[2]; boatHull(hl - 3, hw - 3, 1); ctx.save(); ctx.clip(); ctx.fillStyle = tone[1]; ctx.fillRect(-hl, -hw + 7, D.len, D.wid - 14); ctx.restore();
    ctx.fillStyle = 'rgba(150,205,235,0.8)'; ctx.beginPath(); ctx.moveTo(hl * 0.28, -hw + 7); ctx.quadraticCurveTo(hl * 0.42, 0, hl * 0.28, hw - 7); ctx.lineTo(hl * 0.18, hw - 9); ctx.quadraticCurveTo(hl * 0.3, 0, hl * 0.18, -hw + 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9bfa6'; rrect(ctx, -hl * 0.55, -hw + 8, hl * 0.7, D.wid - 16, 4); ctx.fill();
    ctx.fillStyle = '#2b2b2b'; rrect(ctx, -hl - 6, -6, 10, 12, 2); ctx.fill();
  } else {
    // 미니건 보트: 조타실 + 갑판 철판
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    for (let x = -hl + 12; x < hl * 0.5; x += 16) { ctx.beginPath(); ctx.moveTo(x, -hw + 6); ctx.lineTo(x, hw - 6); ctx.stroke(); }
    ctx.fillStyle = '#4b5946'; rrect(ctx, -hl * 0.62, -hw + 8, hl * 0.55, D.wid - 16, 3); ctx.fill();
    ctx.fillStyle = 'rgba(140,190,215,0.7)'; ctx.fillRect(-hl * 0.1, -hw + 10, 4, D.wid - 20);
    ctx.fillStyle = '#2b2b2b'; rrect(ctx, -hl - 7, -7, 11, 14, 2); ctx.fill();
  }
}
// ---------- 2.5D 배 모델 (v6.8): 뾰족한 이물의 선체 옆면(아래로 좁아짐) + 흘수선 띠 + 뱃전 + 종류별 윗부분 ----------
const BOAT3 = {
  jetski:    { hull: '#d4d7db', boot: '#c0392b', rim: '#f4f4f4' },
  speedboat: { hull: '#f0ece2', boot: '#22426e', rim: '#2e5d9a' },
  gunboat:   { hull: '#47533f', boot: '#1f241c', rim: '#6f7f68' },
};
function hullPts(hl, hw) {
  const P = [], q = (t, a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([q(t, hl, hl * 0.55, hl * 0.05), q(t, 0, -hw * 1.02, -hw)]); }
  P.push([-hl, -hw * 0.9], [-hl, hw * 0.9]);
  for (let i = 0; i < 6; i++) { const t = i / 6; P.push([q(t, hl * 0.05, hl * 0.55, hl), q(t, hw, hw * 1.02, 0)]); }
  return P;
}
function drawBoat3D(v, D, z) {
  const T = P3.T, c = Math.cos(v.angle), s = Math.sin(v.angle), hl = D.len / 2, hw = D.wid / 2, deck = D.vh;
  const W = (lx, ly, lz) => [v.x + c * lx - s * ly, v.y + s * lx + c * ly - (z + lz) * T];
  const B = BOAT3[v.type] || BOAT3.speedboat, dead = !!v.dead;
  const top = hullPts(hl, hw), bot = top.map(p => [p[0] * 0.9 - 2, p[1] * 0.62]), n = top.length;
  const hullC = dead ? '#2b2725' : B.hull;
  // 선체 옆면: 보이는 면만 (볼록해서 겹치지 않음). 아래 흘수선 띠 · 위 뱃전 띠
  for (let i = 0; i < n; i++) {
    const a = top[i], b = top[(i + 1) % n], a0 = bot[i], b0 = bot[(i + 1) % n];
    let nx = b[1] - a[1], ny = -(b[0] - a[0]); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    if (nx * (a[0] + b[0]) + ny * (a[1] + b[1]) < 0) { nx = -nx; ny = -ny; }
    const wnx = c * nx - s * ny, wny = s * nx + c * ny;
    if (wny <= 0.02) continue;
    const lit = wnx * LIGHT3.x + wny * LIGHT3.y;
    const at = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    const band = (k0, k1, col) => {   // 아래(k=0)~위(k=1) 사이 띠
      const pa0 = at(a0, a, k0), pb0 = at(b0, b, k0), pa1 = at(a0, a, k1), pb1 = at(b0, b, k1);
      const q0 = W(pa0[0], pa0[1], deck * k0), q1 = W(pb0[0], pb0[1], deck * k0), q2 = W(pb1[0], pb1[1], deck * k1), q3 = W(pa1[0], pa1[1], deck * k1);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.closePath(); ctx.fill();
    };
    const sh = Math.round(-26 + lit * 22);
    band(0, 1, shadeHex(hullC, sh));
    if (!dead) { band(0, 0.28, shadeHex(B.boot, sh)); band(0.84, 1, shadeHex(B.rim, sh + 6)); }
  }
  // 갑판 (위에서 본 그림을 뱃전 높이에)
  ctx.save(); ctx.translate(v.x, v.y - (z + deck) * T); ctx.rotate(v.angle); drawBoatTop(v, D); ctx.restore();
  if (dead) return;
  const box = (x0, x1, y0, y1, zb, zt, col, glass) => sides3(rectPts(v, x0, x1, y0, y1).map(q => [q[0], q[1] - z * T]), zb, zt, col, glass);
  const roof = (x0, x1, y0, y1, zt, col) => { ctx.save(); ctx.translate(v.x, v.y - (z + zt) * T); ctx.rotate(v.angle); ctx.fillStyle = col; rrect(ctx, x0, y0, x1 - x0, y1 - y0, 2); ctx.fill(); ctx.restore(); };
  const line = (p, q, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
  if (v.type === 'jetski') {
    box(-hl * 0.55, hl * 0.25, -4.5, 4.5, deck, deck + 6, '#232323');   // 안장
    roof(-hl * 0.55, hl * 0.25, -4.5, 4.5, deck + 6, '#2e2e2e');
    line(W(hl * 0.32, 0, deck), W(hl * 0.36, 0, deck + 12), '#3a3a3a', 3);   // 핸들 기둥
    line(W(hl * 0.36, -hw + 3, deck + 12), W(hl * 0.36, hw - 3, deck + 12), '#2a2a2a', 3);
  } else if (v.type === 'speedboat') {
    // 비스듬한 앞유리 + 조종석 + 선외기
    const g = [W(hl * 0.3, -hw + 7, deck), W(hl * 0.3, hw - 7, deck), W(hl * 0.18, hw - 9, deck + 13), W(hl * 0.18, -hw + 9, deck + 13)];
    ctx.fillStyle = 'rgba(140,195,225,0.72)'; ctx.beginPath(); g.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c8ccd2'; ctx.lineWidth = 1.5; ctx.stroke();
    box(-hl * 0.5, -hl * 0.38, -hw + 8, hw - 8, deck, deck + 9, '#b9ae93');   // 좌석 등받이
    box(-hl - 7, -hl + 1, -6, 6, deck - 10, deck + 9, '#2b2b2b');   // 선외기
    roof(-hl - 7, -hl + 1, -6, 6, deck + 9, '#3a3a3a');
    // 이물 난간 (크롬)
    const rail = top.filter(p => p[0] > hl * 0.15).map(p => W(p[0] * 0.94, p[1] * 0.86, deck + 5));
    ctx.strokeStyle = 'rgba(225,230,236,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); rail.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
  } else {
    // 미니건 보트: 조타실(유리창) + 지붕 + 레이더 돛대 + 뱃전 난간
    const x0 = -hl * 0.62, x1 = -hl * 0.08, y0 = -hw + 8, y1 = hw - 8, zt = deck + 22;
    box(x0, x1, y0, y1, deck, zt, '#56644f', true);
    roof(x0 - 2, x1 + 2, y0 - 2, y1 + 2, zt, '#3c4637');
    const m0 = W((x0 + x1) / 2, 0, zt), m1 = W((x0 + x1) / 2, 0, zt + 20);
    line(m0, m1, '#2a2f28', 2.5);
    const r0 = W((x0 + x1) / 2, -9, zt + 18), r1 = W((x0 + x1) / 2, 9, zt + 18);
    line(r0, r1, '#1d211b', 3);
    ctx.fillStyle = Math.sin(game.time * 4) > 0 ? '#ff4d4d' : '#6a1d1d'; const lt = W((x0 + x1) / 2, 0, zt + 22); circle(ctx, lt[0], lt[1], 1.8); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,28,0.9)'; ctx.lineWidth = 1.2;
    for (const sg of [-1, 1]) {
      const pts = top.filter(p => p[1] * sg > hw * 0.35 && p[0] > -hl * 0.95).map(p => [p[0] * 0.96, p[1] * 0.9]);
      if (pts.length < 2) continue;
      ctx.beginPath(); pts.forEach((p, i) => { const q = W(p[0], p[1], deck + 6); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke();
      for (const p of pts) { const a1 = W(p[0], p[1], deck), a2 = W(p[0], p[1], deck + 6); line(a1, a2, 'rgba(30,34,28,0.9)', 1.2); }
    }
  }
}
function boatHull(hl, hw, k) {
  ctx.beginPath(); ctx.moveTo(hl, 0);
  ctx.quadraticCurveTo(hl * 0.55, -hw * 1.02, hl * 0.05, -hw); ctx.lineTo(-hl, -hw * 0.9 * k + (1 - k) * -hw);
  ctx.lineTo(-hl, hw * 0.9 * k + (1 - k) * hw); ctx.lineTo(hl * 0.05, hw); ctx.quadraticCurveTo(hl * 0.55, hw * 1.02, hl, 0); ctx.closePath();
}
// 미니건 포탑 (배와 따로 돌아감). 운전자 위에 그림
function drawBoatTurret(v, D, z) {
  if (!D.gun || v.dead) return;
  const p = boatGunPos(v, D), T = P3.T, a = v.tur == null ? v.angle : v.tur;
  ctx.save(); ctx.translate(p.x, p.y - (z + D.vh + 10) * T); ctx.rotate(a);
  ctx.fillStyle = '#2e352c'; circle(ctx, 0, 0, 11); ctx.fill(); ctx.strokeStyle = '#1a1e19'; ctx.lineWidth = 2; ctx.stroke();
  const heat = v.heat || 0;
  ctx.fillStyle = heat > 0.55 ? `rgb(${120 + heat * 135 | 0},${70 - heat * 30 | 0},40)` : '#3a3f38';
  ctx.fillRect(4, -5, 30, 10);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2; const sp = (game.time * 30 * (v.spin || 0)) % 3.3;
  ctx.beginPath(); for (let k = -1; k <= 1; k++) { const y = k * 3 + (sp - 1.6) * 0.4; ctx.moveTo(6, y); ctx.lineTo(34, y); } ctx.stroke();
  ctx.fillStyle = '#1b1e1a'; ctx.fillRect(32, -5.5, 4, 11);
  if (v.firing && Math.sin(game.time * 90) > 0) { ctx.fillStyle = 'rgba(255,214,120,0.9)'; ctx.beginPath(); ctx.moveTo(36, -5); ctx.lineTo(48, 0); ctx.lineTo(36, 5); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
// 다리 밑을 지나는 배: 바닥층에서 먼저 그리고 다리 상판을 다시 덮음
function boatUnderBridge(v) { if (!isBoat(v)) return null; for (const b of world.bridges) { if (dist2(v.x, v.y, b.x, b.y) > (b.len / 2 + 60) ** 2) continue; const c = Math.cos(b.angle), s = Math.sin(b.angle), dx = v.x - b.x, dy = v.y - b.y; if (Math.abs(dx * c + dy * s) < b.len / 2 + 30 && Math.abs(-dx * s + dy * c) < b.wid / 2 + VEHICLES[v.type].len / 2) return b; } return null; }
function drawBoatsUnderBridges() {
  const decks = new Set();
  for (const v of vehicles) { v.under = null; if (v.dead || !inView(v.x, v.y, 120)) continue; const b = boatUnderBridge(v); if (!b) continue; v.under = b; drawVehicle(v, 0); decks.add(b); }
  for (const b of decks) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    if (b.road) { ctx.fillStyle = '#55575a'; ctx.fillRect(-b.len / 2, -b.wid / 2, b.len, b.wid); ctx.fillStyle = '#8d9094'; ctx.fillRect(-b.len / 2, -b.wid / 2, b.len, 9); ctx.fillRect(-b.len / 2, b.wid / 2 - 9, b.len, 9); }
    else { ctx.fillStyle = pat('planks'); ctx.fillRect(-b.len / 2, -b.wid / 2, b.len, b.wid); ctx.fillStyle = '#5a3d22'; ctx.fillRect(-b.len / 2, -b.wid / 2, b.len, 7); ctx.fillRect(-b.len / 2, b.wid / 2 - 7, b.len, 7); }
    ctx.restore();
  }
}

// ---------- 래그돌 ----------
function drawRagdolls() {
  const T = P3.T;
  for (const r of ragdolls) {
    if (!inView(r.x, r.y, 80 + r.z)) continue;
    const fade = clamp((r.life - r.t) / 1.2, 0, 1); if (fade <= 0) continue;
    const wet = inWater(r.x, r.y) && r.z < 2;
    ctx.globalAlpha = fade * (wet ? 0.55 : 1);
    if (r.z > 2) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(r.x + r.z * 0.25 * (1 - P3.k3), r.y + r.z * 0.3 * (1 - P3.k3), 16, 12, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(r.x, r.y - r.z * T); const sc = 1 + r.z * 0.0012 * (1 - P3.k3); ctx.scale(sc, sc); ctx.rotate(r.a);
    const fl = r.rest ? 0 : Math.sin(r.limb * 6), f2 = r.rest ? 0 : Math.cos(r.limb * 5);
    ctx.lineCap = 'round';
    // 다리
    ctx.strokeStyle = shadeHex(r.outfit, -40); ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(-22 + fl * 4, -9 - f2 * 5); ctx.moveTo(-6, 5); ctx.lineTo(-22 - fl * 4, 9 + f2 * 5); ctx.stroke();
    // 팔
    ctx.strokeStyle = r.outfit; ctx.lineWidth = 6;
    const ax = 6 + fl * 3, ay = 15 + f2 * 4;
    ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(ax, -ay); ctx.moveTo(2, 10); ctx.lineTo(ax - fl * 6, ay); ctx.stroke();
    ctx.fillStyle = r.skin; circle(ctx, ax, -ay, 5); ctx.fill(); circle(ctx, ax - fl * 6, ay, 5); ctx.fill();
    // 몸통 + 조끼
    ctx.fillStyle = r.outfit; circle(ctx, 0, 0, PR * 0.86); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    if (r.vest) { ctx.fillStyle = VEST_COL[r.vest]; rrect(ctx, -9, -11, 15, 22, 4); ctx.fill(); }
    // 머리 (+헬멧)
    ctx.fillStyle = r.skin; circle(ctx, 13, 0, 8.5); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (r.helmet) { ctx.fillStyle = HELMET_COL[r.helmet]; ctx.beginPath(); ctx.arc(13, 0, 9, -1.9, 1.9); ctx.fill(); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
