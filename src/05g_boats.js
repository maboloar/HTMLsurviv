// ============================================================
// 배 (v6.0): 제트스키 · 고속정 · 미니건 보트 · 호버크래프트
// 바다·강·호수 위를 달리고 다리 아래로 지나감. 뭍에서는 거의 못 움직임(호버크래프트 제외)
// 미니건 보트: 운전자가 마우스로 포탑을 돌려 LMB 사격, 과열되면 잠시 못 쏨, 쏘는 동안 느려짐
// ============================================================
const MINIGUN = { rate: 0.065, spin: 0.35, heat: 0.042, cool: 0.3, lock: 2.4, turn: 4.5, slow: 0.72 };
let wakes = [];
function isBoat(v) { return !!VEHICLES[v.type].boat; }
function isHover(v) { return !!VEHICLES[v.type].hover; }
function waterCraft(v) { const D = VEHICLES[v.type]; return !!(D.boat || D.hover); }
// 다리·잔교 아래도 물로 봄 (배 전용)
function waterUnder(x, y) {
  if (world.landF && landVal(x, y) < 0) return true;
  const ri = riverInfo(x, y); if (ri.d < ri.w / 2 - 4) return true;
  for (const l of world.lakes) if (!l.frozen && inLake(l, x, y)) return true;
  return !!(world.ring && inRing(x, y));
}
function pierNear(x, y, r) { for (const b of world.bridges) if (b.pier && dist2(x, y, b.x, b.y) < (r + b.len / 2) ** 2) return b; return null; }
// 배 주유: 잔교 근처
function boatFuelSpot(v) { return isBoat(v) ? pierNear(v.x, v.y, 110) : null; }

// ---------- 배치 ----------
function boatSpotFree(x, y, r) { return !circleBlocked(x, y, r || 52) && !vehicles.some(v => dist2(v.x, v.y, x, y) < 170 * 170); }
function spawnBoats() {
  const multi = (world.nMajor || 1) > 1, want = (MUT.cars ? 28 : 14) + (multi ? 8 : 0);
  let n = 0, guns = 0;
  const put = (type, x, y, a) => {
    if (!(isHover({ type }) ? (!inWater(x, y) || waterUnder(x, y)) : waterUnder(x, y)) || !boatSpotFree(x, y)) return false;
    const v = makeVehicle(type, x, y, a); v.fuel = rollFuel(); vehicles.push(v); n++; if (type === 'gunboat') guns++; return true;
  };
  // 섬이 여럿이면 섬마다 해안에 배 몇 척은 꼭 (쌍둥이 섬은 배로만 건너감)
  if (multi) for (const M of world.majors) {
    let got = 0;
    for (let i = 0; i < 3000 && got < (world.nMajor === 2 ? 5 : 2); i++) {
      const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400), cd = coastDist(x, y);
      if (!(cd < -45 && cd > -150)) continue;
      const nm = coastNormal(x, y); if (landComp(x - nm.x * (60 - cd), y - nm.y * (60 - cd)) !== M.id) continue;
      if (put(weighted([[40, 'speedboat'], [30, 'jetski'], [20, 'hover'], [guns < 2 ? 10 : 0, 'gunboat']]), x, y, Math.atan2(nm.y, nm.x) + rand(-0.6, 0.6))) got++;
    }
  }
  for (const s of world.boatSpots) put(s.port && guns < 1 ? 'gunboat' : pick(['speedboat', 'jetski', 'speedboat']), s.x, s.y, s.angle + (chance(0.5) ? 0 : Math.PI));
  for (let i = 0; i < 4000 && n < want; i++) {
    const x = rand(500, WORLD - 500), y = rand(500, WORLD - 500), cd = coastDist(x, y);
    if (world.landF && cd < -45 && cd > -160) {
      const nm = coastNormal(x, y);
      put(weighted([[38, 'jetski'], [34, 'speedboat'], [guns < 2 ? 12 : 0, 'gunboat'], [16, 'hover']]), x, y, Math.atan2(nm.y, nm.x) + rand(-0.6, 0.6));
    } else if (!seaAt(x, y) && inWater(x, y) && chance(0.25)) {
      const ri = riverInfo(x, y); if (ri.d < ri.w / 2 - 50) put(chance(0.6) ? 'jetski' : 'speedboat', x, y, rand(0, TAU));
    } else if (cd > 40 && cd < 120 && chance(0.05) && circleFree(x, y, 46, 20, { allowRoad: true })) put('hover', x, y, rand(0, TAU));
  }
}

