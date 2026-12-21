// ============================================================
// 전술 HUD (v6.5): 드론 화면 · 미사일 락온 조준 · 미사일/레이저 접근 경고
// 위쪽 경고 판은 hudWarnSlot으로 겹치지 않게 아래로 쌓음
// ============================================================
function hudWarnSlot(h) { const y = hud.warnY || 64; hud.warnY = y + h + 6; return y; }
// 칸으로 나뉜 막대 (에너지·배터리)
function segBar(x, y, n, cw, ch, gap, frac, col) {
  for (let i = 0; i < n; i++) {
    const x0 = x + i * (cw + gap), f = clamp(frac * n - i, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x0, y, cw, ch);
    if (f > 0) { ctx.fillStyle = col; ctx.fillRect(x0, y, cw * f, ch); }
  }
}
// 몸 둘레 방향 화살표
function ringArrow(sp, a, r, col) {
  ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(a);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(r + 20, 0); ctx.lineTo(r, -11); ctx.lineTo(r + 5, 0); ctx.lineTo(r, 11); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// 경고 판 (왼쪽 색 띠 · 아이콘 · 제목 · 설명 · 오른쪽 큰 숫자)
function warnPanel(h, accent, icon, iconCol, title, titleCol, sub, big, bigCol, small) {
  const w = 340, x = W / 2 - w / 2, y = hudWarnSlot(h);
  panel(x, y, w, h, 4, 0.86);
  ctx.fillStyle = accent; ctx.fillRect(x, y, 3, h);
  drawIcon(icon, x + 14, y + h / 2 - 11, 22, iconCol, 2.2);
  txt(title, x + 46, y + h / 2 - 8, 13, titleCol, 'left', 900);
  txt(sub, x + 46, y + h / 2 + 9, 10.5, 'rgba(255,255,255,0.65)', 'left', 600);
  if (big) txt(big, x + w - 14, y + (small ? h / 2 - 6 : h / 2), 18, bigCol, 'right', 900);
  if (small) txt(small, x + w - 14, y + h / 2 + 11, 10, 'rgba(255,255,255,0.55)', 'right', 700);
}

// ---------- 정찰 드론 ----------
function drawDroneHud() {
  const d = game.drone; if (!d) return;
  const C = '#9fe7ff', CD = 'rgba(159,231,255,0.5)', pad = 26, t = game.time;
  ulBrackets(pad, pad, W - pad * 2, H - pad * 2, 34, CD, 2);
  // 왼쪽 아래: REC / 오른쪽 아래: 좌표 · 신호 (위쪽 모서리는 처치 기록·미니맵 자리)
  const by = H - pad - 18;
  if (Math.sin(t * 4) > -0.2) { ctx.fillStyle = '#ff4d4d'; circle(ctx, pad + 18, by, 5); ctx.fill(); }
  txt(Lg('정찰 드론  ·  실시간', 'RECON DRONE  ·  LIVE'), pad + 30, by, 11, C, 'left', 800);
  const dd = dist(d.x, d.y, player.x, player.y), far = dd > 1800;
  txt(`${ulGridRef(d.x, d.y)}  ·  ${Lg('신호', 'LINK')} ${Math.round(dd)} / 2000m`, W - pad - 52, by, 11, far ? '#ffb36b' : C, 'right', 800);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i < Math.ceil(4 * (1 - dd / 2000) + 0.01) ? (far ? '#ffb36b' : C) : 'rgba(255,255,255,0.12)'; ctx.fillRect(W - pad - 44 + i * 7, by + 6 - (i + 1) * 3, 5, (i + 1) * 3); }
  // 탐지 반경(1000m) · 스캔 쓸기 — 땅 위 원이므로 기울기만큼 눌러 그림
  const cx = W / 2, cy = H / 2, R = 1000 * cam.scale;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, P3.cyk);
  ctx.strokeStyle = 'rgba(159,231,255,0.22)'; ctx.lineWidth = 1.5; ctx.setLineDash([10, 8]); circle(ctx, 0, 0, R); ctx.stroke(); ctx.setLineDash([]);
  const a = t * 2.4; ctx.strokeStyle = 'rgba(159,231,255,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, a, a + 0.45); ctx.stroke();
  ctx.restore();
  // 중앙 조준: 회전 눈금 고리 + 십자
  ctx.strokeStyle = 'rgba(159,231,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 8, cy); ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 26, cy); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 8); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 26); ctx.stroke();
  ctx.lineWidth = 1.5; circle(ctx, cx, cy, 60); ctx.stroke();
  for (let i = 0; i < 8; i++) { const q = -t * 0.8 + i * TAU / 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(q) * 60, cy + Math.sin(q) * 60); ctx.lineTo(cx + Math.cos(q) * 68, cy + Math.sin(q) * 68); ctx.stroke(); }
  // 아래 판: 배터리 · 발견 수 · 조작
  const n = 20, cw = 11, gap = 3, tw = n * cw + (n - 1) * gap, w = tw + 150, x = W / 2 - w / 2, y = H - 132;
  const low = d.t / d.max < 0.25;
  panel(x, y, w, 60, 4, 0.82);
  ctx.fillStyle = C; ctx.fillRect(x, y, 3, 60);
  txt(Lg('배터리', 'BATTERY'), x + 16, y + 15, 10, 'rgba(255,255,255,0.6)', 'left', 800);
  txt(`${Math.max(0, d.t).toFixed(1)}s`, x + 16 + tw, y + 15, 11, low ? '#ff6b6b' : C, 'right', 900);
  segBar(x + 16, y + 25, n, cw, 10, gap, clamp(d.t / d.max, 0, 1), low ? '#ff5d5d' : C);
  const fx = x + tw + 40;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(fx - 12, y + 10, 1, 40);
  drawIcon('eye', fx, y + 12, 18, C, 2);
  txt(String(d.found), fx + 26, y + 22, 20, '#ffffff', 'left', 900);
  txt(Lg('발견', 'SPOTTED'), fx, y + 44, 10, 'rgba(255,255,255,0.6)', 'left', 800);
  txt(Lg('WASD 이동  ·  E · RMB 복귀', 'WASD fly  ·  E · RMB return'), x + 16, y + 49, 10, 'rgba(255,255,255,0.5)', 'left', 700);
}

