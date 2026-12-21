// ============================================================
// 섬 모양 · 바다 (v6.0)
// 시드마다 다른 해안선(덩어리/여러 갈래/만/군도/긴 섬), 작은 섬, 해안 거리장,
// 땅 위 지역 배치, 지형을 따라 휘는 도로(격자 길찾기 + 부드럽게), 해안선 그리기
// ============================================================
const ISLE_CELL = 25;                                   // 해안선 격자 간격
const ISLE_N = Math.ceil(WORLD / ISLE_CELL);            // 칸 수 (꼭짓점은 +1)
const ISLE_M = ISLE_N + 1;
const SHALLOW = 190;                                    // 해안에서 이 거리까지는 얕은 바다
const SEA_COL = '#21618f';                              // 깊은 바다 (월드 밖 배경과 같은 색)

// ---------- 조회 ----------
function landVal(x, y) {
  const F = world.landF; if (!F) return 1;
  if (x <= 0 || y <= 0 || x >= WORLD || y >= WORLD) return -1;
  const fx = x / ISLE_CELL, fy = y / ISLE_CELL, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * ISLE_M + i;
  const a = F[k], b = F[k + 1], c = F[k + ISLE_M], d = F[k + ISLE_M + 1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function seaAt(x, y) { return !!world.landF && landVal(x, y) < 0; }
// 해안까지 거리 (땅 +, 바다 −). 바다가 없는 맵은 아주 큰 값
function coastDist(x, y) {
  const D = world.coastD; if (!D) return 1e4;
  const fx = clamp(x / ISLE_CELL, 0, ISLE_N), fy = clamp(y / ISLE_CELL, 0, ISLE_N), i = Math.min(ISLE_N - 1, fx | 0), j = Math.min(ISLE_N - 1, fy | 0), u = fx - i, v = fy - j, k = j * ISLE_M + i;
  const a = D[k], b = D[k + 1], c = D[k + ISLE_M], d = D[k + ISLE_M + 1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function deepSea(x, y) { return seaAt(x, y) && coastDist(x, y) < -SHALLOW; }
// 깊은 바다의 깊이 0(얕은 물 경계)~1.5(아주 깊음)
function seaDepthK(x, y) { return clamp((-coastDist(x, y) - SHALLOW) / 420, 0, 1.5); }
function landComp(x, y) {
  const C = world.landCompA; if (!C) return 1;
  const i = clamp(Math.round(x / ISLE_CELL), 0, ISLE_N), j = clamp(Math.round(y / ISLE_CELL), 0, ISLE_N);
  return C[j * ISLE_M + i];
}
// 큰 땅(지역이 들어서는 섬): 보통은 본섬 하나, 쌍둥이 섬은 둘, 군도는 여러 개. 작은 섬(보물섬)은 제외
function isMajor(c) { return c >= 1 && c <= (world.nMajor || 1); }
function onMainland(x, y) { if (seaAt(x, y)) return false; const c = landComp(x, y); return c >= 1 && c <= (world.nMajor || 1); }
// 바다 쪽을 향하는 해안 법선 (거리장의 기울기 반대)
function coastNormal(x, y) {
  const e = 40, gx = coastDist(x + e, y) - coastDist(x - e, y), gy = coastDist(x, y + e) - coastDist(x, y - e), l = Math.hypot(gx, gy) || 1;
  return { x: -gx / l, y: -gy / l };
}

// ---------- 섬 모양 생성 ----------
function genIsland() {
  const M = ISLE_M, F = new Float32Array(M * M), s = world.seed, H = WORLD / 2, sp = world.special;
  const type = sp === 'lake' ? pick(['blob', 'lobes']) : sp === 'twin' ? 'twin' : sp === 'archi' ? 'archi' : weighted([[24, 'blob'], [26, 'lobes'], [20, 'bay'], [16, 'arch'], [14, 'long']]);
  const cx = H + rand(-260, 260), cy = H + rand(-260, 260), rot = rand(0, TAU), cr = Math.cos(rot), sr = Math.sin(rot);
  const asp = type === 'long' ? rand(1.5, 1.75) : rand(1, 1.28), ax = Math.sqrt(asp) * 0.8, ay = 0.8 / Math.sqrt(asp);
  const lobes = [];
  if (type === 'lobes') { const n = randi(3, 5); for (let i = 0; i < n; i++) { const p = randInCircle(0, 0, 0.42); lobes.push({ x: p.x, y: p.y, r: rand(0.38, 0.56) }); } }
  let bay = null;
  if (type === 'bay') { const a = rand(0, TAU), d = rand(0.62, 0.78); bay = { x: Math.cos(a) * d, y: Math.sin(a) * d, r: rand(0.3, 0.4) }; }
  const bend = type === 'long' ? rand(0.18, 0.34) * (chance(0.5) ? 1 : -1) : 0;
  const amp = type === 'blob' ? 1.05 : type === 'archi' ? 0.55 : type === 'twin' ? 0.7 : 0.85, rough = rand(0.75, 1.35), warpK = rand(0.12, 0.3);
  const frac = type === 'arch' ? rand(0.5, 0.58) : type === 'twin' ? rand(0.46, 0.52) : type === 'archi' ? rand(0.38, 0.42) : rand(0.53, 0.64);
  // 쌍둥이 섬: 대각선 축 양쪽에 큰 섬 둘, 가운데는 배로만 건널 수 있는 넓은 해협
  const tw = type === 'twin' ? { a: Math.PI / 4 + randi(0, 3) * Math.PI / 2 + rand(-0.3, 0.3), gap: rand(1500, 1900) / H, ra: rand(0.4, 0.46), rb: rand(0.62, 0.72) } : null;
  if (tw) { tw.c = Math.cos(tw.a); tw.s = Math.sin(tw.a); tw.d = tw.gap / 2 + tw.ra; }
  // 군도: 크고 작은 섬 여럿 (가까운 것은 붙거나 얕은 물·다리로 이어짐), 가운데 섬이 가장 큼
  const arc = [];
  if (type === 'archi') {
    arc.push({ x: rand(-0.08, 0.08), y: rand(-0.08, 0.08), r: rand(0.3, 0.34) });
    for (let t = 0, want = randi(9, 12); t < 600 && arc.length < want; t++) {
      const a = rand(0, TAU), d = rand(0.3, 0.82), x = Math.cos(a) * d, y = Math.sin(a) * d, r = rand(0.13, 0.22);
      if (arc.some(o => Math.hypot(o.x - x, o.y - y) < (o.r + r) * rand(1.02, 1.3))) continue;   // 대부분 떨어져 있고 가끔 얕은 물로 붙음
      arc.push({ x, y, r });
    }
  }
  // 깊은 만(피오르드): 해안에서 안쪽으로 파고드는 좁은 물길
  const inlets = [];
  for (let n = type === 'bay' ? randi(0, 1) : type === 'twin' || type === 'archi' ? 0 : randi(0, 2), k = 0; k < n; k++) { const a = rand(0, TAU), d0 = 1.15, d1 = rand(0.38, 0.6); inlets.push({ ax: Math.cos(a) * d0, ay: Math.sin(a) * d0, bx: Math.cos(a + rand(-0.4, 0.4)) * d1, by: Math.sin(a + rand(-0.4, 0.4)) * d1, w: rand(0.045, 0.075) }); }
  const oct = (x, y, k, o) => (vnoise(x * k, y * k, s + o) - 0.5) * 2;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = i * ISLE_CELL, y = j * ISLE_CELL, u = (x - cx) / H + warpK * oct(x, y, 1 / 3200, 80), v = (y - cy) / H + warpK * oct(x, y, 1 / 3200, 81);
    const p = u * cr + v * sr, q = -u * sr + v * cr + bend * (u * cr + v * sr) ** 2;
    let f;
    if (lobes.length) { let sum = 0; for (const L of lobes) sum += Math.exp(5 * (1 - ((u - L.x) ** 2 + (v - L.y) ** 2) / (L.r * L.r))); f = Math.log(sum + 1e-9) / 5; }
    else if (tw) {
      const a1 = u * tw.c + v * tw.s, b1 = -u * tw.s + v * tw.c;   // a1: 섬 사이 축, b1: 옆
      f = Math.max(1 - ((a1 - tw.d) / tw.ra) ** 2 - (b1 / tw.rb) ** 2, 1 - ((a1 + tw.d) / tw.ra) ** 2 - (b1 / tw.rb) ** 2);
      f -= 2.4 * Math.max(0, 1 - Math.abs(a1) / (tw.gap / 2 + 0.02)) ** 0.7;   // 해협은 늘 깊게
    }
    else if (arc.length) { f = -1; for (const o of arc) f = Math.max(f, 1 - ((u - o.x) ** 2 + (v - o.y) ** 2) / (o.r * o.r)); f *= 1.6; }
    else f = 1 - (p / ax) ** 2 - (q / ay) ** 2;
    if (bay) f -= 1.7 * Math.max(0, 1 - ((u - bay.x) ** 2 + (v - bay.y) ** 2) / (bay.r * bay.r));
    for (const I of inlets) { const dx = I.bx - I.ax, dy = I.by - I.ay, t = clamp(((u - I.ax) * dx + (v - I.ay) * dy) / (dx * dx + dy * dy), 0, 1), d2 = (u - I.ax - dx * t) ** 2 + (v - I.ay - dy * t) ** 2, w = I.w * (1.4 - t * 0.7); f -= 1.4 * Math.max(0, 1 - d2 / (w * w)); }
    f += amp * (0.5 * oct(x, y, 1 / 2600, 61) + 0.34 * oct(x, y, 1 / 1150, 62) + 0.16 * rough * oct(x, y, 1 / 520, 63) + 0.07 * rough * oct(x, y, 1 / 230, 64));
    const e = Math.min(x, y, WORLD - x, WORLD - y);
    if (e < 1150) f -= 2.6 * ((1150 - e) / 1150) ** 2;
    F[j * M + i] = f;
  }
  // 땅 비율이 시드마다 크게 흔들리지 않도록 분위수로 해수면 결정
  const sorted = Float32Array.from(F).sort(), t = sorted[Math.floor((1 - frac) * sorted.length)];
  for (let k = 0; k < F.length; k++) F[k] -= t;
  // 작은 섬
  const want = type === 'arch' ? randi(4, 6) : type === 'archi' ? 0 : chance(0.55) ? randi(1, 3) : 0;
  for (let n = 0, tries = 0; n < want && tries < 60; tries++) {
    const a = rand(0, TAU), d = rand(0.74, 0.9), ix = cx + Math.cos(a) * d * H, iy = cy + Math.sin(a) * d * H, r = rand(170, 300);
    if (ix < 900 || iy < 900 || ix > WORLD - 900 || iy > WORLD - 900) continue;
    const i0 = Math.round(ix / ISLE_CELL), j0 = Math.round(iy / ISLE_CELL);
    if (F[j0 * M + i0] > -0.12) continue;
    let near = false;   // 본섬과 최소 350 떨어지게
    for (let dj = -26; dj <= 26 && !near; dj += 2) for (let di = -26; di <= 26; di += 2) { const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= M || jj >= M) continue; if (F[jj * M + ii] > 0 && Math.hypot(di, dj) * ISLE_CELL < r + 350) { near = true; break; } }
    if (near) continue;
    const R2 = Math.ceil((r * 1.6) / ISLE_CELL);
    for (let dj = -R2; dj <= R2; dj++) for (let di = -R2; di <= R2; di++) {
      const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= M || jj >= M) continue;
      const x = ii * ISLE_CELL, y = jj * ISLE_CELL, dd = Math.hypot(x - ix, y - iy) / r;
      const g = 0.5 * (1 - dd * dd) + 0.12 * oct(x, y, 1 / 160, 70 + n);
      if (g > F[jj * M + ii]) F[jj * M + ii] = g;
    }
    n++;
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) if (Math.min(i, j, M - 1 - i, M - 1 - j) * ISLE_CELL < 320) F[j * M + i] = Math.min(F[j * M + i], -0.3);
  world.landF = F;
  islandComponents(type, cx, cy);
  coastDistanceField();
  // 가늘게 삐져나온 땅(폭 220 미만) 깎기: 침식 후 팽창 → 해안선이 자연스러워짐
  const D = world.coastD, keep = new Uint8Array(M * M);
  for (let k = 0; k < M * M; k++) keep[k] = D[k] > 110 ? 1 : 0;
  const near = chamfer(keep);
  let cut = 0;
  for (let k = 0; k < M * M; k++) if (F[k] > 0 && near[k] > 110 + ISLE_CELL) { F[k] = -0.04; cut++; }
  if (cut) { islandComponents(type, cx, cy); coastDistanceField(); }
}
// 표시된 칸(mask=1)까지의 거리 (모따기 근사)
function chamfer(mask) {
  const M = ISLE_M, D = new Float32Array(M * M), a = ISLE_CELL, b = ISLE_CELL * Math.SQRT2;
  for (let k = 0; k < M * M; k++) D[k] = mask[k] ? 0 : 1e7;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = j * M + i; let d = D[k]; if (i > 0) d = Math.min(d, D[k - 1] + a); if (j > 0) { d = Math.min(d, D[k - M] + a); if (i > 0) d = Math.min(d, D[k - M - 1] + b); if (i < M - 1) d = Math.min(d, D[k - M + 1] + b); } D[k] = d; }
  for (let j = M - 1; j >= 0; j--) for (let i = M - 1; i >= 0; i--) { const k = j * M + i; let d = D[k]; if (i < M - 1) d = Math.min(d, D[k + 1] + a); if (j < M - 1) { d = Math.min(d, D[k + M] + a); if (i < M - 1) d = Math.min(d, D[k + M + 1] + b); if (i > 0) d = Math.min(d, D[k + M - 1] + b); } D[k] = d; }
  return D;
}
// 땅 덩어리 구분: 가장 큰 것이 본섬(1), 일정 크기 이상은 작은 섬(2..), 나머지는 바다로. 본섬 안의 작은 웅덩이는 메움
function islandComponents(type, cx, cy) {
  const M = ISLE_M, F = world.landF, comp = new Int32Array(M * M).fill(-1), q = new Int32Array(M * M), comps = [];
  const flood = (start, land, id) => {
    let h = 0, t = 0, sx = 0, sy = 0; q[t++] = start; comp[start] = id;
    while (h < t) {
      const k = q[h++], i = k % M, j = (k / M) | 0; sx += i; sy += j;
      if (i > 0) { const n = k - 1; if (comp[n] < 0 && (F[n] > 0) === land) { comp[n] = id; q[t++] = n; } }
      if (i < M - 1) { const n = k + 1; if (comp[n] < 0 && (F[n] > 0) === land) { comp[n] = id; q[t++] = n; } }
      if (j > 0) { const n = k - M; if (comp[n] < 0 && (F[n] > 0) === land) { comp[n] = id; q[t++] = n; } }
      if (j < M - 1) { const n = k + M; if (comp[n] < 0 && (F[n] > 0) === land) { comp[n] = id; q[t++] = n; } }
    }
    return { n: t, x: sx / t * ISLE_CELL, y: sy / t * ISLE_CELL };
  };
  for (let k = 0; k < M * M; k++) if (F[k] > 0 && comp[k] < 0) comps.push(Object.assign(flood(k, true, comps.length), { id: comps.length }));
  comps.sort((a, b) => b.n - a.n);
  const keep = new Map();
  // 큰 땅 개수: 쌍둥이 섬 2, 군도는 일정 크기 이상 모두 (최대 12), 나머지는 1
  const nMajor = type === 'twin' ? Math.min(2, comps.length) : type === 'archi' ? clamp(comps.filter(c => c.n >= 1300).length, 1, 12) : 1;
  world.nMajor = nMajor;
  comps.forEach((c, r) => { if (r < nMajor) keep.set(c.id, r + 1); else if (c.n >= 140 && keep.size < nMajor + 8) keep.set(c.id, keep.size + 1); });
  const out = new Uint8Array(M * M);
  for (let k = 0; k < M * M; k++) if (F[k] > 0) { const id = keep.get(comp[k]); if (id) out[k] = id; else F[k] = -0.05; }
  // 바다와 이어지지 않은 작은 물웅덩이는 땅으로
  comp.fill(-1);
  flood(0, false, 0);
  const small = [false];
  for (let k = 0; k < M * M; k++) if (F[k] <= 0 && comp[k] < 0) small.push(flood(k, false, small.length).n < 500);
  for (let k = 0; k < M * M; k++) if (comp[k] > 0 && small[comp[k]]) { F[k] = 0.05; out[k] = 1; }
  world.landCompA = out;
  const main = comps[0];
  world.isle = { type, cx: main ? main.x : cx, cy: main ? main.y : cy, area: main ? main.n * ISLE_CELL * ISLE_CELL : 0 };
  world.majors = comps.slice(0, nMajor).map(c => ({ x: c.x, y: c.y, n: c.n, id: keep.get(c.id) }));
  world.islets = comps.filter(c => keep.get(c.id) > nMajor).map(c => ({ x: c.x, y: c.y, r: Math.sqrt(c.n / Math.PI) * ISLE_CELL, id: keep.get(c.id) }));
}
// 해안까지의 거리 (모따기 거리 변환, 두 번 훑기)
function coastDistanceField() {
  const M = ISLE_M, F = world.landF, D = new Float32Array(M * M), INF = 1e7, a = ISLE_CELL, b = ISLE_CELL * Math.SQRT2;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, l = F[k] > 0;
    let edge = false;
    if (i > 0 && (F[k - 1] > 0) !== l) edge = true; else if (i < M - 1 && (F[k + 1] > 0) !== l) edge = true;
    else if (j > 0 && (F[k - M] > 0) !== l) edge = true; else if (j < M - 1 && (F[k + M] > 0) !== l) edge = true;
    D[k] = edge ? a * 0.5 : INF;
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i; let d = D[k];
    if (i > 0) d = Math.min(d, D[k - 1] + a);
    if (j > 0) { d = Math.min(d, D[k - M] + a); if (i > 0) d = Math.min(d, D[k - M - 1] + b); if (i < M - 1) d = Math.min(d, D[k - M + 1] + b); }
    D[k] = d;
  }
  for (let j = M - 1; j >= 0; j--) for (let i = M - 1; i >= 0; i--) {
    const k = j * M + i; let d = D[k];
    if (i < M - 1) d = Math.min(d, D[k + 1] + a);
    if (j < M - 1) { d = Math.min(d, D[k + M] + a); if (i < M - 1) d = Math.min(d, D[k + M + 1] + b); if (i > 0) d = Math.min(d, D[k + M - 1] + b); }
    D[k] = d;
  }
  const nm = world.nMajor || 1, best = new Float32Array(nm + 1).fill(-1), bk = new Int32Array(nm + 1);
  for (let k = 0; k < M * M; k++) { if (F[k] > 0) { const c = world.landCompA[k]; if (c >= 1 && c <= nm && D[k] > best[c]) { best[c] = D[k]; bk[c] = k; } } else D[k] = -D[k]; }
  world.coastD = D;
  world.isle.cores = [];
  for (let c = 1; c <= nm; c++) world.isle.cores.push({ x: (bk[c] % M) * ISLE_CELL, y: ((bk[c] / M) | 0) * ISLE_CELL, d: best[c], id: c });
  world.isle.core = world.isle.cores[0];
}

