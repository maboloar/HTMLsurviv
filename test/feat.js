// 확장 기능 테스트: 도탄 / 미사일 / 영혼 교환 / 감시탑 / 점프대 / 경사로 / 특수장비 / 이벤트 / 현상금 / 봇 운전
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const key = code => { for (const f of H.winListeners.keydown) f({ code, target: {}, repeat: false, preventDefault() {} }); };
R(`settings.bots = 12; startGame();`); H.timers.splice(0).forEach(f => f());
// 격리된 시험장
R(`var TX=4500, TY=4500; for (let i=0;i<800;i++){ const x=rand(1400,WORLD-1400), y=rand(1400,WORLD-1400); let bad=false; for(let a=0;a<TAU;a+=0.25) for (let r=0;r<=1300;r+=80) { const qx=x+Math.cos(a)*r, qy=y+Math.sin(a)*r; if (inWater(qx,qy) || onIce(qx,qy)) bad=true; } if(!bad){TX=x;TY=y;break;} }
  plane = null;
  for (const e of entities) { e.state='ground'; e.alive=true; e.hp=100; e.x = 200 + e.id * 40; e.y = 200; if (e.ai) { e.ai = null; } e.moveX=0; e.moveY=0; }
  player.x=TX; player.y=TY;
  for (const o of queryRect(TX-1400,TY-1400,TX+1400,TY+1400)) removeObstacle(o);
  world.bushes = world.bushes.filter(b=>dist(b.x,b.y,TX,TY)>1500); world.fields = world.fields.filter(f=>dist(f.x+f.w/2,f.y+f.h/2,TX,TY)>1700);
  world.buildings = world.buildings.filter(b=>dist(b.x+b.w/2,b.y+b.h/2,TX,TY)>1700); world.pads = world.pads.filter(p=>dist(p.x,p.y,TX,TY)>1600); world.ramps = world.ramps.filter(p=>dist(p.x,p.y,TX,TY)>1600);
  world.towers = world.towers.filter(t=>dist(t.x,t.y,TX,TY)>1600);
  loots = loots.filter(L=>dist(L.x,L.y,TX,TY)>1500); vehicles = vehicles.filter(v=>dist(v.x,v.y,TX,TY)>1600);
  zone.x=TX; zone.y=TY; zone.r=4000; zone.nx=TX; zone.ny=TY; zone.nr=3000; zone.t=9999; zone.state='wait';
  game.rzAt = 0; pending.length = 0; killFeed.length = 0;
  var B1 = entities[1], B2 = entities[2], B3 = entities[3];
  function park(e, x, y) { e.x = x; e.y = y; e.vx=e.vy=e.kx=e.ky=0; e.hp = 100; e.alive = true; e.state='ground'; e.inv.helmet=0; e.inv.vest=0; e.invulnT=0; e.cloakT=0; e.elev=null; }
  park(player, TX, TY); player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.inv.ammo['556'] = 90;`);
ok(R('typeof TX') === 'number', '시험장 준비');

// ---- 도탄: 철제 벽에 비스듬히
R(`const w = addObstacle({ type:'wall', shape:'rect', x: TX+200, y: TY-500, w: 20, h: 1000, color:'#888', style:'fence', metal:true, height:60 });
   bullets.length = 0;
   bullets.push({ x: TX, y: TY, vx: Math.cos(0.9), vy: Math.sin(0.9) * -1, spd: 1500, dmg: 20, owner: player, wid: 'm416', range: 1500, trav: 0, md: 30, color:'#fff', high:false, bounces:0 });
   const b = bullets[0]; b.vx = Math.cos(-0.9); b.vy = Math.sin(-0.9);`);
