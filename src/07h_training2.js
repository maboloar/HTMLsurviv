// ============================================================
// 훈련장 확장 (v6.5): 랠리 코스(랩 기록) · 지뢰 트랙 · 차량 사격장 · 궤도 레이저 관제소 · 30초 사격 도전
// 기록(랩 · 코스 · 도전 최고점)은 Store 'trBest'에만 저장 (경기 통계와 무관)
// ============================================================
const TR_RALLY_BOX = { x: 320, y: 4860, w: 2600, h: 2940 };
const TR_EXTRA_STATIONS = () => [
  { id: 'rally', ...TR_RALLY_BOX, name: Lg('랠리 코스', 'RALLY TRACK'), tip: Lg('관문 순서대로 · 랩 기록', 'Gates in order · lap time') },
  { id: 'minetrack', x: 3780, y: 2170, w: 3000, h: 360, name: Lg('지뢰 트랙', 'MINE TRACK'), tip: Lg('대전차 지뢰 길', 'Anti-tank mine road') },
  { id: 'vrange', x: 6800, y: 2950, w: 1250, h: 1950, name: Lg('차량 사격장', 'VEHICLE RANGE'), tip: Lg('무장 차량 사격 · VEH 패드 F: 타임어택', 'Armed vehicle shooting · F on VEH pad: time attack') },
  { id: 'uplink', x: 7130, y: 5250, w: 540, h: 420, name: Lg('궤도 레이저', 'ORBITAL LASER'), tip: Lg('F 위성 조종', 'F to steer the satellite') },
];
const TR_CHAL_PAD = { x: 4100, y: 4205, r: 40 };
const TR_CHAL_TIME = 30;
const TR_VCHAL_PAD = { x: 6880, y: 3920, r: 42 };
const TR_VCHAL_WAVES = [['jeep', 150], ['sports', 225], ['mgtruck', 135], ['apc', 100]];
// 랠리 코스 중심선: 위쪽 도로 연결부(2580, 6160)를 출발점(index 0)으로 두고 테크니컬 S자·헤어핀·고속 직선·점프 구성
function trRallyPts() {
  const C = [[2580, 6160], [2540, 5580], [2180, 5140], [1540, 5100], [940, 5360], [1420, 5820], [720, 6060], [600, 6720], [940, 7420], [1660, 7540], [2320, 7280], [2580, 6740]];
  const n = C.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = C[(i - 1 + n) % n], p1 = C[i], p2 = C[(i + 1) % n], p3 = C[(i + 2) % n];
    const steps = Math.max(4, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 55));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  out.push({ x: out[0].x, y: out[0].y });
  return out;
}
function trTangent(P, i) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return Math.atan2(b.y - a.y, b.x - a.x); }
// 코스: 관문 목록 (0번 = 출발). loop면 0번으로 돌아와야 한 바퀴
function trCourses() {
  if (TRAIN && TRAIN.courses) return TRAIN.courses;
  const P = trRallyPts(), n = P.length - 1, G = [];
  for (let k = 0; k < 9; k++) { const i = Math.round(k * n / 9); G.push({ x: P[i].x, y: P[i].y, a: trTangent(P, i) }); }
  const out = [
    { id: 'rally', veh: true, loop: true, r: 140, w: 210, gates: G, name: Lg('랠리 코스', 'Rally track') },
  ];
  if (TRAIN) TRAIN.courses = out;
  return out;
}
// 나무·덤불을 놓지 않을 곳 (훈련 구역과 길)
function trKeepClear(x, y) {
  for (const s of TR_STATIONS()) if (x > s.x - 120 && x < s.x + s.w + 120 && y > s.y - 120 && y < s.y + s.h + 120) return true;
  const r = roadInfo(x, y); if (r.d < r.w / 2 + 70) return true;
  for (const L of world.lakes) if (dist(x, y, L.x, L.y) < L.R + 80) return true;
  return false;
}
// 지형 (genTrainingLayout에서 부름)
function trLayoutExtra() {
  // 랠리 코스 + 주행 코스와 잇는 흙길 (0번 출발점 2580,6160에 접속)
  const P = trRallyPts();
  addRoad(P, 170, 'dirt');
  addRoad([{ x: 3450, y: 6220 }, { x: 3020, y: 6180 }, { x: P[0].x, y: P[0].y }], 140, 'dirt');
  const ramp = (i, len) => { const a = trTangent(P, i); world.ramps.push({ x: P[i].x, y: P[i].y, a, len: len || 92, wid: 128 }); };
  ramp(Math.round(P.length * 0.11)); ramp(Math.round(P.length * 0.30)); ramp(Math.round(P.length * 0.56)); ramp(Math.round(P.length * 0.77)); ramp(Math.round(P.length * 0.91), 82);
  // 코너 바깥/안쪽 모래주머니 연석 (주행로 여유 확보)
  for (const idxF of [0.18, 0.39, 0.49, 0.65, 0.83]) {
    const idx = Math.round(P.length * idxF), pt = P[idx], a = trTangent(P, idx);
    const ox = pt.x - Math.sin(a) * 114, oy = pt.y + Math.cos(a) * 114;
    if (roadInfo(ox, oy).d > 98) addObstacle(makeWall(ox - 24, oy - 12, 48, 24, 'sandbag'));
  }
  // 지뢰 트랙 고리: 서쪽 진입로 → 북쪽 지뢰 길 → 동쪽 복귀로 → 기지
  addRoad([{ x: 3850, y: 4700 }, { x: 3850, y: 2350 }], 130, 'dirt');
  addRoad([{ x: 3850, y: 2350 }, { x: 6700, y: 2350 }], 170, 'dirt');
  addRoad([{ x: 6700, y: 2350 }, { x: 6700, y: 5050 }, { x: 4570, y: 5050 }], 130, 'dirt');
  // 차량 사격장: 길 동쪽 들판, 모래주머니 둑
  for (const [x, y] of [[7050, 3060], [7050, 4700]]) addObstacle(makeWall(x, y, 900, 26, 'sandbag'));
  addObstacle(makeWall(8000, 3060, 26, 1666, 'mwall'));
  // 궤도 레이저 관제소
  buildBuilding('command', 7230, 5330, 0);
}
// 사람·물건 (trainingPopulate에서 부름)
function trPopulateExtra() {
  // 지뢰 트랙: 길 위는 대전차, 갓길은 대인
  for (let x = 4150, k = 0; x <= 6450; x += 140, k++) TRAIN.mineSlots.push({ type: 'atmine', x: x + rand(-25, 25), y: 2350 + (k % 2 ? 42 : -42) + rand(-18, 18), t: 0 });
  for (let x = 4100, k = 0; x <= 6500; x += 120, k++) TRAIN.mineSlots.push({ type: 'mine', x: x + rand(-30, 30), y: 2350 + (k % 2 ? 1 : -1) * rand(100, 150), t: 0 });
  // 차량 사격장 표적
  [[7200, 3250, 350], [7480, 3550, 650], [7820, 3900, 1000, true], [7300, 4250, 600, true], [7700, 4550, 1000]].forEach(([x, y, d, armor]) => trMakeDummy(x, y, 'static', { dist: d, armor }));
  trMakeDummy(7100, 3720, 'rail', { x0: 7050, x1: 7900, spd: 170, dist: 700 });
  trMakeDummy(7900, 4050, 'rail', { x0: 7050, x1: 7900, spd: -260, dist: 900 });
  for (const [x, y] of [[7620, 3300], [7660, 3340], [7400, 4120], [7440, 4080]]) { const make = () => makeBarrel(x, y); TRAIN.obsSlots.push({ make, o: addObstacle(make()), t: 0 }); }
  // 사격 도전에 쓰는 사격장 표적
  TRAIN.rangeDummies = entities.filter(e => e.dummy && e.x >= 3990 && e.x <= 5010 && e.y >= 2960 && e.y <= 4150);
  for (const e of TRAIN.rangeDummies) e.dummy.range = true;
  TRAIN.run = null; TRAIN.chal = null; TRAIN.vchal = null;
  TRAIN.bestT = Store.get('trBest', {}) || {};
  delete TRAIN.bestT.rally;
  TRAIN.rallyLast = null;
}
function trSaveBest(k, v, lower) {
  const B = TRAIN.bestT, old = B[k];
  if (old == null || (lower ? v < old : v > old)) {
    B[k] = v;
    if (k !== 'rally') { const sv = Object.assign({}, B); delete sv.rally; Store.set('trBest', sv); }
    return true;
  }
  return false;
}
function trFmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(2); }