// ---------- 땅 위 지역 배치 ----------
// 본섬 땅을 9구역으로 고르게 나눔 (가장 먼 점 뽑기 → 로이드 반복)
function genRegionsIsland() {
  const pts = [];
  for (let y = 150; y < WORLD; y += 110) for (let x = 150; x < WORLD; x += 110) if (onMainland(x, y) && coastDist(x, y) > 120) pts.push(x, y);
  const n = pts.length / 2, K = 9, C = [];
  // 섬이 여럿이면 큰 섬부터 하나씩 지역 중심을 둠 (군도는 섬마다 한 지역 → 바이옴이 섬 단위로 나뉨)
  for (const c of world.isle.cores.slice(0, K)) C.push({ x: c.x, y: c.y });
  const dmin = new Float32Array(n).fill(1e12);
  while (C.length < K) {
    const c = C[C.length - 1]; let bi = 0, bd = -1;
    for (let p = 0; p < n; p++) { const d = dist2(pts[p * 2], pts[p * 2 + 1], c.x, c.y); if (d < dmin[p]) dmin[p] = d; if (dmin[p] > bd) { bd = dmin[p]; bi = p; } }
    C.push({ x: pts[bi * 2], y: pts[bi * 2 + 1] });
  }
  const as = new Uint8Array(n);
  for (let it = 0; it < 7; it++) {
    const sx = new Float64Array(K), sy = new Float64Array(K), sn = new Float64Array(K);
    for (let p = 0; p < n; p++) { let bi = 0, bd = Infinity; for (let c = 0; c < K; c++) { const d = dist2(pts[p * 2], pts[p * 2 + 1], C[c].x, C[c].y); if (d < bd) { bd = d; bi = c; } } as[p] = bi; sx[bi] += pts[p * 2]; sy[bi] += pts[p * 2 + 1]; sn[bi]++; }
    for (let c = 0; c < K; c++) if (sn[c]) { C[c].x = sx[c] / sn[c]; C[c].y = sy[c] / sn[c]; }
  }
  // 무게중심이 바다/해안이면 가장 가까운 안쪽 땅으로
  const cdMin = world.nMajor > 2 ? 380 : 500;
  for (const c of C) if (!onMainland(c.x, c.y) || coastDist(c.x, c.y) < cdMin) {
    let bd = Infinity, bx = c.x, by = c.y;
    for (let p = 0; p < n; p++) { const x = pts[p * 2], y = pts[p * 2 + 1]; if (coastDist(x, y) < cdMin) continue; const d = dist2(x, y, c.x, c.y); if (d < bd) { bd = d; bx = x; by = y; } }
    c.x = bx; c.y = by;
  }
  for (const c of C) c.cd = coastDist(c.x, c.y);
  // 지역 종류: 도심은 가장 안쪽, 항구는 해안 가까이, 눈·사막은 기후 축의 양 끝
  const left = C.slice(), take = c => { left.splice(left.indexOf(c), 1); return c; };
  const by = (arr, f) => arr.reduce((a, b) => (f(b) > f(a) ? b : a));
  const inner = left.filter(c => c.cd > 1750).sort((a, b) => b.cd - a.cd).slice(0, 3);
  const city = take(inner.length ? pick(inner) : by(left, c => c.cd));
  const port = take(by(left, c => -c.cd));
  const th = rand(0, TAU), proj = c => (c.x - world.isle.cx) * Math.cos(th) + (c.y - world.isle.cy) * Math.sin(th);
  const snow = take(by(left, proj)), south = take(by(left, c => -proj(c)));
  const milC = left.slice().sort((a, b) => dist2(b.x, b.y, city.x, city.y) - dist2(a.x, a.y, city.x, city.y)).slice(0, 3);
  const mil = take(pick(milC));
  const pool = shuffle(['farm', 'forest', 'plains', pick(['farm', 'forest', 'plains'])]);
  const assign = new Map([[city, 'city'], [port, 'port'], [snow, 'snow'], [south, world.special === 'volcano' ? 'volcano' : 'desert'], [mil, 'military']]);
  left.forEach((c, k) => assign.set(c, pool[k % pool.length]));
  const used = {};
  for (const c of C) {
    const biome = assign.get(c);
    const names = REGION_NAMES[biome], namesEn = REGION_NAMES_EN[biome]; used[biome] = (used[biome] || 0) + 1;
    const ni = (used[biome] - 1) % names.length;
    world.regions.push({ biome, bi: BIOME_KEYS.indexOf(biome), nk: names[ni], ne: namesEn[ni], get name() { return Lg(this.nk, this.ne); }, cx: c.x, cy: c.y, cd: c.cd,
      scale: biome === 'city' ? 0.72 : biome === 'military' ? 0.92 : 1, edge: -1 });
  }
}
// 항구는 해안선에 붙여서: 지역 중심 근처 해안 지점과 바다 방향
function portCoast(R) {
  let best = null, bd = Infinity;
  for (let a = 0; a < 48; a++) for (let d = 300; d < 2600; d += 100) {
    const x = R.cx + Math.cos(a / 48 * TAU) * d, y = R.cy + Math.sin(a / 48 * TAU) * d;
    if (!seaAt(x, y)) continue;
    if (!isMajor(landComp(x - Math.cos(a / 48 * TAU) * 120, y - Math.sin(a / 48 * TAU) * 120))) break;
    if (d < bd) { bd = d; best = { x, y }; }
    break;
  }
  if (!best) return null;
  const n = coastNormal(best.x, best.y);
  return { x: best.x, y: best.y, nx: n.x, ny: n.y };
}

