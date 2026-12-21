// ================= 월드: 생성 / 지형 / 충돌 =================
let world = null;
let grid = [];
let qStamp = 1;
let OID = 1;
const BG_CELL = 50;                                   // 바이옴 격자 칸
const TILE_SPAN = Math.ceil(WORLD / 512) * 512;
const BG_N = Math.ceil(TILE_SPAN / BG_CELL);

function newWorldState() {
  world = {
    obstacles: [], bushes: [], fields: [], buildings: [], regions: [], roads: [], roadSegs: [], roadGrid: new Map(),
    river: null, lakes: [], bridges: [], ledges: [], pads: [], ramps: [], towers: [], silos: [], uplinks: [], fallen: [], overheads: [], decor: [], footprints: [], vehSpots: [],
    mapCanvas: null, macro: null, regionIdx: null, bw: null, masks: null, seed: randi(1, 999999),
    special: 'normal', ring: null, lava: [], volcano: null, genAttempts: 1,
    landF: null, coastD: null, landCompA: null, isle: null, islets: [], boatSpots: [], caches: [],
  };
  grid = new Array(GRID_N * GRID_N);
  for (let i = 0; i < grid.length; i++) grid[i] = [];
  OID = 1;
  nav.ready = false;
}

// ---------- 공간 격자 ----------
function cellRange(x0, y0, x1, y1) {
  return [clamp(Math.floor(x0 / CELL), 0, GRID_N - 1), clamp(Math.floor(y0 / CELL), 0, GRID_N - 1),
          clamp(Math.floor(x1 / CELL), 0, GRID_N - 1), clamp(Math.floor(y1 / CELL), 0, GRID_N - 1)];
}
function obsBox(o) { return o.shape === 'circle' ? [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r] : [o.x, o.y, o.x + o.w, o.y + o.h]; }
function gridInsert(o) {
  const b = obsBox(o), c = cellRange(b[0], b[1], b[2], b[3]);
  for (let j = c[1]; j <= c[3]; j++) for (let i = c[0]; i <= c[2]; i++) grid[j * GRID_N + i].push(o);
}
function gridRemove(o) {
  const b = obsBox(o), c = cellRange(b[0], b[1], b[2], b[3]);
  for (let j = c[1]; j <= c[3]; j++) for (let i = c[0]; i <= c[2]; i++) {
    const arr = grid[j * GRID_N + i], k = arr.indexOf(o);
    if (k >= 0) arr.splice(k, 1);
  }
}
function queryRect(x0, y0, x1, y1) {
  const out = [], st = ++qStamp, c = cellRange(x0, y0, x1, y1);
  for (let j = c[1]; j <= c[3]; j++) for (let i = c[0]; i <= c[2]; i++) {
    const arr = grid[j * GRID_N + i];
    for (let k = 0; k < arr.length; k++) { const o = arr[k]; if (o._q !== st) { o._q = st; out.push(o); } }
  }
  return out;
}
function addObstacle(o) {
  o.id = OID++; o.dead = false;
  if (o.hp !== undefined) o.maxHp = o.hp;
  if (o.height === undefined) o.height = 50;
  world.obstacles.push(o); gridInsert(o); navObstacleChanged(o);
  return o;
}
function removeObstacle(o) { if (o.dead) return; o.dead = true; gridRemove(o); navObstacleChanged(o); if (typeof REC !== 'undefined' && REC.on) recEventObs(o.id, 0, 0); }

// ---------- 장애물 생성자 ----------
function makeCrate(x, y, mil) { return { type: 'crate', shape: 'rect', x, y, w: 46, h: 46, hp: mil ? 90 : 60, destructible: true, height: 46, mil: !!mil }; }
function makeBarrel(x, y) { return { type: 'barrel', shape: 'circle', x, y, r: 20, hp: 35, destructible: true, height: 40 }; }
function makeRock(x, y, r, tint) {
  const n = randi(8, 11), verts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.15, 0.15), rr = r * rand(0.9, 1.1); verts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
  return { type: 'rock', shape: 'circle', x, y, r, verts, shade: rand(-14, 14), tint: tint || null, height: Math.min(80, r * 1.1) };
}
function makeTree(x, y, kind) {
  kind = kind || 'oak';
  return { type: 'tree', shape: 'circle', x, y, r: rand(13, 17), canopy: kind === 'oak' ? rand(58, 88) : kind === 'palm' ? rand(46, 60) : rand(50, 70), kind, variant: randi(0, 2), rot: rand(0, TAU), height: 70 };
}
function makeWall(x, y, w, h, style) {
  style = style || 'concrete';
  const S = { concrete: ['#8b9097', 45, false], mwall: ['#7d8278', 72, false], fence: ['#6f7883', 60, true], wood: ['#8a6a46', 34, false], sandbag: ['#a8956a', 30, false] }[style];
  return { type: 'wall', shape: 'rect', x, y, w, h, color: S[0], style, height: S[1], metal: S[2] };
}
function makeCar(x, y, horiz, color) { return { type: 'car', shape: 'rect', x, y, w: horiz ? 84 : 40, h: horiz ? 40 : 84, horiz, color: color || pick(['#b33a3a', '#3a6fb3', '#d9d9d9', '#2e2e2e', '#7a8a3a', '#c9a227']), metal: true, height: 38, hp: 260, destructible: true }; }
// 가로등은 길가에만: 교차하는 도로 한가운데(차선 위)에는 세우지 않음
function lampOffRoad(x, y) { const r = roadInfo(x, y); return !(r.d < r.w / 2 - 6); }
function makeLamp(x, y) { return { type: 'lamp', shape: 'circle', x, y, r: 7, metal: true, height: 150, hp: 140, destructible: true }; }
function makeSilo(x, y) { return { type: 'silo', shape: 'circle', x, y, r: 48, metal: true, height: 210 }; }
function makeHay(x, y) { return { type: 'hay', shape: 'circle', x, y, r: 26, hp: 70, destructible: true, height: 40, rot: rand(0, TAU) }; }
function makeCactus(x, y) { return { type: 'cactus', shape: 'circle', x, y, r: 12, hp: 40, destructible: true, height: 56, rot: rand(0, TAU) }; }
function makeSnowman(x, y) { return { type: 'snowman', shape: 'circle', x, y, r: 20, hp: 30, destructible: true, height: 50, rot: rand(-0.4, 0.4) }; }
function makeDumpster(x, y, horiz) { return { type: 'dumpster', shape: 'rect', x, y, w: horiz ? 64 : 34, h: horiz ? 34 : 64, metal: true, height: 44, hp: 320, destructible: true, color: pick(['#2f6b3a', '#2d4f7a', '#6b4a2d']) }; }
function makePump(x, y) { return { type: 'pump', shape: 'rect', x, y, w: 30, h: 40, hp: 60, destructible: true, height: 52 }; }
function makeLogs(x, y, horiz) { return { type: 'logs', shape: 'rect', x, y, w: horiz ? 110 : 40, h: horiz ? 40 : 110, horiz, hp: 150, destructible: true, height: 36 }; }
function makeCBlock(x, y, horiz, color) { return { type: 'cblock', shape: 'rect', x, y, w: horiz ? 260 : 96, h: horiz ? 96 : 260, horiz, metal: true, height: 140, color: color || pick(['#c0392b', '#2e86c1', '#d68910', '#1e8449', '#7d3c98', '#5d6d7e']) }; }
function makeFurn(kind, x, y, w, h, b) {
  const metal = ['fridge', 'cooler', 'locker', 'core', 'stove', 'bench'].includes(kind);
  const H = { counter: 40, fridge: 70, shelf: 56, locker: 72, core: b ? b.height : 120, stove: 40, cooler: 64, bench: 36, hay: 40 }[kind] || 45;
  return { type: 'furn', kind, shape: 'rect', x, y, w, h, metal, height: H, destructible: kind !== 'core', hp: metal ? 220 : 90, building: b };
}
function makeBarricade(x, y, horiz) { return { type: 'barricade', shape: 'rect', x, y, w: horiz ? 92 : 18, h: horiz ? 18 : 92, hp: 220, destructible: true, metal: true, height: 70, temp: true }; }
function makeLeg(x, y, r, h) { return { type: 'leg', shape: 'circle', x, y, r, metal: true, height: h }; }

// ---------- 기하 ----------
function pushCircleRect(p, r, o) {
  const cx = clamp(p.x, o.x, o.x + o.w), cy = clamp(p.y, o.y, o.y + o.h);
  const dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return false;
  if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.y += dy * k; }
  else {
    const l = p.x - o.x, rt = o.x + o.w - p.x, t = p.y - o.y, b = o.y + o.h - p.y, m = Math.min(l, rt, t, b);
    if (m === l) p.x = o.x - r; else if (m === rt) p.x = o.x + o.w + r; else if (m === t) p.y = o.y - r; else p.y = o.y + o.h + r;
  }
  return true;
}
function pushCircleCircle(p, r, o) {
  const dx = p.x - o.x, dy = p.y - o.y, rr = r + o.r, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return false;
  if (d2 < 1e-9) { p.x += rr; return true; }
  const d = Math.sqrt(d2), k = (rr - d) / d; p.x += dx * k; p.y += dy * k;
  return true;
}
function resolveCircle(p, r, minH, skip) {
  for (let it = 0; it < 6; it++) {
    let moved = false;
    const list = queryRect(p.x - r - 1, p.y - r - 1, p.x + r + 1, p.y + r + 1);
    for (let i = 0; i < list.length; i++) {
      const o = list[i]; if (o.dead || (minH && o.height < minH) || (skip && skip(o))) continue;
      if (o.shape === 'rect' ? pushCircleRect(p, r, o) : pushCircleCircle(p, r, o)) moved = true;
    }
    p.x = clamp(p.x, r, WORLD - r); p.y = clamp(p.y, r, WORLD - r);
    if (!moved) break;
  }
}
function pushCircleOBB(p, r, cx, cy, ang, hl, hw) {
  const c = Math.cos(ang), s = Math.sin(ang), dx = p.x - cx, dy = p.y - cy;
  const lx = dx * c + dy * s, ly = -dx * s + dy * c;
  const qx = clamp(lx, -hl, hl), qy = clamp(ly, -hw, hw);
  const ex = lx - qx, ey = ly - qy, d2 = ex * ex + ey * ey;
  if (d2 >= r * r) return null;
  let nx, ny, pen;
  if (d2 > 1e-9) { const d = Math.sqrt(d2); nx = ex / d; ny = ey / d; pen = r - d; }
  else {
    const px = hl - Math.abs(lx), py = hw - Math.abs(ly);
    if (px < py) { nx = lx >= 0 ? 1 : -1; ny = 0; pen = px + r; } else { nx = 0; ny = ly >= 0 ? 1 : -1; pen = py + r; }
  }
  const wx = nx * c - ny * s, wy = nx * s + ny * c;
  p.x += wx * pen; p.y += wy * pen;
  return { nx: wx, ny: wy, pen };
}
function rayAABB(x1, y1, dx, dy, ox, oy, ow, oh) {
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-9) { if (x1 < ox || x1 > ox + ow) return Infinity; }
  else {
    let t1 = (ox - x1) / dx, t2 = (ox + ow - x1) / dx;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dy) < 1e-9) { if (y1 < oy || y1 > oy + oh) return Infinity; }
  else {
    let t1 = (oy - y1) / dy, t2 = (oy + oh - y1) / dy;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  return tmin;
}
function rayCircle(x1, y1, dx, dy, cx, cy, r) {
  const fx = x1 - cx, fy = y1 - cy, c = fx * fx + fy * fy - r * r;
  if (c <= 0) return 0;
  const a = dx * dx + dy * dy; if (a < 1e-12) return Infinity;
  const b = 2 * (fx * dx + fy * dy), disc = b * b - 4 * a * c;
  if (disc < 0) return Infinity;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return (t >= 0 && t <= 1) ? t : Infinity;
}
function rayOBB(x1, y1, dx, dy, cx, cy, ang, hl, hw) {
  const c = Math.cos(ang), s = Math.sin(ang), ox = x1 - cx, oy = y1 - cy;
  return rayAABB(ox * c + oy * s, -ox * s + oy * c, dx * c + dy * s, -dx * s + dy * c, -hl, -hw, hl * 2, hw * 2);
}
function raycast(x1, y1, x2, y2, filter) {
  const dx = x2 - x1, dy = y2 - y1;
  const list = queryRect(Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2));
  let best = Infinity, bo = null;
  for (let i = 0; i < list.length; i++) {
    const o = list[i]; if (o.dead || o.open || (filter && !filter(o))) continue;   // open: 깨진 창문 (총알·시야 통과)
    const t = o.shape === 'rect' ? rayAABB(x1, y1, dx, dy, o.x, o.y, o.w, o.h) : rayCircle(x1, y1, dx, dy, o.x, o.y, o.r);
    if (t < best) { best = t; bo = o; }
  }
  return bo ? { t: best, o: bo } : null;
}
function segCircle(x1, y1, x2, y2, cx, cy, r) { return rayCircle(x1, y1, x2 - x1, y2 - y1, cx, cy, r) <= 1; }
const solidWallFilter = o => o.type === 'wall' || o.type === 'rock' || o.type === 'airdrop' || o.type === 'cblock' || o.type === 'silo' || (o.type === 'furn' && o.kind === 'core');
const tallFilter = o => o.height >= 80;
// 공중의 투척물을 막는 것: 낮은 엄폐물(상자·통·바리케이드·모래주머니·가구 등, 높이 72 이하)은 넘어가고 벽·나무·큰 바위·건물은 막음
const throwBlockFilter = o => o.height > 72 || o.type === 'tree' || (o.type === 'wall' && o.style !== 'sandbag') || o.type === 'car';
const THROW_CLEAR_Z = 14;
const seeThrough = o => o.type !== 'window';   // 유리창은 시야를 막지 않음
function hasLOS(x1, y1, x2, y2, smoke = true, high = false) {
  if (raycast(x1, y1, x2, y2, high ? tallFilter : seeThrough)) return false;
  if (smoke) for (const s of smokes) if (s.r > 30 && segCircle(x1, y1, x2, y2, s.x, s.y, s.r * 0.78)) return false;
  return true;
}