// ---------- 지형 / 물리 ----------
// 차량 지형 판정에서 배·호버크래프트를 먼저 처리. 처리했으면 true
function boatTerrain(v, D) {
  if (!D.boat && !D.hover) return false;
  const wet = waterUnder(v.x, v.y);
  v.onWater = wet;
  if (D.boat) { if (wet) { v.surf = 'water'; v.tMul = 1; v.tGrip = 1; } else { v.surf = 'beach'; v.tMul = 0.07; v.tGrip = 3.5; } return true; }
  if (wet) { v.surf = 'water'; v.tMul = 1.05; v.tGrip = 1; }
  // 땅 위에서는 도로·흙·얼음 상관없이 같은 속도 (공기 쿠션)
  else { v.surf = onRoad(v.x, v.y) || onBridge(v.x, v.y) ? 'road' : biomeAt(v.x, v.y); v.tMul = D.offroad * 0.86; v.tGrip = 1.05; }
  return true;
}
function wakeAt(v, D, sp) {
  const c = Math.cos(v.angle), s = Math.sin(v.angle);
  wakes.push({ x: v.x - c * D.len * 0.46, y: v.y - s * D.len * 0.46, a: v.angle, t: 0, w: D.wid * 0.5, sp: Math.min(1, sp / 420), hov: !!D.hover });
  if (wakes.length > 420) wakes.splice(0, wakes.length - 420);
}
function updateWakes(dt) {
  let j = 0;
  for (let i = 0; i < wakes.length; i++) { const w = wakes[i]; w.t += dt; if (w.t < 2.4) wakes[j++] = w; }
  wakes.length = j;
}
// 배마다 한 번씩: 물결·물보라·물소리·미니건
function updateBoat(v, D, drv, dt) {
  if (!D.boat && !D.hover) return;
  const sp = Math.hypot(v.vx, v.vy);
  v.bob = (v.bob || rand(0, TAU)) + dt * (1.6 + sp / 300);
  if (v.onWater && v.z <= 0) {
    v.wakeT = (v.wakeT || 0) - dt;
    if (sp > 50 && v.wakeT <= 0) { v.wakeT = clamp(0.09 - sp / 9000, 0.035, 0.09); wakeAt(v, D, sp); }
    if (sp > 160 && inView(v.x, v.y, 120) && chance(dt * (v.type === 'jetski' ? 30 : 18))) {
      const c = Math.cos(v.angle), s = Math.sin(v.angle), sd = chance(0.5) ? 1 : -1;
      spawnP({ kind: 'smoke', x: v.x - c * D.len * 0.3 - s * D.wid * 0.5 * sd, y: v.y - s * D.len * 0.3 + c * D.wid * 0.5 * sd, vx: -s * sd * 60 - v.vx * 0.1, vy: c * sd * 60 - v.vy * 0.1, drag: 2.5, life: 0.5, size: 5, size2: 16, alpha: 0.45, color: 'rgba(235,248,255,1)', layer: 0 });
    }
  } else if (D.hover && sp > 120 && v.fxT <= 0.02 && inView(v.x, v.y, 80) && chance(0.3)) {
    spawnP({ kind: 'smoke', x: v.x + rand(-20, 20), y: v.y + rand(-20, 20), vx: rand(-60, 60), vy: rand(-60, 60), drag: 2.5, life: 0.6, size: 8, size2: 26, alpha: 0.25, color: 'dust', layer: 0 });
  }
  if (D.gun) updateBoatGun(v, D, drv, dt);
}