// ---------- 지형을 따라 가는 도로 ----------
const RD_C = 100, RD_N = Math.ceil(WORLD / RD_C);
function roadCostGrid() {
  const N = RD_N, cost = new Float32Array(N * N), s = world.seed;
  const city = world.regions.find(r => r.biome === 'city'), g = city && city.grid;
  const mil = world.regions.filter(r => r.biome === 'military' || r.biome === 'volcano');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * RD_C, y = (j + 0.5) * RD_C, k = j * N + i;
    const cd = coastDist(x, y);
    if (x < 300 || y < 300 || x > WORLD - 300 || y > WORLD - 300) { cost[k] = Infinity; continue; }
    // 군도: 좁은 해협(400 이하)은 비싸게 건널 수 있음 → 다리. 그 밖의 바다·해안선은 못 지나감
    if (cd < 110) { cost[k] = world.special === 'archi' && cd > -200 && seaGap(x, y) < 420 ? 16 : Infinity; continue; }
    if (world.lakes.some(l => dist2(x, y, l.x, l.y) < (l.R * 1.4 + 90) ** 2)) { cost[k] = Infinity; continue; }
    let c = 1 + 0.9 * vnoise(x / 1400, y / 1400, s + 55);
    if (cd < 360) c += 5;
    const ri = riverInfo(x, y); if (ri.d < ri.w / 2 + 50) c += 26;
    if (world.ring) { const d = dist(x, y, world.ring.x, world.ring.y); if (d > world.ring.r0 - 60 && d < world.ring.r1 + 60) c += 26; }
    if (g && x > g.x0 + 90 && y > g.y0 + 90 && x < g.x0 + g.n * g.G - 90 && y < g.y0 + g.n * g.G - 90) c = Infinity;
    for (const m of mil) if (dist2(x, y, m.cx, m.cy) < (m.biome === 'volcano' ? 640 : 620) ** 2) c = Infinity;
    cost[k] = c;
  }
  return cost;
}
// 바다 한 점에서 가장 가까운 두 해안이 얼마나 떨어져 있는지 (해협 폭 근사): 반대 방향으로 땅을 찾음
function seaGap(x, y) {
  const n = coastNormal(x, y), d1 = -coastDist(x, y);
  for (let d = 40; d < 700; d += 40) if (!seaAt(x + n.x * d, y + n.y * d)) return d1 + d;
  return 9999;
}
function roadAStar(cost, ax, ay, bx, by) {
  const N = RD_N, ci = v => clamp(Math.floor(v / RD_C), 0, N - 1);
  const nearFree = (x, y) => { let k = ci(y) * N + ci(x); if (cost[k] < Infinity) return k; for (let r = 1; r < 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = ci(x) + di, j = ci(y) + dj; if (i < 0 || j < 0 || i >= N || j >= N) continue; if (cost[j * N + i] < Infinity) return j * N + i; } return -1; };
  const s = nearFree(ax, ay), t = nearFree(bx, by); if (s < 0 || t < 0) return null;
  const G = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), closed = new Uint8Array(N * N);
  const heap = [], push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const ti = t % N, tj = (t / N) | 0, hh = k => Math.hypot(k % N - ti, ((k / N) | 0) - tj) * 0.9;
  G[s] = 0; push(s, hh(s));
  while (heap.length) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1;
    if (k === t) break;
    const i = k % N, j = (k / N) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
      const n = jj * N + ii; if (closed[n] || cost[n] === Infinity) continue;
      if (di && dj && (cost[j * N + ii] === Infinity || cost[jj * N + i] === Infinity)) continue;
      const g2 = G[k] + (di && dj ? 1.414 : 1) * (cost[k] + cost[n]) * 0.5;
      if (g2 < G[n]) { G[n] = g2; from[n] = k; push(n, g2 + hh(n)); }
    }
  }
  if (from[t] < 0 && s !== t) return null;
  const path = []; for (let k = t; k >= 0; k = from[k]) { path.push(k); if (k === s) break; }
  path.reverse();
  return path.map(k => ({ x: (k % N + 0.5) * RD_C, y: (((k / N) | 0) + 0.5) * RD_C }));
}
function chaikin(pts, n) {
  let p = pts;
  for (let it = 0; it < n; it++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; q.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 }); }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
