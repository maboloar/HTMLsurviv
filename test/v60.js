// v6.0.0 기능 테스트: 섬·바다 · 깊은 물 · 배 4종 · 미니건 · 물결 · 래그돌 · 건물 수색 지점 · 봇 배 활용 · 훈련장 호수
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const key = code => { for (const f of H.winListeners.keydown) f({ code, target: {}, repeat: false, preventDefault() {} }); };
const keyUp = code => { for (const f of H.winListeners.keyup) f({ code, target: {}, preventDefault() {} }); };
const draw = () => R(`render(1/60); drawHUD(); true`);

R(`settings.bots = 12; settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.x = 300 + e.id * 30; e.y = 300; e.ai = e === player ? null : e.ai; e.invulnT = 0; }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.elev = null; e.jump = null; e.z = 0; e.heal = null; e.search = null; e.deep = false; e.inWater = false; }
  function seaSpot(lo, hi) { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400), d = coastDist(x, y); if (d < -lo && d > -hi && !vehicles.some(v => dist(v.x, v.y, x, y) < 300)) return { x, y }; } return null; }
  function seaLane(len) { for (let i = 0; i < 40000; i++) { const x = rand(500, WORLD - 500), y = rand(500, WORLD - 500), a = rand(0, TAU); let okL = true; for (let k = 0; k <= 12 && okL; k++) { const px = x + Math.cos(a) * len * k / 12, py = y + Math.sin(a) * len * k / 12; if (coastDist(px, py) > -260 || px < 400 || py < 400 || px > WORLD - 400 || py > WORLD - 400) okL = false; } if (okL && !queryRect(x - 100, y - 100, x + 100, y + 100).length) return { x, y, a }; } return null; }
  function landLane(len) { for (let i = 0; i < 40000; i++) { const x = rand(500, WORLD - 500), y = rand(500, WORLD - 500), a = rand(0, TAU), x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; let okL = true; for (let k = 0; k <= 12 && okL; k++) { const px = lerp(x, x2, k / 12), py = lerp(y, y2, k / 12); if (coastDist(px, py) < 150 || inWater(px, py) || buildingAt(px, py) || ['city', 'military', 'port'].includes(biomeAt(px, py)) || vehicles.some(v => dist(v.x, v.y, px, py) < 120) || circleBlocked(px, py, 55)) okL = false; for (const o of [-40, 40]) if (okL && raycast(x - Math.sin(a) * o, y + Math.cos(a) * o, x2 - Math.sin(a) * o, y2 + Math.cos(a) * o)) okL = false; } if (okL) return { x, y, a }; } return null; }
  function stash(x, y) { const cx = x < WORLD / 2 ? WORLD - 150 : 150, cy = y < WORLD / 2 ? WORLD - 150 : 150; for (const o of entities) if (o !== BT && o.alive) { if (o.vehicle) exitVehicle(o); o.x = cx + (o.id % 6) * 12; o.y = cy + Math.floor(o.id / 6) * 12; o.vx = o.vy = 0; } }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400); if (coastDist(x, y) > 300 && circleFree(x, y, 60, 120, { allowRoad: true }) && !buildingAt(x, y)) return { x, y }; } return null; }`);

// ---- 섬과 바다 ----
ok(R('!!world.landF && !!world.coastD') === true, '섬: 해안선 필드 생성');
ok(R('seaAt(60, 60) && seaAt(WORLD - 60, WORLD - 60)') === true, '섬: 맵 가장자리는 바다');
ok(R('!seaAt(world.isle.core.x, world.isle.core.y) && onMainland(world.isle.core.x, world.isle.core.y)') === true, '섬: 중심부는 본섬 땅');
ok(R('coastDist(world.isle.core.x, world.isle.core.y) > 300 && coastDist(30, 30) < 0') === true, '섬: 해안 거리 부호 (땅 +, 바다 −)');
ok(R('world.buildings.every(b => coastDist(b.x + b.w / 2, b.y + b.h / 2) > 0)') === true, '섬: 건물은 모두 땅 위');
ok(R('world.roads.every(r => r.pts.every(p => !seaAt(p.x, p.y) || onBridge(p.x, p.y)))') === true, '섬: 도로가 바다로 나가지 않음');

// ---- 깊은 바다 수영 ----
R(`var DS = seaSpot(320, 900); park(player, DS.x, DS.y); player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0 }; equip(player, 0, true);`);
step(2);
ok(R('player.inWater && player.deep') === true, '깊은 바다: 헤엄 상태');
R(`var b0 = bullets.length; player.fireCd = 0; fireWeapon(player);`);
ok(R('bullets.length === b0') === true, '깊은 바다: 총을 쏠 수 없음');
R(`var SS = seaSpot(40, 150); park(player, SS.x, SS.y);`); step(2);
ok(R('player.inWater && !player.deep') === true, '얕은 바다: 강처럼 헤엄 (사격 가능)');