// ---------- 미사일 락온 조준 (휴대용 · 미사일 차량 공용) ----------
function drawMslLock(p, t, k) {
  const sp = worldToScreen(t.x, t.y, viewHeight(t) + LEG_H), locked = k >= 1, col = locked ? '#ff3b3b' : '#ffb27a', s = lerp(48, 26, k), tm = game.time;
  // 커서 → 표적 점선 (잠그는 동안)
  if (!locked) { ctx.strokeStyle = 'rgba(255,178,122,0.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(sp.x, sp.y); ctx.stroke(); ctx.setLineDash([]); }
  ctx.save(); ctx.translate(sp.x, sp.y);
  // 진행 고리
  ctx.strokeStyle = 'rgba(255,178,122,0.2)'; ctx.lineWidth = 3; circle(ctx, 0, 0, s + 9); ctx.stroke();
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, s + 9, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  // 돌던 마름모가 잠기면 멈춤
  ctx.rotate(Math.PI / 4 + (locked ? 0 : tm * 1.6));   // 일정한 속도로 돎 (k를 곱하면 각도가 튀어 빨리 도는 것처럼 보임)
  ctx.lineWidth = locked ? 2.5 : 1.5; ctx.strokeStyle = col; ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
  ctx.restore();
  lockBrackets(sp, s, col, locked ? 3 : 2);
  if (locked && Math.sin(tm * 18) > 0) { ctx.fillStyle = col; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { ctx.beginPath(); ctx.moveTo(sp.x + dx * (s + 18), sp.y + dy * (s + 18)); ctx.lineTo(sp.x + dx * (s + 26) - dy * 5, sp.y + dy * (s + 26) + dx * 5); ctx.lineTo(sp.x + dx * (s + 26) + dy * 5, sp.y + dy * (s + 26) - dx * 5); ctx.closePath(); ctx.fill(); } }
  // 라벨
  const d = Math.round(dist(p.x, p.y, t.x, t.y)), lb = locked ? Lg(`락온 · ${d}m  —  발사!`, `LOCKED · ${d}m  —  FIRE`) : Lg(`락온 ${Math.round(k * 100)}%`, `LOCKING ${Math.round(k * 100)}%`);
  ctx.font = `900 11px ${FONT}`; const lw = ctx.measureText(lb).width + 16, ly = sp.y + s + 30;
  panel(sp.x - lw / 2, ly - 9, lw, 18, 3, 0.8);
  txt(lb, sp.x, ly, 11, col, 'center', 900);
}
// 처음 꺼냈을 때만 잠깐 보이는 안내 (2.5초 뒤 서서히 사라짐). key가 바뀌면 다시 보임
function firstHint(key, ch) {
  const K = ch || 'hint';   // 안내 종류마다 따로 기억
  if (hud[K + 'Key'] !== key) { hud[K + 'Key'] = key; hud[K + 'At'] = game.time; }
  const t = game.time - hud[K + 'At'];
  return t < 2.5 ? 1 : clamp(1 - (t - 2.5) / 0.8, 0, 1);
}
function fadeHint(key, s, x, y, col) {
  const a = firstHint(key); if (a <= 0) return;
  ctx.globalAlpha = a; txt(s, x, y, 11, col, 'center', 800, 3); ctx.globalAlpha = 1;
}
function drawLock(p) {
  const g = curGun(p);
  if (!g || !GUNS[g.id].missile) { hud.hintKey = null; return; }   // 다시 꺼내면 안내가 한 번 더
  const L = p.lock;
  if (!L || !L.target.alive) { if (g.mag > 0) fadeHint('msl' + p.slot + g.id, Lg('조준선을 적 근처에 유지해 락온', 'Keep the crosshair near an enemy to lock'), mouse.x, mouse.y + 30, '#ffb27a'); else txt(Lg('미사일 장전 필요', 'Reload a missile'), mouse.x, mouse.y + 30, 11, '#ffb27a', 'center', 800, 3); return; }
  drawMslLock(p, L.target, clamp(L.t / 0.6, 0, 1));
}

// ---------- 날아오는 추적 미사일 ----------
function drawMissileWarning(p) {
  let m = null, md = Infinity, n = 0;
  for (const q of missiles) if (q.target === p && !q.lost) { n++; const d = dist(q.x, q.y, p.x, p.y); if (d < md) { md = d; m = q; } }
  if (!m) return;
  const close = md < 600, u = clamp(1 - md / 900, 0, 1);
  const blink = Math.sin(game.time * (close ? 22 : 12)) > 0;
  const eta = md / Math.max(200, m.spd || 400);
  const ps = worldToScreen(p.x, p.y, viewHeight(p) + LEG_H);
  if (!Number.isFinite(ps.x) || !Number.isFinite(ps.y)) return;
  for (const q of missiles) if (q.target === p && !q.lost) ringArrow(ps, Math.atan2(q.y - p.y, q.x - p.x), 54, q === m && blink ? 'rgba(255,77,109,0.95)' : 'rgba(255,77,109,0.52)');
  if (close) { const a = blink ? 0.2 : 0.08; ctx.fillStyle = `rgba(255,30,30,${a})`; ctx.fillRect(0, 0, W, 6); ctx.fillRect(0, H - 6, W, 6); ctx.fillRect(0, 0, 6, H); ctx.fillRect(W - 6, 0, 6, H); }
  // 플레이어 캐릭터 중심에 락온 조준선 그래픽 직접 표시 + 바로 위 소형 경고 배지
  const col = blink ? '#ff4d6d' : '#ff8596';
  const s = clamp((24 + 3 * Math.sin(game.time * (10 + u * 10))) * clamp(cam.scale, 0.8, 1.25), 20, 38);
  const frac = clamp(1 - eta / 3.5, 0.14, 1);
  ctx.save();
  ctx.translate(ps.x, ps.y);
  ctx.strokeStyle = 'rgba(255,77,109,0.22)'; ctx.lineWidth = 2.6; circle(ctx, 0, 0, s + 6); ctx.stroke();
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, s + 6, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
  ctx.rotate(Math.PI / 4 + game.time * (1.8 + u * 2.2));
  ctx.lineWidth = 1.8; ctx.strokeStyle = col; ctx.strokeRect(-s * 0.48, -s * 0.48, s * 0.96, s * 0.96);
  ctx.restore();
  lockBrackets(ps, s, col, 2.2);
  const lb = (n > 1 ? Lg(`미사일 ×${n}`, `MISSILE ×${n}`) : Lg('미사일', 'MISSILE')) + ` · ${eta.toFixed(1)}s · ${Math.round(md)}m`;
  ctx.font = `900 10px ${FONT}`;
  const lw = ctx.measureText(lb).width + 16;
  const bx = clamp(ps.x - lw / 2, 6, W - lw - 6), by = clamp(ps.y - s - 28, 8, H - 28);
  panel(bx, by, lw, 18, 3, 0.88);
  ctx.fillStyle = col; ctx.fillRect(bx, by, 2.5, 18);
  ctx.strokeStyle = 'rgba(255,77,109,0.72)'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, lw - 1, 17);
  txt(lb, bx + lw / 2 + 1, by + 9, 10, '#ffd4dc', 'center', 900);
}

