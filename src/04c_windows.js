// ============================================================
// 창문 · 점프 전용 구역 (v6.1)
//  · 창문: 건물 바깥벽에 있는 유리. 총알·폭발·근접 공격에 깨지고, 깨진 창문은 낮은 창턱만 남아 점프(2.5D)로만 넘을 수 있음.
//    유리는 투명해서 시야는 통하지만 총알은 깨지기 전까지 막힘.
//  · 점프 전용 구역: 큰 건물 구석을 낮은 난간으로 막은 곳. 2D에서는 벽처럼 보이고, 2.5D에서 보면 낮은 난간이라 점프로 넘어감.
//    안에는 조금 더 좋은 전리품.
// ============================================================
const WIN = { w: 64, sill: 22, hp: 12, max: { house: 3, apartment: 4, office: 4, shop: 2, gas: 2, barracks: 3, cabin: 2, warehouse: 2, barn: 2 } };
const LEDGE = { types: { warehouse: 'pallet', hangar: 'rack', barracks: 'locker' }, chance: 0.4, maxPerMap: 4, aw: 170, ah: 96, rail: 12, height: 26 };

// 바깥벽 한 조각(템플릿 좌표)을 창문 자리에서 나눔 → [[벽], [창문], [벽]] 또는 null
function splitForWindow(T, r) {
  const t = T.t, horiz = r[3] === t && (r[1] === 0 || r[1] + r[3] === T.h), vert = r[2] === t && (r[0] === 0 || r[0] + r[2] === T.w);
  if (!horiz && !vert) return null;
  const L = horiz ? r[2] : r[3];
  if (L < WIN.w + 110) return null;
  const a = rand(55, L - WIN.w - 55);
  if (horiz) return [[r[0], r[1], a, t], [r[0] + a, r[1], WIN.w, t], [r[0] + a + WIN.w, r[1], L - a - WIN.w, t]];
  return [[r[0], r[1], t, a], [r[0], r[1] + a, t, WIN.w], [r[0], r[1] + a + WIN.w, t, L - a - WIN.w]];
}
// 건물 벽 목록을 창문 자리를 넣어 다시 만듦 (템플릿 좌표, 창문은 win: true)
function wallsWithWindows(type, T) {
  const max = WIN.max[type] || 0, out = [];
  let left = max ? randi(Math.ceil(max / 2), max) : 0;
  for (const r of T.wallList) {
    const parts = left > 0 && chance(0.6) ? splitForWindow(T, r) : null;
    if (!parts) { out.push(r); continue; }
    left--;
    out.push(parts[0], Object.assign(parts[1].slice(), { win: true }), parts[2]);
  }
  return out;
}
function makeWindow(x, y, w, h, b) {
  return { type: 'window', shape: 'rect', x, y, w, h, height: b.height, hp: WIN.hp, destructible: true, building: b, color: b.wallColor, broken: false };
}
// 깨진 창문: 낮은 창턱만 남음 (총알·시야 통과, 걸어서는 못 넘고 점프로만)
function breakWindow(o, src) {
  if (o.broken) return;
  o.broken = true; o.open = true; o.destructible = false; o.height = WIN.sill; o.hp = 0;
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2, hz = o.w > o.h;
  Sfx.play('glass', cx, cy, 1, 1300);
  const cols = ['#cfe9f5', '#a9d3ea', '#ffffff'];
  chipFx(cx, cy, hz ? 0 : 1, hz ? 1 : 0, 7, cols); chipFx(cx, cy, hz ? 0 : -1, hz ? -1 : 0, 7, cols);
  o.lastHit = src;
  if (typeof REC !== 'undefined' && REC.on) recEventObs(o.id, 1, 0);
}

