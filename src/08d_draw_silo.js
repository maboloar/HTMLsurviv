// ---------- 미사일 사일로 그리기 (v5.8) ----------
// 바닥: 콘크리트 발사대 + 경고 줄무늬 + 미끄러져 열리는 발사 문
function drawSiloPads() {
  for (const S of world.silos) {
    if (!inView(S.x, S.y, 220)) continue;
    const R = 132;
    ctx.save(); ctx.translate(S.x, S.y);
    ctx.fillStyle = '#6f747a'; ctx.fillRect(-R, -R, R * 2, R * 2);
    // 경고 줄무늬 테두리
    ctx.save(); ctx.beginPath(); ctx.rect(-R, -R, R * 2, R * 2); ctx.rect(-R + 14, -R + 14, R * 2 - 28, R * 2 - 28); ctx.clip('evenodd');
    ctx.fillStyle = '#d9a514'; ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.fillStyle = '#22252a';
    for (let q = -R * 2; q < R * 2; q += 28) { ctx.beginPath(); ctx.moveTo(q, -R); ctx.lineTo(q + 14, -R); ctx.lineTo(q + 14 + R * 2, R); ctx.lineTo(q + R * 2, R); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    for (const q of [-R / 2, 0, R / 2]) { ctx.beginPath(); ctx.moveTo(q, -R + 14); ctx.lineTo(q, R - 14); ctx.moveTo(-R + 14, q); ctx.lineTo(R - 14, q); ctx.stroke(); }
    // 발사구 (문이 열리면 어두운 구멍과 미사일 머리가 보임)
    const hr = 58, op = S.doors;
    ctx.fillStyle = '#121417'; circle(ctx, 0, 0, hr + 6); ctx.fill();
    if (op > 0.05) {
      ctx.fillStyle = '#050607'; circle(ctx, 0, 0, hr); ctx.fill();
      if (S.phase !== 'cool') { ctx.fillStyle = '#c9ced4'; circle(ctx, 0, 0, 16); ctx.fill(); ctx.fillStyle = '#c0392b'; circle(ctx, 0, 0, 7); ctx.fill(); }
    }
    ctx.save(); circle(ctx, 0, 0, hr + 6); ctx.clip();
    for (const sd of [-1, 1]) {
      const off = sd * op * (hr + 4);
      ctx.fillStyle = '#4a4f56'; ctx.fillRect(sd < 0 ? -hr - 6 + off : off, -hr - 6, hr + 6, (hr + 6) * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let k = -hr; k < hr; k += 14) ctx.fillRect(sd < 0 ? -hr - 6 + off : off, k, hr + 6, 2);
      ctx.fillStyle = '#d9a514'; ctx.fillRect(sd < 0 ? -4 + off : off, -hr - 6, 4, (hr + 6) * 2);
    }
    ctx.restore();
    ctx.strokeStyle = '#2b2f35'; ctx.lineWidth = 4; circle(ctx, 0, 0, hr + 6); ctx.stroke();
    // 상태 등: 준비(초록) / 조작 중(빨강 깜빡임) / 재장전(주황)
    const col = siloBroken(S) ? '#3a3f45' : S.op ? (Math.sin(game.time * 10) > 0 ? '#ff3b3b' : '#5a1010') : S.cd > 0 ? '#ff9f3c' : '#5dff7a';
    for (const [lx, ly] of [[-R + 7, -R + 7], [R - 7, -R + 7], [-R + 7, R - 7], [R - 7, R - 7]]) { ctx.fillStyle = col; circle(ctx, lx, ly, 4); ctx.fill(); }
    ctx.restore();
  }
}
// 조작반 (장애물 그리기 분기에서 호출)
function drawSiloConsole(o, Hh) {
  side(o.x, o.y, o.w, o.h, Hh, '#2f353c');
  ctx.save(); lift(Hh);
  ctx.fillStyle = o.broken ? '#24282d' : '#3f474f'; ctx.fillRect(o.x, o.y, o.w, o.h);
  if (o.broken) { drawConsoleWreck(o); ctx.restore(); return; }
  const S = o.silo || world.silos.find(q => q.cx === o.x + o.w / 2 && q.cy === o.y + o.h / 2);
  const on = S && S.op, ready = S && siloReady(S);
  ctx.fillStyle = on ? '#3a0d0d' : '#0d2a1a'; ctx.fillRect(o.x + 5, o.y + 4, o.w - 10, 10);
  ctx.fillStyle = on ? (Math.sin(game.time * 12) > 0 ? '#ff4d4d' : '#802020') : ready ? '#5dff7a' : '#ff9f3c';
  ctx.fillRect(o.x + 7, o.y + 6, (o.w - 14) * (S && S.cd > 0 ? 1 - S.cd / SILO.cd : 1), 6);
  ctx.fillStyle = '#c0392b'; circle(ctx, o.x + o.w / 2, o.y + o.h - 6, 4); ctx.fill();
  ctx.restore();
}
// 부서진 조작반: 그을음, 깨진 화면, 튀어나온 전선 (불빛 없음)
function drawConsoleWreck(o) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w * 0.42, o.h * 0.42, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#101214'; ctx.fillRect(o.x + 5, o.y + 4, o.w - 10, Math.min(10, o.h - 8));
  ctx.strokeStyle = 'rgba(190,200,210,0.55)'; ctx.lineWidth = 1; ctx.beginPath();
  const cx = o.x + o.w * 0.4, cy = o.y + 8;
  ctx.moveTo(cx, cy); ctx.lineTo(cx - 7, cy - 3); ctx.moveTo(cx, cy); ctx.lineTo(cx + 9, cy + 2); ctx.moveTo(cx, cy); ctx.lineTo(cx + 3, cy - 4); ctx.stroke();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(o.x + o.w - 8, o.y + o.h - 6); ctx.quadraticCurveTo(o.x + o.w + 2, o.y + o.h - 2, o.x + o.w + 4, o.y + o.h + 4); ctx.stroke();
  ctx.strokeStyle = '#d9a514'; ctx.beginPath(); ctx.moveTo(o.x + 8, o.y + o.h - 5); ctx.quadraticCurveTo(o.x - 2, o.y + o.h, o.x - 4, o.y + o.h + 5); ctx.stroke();
  if (Math.sin(game.time * 23 + o.x) > 0.93) { ctx.fillStyle = '#fff1a8'; circle(ctx, o.x + o.w + 4, o.y + o.h + 4, 2); ctx.fill(); }
}
// 탄도 미사일: 화면에서 보이는 위치 (2.5D는 높이만큼 위로, 2D는 그림자와 떨어진 거리로 고도 표현)
function ballisticScreenY(y, z) { return y - z * (P3.T + 0.3 * (1 - P3.T)); }
function drawBallistics() {
  if (!ballistics.length) return;
  for (const b of ballistics) {
    // 연기 자취
    const tr = b.trail, now = game.time;
    ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) {
      const a = tr[i - 1], c = tr[i], age = now - c.t, al = clamp(1 - age / 2.6, 0, 1) * 0.5;
      if (al <= 0.02) continue;
      if (!inView(c.x, c.y, 600 + c.z)) continue;
      ctx.strokeStyle = `rgba(230,232,236,${al})`; ctx.lineWidth = 6 + age * 16;
      ctx.beginPath(); ctx.moveTo(a.x, ballisticScreenY(a.y, a.z)); ctx.lineTo(c.x, ballisticScreenY(c.y, c.z)); ctx.stroke();
    }
    // 막 발사됐을 때: 발사구에서 미사일까지 이어지는 불기둥과 바닥 불빛
    if (b.t < SILO.asc + 0.4 && inView(b.sx, b.sy, 400)) {
      const k = clamp(1 - b.t / (SILO.asc + 0.4), 0, 1), top = ballisticScreenY(b.sy, Math.min(b.z, 700));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85 * k; ctx.drawImage(A.glow, b.sx - 170, b.sy - 170, 340, 340); ctx.globalAlpha = 1;
      const g = ctx.createLinearGradient(b.sx, b.sy, b.sx, top);
      g.addColorStop(0, `rgba(255,210,120,${0.8 * k})`); g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b.sx - 34, b.sy); ctx.lineTo(b.sx - 9, top); ctx.lineTo(b.sx + 9, top); ctx.lineTo(b.sx + 34, b.sy); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    const left = b.T - b.t, coord = b.mode === 'coord', R = coord ? SILO.strikeR : SILO.splashR;
    // 떨어질 곳: 모두에게 붉은 원 (좌표 타격은 나는 동안 내내, 추적은 마지막 2초 — 시간이 갈수록 안쪽 고리가 좁아짐)
    if ((coord || left < 2) && inView(b.tx, b.ty, R + 40)) {
      const k = clamp(left / (coord ? b.T : 2), 0, 1), pulse = 0.5 + 0.5 * Math.sin(game.time * (8 + (1 - k) * 18));
      ctx.fillStyle = `rgba(255,40,40,${0.07 + (1 - k) * 0.15})`; circle(ctx, b.tx, b.ty, R); ctx.fill();
      ctx.strokeStyle = `rgba(255,60,60,${0.55 + pulse * 0.45})`; ctx.lineWidth = 4 / cam.scale; circle(ctx, b.tx, b.ty, R); ctx.stroke();
      ctx.lineWidth = 3 / cam.scale; ctx.setLineDash([18, 10]); ctx.lineDashOffset = -game.time * 60;
      circle(ctx, b.tx, b.ty, R * (0.15 + 0.85 * k)); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      const c = coord ? 90 : 40;
      ctx.lineWidth = 2.5 / cam.scale; ctx.beginPath();
      ctx.moveTo(b.tx - c, b.ty); ctx.lineTo(b.tx - c * 0.35, b.ty); ctx.moveTo(b.tx + c * 0.35, b.ty); ctx.lineTo(b.tx + c, b.ty);
      ctx.moveTo(b.tx, b.ty - c); ctx.lineTo(b.tx, b.ty - c * 0.35); ctx.moveTo(b.tx, b.ty + c * 0.35); ctx.lineTo(b.tx, b.ty + c); ctx.stroke();
    }
    if (!inView(b.x, b.y, 300 + b.z)) continue;
    // 그림자 (낮을수록 진하고 작음)
    const hk = clamp(b.z / SILO.alt, 0, 1);
    ctx.fillStyle = `rgba(0,0,0,${0.32 - hk * 0.22})`; ctx.beginPath(); ctx.ellipse(b.x, b.y, 10 + hk * 26, 5 + hk * 12, 0, 0, TAU); ctx.fill();
    // 몸체: 화면상 진행 방향으로 회전
    const sx = b.x, sy = ballisticScreenY(b.y, b.z);
    const dx = sx - b.vx, dy = sy - b.vy; b.vx = sx; b.vy = sy;
    if (dx * dx + dy * dy > 0.5) { const want = Math.atan2(dy, dx); b.va += angDiff(b.va, want) * 0.35; }
    const sc = 1.4 + hk * 1.1;   // 높이 올라갈수록 카메라에 가까워 크게
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(b.va); ctx.scale(sc, sc);
    // 불꽃 (상승할 때 더 길고 밝게)
    const boost = b.t < SILO.asc ? 1.8 : 1, fl = (18 + Math.random() * 10) * boost;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(ASSETS.glow, -40 - fl, -22 * boost, 44 * boost, 44 * boost);
    ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.moveTo(-22, -5); ctx.lineTo(-22 - fl, 0); ctx.lineTo(-22, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-22, -3); ctx.lineTo(-22 - fl * 0.5, 0); ctx.lineTo(-22, 3); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // 동체 · 탄두 · 날개
    ctx.fillStyle = '#e4e8ec'; ctx.fillRect(-22, -6, 36, 12);
    ctx.fillStyle = '#b8bfc6'; ctx.fillRect(-22, 2, 36, 4);
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(14, -6); ctx.quadraticCurveTo(30, -4, 32, 0); ctx.quadraticCurveTo(30, 4, 14, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#22262b'; ctx.fillRect(-4, -6, 3, 12);
    ctx.fillStyle = '#5b636b';
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-30, -14); ctx.lineTo(-14, -6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, 6); ctx.lineTo(-30, 14); ctx.lineTo(-14, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
// 금고실 경보로 노출된 사람: 화면 안이면 머리 위 경고, 밖이면 가장자리 화살표
function drawSiloMarkers(vt) {
  if (game.demo || !vt) return;
  const t = game.time;
  for (const e of entities) {
    if (!e.alive || e === vt || !siloExposed(e)) continue;
    const pulse = 0.6 + 0.4 * Math.sin(t * 8 + e.id);
    const sp = worldToScreen(e.x, e.y, viewHeight(e) + LEG_H + PR + 14), m = 46;
    if (sp.x > m && sp.y > m && sp.x < W - m && sp.y < H - m) {
      ctx.fillStyle = `rgba(255,120,40,${pulse})`; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sp.x, sp.y - 36); ctx.lineTo(sp.x + 11, sp.y - 16); ctx.lineTo(sp.x - 11, sp.y - 16); ctx.closePath(); ctx.stroke(); ctx.fill();
      txt('!', sp.x, sp.y - 23, 12, '#1a0d05', 'center', 900);
      txt(Lg('경보', 'Alarm'), sp.x, sp.y - 46, 10.5, '#ffb37a', 'center', 900, 3);
    } else {
      const cx = W / 2, cy = H / 2, a = Math.atan2(sp.y - cy, sp.x - cx);
      const k = Math.min((W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
      const ax = cx + Math.cos(a) * k, ay = cy + Math.sin(a) * k;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
      ctx.fillStyle = `rgba(255,120,40,${0.75 + 0.25 * pulse})`; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
      txt(`${Lg('경보', 'Alarm')} ${Math.round(dist(vt.x, vt.y, e.x, e.y))}m`, ax - Math.cos(a) * 34, ay - Math.sin(a) * 26, 11, '#ffb37a', 'center', 800, 3);
    }
  }
}
// 미니맵 · 전체 지도: 사일로 위치, 노출된 조작자, 날아가는 탄도 미사일
function drawSiloMapLayer(toS, k, big) {
  for (const S of world.silos) {
    const [sx, sy] = toS(S.x, S.y), r = 5 * big;
    ctx.fillStyle = siloBroken(S) ? '#5a5f66' : S.op ? '#ff4d4d' : S.cd > 0 ? '#ff9f3c' : '#d9a514'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2); ctx.strokeRect(sx - r, sy - r, r * 2, r * 2);
    ctx.fillStyle = '#111'; circle(ctx, sx, sy, r * 0.45); ctx.fill();
  }
  if (game.demo) return;
  for (const e of entities) {
    if (!e.alive || e === player || !siloExposed(e)) continue;
    const [ex, ey] = toS(e.x, e.y), p = 0.5 + 0.5 * Math.sin(game.time * 8);
    ctx.strokeStyle = `rgba(255,120,40,${0.5 + p * 0.5})`; ctx.lineWidth = 2; circle(ctx, ex, ey, (5 + p * 4) * big); ctx.stroke();
    ctx.fillStyle = '#ff7828'; circle(ctx, ex, ey, 3 * big); ctx.fill();
  }
  for (const b of ballistics) {
    const [bx, by] = toS(b.x, b.y), [tx, ty] = toS(b.tx, b.ty);
    if (b.mode === 'coord') { ctx.fillStyle = 'rgba(255,50,50,0.18)'; ctx.strokeStyle = 'rgba(255,70,70,0.85)'; ctx.lineWidth = 1.5; circle(ctx, tx, ty, Math.max(4, SILO.strikeR * k)); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,90,60,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; circle(ctx, bx, by, 3.5 * big); ctx.fill(); ctx.stroke();
  }
}
// 전체 지도 위 표적 선택 화면 (조작 중인 플레이어): 위쪽 방식 버튼 두 개, 사람 위치, 좌표 타격 조준원
function drawSiloTargeting() {
  const p = player, S = p && p.silo; if (!S) { siloUi = []; return; }
  const R = siloMapRect(), toS = (wx, wy) => [R.x + wx * R.k, R.y + wy * R.k], M = SILO_MODES[S.mode], track = M.id === 'track';
  const hov = track ? siloPickAt(mouse.x, mouse.y) : null;
  for (const o of siloTargets(p)) {
    const [ox, oy] = toS(o.x, o.y), hv = o === hov, bnt = o === game.bounty;
    if (bnt) { ctx.fillStyle = '#ffcf5c'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ox, oy - 9); ctx.lineTo(ox + 7, oy); ctx.lineTo(ox, oy + 9); ctx.lineTo(ox - 7, oy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { ctx.fillStyle = o.state === 'air' ? '#ff9f9f' : '#ff4d4d'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; circle(ctx, ox, oy, 4.5); ctx.fill(); ctx.stroke(); }
    if (hv) {
      const s2 = 13; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      for (const [sx2, sy2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(ox + sx2 * s2, oy + sy2 * (s2 - 6)); ctx.lineTo(ox + sx2 * s2, oy + sy2 * s2); ctx.lineTo(ox + sx2 * (s2 - 6), oy + sy2 * s2); ctx.stroke(); }
      txt(`${o.name}  ·  ${Lg('처치', 'K')} ${o.kills}  ·  ${Math.round(dist(S.x, S.y, o.x, o.y))}m`, ox, oy - s2 - 10, 11.5, '#ffffff', 'center', 800, 3);
    }
  }
  const [sx, sy] = toS(S.x, S.y); ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 2; circle(ctx, sx, sy, 9); ctx.stroke();
  // 좌표 타격: 커서 자리에 실제 폭발 범위 원과 조준선, 범위 안 인원
  const inMap = mouse.x >= R.x && mouse.y >= R.y && mouse.x <= R.x + R.S && mouse.y <= R.y + R.S;
  if (!track && inMap) {
    const mx = mouse.x, my = mouse.y, rr = SILO.strikeR * R.k, wx = (mx - R.x) / R.k, wy = (my - R.y) / R.k;
    ctx.fillStyle = 'rgba(255,50,50,0.14)'; circle(ctx, mx, my, rr); ctx.fill();
    ctx.strokeStyle = 'rgba(255,80,80,0.95)'; ctx.lineWidth = 2; circle(ctx, mx, my, rr); ctx.stroke();
    ctx.setLineDash([4, 4]); circle(ctx, mx, my, rr * 0.45); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(mx - rr - 10, my); ctx.lineTo(mx - 5, my); ctx.moveTo(mx + 5, my); ctx.lineTo(mx + rr + 10, my);
    ctx.moveTo(mx, my - rr - 10); ctx.lineTo(mx, my - 5); ctx.moveTo(mx, my + 5); ctx.lineTo(mx, my + rr + 10); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,207,92,0.6)'; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.stroke(); ctx.setLineDash([]);
    let n = 0; for (const o of siloTargets(p)) if (dist(o.x, o.y, wx, wy) < SILO.strikeR) n++;
    const self = dist(p.x, p.y, wx, wy) < SILO.strikeR + PR;
    const grid = String.fromCharCode(65 + clamp(Math.floor(wx / WORLD * 10), 0, 9)) + (clamp(Math.floor(wy / WORLD * 10), 0, 9) + 1);
    txt(`${grid}  ·  ${Math.round(dist(S.x, S.y, wx, wy))}m  ·  ${Lg('범위 안', 'In range')} ${n}`, mx, my - rr - 16, 12, '#ffffff', 'center', 800, 3);
    if (self) txt(Lg('내 위치도 범위 안!', 'You are inside the blast!'), mx, my + rr + 18, 12, '#ff6b6b', 'center', 900, 3);
  }
  // 위쪽 판: 방식 버튼 두 개 + 안내
  const w = 520, x = W / 2 - w / 2, y = R.y + 12, bh = 40, bw = (w - 24) / 2;
  panel(x, y, w, bh + 34, 4, 0.88);
  siloUi = [];
  SILO_MODES.forEach((m, i) => {
    const bx = x + 8 + i * (bw + 8), by = y + 8, on = i === S.mode, hv = mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
    ctx.fillStyle = on ? 'rgba(255,77,77,0.22)' : hv ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)'; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = on ? '#ff4d4d' : 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    const ic = on ? '#ff8d8d' : 'rgba(255,255,255,0.6)', ix = bx + 22, iy = by + bh / 2;
    if (m.id === 'track') drawIcon('missile', ix - 10, iy - 10, 20, ic, 2);
    else { ctx.strokeStyle = ic; ctx.lineWidth = 2; circle(ctx, ix, iy, 8); ctx.stroke(); circle(ctx, ix, iy, 2.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ix - 12, iy); ctx.lineTo(ix - 9, iy); ctx.moveTo(ix + 9, iy); ctx.lineTo(ix + 12, iy); ctx.moveTo(ix, iy - 12); ctx.lineTo(ix, iy - 9); ctx.moveTo(ix, iy + 9); ctx.lineTo(ix, iy + 12); ctx.stroke(); }
    txt(`${i + 1}  ${m.name()}`, bx + 42, by + 15, 13, on ? '#ffffff' : 'rgba(255,255,255,0.75)', 'left', 900);
    txt(m.tip(), bx + 42, by + 30, 9.5, on ? 'rgba(255,220,220,0.8)' : 'rgba(255,255,255,0.45)', 'left', 700);
    siloUi.push({ x: bx, y: by, w: bw, h: bh, m: i });
  });
  ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x, y, 3, bh + 34);
  txt(track ? Lg('사람을 LMB로 누르면 바로 발사', 'LMB a player to launch') : Lg('지도를 LMB로 누르면 그곳으로 바로 발사', 'LMB on the map to launch there'), W / 2, y + bh + 21, 12.5, '#ffffff', 'center', 900);
  txt(Lg('R · 1 · 2  방식 변경     RMB · ESC  취소', 'R · 1 · 2  switch mode     RMB · ESC  cancel'), x + w - 10, y + bh + 21, 9.5, 'rgba(255,255,255,0.5)', 'right', 700);
}
// 미사일 카메라 화면 (쏜 사람): 위아래 검은 띠, 고도·남은 시간, 복귀 안내
function drawSiloCamHud(p, C) {
  const bar = Math.round(H * 0.07);
  ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  const b = C.b, M = SILO_MODES[b.mode === 'coord' ? 1 : 0], hit = !!C.end;
  const tm = Math.sin(game.time * 10) > 0;
  ctx.fillStyle = hit ? '#ffcf5c' : tm ? '#ff3b3b' : '#7a1d1d'; circle(ctx, 26, bar / 2, 5); ctx.fill();
  txt(hit ? Lg('명중', 'IMPACT') : Lg('탄도 미사일 추적 카메라', 'BALLISTIC MISSILE CAM'), 40, bar / 2 + 1, 14, '#ffffff', 'left', 900);
  txt(M.name() + (b.target ? '  ·  ' + b.target.name : ''), 40 + 14 * 15, bar / 2 + 1, 12, 'rgba(255,255,255,0.6)', 'left', 800);
  if (!hit) {
    const left = Math.max(0, b.T - b.t);
    txt(`${Lg('고도', 'ALT')} ${Math.round(C.z)}m`, W - 150, bar / 2 + 1, 13, 'rgba(255,255,255,0.75)', 'right', 800);
    txt(left.toFixed(1), W - 24, bar / 2 + 1, 22, left < 1 ? '#ff4d4d' : '#ffffff', 'right', 900);
  }
  txt(Lg('SPACE · RMB  돌아가기  —  지금 캐릭터는 무방비 상태입니다', 'SPACE · RMB  return  —  your character is defenceless'), W / 2, H - bar / 2 + 1, 12, 'rgba(255,255,255,0.7)', 'center', 800);
  // 화면 가운데 조준 표시 (날아가는 동안)
  if (!hit) {
    const cx = W / 2, cy = H / 2, r = 46;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(cx + sx * r, cy + sy * (r - 12)); ctx.lineTo(cx + sx * r, cy + sy * r); ctx.lineTo(cx + sx * (r - 12), cy + sy * r); ctx.stroke(); }
  }
}
// 탄도 미사일 경고 (표적이 된 플레이어)
function drawBallisticWarning(p) {
  let b = incomingBallistic(p), zoneHit = false;
  if (!b) for (const c of ballistics) if (c.mode === 'coord' && c.owner !== p && dist(p.x, p.y, c.tx, c.ty) < SILO.strikeR + 80) { b = c; zoneHit = true; break; }
  if (!b) return;
  const left = Math.max(0, b.T - b.t), urgent = left < 3, blink = Math.sin(game.time * (urgent ? 22 : 9)) > 0;
  if (urgent) {
    const a = 0.12 + 0.18 * (blink ? 1 : 0.3);
    ctx.fillStyle = `rgba(255,30,30,${a})`; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H);
  }
  const w = 320, x = W / 2 - w / 2, y = hudWarnSlot(52);
  panel(x, y, w, 52, 4, 0.85);
  ctx.fillStyle = blink ? '#ff3b3b' : '#8a1f1f'; ctx.fillRect(x, y, 3, 52);
  drawIcon('missile', x + 14, y + 14, 24, blink ? '#ff5d5d' : '#ff9f9f', 2.2);
  txt(zoneHit ? Lg('탄도 미사일 낙하 지점', 'BALLISTIC STRIKE ZONE') : Lg('탄도 미사일 접근', 'BALLISTIC MISSILE INBOUND'), x + 50, y + 17, 13, '#ff8d8d', 'left', 900);
  if (zoneHit) txt(Lg('붉은 원 밖으로 — 가운데일수록 위험', 'Leave the red circle — the centre is deadliest'), x + 50, y + 36, 10.5, 'rgba(255,255,255,0.65)', 'left', 700);
  else txt(Lg(`발사: ${b.owner.name}  ·  예상 피해 ${ballisticDamage(b)} (건물 안 체력의 70%)`, `From ${b.owner.name}  ·  ~${ballisticDamage(b)} dmg (70% of HP indoors)`), x + 50, y + 36, 10.5, 'rgba(255,255,255,0.65)', 'left', 700);
  txt(left.toFixed(1), x + w - 14, y + 26, 24, urgent ? '#ff4d4d' : '#ffffff', 'right', 900);
}
// 조작 중 (지도를 닫은 순간은 취소되므로 여기서는 부팅 진행만)
function drawSiloPrompt(p) {
  const S = siloNear(p); if (!S || p.vehicle) return null;
  if (p.silo) return null;
  if (siloBroken(S)) return { msg: Lg('사일로 조작반 파괴됨', 'Silo console destroyed'), col: '#ff6b6b' };
  if (S.op) return { msg: Lg('사일로 — 다른 사람이 조작 중', 'Silo — someone is at the controls'), col: '#ff9f6b' };
  if (S.cd > 0) return { msg: Lg(`사일로 재장전 중 ${Math.ceil(S.cd)}초`, `Silo reloading ${Math.ceil(S.cd)}s`), col: '#ff9f6b' };
  return { msg: Lg('[F] 미사일 사일로 조작', '[F] Operate missile silo'), col: '#ffcf5c' };
}