// 각도 -0.9rad(약 52도) → 벽 법선(-1,0)과의 cos = 0.62 < 0.8 → 반드시 도탄
for (let i = 0; i < 20; i++) R('updateBullets(1/60)');
ok(R('bullets.length') === 1 && R('bullets[0].bounces') === 1 && R('bullets[0].vx') < 0, '철제 벽 도탄: 속도 반사 ' + R('JSON.stringify(bullets.map(b=>[b.bounces, +b.vx.toFixed(2), +b.dmg.toFixed(1)]))'));
ok(Math.abs(R('bullets[0] ? bullets[0].dmg : 0') - 13) < 0.01, '도탄 피해 65%');
R(`bullets.length = 0; for (const o of queryRect(TX+150,TY-550,TX+260,TY+550)) removeObstacle(o);`);
// 비금속(콘크리트) 벽은 도탄 없음
R(`addObstacle(makeWall(TX+200, TY-500, 20, 1000, 'concrete')); bullets.push({ x: TX, y: TY, vx: Math.cos(-0.9), vy: Math.sin(-0.9), spd: 1500, dmg: 20, owner: player, wid: 'm416', range: 1500, trav: 0, md: 30, color:'#fff', high:false, bounces:0 });`);
for (let i = 0; i < 20; i++) R('updateBullets(1/60)');
ok(R('bullets.length') === 0, '콘크리트 벽은 총알 흡수');
R(`for (const o of queryRect(TX+150,TY-550,TX+260,TY+550)) removeObstacle(o);`);

// ---- 추적 미사일: 개활지 표적 명중
R(`park(B1, TX + 700, TY + 300); B1.inv.vest = 0; player.angle = Math.atan2(300, 700); missiles.length = 0; spawnMissile(player, B1);`);
ok(R('missiles.length') === 1 && R('missiles[0].target === B1'), '미사일 발사 (락온 대상 지정)');
R(`B1.moveX = 0; B1.moveY = 1;`);
step(60 * 3);
ok(R('missiles.length') === 0 && R('B1.hp') < 100, '움직이는 표적을 추적해 명중: hp ' + R('B1.hp').toFixed(0));
// 덤불에 숨으면 추적 상실
R(`park(B1, TX + 900, TY - 200); B1.moveX = 0; B1.moveY = 0; world.bushes.push({ x: TX + 900, y: TY - 200, r: 44, variant: 0, rot: 0 }); updateEntity(B1, 1/60); player.angle = Math.atan2(-200, 900); spawnMissile(player, B1);`);
step(3);
ok(R('missiles[0] && missiles[0].lost'), '덤불에 숨은 대상은 락온 상실');
step(60 * 6);
ok(R('missiles.length') === 0, '추적 상실 미사일은 수명 후 소멸');
R(`world.bushes = world.bushes.filter(b => dist(b.x,b.y,TX,TY) > 1500);`);
// 건물(지붕) 안
R(`park(B1, TX + 800, TY); B1.building = { roofStyle: 'flat' }; B1.update = 0;`);
ok(R('isConcealed(B1)'), '지붕 있는 건물 안 = 은폐');
R(`B1.building = null;`);
// 연막 속
R(`smokes.push({ x: TX + 800, y: TY, r: 170, maxR: 175, t: 3, life: 15, puffs: [] }); park(B1, TX + 800, TY);`);
ok(R('isConcealed(B1)'), '연막 속 = 은폐');
R(`smokes.length = 0;`);
// 총으로 격추
R(`park(B1, TX + 900, TY); missiles.length = 0; B1.angle = Math.PI; spawnMissile(B1, player); bullets.length = 0;
   const m = missiles[0]; player.angle = Math.atan2(m.y - player.y, m.x - player.x);
   bullets.push({ x: player.x, y: player.y, vx: Math.cos(player.angle), vy: Math.sin(player.angle), spd: 2000, dmg: 20, owner: player, wid: 'm416', range: 2000, trav: 0, md: 30, color: '#fff', high: false, bounces: 0 });`);
