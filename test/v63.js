// v6.3.0 기능 테스트: 도로망(겹침·지그재그 없음) · 강이 호수에서 바다로 · 쌍둥이 섬(먼 두 섬)·군도 · 새 총 6종과 반동
// · 무장 차량(기관총 트럭·미사일 차량)·장갑차 · 감자 모드
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const build = code => R(`resetState(); MUT = {}; var __m = resolveMatch(${JSON.stringify(code)}); for (const id of __m.muts) MUT[id] = true; buildIsland(__m.seed, __m.special);`);

// ---- 섬 생성 ----
// 도로: 서로 다른 도로가 200 안쪽으로 나란히 겹쳐 달리는 구간이 거의 없어야 함 (교차·합류 지점 제외)
const roadCheck = () => JSON.parse(R(`JSON.stringify((() => {
  let near = 0, tot = 0, sharp = 0;
  world.roads.forEach((r, ri) => {
    const P = r.pts;
    for (let i = 1; i < P.length - 1; i++) {
      const a1 = Math.atan2(P[i].y - P[i - 1].y, P[i].x - P[i - 1].x), a2 = Math.atan2(P[i + 1].y - P[i].y, P[i + 1].x - P[i].x);
      if (Math.abs(angDiff(a1, a2)) > 1.2) sharp++;
    }
    for (let i = 2; i < P.length - 2; i += 2) {
      tot++;
      if (world.roads.some((o, oi) => oi !== ri && o.kind !== 'street' && r.kind !== 'street' && o.pts.slice(2, -2).some(q => dist(q.x, q.y, P[i].x, P[i].y) < 120))) near++;
    }
  });
  return { near, tot, sharp };
})())`));
for (const code of ['AAAAA1-N', 'FFFFF6-N', 'K7Q2X9-V']) {
  build(code);
  const rc = roadCheck();
  ok(rc.near / Math.max(1, rc.tot) < 0.06, `도로: 나란히 겹치는 구간 거의 없음 ${code} (${rc.near}/${rc.tot})`);
  ok(rc.sharp <= 2, `도로: 급하게 꺾이는 지점 거의 없음 ${code} (${rc.sharp})`);
  ok(R('world.river.pts.length === 0 || (coastDist(world.river.pts[0].x, world.river.pts[0].y) < 0 || world.lakes.some(l => l.river)) && coastDist(world.river.pts[world.river.pts.length - 1].x, world.river.pts[world.river.pts.length - 1].y) < 0') === true, '강: 호수에서 시작해 바다로 ' + code);
  ok(R('world.river.pts.length < 3 || world.river.pts[world.river.pts.length - 1].w > world.river.pts[Math.floor(world.river.pts.length / 2)].w - 1') === true, '강: 하류로 갈수록 넓어짐 ' + code);
}
build('BBBBB2-T');
ok(R('world.nMajor === 2 && world.isle.cores.length === 2') === true, '쌍둥이 섬: 큰 섬 둘');
ok(R('dist(world.isle.cores[0].x, world.isle.cores[0].y, world.isle.cores[1].x, world.isle.cores[1].y) > 3500') === true, '쌍둥이 섬: 멀리 떨어져 있음 ' + R('Math.round(dist(world.isle.cores[0].x, world.isle.cores[0].y, world.isle.cores[1].x, world.isle.cores[1].y))'));
ok(R('world.majors.every(M => vehicles.filter(v => isBoat(v) || isHover(v)).some(v => { const n = coastNormal(v.x, v.y); return landComp(v.x - n.x * 200, v.y - n.y * 200) === M.id; }))') === true, '쌍둥이 섬: 섬마다 배가 있음');
ok(R('[1, 2].every(c => world.regions.some(r => landComp(r.cx, r.cy) === c))') === true, '쌍둥이 섬: 두 섬 모두 지역이 있음');
build('CCCCC3-A');
ok(R('world.nMajor >= 3') === true, '군도: 섬 여러 개 ' + R('world.nMajor'));
ok(R('new Set(world.regions.map(r => landComp(r.cx, r.cy))).size >= 3') === true, '군도: 섬마다 다른 지역(바이옴)');
ok(R('world.bridges.some(b => b.sea)') === true, '군도: 섬 사이 다리 ' + R('world.bridges.filter(b => b.sea).length'));
ok(R(`parseCode('ABCDEF-A').special === 'archi' && makeCode(5, 'archi', 0).endsWith('-A')`) === true, '군도: 맵 코드 A');