// 큰 건물 구석의 점프 전용 구역 (템플릿 좌표로 고른 뒤 회전 적용)
function addLedge(b, T, rot) {
  const kind = LEDGE.types[b.type];
  if (!kind || world.ledges.length >= LEDGE.maxPerMap || !chance(LEDGE.chance)) return;
  const t = T.t, aw = LEDGE.aw, ah = LEDGE.ah, rw = LEDGE.rail;
  const doorHit = (side, a0, a1) => (T.doors || []).some(d => d[0] === side && d[1] + d[2] / 2 > a0 - 10 && d[1] - d[2] / 2 < a1 + 10);
  const corners = [];
  for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x0 = cx ? T.w - t - aw : t, y0 = cy ? T.h - t - ah : t;
    if (doorHit(cy ? 's' : 'n', x0 - t, x0 + aw + t) || doorHit(cx ? 'e' : 'w', y0 - t, y0 + ah + t)) continue;
    if ((T.inner || []).some(r => r[0] < x0 + aw + rw && r[0] + r[2] > x0 - rw && r[1] < y0 + ah + rw && r[1] + r[3] > y0 - rw)) continue;
    corners.push([cx, cy, x0, y0]);
  }
  if (!corners.length) return;
  const [cx, cy, x0, y0] = pick(corners);
  // 난간 두 줄: 구역의 안쪽 두 면
  const rails = [cy ? [x0, y0 - rw, aw + (cx ? 0 : rw), rw] : [x0, y0 + ah, aw + (cx ? 0 : rw), rw], cx ? [x0 - rw, y0 + (cy ? -rw : 0), rw, ah + rw] : [x0 + aw, y0 + (cy ? -rw : 0), rw, ah + rw]];
  if (cx) rails[0][0] -= rw, rails[0][2] += rw;
  const area = xformRect(T, rot, x0, y0, aw, ah), A = { x: b.x + area[0], y: b.y + area[1], w: area[2], h: area[3], b, kind };
  // 구역과 난간 자리에 있던 상자·가구 치우기
  for (const o of queryRect(A.x - rw - 4, A.y - rw - 4, A.x + A.w + rw + 4, A.y + A.h + rw + 4)) if (!o.dead && o.type !== 'wall' && o.type !== 'window') removeObstacle(o);
  b.rails = [];
  for (const r of rails) {
    const q = xformRect(T, rot, r[0], r[1], r[2], r[3]);
    b.rails.push(addObstacle({ type: 'rail', shape: 'rect', x: b.x + q[0], y: b.y + q[1], w: q[2], h: q[3], height: LEDGE.height, building: b, color: b.wallColor }));
  }
  b.spawns = b.spawns.filter(s => !(s.x > A.x - 20 && s.x < A.x + A.w + 20 && s.y > A.y - 20 && s.y < A.y + A.h + 20));
  b.ledge = A;
  world.ledges.push(A);
}
function inLedge(x, y) { for (const A of world.ledges) if (x > A.x && x < A.x + A.w && y > A.y && y < A.y + A.h) return A; return null; }
// 점프 전용 구역 안 전리품: 건물 테마의 수색 보상을 한 단계 좋게 + 하나 더
function genLedgeLoot() {
  for (const A of world.ledges) {
    const items = cacheItems(A.kind, true).concat([rollItem('military')]);
    items.forEach((it, i) => { const L = spawnLootItem(A.x + A.w * (0.25 + 0.5 * ((i % 2))), A.y + A.h * (0.3 + 0.4 * (i > 1 ? 1 : 0)), it, false); L.ledge = true; });
  }
}