const hp0 = R('player.hp');
// v5.2: 미사일은 여러 발 맞혀야 터짐 → 매 프레임 미사일을 향해 한 발씩
for (let i = 0; i < 30; i++) R(`if (missiles[0]) { const m = missiles[0], a = Math.atan2(m.y - player.y, m.x - player.x); bullets.push({ x: player.x, y: player.y, vx: Math.cos(a), vy: Math.sin(a), spd: 2000, dmg: 20, owner: player, wid: 'm416', range: 2000, trav: 0, md: 30, color: '#fff', high: false, bounces: 0 }); } updateBullets(1/60); updateMissiles(1/60);`);
R('bullets.length = 0;');
ok(R('missiles.length') === 0 && R('player.hp') === hp0, '미사일 격추 (피해 없음)');
// 플레이어 락온 진행
R(`park(B1, TX + 600, TY); player.inv.guns[1] = { id: 'javelin', mag: 1, reloadT: 0, reloadMax: 1 }; player.inv.ammo.msl = 2; equip(player, 1, true); player.deployT = 0;
   const s = worldToScreen(B1.x, B1.y, 16); mouse.x = s.x; mouse.y = s.y;`);
step(50);
ok(R('player.lock && player.lock.target === B1 && player.lock.t >= 0.6'), '자벨린 조준 유지 → 락온 ' + R('player.lock ? player.lock.t.toFixed(2) : "none"'));
R(`player.fireCd = 0; player.deployT = 0; fireWeapon(player);`);
ok(R('missiles.length') === 1 && R('missiles[0].target === B1') && R('player.inv.guns[1].mag') === 0, '락온 상태로 발사');
step(60 * 2);
R(`missiles.length = 0; player.inv.guns[1] = null; equip(player, 0, true);`);

// ---- 영혼 교환
R(`park(B2, TX + 300, TY); B2.hp = 90; B2.name = 'Victim'; B2.isBot = true; B2.ai = makeAI(); player.hp = 20; player.name = 'Me'; player.angle = 0; orbs.length = 0;
   player.inv.gadget = { id: 'swap', n: 1 }; player.gadgetCd = 0; var OLD = player;`);
R(`useGadget(player)`);
ok(R('orbs.length') === 1 && R('player.inv.gadget') === null, '영혼 교환기 발사 (사용 후 소모)');
for (let i = 0; i < 40; i++) R('updateOrbs(1/60)');
ok(R('player !== OLD') && R('player === B2') && R('player.name') === 'Me' && !R('player.isBot') && R('!player.ai'), '명중 시 플레이어가 상대 몸으로 이동');
ok(R('OLD.name') === 'Victim' && R('OLD.isBot') && R('!!OLD.ai') && Math.round(R('OLD.hp')) === 20, '상대는 원래 몸(체력 20)으로');
ok(Math.round(R('player.hp')) === 90 && R('player.invulnT > game.time'), '새 몸 체력 90 + 1.2초 무적');
ok(R('killFeed[0] && killFeed[0].swap'), '킬피드에 영혼 교환 기록');
// 원래 상태로 정리
R(`swapSouls(OLD, B2); park(player, TX, TY); player.hp = 100; player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; for (const e of entities) if (e !== player) { e.ai = null; e.moveX = e.moveY = 0; }`);
ok(R('player === OLD') && R('player.name') === 'Me' && !R('player.isBot'), '플레이어 원상 복구');

// ---- 감시탑
R(`var TW = addTower(TX - 400, TY - 400); if (!TW) { world.towers.push(TW = { x: TX - 400, y: TY - 400, s: 96, h: 130, ladder: { x: TX - 400, y: TY - 400 + 70 }, occupant: null }); }
   park(player, TW.ladder.x, TW.ladder.y);`);
