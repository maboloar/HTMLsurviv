// v6.6.0 기능 테스트: 미사일 충돌 · 스태미나 단계 · 침수 · 차량 착지 · 감시탑 뛰어내리기 · 훈련장 J · 내보내기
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
// ---- 유도미사일 ----
R(`player.angle = 0; var wM = addObstacle({ type: 'wall', shape: 'rect', x: P.x + PR + 8, y: P.y - 100, w: 30, h: 200, height: 72 }); missiles.length = 0; spawnMissile(player, null);`);
ok(R('missiles[0].x < wM.x') === true, '미사일: 벽에 붙어 쏴도 벽 너머에서 시작하지 않음');
step(3);
ok(R('missiles.length === 0') === true, '미사일: 붙은 벽에서 바로 터짐');
R(`removeObstacle(wM); player.hp = 100; var bM = addObstacle(makeBarrel(P.x + 300, P.y)); missiles.length = 0; player.angle = 0; spawnMissile(player, null);`); step(90);
ok(R('bM.dead || bM.hp <= 0 || !world.obstacles.includes(bM)') === true, '미사일: 폭발 드럼통에 부딪혀 터뜨림');
// ---- 스태미나 단계 ----
R(`player.hp = 100; var Q = makeEntity('t', true); `);
ok(R('Q.stamLv === 1 && Q.stam === 60') === true, '스태미나: 1단계 60으로 시작');
R(`player.stamLv = 1; player.stam = 60; player.boost = 0; player.inv.soda = 2; player.inv.pills = 2; startHeal(player, 'soda'); player.heal.t = player.heal.total;`); step(2);
ok(R('player.stamLv === 2 && player.stam === 80') === true, '스태미나: 음료 → 2단계 80 ' + R('[player.stamLv, player.stam|0]'));
R(`startHeal(player, 'pills'); player.heal.t = player.heal.total;`); step(2);
ok(R('player.stamLv === 3 && player.stam === 100') === true, '스태미나: 진통제 → 3단계 100');
R(`player.boost = 0.001;`); step(2);
ok(R('player.stamLv === 2 && player.stam <= 80') === true, '스태미나: 부스트가 다 떨어지면 한 단계 내려감');
R(`player.stamLv = 3; player.stam = 100; player.hp = 19;`); step(2);
ok(R('player.stamLv === 1 && player.stam <= 60') === true, '스태미나: 체력 20 아래면 1단계');
R(`player.inv.soda = 1; startHeal(player, 'soda'); player.heal.t = player.heal.total;`); step(2);
ok(R('player.stamLv === 1') === true, '스태미나: 체력 20 아래에서는 음료로 단계가 오르지 않음');
R(`player.hp = 100; player.stam = 60;`); step(10);
ok(R('player.stam <= 60.01') === true, '스태미나: 단계 최대치를 넘어 차지 않음');
// ---- 침수 ----
R(`var wv = makeVehicle('jeep', P.x, P.y + 300, 0); vehicles.push(wv); var exN = 0; var _ex = explode; explode = function () { exN++; return _ex.apply(this, arguments); };
  waterDepth = () => 1; deepSea = () => true; wv.surf = 'water'; wv.terrT = 99; wv.z = 0; var hp0 = wv.hp;
  for (let i = 0; i < 30; i++) vehicleWater(wv, VEHICLES.jeep, 1 / 60);`);
ok(R('!wv.dead && wv.hp < hp0') === true, '침수: 깊은 물에서 바로 부서지지 않고 내구도가 깎임');
R(`for (let i = 0; i < 400 && !wv.dead; i++) vehicleWater(wv, VEHICLES.jeep, 1 / 60);`);
ok(R('wv.dead && wv.sunk != null') === true, '침수: 다 깎이면 가라앉기 시작');
R('for (let i = 0; i < 200; i++) { updateSinking(1 / 60); for (const f of pending.splice(0)) f(); }');
ok(R('exN === 0 && !vehicles.includes(wv)') === true, '침수: 터지지 않고 물속으로 사라짐 ' + R('exN'));
R(`explode = _ex; waterDepth = () => 0; deepSea = () => false;`);
// ---- 차량 착지 끼임 ----
R(`var cv = makeVehicle('jeep', P.x - 300, P.y, 0); vehicles.push(cv); var bw = addObstacle({ type: 'wall', shape: 'rect', x: cv.x - 40, y: cv.y - 40, w: 80, h: 80, height: 72 }); cv.z = 0;`);
ok(R('vehStuckAt(cv, cv.x, cv.y)') === true, '착지: 벽 안에 박힌 차 만들기');
R('unstickVehicle(cv);');
ok(R('!vehStuckAt(cv, cv.x, cv.y) && dist(cv.x, cv.y, bw.x + 40, bw.y + 40) < 300') === true, '착지: 가까운 빈자리로 빠져나옴');
R('removeObstacle(bw);');
// ---- 감시탑 뛰어내리기 ----
R(`var T = { x: P.x + 200, y: P.y - 300, s: 90, ladder: { x: P.x + 200, y: P.y - 240 }, occupant: null }; world.towers.push(T); player.hp = 100; player.elev = T; T.occupant = player; player.x = T.x; player.y = T.y; player.angle = 0; game.view3d = false;`);
ok(R('towerLeap(player)') === false, '감시탑: 2D에서는 뛰어내릴 수 없음');
R('game.view3d = true;');
ok(R('towerLeap(player)') === true && R('!player.elev && player.state === "jump"') === true, '감시탑: 2.5D에서 SPACE로 뛰어내림');
step(60);
ok(R('player.state === "ground" && player.hp >= 90 && player.hp <= 96 && player.x > T.x + 100') === true, '감시탑: 바라보는 쪽에 내려앉고 약한 낙하 피해 ' + R('[player.hp|0, (player.x - T.x)|0]'));
R('game.view3d = false; world.towers.pop();');
// ---- 문구·내보내기 ----
ok(R('exportFileName()') === 'htmlsurviv-v' + R('VERSION') + '.html', '내보내기 파일 이름 ' + R('exportFileName()'));
ok(R(`(() => { player.hp = 100; player.outZone = false; hurt(player, 999, null, Lg('자기장', 'The zone'), { zone: true, noArmor: true }); return /독가스/.test(String(deathMessage ? JSON.stringify(deathMessage(player)) : '')); })()`) === false, '독가스 문구 없음');
// ---- 훈련장 J ----
start('training');
R(`player.inv.guns[0] = { id: 'awm', mag: 1, reloadT: 0 }; player.inv.helmet = 3; player.hp = 40; player.stamLv = 3; var sk = player.skin; trainingKey('KeyJ');`);
ok(R(`player.inv.guns[0].id === 'm416' && player.inv.helmet === 2 && player.hp === 100 && player.stamLv === 1 && dist(player.x, player.y, TR_SPAWN.x, TR_SPAWN.y) < 400`) === true, '훈련장: J로 새 캐릭터 (장비·상태 처음처럼, 시작 지점)');
R(`var blk = makeVehicle('jeep', TR_SPAWN.x, TR_SPAWN.y, 0); vehicles.push(blk); trToSpawn(player);`);
ok(R('!pointInVehicle(blk, player.x, player.y, PR) && !circleBlocked(player.x, player.y, PR)') === true, '훈련장: 시작 지점이 막혀 있으면 옆 빈자리');