// ---- 경기 시작 (시험장) ----
R(`settings.bots = 12; settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.elev = null; e.jump = null; e.hop = null; e.z = 0; e.heal = null; e.cook = null; e.building = null; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400); if (coastDist(x, y) > 600 && !world.buildings.some(b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < 650) && !world.lakes.some(l => dist(l.x, l.y, x, y) < l.R + 600) && riverInfo(x, y).d > 650 && circleFree(x, y, 120, 160, { allowRoad: true }) && !buildingAt(x, y) && !inWater(x, y)) return { x, y }; } return null; }
  var tLS = landSpot(); park(player, tLS.x, tLS.y);
  for (const o of queryRect(tLS.x - 900, tLS.y - 700, tLS.x + 900, tLS.y + 700)) if (!o.dead) removeObstacle(o);
  for (const v of vehicles.slice()) if (dist(v.x, v.y, tLS.x, tLS.y) < 900) vehicles.splice(vehicles.indexOf(v), 1);`);
const give = (id, ammo) => R(`player.inv.guns[0] = { id: '${id}', mag: GUNS['${id}'].mag, reloadT: 0 }; player.inv.ammo[GUNS['${id}'].ammo] = ${ammo == null ? 90 : ammo}; equip(player, 0, true); player.deployT = 0; player.fireCd = 0; player.angle = 0; player.burstLeft = 0;`);

// ---- 새 총 ----
ok(R(`['famas', 'python', 'ump', 'saiga', 'm82', 'toy'].every(k => GUN_KEYS.includes(k) && GUNS[k].kick !== undefined)`) === true, '총: 새 총 6종이 전리품 목록에');
ok(R(`GUNS.m82.cls === 'sniper' && GUNS.famas.burst === 3 && GUNS.python.rico && GUNS.toy.dmg === 1`) === true, '총: 저격총·점사·리볼버·장난감 총');
give('famas');
R('var b0 = bullets.length; fireWeapon(player);');
ok(R('bullets.length - b0') === 1 && R('player.burstLeft') === 2, '점사: 첫 발 뒤 2발 대기');
step(12);
ok(R('bullets.length - b0 >= 3 || player.inv.guns[0].mag === GUNS.famas.mag - 3') === true, '점사: 한 번 당기면 3발 (' + R('GUNS.famas.mag - player.inv.guns[0].mag') + ')');
ok(R('player.inv.guns[0].mag') === 27, '점사: 정확히 3발만');
// 반동
R(`park(player, tLS.x, tLS.y);`); give('m82');
R('fireWeapon(player);');
ok(R('player.kx < -150') === true, '반동: 대물 저격총은 뒤로 크게 밀림 (' + R('Math.round(player.kx)') + ')');
R(`park(player, tLS.x, tLS.y);`); give('m9'); R('fireWeapon(player);');
ok(R('player.kx < 0 && player.kx > -20') === true, '반동: 권총은 살짝 (' + R('Math.round(player.kx)') + ')');
R(`park(player, tLS.x, tLS.y);`); give('toy', 0); R('fireWeapon(player);');
ok(R('player.kx === 0') === true, '반동: 장난감 총은 없음');
// 장난감 총: 탄약 없이 재장전, 맞으면 1 피해
R(`TOY_MSL = 0; missiles.length = 0;`);   // 숨은 1/50 미사일이 시험을 흔들지 않게
R(`player.inv.guns[0].mag = 0; player.inv.ammo['9mm'] = 0;`);
ok(R('startReload(player)') === true, '장난감 총: 탄약 없이 재장전');
step(80);
ok(R('player.inv.guns[0].mag') === 12 && R(`player.inv.ammo['9mm']`) === 0, '장난감 총: 탄약을 쓰지 않음');
R(`var tTT = entities.find(e => e !== player); park(tTT, player.x + 120, player.y); tTT.hp = 100; player.angle = 0; player.fireCd = 0; fireWeapon(player);`);
step(20);
ok(R('tTT.hp') === 99, '장난감 총: 1 피해 ' + R('tTT.hp'));
ok(R('particles.some(p => TOY_COLS.includes(p.color))') === true, '장난감 총: 색종이 효과');
ok(R(`gunScore(tTT, 'toy') < gunScore(tTT, 'm9') && lootValue(tTT, { kind: 'gun', id: 'toy' }) === 0`) === true, '봇: 장난감 총은 줍지 않음');
// 소음기: 봇이 쏘면 지도 표시 없음
R(`park(tTT, tLS.x + 300, tLS.y); tTT.inv.guns[0] = { id: 'ump', mag: 25, reloadT: 0 }; equip(tTT, 0, true); tTT.deployT = 0; tTT.fireCd = 0; pings.length = 0; fireWeapon(tTT);`);
ok(R('pings.length') === 0, '소음기: 지도에 총성 표시 없음');
R(`tTT.inv.guns[0] = { id: 'mp5', mag: 30, reloadT: 0 }; tTT.fireCd = 0; fireWeapon(tTT);`);
ok(R('pings.length') === 1, '일반 총: 지도에 총성 표시');
// 리볼버 도탄: 철제가 아닌 벽에서도 한 번 튕김
R(`park(player, tLS.x, tLS.y); park(tTT, tLS.x, tLS.y + 2000);
  var tWALL = { type: 'wall', shape: 'rect', x: tLS.x + 200, y: tLS.y - 200, w: 30, h: 400, height: 200 }; addObstacle(tWALL);`);
