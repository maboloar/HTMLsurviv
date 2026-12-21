// v6.4.0 기능 테스트: 2D 점프 금지 · 쌍권총 · 미사일 락온 경고 · 지뢰 재위장 지연 · 지역 문구 · 창 닫기 확인 · 2.5D 수송기 · 소리
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const start = (mode, muts) => {
  R(`settings.bots = 10; settings.mode = '${mode}'; ${muts ? `settings.mut = ${JSON.stringify(muts)}; settings.terrain = 'normal';` : ''} startGame();`); H.timers.splice(0).forEach(f => f());
  R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.z = 0; }
    zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0; ballistics.length = 0; missiles.length = 0;
    for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }`);
};
const setup = `
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.elev = null; e.jump = null; e.hop = null; e.z = 0; e.heal = null; e.cook = null; e.building = null; e.stam = 100; e.hopCd = 0; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400); if (coastDist(x, y) > 500 && !world.buildings.some(b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < 500) && riverInfo(x, y).d > 500 && !world.lakes.some(l => dist(l.x, l.y, x, y) < l.R + 500) && circleFree(x, y, 120, 160, { allowRoad: true }) && !inWater(x, y)) return { x, y }; } return null; }
  var tLS = landSpot(); park(player, tLS.x, tLS.y);
  for (const o of queryRect(tLS.x - 700, tLS.y - 700, tLS.x + 700, tLS.y + 700)) if (!o.dead) removeObstacle(o);
  loots = loots.filter(L => dist(L.x, L.y, tLS.x, tLS.y) > 900); vehicles = vehicles.filter(v => dist(v.x, v.y, tLS.x, tLS.y) > 900);`;

// ---- 2D에서는 점프 불가 (모든 모드) ----
for (const [mode, muts, label] of [['classic', null, '클래식'], ['custom', ['shock'], '충격파 뮤테이터'], ['custom', ['minefield', 'night'], '지뢰밭·야간'], ['training', null, '훈련장']]) {
  start(mode, muts); R(setup);
  R(`var tB = entities.find(e => e !== player && e.alive); park(tB, tLS.x + 200, tLS.y); game.view3d = false;`);
  ok(R('startHop(player)') === false && R('!player.hop') === true, `2D 점프 불가: 플레이어 (${label})`);
  ok(R('startHop(tB)') === false && R('!tB.hop') === true, `2D 점프 불가: 봇 (${label})`);
  R(`keys.Space = true;`); step(3); R(`keys.Space = false;`);
  ok(R('!player.hop && player.z === 0') === true, `2D: SPACE를 눌러도 뜨지 않음 (${label})`);
  R('game.view3d = true;');
  ok(R('startHop(player)') === true, `2.5D에서는 점프 가능 (${label})`);
}
R('game.view3d = false;');

// ---- 쌍권총 ----
start('classic'); R(setup);
R(`player.inv.guns = [null, null]; player.slot = 2; player.inv.ammo['9mm'] = 120;
  spawnLootItem(tLS.x + 10, tLS.y, { kind: 'gun', id: 'm9', mag: 15 }, false); spawnLootItem(tLS.x - 10, tLS.y, { kind: 'gun', id: 'm9', mag: 10 }, false);`);
step(10);
ok(R('player.inv.guns.filter(Boolean).length') === 1 && R('!!player.inv.guns[0] && player.inv.guns[0].dual') === true, '쌍권총: 같은 권총 두 자루 → 한 칸 (자동 줍기)');
ok(R('player.inv.guns[0].mag') === 0 && R('gunMag(player.inv.guns[0])') === 30, '쌍권총: 빈 채로 합쳐지고 탄창 최대 2배');
ok(R('gunName(player.inv.guns[0])').includes('M9') && /듀얼|Dual/.test(R('gunName(player.inv.guns[0])')), '쌍권총: 이름 "듀얼 M9" → ' + R('gunName(player.inv.guns[0])'));
R(`player.inv.guns[0].mag = gunMag(player.inv.guns[0]); equip(player, 0, true); player.deployT = 0; player.fireCd = 0; player.angle = 0; bullets.length = 0; fireWeapon(player); var h1 = player.hand, y1 = bullets[0].y, cd1 = player.fireCd;`);
ok(Math.abs(R('cd1') - 0.16 * 0.58) < 1e-6, '쌍권총: 연사 간격 짧아짐 ' + R('cd1.toFixed(3)'));
R(`player.fireCd = 0; fireWeapon(player); var y2 = bullets[1].y;`);
ok(R('player.hand !== h1') === true && R('Math.abs(y1 - y2) > 10') === true, '쌍권총: 좌우 손에서 번갈아 발사');
R(`player.inv.guns[0].mag = 3; startReload(player);`);
ok(Math.abs(R('player.inv.guns[0].reloadMax') - 1.4 * 2) < 1e-6, '쌍권총: 재장전 시간 2배');
step(180);
ok(R('player.inv.guns[0].mag') === 30, '쌍권총: 재장전하면 30발까지');
R(`var nL = loots.length; dropFromInv(player, { kind: 'gun', slot: 0 });`);
ok(R('!!player.inv.guns[0] && !player.inv.guns[0].dual && player.inv.guns[0].id === "m9"') === true && R('loots.length - nL') === 1, '쌍권총: 버리면 한 자루만 떨어지고 한 자루는 손에');
ok(R('player.inv.guns[0].mag + loots[loots.length - 1].item.mag') === 30, '쌍권총: 버릴 때 탄 나눔');
R(`player.inv.guns = [{ id: 'm9', mag: 15, reloadT: 0 }, null]; loots.length = 0; spawnLootItem(tLS.x, tLS.y, { kind: 'gun', id: 'deagle', mag: 7 }, false);`); step(6);
ok(R('!player.inv.guns[0].dual && player.inv.guns[1] && player.inv.guns[1].id === "deagle"') === true, '쌍권총: 다른 권총끼리는 합쳐지지 않음');
R(`player.inv.guns = [{ id: 'm416', mag: 30, reloadT: 0 }, null]; loots.length = 0; spawnLootItem(tLS.x, tLS.y, { kind: 'gun', id: 'm416', mag: 30 }, false);`); step(6);
ok(R('!player.inv.guns[0].dual') === true, '쌍권총: 권총이 아니면 합쳐지지 않음');
R(`var tD = entities.find(e => e !== player); park(tD, tLS.x + 300, tLS.y); tD.inv.guns = [{ id: 'python', mag: 12, reloadT: 0, dual: true }, null]; loots.length = 0; hurt(tD, 999, player, 'test');`);
ok(R(`loots.filter(L => L.item.kind === 'gun' && L.item.id === 'python').length`) === 2, '쌍권총: 쓰러지면 두 자루가 떨어짐');
R(`tD.alive = true; tD.inv.guns = [{ id: 'deagle', mag: 7, reloadT: 0 }, { id: 'm416', mag: 30, reloadT: 0 }]; tD.inv.ammo['762'] = 30;`);
ok(R(`lootValue(tD, { kind: 'gun', id: 'deagle', mag: 7 }) > 0`) === true, '봇: 같은 권총을 주워 쌍권총으로 만들려 함');
ok(R(`slotScore(tD, { id: 'deagle', dual: true }) > slotScore(tD, { id: 'deagle' })`) === true, '봇: 쌍권총 칸을 더 높게 평가');

// ---- 미사일 락온 경고 ----
R(`park(player, tLS.x, tLS.y); var tL = entities.find(e => e !== player); park(tL, tLS.x + 700, tLS.y);
  tL.ai = makeAI(); tL.inv.guns = [{ id: 'javelin', mag: 1, reloadT: 0 }, null]; tL.inv.ammo.msl = 2; equip(tL, 0, true); tL.deployT = 0;
  tL.ai.target = player; tL.ai.visible = true; tL.ai.seenT = game.time; tL.ai.reactT = 0; player.invulnT = game.time + 99;`);
let seenPartial = false, warned = false;
for (let i = 0; i < 60; i++) {
  R('tL.ai.target = player; tL.ai.visible = true; tL.ai.seenT = game.time; tL.ai.think = 1;');
  step(1);
  const L = R('(() => { const L = lockOn(player); return L ? L.p : 0; })()');
  if (L > 0 && L < 1) seenPartial = true;
  if (L > 0) warned = true;
  if (R('missiles.length') > 0) break;
}
ok(warned, '락온 경고: 봇이 미사일로 조준하는 동안 표적이 알 수 있음 ' + R('JSON.stringify({ mode: tL.ai.mode, ev: !!tL.ai.evade, tgt: tL.ai.target && tL.ai.target.name, lock: tL.lock && tL.lock.t, d: dist(tL.x, tL.y, player.x, player.y) | 0, los: hasLOS(tL.x, tL.y, player.x, player.y, true), slot: tL.slot, g: curGun(tL) && curGun(tL).id, mag: curGun(tL) && curGun(tL).mag, st: tL.state, heal: !!tL.heal, ul: !!tL.ai.ulGo, silo: !!tL.ai.siloGo, pg: player.inv.guns.map(g => g && g.id) })'));
ok(seenPartial, '락온 경고: 잠금이 서서히 차오름 (발사 전에 경고)');
R(`missiles.length = 0; tL.ai = null; tL.lock = { target: player, t: 0.3 };`);
ok(Math.abs(R('lockOn(player).p') - 0.5) < 1e-6, '락온 경고: 진행도 계산');
let drew = true; try { R('drawLockWarning(player);'); } catch (e) { drew = false; }
ok(drew, '락온 경고: HUD 그리기');
R(`tL.lock = null; var tV = makeVehicle('misl', tLS.x + 500, tLS.y + 200); vehicles.push(tV); tL.vlock = { target: player, t: VEH_WPN.msl.lock };`);
ok(R('lockOn(player).p') === 1, '락온 경고: 미사일 차량 락온도 경고');
R(`tL.vlock = null; vehicles.splice(vehicles.indexOf(tV), 1); player.invulnT = 0;`);
ok(R('!!lockOn && Sfx.names.includes("lockwarn") && Sfx.names.includes("lockwarnHi")') === true, '락온 경고: 경고음');

// ---- 지뢰 재위장 지연 ----
R(`mines.length = 0; mineDirty(); var tM = { type: 'mine', x: tLS.x + 260, y: tLS.y, owner: entities.find(e => e !== player), armT: 0, t: 5, trig: -1, seenT: game.time }; mines.push(tM); mineDirty();`);
ok(R('mineShootable(tM, player)') === true, '지뢰: 드러난 직후 사격 가능');
R('tM.seenT = game.time - 9;');
ok(R('mineShootable(tM, player) && mineReveal(tM) > 0.4') === true, '지뢰: 멀어진 뒤 9초가 지나도 아직 사격 가능 (예전 6초)');
R('tM.seenT = game.time - 12.5;');
ok(R('mineShootable(tM, player)') === false, '지뢰: 12초 뒤에는 다시 숨음');
R('mines.length = 0; mineDirty();');

// ---- 지역 문구: 경계에서 왔다 갔다 해도 반복하지 않음 ----
const regPair = R(`JSON.stringify((() => {
  for (let i = 0; i < 40000; i++) {
    const x = rand(800, WORLD - 800), y = rand(800, WORLD - 800);
    if (coastDist(x, y) < 300 || inWater(x, y)) continue;
    const A = regionAt(x, y), B = regionAt(x + 160, y);
    if (A !== B && coastDist(x + 160, y) > 300 && !inWater(x + 160, y) && !circleBlocked(x, y, PR + 30) && !circleBlocked(x + 160, y, PR + 30) && !buildingAt(x, y) && !buildingAt(x + 160, y)) return { x, y };
  }
  return null;
})())`);
const RP = JSON.parse(regPair);
ok(!!RP, '지역 경계 찾기');
if (RP) {
  R(`park(player, ${RP.x}, ${RP.y}); game.lastRegion = null; game.regSeen = null; hud.townT = 0;`);
  step(2);
  const nameA = R('hud.town');
  R('hud.townT = 0; hud.town = "";');
  for (let k = 0; k < 4; k++) { R(`player.x = ${RP.x + 160};`); step(20); R(`player.x = ${RP.x};`); step(20); }
  ok(R('hud.town') === '', '지역 문구: 경계를 잠깐씩 넘나들면 바뀌지 않음');
  R(`player.x = ${RP.x + 160};`); step(90);
  const nameB = R('hud.town');
  ok(nameB && nameB !== nameA, '지역 문구: 새 지역에 머물면 표시 → ' + nameB);
  R('hud.town = ""; hud.townT = 0;'); R(`player.x = ${RP.x};`); step(90);
  ok(R('hud.town') === '', '지역 문구: 방금 지나온 지역으로 돌아가면 다시 띄우지 않음');
}

// ---- 창 닫기/새로고침 확인 ----
const bu = H.winListeners.beforeunload || [];
ok(bu.length === 1, '창 닫기 확인: beforeunload 등록');
const ev = () => { const e = { prevented: false, returnValue: undefined, preventDefault() { this.prevented = true; } }; return e; };
R(`player.alive = true; game.finished = false; game.demo = false; document.getElementById('menu').classList.remove('show');`);
let e1 = ev(); bu[0](e1);
ok(e1.prevented && e1.returnValue === '', '창 닫기 확인: 경기 중에는 확인 창');
R('game.finished = true;'); let e2 = ev(); bu[0](e2);
ok(!e2.prevented, '창 닫기 확인: 경기가 끝나면 묻지 않음');
R(`game.finished = false; document.getElementById('menu').classList.add('show');`); let e3 = ev(); bu[0](e3);
ok(!e3.prevented, '창 닫기 확인: 메뉴 화면에서는 묻지 않음');
R(`document.getElementById('menu').classList.remove('show');`);

// ---- 2.5D 수송기 · 소리 ----
let planeOk = true;
try { R(`game.view3d = true; P3.T = 0.6; drawPlane3D(tLS.x, tLS.y, 0.7, 1.25); P3.T = 0; drawPlaneShape(tLS.x, tLS.y, 0.7, 1.25, false);`); } catch (e) { planeOk = false; console.log(e.message); }
ok(planeOk, '수송기: 2.5D 입체 그리기');
let vehOk = true;
try { R(`P3.T = 0.6; for (const t of Object.keys(VEHICLES)) { const v = makeVehicle(t, tLS.x, tLS.y, 0.8); drawVehicle(v, 0); v.angle = 2.7; drawVehicle(v, 0); v.dead = true; drawVehicle(v, 0); } P3.T = 0;`); } catch (e) { vehOk = false; console.log(e.message); }
ok(vehOk, '차량: 2.5D 입체 모델 (오토바이·자동차·트럭·장갑차·배) 그리기');
ok(R(`Object.keys(VEH3).every(t => VEHICLES[t])`) === true, '차량: 입체 모델 표가 실제 차량과 맞음');
ok(R(`['revolver', 'autoShotgun', 'stepHard', 'stepWood', 'stepSnow', 'stepSand', 'stepIce', 'bird', 'cricket', 'gull', 'thunder', 'casing', 'dualUp'].every(n => Sfx.names.includes(n))`) === true, '소리: 새 효과음');
ok(R(`GUNS.python.sound === 'revolver' && GUNS.saiga.sound === 'autoShotgun'`) === true, '소리: 리볼버·연사 산탄총 전용 총성');
R(`park(player, tLS.x, tLS.y);`);
ok(['step', 'stepHard', 'stepSnow', 'stepSand'].includes(R('stepSound(player)')), '소리: 땅 종류별 발소리 → ' + R('stepSound(player)'));
R(`player.building = world.buildings[0];`); ok(R('stepSound(player)') === 'stepWood', '소리: 실내 바닥 발소리'); R('player.building = null;');
let amb = true; try { for (let i = 0; i < 30; i++) R('updateAmbience(0.5, player);'); } catch (e) { amb = false; console.log(e.message); }
ok(amb, '소리: 주변 소리 갱신');

console.log(process.exitCode ? '\nSOME FAILED' : '\nALL PASSED');