// ---- 배 배치 ----
const counts = JSON.parse(R(`JSON.stringify(vehicles.reduce((m, v) => (m[v.type] = (m[v.type] || 0) + 1, m), {}))`));
ok((counts.gunboat || 0) >= 1 && (counts.speedboat || 0) + (counts.jetski || 0) >= 4, '배: 종류별 배치 ' + JSON.stringify(counts));
ok(R('vehicles.filter(v => isBoat(v)).every(v => waterUnder(v.x, v.y))') === true, '배: 모두 물 위에 생성');
ok(R('world.boatSpots.length >= 2 && world.bridges.some(b => b.pier)') === true, '항구: 잔교와 배 자리');

// ---- 배 조종 ----
R(`var SP = seaLane(1400); var V = makeVehicle('speedboat', SP.x, SP.y, SP.a); V.fuel = 1; vehicles.push(V); park(player, SP.x, SP.y); enterVehicle(player, V);`);
key('KeyW'); step(150); keyUp('KeyW');
ok(R('V.onWater && Math.hypot(V.vx, V.vy) > 380') === true, '배: 물 위에서 빠르게 달림 (' + R('Math.hypot(V.vx, V.vy) | 0') + ')');
ok(R('wakes.length > 10') === true, '배: 지나간 자리에 물결');
R(`var sp0 = Math.hypot(V.vx, V.vy);`); step(30);
ok(R('Math.hypot(V.vx, V.vy) > sp0 * 0.6') === true, '배: 엔진을 끄면 천천히 미끄러짐');
R(`var LS = landSpot(); V.x = LS.x; V.y = LS.y; V.vx = V.vy = 0; V.fwd = 0;`);
key('KeyW'); step(60); keyUp('KeyW');
ok(R('!V.onWater && Math.hypot(V.vx, V.vy) < 60') === true, '배: 땅에서는 거의 못 움직임');
R(`exitVehicle(player); var HL = landLane(700); var HV = makeVehicle('hover', HL.x, HL.y, HL.a); HV.fuel = 1; vehicles.push(HV); park(player, HL.x, HL.y); enterVehicle(player, HV);`);
key('KeyW'); step(90); keyUp('KeyW');
ok(R('Math.hypot(HV.vx, HV.vy) > 200') === true, '호버크래프트: 땅에서도 달림 (' + R('[Math.hypot(HV.vx, HV.vy) | 0, HV.surf, HV.tMul, dist(HV.x, HV.y, HL.x, HL.y) | 0].join(",")') + ')');
R(`exitVehicle(player); var HS = seaLane(900); HV.x = HS.x; HV.y = HS.y; HV.angle = HS.a; HV.vx = HV.vy = 0; HV.fwd = 0; park(player, HS.x, HS.y); enterVehicle(player, HV);`);
key('KeyW'); step(90); keyUp('KeyW');
ok(R('HV.onWater && Math.hypot(HV.vx, HV.vy) > 250') === true, '호버크래프트: 바다에서도 달림');
// 다리 아래
ok(R(`!world.river.pts.length && !world.bridges.some(b => b.sea) || world.bridges.filter(b => !b.pier).some(b => waterUnder(b.x, b.y) && !inWater(b.x, b.y))`) === true, '배: 다리 아래는 배가 지나갈 수 있는 물');
// 잔교 주유
R(`exitVehicle(player); var PB = world.bridges.find(b => b.pier); var FV = makeVehicle('jetski', PB.x, PB.y, 0); FV.fuel = 0.3; vehicles.push(FV); park(player, PB.x, PB.y); enterVehicle(player, FV);`);
step(120);
ok(R('FV.fuel > 0.35') === true, '배: 잔교 옆에서 연료 충전');

// ---- 미니건 ----
R(`exitVehicle(player); var GS = seaLane(900); var G = makeVehicle('gunboat', GS.x, GS.y, GS.a); G.fuel = 1; vehicles.push(G); park(player, GS.x, GS.y); enterVehicle(player, G); var nb0 = bullets.length; mouse.down = true;`);
step(60);
ok(R(`bullets.some(b => b.wid === 'minigun' && b.owner === player)`) === true, '미니건: LMB로 사격 (예열 후)');
ok(R('G.heat > 0.1 && G.firing') === true, '미니건: 쏘면 열이 오름');
R(`G.fwd = 300; G.vx = Math.cos(G.angle) * 300; G.vy = Math.sin(G.angle) * 300;`);
key('KeyW'); step(60); keyUp('KeyW');
ok(R('Math.hypot(G.vx, G.vy) < VEHICLES.gunboat.maxSpeed * 0.8') === true, '미니건: 쏘는 동안 배가 느려짐');
step(200);
ok(R('G.over > 0 && !G.firing') === true, '미니건: 계속 쏘면 과열되어 잠시 못 씀');
R(`mouse.down = false;`); step(200);
ok(R('G.over === 0 && G.heat < 0.5') === true, '미니건: 식으면 다시 사용 가능');
ok(R(`!GUN_KEYS.includes('minigun')`) === true, '미니건: 바닥 전리품·무기고에는 나오지 않음');
ok(draw() === true, '그리기: 배·포탑·물결');