key('KeyF'); step(2);
ok(R('player.elev === TW') && R('TW.occupant === player'), 'E로 감시탑 오르기');
R(`keys.KeyD = true;`); step(60); R(`keys.KeyD = false;`);
ok(Math.abs(R('player.x - TW.x')) <= 32.01, '탑 위에서는 발판 범위 안에서만 이동 (' + R('(player.x - TW.x).toFixed(1)') + ')');
R(`player.fireCd = 0; player.deployT = 0; player.inv.guns[0].mag = 30; player.angle = 0; bullets.length = 0; fireWeapon(player);`);
ok(R('bullets.length') > 0 && R('bullets[0].high'), '탑 위 사격 = 고공 탄도');
// 고공 탄도는 낮은 엄폐물(상자) 위로 통과
R(`addObstacle(makeCrate(player.x + 120, player.y - 23, false)); const b = bullets[0]; b.vy = 0; b.vx = 1; b.y = player.y; b.x = player.x;`);
for (let i = 0; i < 10; i++) R('updateBullets(1/60)');
ok(R('bullets.length') === 1 && R('bullets[0].x') > R('player.x + 200'), '고공 탄은 상자 위로 통과');
R(`for (const o of queryRect(player.x+60,player.y-60,player.x+200,player.y+60)) removeObstacle(o); bullets.length = 0;`);
ok(R('viewHeight(player)') === 130, '시점 높이 130');
key('KeyF'); step(2);
ok(!R('player.elev') && R('TW.occupant') === null, 'E로 내려가기');
// 다른 사람이 있으면 못 오름
R(`TW.occupant = B3; B3.elev = TW; park(player, TW.ladder.x, TW.ladder.y);`);
ok(!R('climbTower(player, TW)'), '점유된 감시탑은 오를 수 없음');
R(`TW.occupant = null; B3.elev = null;`);
// 탑 위에서 사망 → 점유 해제
R(`climbTower(B3, TW); hurt(B3, 999, player, 'test');`);
ok(R('TW.occupant') === null && !R('B3.alive'), '탑 위 사망 시 점유 해제');
R(`B3.alive = true; B3.hp = 100; B3.x = 300; B3.y = 300; game.finished = false;`);

// ---- 점프대
R(`world.pads.push({ x: TX + 300, y: TY + 500, a: 0, d: 1200, tx: TX + 1500, ty: TY + 500 }); park(player, TX + 260, TY + 500);`);
R(`keys.KeyD = true;`); step(20); R(`keys.KeyD = false;`);
ok(R('player.state') === 'jump', '점프대 밟으면 도약');
let maxZ = 0; for (let i = 0; i < 200; i++) { step(1); maxZ = Math.max(maxZ, R('player.z || 0')); if (R('player.state') === 'ground') break; }
ok(R('player.state') === 'ground' && Math.abs(R('player.x') - (R('TX') + 1500)) < 90, '목표 지점 착지 (' + R('(player.x - TX).toFixed(0)') + ')');
ok(maxZ > 150, '포물선 최고 높이 ' + maxZ.toFixed(0));
R(`world.pads.pop();`);

// ---- 경사로 점프 (차량)
R(`park(player, TX - 900, TY + 900); world.ramps.push({ x: TX - 600, y: TY + 900, a: 0, len: 90, wid: 110 });
   const v = makeVehicle('jeep', TX - 900, TY + 900, 0); vehicles.push(v); v.vx = 360; v.fwd = 360; enterVehicle(player, v); var V = v;`);
R(`keys.KeyW = true;`);
let vz = 0; for (let i = 0; i < 90; i++) { step(1); vz = Math.max(vz, R('V.z')); }
R(`keys.KeyW = false;`); for (let i = 0; i < 120 && R('V.z') > 0; i++) step(1);
ok(vz > 20, '경사로에서 차량 점프 (최고 ' + vz.toFixed(0) + ')');
ok(R('V.z') === 0, '착지');
R(`exitVehicle(player); world.ramps.pop(); park(player, TX, TY);`);

// ---- 지형별 차량 속도
R(`let px = TX, py = TY + 300; for (let i = 0; i < 400 && (onRoad(px, py) || onBridge(px, py)); i++) { px = TX + rand(-1000, 1000); py = TY + rand(-1000, 1000); } const v2 = makeVehicle('sports', px, py, 0); vehicles.push(v2); var V2 = v2;`);
const surf = R(`(() => { vehicleTerrain(V2, VEHICLES.sports); return V2.surf + ':' + V2.tMul.toFixed(2); })()`);
ok(R('V2.tMul') < 1.12, '비포장 지형 감속 (' + surf + ')');
R(`addRoad([{x: V2.x - 300, y: V2.y}, {x: V2.x + 300, y: V2.y}], 150, 'highway'); vehicleTerrain(V2, VEHICLES.sports);`);
ok(R('V2.surf') === 'road' && R('V2.tMul') > 1.1, '도로 위 가속 보너스 ' + R('V2.tMul'));