// ---------- 노이즈 ----------
function vhash(i, j, s) { let h = (i * 374761393 + j * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = vhash(i, j, s), b = vhash(i + 1, j, s), c = vhash(i, j + 1, s), d = vhash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function warp(x, y) {
  const k = 0.0011, s = world.seed;
  return [x + (vnoise(x * k, y * k, s) - 0.5) * 1100 + (vnoise(x * k * 3.1, y * k * 3.1, s + 7) - 0.5) * 320,
          y + (vnoise(x * k, y * k, s + 3) - 0.5) * 1100 + (vnoise(x * k * 3.1, y * k * 3.1, s + 11) - 0.5) * 320];
}

// ---------- 지역(바이옴) ----------
function computeBiomes() {
  const N = BG_N, R = world.regions, w = new Float32Array(R.length);
  world.regionIdx = new Uint8Array(N * N);
  world.bw = BIOME_KEYS.map(() => new Float32Array(N * N));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const p = warp((i + 0.5) * BG_CELL, (j + 0.5) * BG_CELL);
    let dmin = Infinity, best = 0;
    for (let r = 0; r < R.length; r++) { const d = dist(p[0], p[1], R[r].cx, R[r].cy) * R[r].scale; w[r] = d; if (d < dmin) { dmin = d; best = r; } }
    let sum = 0;
    for (let r = 0; r < R.length; r++) { w[r] = Math.exp(-(w[r] - dmin) / 110); sum += w[r]; }
    const k = j * N + i;
    world.regionIdx[k] = best;
    for (let r = 0; r < R.length; r++) world.bw[R[r].bi][k] += w[r] / sum;
  }
}
function regionAt(x, y) {
  const i = clamp(Math.floor(x / BG_CELL), 0, BG_N - 1), j = clamp(Math.floor(y / BG_CELL), 0, BG_N - 1);
  return world.regions[world.regionIdx[j * BG_N + i]];
}
function biomeAt(x, y) { return regionAt(x, y).biome; }

// ---------- 강 / 호수 ----------
// 강: 섬 안쪽 호수(수원)에서 굽이쳐 바다로. 절반은 호수를 지나 반대편 바다까지 이어짐. 하류로 갈수록 넓어짐
// 호수 섬은 도심을 둘러싼 호수에서 바다로 흘러나가는 강 하나. 군도는 섬이 작아 강 없음
function riverSegs(pts) {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], m = Math.max(a.w, b.w) / 2 + 80;
    segs.push({ a, b, x0: Math.min(a.x, b.x) - m, y0: Math.min(a.y, b.y) - m, x1: Math.max(a.x, b.x) + m, y1: Math.max(a.y, b.y) + m });
  }
  return segs;
}
function genRiver() {
  const none = { pts: [], segs: [] };
  if (world.special === 'archi') return none;
  const city = world.regions.find(r => r.biome === 'city'), hard = world.regions.filter(r => r.biome === 'military' || r.biome === 'volcano');
  const RG = world.ring;
  // 큰 섬마다 차례로 시도 (쌍둥이 섬은 섬이 작아 조건을 조금씩 풀어 줌)
  const cores = world.special === 'twin' ? world.isle.cores : [world.isle.cores[0]];
  for (let ci = 0; ci < cores.length * 2; ci++) {
    const r = riverOn(cores[ci % cores.length], (ci % cores.length) + 1, ci >= cores.length ? 0.7 : 1, city, hard, RG);
    if (r) return r;
  }
  return none;
}
function riverOn(main, comp, rx, city, hard, RG) {
  const coastPts = [];
  for (let k = 0; k < 160; k++) {
    const a = k / 160 * TAU;
    for (let d = 300; d < 6500; d += 60) { const x = main.x + Math.cos(a) * d, y = main.y + Math.sin(a) * d; if (seaAt(x, y)) { if (landComp(x - Math.cos(a) * 80, y - Math.sin(a) * 80) === comp) coastPts.push({ x, y, a }); break; } }
  }
  if (coastPts.length < 8) return null;
  // 굽이치는 물길: 직선에 두 겹 사인 곡선을 얹고 양 끝은 덜 휘게
  const meander = (A, B, w0, w1) => {
    const L = dist(A.x, A.y, B.x, B.y), n = Math.max(2, Math.ceil(L / 110)), nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L;
    const a1 = rand(160, 300) * (chance(0.5) ? 1 : -1), f1 = rand(1.2, 2.2), ph1 = rand(0, TAU), a2 = rand(50, 110), f2 = rand(3.5, 5.5), ph2 = rand(0, TAU);
    const out = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, env = Math.sin(t * Math.PI) ** 0.8, off = (Math.sin(t * TAU * f1 / 2 + ph1) * a1 + Math.sin(t * TAU * f2 / 2 + ph2) * a2) * env;
      out.push({ x: lerp(A.x, B.x, t) + nx * off, y: lerp(A.y, B.y, t) + ny * off, w: lerp(w0, w1, t ** 1.3) });
    }
    return out;
  };
  const okPath = (P, skipA, skipB) => P.every((q, k) => {
    if (k < skipA || k > P.length - 1 - skipB) return true;
    if (coastDist(q.x, q.y) < 160 || landComp(q.x, q.y) !== comp) return false;
    if (city && dist(q.x, q.y, city.cx, city.cy) < (city.grid ? 1300 : 1250)) return false;
    return !hard.some(r => dist(q.x, q.y, r.cx, r.cy) < 820);
  });
  const outward = (C, ext) => { const n = coastNormal(C.x, C.y); return { x: C.x + n.x * ext, y: C.y + n.y * ext }; };
  for (let t = 0; t < 60; t++) {
    let src, lakeR = rand(340, 440);
    if (RG) { const a = rand(0, TAU); src = { x: RG.x + Math.cos(a) * (RG.r1 - 60), y: RG.y + Math.sin(a) * (RG.r1 - 60) }; }
    else {
      const a = rand(0, TAU), d = rand(0, main.d * 0.55); src = { x: main.x + Math.cos(a) * d, y: main.y + Math.sin(a) * d };
      if (coastDist(src.x, src.y) < lakeR + 900 * rx || (city && dist(src.x, src.y, city.cx, city.cy) < 1700) || hard.some(r => dist(src.x, src.y, r.cx, r.cy) < 1200)) continue;
    }
    const far = coastPts.filter(c => { const d = dist(c.x, c.y, src.x, src.y); return d > 1800 * rx && d < 5200 && (!RG || Math.abs(Math.atan2(c.y - RG.y, c.x - RG.x) - Math.atan2(src.y - RG.y, src.x - RG.x) + TAU * 3) % TAU < 0.5); });
    if (!far.length) continue;
    const m1 = pick(far), down = meander(src, outward(m1, 420), 72, 160);
    if (!okPath(down, RG ? 2 : 4, 6)) continue;
    let pts = down;
    if (!RG && chance(0.55)) {   // 호수를 지나 반대편 바다까지
      const opp = coastPts.filter(c => { const d = dist(c.x, c.y, src.x, src.y); return d > 1800 * rx && d < 5200 && dist(c.x, c.y, m1.x, m1.y) > d * 1.4; });
      if (opp.length) { const up = meander(src, outward(pick(opp), 420), 72, 150); if (okPath(up, 4, 6)) pts = up.reverse().concat(down.slice(1)); }
    }
    if (!RG) world.lakes.push({ x: src.x, y: src.y, R: lakeR, p1: rand(0, TAU), p2: rand(0, TAU), frozen: false, river: true });
    return { pts, segs: riverSegs(pts) };
  }
  return null;
}
function riverInfo(x, y) {
  let best = 1e9, bw = 0;
  const segs = world.river.segs;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (x < s.x0 || x > s.x1 || y < s.y0 || y > s.y1) continue;
    const ax = s.a.x, ay = s.a.y, dx = s.b.x - ax, dy = s.b.y - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < best) { best = d; bw = lerp(s.a.w, s.b.w, t); }
  }
  return { d: best, w: bw };
}
function lakeRad(l, a) { return l.R * (1 + 0.14 * Math.sin(3 * a + l.p1) + 0.08 * Math.sin(5 * a + l.p2)); }
function inLake(l, x, y) { const d = dist(x, y, l.x, l.y); return d < l.R * 1.25 && d < lakeRad(l, Math.atan2(y - l.y, x - l.x)); }
function nearLake(x, y, pad) {
  for (const l of world.lakes) if (dist(x, y, l.x, l.y) < l.R * 1.25 + pad) return true;
  for (const l of world.lava) if (dist(x, y, l.x, l.y) < l.R * 1.25 + pad + 20) return true;
  const R = world.ring;
  if (R) { const d = dist(x, y, R.x, R.y); if (d > R.r0 - pad - 30 && d < R.r1 + pad + 30) return true; }
  return false;
}
function inRing(x, y) { const R = world.ring; if (!R) return false; const d = dist(x, y, R.x, R.y); return d > R.r0 && d < R.r1; }
function inLava(x, y) { for (const l of world.lava) if (inLake(l, x, y)) return l; return null; }
function onBridge(x, y) {
  for (const br of world.bridges) {
    const c = Math.cos(br.angle), s = Math.sin(br.angle), dx = x - br.x, dy = y - br.y;
    if (Math.abs(dx * c + dy * s) < br.len / 2 && Math.abs(-dx * s + dy * c) < br.wid / 2) return true;
  }
  return false;
}
function inWater(x, y) {
  if (world.landF && landVal(x, y) < 0) return !onBridge(x, y);
  const ri = riverInfo(x, y);
  if (ri.d < ri.w / 2 - 6 && !onBridge(x, y)) return true;
  for (const l of world.lakes) if (!l.frozen && inLake(l, x, y)) return !onBridge(x, y);   // 호수 위 다리는 땅 (v6.8)
  if (world.ring && inRing(x, y) && !onBridge(x, y)) return true;
  return false;
}
function onIce(x, y) { for (const l of world.lakes) if (l.frozen && inLake(l, x, y)) return true; return false; }
function genLakes() {
  for (const R of world.regions) {
    if (R.biome !== 'snow' && !(R.biome === 'forest' && chance(0.6))) continue;
    for (let t = 0; t < 80; t++) {
      const p = randInCircle(R.cx, R.cy, 1100), Rr = rand(320, 460);
      if (p.x < 700 || p.y < 700 || p.x > WORLD - 700 || p.y > WORLD - 700 || coastDist(p.x, p.y) < Rr * 1.35 + 300) continue;
      // 강·도로와는 선분 거리로 정확히 잼 (점 몇 개만 보면 짧은 길이 사이로 빠져 호수를 가로지름)
      if (world.river.segs.some(s => segPtDist(p.x, p.y, s.a, s.b) < Rr * 1.3 + (s.a.w + s.b.w) / 4 + 200)) continue;
      if (world.lakes.some(l => dist(l.x, l.y, p.x, p.y) < (l.R + Rr) * 1.4 + 300)) continue;
      if (world.roadSegs.some(s => segPtDist(p.x, p.y, s.a, s.b) < Rr * 1.32 + s.w / 2 + 70)) continue;
      world.lakes.push({ x: p.x, y: p.y, R: Rr, p1: rand(0, TAU), p2: rand(0, TAU), frozen: R.biome === 'snow' });
      break;
    }
  }
}