// ---------- 코스 기록 ----------
function trUpdateCourses(dt) {
  const p = player, v = p.vehicle, pos = v || p;
  const R = TRAIN.run;
  if (R) {
    const c = R.c;
    R.t += dt;
    if (c.id === 'rally' && (pos.x < TR_RALLY_BOX.x || pos.x > TR_RALLY_BOX.x + TR_RALLY_BOX.w || pos.y < TR_RALLY_BOX.y || pos.y > TR_RALLY_BOX.y + TR_RALLY_BOX.h)) {
      TRAIN.run = null;
      TRAIN.runOff = null; TRAIN.runOffT = 0;
      toast(Lg('랠리 구역을 벗어나 기록 측정을 종료했습니다', 'Left rally zone — timer stopped'), '#ff9f6b');
      return;
    }
    if (!p.alive || (c.veh ? !v : !!v) || R.t > 300) { TRAIN.run = null; toast(Lg(`${c.name} 기록 취소`, `${c.name}: run cancelled`), '#ff9f6b'); return; }
    const gi = R.i % c.gates.length, g = c.gates[gi];
    if (dist2(pos.x, pos.y, g.x, g.y) < c.r * c.r) {
      R.i++; R.splitT = game.time;
      const done = c.loop ? gi === 0 : R.i >= c.gates.length;
      if (!done) { Sfx.play('ui'); return; }
      const nb = trSaveBest(c.id, R.t, true);
      if (c.id === 'rally') TRAIN.rallyLast = R.t;
      Sfx.play(nb ? 'win' : 'target');
      announce(c.loop ? Lg(`${R.lap}바퀴  ${trFmt(R.t)}${nb ? '  ·  최고 기록!' : ''}`, `Lap ${R.lap}  ${trFmt(R.t)}${nb ? '  ·  New best!' : ''}`) : Lg(`완주  ${trFmt(R.t)}${nb ? '  ·  최고 기록!' : ''}`, `Finished  ${trFmt(R.t)}${nb ? '  ·  New best!' : ''}`), nb ? '#ffcf5c' : '#9fe7ff', 3);
      R.last = R.t;
      if (c.loop) { R.lap++; R.t = 0; R.i = 1; } else TRAIN.run = null;
    }
    return;
  }
  if (!p.alive || p.state !== 'ground') return;
  for (const c of trCourses()) {
    if (c.veh !== !!v) continue;
    const g = c.gates[0];
    if (dist2(pos.x, pos.y, g.x, g.y) < c.r * c.r && (!TRAIN.runOff || TRAIN.runOff !== c.id || game.time > TRAIN.runOffT)) {
      TRAIN.run = { c, i: 1, t: 0, lap: 1, splitT: game.time, last: null };
      TRAIN.runOff = c.id; TRAIN.runOffT = game.time + 2;
      Sfx.play('ui'); toast(Lg(`${c.name} — 기록 시작`, `${c.name} — timer started`), '#ffcf5c');
      return;
    }
  }
}
// ---------- 30초 사격 도전 ----------
function trChalStart() {
  if (TRAIN.chal) return;
  TRAIN.chal = { t: TR_CHAL_TIME, score: 0, hits: 0, shown: 0, nextT: 1.2 };
  for (const e of TRAIN.rangeDummies) { e.state = 'down'; e.hp = 100; e.dummy.downT = 99; e.dummy.upT = 0; }
  announce(Lg('30초 사격 도전 — 나타나는 표적을 쓰러뜨리세요! 멀수록 점수가 큽니다', '30-second challenge — drop the pop-up targets! Farther = more points'), '#ffcf5c', 3);
  Sfx.play('siren');
}
function trChalEnd(quiet) {
  const C = TRAIN.chal; if (!C) return;
  TRAIN.chal = null;
  for (const e of TRAIN.rangeDummies) { e.state = e.dummy.kind === 'popup' ? 'down' : 'ground'; e.hp = 100; e.dummy.downT = 0; e.dummy.upT = 0; }
  if (quiet) return;
  const nb = trSaveBest('chal', C.score, false);
  announce(Lg(`도전 끝 — ${C.score}점 · 명중 ${C.hits}/${C.shown}${nb ? ' · 최고 기록!' : ''}`, `Challenge over — ${C.score} pts · ${C.hits}/${C.shown} hit${nb ? ' · New best!' : ''}`), nb ? '#ffcf5c' : '#9fe7ff', 4);
  Sfx.play(nb ? 'win' : 'target');
}
function trChalUpdate(dt) {
  const C = TRAIN.chal; if (!C) return;
  C.t -= dt; C.nextT -= dt;
  if (C.t <= 0) { trChalEnd(); return; }
  const up = TRAIN.rangeDummies.filter(e => e.state === 'ground').length;
  if (C.nextT <= 0 && up < 3) {
    const pool = TRAIN.rangeDummies.filter(e => e.state === 'down');
    if (pool.length) {
      const e = pick(pool), D = e.dummy;
      e.state = 'ground'; e.hp = 100; D.upT = 1.5 + (D.dist || 300) / 900; D.downT = 99; C.shown++;
      Sfx.play('ui', e.x, e.y, 0.5, 900);
    }
    C.nextT = rand(0.5, 0.95);
  }
}
// 표적이 쓰러짐 (도전 점수)
function trChalDown(t) {
  const C = TRAIN.chal; if (!C || !t.dummy.range) return;
  C.hits++; C.score += 100 + Math.round((t.dummy.dist || 300) / 5);
  t.dummy.downT = 99;
}
// ---------- 이동 차량 / 장갑차 파괴 타임어택 ----------
function trVehChalSpawn() {
  const V = TRAIN.vchal; if (!V) return;
  const [type, spd] = TR_VCHAL_WAVES[V.wave];
  const dir = V.wave % 2 ? -1 : 1, y0 = dir > 0 ? 3300 : 4500;
  const v = makeVehicle(type, 7480, y0, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  v.trTarget = true; v.fuel = 1; v.hpShowT = 99;
  vehicles.push(v);
  V.v = v; V.dir = dir; V.spd = spd;
}
function trVehChalStart() {
  if (TRAIN.vchal) return;
  TRAIN.vchal = { t: 0, wave: 0, v: null, dir: 1, spd: 150 };
  trVehChalSpawn();
  const nm = VEHICLES[TR_VCHAL_WAVES[0][0]].name;
  announce(Lg(`차량 파괴 타임어택! 이동 차량 4종(마지막 장갑차)을 파괴하세요 — 1/4 ${nm}`, `Vehicle Destruction Time Attack! Destroy 4 moving targets — 1/4 ${nm}`), '#ffcf5c', 3);
  Sfx.play('siren');
}
function trVehChalEnd(quiet) {
  const V = TRAIN.vchal; if (!V) return;
  TRAIN.vchal = null;
  if (V.v) { const i = vehicles.indexOf(V.v); if (i >= 0) vehicles.splice(i, 1); V.v.dead = true; }
  if (quiet) return;
  toast(Lg('차량 파괴 타임어택 중단', 'Vehicle Time Attack cancelled'), '#ff9f6b');
}
function trVehChalUpdate(dt) {
  const V = TRAIN.vchal; if (!V) return;
  V.t += dt;
  const v = V.v;
  if (!v || v.dead) {
    if (v) { const i = vehicles.indexOf(v); if (i >= 0) vehicles.splice(i, 1); }
    V.wave++;
    if (V.wave >= TR_VCHAL_WAVES.length) {
      const el = V.t, nb = trSaveBest('vchal', el, true);
      TRAIN.vchal = null;
      Sfx.play(nb ? 'win' : 'target');
      announce(Lg(`차량 파괴 완주  ${trFmt(el)}${nb ? '  ·  최고 기록!' : ''}`, `Vehicle Time Attack cleared  ${trFmt(el)}${nb ? '  ·  New best!' : ''}`), nb ? '#ffcf5c' : '#9fe7ff', 4);
      return;
    }
    trVehChalSpawn();
    const nm = VEHICLES[TR_VCHAL_WAVES[V.wave][0]].name;
    Sfx.play('target');
    toast(Lg(`웨이브 ${V.wave + 1}/${TR_VCHAL_WAVES.length}: ${nm}`, `Wave ${V.wave + 1}/${TR_VCHAL_WAVES.length}: ${nm}`), '#ffcf5c');
    return;
  }
  v.hpShowT = 99; v.fuel = 1;
  if (v.y > 4520) V.dir = -1; else if (v.y < 3280) V.dir = 1;
  const tx = 7480 + Math.sin(V.t * 1.35 + V.wave) * 140, dx = tx - v.x, dy = V.dir * V.spd;
  const a = Math.atan2(dy, dx * 2.2);
  v.angle = a; v.vx = Math.cos(a) * V.spd; v.vy = Math.sin(a) * V.spd; v.fwd = V.spd;
  v.x = clamp(v.x + v.vx * dt, 7180, 7860);
  v.y = clamp(v.y + v.vy * dt, 3240, 4560);
  v.wheel += v.fwd * dt * 0.12;
  if (V.t > 240) trVehChalEnd();
}
// F: 도전 시작대 (30초 사격 도전 + 차량 파괴 타임어택)
function trInteract(p) {
  if (!TRAIN || p.vehicle) return false;
  if (dist(p.x, p.y, TR_CHAL_PAD.x, TR_CHAL_PAD.y) <= TR_CHAL_PAD.r + 30) { if (TRAIN.chal) trChalEnd(); else trChalStart(); return true; }
  if (dist(p.x, p.y, TR_VCHAL_PAD.x, TR_VCHAL_PAD.y) <= TR_VCHAL_PAD.r + 30) { if (TRAIN.vchal) trVehChalEnd(); else trVehChalStart(); return true; }
  return false;
}
function trPrompt(p) {
  if (!TRAIN || p.vehicle) return null;
  if (dist(p.x, p.y, TR_CHAL_PAD.x, TR_CHAL_PAD.y) <= TR_CHAL_PAD.r + 30) {
    const b = TRAIN.bestT.chal;
    return TRAIN.chal ? { msg: Lg('[F] 도전 그만두기', '[F] Stop the challenge'), col: '#ff9f6b' } : { msg: Lg('[F] 30초 사격 도전', '[F] 30-second shooting challenge'), col: '#ffcf5c', sub: b != null ? Lg(`최고 ${b}점`, `Best ${b} pts`) : '' };
  }
  if (dist(p.x, p.y, TR_VCHAL_PAD.x, TR_VCHAL_PAD.y) <= TR_VCHAL_PAD.r + 30) {
    const b = TRAIN.bestT.vchal;
    return TRAIN.vchal ? { msg: Lg('[F] 차량 타임어택 중단', '[F] Stop Vehicle Time Attack'), col: '#ff9f6b' } : { msg: Lg('[F] 차량 파괴 타임어택 (4웨이브)', '[F] Vehicle Time Attack (4 waves)'), col: '#ffcf5c', sub: b != null ? Lg(`최고 ${trFmt(b)}`, `Best ${trFmt(b)}`) : '' };
  }
  return null;
}
function trExtraUpdate(dt) {
  trChalUpdate(dt);
  trVehChalUpdate(dt);
  trUpdateCourses(dt);
  const v = player && player.vehicle;
  if (v && VEHICLES[v.type].wpn) v.load = VEH_WPN[VEHICLES[v.type].wpn].load;   // 무장 차량 탑재 탄 무한
}
function trExtraReset() { TRAIN.run = null; trChalEnd(true); trVehChalEnd(true); }

// ---------- 그리기 ----------
function drawTrainingExtra() {
  const R = TRAIN.run;
  // 랠리 코스 방향 화살표·코너 연석 디테일
  if (inView(TR_RALLY_BOX.x + TR_RALLY_BOX.w / 2, TR_RALLY_BOX.y + TR_RALLY_BOX.h / 2, TR_RALLY_BOX.w)) {
    const P = TRAIN.rallyPts || (TRAIN.rallyPts = trRallyPts());
    for (let i = 4; i < P.length - 4; i += 6) {
      const pt = P[i]; if (!inView(pt.x, pt.y, 120)) continue;
      const a = trTangent(P, i), c = Math.cos(a), s = Math.sin(a);
      // 붉은/흰색 트랙 가장자리 연석 블록
      const edge = (i % 12 === 4) ? 1 : -1;
      const cx = pt.x - s * 86 * edge, cy = pt.y + c * 86 * edge;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = (i / 6) % 2 ? 'rgba(229,72,77,0.52)' : 'rgba(240,242,245,0.55)';
      ctx.fillRect(-14, -4, 28, 8);
      ctx.restore();
      if (i % 12 === 4) {
        ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(a);
        ctx.strokeStyle = 'rgba(255,207,92,0.32)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-7, -11); ctx.lineTo(7, 0); ctx.lineTo(-7, 11); ctx.stroke();
        ctx.restore();
      }
    }
  }
  for (const c of trCourses()) {
    c.gates.forEach((g, i) => {
      if (!inView(g.x, g.y, c.w)) return;
      const next = R && R.c === c && (R.i % c.gates.length) === i, start = i === 0;
      const nx = -Math.sin(g.a) * c.w / 2, ny = Math.cos(g.a) * c.w / 2;
      if (start) {
        // 체크무늬 출발선 + 바닥 작은 START 표시
        const n = 10;
        for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) {
          const t0 = k / n - 0.5, x = g.x + nx * 2 * t0 + Math.cos(g.a) * (r - 1) * 12, y = g.y + ny * 2 * t0 + Math.sin(g.a) * (r - 1) * 12;
          ctx.fillStyle = (k + r) % 2 ? 'rgba(255,255,255,0.78)' : 'rgba(20,20,20,0.68)';
          ctx.save(); ctx.translate(x, y); ctx.rotate(g.a); ctx.fillRect(0, 0, 12, c.w / n); ctx.restore();
        }
        if (c.id === 'rally') {
          ctx.save();
          ctx.translate(g.x - Math.cos(g.a) * 26, g.y - Math.sin(g.a) * 26);
          ctx.rotate(g.a + Math.PI / 2);
          ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(255,207,92,0.88)';
          ctx.fillText('START', 0, 0);
          ctx.restore();
        }
      } else {
        ctx.strokeStyle = next ? `rgba(255,207,92,${0.6 + 0.4 * Math.sin(game.time * 8)})` : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = next ? 6 : 3; ctx.setLineDash([14, 10]);
        ctx.beginPath(); ctx.moveTo(g.x - nx, g.y - ny); ctx.lineTo(g.x + nx, g.y + ny); ctx.stroke(); ctx.setLineDash([]);
      }
      for (const s of [-1, 1]) { ctx.fillStyle = next ? '#ffcf5c' : start ? '#ffffff' : 'rgba(255,255,255,0.55)'; circle(ctx, g.x + nx * s, g.y + ny * s, 9); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke(); }
      if (!start && !next) { ctx.font = `900 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText(String(i), g.x, g.y); }
    });
  }
  // 도전 시작대 (사격 도전 + 차량 파괴 타임어택)
  for (const [P, act, lbl0, lbl1] of [[TR_CHAL_PAD, !!TRAIN.chal, '30s', 'STOP'], [TR_VCHAL_PAD, !!TRAIN.vchal, 'VEH', 'STOP']]) {
    if (!inView(P.x, P.y, 60)) continue;
    ctx.fillStyle = act ? 'rgba(255,90,70,0.22)' : 'rgba(255,207,92,0.18)'; circle(ctx, P.x, P.y, P.r); ctx.fill();
    ctx.strokeStyle = act ? '#ff6b5a' : '#ffcf5c'; ctx.lineWidth = 3; circle(ctx, P.x, P.y, P.r); ctx.stroke();
    ctx.font = `900 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = act ? '#ff8d7a' : '#ffcf5c';
    ctx.fillText(act ? lbl1 : lbl0, P.x, P.y);
  }
  if (TRAIN.vchal && TRAIN.vchal.v && !TRAIN.vchal.v.dead) {
    const tv = TRAIN.vchal.v;
    if (inView(tv.x, tv.y, 120)) {
      ctx.strokeStyle = `rgba(255,207,92,${0.55 + 0.35 * Math.sin(game.time * 10)})`; ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]); circle(ctx, tv.x, tv.y, VEHICLES[tv.type].len * 0.68); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}
// 훈련장 판 아래: 코스 기록 · 도전 점수 · 차량 파괴 타임어택
function drawTrainingTopHud(x, y, w) {
  const R = TRAIN.run, C = TRAIN.chal, V = TRAIN.vchal;
  if (!R && !C && !V) {
    if (TRAIN.station && TRAIN.station.id === 'rally' && (TRAIN.bestT.rally != null || TRAIN.rallyLast != null)) {
      const h = 50, r = x + w - 10;
      panel(x, y, w, h, 4, 0.86);
      ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x, y, 3, h);
      txt(Lg('랠리 코스 · 이번 훈련 기록', 'RALLY TRACK · SESSION'), x + 12, y + 14, 10.5, 'rgba(255,255,255,0.6)', 'left', 800);
      if (TRAIN.bestT.rally != null) txt(Lg(`최고 ${trFmt(TRAIN.bestT.rally)}`, `Best ${trFmt(TRAIN.bestT.rally)}`), x + 12, y + 34, 16, '#ffcf5c', 'left', 900);
      if (TRAIN.rallyLast != null) txt(Lg(`지난 ${trFmt(TRAIN.rallyLast)}`, `Last ${trFmt(TRAIN.rallyLast)}`), r, y + 34, 12, '#9fe7ff', 'right', 800);
    }
    return;
  }
  const h = 50, r = x + w - 10;
  panel(x, y, w, h, 4, 0.86);
  ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x, y, 3, h);
  if (V) {
    const b = TRAIN.bestT.vchal, tv = V.v, D = tv ? VEHICLES[tv.type] : null;
    txt(Lg(`차량 파괴 · ${V.wave + 1}/${TR_VCHAL_WAVES.length}`, `VEH ATTACK · ${V.wave + 1}/${TR_VCHAL_WAVES.length}`) + (b != null ? Lg(` · 최고 ${trFmt(b)}`, ` · best ${trFmt(b)}`) : ''), x + 12, y + 14, 10.5, 'rgba(255,255,255,0.6)', 'left', 800);
    if (D) txt(`${D.name} ${Math.max(0, Math.ceil(tv.hp))}`, r, y + 14, 10.5, '#ffcf5c', 'right', 800);
    txt(trFmt(V.t), x + 12, y + 34, 19, '#ffffff', 'left', 900);
    if (tv && D) { ctx.fillStyle = '#ff6b6b'; ctx.fillRect(x + 3, y + h - 2, (w - 3) * clamp(tv.hp / D.hp, 0, 1), 2); }
    return;
  }
  if (C) {
    const b = TRAIN.bestT.chal;
    txt(Lg('사격 도전', 'CHALLENGE') + (b != null ? Lg(` · 최고 ${b}`, ` · best ${b}`) : ''), x + 12, y + 14, 10.5, 'rgba(255,255,255,0.6)', 'left', 800);
    txt(Lg(`명중 ${C.hits}/${C.shown}`, `Hits ${C.hits}/${C.shown}`), r, y + 14, 10.5, '#c9d1dc', 'right', 800);
    txt(`${C.score}`, x + 12, y + 34, 19, '#ffffff', 'left', 900);
    txt(`${Math.max(0, C.t).toFixed(1)}s`, r, y + 34, 19, C.t < 5 ? '#ff6b6b' : '#ffcf5c', 'right', 900);
    ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x + 3, y + h - 2, (w - 3) * clamp(C.t / TR_CHAL_TIME, 0, 1), 2);
    return;
  }
  const c = R.c, n = c.gates.length, done = c.loop ? (R.i - 1) % n : R.i - 1, b = TRAIN.bestT[c.id];
  txt(c.loop ? `${c.name} · ${Lg(R.lap + '바퀴', 'lap ' + R.lap)}` : c.name, x + 12, y + 14, 10.5, 'rgba(255,255,255,0.6)', 'left', 800);
  txt(Lg(`관문 ${done}/${c.loop ? n : n - 1}`, `Gate ${done}/${c.loop ? n : n - 1}`), r, y + 14, 10.5, '#c9d1dc', 'right', 800);
  txt(trFmt(R.t), x + 12, y + 34, 19, '#ffffff', 'left', 900);
  const sub = [b != null ? Lg(`최고 ${trFmt(b)}`, `Best ${trFmt(b)}`) : '', R.last != null ? Lg(`지난 ${trFmt(R.last)}`, `Last ${trFmt(R.last)}`) : ''].filter(Boolean).join('  ');
  if (sub) txt(sub, r, y + 35, 10.5, '#9fe7ff', 'right', 800);
  // 다음 관문 방향 (몸 둘레 화살표)
  const g = c.gates[R.i % n], pos = player.vehicle || player;
  if (dist(pos.x, pos.y, g.x, g.y) > c.r) ringArrow(worldToScreen(pos.x, pos.y, LEG_H), Math.atan2(g.y - pos.y, g.x - pos.x), player.vehicle ? 96 : 70, 'rgba(255,207,92,0.85)');
}
function drawTrainingMapExtra(toS, k) {
  for (const c of trCourses()) c.gates.forEach((g, i) => { const [gx, gy] = toS(g.x, g.y); ctx.fillStyle = i === 0 ? '#ffffff' : '#ffcf5c'; circle(ctx, gx, gy, i === 0 ? 4 : 2.5); ctx.fill(); });
  const [px, py] = toS(TR_CHAL_PAD.x, TR_CHAL_PAD.y); ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 1.5; circle(ctx, px, py, 4); ctx.stroke();
  const [vx, vy] = toS(TR_VCHAL_PAD.x, TR_VCHAL_PAD.y); ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 1.5; circle(ctx, vx, vy, 4); ctx.stroke();
}