// ---------- 미니건 ----------
function boatGunPos(v, D) { const c = Math.cos(v.angle), s = Math.sin(v.angle); return { x: v.x + c * D.len * 0.2, y: v.y + s * D.len * 0.2 }; }
function updateBoatGun(v, D, drv, dt) {
  v.heat = Math.max(0, (v.heat || 0) - MINIGUN.cool * dt * (v.over > 0 ? 1.5 : 1));
  v.over = Math.max(0, (v.over || 0) - dt);
  if (v.tur == null) v.tur = v.angle;
  v.gunCd = (v.gunCd || 0) - dt;
  let aim = null, fire = false;
  if (drv && drv === player && !game.demo) {
    if (!game.paused && !game.overlayShown && !game.fullmap && !game.drone) { const w = aimPoint(drv); aim = Math.atan2(w.y - v.y, w.x - v.x); fire = mouse.down; }
  } else if (drv && drv.ai && drv.ai.drive) { aim = drv.ai.drive.aim; fire = !!drv.ai.drive.fire; }
  if (aim != null) { const d = angDiff(v.tur, aim), st = MINIGUN.turn * dt; v.tur += clamp(d, -st, st); }
  v.spin = clamp((v.spin || 0) + (fire && v.over <= 0 ? dt / MINIGUN.spin : -dt * 1.5), 0, 1);
  v.firing = fire && v.over <= 0 && v.spin >= 1;
  if (!v.firing || v.gunCd > 0 || !drv) return;
  v.gunCd = MINIGUN.rate;
  const G = GUNS.minigun, p = boatGunPos(v, D), a = v.tur + (Math.random() + Math.random() - 1) * G.spread * (0.6 + v.heat * 0.8);
  bullets.push({ x: p.x, y: p.y, vx: Math.cos(a), vy: Math.sin(a), spd: G.speed, dmg: G.dmg, owner: drv, wid: 'minigun', range: G.range, trav: 0, md: 26, color: AMMO['556'].color, high: false, bounces: 0 });
  const pv = isPlayerView(drv);
  Sfx.play('minigun', pv ? null : p.x, pv ? null : p.y, 0.8, 2200);
  if (pv) { shake(0.8); game.shotsFired++; } else pings.push({ x: p.x, y: p.y, t: 1.4 });
  if (inView(p.x, p.y, 60) && chance(0.5)) spawnP({ kind: 'spark', x: p.x + Math.cos(v.tur) * 26, y: p.y + Math.sin(v.tur) * 26, vx: Math.cos(v.tur) * 200, vy: Math.sin(v.tur) * 200, drag: 6, life: 0.08, size: 5, color: '#ffd27a', layer: 1 });
  v.heat += MINIGUN.heat;
  if (v.heat >= 1) { v.heat = 1; v.over = MINIGUN.lock; v.spin = 0; Sfx.play('overheat', pv ? null : p.x, pv ? null : p.y, 1, 1400); if (drv === player && !game.demo) toast(Lg('미니건 과열 — 식는 중', 'Minigun overheated — cooling'), '#ff9a5c'); }
}