// ---------- 도로 ----------
function addRoad(pts, w, kind) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const p of pts) { a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); }
  const road = { pts, w, kind, bb: [a - w, b - w, c + w, d + w] };
  world.roads.push(road);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], pad = w / 2 + 30;
    const s = { a, b, w, road, x0: Math.min(a.x, b.x) - pad, y0: Math.min(a.y, b.y) - pad, x1: Math.max(a.x, b.x) + pad, y1: Math.max(a.y, b.y) + pad };
    world.roadSegs.push(s);
    for (let gx = Math.floor(s.x0 / 500); gx <= Math.floor(s.x1 / 500); gx++) for (let gy = Math.floor(s.y0 / 500); gy <= Math.floor(s.y1 / 500); gy++) {
      const k = gx * 1000 + gy; let arr = world.roadGrid.get(k); if (!arr) world.roadGrid.set(k, arr = []); arr.push(s);
    }
  }
}
function roadInfo(x, y) {
  let best = 1e9, bw = 0;
  const arr = world.roadGrid.get(Math.floor(x / 500) * 1000 + Math.floor(y / 500));
  if (!arr) return { d: best, w: bw };
  for (const s of arr) {
    if (x < s.x0 || x > s.x1 || y < s.y0 || y > s.y1) continue;
    const ax = s.a.x, ay = s.a.y, dx = s.b.x - ax, dy = s.b.y - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < best) { best = d; bw = s.w; }
  }
  return { d: best, w: bw };
}
function onRoad(x, y) { const r = roadInfo(x, y); return r.d < r.w / 2; }
function segIntersect(a, b, c, d) {
  const r1x = b.x - a.x, r1y = b.y - a.y, r2x = d.x - c.x, r2y = d.y - c.y, den = r1x * r2y - r1y * r2x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * r2y - (c.y - a.y) * r2x) / den, u = ((c.x - a.x) * r1y - (c.y - a.y) * r1x) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: a.x + r1x * t, y: a.y + r1y * t, t, u };
}
function segPtDist(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, t = L2 ? clamp(((x - a.x) * dx + (y - a.y) * dy) / L2, 0, 1) : 0;
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
}
// 도로가 다리 없이 물(강·호수·고리 호수)을 지나는 구간을 찾아 실제 젖은 길이만큼 다리를 놓음
// (굽은 도로나 비스듬히 건너는 곳은 한 각도로 계산한 다리가 짧게 나옴)
function patchRoadBridges() {
  // 여러 번 돌림: 굽은 도로·꺾인 모서리는 첫 토막으로 다 못 덮일 수 있음 (v6.8: 도로 가장자리까지 확인)
  for (let pass = 0; pass < 4; pass++) if (!patchRoadBridgesOnce()) break;
}
function patchRoadBridgesOnce() {
  const wet0 = (x, y) => { if (onBridge(x, y)) return false; if (seaAt(x, y)) return true;   // 바다: 해협 다리 사이로 꺾인 도로 틈 (v6.7.2)
    if (inRing(x, y) || world.lakes.some(l => !l.frozen && inLake(l, x, y))) return true; const ri = riverInfo(x, y); return ri.d < ri.w / 2 - 6; };
  let added = false;
  for (const R of world.roads) {
    // 20px 간격으로 다시 찍어 봄 (시내 도로는 점이 두 개뿐이라 점만 보면 놓침). 가운데와 양쪽 가장자리(폭의 1/3)를 같이 봄
    const Q = [];
    for (let k = 0; k < R.pts.length - 1; k++) {
      const a = R.pts[k], b = R.pts[k + 1], n = Math.max(1, Math.ceil(dist(a.x, a.y, b.x, b.y) / 20)), an = Math.atan2(b.y - a.y, b.x - a.x);
      for (let m = 0; m < n; m++) Q.push({ x: lerp(a.x, b.x, m / n), y: lerp(a.y, b.y, m / n), nx: -Math.sin(an), ny: Math.cos(an) });
    }
    { const L = R.pts[R.pts.length - 1], P = Q[Q.length - 1] || { nx: 0, ny: 1 }; Q.push({ x: L.x, y: L.y, nx: P.nx, ny: P.ny }); }
    const off = R.w * 0.34;
    const wet = q => wet0(q.x, q.y) || wet0(q.x + q.nx * off, q.y + q.ny * off) || wet0(q.x - q.nx * off, q.y - q.ny * off);
    let i = 0;
    while (i < Q.length) {
      if (!wet(Q[i])) { i++; continue; }
      let j = i; while (j + 1 < Q.length && (wet(Q[j + 1]) || onBridge(Q[j + 1].x, Q[j + 1].y))) j++;
      const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, j + 1)], len = dist(a.x, a.y, b.x, b.y) + 140;
      let sea = false; for (let q = i; q <= j && !sea; q++) sea = seaAt(Q[q].x, Q[q].y);
      if (len < (sea ? 1300 : 1800)) {
        added = true;
        // 굽은 도로는 직선 다리 하나로 다 못 덮으므로 120px 남짓한 토막으로 나눠 깖
        const k0 = Math.max(0, i - 1), k1 = Math.min(Q.length - 1, j + 1);
        for (let k = k0; k < k1; k += 6) {
          const p = Q[k], q = Q[Math.min(k1, k + 6)];
          const ln = dist(p.x, p.y, q.x, q.y);
          world.bridges.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, angle: ln > 1 ? Math.atan2(q.y - p.y, q.x - p.x) : Math.atan2(-p.nx, p.ny), len: ln + 70, wid: R.w * 0.92 + 10, road: R.kind !== 'dirt', sea });
        }
      }
      i = j + 1;
    }
  }
  return added;
}
function genBridges() {
  const rs = world.river.segs;
  for (const s of world.roadSegs) for (const q of rs) {
    const p = segIntersect(s.a, s.b, q.a, q.b); if (!p) continue;
    if (world.bridges.some(b => dist(b.x, b.y, p.x, p.y) < 260)) continue;
    const ra = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x), qa = Math.atan2(q.b.y - q.a.y, q.b.x - q.a.x);
    const sn = Math.max(0.45, Math.abs(Math.sin(ra - qa))), w = lerp(q.a.w, q.b.w, p.u);
    world.bridges.push({ x: p.x, y: p.y, angle: ra, len: (w + 150) / sn, wid: s.w * 0.92 + 10, road: s.road.kind !== 'dirt' });
  }
  const RG = world.ring;
  if (RG) {
    const rm = (RG.r0 + RG.r1) / 2;
    for (const s of world.roadSegs) {
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, fx = s.a.x - RG.x, fy = s.a.y - RG.y;
      const A2 = dx * dx + dy * dy, B2 = 2 * (fx * dx + fy * dy), C2 = fx * fx + fy * fy - rm * rm, disc = B2 * B2 - 4 * A2 * C2;
      if (disc < 0 || A2 < 1e-6) continue;
      for (const sg of [-1, 1]) {
        const t = (-B2 + sg * Math.sqrt(disc)) / (2 * A2); if (t < 0 || t > 1) continue;
        const x = s.a.x + dx * t, y = s.a.y + dy * t;
        if (world.bridges.some(b => dist(b.x, b.y, x, y) < 260)) continue;
        const ra = Math.atan2(dy, dx), cs = Math.max(0.5, Math.abs(Math.cos(ra - Math.atan2(y - RG.y, x - RG.x))));
        world.bridges.push({ x, y, angle: ra, len: (RG.r1 - RG.r0 + 170) / cs, wid: s.w * 0.92 + 10, road: true });
      }
    }
    for (let k = 0, made = 0; k < 40 && made < 3; k++) {
      const a = rand(0, TAU), x = RG.x + Math.cos(a) * rm, y = RG.y + Math.sin(a) * rm;
      if (world.bridges.some(b => dist(b.x, b.y, x, y) < 1100)) continue;
      world.bridges.push({ x, y, angle: a, len: RG.r1 - RG.r0 + 150, wid: 84 }); made++;
    }
  }
  // 섬과 섬 사이 해협을 건너는 도로 → 바다 위 다리 (군도)
  for (const R of world.roads) {
    const P = R.pts; let i = 0;
    while (i < P.length) {
      if (coastDist(P[i].x, P[i].y) > 30) { i++; continue; }
      let j = i; while (j + 1 < P.length && coastDist(P[j + 1].x, P[j + 1].y) <= 30) j++;
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, j + 1)], len = dist(a.x, a.y, b.x, b.y) + 120;
      world.bridges.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, angle: Math.atan2(b.y - a.y, b.x - a.x), len, wid: R.w * 0.92 + 10, road: R.kind !== 'dirt', sea: true });
      i = j + 1;
    }
  }
  const pts = world.river.pts;
  for (let k = 0, made = 0; k < 60 && made < 3 && pts.length > 4; k++) {
    const i = randi(2, pts.length - 3), p = pts[i];
    if (p.x < 500 || p.y < 500 || p.x > WORLD - 500 || p.y > WORLD - 500 || coastDist(p.x, p.y) < p.w + 200 || world.lakes.some(l => dist(l.x, l.y, p.x, p.y) < l.R * 1.5 + 80)) continue;
    if (world.bridges.some(b => dist(b.x, b.y, p.x, p.y) < 1200)) continue;
    const a = pts[i - 1], b = pts[i + 1];
    world.bridges.push({ x: p.x, y: p.y, angle: Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2, len: p.w + 130, wid: 84 });
    made++;
  }
}
function nearBridge(x, y, pad) {
  for (const br of world.bridges) {
    const c = Math.cos(br.angle), s = Math.sin(br.angle);
    const ax = br.x - c * br.len / 2, ay = br.y - s * br.len / 2, bx = br.x + c * br.len / 2, by = br.y + s * br.len / 2;
    const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    if (dist(x, y, ax + dx * t, ay + dy * t) < br.wid / 2 + pad) return true;
  }
  return false;
}