// ---- 바리케이드
R(`park(player, TX, TY); player.angle = 0; player.inv.gadget = { id: 'barricade', n: 2 }; player.gadgetCd = 0; useGadget(player);`);
ok(R('barricades.length') === 1 && R('barricades[0].metal') && R('player.inv.gadget.n') === 1, '바리케이드 설치 (철제, 충전 1 남음)');
R(`player.fireCd=0; player.deployT=0; player.inv.guns[0].mag=30; bullets.length=0; player.angle = 0.0; fireWeapon(player);`);
for (let i = 0; i < 8; i++) R('updateBullets(1/60)');
ok(R('bullets.length === 0 || bullets[0].bounces > 0'), '바리케이드는 총알을 막거나 튕김');
R(`game.time += 80;`); R('updateBarricades()');
ok(R('barricades.length') === 0, '75초 후 바리케이드 소멸');

// ---- 광학 위장
R(`player.inv.gadget = { id: 'cloak', n: 1 }; player.gadgetCd = 0; useGadget(player);`);
ok(R('isCloaked(player)'), '위장 발동');
R(`for (const e of entities) if (e !== player) { e.x = 200 + e.id * 40; e.y = 200; } park(B1, TX + 400, TY); B1.ai = makeAI(); aiPerceive(B1);`);
ok(!R('B1.ai.visible'), '봇이 위장한 플레이어를 못 봄');
R(`player.fireCd=0; player.deployT=0; fireWeapon(player);`);
ok(!R('isCloaked(player)'), '공격하면 위장 해제');
R(`aiPerceive(B1);`);
ok(R('B1.ai.visible || B1.ai.threat === player'), '해제 후 다시 보임(위협으로 인지)');
R(`B1.ai = null; B1.moveX = B1.moveY = 0;`);

// ---- 정찰 드론
R(`player.inv.gadget = { id: 'drone', n: 1 }; player.gadgetCd = 0; park(B2, TX + 900, TY + 300); B2.spottedT = 0; useGadget(player);`);
ok(!!R('game.drone') && R('player.inv.gadget') === null, '드론 출격');
R(`keys.KeyD = true;`); step(60 * 2); R(`keys.KeyD = false;`);
ok(R('game.drone.x') > R('TX + 600') && Math.abs(R('player.x - TX')) < 10, 'WASD로 드론 이동, 본체는 정지 ' + R('JSON.stringify([game.drone && game.drone.x - TX, player.x - TX, player.alive, player.state])'));
ok(R('B2.spottedT > game.time'), '드론 근처 적 발견 표시');
step(60 * 9);
ok(!R('game.drone'), '10초 후 드론 복귀');