// ---------- 가까운 궤도 레이저 ----------
function drawLaserWarning(p) {
  let L = null, ld = 950;
  for (const q of allLasers()) { if (q.dead) continue; const d = dist(q.x, q.y, p.x, p.y); if (d < ld) { ld = d; L = q; } }
  if (!L) return;
  const gap = Math.max(0, Math.round(ld - L.r - PR)), near = gap < 160, blink = Math.sin(game.time * (near ? 18 : 8)) > 0;
  const sp = worldToScreen(p.x, p.y, LEG_H), cMain = L.manual ? UL_MAN_COL : UL_COL, cHi = L.manual ? '#e5c4ff' : '#bff8ff';
  if (gap > 0) ringArrow(sp, Math.atan2(L.y - p.y, L.x - p.x), 84, near && blink ? cHi : (L.manual ? 'rgba(201,133,255,0.68)' : 'rgba(125,249,255,0.65)'));
  warnPanel(44, near && blink ? cHi : cMain, 'beam', cMain,
    L.manual ? Lg('조종 궤도 레이저 접근', 'STEERED ORBITAL LASER') : Lg('궤도 레이저 접근', 'ORBITAL LASER NEARBY'), cHi,
    L.manual ? Lg('달리거나 지붕 아래로 (실내 피해 절반)', 'Sprint, or get under a roof (half damage)') : Lg('멈추지 말고 달리세요', 'Keep sprinting'),
    gap > 0 ? `${gap}m` : Lg('피격 중', 'HIT'), gap > 0 ? '#ffffff' : '#ff6b6b');
}
