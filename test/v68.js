// v6.8.0 기능 테스트: 현상금 보급 · 차량 일제 폭발 · 자기장 바다 제한 · 내 차 치임 · 조작반 파괴 · 스태미나 단계 · 신음 · 총구 · 관전 · 다리
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const start = (mode, code) => {
  R(`settings.bots = 10; settings.mode = '${mode}'; settings.terrain = 'normal'; startGame(${code ? `'${code}'` : ''});`); H.timers.splice(0).forEach(f => f());
  R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.z = 0; }
    zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0; ballistics.length = 0; missiles.length = 0; laser = null;
    for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }`);
};
const setup = `
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.heal = null; }
  function mkAI(e) { e.ai = makeAI(); return e.ai; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(500, WORLD - 500), y = rand(500, WORLD - 500); if (coastDist(x, y) > 600 && !inWater(x, y) && !world.buildings.some(b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < 700) && riverInfo(x, y).d > 500 && !nearLake(x, y, 300) && world.silos.every(S => dist(S.x, S.y, x, y) > 1600) && world.uplinks.every(u => dist(u.x, u.y, x, y) > 1600)) return { x, y }; } return null; }
`;
start('classic'); R(setup);
R(`var P = landSpot(); park(player, P.x, P.y); for (const o of queryRect(P.x - 700, P.y - 700, P.x + 700, P.y + 700)) removeObstacle(o); vehicles = vehicles.filter(v => dist(v.x, v.y, P.x, P.y) > 1500); drops.length = 0; planes.length = 0; loots.length = 0;`);

// ---- 현상금 보상: 수송기가 쓰러진 자리로, 10초 동안 처치자만 ----
R(`var BTA = entities.find(e => e !== player && e.alive), BTK = entities.find(e => e !== player && e !== BTA && e.alive);
  park(BTA, P.x + 200, P.y); park(BTK, P.x + 400, P.y); game.bounty = BTA; onBountyDeath(BTA, BTK);`);
ok(R('planes.length === 1 && planes[0].bounty === BTK && Math.abs(planes[0].tx - BTA.x) < 300') === true, '현상금: 수송기가 쓰러진 자리로 출발');
ok(R('loots.length === 0') === true, '현상금: 보상이 바로 바닥에 흩어지지 않음');
for (let i = 0; i < 12 && R('drops.length') === 0; i++) step(30);
ok(R('drops.length === 1 && drops[0].special && drops[0].owner === BTK') === true, '현상금: 특별 보급 투하 (처치자 표시)');
for (let i = 0; i < 20 && !R('drops[0].landed'); i++) step(30);
ok(R('drops[0].landed') === true, '현상금 보급: 3초 남짓이면 착지 (떨어뜨릴 대상 아님)');
R('var DR = drops[0]; park(player, DR.x + 60, DR.y);');
ok(R('openDrop(DR, player) === false && !DR.opened && dropLocked(DR, player)') === true, '현상금 보급: 처음 10초는 남이 못 엶');
ok(R('openDrop(DR, BTK) === true && DR.opened') === true, '현상금 보급: 처치자는 바로 엶');
R(`drops.length = 0; spawnDrop(P.x, P.y + 300, BTK); var D2 = drops[0]; D2.z = 0; D2.landed = true; D2.lockT = game.time + 10; BTK.alive = false;`);
ok(R('dropLocked(D2, player) === false') === true, '현상금 보급: 처치자가 죽으면 누구나');
R('BTK.alive = true; drops.length = 0; loots.length = 0;');

// ---- 차량 일제 폭발 ----
R(`var V1 = makeVehicle('apc', P.x + 300, P.y + 300, 0); var V2 = makeVehicle('jeep', P.x - 400, P.y + 300, 0); vehicles.push(V1, V2);
  var DRV = entities.find(e => e !== player && e !== BTA && e.alive); park(DRV, V1.x, V1.y); enterVehicle(DRV, V1); park(player, P.x, P.y - 300);`);
R('zone.phase = PHASES.length - 3; onZonePhase(PHASES.length - 2);');
ok(R('vehBoomLeft() > 14') === true, '차량 폭발: 끝에서 두 번째 단계에 15초 예고');
R(`var BOT = entities.find(e => e !== player && e !== BTA && e !== DRV && e.alive); mkAI(BOT); park(BOT, V2.x + 40, V2.y); game.vehBoomT = game.time + 5;`);
ok(R('enterVehicle(BOT, V2) === false && !BOT.vehicle') === true, '봇: 폭발 예고 중엔 차량에 안 탐');
R('game.vehBoomT = game.time + 0.02; DRV.hp = 100;');
step(60);
ok(R('V1.dead && V2.dead && game.vehBoomDone') === true, '차량 폭발: 모든 차량 폭발');
ok(R('!DRV.vehicle && DRV.alive') === true, '차량 폭발: 탄 사람은 튕겨 나와 살아남음');
ok(R('vehicles.every(v => v.dead || v.sunk != null)') === true, '차량 폭발: 남은 차량 없음');

// ---- 막 내린 내 차에 치임: 피해 크게 줄어듦 ----
R(`game.vehBoomT = 0; game.vehBoomDone = false; var CJ = makeVehicle('jeep', P.x, P.y + 600, 0); vehicles.push(CJ); park(player, CJ.x, CJ.y); enterVehicle(player, CJ); exitVehicle(player);
  player.x = CJ.x + 40; player.y = CJ.y; player.hp = 100; player.ramCd = 0; CJ.vx = 400; CJ.vy = 0; vehicleEntities(CJ, VEHICLES.jeep, null);`);
ok(R('player.hp') === 100, '막 내린 내 차: 0.45초 동안은 안 치임');
R(`player.exitVT = game.time - 1; player.x = CJ.x + 40; player.y = CJ.y; player.hp = 100; player.ramCd = 0; CJ.vx = 400; CJ.vy = 0; vehicleEntities(CJ, VEHICLES.jeep, null);`);
var own = R('100 - player.hp');
R(`player.exitVT = -99; player.x = CJ.x + 40; player.y = CJ.y; player.hp = 100; player.ramCd = 0; CJ.vx = 400; CJ.vy = 0; vehicleEntities(CJ, VEHICLES.jeep, null);`);
var other = R('100 - player.hp');
ok(own > 0 && own < other * 0.4, `막 내린 내 차에 치이면 피해 줄어듦 (${own.toFixed(1)} < ${other.toFixed(1)})`);
R('player.hp = 100;');

// ---- 사일로·관제 콘솔 파괴 ----
ok(R('world.silos.length >= 1 && !!world.silos[0].con && world.silos[0].con.destructible') === true, '사일로 조작반은 부술 수 있음');
R(`var SIL = world.silos[0], CON = SIL.con; SIL.cd = 0; SIL.phase = 'idle'; SIL.op = null; park(player, SIL.cx, SIL.cy + 60); player.inv.melee = 'fists';`);
R('for (let i = 0; i < 5; i++) damageObstacle(CON, MELEE.fists.dmg * MELEE.fists.obst * CON.hitMul, player);');
ok(R('!CON.broken && siloReady(SIL)') === true, '조작반: 주먹 몇 대로는 안 부서짐');
R('siloStart(player, SIL);');
ok(R('player.silo === SIL') === true, '조작반: 조작 시작');
R(`explode(CON.x + CON.w / 2 + 30, CON.y + CON.h / 2, 180, 95, null, 'test');`);
ok(R('CON.broken && !siloReady(SIL) && !player.silo') === true, '조작반: 가까운 수류탄에 파괴, 조작 중이면 끊김');
ok(R('siloStart(player, SIL) === false && /파괴|destroyed/.test(drawSiloPrompt(player).msg)') === true, '조작반: 파괴 뒤엔 못 씀 · 안내');
step(5);
ok(R('CON.broken && !CON.dead && world.obstacles.includes(CON)') === true, '조작반: 잔해는 남아 막음');
R('(() => { const b = world.buildings.find(b => b.type === "command") || null; return b; })()');
const hasUl = R('world.uplinks.length > 0');
if (hasUl) {
  R(`var UPL = world.uplinks[0]; UPL.cd = 0; UPL.phase = 'idle'; UPL.op = null; explode(UPL.o.x + UPL.o.w / 2, UPL.o.y + UPL.o.h / 2, 180, 95, null, 'test');`);
  ok(R('UPL.o.broken && !uplinkReady(UPL)') === true, '관제 콘솔: 폭발로 파괴되면 못 씀');
} else ok(true, '관제 콘솔 없는 맵 (건너뜀)');

// ---- 수색 지점 위 아이템·차가 수색을 막지 않음 ----
R(`var CA = world.caches.find(c => !c.opened && !c.alarm && CACHE[c.kind] && !CACHE[c.kind].alarm) || world.caches.find(c => !c.opened); park(player, CA.x + 20, CA.y); player.search = null; player.inv.scopes = [1, 2];
  loots.length = 0; var LS = { id: 99801, x: CA.x + 14, y: CA.y, vx: 0, vy: 0, item: { kind: 'scope', lv: 2 }, age: 5, phase: 0, offC: true }; loots.push(LS);`);
ok(R('!canTakeManual(player, LS.item) && cacheFirst(player) === CA') === true, '수색: 위에 주울 수 없는 아이템이 있어도 수색이 먼저');
R('interact();');
ok(R('!!player.search && player.search.c === CA') === true, '수색: F로 수색 시작');
R(`cancelSearch(player); LS.item = { kind: 'scope', lv: 8 };`);
ok(R('cacheFirst(player) === null') === true, '수색: 더 가까운 주울 수 있는 아이템은 먼저 줍기');
R(`loots.length = 0; var CV = makeVehicle('jeep', CA.x + 140, CA.y, 0); vehicles.push(CV);`);
ok(R('cacheFirst(player) === CA') === true, '수색: 옆에 세운 차보다 더 가까운 수색 지점이 먼저');
R(`CV.dead = true; park(player, CA.x + 600, CA.y); var LN = { id: 99802, x: CA.x + 3, y: CA.y + 2, vx: 0, vy: 0, item: { kind: 'heal', id: 'bandage', n: 1 }, age: 0, phase: 0 }; loots.push(LN);`);
step(40);
ok(R('loots.includes(LN) && dist(LN.x, LN.y, CA.x, CA.y) >= 30') === true, `수색: 수색 지점 위에 멈춘 아이템은 옆으로 비킴 (${R('Math.round(dist(LN.x, LN.y, CA.x, CA.y))')})`);
R('loots.length = 0; player.search = null;');

// ---- 스태미나 단계: 음료 +1, 진통제 +2, 오르면 원이 잠깐 보임 ----
R(`park(player, P.x, P.y); setStamLv(player, 1); player.stamShowT = 0; player.inv.soda = 1; player.inv.pills = 1;`);
R('startHeal(player, "soda");'); step(Math.ceil(R('HEALS.soda.time') * 60) + 10);
ok(R('player.stamLv === 2 && player.stamShowT > 0') === true, '스태미나: 음료는 한 단계 · 원이 잠깐 보임');
R('setStamLv(player, 1); startHeal(player, "pills");'); step(Math.ceil(R('HEALS.pills.time') * 60) + 10);
ok(R('player.stamLv === 3') === true, '스태미나: 진통제는 두 단계');

// ---- 신음: 내 캐릭터만 ----
R(`var SND = []; var __p = Sfx.play; Sfx.play = function (n) { SND.push(n); return __p.apply(this, arguments); };
  var VB = entities.find(e => e !== player && e.alive); park(VB, P.x + 100, P.y); VB.invulnT = 0; hurt(VB, 20, player, 'test');`);
ok(R('!SND.some(n => /grunt/.test(n))') === true, '신음: 남이 맞을 땐 안 들림');
R('player.gruntT = 0; hurt(player, 20, VB, "test");');
ok(R('SND.some(n => /grunt/.test(n))') === true, '신음: 내가 맞으면 들림');
R('Sfx.play = __p; player.hp = 100;');

// ---- 총알은 쏜 사람 위치를 기억 (그릴 때 총구에 붙여 그림) ----
R(`player.inv.guns[0] = { id: 'ak47', mag: 30, reloadT: 0 }; player.slot = 0; player.fireCd = 0; bullets.length = 0; fireWeapon(player);`);
ok(R('bullets.length > 0 && bullets[0].fx === player.x && bullets[0].t0 === game.time') === true, '총알: 발사 위치·시각 기록 (총구 맞춤)');

// ---- 관전: 위쪽 이름판 없이 아래 막대 하나 ----
ok(R('typeof drawSpectateHud === "undefined" && typeof updateSpecLive === "function"') === true, '관전: 이름 표시는 막대 하나로 합침');

// ---- 자기장: 바다 한가운데로 가지 않음 ----
for (const code of ['00A1B2-A-0', '00Q7Z3-T-0']) {
  start('classic', code); R('initZone();');
  const f = R(`(() => { let m = 0; for (let k = 0; k < PHASES.length - 1; k++) { m = Math.max(m, zoneSeaFrac(zone.nx, zone.ny, zone.nr) - (k === 0 ? 0.15 : 0)); zone.x = zone.nx; zone.y = zone.ny; zone.r = zone.nr; zone.phase++; computeNextZone(); } return m; })()`);
  ok(f <= 0.3, `자기장 ${code}: 원 안 바다 비율이 작음 (${f.toFixed(2)})`);
}

// ---- 물 위 도로는 모두 다리 (가장자리까지) · 호수 지형 도시는 고리 안 ----
const wetRoad = code => { R(`settings.bots = 4; startGame('${code}');`); H.timers.splice(0).forEach(f => f()); return R(`(() => { let n = 0;
  for (const rd of world.roads) for (let k = 0; k < rd.pts.length - 1; k++) { const a = rd.pts[k], b = rd.pts[k + 1], m = Math.ceil(dist(a.x, a.y, b.x, b.y) / 15), an = Math.atan2(b.y - a.y, b.x - a.x);
    for (let i = 0; i <= m; i++) for (const o of [0, rd.w * 0.3, -rd.w * 0.3]) { const x = lerp(a.x, b.x, i / m) - Math.sin(an) * o, y = lerp(a.y, b.y, i / m) + Math.cos(an) * o; if (x > 0 && y > 0 && x < WORLD && y < WORLD && inWater(x, y)) n++; } }
  return n; })()`); };
for (const c of ['000729-L-0', '0011M4-N-0', '000PE6-A-0', '001W5Z-L-0']) ok(wetRoad(c) === 0, `맵 ${c}: 물 위 도로는 가장자리까지 다리`);
R(`settings.bots = 4; startGame('000729-L-0');`); H.timers.splice(0).forEach(f => f());
ok(R('(() => { const RG = world.ring, g = world.regions.find(r => r.biome === "city").grid; return Math.hypot(g.G * g.n / 2 + 60, g.G * g.n / 2) + 70 < RG.r0; })()') === true, '호수 지형: 도시 격자가 고리 호수 안쪽에 들어감');

// ---- 훈련장: 점프 코스 없음 ----
R(`settings.mode = 'training'; startGame();`); H.timers.splice(0).forEach(f => f());
ok(R('trCourses().every(c => c.id !== "jump") && TR_STATIONS().every(s => s.id !== "jump")') === true, '훈련장: 점프 코스 없음');

console.log(process.exitCode ? 'SOME FAILED' : 'ALL PASSED');