// ---- 이벤트: 유성우 / 레이저 / 기구
R(`startMeteors(); park(B3, TX + 1000, TY + 1000);`);
step(60 * 15);
ok(R('game.meteorShower') === null && R('meteors.filter(m => !m.lava).length') === 0 && R('decals.some(d => d.type === "crater")'), '유성우 진행 및 크레이터 ' + R('JSON.stringify([game.meteorShower && game.meteorShower.t, meteors.length, decals.length, decals.filter(d => d.type === "crater").length])'));
R(`park(B3, TX - 1000, TY); B3.inv.vest = 0; game.bounty = null; for (const e of entities) e.kills = 0; B3.kills = 5; startLaser();`);
ok(R('laser && laser.target === B3'), '궤도 레이저는 최다 처치자 조준');
step(60 * 5);
ok(R('B3.hp') < 100 || !R('B3.alive'), '레이저 피해: ' + R('B3.hp').toFixed(0));
step(60 * 12);
ok(R('laser') === null, '레이저 종료');
R(`B3.alive = true; B3.hp = 100; game.finished = false;`);
R(`balloons.length = 0; startBalloon(); const b = balloons[0]; b.x = TX + 300; b.y = TY; b.vx = 0; b.vy = 0; const nd = drops.length; var ND = nd; park(player, TX, TY); player.angle = 0;`);
ok(R('balloons.length') === 1, '보급 기구 출현');
for (let k = 0; k < 14 && R('balloons.length'); k++) { R(`bullets.push({ x: player.x, y: player.y, vx: 1, vy: 0, spd: 1500, dmg: 25, owner: player, wid: 'm416', range: 1500, trav: 0, md: 30, color: '#fff', high: false, bounces: 0 });`); step(12); }
ok(R('balloons.length') === 0 && R('drops.length') === R('ND') + 1, '기구 격추 → 보급상자 투하');

// ---- 현상금
R(`for (const e of entities) e.kills = 0; park(B1, TX + 500, TY + 500); B1.kills = 4; game.bounty = null; game.bountyT = 0; updateBounty(0.1);`);
ok(R('game.bounty === B1'), '3킬 이상 최다 처치자에게 현상금');
R(`hurt(B1, 999, player, 'test');`);
ok(R('game.bounty') === null && R('planes.some(pl => pl.bounty === player)') === true, '현상수배 처치 시 수송기가 특별 보급을 가져옴 (v6.8)');
R(`B1.alive = true; B1.hp = 100; game.finished = false; game.overlayT = -1;`);

// ---- 봇 차량 운전
R(`for (const e of entities) if (e !== player) { e.x = 200 + e.id * 40; e.y = 200; }
   park(B2, TX + 800, TY - 800); B2.ai = makeAI(); B2.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; B2.inv.ammo['556'] = 60; B2.slot = 0;
   for (const v of vehicles) if (!v.dead && dist(v.x, v.y, TX + 800, TY - 800) < 2600) { if (v.driver) exitVehicle(v.driver); v.dead = true; }   // 다른 차를 고르지 않게
   const v3 = makeVehicle('jeep', TX + 860, TY - 800, 0); vehicles.push(v3); var V3 = v3;
   B2.ai.dest = { x: TX + 800 - 2400, y: TY - 800 }; B2.ai.wanderT = 99; B2.ai.vehCd = 0;
   player.x = TX - 1300; player.y = TY + 1300;`);
let drove = false, moved = 0;
for (let i = 0; i < 60 * 14; i++) { step(1); if (R('!!B2.vehicle')) drove = true; }
moved = R('dist(V3.x, V3.y, TX + 860, TY - 800)');
ok(drove, '봇이 먼 목적지를 위해 차량 탑승');
ok(moved > 600, '봇 운전으로 이동 ' + moved.toFixed(0) + (moved > 600 ? '' : ' ' + R('JSON.stringify([!!B2.vehicle, B2.vehicle === V3, V3.driver && V3.driver.name, +(V3.fuel || 0).toFixed(2), V3.dead, B2.ai.mode, B2.alive, B2.hp, Math.round(B2.x - TX), Math.round(B2.y - TY), B2.ai.flee && 1, B2.ai.target && B2.ai.target.name, B2.emote && B2.emote.k])')));
// 렌더 (2D/3D) 스모크
R(`game.view3d = true; for (let i = 0; i < 40; i++) { render(1/30); drawHUD(); }`);
ok(R('P3.phi') > 0.5, '3D 시점 전환 (φ=' + R('P3.phi').toFixed(2) + ')');
R(`game.view3d = false; for (let i = 0; i < 60; i++) { render(1/30); drawHUD(); }`);
ok(R('P3.phi') < 0.01, '2D 복귀');
ok(!H.ctxCalls.bad, 'ctx 비정상 인자 없음 ' + (H.ctxCalls.badStack || ''));
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