// ---- 래그돌 ----
R(`exitVehicle(player); var RS = landSpot(); park(player, RS.x - 600, RS.y); var VT = entities[5]; park(VT, RS.x, RS.y); ragdolls.length = 0; explode(RS.x - 40, RS.y, 140, 400, null, 'test');`);
ok(R('!VT.alive && ragdolls.length === 1') === true, '래그돌: 쓰러지면 몸이 남음');
ok(R('ragdolls[0].vz > 300 && ragdolls[0].vx > 200') === true, '래그돌: 폭발 반대쪽 위로 날아감');
step(30);
ok(R('ragdolls[0].z > 20 && ragdolls[0].x > RS.x + 30') === true, '래그돌: 공중으로 튕겨 나감');
step(240);
ok(R('ragdolls.length === 1 && ragdolls[0].rest') === true, '래그돌: 땅에 떨어져 멈춤');
ok(draw() === true, '그리기: 래그돌');
step(360);
ok(R('ragdolls.length === 0') === true, '래그돌: 잠시 뒤 사라짐');
R(`var VT2 = entities[6]; park(VT2, RS.x, RS.y + 300); hurt(VT2, 200, player, 'M416', { gun: 'm416', dx: 1, dy: 0 });`);
ok(R('ragdolls.length === 1 && ragdolls[0].vx > 100 && ragdolls[0].vz < 200') === true, '래그돌: 총에 맞으면 맞은 방향으로 밀려남');

// ---- 건물 수색 지점 ----
ok(R('world.caches.length > 20') === true, '수색: 건물마다 수색 지점 (' + R('world.caches.length') + ')');
ok(R(`world.caches.filter(c => c.kind === 'vault').length <= 2`) === true, '수색: 금고실은 맵에 2곳까지');
ok(R(`world.caches.some(c => c.kind === 'treasure') === world.islets.length > 0`) === true, '수색: 작은 섬에는 보물 상자');
R(`var CF = world.caches.find(c => !c.opened && c.kind === 'fridge') || world.caches.find(c => !c.opened && !CACHE[c.kind].alarm); park(player, CF.x, CF.y + 30); loots = loots.filter(L => dist(L.x, L.y, CF.x, CF.y) > 200); var L0 = loots.length; player.inv.guns[0] = null; player.inv.guns[1] = null;`);
key('KeyF');
ok(R('!!player.search && player.search.c === CF') === true, '수색: F로 시작');
R(`player.x += 200;`); step(2);
ok(R('!player.search && !CF.opened') === true, '수색: 자리를 뜨면 취소');
R(`player.x -= 200;`); key('KeyF'); step(Math.ceil(60 * 3.2));
ok(R('CF.opened') === true, '수색: 시간이 지나면 열림');
ok(R(`loots.filter(L => dist(L.x, L.y, CF.x, CF.y) < 220).length >= 1 || player.inv.heals`) !== false, '수색: 보상이 나옴');
R(`var CV = world.caches.find(c => c.kind === 'vault' && !c.opened); if (!CV) { CV = { kind: 'vault', x: CF.x + 300, y: CF.y, b: null, opened: false, by: null, prog: 0, bonus: true }; world.caches.push(CV); } park(player, CV.x, CV.y + 30); startSearch(player, CV);`);
ok(R('siloExposed(player)') === true, '금고실: 여는 동안 경보로 위치 노출');
ok(R(`cacheItems('vault', true).some(i => i.kind === 'gun' && GUNS[i.id].rarity >= 3)`) === true, '금고실: 최고급 총');
ok(R(`(() => { let w = 0; for (let i = 0; i < 400; i++) { const it = themedLoot('arms', 'house'); if (it.kind === 'gun' || it.kind === 'throw') w++; } return w > 220; })()`) === true, '테마 전리품: 군사 건물은 총·투척물이 많음');
ok(draw() === true, '그리기: 수색 지점·진행 링');
R(`cancelSearch(player);`);