// ---------- 봇: 물길 찾기 (150 격자, 목적지에서 거꾸로 퍼지는 거리장) ----------
const BN_C = 150, BN_N = Math.ceil(WORLD / BN_C);
function boatGrid() {
  if (world.boatGrid) return world.boatGrid;
  const g = new Uint8Array(BN_N * BN_N);
  for (let j = 0; j < BN_N; j++) for (let i = 0; i < BN_N; i++) {
    const x = (i + 0.5) * BN_C, y = (j + 0.5) * BN_C;
    let w = 0; for (const [dx, dy] of [[0, 0], [-40, 0], [40, 0], [0, -40], [0, 40]]) if (waterUnder(x + dx, y + dy)) w++;
    g[j * BN_N + i] = w >= 3 && x > 200 && y > 200 && x < WORLD - 200 && y < WORLD - 200 ? 1 : 0;
  }
  return (world.boatGrid = g);
}
function boatField(tx, ty) {
  const g = boatGrid(), N = BN_N, D = new Int16Array(N * N).fill(-1), q = new Int32Array(N * N);
  let ti = clamp(Math.floor(tx / BN_C), 0, N - 1), tj = clamp(Math.floor(ty / BN_C), 0, N - 1), t = -1, bd = 1e9;
  for (let r = 0; r < 44 && t < 0; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;   // 고리 테두리만
    const i = ti + di, j = tj + dj; if (i < 0 || j < 0 || i >= N || j >= N || !g[j * N + i]) continue;
    const d = di * di + dj * dj; if (d < bd) { bd = d; t = j * N + i; }
  }
  if (t < 0) return null;
  let h = 0, e = 0; q[e++] = t; D[t] = 0;
  while (h < e) {
    const k = q[h++], i = k % N, j = (k / N) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const n = jj * N + ii; if (g[n] && D[n] < 0) { D[n] = D[k] + 1; q[e++] = n; } }
  }
  return { D, t, x: (t % N + 0.5) * BN_C, y: (((t / N) | 0) + 0.5) * BN_C };
}
// 거리장을 따라 다음 지점 (두 칸 앞)
function boatNext(F, x, y) {
  const N = BN_N; let i = clamp(Math.floor(x / BN_C), 0, N - 1), j = clamp(Math.floor(y / BN_C), 0, N - 1);
  if (F.D[j * N + i] < 0) {   // 지금 칸이 물길 밖(해안 가까이): 가장 가까운 물길 칸으로
    let best = -1, bi = i, bj = j;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const d = F.D[jj * N + ii]; if (d >= 0 && (best < 0 || d < best)) { best = d; bi = ii; bj = jj; } }
    return best < 0 ? { x: F.x, y: F.y } : { x: (bi + 0.5) * BN_C, y: (bj + 0.5) * BN_C };
  }
  for (let s = 0; s < 2; s++) {
    let best = F.D[j * N + i], bi = i, bj = j;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const d = F.D[jj * N + ii]; if (d >= 0 && d < best) { best = d; bi = ii; bj = jj; } }
    i = bi; j = bj;
  }
  return { x: (i + 0.5) * BN_C, y: (j + 0.5) * BN_C };
}
// ---------- 연결된 땅·도로·다리 인지 (섬 간 이동 판별 및 연안 우회 필드) ----------
const LN_C = 100, LN_N = Math.ceil(WORLD / LN_C);
function landNavGrid() {
  if (world.landNav) return world.landNav;
  const walk = new Uint8Array(LN_N * LN_N), comp = new Uint16Array(LN_N * LN_N);
  const mark = (x, y, v) => {
    const i = clamp(Math.floor(x / LN_C), 0, LN_N - 1), j = clamp(Math.floor(y / LN_C), 0, LN_N - 1);
    if (walk[j * LN_N + i] < v) walk[j * LN_N + i] = v;
  };
  for (let j = 0; j < LN_N; j++) for (let i = 0; i < LN_N; i++) {
    const x = (i + 0.5) * LN_C, y = (j + 0.5) * LN_C;
    if (!world.landF || !seaAt(x, y) || onBridge(x, y)) walk[j * LN_N + i] = 1;
  }
  for (const br of world.bridges) {
    if (br.pier) continue;
    const span = br.len + 100, c = Math.cos(br.angle), s = Math.sin(br.angle), n = Math.max(2, Math.ceil(span / 35));
    for (let k = 0; k <= n; k++) {
      const t = (k / n - 0.5) * span;
      mark(br.x + c * t, br.y + s * t, 2);
    }
  }
  for (const seg of world.roadSegs) {
    const L = dist(seg.a.x, seg.a.y, seg.b.x, seg.b.y), n = Math.max(1, Math.ceil(L / 45));
    for (let k = 0; k <= n; k++) {
      const x = lerp(seg.a.x, seg.b.x, k / n), y = lerp(seg.a.y, seg.b.y, k / n);
      if (!world.landF || !seaAt(x, y) || onBridge(x, y)) mark(x, y, 2);
    }
  }
  const q = new Int32Array(LN_N * LN_N);
  let cid = 0;
  for (let k = 0; k < LN_N * LN_N; k++) {
    if (!walk[k] || comp[k]) continue;
    cid++;
    let h = 0, t = 0;
    q[t++] = k; comp[k] = cid;
    while (h < t) {
      const cur = q[h++], i = cur % LN_N, j = (cur / LN_N) | 0;
      if (i > 0 && walk[cur - 1] && !comp[cur - 1]) { comp[cur - 1] = cid; q[t++] = cur - 1; }
      if (i < LN_N - 1 && walk[cur + 1] && !comp[cur + 1]) { comp[cur + 1] = cid; q[t++] = cur + 1; }
      if (j > 0 && walk[cur - LN_N] && !comp[cur - LN_N]) { comp[cur - LN_N] = cid; q[t++] = cur - LN_N; }
      if (j < LN_N - 1 && walk[cur + LN_N] && !comp[cur + LN_N]) { comp[cur + LN_N] = cid; q[t++] = cur + LN_N; }
    }
  }
  return (world.landNav = { walk, comp });
}
function landRegionStrict(x, y) {
  if (!world.landF) return 1;
  const g = landNavGrid(), i = clamp(Math.floor(x / LN_C), 0, LN_N - 1), j = clamp(Math.floor(y / LN_C), 0, LN_N - 1);
  if (g.comp[j * LN_N + i]) return g.comp[j * LN_N + i];
  if (coastDist(x, y) >= -20 || onBridge(x, y)) {
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj;
      if (ii >= 0 && jj >= 0 && ii < LN_N && jj < LN_N && g.comp[jj * LN_N + ii]) return g.comp[jj * LN_N + ii];
    }
  }
  return 0;
}
function landRegionNear(x, y, maxR = 5) {
  if (!world.landF) return 1;
  const r0 = landRegionStrict(x, y);
  if (r0) return r0;
  const g = landNavGrid(), i0 = clamp(Math.floor(x / LN_C), 0, LN_N - 1), j0 = clamp(Math.floor(y / LN_C), 0, LN_N - 1);
  for (let r = 1; r <= maxR; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    const ii = i0 + di, jj = j0 + dj;
    if (ii >= 0 && jj >= 0 && ii < LN_N && jj < LN_N && g.comp[jj * LN_N + ii]) return g.comp[jj * LN_N + ii];
  }
  return 0;
}
function sameLandRegion(ax, ay, bx, by) {
  if (!world.landF) return true;
  const ra = landRegionStrict(ax, ay), rb = landRegionStrict(bx, by);
  return ra > 0 && ra === rb;
}
function seaBetween(ax, ay, bx, by) {
  if (!world.landF) return false;
  const d = dist(ax, ay, bx, by);
  const n = Math.max(2, Math.ceil(d / 90));
  for (let k = 1; k < n; k++) {
    const x = lerp(ax, bx, k / n), y = lerp(ay, by, k / n);
    if (seaAt(x, y) && !onBridge(x, y) && coastDist(x, y) < -25) return true;
  }
  return false;
}
function needSeaCross(ax, ay, bx, by) {
  if (!world.landF) return false;
  return !sameLandRegion(ax, ay, bx, by);
}
function landField(tx, ty) {
  const g = landNavGrid(), N = LN_N, ti = clamp(Math.floor(tx / LN_C), 0, N - 1), tj = clamp(Math.floor(ty / LN_C), 0, N - 1);
  let t = -1, bd = 1e9;
  for (let r = 0; r <= 6 && t < 0; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    const i = ti + di, j = tj + dj;
    if (i < 0 || j < 0 || i >= N || j >= N || !g.walk[j * N + i]) continue;
    const d = di * di + dj * dj;
    if (d < bd) { bd = d; t = j * N + i; }
  }
  if (t < 0) return null;
  const D = new Int32Array(N * N).fill(-1);
  const buckets = [[t], [], [], []];
  D[t] = 0;
  let b = 0, empty = 0;
  while (empty < 4) {
    const q = buckets[b & 3];
    if (!q.length) { b++; empty++; continue; }
    empty = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const k = q[qi];
      if (D[k] !== b) continue;
      const i = k % N, j = (k / N) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const n = jj * N + ii, w = g.walk[n];
        if (!w) continue;
        const nd = b + (w >= 2 ? 2 : 3);
        if (D[n] < 0 || nd < D[n]) { D[n] = nd; buckets[nd & 3].push(n); }
      }
    }
    q.length = 0;
    b++;
  }
  return { D, t, x: (t % N + 0.5) * LN_C, y: (((t / N) | 0) + 0.5) * LN_C };
}
function landNext(F, x, y, steps = 5) {
  if (!F) return null;
  const N = LN_N;
  let i = clamp(Math.floor(x / LN_C), 0, N - 1), j = clamp(Math.floor(y / LN_C), 0, N - 1);
  if (F.D[j * N + i] < 0) {
    let best = -1, bi = i, bj = j;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
      const d = F.D[jj * N + ii];
      if (d >= 0 && (best < 0 || d < best)) { best = d; bi = ii; bj = jj; }
    }
    if (best < 0) return null;
    i = bi; j = bj;
  }
  for (let s = 0; s < steps; s++) {
    let best = F.D[j * N + i], bi = i, bj = j;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
      const d = F.D[jj * N + ii];
      if (d >= 0 && d < best) { best = d; bi = ii; bj = jj; }
    }
    if (bi === i && bj === j) break;
    i = bi; j = bj;
  }
  return { x: (i + 0.5) * LN_C, y: (j + 0.5) * LN_C };
}