// ---------- 그리기 ----------
function drawWindowObs(o, Hh, cut) {
  const hz = o.w > o.h, T = P3.T, fh = Hh * T;
  if (o.broken) {
    side(o.x, o.y, o.w, o.h, Hh, shadeHex(o.color, -44));
    if (T > 1e-3 && fh > 2) {
      // 2.5D 창턱 전면: 하단 접지선 + 입체 창턱 선반
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(o.x, o.y + o.h - 2, o.w, 2);
      ctx.fillStyle = shadeHex(o.color, -18); ctx.fillRect(o.x - 1, o.y + o.h - fh, o.w + 2, Math.min(4, fh * 0.35));
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(o.x, o.y + o.h - fh, o.w, 1.2);
    }
    ctx.save(); lift(Hh);
    ctx.fillStyle = T < 0.08 ? shadeHex(o.color, -26) : shadeHex(o.color, -8);
    ctx.fillRect(o.x, o.y, o.w, o.h);
    // 창틀 좌우/상하 프레임 엔드캡 + 홈
    ctx.fillStyle = shadeHex(o.color, 18);
    if (hz) { ctx.fillRect(o.x, o.y, 4, o.h); ctx.fillRect(o.x + o.w - 4, o.y, 4, o.h); }
    else { ctx.fillRect(o.x, o.y, o.w, 4); ctx.fillRect(o.x, o.y + o.h - 4, o.w, 4); }
    ctx.fillStyle = 'rgba(8,12,18,0.36)';
    if (hz) ctx.fillRect(o.x + 4, o.y + o.h * 0.24, o.w - 8, o.h * 0.52);
    else ctx.fillRect(o.x + o.w * 0.24, o.y + 4, o.w * 0.52, o.h - 8);
    if (T < 0.08) {
      ctx.strokeStyle = 'rgba(159,231,255,0.45)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (hz) { ctx.moveTo(o.x + 4, o.y + o.h / 2); ctx.lineTo(o.x + o.w - 4, o.y + o.h / 2); }
      else { ctx.moveTo(o.x + o.w / 2, o.y + 4); ctx.lineTo(o.x + o.w / 2, o.y + o.h - 4); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.48)'; ctx.lineWidth = 1.4; ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);
    // 날카로운 잔여 유리 조각 (밝은 파단면 포함)
    const L = hz ? o.w : o.h;
    for (let p = 5; p < L - 7; p += 11) {
      const hgt = 3 + ((p * 7) % 5);
      ctx.fillStyle = 'rgba(175,222,242,0.88)';
      ctx.beginPath();
      if (hz) { ctx.moveTo(o.x + p, o.y + o.h / 2); ctx.lineTo(o.x + p + 4, o.y + o.h / 2 - hgt); ctx.lineTo(o.x + p + 7, o.y + o.h / 2); }
      else { ctx.moveTo(o.x + o.w / 2, o.y + p); ctx.lineTo(o.x + o.w / 2 - hgt, o.y + p + 4); ctx.lineTo(o.x + o.w / 2, o.y + p + 7); }
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(hz ? o.x + p + 3 : o.x + o.w / 2 - 1, hz ? o.y + o.h / 2 - hgt : o.y + p + 3, 1.5, 1.5);
    }
    ctx.restore();
    return;
  }
  // 멀쩡한 창문: 2.5D 하부 벽 + 틀 멀리언 + 반투명 유리 반사광
  if (T > 1e-3 && Hh > 0) {
    const sillH = Math.min(Hh, WIN.sill), glassH = Math.max(0, (Hh - sillH) * T);
    side(o.x, o.y, o.w, o.h, sillH, shadeHex(o.color, -40));
    if (glassH > 1) {
      const gy = o.y + o.h - Hh * T;
      const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.58;
      ctx.fillStyle = '#9fd0ea'; ctx.fillRect(o.x, gy, o.w, glassH);
      ctx.globalAlpha = a0;
      // 창틀 세로대·하단 선반·유리 반사
      ctx.fillStyle = shadeHex(o.color, -26);
      ctx.fillRect(o.x, gy, 3, glassH); ctx.fillRect(o.x + o.w - 3, gy, 3, glassH);
      if (o.w > 34) ctx.fillRect(o.x + o.w / 2 - 1.5, gy, 3, glassH);
      ctx.fillRect(o.x, o.y + o.h - sillH * T - 2, o.w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.fillRect(o.x + 6, gy + 3, 3, Math.max(0, glassH - 6));
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; if (o.w > 22) ctx.fillRect(o.x + 12, gy + 5, 2, Math.max(0, glassH - 10));
    }
  }
  ctx.save(); lift(Hh);
  ctx.fillStyle = T < 0.08 ? shadeHex(o.color, -18) : o.color; ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.fillStyle = T < 0.08 ? 'rgba(120,205,245,0.75)' : (cut ? '#8fc3e0' : '#a9d6ee');
  if (hz) ctx.fillRect(o.x + 4, o.y + o.h * 0.25, o.w - 8, Math.max(4, o.h * 0.5)); else ctx.fillRect(o.x + o.w * 0.25, o.y + 4, Math.max(4, o.w * 0.5), o.h - 8);
  if (o.hp < o.maxHp) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(o.x + o.w * 0.3, o.y + o.h * 0.2); ctx.lineTo(o.x + o.w * 0.55, o.y + o.h * 0.8); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(0,0,0,0.44)'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
  ctx.restore();
}
// 난간: 2D에서도 살짝 어둡고 점선으로 낮음을 표시, 2.5D에서는 강철 베이스플레이트·입체 지주·2단 가로대·안전 손잡이
function drawRailObs(o, Hh) {
  const hz = o.w > o.h, L = hz ? o.w : o.h, T = P3.T;
  if (!game.view3d || T < 1e-3) {   // 2D: 벽보다 어둡게 + 상단 테두리 구분
    side(o.x, o.y, o.w, o.h, Hh, shadeHex(o.color, -46));
    ctx.save(); lift(Hh); ctx.fillStyle = shadeHex(o.color, -24); ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = 'rgba(8,12,18,0.34)'; ctx.fillRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3);
    ctx.strokeStyle = 'rgba(201,162,39,0.58)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    if (hz) { ctx.moveTo(o.x + 2, o.y + o.h / 2); ctx.lineTo(o.x + o.w - 2, o.y + o.h / 2); }
    else { ctx.moveTo(o.x + o.w / 2, o.y + 2); ctx.lineTo(o.x + o.w / 2, o.y + o.h - 2); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.6; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2); ctx.restore();
    return;
  }
  const fh = Hh * T, col = '#d4aa2a', dark = '#6d5a1c';
  // 바닥 그림자 & 2단 가로대
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  if (hz) ctx.fillRect(o.x + 1, o.y + o.h * 0.35, o.w - 2, 4); else ctx.fillRect(o.x + o.w * 0.35, o.y + 1, 4, o.h - 2);
  ctx.fillStyle = '#4c545e';
  if (hz) { ctx.fillRect(o.x + 2, o.y + o.h / 2 - fh * 0.36, o.w - 4, 2.6); ctx.fillRect(o.x + 2, o.y + o.h / 2 - fh * 0.68, o.w - 4, 2.6); }
  else { ctx.fillRect(o.x + o.w / 2 - 1.5, o.y - fh * 0.45, 3, o.h); }
  // 지주 + 플랜지 바닥판 + 입체 하이라이트
  for (let p = 2; p <= L - 2; p += 32) {
    const px = hz ? o.x + Math.min(p, o.w - 5) : o.x + o.w / 2 - 2.5;
    const py = hz ? o.y + o.h / 2 : o.y + Math.min(p, o.h - 3);
    ctx.fillStyle = '#2d333b'; ctx.fillRect(px - 2, py - 1.5, 9, 4);
    ctx.fillStyle = dark; ctx.fillRect(px, py - fh, 5, fh);
    ctx.fillStyle = 'rgba(255,235,150,0.28)'; ctx.fillRect(px + 0.8, py - fh, 1.4, fh);
  }
  // 상단 손잡이 레일
  ctx.save(); lift(Hh);
  ctx.fillStyle = col;
  if (hz) ctx.fillRect(o.x, o.y + o.h / 2 - 3.5, o.w, 7); else ctx.fillRect(o.x + o.w / 2 - 3.5, o.y, 7, o.h);
  ctx.fillStyle = 'rgba(24,20,10,0.42)';
  for (let p = 6; p < L - 6; p += 22) { if (hz) ctx.fillRect(o.x + p, o.y + o.h / 2 - 3.5, 9, 7); else ctx.fillRect(o.x + o.w / 2 - 3.5, o.y + p, 7, 9); }
  ctx.fillStyle = 'rgba(255,245,190,0.38)';
  if (hz) ctx.fillRect(o.x + 1, o.y + o.h / 2 - 3, o.w - 2, 1.8); else ctx.fillRect(o.x + o.w / 2 - 3, o.y + 1, 1.8, o.h - 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.2;
  if (hz) ctx.strokeRect(o.x + 0.5, o.y + o.h / 2 - 3.5, o.w - 1, 7); else ctx.strokeRect(o.x + o.w / 2 - 3.5, o.y + 0.5, 7, o.h - 1);
  ctx.restore();
}
