// ================= 길찾기 (격자 A*) =================
const NAV = 25;
const NAV_N = Math.ceil(WORLD / NAV);
const NAV_R = PR - 1;          // 통과 판정 반지름
const nav = {
  blocked: new Uint8Array(NAV_N * NAV_N), cost: new Uint8Array(NAV_N * NAV_N),
  g: new Float32Array(NAV_N * NAV_N), came: new Int32Array(NAV_N * NAV_N),
  seen: new Uint32Array(NAV_N * NAV_N), closed: new Uint32Array(NAV_N * NAV_N), gen: 1,
  heapI: new Int32Array(NAV_N * NAV_N), heapF: new Float32Array(NAV_N * NAV_N), heapN: 0,
  ready: false, budget: 0,
};
function navCellBlocked(cx, cy) {
  const x = (cx + 0.5) * NAV, y = (cy + 0.5) * NAV;
  if (x < NAV_R || y < NAV_R || x > WORLD - NAV_R || y > WORLD - NAV_R) return true;
  for (const o of queryRect(x - NAV_R, y - NAV_R, x + NAV_R, y + NAV_R)) {
    if (o.dead) continue;
    if (o.shape === 'circle') { if (dist2(x, y, o.x, o.y) < (NAV_R + o.r) ** 2) return true; }
    else if (dist2(x, y, clamp(x, o.x, o.x + o.w), clamp(y, o.y, o.y + o.h)) < NAV_R * NAV_R) return true;
  }
  return false;
}
function navUpdateRect(x0, y0, x1, y1) {
  const a = clamp(Math.floor((x0 - NAV_R) / NAV), 0, NAV_N - 1), b = clamp(Math.floor((y0 - NAV_R) / NAV), 0, NAV_N - 1);
  const c = clamp(Math.floor((x1 + NAV_R) / NAV), 0, NAV_N - 1), d = clamp(Math.floor((y1 + NAV_R) / NAV), 0, NAV_N - 1);
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) nav.blocked[j * NAV_N + i] = navCellBlocked(i, j) ? 1 : 0;
}
function buildNav() {
  nav.blocked.fill(0);
  for (let j = 0; j < NAV_N; j++) for (let i = 0; i < NAV_N; i++) {
    const x = (i + 0.5) * NAV, y = (j + 0.5) * NAV;
    nav.cost[j * NAV_N + i] = inWater(x, y) ? (deepSea(x, y) ? 45 : (seaAt(x, y) && !onBridge(x, y) ? 18 : 4)) : (world.lava.length && inLava(x, y)) ? 25 : 1;
    if (x < NAV_R || y < NAV_R || x > WORLD - NAV_R || y > WORLD - NAV_R) nav.blocked[j * NAV_N + i] = 1;
  }
  for (const p of world.pads) for (let j = Math.floor((p.y - 50) / NAV); j <= Math.floor((p.y + 50) / NAV); j++) for (let i = Math.floor((p.x - 50) / NAV); i <= Math.floor((p.x + 50) / NAV); i++) {
    if (i < 0 || j < 0 || i >= NAV_N || j >= NAV_N) continue;
    if (dist2((i + 0.5) * NAV, (j + 0.5) * NAV, p.x, p.y) < 50 * 50) nav.cost[j * NAV_N + i] = 12;
  }
  for (const o of world.obstacles) {
    if (o.dead) continue;
    const b = obsBox(o);
    const a0 = clamp(Math.floor((b[0] - NAV_R) / NAV), 0, NAV_N - 1), b0 = clamp(Math.floor((b[1] - NAV_R) / NAV), 0, NAV_N - 1);
    const a1 = clamp(Math.floor((b[2] + NAV_R) / NAV), 0, NAV_N - 1), b1 = clamp(Math.floor((b[3] + NAV_R) / NAV), 0, NAV_N - 1);
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) {
      const k = j * NAV_N + i; if (nav.blocked[k]) continue;
      const x = (i + 0.5) * NAV, y = (j + 0.5) * NAV;
      const hit = o.shape === 'circle' ? dist2(x, y, o.x, o.y) < (NAV_R + o.r) ** 2 : dist2(x, y, clamp(x, o.x, o.x + o.w), clamp(y, o.y, o.y + o.h)) < NAV_R * NAV_R;
      if (hit) nav.blocked[k] = 1;
    }
  }
  nav.ready = true;
}
function navObstacleChanged(o) {
  if (!nav.ready) return;
  const b = obsBox(o);
  navUpdateRect(b[0], b[1], b[2], b[3]);
}
function heapPush(i, f) {
  let n = nav.heapN++;
  while (n > 0) { const p = (n - 1) >> 1; if (nav.heapF[p] <= f) break; nav.heapI[n] = nav.heapI[p]; nav.heapF[n] = nav.heapF[p]; n = p; }
  nav.heapI[n] = i; nav.heapF[n] = f;
}
function heapPop() {
  const top = nav.heapI[0], n = --nav.heapN;
  if (n > 0) {
    const li = nav.heapI[n], lf = nav.heapF[n];
    let k = 0;
    for (;;) {
      let c = 2 * k + 1; if (c >= n) break;
      if (c + 1 < n && nav.heapF[c + 1] < nav.heapF[c]) c++;
      if (nav.heapF[c] >= lf) break;
      nav.heapI[k] = nav.heapI[c]; nav.heapF[k] = nav.heapF[c]; k = c;
    }
    nav.heapI[k] = li; nav.heapF[k] = lf;
  }
  return top;
}
function navNearestFree(cx, cy) {
  if (!nav.blocked[cy * NAV_N + cx]) return cy * NAV_N + cx;
  for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = cx + dx, y = cy + dy;
    if (x < 0 || y < 0 || x >= NAV_N || y >= NAV_N) continue;
    if (!nav.blocked[y * NAV_N + x]) return y * NAV_N + x;
  }
  return -1;
}
const NAV_DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
// 경로: 월드 좌표 웨이포인트 배열(시작점 제외) 또는 null
function findPath(sx, sy, tx, ty, maxNodes) {
  if (!nav.ready) return null;
  maxNodes = maxNodes || 7000;
  const s = navNearestFree(clamp(Math.floor(sx / NAV), 0, NAV_N - 1), clamp(Math.floor(sy / NAV), 0, NAV_N - 1));
  const t = navNearestFree(clamp(Math.floor(tx / NAV), 0, NAV_N - 1), clamp(Math.floor(ty / NAV), 0, NAV_N - 1));
  if (s < 0 || t < 0) return null;
  const gen = ++nav.gen;
  const tcx = t % NAV_N, tcy = (t / NAV_N) | 0;
  const h = (i) => { const dx = Math.abs(i % NAV_N - tcx), dy = Math.abs(((i / NAV_N) | 0) - tcy); return (dx + dy) + (1.4142 - 2) * Math.min(dx, dy); };
  nav.heapN = 0;
  nav.seen[s] = gen; nav.g[s] = 0; nav.came[s] = -1;
  heapPush(s, h(s));
  let best = s, bestH = h(s), expanded = 0, found = false;
  while (nav.heapN > 0) {
    const cur = heapPop();
    if (nav.closed[cur] === gen) continue;
    nav.closed[cur] = gen;
    if (cur === t) { found = true; best = t; break; }
    const hc = h(cur); if (hc < bestH) { bestH = hc; best = cur; }
    if (++expanded > maxNodes) break;
    const cx = cur % NAV_N, cy = (cur / NAV_N) | 0, gc = nav.g[cur];
    for (const d of NAV_DIRS) {
      const nx = cx + d[0], ny = cy + d[1];
      if (nx < 0 || ny < 0 || nx >= NAV_N || ny >= NAV_N) continue;
      const ni = ny * NAV_N + nx;
      if (nav.blocked[ni] || nav.closed[ni] === gen) continue;
      if (d[0] && d[1] && (nav.blocked[cy * NAV_N + nx] || nav.blocked[ny * NAV_N + cx])) continue;
      const ng = gc + d[2] * nav.cost[ni];
      if (nav.seen[ni] !== gen || ng < nav.g[ni]) {
        nav.seen[ni] = gen; nav.g[ni] = ng; nav.came[ni] = cur;
        heapPush(ni, ng + h(ni) * 1.05);
      }
    }
  }
  nav.budget += expanded;
  const cells = [];
  for (let c = best, guard = 0; c !== -1 && guard < 20000; c = nav.came[c], guard++) cells.push(c);
  cells.reverse();
  const pts = cells.map(c => ({ x: (c % NAV_N + 0.5) * NAV, y: (((c / NAV_N) | 0) + 0.5) * NAV }));
  if (found) pts.push({ x: tx, y: ty });
  // 직선 가능 구간 건너뛰기
  const out = [];
  let i = 0;
  const from = { x: sx, y: sy };
  while (i < pts.length) {
    let j = Math.min(pts.length - 1, i + 14);
    while (j > i && !navSegClear(from.x, from.y, pts[j].x, pts[j].y)) j--;
    out.push(pts[j]); from.x = pts[j].x; from.y = pts[j].y; i = j + 1;
  }
  return { pts: out, complete: found };
}
function navSegClear(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  if (L < 1) return true;
  if (segInField(x1, y1, x2, y2) && !fieldCell(x1, y1)) return false;   // 지뢰밭은 직선으로 가로지르지 않음
  if (world.landF && (!seaAt(x1, y1) || onBridge(x1, y1))) {
    const n = Math.ceil(L / 45);
    for (let k = 1; k < n; k++) {
      const mx = x1 + dx * k / n, my = y1 + dy * k / n;
      if (seaAt(mx, my) && !onBridge(mx, my) && coastDist(mx, my) < -25) return false;
    }
  }
  const px = -dy / L * NAV_R, py = dx / L * NAV_R;
  return !raycast(x1, y1, x2, y2) && !raycast(x1 + px, y1 + py, x2 + px, y2 + py) && !raycast(x1 - px, y1 - py, x2 - px, y2 - py);
}