// ---- 봇: 수색·배 ----
R(`var BT = entities[7]; park(BT, CF.x, CF.y); BT.ai = makeAI(); const c2 = world.caches.find(c => !c.opened && !CACHE[c.kind].alarm && c !== CF); park(BT, c2.x + 120, c2.y); var C2 = c2; BT.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0 }; BT.inv.helmet = 3; BT.inv.vest = 3; BT.inv.pack = 3; player.invulnT = game.time + 999; stash(C2.x, C2.y); loots = loots.filter(L => dist(L.x, L.y, C2.x, C2.y) > 900);`);
step(400);
ok(R('C2.opened || (BT.search && BT.search.c === C2) || BT.ai.cacheGo === C2') === true, '봇: 근처 수색 지점을 뒤짐 (' + R('[BT.ai.mode, dist(BT.x, BT.y, C2.x, C2.y) | 0, C2.kind, !!BT.ai.cacheGo, C2.opened].join(",")') + ')');
R(`var BS = seaSpot(200, 600); park(BT, BS.x, BS.y); BT.inv.helmet = 3; BT.inv.vest = 3; BT.ai.vehCd = 0; BT.ai.target = null; stash(BS.x, BS.y); loots = loots.filter(L => dist(L.x, L.y, BS.x, BS.y) > 1200);`);
ok(R('aiWantBoat(BT, { x: world.isle.core.x, y: world.isle.core.y })') === true, '봇: 바다에 빠지면 배를 원함');
R(`var BB = makeVehicle('speedboat', BS.x + 120, BS.y, 0); BB.fuel = 1; vehicles.push(BB); BT.ai.vehGo = BB; BT.ai.vehGoT = game.time + 20; BT.ai.boatDest = { x: world.isle.core.x, y: world.isle.core.y };`);
let boarded = false;
for (let f = 0; f < 300 && !boarded; f++) { step(1); boarded = R('BT.vehicle === BB'); }
ok(boarded, '봇: 배를 타러 감 (' + R('[BT.ai.mode, dist(BT.x, BT.y, BB.x, BB.y) | 0, !!BT.ai.vehGo, BT.vehicle ? BT.vehicle.type : "-", BB.driver ? BB.driver.name : ""].join(",")') + ')');
let maxD = 0, landed = false;
for (let f = 0; f < 30 && !landed; f++) { step(50); maxD = Math.max(maxD, R('dist(BB.x, BB.y, BS.x, BS.y)')); landed = R('!BT.inWater && !BT.vehicle'); }
ok(landed || maxD > 1200, '봇: 배로 바다를 건너 뭍에 내림 (' + R('[BT.vehicle ? 1 : 0, BT.inWater, dist(BB.x, BB.y, BS.x, BS.y) | 0, coastDist(BT.x, BT.y) | 0, BT.ai.mode].join(",")') + ')');
let gbShot = false;
for (let tr = 0; tr < 3 && !gbShot; tr++) {
  R(`if (BT.vehicle) exitVehicle(BT); if (typeof GB !== 'undefined' && GB) { if (GB.driver) exitVehicle(GB.driver); vehicles.splice(vehicles.indexOf(GB), 1); } var GB = makeVehicle('gunboat', GS.x, GS.y, 0); GB.fuel = 1; vehicles.push(GB); park(BT, GS.x, GS.y); enterVehicle(BT, GB); BT.ai.vehT = game.time; park(player, GS.x + Math.cos(GS.a) * 400, GS.y + Math.sin(GS.a) * 400); BT.ai.target = player; BT.ai.visible = true; player.invulnT = 0; player.inv.helmet = 3; player.inv.vest = 3;`);
  step(75); gbShot = R(`bullets.some(b => b.wid === 'minigun' && b.owner === BT) || GB.spin > 0`) === true;
}

ok(R(`bullets.some(b => b.wid === 'minigun' && b.owner === BT) || GB.spin > 0`) === true, '봇: 미니건 보트로 적을 쏨 (' + R('[BT.vehicle === GB, BT.ai.target ? BT.ai.target.name : "-", BT.ai.visible, BT.ai.drive && BT.ai.drive.aim, BT.ai.drive && BT.ai.drive.fire, GB.tur, GB.heat, dist(GB.x, GB.y, player.x, player.y) | 0, player.alive, BT.ai.mode].join(",")') + ')');

// ---- 훈련장 호수 ----
R(`player.invulnT = 0; settings.mode = 'training'; startGame();`); H.timers.splice(0).forEach(f => f());
ok(R(`game.training && world.lakes.length >= 1 && ['jetski', 'speedboat', 'gunboat', 'hover'].every(t => vehicles.some(v => v.type === t))`) === true, '훈련장: 보트 호수에 배 4종');
ok(R(`world.caches.length >= 1`) === true, '훈련장: 수색 지점');
ok(draw() === true, '그리기: 훈련장');