// 목적지까지 물을 많이 건너야 하는지 (직선상 바다 비율)
function waterBetween(ax, ay, bx, by) {
  const n = Math.max(2, Math.ceil(dist(ax, ay, bx, by) / 120)); let w = 0;
  for (let k = 1; k < n; k++) if (seaAt(lerp(ax, bx, k / n), lerp(ay, by, k / n))) w++;
  return w * dist(ax, ay, bx, by) / n;
}
// 배를 탈지: 물에 빠졌거나, 작은 섬에 있거나, 끊긴 섬(해협/바다)을 건너야 하거나, 섬 보물을 노릴 때
function aiWantBoat(e, dest) {
  if (!world.landF) return false;
  if (e.inWater && seaAt(e.x, e.y)) return true;
  if (!onMainland(e.x, e.y)) return true;
  if (dest && (needSeaCross(e.x, e.y, dest.x, dest.y) || !onMainland(dest.x, dest.y) || waterBetween(e.x, e.y, dest.x, dest.y) > 900)) return true;
  return false;
}
function aiPickBoat(e, dest) {
  const ai = e.ai, armed = isArmed(e), aggressive = armed && ai.aggro > 0.55 && e.hp > 55;
  const mustCross = !!(dest && needSeaCross(e.x, e.y, dest.x, dest.y)) || !onMainland(e.x, e.y) || (e.inWater && seaAt(e.x, e.y));
  let want = aiWantBoat(e, dest), goal = dest;
  // 작은 섬의 보물 상자: 해안 가까이 있고 싸울 준비가 됐으면 배로 노림
  if (!want && armed && e.hp > 60 && coastDist(e.x, e.y) < 700 && chance(0.5)) {
    for (const c of world.caches) if (c.kind === 'treasure' && !c.opened && !c.by && dist(e.x, e.y, c.x, c.y) < 3200 && inZoneSafe(c.x, c.y)) { want = true; goal = { x: c.x, y: c.y }; break; }
  }
  const myReg = landRegionStrict(e.x, e.y);
  let bv = null, bd = mustCross ? 3200 : want ? 900 : aggressive && chance(0.6) ? 1000 : 0;
  for (const v of vehicles) {
    if (v.dead || v.driver || !(isBoat(v) || (mustCross && isHover(v))) || v.hp < VEHICLES[v.type].hp * 0.35 || v.fuel < 0.08) continue;
    if (!want && v.type !== 'gunboat') continue;
    if (myReg > 0 && landRegionNear(v.x, v.y, 5) !== myReg && waterBetween(e.x, e.y, v.x, v.y) > 260) continue;
    const d = dist(e.x, e.y, v.x, v.y);
    if (d < bd && !entities.some(o => o !== e && o.ai && o.ai.vehGo === v)) { bd = d; bv = v; }
  }
  return bv ? { v: bv, dest: want ? goal : null } : null;
}
// 미니건 보트 순찰 지점: 안전 구역 안쪽 해안 바다
function pickPatrolDest(e) {
  const Z = zone, cx = Z.state === 'done' ? Z.x : Z.nx, cy = Z.state === 'done' ? Z.y : Z.ny, r = Math.min(Z.r, (Z.state === 'done' ? Z.r : Z.nr) + 600);
  for (let i = 0; i < 40; i++) { const p = randInCircle(e.x, e.y, 1600), d = coastDist(p.x, p.y); if (d < -150 && d > -520 && dist(p.x, p.y, cx, cy) < r) return p; }
  return null;
}
// 봇 배 운전. aiDrive 대신 실행 (배일 때)
function aiBoatDrive(e, dt) {
  const ai = e.ai, v = e.vehicle, D = VEHICLES[v.type], dr = ai.drive || (ai.drive = { thr: 0, steer: 0, brake: false });
  const sp = Math.hypot(v.vx, v.vy), T = ai.target;
  dr.fire = false; dr.aim = null;
  ai.landT = v.onWater ? 0 : (ai.landT || 0) + dt;
  if (v.fuel <= 0 || v.hp < D.hp * 0.25 || (ai.landT > 1.2 && game.time - ai.vehT > 2)) { aiLeaveVehicle(e); ai.boatDest = null; return; }
  if (D.gun && !ai.boatDest && (!ai.patrol || dist(v.x, v.y, ai.patrol.x, ai.patrol.y) < 220)) { ai.patrol = pickPatrolDest(e); if (!ai.patrol) { aiLeaveVehicle(e); return; } }
  if (D.gun && (game.time - ai.vehT > 70 || ai.zoneUrgent) && !(T && ai.visible)) { aiLeaveVehicle(e); return; }   // 순찰은 잠깐만, 자기장이 오면 뭍으로
  let dest = ai.zoneUrgent && ai.zoneDest ? ai.zoneDest : (ai.boatDest || (D.gun ? ai.patrol : null) || ai.driveDest || pickDriveDest(e));
  // 미니건: 보이는 적을 쏘며 해안을 따라 돈다
  if (D.gun && T && T.alive && ai.visible) {
    const d = dist(v.x, v.y, T.x, T.y);
    if (d < 1000) {
      const lead = clamp(d / GUNS.minigun.speed, 0, 0.6) * ai.lead;
      dr.aim = Math.atan2(T.y + (T.vy || 0) * lead - v.y, T.x + (T.vx || 0) * lead - v.x) + (Math.random() - 0.5) * ai.aimErr;
      dr.fire = (v.heat || 0) < 0.86 && Math.abs(angDiff(v.tur || v.angle, dr.aim)) < 0.25 && hasLOS(v.x, v.y, T.x, T.y);
      if (d < 700) { const a = Math.atan2(T.y - v.y, T.x - v.x) + Math.PI / 2 * (ai.avoidSide || 1); dest = { x: v.x + Math.cos(a) * 400, y: v.y + Math.sin(a) * 400 }; }
    }
  } else if (!D.gun && T && T.alive && ai.visible && dist(e.x, e.y, T.x, T.y) < 420 && isArmed(e) && !v.onWater) { aiLeaveVehicle(e); return; }
  // 목적지 섬/해안에 닿으면 내림 (같은 땅덩어리에 오르거나 목적지 가까이 도착했을 때만)
  const dd = dist(v.x, v.y, dest.x, dest.y);
  if (!D.gun && (dd < 260 || (!v.onWater && (dd < 900 || (dest && sameLandRegion(v.x, v.y, dest.x, dest.y)))))) { aiLeaveVehicle(e); ai.boatDest = null; return; }
  ai.pathCd -= dt;
  if ((!ai.boatF || ai.pathCd <= 0 || dist(ai.boatFX, ai.boatFY, dest.x, dest.y) > 200) && nav.budget < 22000) {
    ai.boatF = boatField(dest.x, dest.y); ai.boatFX = dest.x; ai.boatFY = dest.y; ai.pathCd = 1.5; nav.budget += 1500;
  }
  let w = ai.boatF ? boatNext(ai.boatF, v.x, v.y) : dest;
  if (ai.boatF && dist(v.x, v.y, ai.boatF.x, ai.boatF.y) < 200) w = dest;   // 마지막 물 칸: 바로 해안으로
  let want = Math.atan2(w.y - v.y, w.x - v.x);
  const probe = a => !raycast(v.x, v.y, v.x + Math.cos(a) * (70 + sp * 0.5), v.y + Math.sin(a) * (70 + sp * 0.5));
  if (!probe(v.angle) && Math.abs(angDiff(v.angle, want)) < 0.9) want = v.angle + (probe(v.angle - 0.6) ? -0.8 : 0.8);
  const diff = angDiff(v.angle, want);
  if (ai.revT > 0) { ai.revT -= dt; dr.thr = -1; dr.steer = -Math.sign(diff || 1); dr.brake = false; return; }
  dr.steer = clamp(diff * 2.4, -1, 1);
  dr.thr = Math.abs(diff) > 1.2 ? 0.4 : 1;
  dr.brake = false;
  dr.boost = !D.gun && Math.abs(diff) < 0.25 && dd > 900 && (v.boostOn ? v.boost > 5 : v.boost > 40);
  ai.chkT -= dt;
  if (ai.chkT <= 0) {
    ai.chkT = 1.1;
    if (dist(v.x, v.y, ai.chkX, ai.chkY) < 30) { ai.driveStuck++; ai.revT = 0.8; ai.avoidSide = -(ai.avoidSide || 1); }
    else ai.driveStuck = Math.max(0, ai.driveStuck - 1);
    if (ai.driveStuck >= 4) { aiLeaveVehicle(e); return; }
    ai.chkX = v.x; ai.chkY = v.y;
  }
}