// ---------- 배치 검사 ----------
function terrainFree(x, y, pad) {
  if (world.landF && coastDist(x, y) < pad + 30) return false;
  const ri = riverInfo(x, y); if (ri.d < ri.w / 2 + pad) return false;
  const rd = roadInfo(x, y); if (rd.d < rd.w / 2 + pad) return false;
  if (nearLake(x, y, pad)) return false;
  return true;
}
function circleFree(x, y, r, pad, opt) {
  if (x < r + 80 || y < r + 80 || x > WORLD - r - 80 || y > WORLD - r - 80) return false;
  if (world.landF && coastDist(x, y) < r + (opt && opt.allowRoad ? 14 : 40)) return false;
  if (!(opt && opt.allowRoad)) { if (!terrainFree(x, y, r + 14)) return false; }
  else { const ri = riverInfo(x, y); if (ri.d < ri.w / 2 + r + 10 || nearLake(x, y, r)) return false; }
  if (nearBridge(x, y, r + 40)) return false;
  for (const b of world.buildings) if (x > b.x - r - 40 && x < b.x + b.w + r + 40 && y > b.y - r - 40 && y < b.y + b.h + r + 40) return false;
  for (const t of world.towers) if (dist(x, y, t.x, t.y) < 110 + r) return false;
  for (const p of world.pads) if (dist(x, y, p.x, p.y) < 60 + r) return false;
  const list = queryRect(x - r - pad, y - r - pad, x + r + pad, y + r + pad);
  for (const o of list) {
    if (o.dead) continue;
    if (o.shape === 'circle') { if (dist2(x, y, o.x, o.y) < (r + o.r + pad) ** 2) return false; }
    else { const cx = clamp(x, o.x, o.x + o.w), cy = clamp(y, o.y, o.y + o.h); if (dist2(x, y, cx, cy) < (r + pad) ** 2) return false; }
  }
  return true;
}
function rectFree(x, y, w, h, pad, opt) {
  if (x < 100 || y < 100 || x + w > WORLD - 100 || y + h > WORLD - 100) return false;
  for (const b of world.buildings) if (x < b.x + b.w + pad + 40 && x + w > b.x - pad - 40 && y < b.y + b.h + pad + 40 && y + h > b.y - pad - 40) return false;
  const nx = Math.max(1, Math.ceil(w / 30)), ny = Math.max(1, Math.ceil(h / 30));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const sx = x + w * i / nx, sy = y + h * j / ny;
    if (world.landF && coastDist(sx, sy) < pad + 20) return false;
    if (opt && opt.allowRoad) { const ri = riverInfo(sx, sy); if (ri.d < ri.w / 2 + pad || nearLake(sx, sy, pad)) return false; }
    else if (!terrainFree(sx, sy, pad)) return false;
    if (nearBridge(sx, sy, 50)) return false;
  }
  for (const o of queryRect(x - pad, y - pad, x + w + pad, y + h + pad)) {
    if (o.dead) continue;
    if (o.shape === 'rect') { if (x < o.x + o.w + pad && x + w > o.x - pad && y < o.y + o.h + pad && y + h > o.y - pad) return false; }
    else { const cx = clamp(o.x, x, x + w), cy = clamp(o.y, y, y + h); if (dist2(cx, cy, o.x, o.y) < (o.r + pad) ** 2) return false; }
  }
  return true;
}

// ---------- 건물 템플릿 ----------
// doors: [면(n/s/w/e), 면 시작점부터 중심까지 거리, 폭]
function shellWalls(w, h, t, doors) {
  const walls = [], sides = { n: [], s: [], w: [], e: [] };
  for (const d of doors) sides[d[0]].push([d[1] - d[2] / 2, d[1] + d[2] / 2]);
  const run = (side, len, mk) => {
    let p = 0;
    for (const g of sides[side].sort((a, b) => a[0] - b[0])) { if (g[0] > p) walls.push(mk(p, g[0] - p)); p = Math.max(p, g[1]); }
    if (p < len) walls.push(mk(p, len - p));
  };
  run('n', w, (a, l) => [a, 0, l, t]);
  run('s', w, (a, l) => [a, h - t, l, t]);
  run('w', h, (a, l) => [0, a, t, l]);
  run('e', h, (a, l) => [w - t, a, t, l]);
  return walls;
}
function shellDoors(w, h, doors) {
  return doors.map(d => d[0] === 'n' ? [d[1], 0, 0, -1] : d[0] === 's' ? [d[1], h, 0, 1] : d[0] === 'w' ? [0, d[1], -1, 0] : [w, d[1], 1, 0]);
}
const TEMPLATES = {
  house: {
    w: 400, h: 300, t: 16, floor: 'wood', wall: '#7b5a3f', roofs: ['#a2463a', '#8a4a32', '#3f5d7a', '#6b5a4a', '#4a6b45'], roofStyle: 'gable', hgt: 80,
    doors: [['s', 186, 72], ['e', 146, 72]], inner: [[232, 16, 14, 150]],
    spawns: [[80, 80], [80, 215], [165, 140], [315, 75], [315, 225], [180, 240]],
    furn: [['counter', 252, 16, 128, 26], ['fridge', 16, 16, 32, 32]],
    decor: [['bed', 26, 176, 66, 96], ['rug', 105, 100, 110, 80], ['table', 286, 196, 64, 44], ['plant', 352, 252, 24, 24]],
  },
  apartment: {
    w: 500, h: 400, t: 18, floor: 'tile', wall: '#8c7b6b', roofs: ['#5d6470', '#6b5f57', '#4e5a66'], roofStyle: 'flat', hgt: 150,
    doors: [['s', 250, 90], ['n', 250, 90]],
    inner: [[180, 18, 16, 72], [180, 160, 16, 80], [180, 310, 16, 72], [304, 18, 16, 72], [304, 160, 16, 80], [304, 310, 16, 72], [18, 192, 162, 16], [320, 192, 162, 16]],
    spawns: [[100, 100], [100, 300], [400, 100], [400, 300], [250, 130], [250, 270]],
    furn: [['counter', 336, 18, 130, 24], ['fridge', 448, 150, 34, 34]],
    decor: [['bed', 28, 28, 64, 96], ['tv', 30, 222, 60, 14], ['sofa', 30, 330, 96, 38], ['rug', 60, 250, 90, 60], ['bath', 410, 222, 70, 44], ['table', 360, 270, 70, 50], ['plant', 210, 30, 22, 22], ['plant', 272, 350, 22, 22]],
  },
  office: {
    w: 480, h: 480, t: 18, floor: 'tile', wall: '#6f7c88', roofs: ['#56606b', '#4a5560', '#5f6b77'], roofStyle: 'flat', hgt: 190, glass: true,
    doors: [['s', 240, 100], ['w', 240, 80]], inner: [],
    spawns: [[100, 100], [380, 100], [100, 380], [380, 380], [240, 120], [120, 240], [360, 240], [240, 380]],
    furn: [['core', 200, 200, 80, 80]],
    decor: [['desk', 60, 50, 100, 50], ['desk', 320, 50, 100, 50], ['desk', 60, 400, 100, 50], ['desk', 320, 400, 100, 50], ['plant', 28, 440, 24, 24], ['plant', 430, 28, 24, 24], ['rug', 300, 300, 120, 70]],
  },
  shop: {
    w: 380, h: 260, t: 16, floor: 'tile', wall: '#9a8f7e', roofs: ['#3f7a6b', '#7a3f4f', '#4f5f8a'], roofStyle: 'flat', hgt: 80,
    doors: [['s', 190, 110]], inner: [],
    spawns: [[44, 44], [150, 126], [150, 214], [300, 96], [326, 200], [200, 44]],
    furn: [['shelf', 80, 76, 150, 20], ['shelf', 80, 164, 150, 20], ['cooler', 300, 16, 64, 30], ['counter', 266, 150, 24, 60]],
    decor: [['mat', 150, 230, 80, 18]],
  },
  gas: {
    w: 240, h: 170, t: 14, floor: 'tile', wall: '#9aa0a6', roofs: ['#c0392b', '#2e86c1', '#27ae60'], roofStyle: 'flat', hgt: 70,
    doors: [['s', 120, 80]], inner: [],
    spawns: [[60, 100], [120, 110], [200, 120]],
    furn: [['shelf', 30, 40, 120, 22], ['counter', 190, 26, 24, 70]], decor: [],
  },
  warehouse: {
    w: 560, h: 340, t: 16, floor: 'concrete', wall: '#69737e', roofs: ['#7f8790', '#8c8f7a', '#6f7f8c'], roofStyle: 'metal', hgt: 110, metal: true,
    doors: [['w', 170, 100], ['e', 170, 100]], inner: [],
    spawns: [[160, 90], [160, 250], [400, 90], [400, 250], [280, 170], [130, 170], [430, 170]],
    crates: [[70, 40, 0.8], [70, 254, 0.8], [444, 40, 0.8], [444, 254, 0.8], [257, 40, 0.5], [257, 254, 0.5]],
    furn: [], decor: [['pallet', 200, 150, 60, 40], ['oil', 330, 200, 70, 50]],
  },
  hangar: {
    w: 660, h: 420, t: 18, floor: 'concrete', wall: '#5f6b5a', roofs: ['#56624f', '#4f5a63'], roofStyle: 'metal', hgt: 140, metal: true,
    doors: [['s', 330, 240], ['n', 120, 72]], inner: [],
    spawns: [[150, 120], [500, 120], [200, 250], [460, 250], [330, 200], [190, 360], [470, 360]],
    crates: [[60, 150, 0.8, 1], [560, 150, 0.8, 1], [560, 300, 0.7, 1], [60, 300, 0.7, 1], [300, 110, 0.5, 1]],
    furn: [['locker', 180, 18, 120, 26], ['bench', 520, 18, 120, 26]],
    decor: [['oil', 250, 230, 150, 90], ['stripe', 230, 300, 200, 100]],
  },
  bunker: {
    w: 300, h: 240, t: 26, floor: 'concrete', wall: '#6b6e66', roofs: ['#5b5f55'], roofStyle: 'bunker', hgt: 60,
    doors: [['s', 70, 64]], inner: [[150, 26, 18, 120]],
    spawns: [[80, 100], [200, 110], [230, 185], [80, 180]],
    crates: [[220, 40, 0.9, 1]], furn: [['locker', 26, 26, 100, 24]], decor: [['cot', 180, 150, 90, 40]],
  },
  barracks: {
    w: 480, h: 260, t: 16, floor: 'wood', wall: '#6e6a52', roofs: ['#4f5a3f', '#5a5f4a'], roofStyle: 'metal', hgt: 80,
    doors: [['s', 240, 80], ['w', 130, 72], ['e', 130, 72]], inner: [],
    spawns: [[80, 140], [400, 140], [240, 60], [240, 200], [160, 200], [320, 200]],
    furn: [['locker', 16, 16, 140, 24], ['locker', 324, 16, 140, 24]],
    decor: [['cot', 30, 70, 90, 40], ['cot', 30, 170, 90, 40], ['cot', 360, 70, 90, 40], ['cot', 360, 170, 90, 40], ['table', 200, 90, 80, 60]],
  },
  barn: {
    w: 440, h: 320, t: 16, floor: 'dirt', wall: '#8b2e24', roofs: ['#7a2a22', '#6b3a2a'], roofStyle: 'gable', hgt: 120,
    doors: [['w', 160, 120], ['e', 160, 120]], inner: [],
    spawns: [[220, 80], [220, 240], [140, 160], [300, 160], [380, 260]],
    furn: [['hay', 40, 30, 80, 50], ['hay', 320, 30, 80, 50], ['hay', 40, 240, 80, 50]],
    decor: [['straw', 150, 100, 160, 120]],
  },
  cabin: {
    w: 260, h: 200, t: 16, floor: 'wood', wall: '#6b4a2f', roofs: ['#4a3626', '#5a3f2b', '#3f4a3a'], roofStyle: 'gable', hgt: 75,
    doors: [['s', 80, 70]], inner: [],
    spawns: [[80, 70], [200, 85], [130, 160]],
    furn: [['stove', 200, 16, 44, 36]],
    decor: [['bed', 160, 110, 76, 70], ['rug', 40, 40, 90, 70], ['table', 30, 126, 60, 44]],
  },
  shed: {
    w: 200, h: 170, t: 14, floor: 'wood', wall: '#6e5038', roofs: ['#5c4a3a', '#6d5b46', '#4e5a4a'], roofStyle: 'planks', hgt: 60,
    doors: [['s', 100, 64]], inner: [], spawns: [[60, 60], [140, 60], [100, 105]], furn: [], decor: [['pallet', 120, 90, 50, 36]],
  },
  container: {
    w: 260, h: 96, t: 12, floor: 'metal', wall: null, roofs: ['#c0392b', '#2e86c1', '#d68910', '#1e8449', '#7d3c98'], roofStyle: 'container', hgt: 70, metal: true,
    doors: [['e', 48, 72]], inner: [], spawns: [[80, 48], [170, 48]], furn: [], decor: [],
  },
  // 관제소 (v6.5): 군사기지 안, 궤도 레이저 위성 조종 컴퓨터가 북쪽 벽에 붙어 있음
  command: {
    w: 340, h: 240, t: 16, floor: 'tile', wall: '#5a6655', roofs: ['#4d5748', '#4b5350'], roofStyle: 'command', hgt: 95,
    doors: [['s', 170, 84]], inner: [],
    spawns: [[64, 150], [276, 150], [120, 196]],
    uplink: [116, 16, 108, 34], uplinkStand: [170, 82],
    furn: [['locker', 16, 16, 26, 96], ['locker', 298, 16, 26, 96]],
    decor: [['desk', 60, 140, 70, 40], ['desk', 210, 140, 70, 40]],
  },
  ruin: {
    w: 320, h: 300, t: 18, floor: 'concrete', wall: '#8d9094', roofs: [], roofStyle: null, hgt: 60,
    walls: [[0, 0, 140, 18], [200, 0, 120, 18], [0, 18, 18, 102], [0, 180, 18, 120], [18, 282, 72, 18], [170, 282, 150, 18], [302, 18, 18, 82], [302, 170, 18, 112], [110, 120, 90, 18]],
    rawDoors: [[170, 0, 0, -1], [0, 150, -1, 0], [130, 300, 0, 1], [320, 135, 1, 0]],
    spawns: [[70, 70], [240, 70], [70, 220], [240, 220], [160, 200]], furn: [], decor: [['rubble', 200, 190, 70, 50]],
  },
};
for (const k in TEMPLATES) {
  const T = TEMPLATES[k];
  T.wallList = T.walls ? T.walls : shellWalls(T.w, T.h, T.t, T.doors).concat(T.inner || []);
  T.doorList = T.rawDoors ? T.rawDoors : shellDoors(T.w, T.h, T.doors);
}
function xformRect(T, rot, x, y, w, h) {
  switch (rot) {
    case 1: return [T.h - (y + h), x, h, w];
    case 2: return [T.w - (x + w), T.h - (y + h), w, h];
    case 3: return [y, T.w - (x + w), h, w];
    default: return [x, y, w, h];
  }
}
function xformPt(T, rot, x, y) {
  switch (rot) { case 1: return [T.h - y, x]; case 2: return [T.w - x, T.h - y]; case 3: return [y, T.w - x]; default: return [x, y]; }
}
function xformVec(rot, x, y) {
  switch (rot) { case 1: return [-y, x]; case 2: return [-x, -y]; case 3: return [y, -x]; default: return [x, y]; }
}
function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function buildBuilding(type, x, y, rot) {
  const T = TEMPLATES[type];
  const bw = rot % 2 ? T.h : T.w, bh = rot % 2 ? T.w : T.h;
  const roof = T.roofs.length ? pick(T.roofs) : null;
  const b = { type, x, y, w: bw, h: bh, rot, floor: T.floor, roofColor: roof, roofStyle: T.roofStyle, roofAlpha: 1, height: T.hgt, glass: !!T.glass,
    doors: [], spawns: [], walls: [], wallColor: T.wall || shadeHex(roof, -40), canvas: null, seed: RND(), region: regionAt(x + bw / 2, y + bh / 2) };
  b.windows = [];
  for (const r of wallsWithWindows(type, T)) {
    const q = xformRect(T, rot, r[0], r[1], r[2], r[3]);
    if (r.win) { b.windows.push(addObstacle(makeWindow(x + q[0], y + q[1], q[2], q[3], b))); continue; }
    b.walls.push(addObstacle({ type: 'wall', shape: 'rect', x: x + q[0], y: y + q[1], w: q[2], h: q[3], color: b.wallColor, style: type, building: b, metal: !!T.metal, height: T.hgt }));
  }
  for (const d of T.doorList) {
    const p = xformPt(T, rot, d[0], d[1]), n = xformVec(rot, d[2], d[3]);
    b.doors.push({ x: x + p[0], y: y + p[1], nx: n[0], ny: n[1] });
  }
  for (const s of T.spawns) { const p = xformPt(T, rot, s[0], s[1]); b.spawns.push({ x: x + p[0], y: y + p[1] }); }
  for (const c of (T.crates || [])) {
    if (!chance(c[2])) continue;
    const q = xformRect(T, rot, c[0], c[1], 46, 46);
    addObstacle(makeCrate(x + q[0], y + q[1], !!c[3]));
  }
  for (const f of (T.furn || [])) { const q = xformRect(T, rot, f[1], f[2], f[3], f[4]); addObstacle(makeFurn(f[0], x + q[0], y + q[1], q[2], q[3], b)); }
  for (const d of (T.decor || [])) { const q = xformRect(T, rot, d[1], d[2], d[3], d[4]); world.decor.push({ kind: d[0], x: x + q[0], y: y + q[1], w: q[2], h: q[3], b }); }
  if (T.uplink) { const q = xformRect(T, rot, T.uplink[0], T.uplink[1], T.uplink[2], T.uplink[3]), st = xformPt(T, rot, T.uplinkStand[0], T.uplinkStand[1]); addUplink(b, [x + q[0], y + q[1], q[2], q[3]], [x + st[0], y + st[1]], xformVec(rot, 0, -1)); }
  addLedge(b, T, rot);
  world.buildings.push(b);
  return b;
}
function buildingFits(x, y, bw, bh, margin) {
  if (x < 140 || y < 140 || x + bw > WORLD - 140 || y + bh > WORLD - 140) return false;
  for (const b of world.buildings) if (x < b.x + b.w + margin && x + bw > b.x - margin && y < b.y + b.h + margin && y + bh > b.y - margin) return false;
  for (let sx = x; sx <= x + bw + 0.1; sx += bw / Math.ceil(bw / 30)) for (let sy = y; sy <= y + bh + 0.1; sy += bh / Math.ceil(bh / 30)) {
    if (world.landF && coastDist(sx, sy) < 60) return false;   // 바다·해변에는 짓지 않음
    const ri = riverInfo(sx, sy); if (ri.d < ri.w / 2 + 30) return false;
    const rd = roadInfo(sx, sy); if (rd.d < rd.w / 2 + 12) return false;
    if (nearLake(sx, sy, 30)) return false;
  }
  if (nearBridge(x + bw / 2, y + bh / 2, Math.max(bw, bh) * 0.75 + 60)) return false;
  for (const o of queryRect(x - 20, y - 20, x + bw + 20, y + bh + 20)) if (!o.dead) return false;
  for (const t of world.towers) if (t.x > x - 120 && t.x < x + bw + 120 && t.y > y - 120 && t.y < y + bh + 120) return false;
  return true;
}
function placeBuilding(type, cx, cy, spread, opt) {
  opt = opt || {};
  const T = TEMPLATES[type];
  for (let tries = 0; tries < (opt.tries || 40); tries++) {
    const rot = opt.rot !== undefined ? opt.rot : randi(0, 3), bw = rot % 2 ? T.h : T.w, bh = rot % 2 ? T.w : T.h;
    const x = Math.round(cx + rand(-spread, spread) - bw / 2), y = Math.round(cy + rand(-spread, spread) - bh / 2);
    if (opt.box && (x < opt.box[0] || y < opt.box[1] || x + bw > opt.box[2] || y + bh > opt.box[3])) continue;
    if (!buildingFits(x, y, bw, bh, opt.margin || 80)) continue;
    return buildBuilding(type, x, y, rot);
  }
  return null;
}
function buildingAt(x, y) {
  for (const b of world.buildings) if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return b;
  return null;
}