give('python'); R('player.angle = 0.5; fireWeapon(player);');
step(20);
ok(R(`bullets.some(b => b.wid === 'python' && b.bounces === 1) || particles.some(p => p.color === '#fff1c1')`) === true, '리볼버: 벽에 맞고 튕김');
R('removeObstacle(tWALL); bullets.length = 0;');
// 대물 저격총: 차량 3배
R(`var tVV = makeVehicle('jeep', tLS.x + 300, tLS.y); vehicles.push(tVV); bullets.length = 0;`);
give('m82'); R(`player.angle = 0; park(player, tLS.x, tLS.y); player.angle = 0; fireWeapon(player);`); step(15);
ok(R('VEHICLES.jeep.hp - tVV.hp > 88 * 0.7 * 2.5') === true, '대물 저격총: 차량에 큰 피해 ' + R('Math.round(VEHICLES.jeep.hp - tVV.hp)'));
R('vehicles.splice(vehicles.indexOf(tVV), 1);');

// ---- 차량 ----
ok(R(`['apc', 'mgtruck', 'misl'].every(t => VEHICLES[t]) && VEHICLES.mgtruck.wpn === 'mg' && VEHICLES.misl.wpn === 'msl' && VEHICLES.apc.armor < 1`) === true, '차량: 새 차량 3종');
R(`park(player, tLS.x, tLS.y); var tMG = makeVehicle('mgtruck', tLS.x + 80, tLS.y); tMG.fuel = 1; vehicles.push(tMG); enterVehicle(player, tMG); player.inv.ammo['556'] = 0;
  mouse.down = true; mouse.x = W / 2 + 400; mouse.y = H / 2; bullets.length = 0;`);
step(30);
ok(R(`bullets.some(b => b.wid === 'vehmg')`) === true, '기관총 트럭: 사격');
ok(R('tMG.load < VEH_WPN.mg.load') === true, '기관총 트럭: 탑재 탄을 먼저 씀 (' + R('tMG.load') + ')');
R(`tMG.load = 0; player.inv.ammo['556'] = 5; tMG.gunCd = 0;`); step(60);
ok(R(`player.inv.ammo['556']`) === 0, '기관총 트럭: 탑재 탄이 떨어지면 운전자 5.56mm 사용');
R(`bullets.length = 0;`); step(30);
ok(R(`bullets.filter(b => b.wid === 'vehmg').length`) === 0, '기관총 트럭: 탄약이 없으면 못 쏨');
R(`mouse.down = false; exitVehicle(player); vehicles.splice(vehicles.indexOf(tMG), 1);`);
// 미사일 차량: 락온 후 추적 미사일
R(`park(player, tLS.x, tLS.y); var tMS = makeVehicle('misl', tLS.x + 80, tLS.y); tMS.fuel = 1; vehicles.push(tMS); enterVehicle(player, tMS);
  park(tTT, tMS.x + 480, tMS.y); tTT.state = 'ground'; missiles.length = 0;
  var sp = worldToScreen(tTT.x, tTT.y, 16); mouse.x = sp.x; mouse.y = sp.y; mouse.down = false;`);
step(40);
ok(R('player.vlock && player.vlock.target === tTT && player.vlock.t >= VEH_WPN.msl.lock') === true, '미사일 차량: 커서 근처 적 락온');
R('mouse.down = true;'); step(2); R('mouse.down = false;');
ok(R('missiles.length === 1 && missiles[0].target === tTT') === true, '미사일 차량: 추적 미사일 발사');
ok(R('tMS.load') === 1, '미사일 차량: 탑재 미사일 1발 남음');
R(`missiles.length = 0; exitVehicle(player); vehicles.splice(vehicles.indexOf(tMS), 1);`);
// 장갑차: 총알 피해 40%
R(`var tAP = makeVehicle('apc', tLS.x + 300, tLS.y); vehicles.push(tAP); park(player, tLS.x, tLS.y);`); give('m416'); R('player.angle = 0; fireWeapon(player);'); step(15);
ok(R('Math.abs((VEHICLES.apc.hp - tAP.hp) - 13 * 0.7 * 0.4) < 0.01') === true, '장갑차: 총알 피해 40% (' + R('(VEHICLES.apc.hp - tAP.hp).toFixed(2)') + ')');
R(`vehicles.splice(vehicles.indexOf(tAP), 1);`);
// 봇: 무장 차량을 타고 표적을 쏨
R(`var tBV = makeVehicle('mgtruck', tLS.x + 150, tLS.y + 150); tBV.fuel = 1; vehicles.push(tBV); park(tTT, tBV.x - 60, tBV.y); `);
R(`tTT.ai = makeAI(); tTT.ai.aggro = 0.8; enterVehicle(tTT, tBV); tTT.ai.vehT = game.time; tTT.ai.target = player; tTT.ai.visible = true; park(player, tBV.x + 420, tBV.y); player.invulnT = game.time + 99;`);
R('bullets.length = 0;');
for (let i = 0; i < 6; i++) { R('tTT.ai.target = player; tTT.ai.visible = true; tTT.ai.seenT = game.time;'); step(20); }
ok(R(`tTT.vehicle === tBV && bullets.some(b => b.wid === 'vehmg' && b.owner === tTT) || game.shotsHit >= 0 && tTT.vehicle === tBV && tBV.load < VEH_WPN.mg.load`) === true, '봇: 기관총 트럭에서 내리지 않고 사격 (' + R('tBV.load') + ')');
R(`tTT.ai = null; if (tTT.vehicle) exitVehicle(tTT); vehicles.splice(vehicles.indexOf(tBV), 1); player.invulnT = 0;`);