function densify(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(dist(a.x, a.y, b.x, b.y) / step)); for (let k = 1; k <= n; k++) out.push({ x: lerp(a.x, b.x, k / n), y: lerp(a.y, b.y, k / n) }); }
  return out;
}
// 길찾기 칸 경로를 '줄 당기기'로 펴기: 값싼 칸(평지)만 지나는 직선이면 중간 점을 건너뜀 → 격자 지그재그 제거
function pullString(cost, pts) {
  const N = RD_N, cellCost = (x, y) => cost[clamp(Math.floor(y / RD_C), 0, N - 1) * N + clamp(Math.floor(x / RD_C), 0, N - 1)];
  const clear = (a, b) => {
    const L = dist(a.x, a.y, b.x, b.y), n = Math.max(1, Math.ceil(L / 40));
    for (let k = 1; k < n; k++) { const x = lerp(a.x, b.x, k / n), y = lerp(a.y, b.y, k / n); if (!(cellCost(x, y) < 3.2) || coastDist(x, y) < 150) return false; }
    return true;
  };
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1;) {
    let j = Math.min(pts.length - 1, i + 1);
    for (let k = pts.length - 1; k > i + 1; k--) if (dist(pts[i].x, pts[i].y, pts[k].x, pts[k].y) < 2600 && clear(pts[i], pts[k])) { j = k; break; }
    out.push(pts[j]); i = j;
  }
  return out;
}
// 펴진 경로를 부드러운 도로로. 바다로 삐져나가면 덜 다듬은 모양으로
function smoothRoad(simple) {
  for (const it of [3, 2, 1]) {
    const p = densify(chaikin(simple, it), 110);
    if (p.every(q => coastDist(q.x, q.y) > 70 || onBridge(q.x, q.y))) return p;
  }
  return densify(simple, 110);
}
// 이미 깐 도로망에서 가장 가까운 중심선 위 점
function nearestRoadPt(x, y) {
  let best = null, bd = Infinity;
  for (const s of world.roadSegs) {
    if (x < s.x0 - 300 || x > s.x1 + 300 || y < s.y0 - 300 || y > s.y1 + 300) continue;
    const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, t = clamp(((x - s.a.x) * dx + (y - s.a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const px = s.a.x + dx * t, py = s.a.y + dy * t, d = dist(x, y, px, py);
    if (d < bd) { bd = d; best = { x: px, y: py, d }; }
  }
  return best;
}
// 새 도로를 도로망에 붙이기: 기존 도로 230 안쪽 구간은 버리고, 남은 구간 끝을 가장 가까운 도로에 수직으로 잇기 (겹침·나란히 달리기 방지)
function joinNetwork(pts) {
  const NEAR = 230, on = pts.map(q => { const r = roadInfo(q.x, q.y); return r.d < NEAR; });
  const spans = [];
  for (let i = 0; i < pts.length;) {
    if (on[i]) { i++; continue; }
    let j = i; while (j + 1 < pts.length && !on[j + 1]) j++;
    const sp = pts.slice(i, j + 1);
    if (i > 0) { const n = nearestRoadPt(sp[0].x, sp[0].y); if (n) sp.unshift({ x: n.x, y: n.y, join: true }); }
    if (j < pts.length - 1) { const n = nearestRoadPt(sp[sp.length - 1].x, sp[sp.length - 1].y); if (n) sp.push({ x: n.x, y: n.y, join: true }); }
    let L = 0; for (let k = 1; k < sp.length; k++) L += dist(sp[k - 1].x, sp[k - 1].y, sp[k].x, sp[k].y);
    const both = sp[0].join && sp[sp.length - 1].join;
    if (L > (both ? 420 : 260)) spans.push(sp);
    i = j + 1;
  }
  return spans;
}
function genRoadsIsland() {
  const R = world.regions;
  // 도심 격자 (안쪽 깊이에 따라 3×3 또는 2×2). 다른 길이 여기에 합류하도록 먼저 깜
  const city = R.find(r => r.biome === 'city');
  if (city) {
    // 호수 지형: 도시를 두른 고리 호수 안쪽에 격자가 다 들어가야 함 (3×3 격자 모서리 ≈ 1640)
    const N = city.cd > 1650 && (!world.ring || world.ring.r0 >= 1660) ? 3 : 2, G = 720, half = G * N / 2, x0 = city.cx - half, y0 = city.cy - half;
    city.grid = { x0, y0, G, n: N };
    for (let k = 0; k <= N; k++) {
      addRoad([{ x: x0 + k * G, y: y0 - 60 }, { x: x0 + k * G, y: y0 + N * G + 60 }], 140, 'street');
      addRoad([{ x: x0 - 60, y: y0 + k * G }, { x: x0 + N * G + 60, y: y0 + k * G }], 140, 'street');
    }
  }
  // 간선: 최소 신장 트리 + 가까운 이웃 몇 개 (고속도로), 남은 이웃 일부는 비포장 길
  const pairs = [];
  for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) pairs.push({ a, b, d: dist(R[a].cx, R[a].cy, R[b].cx, R[b].cy) });
  pairs.sort((p, q) => p.d - q.d);
  const par = R.map((_, i) => i), find = a => par[a] === a ? a : (par[a] = find(par[a]));
  const hw = [], rest = [];
  for (const p of pairs) { if (find(p.a) !== find(p.b)) { par[find(p.a)] = find(p.b); hw.push(p); } else rest.push(p); }
  const deg = R.map(() => 0); for (const p of hw) { deg[p.a]++; deg[p.b]++; }
  const extra = rest.filter(p => p.d < 3900);
  const nHw = randi(1, 3), nDirt = randi(2, 4), dirt = [];
  for (const p of extra) {
    if (hw.length < R.length - 1 + nHw && (deg[p.a] < 2 || deg[p.b] < 2 || chance(0.35))) { hw.push(p); deg[p.a]++; deg[p.b]++; }
    else if (dirt.length < nDirt && chance(0.7)) dirt.push(p);
  }
  const endPt = (r, o) => {
    if (r.biome === 'city' && r.grid) { const dx = o.cx - r.cx, dy = o.cy - r.cy, m = Math.max(Math.abs(dx), Math.abs(dy)) || 1, h = r.grid.G * r.grid.n / 2; return [r.cx + dx / m * h, r.cy + dy / m * h]; }
    if (r.biome === 'volcano') { const d = dist(r.cx, r.cy, o.cx, o.cy) || 1; return [r.cx + (o.cx - r.cx) / d * 700, r.cy + (o.cy - r.cy) / d * 700]; }
    if (r.biome === 'military') { const d = dist(r.cx, r.cy, o.cx, o.cy) || 1; return [r.cx + (o.cx - r.cx) / d * 800, r.cy + (o.cy - r.cy) / d * 800]; }
    return [r.cx, r.cy];
  };
  const cost = roadCostGrid();
  const lay = (p, w, kind) => {
    const A = R[p.a], B = R[p.b], pa = endPt(A, B), pb = endPt(B, A);
    const raw = roadAStar(cost, pa[0], pa[1], pb[0], pb[1]); if (!raw || raw.length < 2) return false;
    const base = [{ x: pa[0], y: pa[1] }].concat(raw.slice(1, -1), [{ x: pb[0], y: pb[1] }]);
    const pts = smoothRoad(pullString(cost, base));
    const spans = world.roads.length ? joinNetwork(pts) : [pts];
    for (const sp of spans) addRoad(densify(sp.length > 3 ? chaikin(sp, 1) : sp, 110), w, kind);
    // 이미 깐 길은 싸게: 다음 길이 이 길을 따라와 합류함
    for (const q of pts) { const i = clamp(Math.floor(q.x / RD_C), 0, RD_N - 1), j = clamp(Math.floor(q.y / RD_C), 0, RD_N - 1), k = j * RD_N + i; if (cost[k] < Infinity) cost[k] = Math.min(cost[k], kind === 'dirt' ? 0.7 : 0.35); }
    return spans.length > 0;
  };
  for (const p of hw) lay(p, 150, 'highway');
  for (const p of dirt) lay(p, 96, 'dirt');
}

// ---------- 해안선 그리기 (타일/지도 공용) ----------
// 마칭 스퀘어: 범위 안 칸마다 바다 다각형 조각과 해안선 선분을 모음. 꽉 찬 바다 칸은 가로로 이어 붙임
function coastPieces(x0, y0, x1, y1) {
  const F = world.landF, M = ISLE_M, C = ISLE_CELL;
  const i0 = clamp(Math.floor(x0 / C), 0, ISLE_N - 1), i1 = clamp(Math.floor(x1 / C), 0, ISLE_N - 1), j0 = clamp(Math.floor(y0 / C), 0, ISLE_N - 1), j1 = clamp(Math.floor(y1 / C), 0, ISLE_N - 1);
  const runs = [], polys = [], segs = [];
  for (let j = j0; j <= j1; j++) {
    let run = -1;
    for (let i = i0; i <= i1 + 1; i++) {
      if (i > i1) { if (run >= 0) runs.push([run * C, j * C, (i - run) * C, C]); break; }
      const k = j * M + i, v = [F[k], F[k + 1], F[k + M + 1], F[k + M]];
      const sea = (v[0] <= 0) + (v[1] <= 0) + (v[2] <= 0) + (v[3] <= 0);
      if (sea === 4) { if (run < 0) run = i; continue; }
      if (run >= 0) { runs.push([run * C, j * C, (i - run) * C, C]); run = -1; }
      if (sea === 0) continue;
      const cx = [i * C, (i + 1) * C, (i + 1) * C, i * C], cy = [j * C, j * C, (j + 1) * C, (j + 1) * C], P = [];
      for (let a = 0; a < 4; a++) {
        const b = (a + 1) & 3;
        if (v[a] <= 0) P.push(cx[a], cy[a], 0);
        if ((v[a] <= 0) !== (v[b] <= 0)) { const t = v[a] / (v[a] - v[b]); P.push(cx[a] + (cx[b] - cx[a]) * t, cy[a] + (cy[b] - cy[a]) * t, 1); }
      }
      polys.push(P);
      const n = P.length / 3;
      for (let a = 0; a < n; a++) { const b = (a + 1) % n; if (P[a * 3 + 2] && P[b * 3 + 2]) segs.push(P[a * 3], P[a * 3 + 1], P[b * 3], P[b * 3 + 1]); }
    }
  }
  return { runs, polys, segs, any: runs.length + polys.length > 0 };
}
function seaPathTo(g, P) {
  g.beginPath();
  for (const r of P.runs) g.rect(r[0], r[1], r[2], r[3]);
  for (const p of P.polys) { g.moveTo(p[0], p[1]); for (let k = 3; k < p.length; k += 3) g.lineTo(p[k], p[k + 1]); g.closePath(); }
}
function segsPath(g, S, filter) {
  g.beginPath();
  for (let k = 0; k < S.length; k += 4) { if (filter && !filter(k)) continue; g.moveTo(S[k], S[k + 1]); g.lineTo(S[k + 2], S[k + 3]); }
}
const BEACH = { sand: ['#d9c48f', '#c3ac77'], snow: ['#e6ecef', '#c8d3da'], ash: ['#4a4140', '#2f2827'], rock: ['#9a978e', '#7d7a72'] };
function beachKind(x, y) { const b = biomeAt(clamp(x, 0, WORLD - 1), clamp(y, 0, WORLD - 1)); return b === 'snow' ? 'snow' : b === 'volcano' ? 'ash' : b === 'city' || b === 'military' ? 'rock' : 'sand'; }
// 바다 + 얕은 물 띠 + 파도 거품 + 해변. scratch: 반투명 층을 겹침 없이 그릴 보조 캔버스(타일 굽기에서만)
function drawCoast(g, x0, y0, x1, y1, scratch, toW) {
  if (!world.landF) return;
  const pad = SHALLOW + 60, P = coastPieces(x0 - pad, y0 - pad, x1 + pad, y1 + pad);
  if (!P.any) return;
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  // 바다 쪽
  seaPathTo(g, P); g.clip();
  g.fillStyle = SEA_COL; g.fillRect(x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2);
  // 강 하구 끝에서 강을 가로지르는 해안 조각은 빼서 강물과 바다가 그대로 이어지게
  let S = P.segs;
  if (world.river.segs.length) {
    const T = [];
    for (let k = 0; k < S.length; k += 4) { const mx = (S[k] + S[k + 2]) / 2, my = (S[k + 1] + S[k + 3]) / 2, ri = riverInfo(mx, my); if (ri.d > ri.w / 2 + 12) T.push(S[k], S[k + 1], S[k + 2], S[k + 3]); }
    S = T;
  }
  for (const [w, col] of [[SHALLOW * 2, '#266b99'], [SHALLOW * 1.35, '#2c79a6'], [SHALLOW * 0.8, '#3488b4'], [SHALLOW * 0.36, '#4a9dc3'], [26, '#7ec3d8'], [9, '#cfe9ee']]) { g.strokeStyle = col; g.lineWidth = w; segsPath(g, w > 30 ? P.segs : S); g.stroke(); }
  g.restore();
  // 땅 쪽: 해변 (바이옴에 따라 모래/눈/화산재/바위)
  g.save();
  g.beginPath(); g.rect(x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2);
  for (const r of P.runs) g.rect(r[0], r[1], r[2], r[3]);
  for (const p of P.polys) { g.moveTo(p[0], p[1]); for (let k = 3; k < p.length; k += 3) g.lineTo(p[k], p[k + 1]); g.closePath(); }
  g.clip('evenodd');
  g.lineCap = 'round'; g.lineJoin = 'round';
  const kinds = []; for (let k = 0; k < S.length; k += 4) kinds.push(beachKind((S[k] + S[k + 2]) / 2, (S[k + 1] + S[k + 3]) / 2));
  if (scratch) {
    // 모래와 풀 사이를 부드럽게 (겹침 없이 반투명)
    const sg = scratch.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, scratch.width, scratch.height); toW(sg);
    sg.lineCap = 'round'; sg.lineJoin = 'round'; sg.lineWidth = 230;
    for (const bk of ['sand', 'snow', 'ash', 'rock']) { sg.strokeStyle = BEACH[bk][0]; segsPath(sg, S, k => kinds[k >> 2] === bk); sg.stroke(); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.38; g.drawImage(scratch, 0, 0); g.restore();
  }
  for (const [w, idx] of [[150, 0], [44, 1]]) { g.lineWidth = w; for (const bk of ['sand', 'snow', 'ash', 'rock']) { g.strokeStyle = BEACH[bk][idx]; segsPath(g, S, k => kinds[k >> 2] === bk); g.stroke(); } }
  g.restore();
}

// ---------- 해안 꾸미기: 해변 바위·야자수·유목, 얕은 바다 바위, 작은 섬 보물, 등대 ----------
function genCoast() {
  if (!world.landF) return;
  for (let i = 0, n = 0; i < 5000 && n < 150; i++) {
    const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400), cd = coastDist(x, y);
    if (cd < 30 || cd > 140) continue;
    const b = biomeAt(x, y); if (b === 'city' || b === 'port' || b === 'military') continue;
    const r = RND();
    if (r < 0.45 && b !== 'snow' && b !== 'volcano') { if (circleFree(x, y, 15, 34, { allowRoad: true })) { addObstacle(makeTree(x, y, 'palm')); n++; } }
    else if (r < 0.8) { const rr = rand(16, 30); if (circleFree(x, y, rr, 20, { allowRoad: true })) { addObstacle(makeRock(x, y, rr, b === 'snow' ? 'snow' : b === 'volcano' ? 'obsidian' : b === 'desert' ? 'sand' : null)); n++; } }
    else { const hz = chance(0.5); if (rectFree(x - (hz ? 55 : 20), y - (hz ? 20 : 55), hz ? 110 : 40, hz ? 40 : 110, 20, { allowRoad: true })) { addObstacle(Object.assign(makeLogs(x - (hz ? 55 : 20), y - (hz ? 20 : 55), hz), { drift: true })); n++; } }
  }
  // 얕은 바다 바위 (배는 피해 가야 함)
  for (let i = 0, n = 0; i < 3000 && n < 40; i++) {
    const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400), cd = coastDist(x, y);
    if (cd > -50 || cd < -SHALLOW - 120 || nearBridge(x, y, 160) || world.boatSpots.some(s => dist(s.x, s.y, x, y) < 220)) continue;
    const rr = rand(20, 44); if (queryRect(x - rr - 60, y - rr - 60, x + rr + 60, y + rr + 60).length) continue;
    addObstacle(Object.assign(makeRock(x, y, rr, null), { sea: true })); n++;
  }
  // 작은 섬: 가운데 보물 상자 + 야자수. 건너가기 어려운 만큼 좋은 보상
  for (const I of world.islets) {
    let p = { x: I.x, y: I.y };
    for (let k = 0; k < 30 && coastDist(p.x, p.y) < 60; k++) p = randInCircle(I.x, I.y, I.r * 0.6);
    if (coastDist(p.x, p.y) < 50) continue;
    world.caches.push({ kind: 'treasure', x: p.x, y: p.y });
    for (let k = 0, m = 0; k < 40 && m < 4; k++) { const q = randInCircle(I.x, I.y, I.r); if (dist(q.x, q.y, p.x, p.y) > 90 && coastDist(q.x, q.y) > 30 && circleFree(q.x, q.y, 15, 30, { allowRoad: true })) { addObstacle(makeTree(q.x, q.y, 'palm')); m++; } }
    for (let k = 0, m = 0; k < 20 && m < 2; k++) { const q = randInCircle(I.x, I.y, I.r * 0.8); if (coastDist(q.x, q.y) > 40 && dist(q.x, q.y, p.x, p.y) > 80 && circleFree(q.x, q.y, 23, 20, { allowRoad: true })) { addObstacle(makeCrate(q.x - 23, q.y - 23, true)); m++; } }
  }
  // 등대: 바다로 튀어나온 곶, 다른 감시탑과 멀리
  for (let i = 0, n = 0; i < 2500 && n < 2; i++) {
    const x = rand(600, WORLD - 600), y = rand(600, WORLD - 600), cd = coastDist(x, y);
    if (cd < 150 || cd > 260 || !onMainland(x, y)) continue;
    const nm = coastNormal(x, y); let sea = 0;
    for (let a = -1; a <= 1; a += 0.5) if (seaAt(x + Math.cos(Math.atan2(nm.y, nm.x) + a) * 700, y + Math.sin(Math.atan2(nm.y, nm.x) + a) * 700)) sea++;
    if (sea < 5 || world.towers.some(t => dist(t.x, t.y, x, y) < 1800)) continue;
    const t = addTower(x, y); if (t) { t.light = true; n++; }
  }
}

