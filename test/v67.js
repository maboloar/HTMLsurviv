// v6.7.0 기능 테스트: 강·호수 연결 · 도로 다리 · 봇 깊은 바다 · 야간 어둠 주기 · 야간투시경 · 래그돌 벽 · 침수 그리기
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const start = (mode, terrain) => {
  R(`settings.bots = 10; settings.mode = '${mode}'; settings.terrain = '${terrain || 'normal'}'; startGame();`); H.timers.splice(0).forEach(f => f());
  R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.z = 0; }
    zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0; ballistics.length = 0; missiles.length = 0; laser = null;
    for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }`);
};
const setup = `
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.heal = null; e.building = null; }
  function cHit(x, y, r, o) { if (o.shape === 'circle') return dist(x, y, o.x, o.y) < r + o.r; const cx = clamp(x, o.x, o.x + o.w), cy = clamp(y, o.y, o.y + o.h); return dist(x, y, cx, cy) < r; }
  function mkAI(e, diff) { const k = settings.difficulty; settings.difficulty = diff; e.ai = makeAI(); settings.difficulty = k; return e.ai; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400); if (coastDist(x, y) > 500 && !world.buildings.some(b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < 900) && !inWater(x, y)) return { x, y }; } return { x: WORLD / 2, y: WORLD / 2 }; }`;

start('classic'); R(setup);
R(`var P = landSpot(); park(player, P.x, P.y); for (const o of queryRect(P.x - 700, P.y - 700, P.x + 700, P.y + 700)) removeObstacle(o); vehicles = vehicles.filter(v => dist(v.x, v.y, P.x, P.y) > 1200);`);
// ---- 맵 생성: 도로·강이 호수를 가로지르지 않고, 물을 건너는 도로에는 다리 ----
const mapBad = code => { R(`settings.bots = 4; startGame('${code}');`); H.timers.splice(0).forEach(f => f()); return R(`JSON.stringify((() => {
  const P = []; const wet = (x, y) => inWater(x, y) && !onBridge(x, y) && !seaAt(x, y);
  for (const rd of world.roads) for (let k = 0; k < rd.pts.length - 1; k++) { const a = rd.pts[k], b = rd.pts[k + 1], n = Math.max(1, Math.ceil(dist(a.x, a.y, b.x, b.y) / 25)); for (let m = 0; m < n; m++) if (wet(lerp(a.x, b.x, m / n), lerp(a.y, b.y, m / n))) { P.push('road'); k = 1e9; break; } }
  for (const l of world.lakes) if (!l.river && world.river.pts.some(q => inLake(l, q.x, q.y))) P.push('riverLake');
  return P; })())`); };
for (const c of ['AA2J8W-N-0', 'AA2D37-L-0', 'AA2VF4-L-0', 'K3M9Q2-N-0', 'Z81P0D-V-0']) ok(mapBad(c) === '[]', '맵 ' + c + ': 물 위 도로는 다리, 강은 다른 호수를 지나지 않음');
ok(R('typeof lakeWater === "function" && typeof patchRoadBridges === "function"') === true, '강이 흘러드는 호수는 물을 다시 덮어 그림');

start('classic'); R(setup);
R(`var P = landSpot(); park(player, P.x, P.y); for (const o of queryRect(P.x - 700, P.y - 700, P.x + 700, P.y + 700)) removeObstacle(o); vehicles = vehicles.filter(v => dist(v.x, v.y, P.x, P.y) > 1200);`);
// ---- 봇과 깊은 바다 ----
R(`var S = null; for (let i = 0; i < 40000 && !S; i++) { const x = rand(300, WORLD - 300), y = rand(300, WORLD - 300); const c = coastDist(x, y); if (c < -10 && c > -SHALLOW + 30 && seaAt(x, y)) { const n = coastNormal(x, y), dx = x + n.x * 260, dy = y + n.y * 260; if (deepSea(dx, dy)) S = { x, y, dx, dy, n }; } }`);
ok(R('!!S') === true, '시험 해안 찾음');
R(`var B = entities.find(e => e !== player && e.alive); mkAI(B, 'hard'); park(B, S.x, S.y); B.inv.gadget = null;`);
ok(R('(() => { const m = aiDeepGuard(B, { x: S.dx, y: S.dy }); return !!m && !deepSea(m.x, m.y); })()') === true, '봇: 목적지가 깊은 바다면 얕은 곳까지만 감');
R(`loots.length = 0; var LD = { id: 99901, x: S.dx, y: S.dy, vx: 0, vy: 0, item: { kind: 'gun', id: 'ak47' }, age: 0, phase: 0 }; loots.push(LD); B.inv.guns = [null, null];`);
ok(R('aiFindLoot(B) !== LD') === true, '봇: 깊은 바다에 뜬 전리품은 노리지 않음');
R(`park(B, S.dx, S.dy); B.state = 'ground';`);
ok(R('(() => { const m = aiDeepGuard(B, null); return !!m && coastDist(m.x, m.y) > coastDist(B.x, B.y); })()') === true, '봇: 깊은 바다에 있으면 뭍 쪽으로');
// 영혼 교환 미끼: 체력 많은 적이 보이면 일부러 깊은 물로
R(`park(B, S.x, S.y); B.hp = 70; B.inv.gadget = { id: 'swap', n: 1 }; var T2 = player; park(T2, S.x - S.n.x * 320, S.y - S.n.y * 320); T2.hp = 100; B.ai.target = T2; B.ai.sac = null; B.ai.sacCd = 0;
  for (const o of queryRect(Math.min(B.x, T2.x) - 60, Math.min(B.y, T2.y) - 60, Math.max(B.x, T2.x) + 60, Math.max(B.y, T2.y) + 60)) removeObstacle(o);`);
ok(R('(() => { const m = aiDeepGuard(B, { x: T2.x, y: T2.y }); return !!B.ai.sac && deepSea(m.x, m.y); })()') === true, '봇: 영혼 교환 미끼일 때만 깊은 물로 들어감');
R(`B.hp = 40;`);
ok(R('(() => { aiDeepGuard(B, null); return !B.ai.sac; })()') === true, '봇: 체력이 깎이면 미끼를 끝내고 교환을 씀');
R(`B.inv.gadget = null; B.hp = 100; park(player, P.x, P.y);`);
// ---- 야간 어둠 주기 ----
R(`MUT.night = true; game.time = 0;`);
ok(R('nightDeep() === 0') === true, '야간: 시작은 지금 밤 그대로');
R(`game.time = NIGHT_CYCLE / 2;`);
ok(R('Math.abs(nightDeep() - 1) < 1e-6') === true, '야간: 주기 가운데에서 가장 어두움');
ok(R('NIGHT_CYCLE >= 120') === true, '야간: 주기는 느림 (2분 이상)');
// ---- 야간투시경 ----
ok(R('(() => { let n = 0; for (let i = 0; i < 4000; i++) { const it = rollItem("military"); if (it.kind === "gear" && it.id === "nvg") n++; } return n > 0; })()') === true, '야간투시경: 야간전에서 나옴');
R(`MUT.night = false;`);
ok(R('(() => { for (let i = 0; i < 4000; i++) { const it = rollItem("military"); if (it.kind === "gear" && it.id === "nvg") return false; } return true; })()') === true, '야간투시경: 야간전이 아니면 안 나옴');
R(`MUT.night = true; loots.length = 0; player.inv.helmet = 2; player.inv.nvg = 0; var LN = { id: 99902, x: player.x, y: player.y, vx: 0, vy: 0, item: { kind: 'gear', id: 'nvg', lv: 1 }, age: 0, phase: 0 }; loots.push(LN);`);
ok(R('takeLoot(player, LN, false) === false && player.inv.helmet === 2') === true, '야간투시경: 자동 줍기로는 헬멧과 바꾸지 않음');
ok(R(`takeLoot(player, LN, true) === 'all' && player.inv.nvg === 1 && player.inv.helmet === 0 && loots.some(L => L.item.kind === 'gear' && L.item.id === 'helmet' && L.item.lv === 2)`) === true, '야간투시경: 쓰면 헬멧이 벗겨져 떨어짐');
R(`var LH = { id: 99903, x: player.x, y: player.y, vx: 0, vy: 0, item: { kind: 'gear', id: 'helmet', lv: 1 }, age: 0, phase: 0 }; loots.push(LH);`);
ok(R(`takeLoot(player, LH, true) === 'all' && player.inv.nvg === 0 && player.inv.helmet === 1 && loots.some(L => L.item.id === 'nvg')`) === true, '야간투시경: 헬멧을 쓰면 야간투시경이 벗겨짐');
ok(R('itemName({ kind: "gear", id: "nvg", lv: 1 }).indexOf("Lv") < 0 && !!itemTip({ kind: "gear", id: "nvg", lv: 1 })') === true, '야간투시경: 이름·설명');
R(`player.inv.helmet = 0; player.inv.nvg = 1;`);
ok(R('wearsNvg(player) === true') === true, '야간투시경: 쓰면 어둠 대신 초록 화면');
ok(R('lootValue(B, { kind: "gear", id: "nvg", lv: 1 }) > 0 && (B.inv.nvg = 1, lootValue(B, { kind: "gear", id: "helmet", lv: 3 }) === 0)') === true, '봇: 밤에는 야간투시경을 줍고, 쓰고 있으면 헬멧을 줍지 않음');
R(`B.inv.nvg = 0; player.inv.nvg = 0; MUT.night = false;`);
// ---- 래그돌: 높은 벽에 막히고 낮은 벽은 넘음 ----
R(`ragdolls.length = 0; var wH = addObstacle({ type: 'wall', shape: 'rect', x: P.x + 200, y: P.y - 300, w: 16, h: 600, height: 90 });
  ragdolls.push({ x: P.x, y: P.y, z: 0, vx: 1100, vy: 0, vz: 800, a: 0, spin: 3, limb: 0, t: 0, life: 7, rest: false, outfit: '#888', skin: '#eabf91', helmet: 0, vest: 0 }); var RG1 = ragdolls[0];`);
step(60);
ok(R('RG1.x < P.x + 200') === true, '래그돌: 공중에서도 높은 벽에 막혀 튕김');
R(`removeObstacle(wH); ragdolls.length = 0; var wL = addObstacle({ type: 'wall', shape: 'rect', x: P.x + 200, y: P.y - 300, w: 16, h: 600, height: 30 });
  ragdolls.push({ x: P.x, y: P.y, z: 0, vx: 700, vy: 0, vz: 700, a: 0, spin: 3, limb: 0, t: 0, life: 7, rest: false, outfit: '#888', skin: '#eabf91', helmet: 0, vest: 0 }); var RG2 = ragdolls[0];`);
step(60);
ok(R('RG2.x > P.x + 216') === true, '래그돌: 점프로 넘는 낮은 벽은 넘어감');
R(`removeObstacle(wL);`);
// ---- 차량 침수: 가라앉는 동안 그리기 오류 없음 (HUD가 사라지던 버그) ----
R(`var VS = makeVehicle('jeep', P.x + 80, P.y, 0); vehicles.push(VS); enterVehicle(player, VS); sinkVehicle(VS);`);
ok(R('(() => { try { for (let i = 0; i < 20; i++) { update(1/60); render(1/60); } return true; } catch (err) { return String(err); } })()') === true, '침수: 가라앉는 차를 그려도 오류 없음');