// ---------- 특수 구조물 ----------
function addTower(x, y) {
  if (!rectFree(x - 64, y - 64, 128, 156, 10)) return null;
  const t = { x, y, s: 96, h: 130, ladder: { x, y: y + 48 + 22 }, occupant: null };
  for (const sx of [-40, 40]) for (const sy of [-40, 40]) addObstacle(makeLeg(x + sx, y + sy, 7, 130));
  world.towers.push(t);
  return t;
}
function addPad(x, y) {
  if (!circleFree(x, y, 34, 30)) return false;
  const ic = world.isle || { cx: WORLD / 2, cy: WORLD / 2 }, toC = Math.atan2(ic.cy - y, ic.cx - x);
  let tx = 0, ty = 0, ok = false;
  for (let k = 0; k < 12 && !ok; k++) {
    const a = toC + rand(-1.1, 1.1), d = rand(1000, 1500);
    tx = clamp(x + Math.cos(a) * d, 300, WORLD - 300); ty = clamp(y + Math.sin(a) * d, 300, WORLD - 300);
    ok = coastDist(tx, ty) > 160 && !inWater(tx, ty);
  }
  if (!ok) return false;
  world.pads.push({ x, y, a: Math.atan2(ty - y, tx - x), d: dist(x, y, tx, ty), tx, ty });
  return true;
}
function vehSpot(x, y, angle, type) {
  if (x < 150 || y < 150 || x > WORLD - 150 || y > WORLD - 150 || inWater(x, y) || buildingAt(x, y) || circleBlocked(x, y, 44)) return false;
  if (world.vehSpots.some(v => dist(v.x, v.y, x, y) < 120)) return false;
  world.vehSpots.push({ x, y, angle, type });
  return true;
}
function circleBlocked(x, y, r) {
  for (const o of queryRect(x - r, y - r, x + r, y + r)) {
    if (o.dead) continue;
    if (o.shape === 'circle' ? dist2(x, y, o.x, o.y) < (r + o.r) ** 2 : dist2(x, y, clamp(x, o.x, o.x + o.w), clamp(y, o.y, o.y + o.h)) < r * r) return true;
  }
  return false;
}
function scatter(R, n, rad, tries, fn) {
  let made = 0;
  for (let i = 0; i < tries && made < n; i++) {
    const p = randInCircle(R.cx, R.cy, rad);
    if (p.x < 120 || p.y < 120 || p.x > WORLD - 120 || p.y > WORLD - 120) continue;
    if (regionAt(p.x, p.y) !== R) continue;
    if (fn(p.x, p.y)) made++;
  }
  return made;
}
const tryRock = (x, y, r, tint) => circleFree(x, y, r, 40) && !!addObstacle(makeRock(x, y, r, tint));
const tryTree = (x, y, kind, pad) => circleFree(x, y, 16, Math.max(42, pad || 44)) && !!addObstacle(makeTree(x, y, kind));
const tryCrate = (x, y, mil) => rectFree(x, y, 46, 46, 42) && !!addObstacle(makeCrate(x, y, mil));
const tryBarrel = (x, y) => circleFree(x, y, 20, 42) && !!addObstacle(makeBarrel(x, y));
function tryBush(x, y, variant) {
  const r = rand(30, 44);
  if (!terrainFree(x, y, r) || buildingAt(x, y)) return false;
  if (world.buildings.some(b => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r)) return false;
  if (world.bushes.some(b => dist(b.x, b.y, x, y) < b.r + r)) return false;
  if (world.fields.some(f => x > f.x - r && x < f.x + f.w + r && y > f.y - r && y < f.y + f.h + r)) return false;
  if (queryRect(x - r, y - r, x + r, y + r).some(o => o.type !== 'tree' && (o.shape === 'circle' ? dist(x, y, o.x, o.y) < o.r + r * 0.6 : (x > o.x - r * 0.6 && x < o.x + o.w + r * 0.6 && y > o.y - r * 0.6 && y < o.y + o.h + r * 0.6)))) return false;
  world.bushes.push({ x, y, r, variant, rot: rand(0, TAU) });
  return true;
}
function tryWall(x, y, style, len) {
  const horiz = chance(0.5), L = len || rand(120, 240), T = style === 'sandbag' ? 26 : 18;
  const w = horiz ? L : T, h = horiz ? T : L;
  if (!rectFree(x, y, w, h, 60)) return false;
  addObstacle(makeWall(x, y, w, h, style));
  return true;
}