// ---------- 강 하구 (v6.1) ----------
// 강이 바다와 만나는 곳을 깔때기 모양으로 파서 해안선이 강을 따라 안쪽으로 들어오게 하고,
// 바다 위의 강 구간은 없앰 (해변이 강을 가로막지 않도록)
function carveEstuaries() {
  const R = world.river; if (!world.landF || !R.pts.length) return;
  const F = world.landF, M = ISLE_M, C = ISLE_CELL, P = R.pts, LEN = 520;
  const carve = (x, y, r) => {
    const i0 = Math.max(0, Math.floor((x - r) / C)), i1 = Math.min(M - 1, Math.ceil((x + r) / C)), j0 = Math.max(0, Math.floor((y - r) / C)), j1 = Math.min(M - 1, Math.ceil((y + r) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * C - x, j * C - y); if (d < r) { const k = j * M + i; F[k] = Math.min(F[k], -0.04 - 0.1 * (1 - d / r)); } }
  };
  const land = P.map(p => coastDist(p.x, p.y) > 0);
  for (let i = 1; i < P.length; i++) {
    if (land[i] === land[i - 1]) continue;
    const dir = land[i] ? 1 : -1;          // 땅 쪽으로 걸어 들어감
    let L = 0, k = land[i] ? i - 1 : i;
    while (k >= 0 && k < P.length && L < LEN) {
      const a = P[k], b = P[k + dir]; if (!b) break;
      const seg = dist(a.x, a.y, b.x, b.y);
      for (let s = 0; s < seg && L < LEN; s += 20, L += 20) {
        const t = s / seg, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), w = lerp(a.w, b.w, t), u = L / LEN;
        carve(x, y, w * (0.5 - 0.1 * u) + 170 * (1 - u) ** 1.6);
      }
      k += dir;
    }
  }
  coastDistanceField();
  // 바다 속 강 구간 제거
  R.segs = R.segs.filter(s => coastDist(s.a.x, s.a.y) > -90 || coastDist(s.b.x, s.b.y) > -90);
}