// ---- 감자 모드 ----
R(`MUT.potato = true; park(player, tLS.x, tLS.y);`); give('m416');
R(`park(tTT, tLS.x + 200, tLS.y); tTT.hp = 1; tTT.inv.helmet = 0; tTT.inv.vest = 0; hurt(tTT, 50, player, 'M416', { gun: 'm416' });`);
ok(R(`!tTT.alive && player.inv.guns[0].id !== 'm416' && player.inv.guns[0].mag === GUNS[player.inv.guns[0].id].mag`) === true, '감자 모드: 총으로 처치하면 그 총이 바뀜 → ' + R('player.inv.guns[0].id'));
R(`var tPOT = makePotato(tLS.x + 100, tLS.y + 100); addObstacle(tPOT); var before = player.inv.guns[0].id; equip(player, 0, true); damageObstacle(tPOT, 999, player);`);
ok(R('tPOT.dead && player.inv.guns[0].id !== before') === true, '감자 모드: 감자를 부수면 손에 든 총이 바뀜');
R(`player.inv.guns[0] = null; player.inv.guns[1] = null; equip(player, 2, true); var tPOT2 = makePotato(tLS.x + 140, tLS.y + 100); addObstacle(tPOT2); damageObstacle(tPOT2, 999, player);`);
ok(R('!!player.inv.guns[0]') === true, '감자 모드: 총이 없으면 새 총을 받음');
ok(R(`potatoPool().every(k => !GUNS[k].toy && !GUNS[k].missile)`) === true, '감자 모드: 장난감 총·미사일은 나오지 않음');
ok(R(`MUTATORS[MUTATORS.length - 1].id === 'potato'`) === true, '감자 모드: 뮤테이터 맨 뒤 (맵 코드 비트 유지)');
ok(R(`MUT_IDS.indexOf('potato') === 10 && MUT_IDS.indexOf('weather') === 11 && MUT_IDS.indexOf('daycycle') === 12`) === true, '맵 코드 비트: 감자 10 · 날씨 11 · 시간 흐름 12 고정');
// 봇: 감자를 부숨
R(`tTT.alive = true; park(tTT, tLS.x - 300, tLS.y); tTT.ai = makeAI(); tTT.ai.target = null; tTT.inv.guns[0] = { id: 'm9', mag: 15, reloadT: 0 }; equip(tTT, 0, true); tTT.deployT = 0;
  var tPOT3 = makePotato(tTT.x - 150, tTT.y); addObstacle(tPOT3); tTT.ai.potT = 0;`);
for (let i = 0; i < 10 && !R('tPOT3.dead'); i++) { R('tTT.ai.target = null; tTT.ai.potT = Math.min(tTT.ai.potT, game.time); aiPotato(tTT); tTT.fireCd = 0;'); step(10); }
ok(R('tPOT3.dead') === true, '봇: 감자를 부숴 총을 바꿈 → ' + R('tTT.inv.guns[0] && tTT.inv.guns[0].id'));
R(`MUT.potato = false;`);
// 감자는 뮤테이터가 있을 때만, 섬 생성 뒤에 깜
build('AAAAA1-N'); ok(R(`world.obstacles.filter(o => o.type === 'potato').length`) === 0, '감자: 일반 경기엔 없음');
build('AAAAA1-N-' + (1 << 10).toString(36)); ok(R(`world.obstacles.filter(o => o.type === 'potato').length`) > 80, '감자: 감자 모드에 감자 ' + R(`world.obstacles.filter(o => o.type === 'potato').length`));

console.log(process.exitCode ? '\nSOME FAILED' : '\nALL PASSED');