// ---------- 지역별 생성 ----------
function genCity(R) {
  const g = R.grid; if (!g) return;
  const { x0, y0, G, n: N } = g;
  const kinds = [];
  for (let by = 0; by < N; by++) for (let bx = 0; bx < N; bx++) kinds.push({ bx, by });
  shuffle(kinds);
  let gas = 0;
  kinds.forEach((k, idx) => {
    const lx = x0 + k.bx * G + 95, ly = y0 + k.by * G + 95, L = G - 190;   // 블록 내부 (530)
    const cx = lx + L / 2, cy = ly + L / 2;
    if (world.landF && Math.min(coastDist(lx, ly), coastDist(lx + L, ly), coastDist(lx, ly + L), coastDist(lx + L, ly + L), coastDist(cx, cy)) < 60) return;
    // 강이 지나가면 공원으로
    let wet = false; for (let sx = lx; sx <= lx + L; sx += 50) for (let sy = ly; sy <= ly + L; sy += 50) if (inWater(sx, sy) || riverInfo(sx, sy).d < 120) wet = true;
    const kind = wet ? 'park' : (idx === 0 && !gas) ? 'gas' : idx === 4 ? 'park' : weighted([[28, 'office'], [30, 'apartment'], [20, 'shop'], [8, 'parking'], [6, 'park'], [5, 'gas']]);
    const box = [lx - 2, ly - 2, lx + L + 2, ly + L + 2];
    if (kind === 'office') placeBuilding('office', cx, cy, 6, { rot: randi(0, 3), box, margin: 10 });
    else if (kind === 'apartment') { const b = placeBuilding('apartment', cx, cy, 30, { rot: chance(0.5) ? 0 : 2, box, margin: 10 }); if (b) for (let i = 0; i < 2; i++) { const x = rand(lx + 10, lx + L - 70), y = b.y > ly + 60 ? ly + 12 : ly + L - 50; if (rectFree(x, y, 64, 34, 42, { allowRoad: true })) addObstacle(makeDumpster(x, y, true)); } }
    else if (kind === 'shop') { placeBuilding('shop', cx, ly + 150, 20, { rot: 0, box, margin: 10 }); parkingLot(lx + 20, ly + 320, L - 40, 170); }
    else if (kind === 'parking') parkingLot(lx + 20, ly + 40, L - 40, L - 80);
    else if (kind === 'gas' && gas < 2) { gasStation(lx, ly, L); gas++; }
    else {
      world.decor.push({ kind: 'lawn', x: lx + 10, y: ly + 10, w: L - 20, h: L - 20 });
      if (!wet) { const fx = cx, fy = cy; if (circleFree(fx, fy, 46, 42, { allowRoad: true })) addObstacle({ type: 'fountain', shape: 'circle', x: fx, y: fy, r: 46, height: 30 }); }
      for (let i = 0; i < 8; i++) { const x = rand(lx + 40, lx + L - 40), y = rand(ly + 40, ly + L - 40); if (!wet && circleFree(x, y, 16, 50, { allowRoad: true })) addObstacle(makeTree(x, y, 'oak')); }
      for (let i = 0; i < 6; i++) tryBush(rand(lx + 30, lx + L - 30), rand(ly + 30, ly + L - 30), 0);
    }
  });
  // 가로등 / 횡단보도 / 주차 차량
  for (let k = 0; k <= N; k++) for (let t = 0; t <= N * G; t += 280) {
    for (const s of [-1, 1]) {
      const ax = x0 + k * G + s * 84, ay = y0 + t + 140, bx = x0 + t + 140, by = y0 + k * G + s * 84;
      if (ay < y0 + N * G && circleFree(ax, ay, 7, 42, { allowRoad: true }) && !inWater(ax, ay) && lampOffRoad(ax, ay)) addObstacle(makeLamp(ax, ay));
      if (bx < x0 + N * G && circleFree(bx, by, 7, 42, { allowRoad: true }) && !inWater(bx, by) && lampOffRoad(bx, by)) addObstacle(makeLamp(bx, by));
    }
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const ix = x0 + i * G, iy = y0 + j * G;
    world.decor.push({ kind: 'cross', x: ix - 70, y: iy - 100, w: 140, h: 26 }, { kind: 'cross', x: ix - 70, y: iy + 74, w: 140, h: 26 });
  }
  for (let i = 0; i < 26; i++) {
    const vert = chance(0.5), k = randi(0, N), t = rand(60, N * G - 60), side = chance(0.5) ? -1 : 1;
    const x = vert ? x0 + k * G + side * 44 : x0 + t, y = vert ? y0 + t : y0 + k * G + side * 44;
    if (Math.abs(((vert ? y - y0 : x - x0) % G) - G / 2) > G / 2 - 140) continue;   // 교차로 근처 제외
    if (chance(0.28)) vehSpot(x, y, vert ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? Math.PI : 0), chance(0.55) ? 'sports' : 'jeep');
    else { const c = makeCar(x - (vert ? 20 : 42), y - (vert ? 42 : 20), !vert); if (rectFree(c.x, c.y, c.w, c.h, 42, { allowRoad: true })) addObstacle(c); }
  }
}
function parkingLot(x, y, w, h) {
  world.decor.push({ kind: 'parking', x, y, w, h });
  for (let px = x + 20; px + 44 < x + w; px += 56) {
    for (const py of [y + 10, y + h - 94]) {
      if (py < y || py + 84 > y + h) continue;
      if (chance(0.45)) { const c = makeCar(px, py, false); if (rectFree(c.x, c.y, c.w, c.h, 4, { allowRoad: true }) && !queryRect(c.x - 42, c.y - 42, c.x + c.w + 42, c.y + c.h + 42).some(o => !o.dead && o.type !== 'car')) addObstacle(c); }
      else if (chance(0.12)) vehSpot(px + 20, py + 42, chance(0.5) ? Math.PI / 2 : -Math.PI / 2, chance(0.6) ? 'sports' : 'jeep');
    }
  }
}
function gasStation(lx, ly, L) {
  const b = placeBuilding('gas', lx + L / 2, ly + 100, 10, { rot: 0, box: [lx, ly, lx + L, ly + 240], margin: 10 });
  if (!b) return;
  const cy = b.y + b.h + 60, cw = 340, ch = 190, cx = lx + L / 2 - cw / 2;
  world.overheads.push({ kind: 'canopy', x: cx, y: cy, w: cw, h: ch, z: 95, color: b.roofColor });
  world.decor.push({ kind: 'apron', x: cx - 20, y: cy - 20, w: cw + 40, h: ch + 40 });
  for (const px of [cx + 60, cx + cw - 90]) for (const py of [cy + 18, cy + ch - 58]) if (rectFree(px, py, 30, 40, 42, { allowRoad: true })) addObstacle(makePump(px, py));
  vehSpot(cx + cw / 2, cy + ch / 2, 0, 'sports');
}
function genMilitary(R) {
  const half = 880, x0 = R.cx - half, y0 = R.cy - half, x1 = R.cx + half, y1 = R.cy + half, T = 24;
  R.base = [x0, y0, x1, y1];
  // 도로가 지나는 곳 + 임의 위치에 정문
  const gaps = { n: [], s: [], w: [], e: [] };
  const sides = { n: [{ x: x0, y: y0 }, { x: x1, y: y0 }], s: [{ x: x0, y: y1 }, { x: x1, y: y1 }], w: [{ x: x0, y: y0 }, { x: x0, y: y1 }], e: [{ x: x1, y: y0 }, { x: x1, y: y1 }] };
  for (const k in sides) for (const s of world.roadSegs) { const p = segIntersect(s.a, s.b, sides[k][0], sides[k][1]); if (p) gaps[k].push(k === 'n' || k === 's' ? p.x - x0 : p.y - y0); }
  for (const k of ['n', 's', 'w', 'e']) if (!gaps[k].length) gaps[k].push(rand(400, 2 * half - 400));
  const run = (k, len, mk) => {
    const gs = gaps[k].map(c => [c - 110, c + 110]).sort((a, b) => a[0] - b[0]);
    let p = 0;
    const seg = (a, l) => { if (l < 20) return; const r = mk(a, l); for (let t = 0; t < l; t += 60) { const px = r[2] > r[3] ? r[0] + t : r[0], py = r[2] > r[3] ? r[1] : r[1] + t; if (inWater(px, py) || onBridge(px, py) || onRoad(px, py)) return; } addObstacle(makeWall(r[0], r[1], r[2], r[3], 'mwall')); };
    for (const g2 of gs) { if (g2[0] > p) seg(p, g2[0] - p); p = Math.max(p, g2[1]); }
    if (p < len) seg(p, len - p);
  };
  run('n', 2 * half, (a, l) => [x0 + a, y0, l, T]);
  run('s', 2 * half, (a, l) => [x0 + a, y1 - T, l, T]);
  run('w', 2 * half, (a, l) => [x0, y0 + a, T, l]);
  run('e', 2 * half, (a, l) => [x1 - T, y0 + a, T, l]);
  const box = [x0 + 100, y0 + 100, x1 - 100, y1 - 100];
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addTower(R.cx + dx * (half - 140), R.cy + dy * (half - 150));
  const fy = chance(0.5) ? 1 : -1;   // 배치를 남북으로 뒤집어 다양화
  const slots = [['hangar', 0, -470, 0], ['command', -560, -470, 0], ['warehouse', 0, 60, 0], ['barracks', -520, 40, 1], ['barracks', 520, 40, 3], ['bunker', -480, 560, 0], ['bunker', 480, 560, 0]];
  for (const [t, dx, dy, rot] of slots) {
    const r2 = fy < 0 ? (rot + 2) % 4 : rot;
    if (!placeBuilding(t, R.cx + dx, R.cy + dy * fy, 12, { rot: r2, box, margin: 30, tries: 12 })) placeBuilding(t, R.cx, R.cy, half - 260, { box, margin: 40, tries: 40 });
  }
  const hx = R.cx - 110, hy = R.cy + 560 * fy - 110;
  if (rectFree(hx, hy, 220, 220, 10)) world.decor.push({ kind: 'helipad', x: hx, y: hy, w: 220, h: 220 });
  for (let i = 0, made = 0; i < 200 && made < 10; i++) {
    const p = randInCircle(R.cx, R.cy, half - 120);
    if (!tryCrate(p.x, p.y, true)) continue; made++;
    if (chance(0.6)) tryCrate(p.x + 48, p.y, true);
    if (chance(0.35)) tryCrate(p.x, p.y + 48, true);
  }
  for (let i = 0, made = 0; i < 120 && made < 10; i++) { const p = randInCircle(R.cx, R.cy, half - 100); if (tryWall(p.x, p.y, 'sandbag', rand(90, 150))) made++; }
  for (let i = 0; i < 8; i++) { const p = randInCircle(R.cx, R.cy, half - 100); tryBarrel(p.x, p.y); }
  // 군사기지: 지프 + 장갑차·기관총 트럭, 가끔 미사일 차량
  const milV = ['jeep', 'apc', 'mgtruck', chance(0.55) ? 'misl' : 'jeep'];
  for (let i = 0, made = 0; i < 80 && made < milV.length; i++) { const p = randInCircle(R.cx, R.cy, half - 150); if (vehSpot(p.x, p.y, rand(0, TAU), milV[made])) made++; }
}
function addPier(px, py, n, len) {
  const a = Math.atan2(n.y, n.x);
  world.bridges.push({ x: px + n.x * (len / 2 - 50), y: py + n.y * (len / 2 - 50), angle: a, len, wid: 64, pier: true });
  for (const sd of [-1, 1]) world.boatSpots.push({ x: px + n.x * (len * 0.62) - n.y * 78 * sd, y: py + n.y * (len * 0.62) + n.x * 78 * sd, angle: a, port: true });
}
function genPort(R) {
  const C = portCoast(R);
  // 잔교: 해안에서 바다 쪽으로 뻗은 나무 다리. 옆에 배가 정박
  if (C) {
    const tx = -C.ny, ty = C.nx;
    let made = 0;
    // 해안선을 따라 후보를 훑고, 그 자리의 해안 방향(법선)으로 잔교를 뻗음
    const offs = shuffle([-560, -200, 200, 560, 900, -900]).concat([-1250, 1250, -1600, 1600, 0, -380, 380]);
    for (const off of offs) {
      if (made >= 3) break;
      let px = C.x + tx * off - C.nx * 700, py = C.y + ty * off - C.ny * 700, found = false;
      for (let k = 0; k < 60; k++) { if (seaAt(px, py)) { found = true; break; } px += C.nx * 25; py += C.ny * 25; }
      if (!found || !isMajor(landComp(px - C.nx * 120, py - C.ny * 120))) continue;
      const n = coastNormal(px, py), len = rand(320, 440), mx = px + n.x * (len / 2 - 50), my = py + n.y * (len / 2 - 50);
      let wet = true; for (const f of [0.35, 0.65, 1]) if (coastDist(px + n.x * (len - 40) * f, py + n.y * (len - 40) * f) > -10) wet = false;
      if (!wet || coastDist(px + n.x * (len + 120), py + n.y * (len + 120)) > -40 || world.bridges.some(b => dist(b.x, b.y, mx, my) < 300)) continue;
      addPier(px, py, n, len); made++;
    }
    // 그래도 없으면 항구 주변 해안 전체에서 찾음 (지도마다 잔교 최소 1개)
    if (!made) {
      const cand = [];
      for (let y = C.y - 2400; y < C.y + 2400; y += 70) for (let x = C.x - 2400; x < C.x + 2400; x += 70) { const d = coastDist(x, y); if (d < 0 && d > -40) cand.push({ x, y, k: dist2(x, y, C.x, C.y) }); }
      cand.sort((p, q) => p.k - q.k);
      for (const c of cand) {
        if (!isMajor(landComp(c.x - coastNormal(c.x, c.y).x * 150, c.y - coastNormal(c.x, c.y).y * 150))) continue;
        const n = coastNormal(c.x, c.y), len = 340;
        let wet = true; for (const f of [0.35, 0.65, 1]) if (coastDist(c.x + n.x * (len - 40) * f, c.y + n.y * (len - 40) * f) > -10) wet = false;
        if (!wet || coastDist(c.x + n.x * (len + 60), c.y + n.y * (len + 60)) > -20) continue;
        addPier(c.x, c.y, n, len); break;
      }
    }
    world.port = C;
  }
  // 야적장: 해안에서 안쪽으로 조금 들어간 곳
  const cx = C ? C.x - C.nx * 950 : R.cx, cy = C ? C.y - C.ny * 950 : R.cy;
  const vert = !C || Math.abs(C.nx) > Math.abs(C.ny), W1 = vert ? 1160 : 2300, H1 = vert ? 2300 : 1160, xa = cx - W1 / 2, ya = cy - H1 / 2;
  for (let k = 0; k < 2; k++) {
    const x0 = vert ? xa + 60 : xa + 60 + k * 1120, y0 = vert ? ya + 300 + k * 1000 : ya + 420, x1 = x0 + 1020;
    let ok = true;
    for (const [lx, ly] of [[x0, y0], [x1, y0], [x0, y0 + 220], [x1, y0 + 220]]) if (circleBlocked(lx, ly, 30) || !terrainFree(lx, ly, 20)) ok = false;
    if (!ok) continue;
    for (const [lx, ly] of [[x0, y0], [x1, y0], [x0, y0 + 220], [x1, y0 + 220]]) addObstacle({ type: 'leg', shape: 'rect', x: lx - 14, y: ly - 14, w: 28, h: 28, metal: true, height: 230 });
    world.overheads.push({ kind: 'crane', x: x0 - 20, y: y0 - 20, w: x1 - x0 + 40, h: 260, z: 230 });
  }
  const nc = vert ? 3 : 12, nr = vert ? 12 : 3;
  for (let col = 0; col < nc; col++) for (let row = 0; row < nr; row++) {
    if (chance(0.2)) continue;
    const x = vert ? xa + 120 + col * 340 : xa + 80 + col * 180, y = vert ? ya + 80 + row * 170 : ya + 120 + row * 340, w = vert ? 260 : 96, h = vert ? 96 : 260;
    if (x + w > xa + W1 || y + h > ya + H1) continue;
    if (chance(0.17)) { if (buildingFits(x, y, w, h, 20)) buildBuilding('container', x, y, vert ? (chance(0.5) ? 0 : 2) : (chance(0.5) ? 1 : 3)); }
    else if (rectFree(x, y, w, h, 20)) addObstacle(makeCBlock(x, y, vert));
  }
  for (let i = 0; i < 4; i++) placeBuilding(i ? 'warehouse' : 'office', R.cx, R.cy, 1000, { margin: 70 });
  for (let i = 0; i < 2; i++) placeBuilding('shed', R.cx, R.cy, 1000, { margin: 70 });
  for (let i = 0; i < 16; i++) { const p = randInCircle(R.cx, R.cy, 1100); if (rectFree(p.x, p.y, 64, 34, 42)) addObstacle(makeDumpster(p.x, p.y, chance(0.5))); }
  for (let i = 0; i < 12; i++) { const p = randInCircle(R.cx, R.cy, 1100); tryBarrel(p.x, p.y); }
  for (let i = 0, m = 0; i < 40 && m < 2; i++) { const p = randInCircle(R.cx, R.cy, 1000); if (vehSpot(p.x, p.y, rand(0, TAU), 'jeep')) m++; }
}
function genFarm(R) {
  for (const c of villageCenters(R, 3, 1100, 900)) village(c.x, c.y, ['barn', 'house', 'house', 'shed'], 380, 90);
  for (const t of ['shed', 'house']) placeBuilding(t, R.cx, R.cy, 1200, { margin: 110 });
  for (let i = 0, m = 0; i < 80 && m < 5; i++) {
    const p = randInCircle(R.cx, R.cy, 1100), w = rand(320, 560), h = rand(220, 420);
    if (regionAt(p.x, p.y) !== R) continue;
    if (!rectFree(p.x - w / 2, p.y - h / 2, w, h, 20)) continue;
    if (world.fields.some(f => p.x - w / 2 < f.x + f.w + 60 && p.x + w / 2 > f.x - 60 && p.y - h / 2 < f.y + f.h + 60 && p.y + h / 2 > f.y - 60)) continue;
    world.fields.push({ x: p.x - w / 2, y: p.y - h / 2, w, h, rows: chance(0.5) }); m++;
  }
  for (const b of world.buildings) if (b.region === R && b.type === 'barn') for (let k = 0; k < 2; k++) { const x = b.x + b.w + 110 + k * 160, y = b.y + 80; if (circleFree(x, y, 48, 60)) addObstacle(makeSilo(x, y)); }
  scatter(R, 16, 1300, 300, (x, y) => circleFree(x, y, 26, 50) && !!addObstacle(makeHay(x, y)));
  for (let i = 0, m = 0; i < 120 && m < 10; i++) { const p = randInCircle(R.cx, R.cy, 1300); if (regionAt(p.x, p.y) === R && tryWall(p.x, p.y, 'wood', rand(140, 260))) m++; }
  scatter(R, 30, 1400, 400, (x, y) => tryTree(x, y, 'oak', 60));
  scatter(R, 50, 1400, 500, (x, y) => tryBush(x, y, randi(0, 1)));
  for (let i = 0, m = 0; i < 40 && m < 2; i++) { const p = randInCircle(R.cx, R.cy, 1000); if (vehSpot(p.x, p.y, rand(0, TAU), 'moto')) m++; }
}
function genDesert(R) {
  const cs = villageCenters(R, 2, 1000, 1100);
  if (cs[0]) village(cs[0].x, cs[0].y, ['ruin', 'ruin', 'ruin', 'shed', 'house', 'shed'], 420, 100);
  if (cs[1]) village(cs[1].x, cs[1].y, ['container', 'container', 'warehouse', 'shed', 'ruin'], 380, 80);
  for (const t of ['ruin', 'shed', 'ruin']) placeBuilding(t, R.cx, R.cy, 1200, { margin: 120 });
  for (let c = 0; c < 9; c++) {
    const p = randInCircle(R.cx, R.cy, 1200);
    if (regionAt(p.x, p.y) !== R) continue;
    for (let k = 0; k < randi(3, 6); k++) { const q = randInCircle(p.x, p.y, 150); tryRock(q.x, q.y, rand(45, 95), 'sand'); }
  }
  scatter(R, 70, 1400, 600, (x, y) => circleFree(x, y, 12, 50) && !!addObstacle(makeCactus(x, y)));
  scatter(R, 18, 1400, 300, (x, y) => tryBush(x, y, 2));
  scatter(R, 10, 1300, 200, tryBarrel);
  for (let i = 0, m = 0; i < 60 && m < 3; i++) { const p = randInCircle(R.cx, R.cy, 1100); if (vehSpot(p.x, p.y, rand(0, TAU), 'buggy')) m++; }
}
function genSnow(R) {
  for (const c of villageCenters(R, 2, 1000, 1000)) village(c.x, c.y, ['cabin', 'cabin', 'house', 'cabin', 'shed'], 360, 90);
  for (const t of ['cabin', 'cabin', 'shed']) placeBuilding(t, R.cx, R.cy, 1250, { margin: 110 });
  scatter(R, 150, 1500, 900, (x, y) => tryTree(x, y, 'snowpine', 36));
  scatter(R, 28, 1400, 300, (x, y) => tryRock(x, y, rand(26, 52), 'snow'));
  scatter(R, 9, 1300, 200, (x, y) => circleFree(x, y, 20, 40) && !!addObstacle(makeSnowman(x, y)));
  scatter(R, 30, 1400, 300, (x, y) => tryBush(x, y, 3));
  scatter(R, 1, 900, 100, (x, y) => !!addTower(x, y));
  for (let i = 0, m = 0; i < 40 && m < 2; i++) { const p = randInCircle(R.cx, R.cy, 1000); if (vehSpot(p.x, p.y, rand(0, TAU), m ? 'moto' : 'jeep')) m++; }
}
function genForest(R) {
  for (const c of villageCenters(R, 2, 1000, 1000)) village(c.x, c.y, ['cabin', 'cabin', 'house', 'shed'], 340, 90);
  for (const t of ['cabin', 'cabin', 'cabin', 'shed', 'ruin']) placeBuilding(t, R.cx, R.cy, 1250, { margin: 110 });
  scatter(R, 2, 1000, 100, (x, y) => !!addTower(x, y));
  scatter(R, 180, 1500, 1000, (x, y) => tryTree(x, y, 'oak', 34));
  scatter(R, 70, 1500, 500, (x, y) => tryTree(x, y, 'pine', 34));
  scatter(R, 110, 1500, 700, (x, y) => tryBush(x, y, randi(0, 1)));
  scatter(R, 10, 1300, 200, (x, y) => { const h = chance(0.5); return rectFree(x, y, h ? 110 : 40, h ? 40 : 110, 42) && !!addObstacle(makeLogs(x, y, h)); });
  scatter(R, 20, 1400, 200, (x, y) => tryRock(x, y, rand(26, 50)));
  for (let i = 0, m = 0; i < 40 && m < 1; i++) { const p = randInCircle(R.cx, R.cy, 1000); if (vehSpot(p.x, p.y, rand(0, TAU), 'moto')) m++; }
}
function genPlains(R) {
  for (const c of villageCenters(R, 2, 1000, 1100)) village(c.x, c.y, ['house', 'house', 'house', 'house', 'shed', 'warehouse', 'shed'], 420, 90);
  for (const t of ['house', 'ruin', 'container', 'shed', 'house']) placeBuilding(t, R.cx, R.cy, 1250, { margin: 100 });
  scatter(R, 60, 1500, 500, (x, y) => tryTree(x, y, 'oak', 50));
  scatter(R, 34, 1500, 300, (x, y) => tryRock(x, y, rand(26, 56)));
  scatter(R, 90, 1500, 500, (x, y) => tryBush(x, y, randi(0, 1)));
  scatter(R, 12, 1400, 300, (x, y) => tryWall(x, y, 'concrete'));
  scatter(R, 1, 900, 100, (x, y) => !!addTower(x, y));
}
function genVolcano(R) {
  world.volcano = { x: R.cx, y: R.cy };
  world.lava.push({ x: R.cx, y: R.cy, R: 230, p1: rand(0, TAU), p2: rand(0, TAU), core: true });
  for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + rand(-0.08, 0.08), d = rand(360, 420); tryRock(R.cx + Math.cos(a) * d, R.cy + Math.sin(a) * d, rand(30, 46), 'obsidian'); }
  for (let i = 0, m = 0; i < 120 && m < 6; i++) {
    const p = randInCircle(R.cx, R.cy, 1250), r = rand(80, 150);
    if (regionAt(p.x, p.y) !== R || dist(p.x, p.y, R.cx, R.cy) < 700 || !terrainFree(p.x, p.y, r * 1.3 + 60) || circleBlocked(p.x, p.y, r * 1.3 + 40)) continue;
    if (world.lava.some(l => dist(l.x, l.y, p.x, p.y) < l.R + r + 300)) continue;
    world.lava.push({ x: p.x, y: p.y, R: r, p1: rand(0, TAU), p2: rand(0, TAU) }); m++;
  }
  for (const c of villageCenters(R, 2, 1150, 1000)) village(c.x, c.y, ['bunker', 'ruin', 'ruin', 'shed'], 380, 100);
  for (const t of ['ruin', 'bunker', 'shed']) placeBuilding(t, R.cx, R.cy, 1250, { margin: 120 });
  scatter(R, 40, 1450, 500, (x, y) => tryRock(x, y, rand(26, 60), 'obsidian'));
  scatter(R, 1, 1000, 100, (x, y) => !!addTower(x, y));
  scatter(R, 10, 1300, 200, tryBarrel);
  scatter(R, 14, 1400, 300, (x, y) => tryBush(x, y, 2));
  for (let i = 0, m = 0; i < 60 && m < 2; i++) { const p = randInCircle(R.cx, R.cy, 1100); if (vehSpot(p.x, p.y, rand(0, TAU), 'buggy')) m++; }
}
// 지역 안의 마을 군집
function villageCenters(R, n, rad, minD) {
  const out = [];
  for (let i = 0; i < 200 && out.length < n; i++) {
    const p = randInCircle(R.cx, R.cy, rad);
    if (p.x < 600 || p.y < 600 || p.x > WORLD - 600 || p.y > WORLD - 600 || regionAt(p.x, p.y) !== R || inWater(p.x, p.y) || nearLake(p.x, p.y, 200) || coastDist(p.x, p.y) < 280) continue;
    if (out.some(q => dist(q.x, q.y, p.x, p.y) < minD)) continue;
    out.push(p);
  }
  return out;
}
function village(cx, cy, list, spread, margin) { for (const t of list) placeBuilding(t, cx, cy, spread, { margin: margin || 90, tries: 50 }); }
const REGION_GEN = { volcano: genVolcano, city: genCity, military: genMilitary, port: genPort, farm: genFarm, desert: genDesert, snow: genSnow, forest: genForest, plains: genPlains };

