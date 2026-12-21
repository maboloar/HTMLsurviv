// v6.5.0 기능 테스트: 궤도 레이저 관제소 · 수색 지점 가구 겹침 · 훈련장 · 리볼버
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const start = (mode, terrain) => {
  R(`settings.bots = 10; settings.mode = '${mode}'; settings.terrain = '${terrain || 'normal'}'; startGame();`); H.timers.splice(0).forEach(f => f());
  R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.z = 0; }
    zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0; ballistics.length = 0; world.silos.length = 0; missiles.length = 0; laser = null;
    for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }`);
};
const setup = `
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.heal = null; e.building = null; }
  function cHit(x, y, r, o) { if (o.shape === 'circle') return dist(x, y, o.x, o.y) < r + o.r; const cx = clamp(x, o.x, o.x + o.w), cy = clamp(y, o.y, o.y + o.h); return dist(x, y, cx, cy) < r; }
  function mkAI(e, diff) { const k = settings.difficulty; settings.difficulty = diff; e.ai = makeAI(); settings.difficulty = k; return e.ai; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400); if (coastDist(x, y) > 500 && !world.buildings.some(b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < 900) && !inWater(x, y)) return { x, y }; } return { x: WORLD / 2, y: WORLD / 2 }; }`;

// ---- 관제소 배치 (여러 섬) ----
R(setup);
let placed = 0, total = 0;
for (const code of ['AAAAA1-N-0', 'BBBBB2-T-0', 'CCCCC3-L-0', 'DDDDD4-V-0', 'EEEEE5-A-0', 'FFFFF6-N-0']) {
  R(`settings.bots = 6; settings.mode = 'custom'; startGame('${code}');`); H.timers.splice(0).forEach(f => f());
  total++;
  const n = R('world.uplinks.length');
  if (n >= 1) placed++;
  if (n >= 1) {
    ok(R(`(() => { const S = world.uplinks[0]; return S.b.type === 'command' && world.regions.some(r => r.biome === 'military' && dist(r.cx, r.cy, S.x, S.y) < 1300); })()`) === true, `관제소는 군사기지 안 (${code})`);
    ok(R(`(() => { const S = world.uplinks[0]; return !raycast(S.ox, S.oy, S.x, S.y, q => q !== S.o) && buildingAt(S.ox, S.oy) === S.b; })()`) === true, `조작 위치가 콘솔 앞 실내 (${code})`);
    ok(R(`(() => { const S = world.uplinks[0]; return !queryRect(S.ox - PR, S.oy - PR, S.ox + PR, S.oy + PR).some(o => !o.dead && o.solid !== false && cHit(S.ox, S.oy, PR, o)); })()`) === true, `조작 위치가 막혀 있지 않음 (${code})`);
  }
}
ok(placed === total, `모든 섬에 관제소 1곳 (${placed}/${total})`);

// ---- 플레이어 조작: 지도 → 카메라 → 발사 ----
start('classic'); R(setup);
R(`var S = world.uplinks[0]; park(player, S.ox, S.oy); player.building = S.b;
  var tP = landSpot(); var tV = entities.find(e => e !== player && e.alive); park(tV, tP.x, tP.y);
  for (const o of queryRect(tP.x - 300, tP.y - 300, tP.x + 300, tP.y + 300)) if (!o.dead) removeObstacle(o);`);
ok(R('!!drawUplinkPrompt(player) && /F/.test(drawUplinkPrompt(player).msg)') === true, '콘솔 앞: [F] 안내');
R('interact();');
ok(R('player.uplink === S && S.phase === "boot" && game.fullmap') === true, 'F: 접속 → 부팅, 지도 열림');
step(60);
ok(R('S.phase') === 'map', '부팅 뒤 구역 선택 단계');
R(`var mr = siloMapRect(); mouse.x = mr.x + tV.x * mr.k; mouse.y = mr.y + tV.y * mr.k;`);
R('drawUplinkTargeting((x, y) => [mr.x + x * mr.k, mr.y + y * mr.k], mr.k);');
ok(R('uplinkClick(mouse.x, mouse.y, 0)') === true && R('S.phase') === 'cam' && R('!game.fullmap && !!game.ulCam') === true, '지도 LMB: 위성 카메라로 전환');
ok(R('Math.abs(game.ulCam.x - tV.x) < 400 && Math.abs(game.ulCam.y - tV.y) < 400') === true, '카메라가 고른 구역을 비춤');
for (let i = 0; i < 150; i++) R('updateCamera(1 / 60, player);');
ok(R('Math.abs(cam.x - game.ulCam.x) < 40 && Math.abs(Math.min(W, H) / cam.scale - UPLINK.view * (1 + P3.k3 * 0.08)) < 60') === true, '카메라 4배율 시야 (' + R('Math.round(Math.min(W, H) / cam.scale)') + ')');
R('uplinkClick(mouse.x, mouse.y, 2);');
ok(R('S.phase === "map" && game.fullmap && !game.ulCam') === true, '카메라 RMB: 구역 다시 고르기');
R('uplinkClick(mouse.x, mouse.y, 0);');
ok(R('S.phase') === 'cam', '다시 카메라');
// 발사: 커서 = 표적
R(`var ts = worldToScreen(tV.x + 160, tV.y, 0); mouse.x = ts.x; mouse.y = ts.y;`);
R(`mouse.down = true; uplinkClick(mouse.x, mouse.y, 0);`);
ok(R('S.phase === "fire" && !!S.beam && ulBeams.length === 1') === true, '카메라 LMB: 레이저 시작');
R('var hp0 = tV.hp;');
step(Math.round(R('UPLINK.charge') * 60) - 2);
ok(R('tV.hp') === R('hp0'), '충전 중에는 피해 없음');
R(`var ts2 = worldToScreen(tV.x, tV.y, 0); mouse.x = ts2.x; mouse.y = ts2.y;`);
const sx0 = R('S.beam.x');
step(30);
const moved = R('S.beam.x') - sx0;
ok(Math.abs(moved) > 0.5 * 250 * 0.4 && Math.abs(moved) <= 250 * 0.5 + 2, `빔이 커서를 초속 250 이하로 따라감 (0.5초에 ${moved.toFixed(0)})`);
step(60);
ok(R('tV.hp < hp0') === true, `빔 아래 표적이 피해 (${R('Math.round(hp0 - tV.hp)')})`);
ok(R('player.hp') === 100, '조작자는 자기 레이저에 다치지 않음');
R('mouse.down = false;'); step(2);
ok(R('S.phase === "cool" && S.cd > 80 && !player.uplink && !game.ulCam') === true, 'LMB를 떼면 끝 → 재충전 90초');
ok(R('S.beam === null && ulBeams.every(B => B.dead)') === true, '빔이 꺼짐');
R('interact();');
ok(R('!player.uplink') === true, '재충전 중에는 접속 안 됨');
ok(/재충전|recharging/i.test(R('drawUplinkPrompt(player).msg')), '재충전 안내');

// 최대 8초 · 처치 기록 · 실내 절반
start('classic'); R(setup);
R(`var S = world.uplinks[0]; park(player, S.ox, S.oy);
  var tP = landSpot(); var tV = entities.find(e => e !== player && e.alive); park(tV, tP.x, tP.y);
  for (const o of queryRect(tP.x - 300, tP.y - 300, tP.x + 300, tP.y + 300)) if (!o.dead) removeObstacle(o);
  uplinkStart(player, S); S.phase = 'map'; uplinkPick(S, tV.x, tV.y); mouse.down = true; uplinkFire(S, tV.x, tV.y); tV.hp = 1000;`);
R(`var ts = worldToScreen(tV.x, tV.y, 0); mouse.x = ts.x; mouse.y = ts.y;`);
let t = 0; while (R('S.phase') === 'fire' && t < 700) { step(10); t += 10; R(`var ts = worldToScreen(tV.x, tV.y, 0); mouse.x = ts.x; mouse.y = ts.y; tV.x = clamp(tV.x, 0, WORLD);`); }
const secs = t / 60;
ok(secs > UPLINK_MAX() - 0.4 && secs < UPLINK_MAX() + 1.2, `누르고 있어도 최대 8초 (${secs.toFixed(1)}초)`);
function UPLINK_MAX() { return R('UPLINK.maxT + UPLINK.charge'); }
ok(R('1000 - tV.hp') > 300 && R('1000 - tV.hp') < 400, `8초 동안 초당 45 (${R('Math.round(1000 - tV.hp)')})`);
R('mouse.down = false;');
// 처치 기록
start('classic'); R(setup);
R(`var S = world.uplinks[0]; park(player, S.ox, S.oy);
  var tP = landSpot(); var tV = entities.find(e => e !== player && e.alive); park(tV, tP.x, tP.y); tV.hp = 10;
  uplinkStart(player, S); S.phase = 'map'; uplinkPick(S, tV.x, tV.y); mouse.down = true; uplinkFire(S, tV.x, tV.y);
  var ts = worldToScreen(tV.x, tV.y, 0); mouse.x = ts.x; mouse.y = ts.y; var k0 = player.kills;`);
step(90);
ok(R('!tV.alive && tV.killer === player && player.kills === k0 + 1') === true, '레이저 처치는 조작자 기록');
R('mouse.down = false;'); step(2);
// 실내는 절반
R(`S.cd = 0; S.phase = 'idle';
  var tB = world.buildings.find(b => b.roofStyle && b.type === 'house' && dist(b.x, b.y, S.x, S.y) > 1500) || world.buildings.find(b => b.roofStyle && b !== S.b);
  var tI = entities.find(e => e !== player && e.alive && e !== tV); park(tI, tB.x + tB.w / 2, tB.y + tB.h / 2); tI.building = tB; tI.hp = 100;
  var tO = entities.find(e => e !== player && e.alive && e !== tV && e !== tI); var tq = landSpot(); park(tO, tq.x, tq.y); tO.hp = 100;
  var L1 = { x: tI.x, y: tI.y, r: 58, burnT: 9 }, L2 = { x: tO.x, y: tO.y, r: 58, burnT: 9 };
  for (let i = 0; i < 60; i++) { tI.building = tB; laserBurn(L1, 1 / 60, { dps: 45, inMul: 0.5, owner: player, skip: player, label: 'x', remote: true }); laserBurn(L2, 1 / 60, { dps: 45, inMul: 0.5, owner: player, skip: player, label: 'x', remote: true }); }`);
ok(Math.abs(R('100 - tI.hp') - 22.5) < 2 && Math.abs(R('100 - tO.hp') - 45) < 2, `지붕 아래 절반 (실내 ${R('Math.round(100 - tI.hp)')}, 야외 ${R('Math.round(100 - tO.hp)')})`);
ok(R('tO.lastHit && tO.lastHit.remote === true') === true, '원격 피해 표시 (봇이 조작자 위치를 알아채지 않음)');

// ---- 취소·예외 ----
start('classic'); R(setup);
R(`var S = world.uplinks[0]; park(player, S.ox, S.oy); uplinkStart(player, S);`);
step(60);
R('keys.KeyW = true;'); step(3); R('keys.KeyW = false;');
ok(R('!player.uplink && S.phase === "cool" && S.cd <= UPLINK.cdCancel') === true, '움직이면 끊김 (쏘지 않았으면 15초)');
R('S.cd = 0; S.phase = "idle"; park(player, S.ox, S.oy); uplinkStart(player, S);');
step(60);
ok(R('uplinkKey("Escape")') === true && R('!player.uplink && !game.fullmap') === true, 'ESC: 끊김, 지도 닫힘');
R('S.cd = 0; S.phase = "idle"; park(player, S.ox, S.oy); uplinkStart(player, S);');
step(60);
R('game.fullmap = false;'); step(2);
ok(R('!player.uplink') === true, '지도를 닫으면 끊김');
R('S.cd = 0; S.phase = "idle"; park(player, S.ox, S.oy); uplinkStart(player, S); S.phase = "map"; uplinkPick(S, 3000, 3000);');
R('hurt(player, 200, null, "x");'); step(2);
ok(R('!S.op && !game.ulCam') === true, '조작자가 죽으면 끊김, 카메라 복귀');
R('S.cd = 0; S.phase = "idle"; player.alive = true; player.hp = 100; park(player, S.ox, S.oy); uplinkStart(player, S); S.phase = "map";');
R('S.pickT = UPLINK.pick + 1;'); step(2);
ok(R('!player.uplink') === true, '선택 시간 초과');
R('S.cd = 0; S.phase = "idle"; park(player, S.ox, S.oy);');
R(`var tB2 = entities.find(e => e !== player && e.alive); park(tB2, S.ox, S.oy); uplinkStart(tB2, S);`);
ok(R('uplinkStart(player, S)') === false, '다른 사람이 쓰는 중이면 접속 안 됨');
R('uplinkEnd(S); S.cd = 0; S.phase = "idle";');
R('park(player, S.ox + 400, S.oy + 400);');
ok(R('!uplinkNear(player)') === true, '멀리서는 접속 안 됨');
// 경기 다시 시작하면 초기화
R('park(player, S.ox, S.oy); uplinkStart(player, S); S.phase = "map"; uplinkPick(S, 3000, 3000); mouse.down = true; uplinkFire(S, 3000, 3000);');
start('classic');
ok(R('ulBeams.length === 0 && !game.ulCam && !player.uplink && world.uplinks.every(S => !S.op)') === true, '새 경기: 빔·카메라 초기화');
R('mouse.down = false;');

// ---- 이벤트 레이저 속도 250 ----
start('classic'); R(setup);
R(`var tP = landSpot(); park(player, tP.x, tP.y); startLaser(); laser.warn = 0; laser.target = player; laser.x = player.x - 1500; laser.y = player.y; player.moveX = 0;`);
const lx0 = R('laser.x'); step(60);
ok(Math.abs(R('laser.x') - lx0 - 250) < 6, `이벤트 궤도 레이저 초속 250 (${(R('laser.x') - lx0).toFixed(0)})`);
R('laser = null;');

// ---- 봇 활용 ----
start('classic'); R(setup);
R(`var S = world.uplinks[0]; S.o.destructible = false; var tB = entities.find(e => e !== player && e.alive); park(tB, S.ox + 40, S.oy + 300); mkAI(tB, 'hard'); tB.inv.guns = [{ id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }, null]; tB.inv.ammo['556'] = 90; tB.slot = 0;
  var tP = landSpot(); park(player, tP.x, tP.y); player.kills = 5;`);
R('tB.ai.target = null; aiUplinkPlan(tB);');
ok(R('tB.ai.ulGo === S') === true, '봇: 싸우지 않을 때 관제소로 향함');
let used = false; for (let i = 0; i < 80 && !used; i++) { step(10); used = R('!!S.beam || S.phase === "cool"'); }
ok(used, '봇: 콘솔에 가서 레이저를 씀');
ok(R('S.op === tB || S.phase === "cool"') === true, '봇이 조작자');
let hurtP = false; for (let i = 0; i < 60 && !hurtP; i++) { step(10); hurtP = R('player.hp < 100'); }
ok(hurtP, `봇: 레이저로 위협(처치 많은 적)을 쫓음 (체력 ${R('Math.round(player.hp)')})`);
ok(R('!player.lastHit || player.lastHit.remote') === true, '맞은 쪽 기록은 원격');
// 봇: 레이저 피하기
R(`uplinkEnd(S); S.cd = 0; S.phase = 'idle'; var tE = entities.find(e => e !== player && e.alive && e !== tB); var tq = landSpot(); park(tE, tq.x, tq.y); mkAI(tE, 'hard');
  ulBeams.push({ x: tq.x + 80, y: tq.y, ax: tq.x + 80, ay: tq.y, r: 58, warn: 0, t: 5, manual: true, burnT: 0, fade: 1, dead: false });`);
ok(R('!!hazardNear(tE) && laserNear(tE, 300)') === true, '봇: 조종 레이저도 위험으로 인식');
R('ulBeams.length = 0;');
// 봇: 가까이 적이 보이면 끊고 싸움
R(`park(tB, S.ox, S.oy); tB.ai.ulGo = null; uplinkStart(tB, S); S.phase = 'map'; park(player, S.ox, S.oy + 200); player.kills = 0; tB.ai.target = player; tB.ai.visible = true;`);
R('aiUplinkOperate(tB);');
ok(R('!tB.uplink') === true, '봇: 가까이 적이 보이면 조작을 그만둠');
// 봇: 쉬움 봇은 안 씀
R(`S.cd = 0; S.phase = 'idle'; var tEz = entities.find(e => e !== player && e.alive && e !== tB && e !== tE); park(tEz, S.ox, S.oy + 300); mkAI(tEz, 'easy'); tEz.ai.iq = 0.2; aiUplinkPlan(tEz);`);
ok(R('!tEz.ai.ulGo') === true, '봇: 쉬움 난이도는 쓰지 않음');

// ---- 수색 지점이 가구와 겹치지 않음 ----
let bad = 0, nC = 0;
for (const code of ['AAAAA1-N-0', 'CCCCC3-L-0', 'EEEEE5-A-0']) {
  R(`settings.bots = 6; settings.mode = 'custom'; startGame('${code}');`); H.timers.splice(0).forEach(f => f());
  nC += R('world.caches.length');
  bad += R(`world.caches.filter(c => { const r = cacheRad(c.kind) - 4; return world.obstacles.some(o => !o.dead && o.building === c.b && o.type !== 'wall' && o.type !== 'window' && cHit(c.x, c.y, r, o)) || world.decor.some(d => d.b === c.b && !SOFT_DECOR.has(d.kind) && c.x + r > d.x && c.x - r < d.x + d.w && c.y + r > d.y && c.y - r < d.y + d.h); }).length`);
}
ok(nC > 30 && bad === 0, `수색 지점이 가구·장식과 겹치지 않음 (${bad}/${nC})`);

// ---- 훈련장 ----
start('training');
R('player.invulnT = 0; for (const e of entities) if (e !== player && !e.dummy) e.alive = false;');
ok(R(`Object.keys(VEHICLES).every(k => vehicles.some(v => v.type === k && !v.dead))`) === true, '훈련장: 모든 차량 종류 ' + R(`Object.keys(VEHICLES).filter(k => !vehicles.some(v => v.type === k)).join(',') || 'OK'`));
ok(R('world.uplinks.length') === 1, '훈련장: 궤도 레이저 관제소');
ok(R(`mines.filter(m => m.training && m.y < 2600 && m.type === 'atmine').length`) >= 15 && R(`mines.filter(m => m.training && m.y < 2600 && m.type === 'mine').length`) >= 15, `훈련장: 따로 있는 지뢰 트랙 (대전차 ${R(`mines.filter(m => m.training && m.y < 2600 && m.type === 'atmine').length`)})`);
ok(R(`mines.filter(m => m.training && m.y > 5900).length`) === 0, '훈련장: 주행 코스에는 지뢰 없음');
ok(R(`world.obstacles.filter(o => o.type === 'tree' && !o.dead).every(o => { const r = roadInfo(o.x, o.y); return r.d > r.w / 2 + 20; })`) === true, '훈련장: 길 위에 나무 없음');
ok(R(`TR_STATIONS().length`) >= 12, '훈련장 구역 ' + R('TR_STATIONS().length') + '곳');
// 구역끼리 겹치지 않음 (주행 코스 안의 정비 줄 제외)
ok(R(`(() => { const S = TR_STATIONS(); for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i], b = S[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) return a.id + '/' + b.id; } return 'none'; })()`) === 'none', '훈련 구역이 서로 겹치지 않음');
// 랠리 랩
R(`var V = vehicles.find(v => v.type === 'moto' && !v.dead); player.x = V.x + 40; player.y = V.y; enterVehicle(player, V); var G = trCourses()[0].gates;
   function tp(g) { V.x = g.x; V.y = g.y; V.vx = V.vy = 0; V.fwd = 0; }`);
R('tp(G[0]);'); step(2);
ok(R('!!TRAIN.run && TRAIN.run.c.id === "rally"') === true, '랠리: 출발선에서 기록 시작');
const nG = R('G.length');
for (let i = 1; i < nG; i++) { R(`tp(G[${i}]);`); step(20); }
ok(R('TRAIN.run.i') === nG, '랠리: 관문 순서대로 통과');
R('tp(G[0]);'); step(2);
ok(R('TRAIN.run && TRAIN.run.lap === 2 && TRAIN.bestT.rally > 0') === true, `랠리: 한 바퀴 기록 (${R('TRAIN.bestT.rally && TRAIN.bestT.rally.toFixed(2)')}초)`);
R('tp(G[3]);'); step(2);
ok(R('TRAIN.run.i') === 1, '랠리: 순서를 건너뛴 관문은 무시');
R('exitVehicle(player);'); step(2);
ok(R('TRAIN.run') === null, '랠리: 내리면 기록 취소');
// 무장 차량 탑재 탄 무한
R(`var M = vehicles.find(v => v.type === 'mgtruck' && !v.dead); player.x = M.x + 50; player.y = M.y; enterVehicle(player, M); M.load = 0;`); step(3);
ok(R('M.load === VEH_WPN.mg.load') === true, '훈련장: 무장 차량 탄 무한');
R('exitVehicle(player);');
// 점프 코스는 v6.8에서 없앰
ok(R('trCourses().every(c => c.id !== "jump") && TR_STATIONS().every(s => s.id !== "jump")') === true, '점프 코스 없음');
// 사격 도전
R(`player.x = TR_CHAL_PAD.x; player.y = TR_CHAL_PAD.y;`);
ok(/30/.test(R('trPrompt(player).msg')), '도전: 시작대 안내');
R('interact();');
ok(R('!!TRAIN.chal && TRAIN.rangeDummies.length >= 7 && TRAIN.rangeDummies.every(e => e.state === "down")') === true, `도전: 시작하면 표적이 모두 숨음 (${R('TRAIN.rangeDummies.length')}개)`);
step(120);
ok(R('TRAIN.rangeDummies.some(e => e.state === "ground")') === true, '도전: 표적이 하나씩 나타남');
R('var tU = TRAIN.rangeDummies.find(e => e.state === "ground"); hurt(tU, 500, player, "x", { noArmor: true });');
ok(R('TRAIN.chal.score >= 100 && TRAIN.chal.hits === 1 && tU.state === "down"') === true, `도전: 쓰러뜨리면 점수 (${R('TRAIN.chal.score')})`);
R('var keepN = TRAIN.chal.nextT; TRAIN.chal.nextT = 99;'); step(60);
ok(R('tU.state') === 'down', '도전: 쓰러진 표적은 스스로 일어나지 않음');
R('TRAIN.chal.nextT = 0.5;');
R('TRAIN.chal.t = 0.01;'); step(2);
ok(R('TRAIN.chal === null && TRAIN.bestT.chal >= 100') === true, '도전: 30초 뒤 끝, 최고 점수 저장');
ok(R('TRAIN.rangeDummies.filter(e => e.dummy.kind === "static").every(e => e.state === "ground")') === true, '도전 뒤 표적이 원래대로');
// 레이저로 지뢰 제거
R(`var mm = mines.find(m => m.training && m.y < 2600 && m.type === 'atmine'); var Lb = { x: mm.x, y: mm.y, r: 58, burnT: 9 }; laserBurn(Lb, 1 / 60, { dps: 45, owner: player, skip: player, label: 'x', remote: true });`);
ok(R('mm.trig >= 0') === true, '궤도 레이저가 지뢰를 터뜨림');
// N: 모두 되돌리기 중 도전/기록 정리
R('trChalStart(); trainingKey("KeyN");');
ok(R('TRAIN.chal === null && TRAIN.run === null') === true, 'N: 도전·기록도 정리');
// 관제소 재충전 10초
R(`var S2 = world.uplinks[0]; S2.cd = 0; S2.phase = 'idle'; player.x = S2.ox; player.y = S2.oy; uplinkStart(player, S2); S2.phase = 'map'; uplinkPick(S2, 6000, 2350); mouse.down = true; uplinkFire(S2, 6000, 2350); mouse.down = false;`); step(2);
ok(R('S2.cd > 0 && S2.cd <= 10') === true, '훈련장: 레이저 재충전 10초');

// ---- 경고 판 겹치지 않음 ----
start('classic'); R(setup);
R(`var tP = landSpot(); park(player, tP.x, tP.y); var tq = entities.find(e => e !== player); park(tq, tP.x + 600, tP.y);
  missiles.push({ x: tP.x - 900, y: tP.y, a: 0, spd: 380, target: player, owner: tq, life: 5, lost: false, trailT: 0, z: 26, armT: 0, beepT: 0, hp: 2, hitT: 0 });
  tq.lock = { target: player, t: 0.3 };
  ulBeams.push({ x: tP.x + 300, y: tP.y, ax: tP.x + 300, ay: tP.y, r: 58, warn: 0, warnMax: 0.45, t: 5, manual: true, burnT: 0, fade: 1, dead: false });
  hud.warnY = 64; drawMissileWarning(player); var y1 = hud.warnY; drawLockWarning(player); var y2 = hud.warnY; drawLaserWarning(player); var y3 = hud.warnY;`);
ok(R('y1 === 64 && y2 > y1 && y3 > y2') === true, `위쪽 경고 판이 아래로 쌓임 (${R('[64, y1, y2, y3].join(" → ")')})`);
R('ulBeams.length = 0; missiles.length = 0; tq.lock = null;');
