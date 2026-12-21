// ================= 전술 퀵 휠 (RMB 홀드: 투척물 + 회복 아이템 · 스코프 제외 · 0.55× 최대 1.2s 슬로우) =================
const WHEEL_SLOW = 0.55;
const WHEEL_SLOW_MAX = 1.2;
const WHEEL_SLOW_CD = 2.5;

const WHEEL = {
  open: false,
  cx: 0,
  cy: 0,
  items: [],
  hover: -1,
  slowUsed: 0,
  slowCdUntil: 0,
};

function wheelCollectItems(e) {
  if (!e || !e.inv) return [];
  const list = [];
  for (const k of THROW_KEYS) {
    if ((e.inv[k] || 0) > 0) {
      list.push({ kind: 'throw', id: k, count: e.inv[k], label: THROWS[k].name, col: 'rgb(' + ORD[k].col + ')' });
    }
  }
  for (const k of HEAL_KEYS) {
    if ((e.inv[k] || 0) > 0) {
      list.push({ kind: 'heal', id: k, count: e.inv[k], label: HEALS[k].name, col: HEALS[k].color });
    }
  }
  return list;
}

function openWheel(mx, my) {
  if (WHEEL.open || game.demo || game.paused || game.overlayShown || game.fullmap || game.drone || game.ulCam) return false;
  if (typeof RP !== 'undefined' && RP.active) return false;
  const p = player;
  if (!p || !p.alive || p.state !== 'ground' || p.vehicle || p.cook || p.grapple || p.silo || p.uplink) return false;
  const items = wheelCollectItems(p);
  if (!items.length) {
    toast(Lg('사용할 투척물·회복 아이템이 없습니다', 'No throwables or healing items'), '#8b95a7');
    return false;
  }
  WHEEL.open = true;
  if (p.grappleAim) p.grappleAim = false;
  WHEEL.items = items;
  WHEEL.cx = clamp(mx, 170, Math.max(170, W - 170));
  WHEEL.cy = clamp(my, 170, Math.max(170, H - 170));
  WHEEL.hover = -1;
  WHEEL.slowUsed = 0;
  return true;
}

function updateWheelHover(mx, my) {
  if (!WHEEL.open) return -1;
  const dx = mx - WHEEL.cx, dy = my - WHEEL.cy, r = Math.hypot(dx, dy);
  if (r < 34 || !WHEEL.items.length) { WHEEL.hover = -1; return -1; }
  let a = Math.atan2(dy, dx) + Math.PI / 2;
  if (a < 0) a += TAU;
  const step = TAU / WHEEL.items.length;
  WHEEL.hover = Math.floor(a / step) % WHEEL.items.length;
  return WHEEL.hover;
}

function tickWheel(dtReal) {
  if (!WHEEL.open) return 1;
  const p = player;
  if (!p || !p.alive || p.state !== 'ground' || p.vehicle || game.paused || game.overlayShown || game.fullmap || game.drone) {
    closeWheel(false);
    return 1;
  }
  updateWheelHover(mouse.x, mouse.y);
  const now = performance.now() / 1000;
  if (now >= WHEEL.slowCdUntil && WHEEL.slowUsed < WHEEL_SLOW_MAX) {
    WHEEL.slowUsed += dtReal;
    if (WHEEL.slowUsed >= WHEEL_SLOW_MAX) { WHEEL.slowCdUntil = now + WHEEL_SLOW_CD; return 1; }
    return WHEEL_SLOW;
  }
  return 1;
}

function closeWheel(commit) {
  if (!WHEEL.open) return false;
  const now = performance.now() / 1000;
  if (WHEEL.slowUsed > 0.08) WHEEL.slowCdUntil = Math.max(WHEEL.slowCdUntil, now + WHEEL_SLOW_CD);
  const idx = updateWheelHover(mouse.x, mouse.y);
  const picked = commit && idx >= 0 ? WHEEL.items[idx] : null;
  WHEEL.open = false;
  WHEEL.hover = -1;
  if (!picked || !player || !player.alive || player.state !== 'ground' || player.vehicle) return false;
  if (picked.kind === 'throw') {
    if ((player.inv[picked.id] || 0) <= 0) return false;
    player.throwType = picked.id;
    if (player.slot !== 3) equip(player, 3);
    else { player.deployT = Math.max(player.deployT, 0.12); Sfx.play('throwSel'); }
    return true;
  }
  if (picked.kind === 'heal') return startHeal(player, picked.id);
  return false;
}

function drawQuickWheel() {
  if (!WHEEL.open || !WHEEL.items.length) return;
  const items = WHEEL.items, n = items.length, cx = WHEEL.cx, cy = WHEEL.cy;
  const R0 = 36, R1 = 132, Rm = (R0 + R1) * 0.52, step = TAU / n;

  ctx.save();
  for (let i = 0; i < n; i++) {
    const it = items[i], hov = i === WHEEL.hover;
    const a0 = -Math.PI / 2 + i * step, a1 = a0 + step, am = (a0 + a1) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R1 + (hov ? 6 : 0), a0 + 0.015, a1 - 0.015);
    ctx.arc(cx, cy, R0, a1 - 0.015, a0 + 0.015, true);
    ctx.closePath();
    ctx.fillStyle = hov ? 'rgba(24,33,46,0.95)' : 'rgba(9,13,19,0.86)';
    ctx.fill();
    ctx.strokeStyle = hov ? '#ffcf5c' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = hov ? 2 : 1;
    ctx.stroke();

    // 바깥 카테고리 색 띠
    ctx.beginPath();
    ctx.arc(cx, cy, R1 + (hov ? 4 : -2), a0 + 0.03, a1 - 0.03);
    ctx.strokeStyle = it.col;
    ctx.lineWidth = hov ? 3.5 : 2;
    ctx.stroke();

    const ix = cx + Math.cos(am) * Rm, iy = cy + Math.sin(am) * Rm;
    const isz = hov ? 34 : 30;
    ctx.drawImage(getIcon({ kind: it.kind, id: it.id }), ix - isz / 2, iy - isz / 2 - 4, isz, isz);
    txt('×' + it.count, ix, iy + 16, 11, hov ? '#ffcf5c' : '#cfd6e2', 'center', 900, 3);
  }

  // 중앙 허브
  ctx.fillStyle = 'rgba(9,13,19,0.94)';
  circle(ctx, cx, cy, R0 - 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.2; ctx.stroke();

  const remSlow = clamp(1 - WHEEL.slowUsed / WHEEL_SLOW_MAX, 0, 1);
  if (remSlow > 0.02 && performance.now() / 1000 >= WHEEL.slowCdUntil) {
    ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R0 - 5, -Math.PI / 2, -Math.PI / 2 + TAU * remSlow); ctx.stroke();
  }
  const hi = WHEEL.hover >= 0 ? items[WHEEL.hover] : null;
  if (hi) {
    txt(hi.label, cx, cy - 3, 10.5, '#ffffff', 'center', 900, 3);
    txt('×' + hi.count, cx, cy + 11, 10, hi.col, 'center', 800, 3);
  } else {
    txt(Lg('취소', 'Cancel'), cx, cy, 10.5, '#8b95a7', 'center', 800);
  }
  ctx.restore();
}