function genRampsPads() {
  // 경사로: 고속도로 위
  const hw = world.roadSegs.filter(s => s.road.kind === 'highway');
  for (let i = 0, m = 0; i < 200 && m < 7; i++) {
    const s = pick(hw), t = rand(0.2, 0.8), x = lerp(s.a.x, s.b.x, t), y = lerp(s.a.y, s.b.y, t);
    const bio = biomeAt(x, y); if (bio === 'city' || bio === 'military') continue;
    if (inWater(x, y) || nearBridge(x, y, 200) || world.ramps.some(r => dist(r.x, r.y, x, y) < 900) || circleBlocked(x, y, 60)) continue;
    let a = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x); if (chance(0.5)) a += Math.PI;
    world.ramps.push({ x, y, a, len: 90, wid: 110 }); m++;
  }
  // 점프 패드
  for (let i = 0, m = 0; i < 600 && m < 11; i++) {
    const x = rand(500, WORLD - 500), y = rand(500, WORLD - 500);
    if (world.pads.some(p => dist(p.x, p.y, x, y) < 1300)) continue;
    if (addPad(x, y)) m++;
  }
}
function genScatter() {
  for (const R of world.regions) {
    const b = R.biome;
    if (b !== 'city' && b !== 'port') scatter(R, b === 'military' ? 4 : 14, 1500, 300, (x, y) => tryCrate(x, y, false));
    if (b !== 'city') scatter(R, 6, 1500, 120, tryBarrel);
    if (b === 'military' || b === 'port') scatter(R, 16, 1500, 300, (x, y) => tryBush(x, y, 0));
    if (b === 'city') scatter(R, 8, 1500, 200, (x, y) => tryCrate(x, y, false));
  }
}
function genLoot() {
  for (const S of world.silos) spawnLootItem(S.cx + 62, S.cy + 10, { kind: 'ammo', id: 'msl', n: 2 }, false);   // 사일로 옆 미사일 1회분
  genLedgeLoot();
  for (const b of world.buildings) {
    const tier = BIOMES[b.region.biome].tier, th = BUILD_THEME[b.type], far = remoteSpot(b.x + b.w / 2, b.y + b.h / 2);
    for (const s of b.spawns) if (chance(0.8 + 0.07 * lootK())) { let it = themedLoot(th && th[1], tier); if (far) { const o = themedLoot(th && th[1], tier); if (itemRarity(o) > itemRarity(it)) it = o; } spawnLootItem(s.x, s.y, it, false); }
  }
  const groundN = Math.round(260 * (1 + 0.3 * lootK()));
  for (let i = 0, made = 0; i < 2000 && made < groundN; i++) {
    const x = rand(150, WORLD - 150), y = rand(150, WORLD - 150);
    if (!circleFree(x, y, 14, 8, { allowRoad: true }) || inWater(x, y)) continue;
    const t = BIOMES[biomeAt(x, y)].tier;
    spawnLootItem(x, y, rollItem(t === 'house' ? 'ground' : t), false); made++;
  }
}
// ---------- 섬 생성: 지형(시드 고정) → 검증 → 채우기 ----------
const SPECIALS = ['normal', 'twin', 'lake', 'volcano', 'archi'];
const SPECIAL_CODE = { normal: 'N', twin: 'T', lake: 'L', volcano: 'V', archi: 'A' };
function specialFromSeed(seed) { const h = vhash(seed, 17, 29); return h < 0.44 ? 'normal' : h < 0.58 ? 'twin' : h < 0.72 ? 'lake' : h < 0.86 ? 'volcano' : 'archi'; }
function hashSeed(seed, k) { return (Math.floor(vhash(seed, k, 911) * 2147483646) + 1) | 0; }
function genLayout(special) {
  newWorldState();
  world.special = special;
  genIsland();
  genRegionsIsland();
  if (special === 'lake') { const c = world.regions.find(r => r.biome === 'city'), r0 = clamp(c.cd - 560, 1400, 1700); world.ring = { x: c.cx, y: c.cy, r0, r1: r0 + 420 }; }
  computeBiomes();
  world.river = genRiver();
  carveEstuaries();
  genRoadsIsland();
  genLakes();
  genBridges();
  patchRoadBridges();
  const order = ['city', 'military', 'volcano', 'port', 'farm', 'desert', 'snow', 'forest', 'plains'];
  for (const k of order) for (const R of world.regions) if (R.biome === k) REGION_GEN[k](R);
  genScatter();
  genRampsPads();
  // 도로변 차량 자리
  const hw = world.roadSegs.filter(s => s.road.kind === 'highway');
  for (let i = 0, m = 0; i < 300 && m < 12; i++) {
    const s = pick(hw), t = rand(0.1, 0.9), x = lerp(s.a.x, s.b.x, t), y = lerp(s.a.y, s.b.y, t);
    const a = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x), side = chance(0.5) ? 1 : -1, off = s.w / 2 - 34;
    const px = x - Math.sin(a) * off * side, py = y + Math.cos(a) * off * side;
    const bio = biomeAt(px, py);
    if (vehSpot(px, py, a + (side > 0 ? 0 : Math.PI), bio === 'desert' || bio === 'volcano' ? 'buggy' : pick(['jeep', 'moto', 'sports', 'buggy']))) m++;
  }
  genSilos();
  genCoast();
  genCaches();
}
// 생성된 섬이 플레이할 만한지 검사 (건물 수, 지역 균형, 이동 가능성)
function validateLayout() {
  const reasons = [];
  // 섬이 여럿이면 지역이 작아서 기준을 조금 낮춤
  const multi = (world.nMajor || 1) > 1 ? 1 : 0;
  if (world.buildings.length < 60 - multi * 6) reasons.push('buildings ' + world.buildings.length);
  for (const R of world.regions) {
    const n = world.buildings.filter(b => b.region === R).length, need = (R.biome === 'city' ? 5 : R.biome === 'military' ? 3 : 4) - (R.biome === 'military' ? 0 : multi);
    if (n < need) reasons.push(R.biome + ' buildings ' + n);
  }
  if (world.towers.length < 4) reasons.push('towers ' + world.towers.length);
  if (!world.silos.length) reasons.push('silos 0');
  if (world.pads.length < 7) reasons.push('pads ' + world.pads.length);
  if (world.vehSpots.length < 12) reasons.push('vehicle spots ' + world.vehSpots.length);
  // 이동 가능성: 섬 중앙에서 4방향 BFS
  const N = NAV_N, seen = new Uint8Array(N * N), q = new Int32Array(N * N);
  // 섬이 여럿이면 섬마다 가장 안쪽에서 출발 (섬 사이는 배로 건너므로 따로 봄)
  let h = 0, t = 0;
  const cores = world.isle && world.isle.cores ? world.isle.cores : [{ x: WORLD / 2, y: WORLD / 2 }];
  for (const C of cores) {
    let start = -1, bd = Infinity;
    const ci = Math.floor(C.x / NAV), cj = Math.floor(C.y / NAV);
    for (let j = cj - 40; j < cj + 40; j++) for (let i = ci - 40; i < ci + 40; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = j * N + i; if (!nav.blocked[k]) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; start = k; } } }
    if (start >= 0 && !seen[start]) { q[t++] = start; seen[start] = 1; }
  }
  if (!t) { reasons.push('no start'); return { ok: false, reasons }; }
  while (h < t) { const k = q[h++], i = k % N, j = (k / N) | 0; for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, j > 0 ? k - N : -1, j < N - 1 ? k + N : -1]) if (n >= 0 && !seen[n] && !nav.blocked[n]) { seen[n] = 1; q[t++] = n; } }
  const reach = (x, y) => { const i = clamp(Math.floor(x / NAV), 0, N - 1), j = clamp(Math.floor(y / NAV), 0, N - 1); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < N && b < N && seen[b * N + a]) return true; } return false; };
  let doors = 0, okD = 0;
  for (const b of world.buildings) for (const d of b.doors) { doors++; if (reach(d.x + d.nx * 40, d.y + d.ny * 40)) okD++; }
  let pts = 0, okP = 0;
  for (let k = 0; k < 400; k++) { const x = 200 + vhash(k, 3, world.seed) * (WORLD - 400), y = 200 + vhash(k, 5, world.seed) * (WORLD - 400); if (circleBlocked(x, y, PR + 2) || buildingAt(x, y) || !onMainland(x, y) || inWater(x, y)) continue; pts++; if (reach(x, y)) okP++; }
  const dr = okD / Math.max(1, doors), pr = okP / Math.max(1, pts);
  if (dr < 0.97) reasons.push('door reach ' + dr.toFixed(3));
  if (pr < 0.97) reasons.push('land reach ' + pr.toFixed(3));
  world.validation = { doors: +dr.toFixed(3), land: +pr.toFixed(3), buildings: world.buildings.length };
  return { ok: !reasons.length, reasons };
}
// 시드/지형이 정해지면 항상 같은 섬. 검증 실패 시 결정적으로 파생 시드로 재시도
function buildIsland(seed, special) {
  let last = null; const log = [];
  for (let a = 0; a < 8; a++) {
    withSeed(a ? hashSeed(seed, a) : seed, () => genLayout(special));
    buildNav();
    last = validateLayout();
    world.genAttempts = a + 1; log.push(last.reasons.join(",")); world.genLog = log;
    if (last.ok) break;
  }
  world.genReasons = last.reasons;
  withSeed(hashSeed(seed, 99), () => {
    if (MUT.cars) for (let i = 0; i < 12; i++) { const hw = world.roadSegs.filter(s => s.road.kind === 'highway'); if (!hw.length) break; const s = pick(hw), t = rand(0.2, 0.8), x = lerp(s.a.x, s.b.x, t), y = lerp(s.a.y, s.b.y, t); if (inWater(x, y) || nearBridge(x, y, 200) || world.ramps.some(r => dist(r.x, r.y, x, y) < 600) || circleBlocked(x, y, 60)) continue; let an = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x); if (chance(0.5)) an += Math.PI; world.ramps.push({ x, y, a: an, len: 90, wid: 110 }); }
    if (MUT.potato) withSeed(hashSeed(seed, 97), () => genPotatoes());
    withSeed(hashSeed(seed, 98), () => genLoot());   // 아이템 단계가 달라도 차량 배치는 그대로
    for (const Lt of loots) if (circleBlocked(Lt.x, Lt.y, 8)) resolveCircle(Lt, 10);
    spawnVehicles();
    spawnBoats();
  });
}
// 테스트/호환용: 무작위 섬
function genWorld() { const sd = randi(1, 2e9); withSeed(sd, () => genLayout(specialFromSeed(sd))); withSeed(sd + 7, () => genLoot()); }
