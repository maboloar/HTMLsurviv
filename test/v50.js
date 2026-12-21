// v5.0.0 기능 테스트: 스태미나 · 급강하 · 부스터 · 새 투척물 · 지뢰 · 위치추적 · 봇 AI · 훈련장 · 치트 · 타일 캐시
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const key = code => { for (const f of H.winListeners.keydown) f({ code, target: {}, repeat: false, preventDefault() {} }); };
const keyUp = code => { for (const f of H.winListeners.keyup) f({ code, target: {}, preventDefault() {} }); };
const draw = () => R(`render(1/60); drawHUD(); true`);

R(`settings.bots = 12; settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`var TX=4500, TY=4500; for (let i=0;i<800;i++){ const x=rand(1400,WORLD-1400), y=rand(1400,WORLD-1400); let bad=false; for(let a=0;a<TAU;a+=0.25) for (let r=0;r<=1300;r+=80) { const qx=x+Math.cos(a)*r, qy=y+Math.sin(a)*r; if (inWater(qx,qy) || onIce(qx,qy)) bad=true; } if(!bad){TX=x;TY=y;break;} }
  plane = null;
  for (const e of entities) { e.state='ground'; e.alive=true; e.hp=100; e.x = 200 + e.id * 40; e.y = 200; e.ai = null; e.moveX=0; e.moveY=0; }
  for (const o of queryRect(TX-1400,TY-1400,TX+1400,TY+1400)) removeObstacle(o);
  world.bushes = world.bushes.filter(b=>dist(b.x,b.y,TX,TY)>1500); world.fields = world.fields.filter(f=>dist(f.x+f.w/2,f.y+f.h/2,TX,TY)>1700);
  world.buildings = world.buildings.filter(b=>dist(b.x+b.w/2,b.y+b.h/2,TX,TY)>1700); world.pads = world.pads.filter(p=>dist(p.x,p.y,TX,TY)>1600); world.ramps = world.ramps.filter(p=>dist(p.x,p.y,TX,TY)>1600);
  world.towers = world.towers.filter(t=>dist(t.x,t.y,TX,TY)>1600);
  loots = loots.filter(L=>dist(L.x,L.y,TX,TY)>1500); vehicles = vehicles.filter(v=>dist(v.x,v.y,TX,TY)>1600);
  zone.x=TX; zone.y=TY; zone.r=4000; zone.nx=TX; zone.ny=TY; zone.nr=3000; zone.t=9999; zone.state='wait';
  game.rzAt = 0; pending.length = 0; killFeed.length = 0;
  var B1 = entities[1], B2 = entities[2], B3 = entities[3];
  function park(e, x, y) { e.x = x; e.y = y; e.vx=e.vy=e.kx=e.ky=0; e.hp = 100; e.alive = true; e.state='ground'; e.inv.helmet=0; e.inv.vest=0; e.invulnT=0; e.cloakT=0; e.elev=null; e.jump=null; e.z=0; e.vehicle=null; e.heal=null; e.cook=null; e.tracks=null; e.blindT=0; e.stam=100; e.exhausted=false; e.fireCd=0; e.deployT=0; e.moveX=0; e.moveY=0; e.sprintIn=false; e.diveIn=false; }
  function reset() { grenades.length = 0; mines.length = 0; strikes.length = 0; darts.length = 0; for (const e of entities) park(e, 200 + e.id * 40, 200); park(player, TX, TY); }
  reset();`);
ok(R('typeof TX') === 'number', '시험장 준비');

// ---- 스태미나 · 달리기
R(`reset(); player.slot = 2; keys.ShiftLeft = true; keys.KeyD = true;`);
step(30);
ok(R('player.sprinting') === true && R('player.stam') < 100, '달리기: 스태미나 소모 ' + R('player.stam.toFixed(1)'));
const spd = R('moveSpeed(player)'); const base = R('(player.sprinting = false, moveSpeed(player))');
ok(spd > base * 1.3, '달리기 속도 증가 ' + spd.toFixed(0) + ' > ' + base.toFixed(0));
let exh = false; for (let k = 0; k < 60 && !exh; k++) { R('player.x = TX; player.y = TY;'); step(10); exh = R('player.exhausted') === true && R('player.sprinting') === false; }
ok(exh, '바닥나면 지쳐서 못 달림');
R(`keys.ShiftLeft = false; keys.KeyD = false;`); step(30);
R(`player.inv.pills = 1; player.boost = 0; startHeal(player, 'pills');`); step(300);
ok(R('player.stam >= stamCap(player) - 0.5 && player.stamLv >= 2') && R('player.exhausted') === false, '진통제: 스태미나 한 단계 올라 즉시 가득' + (R('player.stam >= stamCap(player) - 0.5') ? '' : ' ' + R('JSON.stringify([player.alive, player.hp, player.stam, !!player.heal, player.inv.pills, player.state])')));
R(`player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.stam = 100; player.exhausted = false; keys.ShiftLeft = true; keys.KeyD = true;`); step(20);
R('player.fireCd = 0; player.deployT = 0;'); R('fireWeapon(player)');
ok(R('player.sprinting') === false, '사격하면 달리기 중단');
R('keys.ShiftLeft = false; keys.KeyD = false;');

// ---- 급강하와 낙하 피해
R(`reset(); player.state = 'air'; player.air = 1; player.fall = 1; player.hp = 100; keys.ShiftLeft = true;`);
let t = 0; while (R(`player.state`) === 'air' && t < 600) { step(1); t++; }
R('keys.ShiftLeft = false;');
ok(t < 400, '급강하로 빨리 착지 (' + t + '프레임)');
ok(R('player.hp') < 100, '속도를 줄이지 않으면 낙하 피해 hp=' + R('player.hp.toFixed(0)'));
R(`reset(); player.state = 'air'; player.air = 1; player.fall = 1; player.hp = 100;`);
t = 0; while (R(`player.state`) === 'air' && t < 900) { step(1); t++; }
ok(R('player.hp') === 100, '일반 낙하는 피해 없음');
ok(R('fallDamage(player, DIVE.safe)') === 0 && R('fallDamage(player, DIVE.max)') > 50, '낙하 피해 곡선');

// ---- 차량 부스터
R(`reset(); vehicles.push(makeVehicle('jeep', TX, TY + 300, 0)); var V = vehicles[vehicles.length-1]; enterVehicle(player, V); V.boost = 100;`);
R(`keys.KeyW = true; keys.ShiftLeft = true;`); step(60);
ok(R('V.boostOn') === true && R('V.boost') < 100, '부스터 사용: 게이지 소모 ' + R('V.boost.toFixed(0)'));
R(`keys.ShiftLeft = false;`); step(30);
ok(R('V.boostOn') === false, '부스터 해제');
R(`keys.KeyW = false; exitVehicle(player); vehicles.splice(vehicles.indexOf(V), 1);`);

// ---- 섬광탄
R(`reset(); park(B1, TX + 150, TY); B1.ai = makeAI(); player.angle = 0; grenades.push({ type: 'flash', x: TX + 80, y: TY, vx: 0, vy: 0, z: 0, vz: 0, fuse: 0.02, owner: B2, rot: 0, k: 3, age: 1 });`);
step(3);
ok(R('hud.flashT') > 1.2, '섬광탄: 바라보면 화면이 하얗게 ' + R('hud.flashT.toFixed(2)'));
ok(R('isBlind(B1)') === true, '섬광탄: 봇도 눈이 멂');
R(`reset(); park(B3, TX, TY + 300); B3.angle = 0;`);
const fFace = R('flashStrength(B3, TX + 300, TY + 300)'), fAway = R('(B3.angle = Math.PI, flashStrength(B3, TX + 300, TY + 300))');
ok(fAway < fFace * 0.5 && fAway > 0, '등을 돌리면 섬광 효과가 약함 ' + fFace.toFixed(2) + ' → ' + fAway.toFixed(2));
R('hud.flashT = 0;');

// ---- 집속탄
R(`reset(); grenades.push({ type: 'cluster', x: TX + 400, y: TY, vx: 0, vy: 0, z: 0, vz: 0, fuse: 0.02, owner: B2, rot: 0, k: 3, age: 1 });`);
step(2);
ok(R(`grenades.filter(g => g.type === 'bomblet').length`) >= 5, '집속탄: 자탄 흩뿌림');
step(150);
ok(R(`grenades.length`) === 0, '자탄 모두 폭발');

// ---- 추적탄
R(`reset(); park(B1, TX + 260, TY); B1.ai = null; grenades.push({ type: 'seeker', x: TX, y: TY, vx: 0, vy: 0, z: 0, vz: 0, fuse: 6, owner: player, rot: 0, k: 3, age: 0 });`);
step(150);
ok(R('B1.hp') < 60 || !R('B1.alive'), '추적탄: 가까운 적을 쫓아가 폭발 hp=' + R('B1.hp.toFixed(0)'));

// ---- CAS 정밀 폭격
R(`reset(); park(B1, TX + 500, TY); startStrike(TX + 500, TY, player, 2, 0);`);
ok(R('strikes.length') === 1, '공습 예약');
step(60 * 6);
ok(R('strikes.length') === 0 && (R('B1.hp') < 30 || !R('B1.alive')), '정밀 폭격 명중 hp=' + R('B1.hp.toFixed(0)'));
R(`reset(); park(B1, TX + 300, TY); startStrike(TX, TY, player, 0, 0);`); step(60 * 6);
ok(R('B1.hp') < 100, '기총 소사: 선 위의 적 피해 hp=' + R('B1.hp.toFixed(0)'));
R(`player.inv.cas = 1; player.slot = 3; player.throwType = 'cas'; player.casMode = 0;`); key('KeyR');
ok(R('player.casMode') === 1, 'CAS: R 키로 종류 변경');

// ---- 지뢰
R(`reset(); player.inv.mine = 2; player.angle = 0; player.fireCd = 0; player.deployT = 0;`);
ok(R(`placeMine(player, 'mine')`) === true && R('mines.length') === 1, '대인 지뢰 설치');
step(120);
R(`park(player, TX, TY);`); step(30);
ok(R('mines.length') === 1, '설치자에게는 터지지 않음');
R(`park(B1, TX + 30, TY);`); step(40);
ok(R('mines.length') === 0 && R('B1.hp') < 60, '적이 밟으면 폭발 hp=' + R('B1.hp.toFixed(0)'));
R(`reset(); player.inv.atmine = 1; player.angle = 0; player.fireCd = 0; player.deployT = 0; placeMine(player, 'atmine'); park(player, TX - 600, TY);`); step(120);
R(`park(B1, TX + 30, TY);`); step(40);
ok(R('mines.length') === 1, '대전차 지뢰: 사람은 무시');
R(`B1.x = 200; vehicles.push(makeVehicle('jeep', TX - 150, TY, 0)); var V2 = vehicles[vehicles.length-1]; enterVehicle(B2, V2); park(B2, TX - 150, TY); B2.vehicle = V2; V2.vx = 300; V2.fwd = 300;`);
step(60);
ok(R('mines.length') === 0 && R('V2.hp') < R('VEHICLES.jeep.hp'), '대전차 지뢰: 차량이 밟으면 폭발');
R(`if (V2.driver) exitVehicle(B2); vehicles.splice(vehicles.indexOf(V2), 1);`);
R(`reset(); mines.push({ type: 'mine', x: TX + 300, y: TY, owner: B2, armT: 0, trig: -1, known: new Set(), rot: 0, t: 0, seenT: game.time }); player.angle = 0; player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0;`);
for (let i = 0; i < 12 && R('mines.length'); i++) { R('player.fireCd = 0; player.deployT = 0; player.angle = 0; fireWeapon(player);'); step(6); }
ok(R('mines.length') === 0, '지뢰를 쏴서 제거');
ok(R(`mineAlpha({ type: 'mine', x: TX + 600, y: TY, owner: B2, t: 0, known: new Set() }, player)`) < 0.2, '멀리 있는 적 지뢰는 거의 안 보임');

// ---- 위치추적 다트
R(`reset(); park(B1, TX + 300, TY); player.inv.gadget = { id: 'tracker', n: 3 }; player.angle = 0; player.fireCd = 0; player.deployT = 0;`);
R('useGadget(player)'); step(30);
ok(R('isTrackedBy(B1, player)') === true && R('player.inv.gadget ? player.inv.gadget.n : 0') === 2, '다트 명중 → 위치추적');
draw();
R(`player.x = TX - 3000;`); draw();
ok(true, '추적 표시: 화면 밖 화살표 그리기 오류 없음');
R(`park(player, TX, TY); B1.inv.medkit = 1; B1.hp = 100; startHeal(B1, 'medkit');`); step(60 * 7);
ok(R('isTrackedBy(B1, player)') === false, '구급상자로 추적 제거 (체력이 가득해도 사용 가능)');

// ---- 투척 슬롯 순환 · 미리보기
R(`reset(); player.inv.frag = 1; player.inv.flash = 2; player.inv.cas = 1; player.inv.mine = 1; player.slot = 3; player.throwType = 'frag'; mouse.x = 900; mouse.y = 400;`);
key('Digit4');
ok(R('player.throwType') !== 'frag', '4번을 다시 누르면 투척물 종류 순환 → ' + R('player.throwType'));
for (const ty of ['frag', 'flash', 'cas', 'mine', 'seeker', 'cluster', 'smoke', 'atmine']) { R(`player.inv['${ty}'] = 1; player.throwType = '${ty}'; PRED.key = '';`); draw(); }
ok(!(H.ctxCalls.bad > 0), '종류별 투척 미리보기 그리기 오류 없음 ' + (H.ctxCalls.badStack || ''));

// ---- 봇 AI: 새 투척물 사용
R(`reset(); park(B1, TX, TY + 400); B1.ai = makeAI(); B1.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; B1.slot = 0; B1.inv.ammo['556'] = 90; player.building = null;`);
ok(R(`B1.inv.cluster = 1; aiThrowType(B1, 'cluster', TX + 300, TY + 400)`) === true, '봇: 집속탄 투척');
R(`grenades.length = 0; B1.fireCd = 0; B1.inv.cas = 1; B1.casMode = 2;`);
ok(R(`aiThrowType(B1, 'cas', TX + 500, TY + 400)`) === true, '봇: CAS 호출');
R(`grenades.length = 0; B1.fireCd = 0; B1.inv.cas = 1;`);
ok(R(`aiThrowType(B1, 'cas', TX + 90, TY + 400)`) === false, '봇: 자기를 덮치는 공습은 호출하지 않음');
R(`grenades.length = 0; strikes.length = 0; park(B1, TX, TY + 400); startStrike(TX, TY + 400, B2, 2, 0);`);
ok(R('hazardNear(B1) !== null') === true, '봇: 공습 구역 감지');
R(`strikes.length = 0; mines.push({ type: 'mine', x: TX, y: TY + 520, owner: B2, armT: 0, trig: -1, known: new Set([B1.id]), rot: 0, t: 0 });`);
const av = R(`JSON.stringify(aiAvoidMines(B1, { x: TX, y: TY + 700 }))`);
ok(av !== JSON.stringify({ x: 4500, y: 4500 }) && R(`(() => { const m = aiAvoidMines(B1, { x: TX, y: TY + 700 }); return Math.abs(m.x - TX) > 40; })()`), '봇: 알고 있는 지뢰를 돌아감');
R(`mines.length = 0;`);

// ---- 타일 캐시: 확대/축소를 반복해도 빈 칸 없이 그려짐
R(`reset(); cam.x = TX; cam.y = TY;`);
for (const s of [1, 0.3, 0.12, 0.6, 1.4, 0.2, 1]) { R(`cam.scale = ${s}; cam.x += 400;`); draw(); }
ok(R('tileCache.size') > 0, '타일 캐시 확대/축소 반복 그리기 오류 없음 (캐시 ' + R('tileCache.size') + ')');

// ================= 훈련장 =================
R(`settings.mode = 'training'; startGame();`); H.timers.splice(0).forEach(f => f());
ok(R('!!game.training && world.special') === 'training', '훈련장 시작');
ok(R('entities.filter(e => e.dummy).length') >= 15, '표적 배치 ' + R('entities.filter(e => e.dummy).length'));
ok(R('TRAIN.slots.length') >= R('GUN_KEYS.length'), '무기고에 모든 총기');
ok(R('vehicles.length') === 12 && R('mines.length') >= 12, '차량 · 지뢰밭 준비');
ok(R(`world.towers.length`) === 1 && R(`world.pads.length`) === 2, '감시탑 · 점프대');
step(30); draw();
R(`var D = entities.find(e => e.dummy && e.dummy.kind === 'static' && !e.dummy.armor); hurt(D, 40, player, 'test');`); step(1);
ok(R('TRAIN.lastDmg') === 40 && R('TRAIN.dps') > 0, '표적 피해 측정 (DPS ' + R('TRAIN.dps.toFixed(1)') + ')');
R(`hurt(D, 200, player, 'test');`);
ok(R('D.alive') === true && R('D.state') === 'down', '표적은 죽지 않고 쓰러짐');
step(60 * 3);
ok(R('D.state') === 'ground' && R('D.hp') === R('TR_DUMMY_HP'), '쓰러진 표적이 다시 일어남');
R(`var RD = entities.find(e => e.dummy && e.dummy.kind === 'rail'); var rx = RD.x;`); step(30);
ok(Math.abs(R('RD.x') - R('rx')) > 20, '움직이는 표적');
R(`player.inv.ammo['556'] = 0; player.inv.frag = 0; TRAIN.had_frag = true;`); step(60);
ok(R(`player.inv.ammo['556']`) > 0 && R('player.inv.frag') > 0, '탄약 · 투척물 자동 보충');
const n0 = R('loots.length'); R(`var S0 = TRAIN.slots[0]; loots.splice(loots.indexOf(S0.L), 1);`); step(150);
ok(R('loots.includes(S0.L)') === true && R('loots.length') === n0, '무기고 진열품 다시 채워짐');
R(`player.x = 4500; player.y = 4000; hurt(player, 500, TRAIN.range, 'test');`);
ok(R('player.alive') === true && R('player.hp') === 100 && R('TRAIN.deaths') === 1 && Math.abs(R('player.y') - 4730) < 5, '쓰러지면 시작 지점에서 부활');
ok(R('game.finished') === false, '훈련장은 끝나지 않음');
step(10);
ok(R('TRAIN.botMode') === 2 && R('TRAIN.bots.length') === 3 && R('TRAIN.bots.every(b => !b.ai.passive)'), '연습 봇: 처음부터 전투 모드 3명');
R(`var bb = TRAIN.bots[0]; killEntity(bb, player, 'test');`); step(60 * 4.5);
ok(R('TRAIN.bots.filter(b => b.alive).length') === 3 && R('!entities.includes(bb)'), '쓰러진 연습 봇은 다시 등장');
ok(R('loots.filter(L => dist(L.x, L.y, bb.x, bb.y) < 60).length') === 0, '연습 봇은 아이템을 떨어뜨리지 않음');
key('KeyB'); step(5);
ok(R('TRAIN.botMode') === 2 && R('TRAIN.bots.length') === 3, 'B는 연습 봇과 무관 (C4 기폭 전용)');
R(`var V0 = TRAIN.vehSlots[0].v; V0.hp = 0; V0.dead = true;`); step(60 * 5);
ok(R('TRAIN.vehSlots[0].v !== V0 && !TRAIN.vehSlots[0].v.dead') === true, '부서진 차량 다시 배치');
R(`player.x = 5300; player.y = 3000;`); key('KeyK');
ok(Math.abs(R('player.x') - 4500) < 5, 'K: 시작 지점으로');
key('KeyN'); ok(R('TRAIN.total') === 0, 'N: 표적 · 기록 초기화');
for (const [x, y] of [[4500, 3500], [5800, 4400], [3300, 5300], [4500, 6400], [5800, 3200]]) { R(`player.x = ${x}; player.y = ${y};`); step(5); draw(); }
R('game.fullmap = true'); draw(); R('game.fullmap = false');
ok(true, '훈련장 각 구역 그리기 오류 없음');
const g0 = R('STATS.games');

// ================= 치트 =================
R(`settings.cheatUnlocked = false; settings.cheatOn = false;`);
R(`cheatTap('ver'); cheatTap('surv'); cheatTap('ver');`);
ok(R('settings.cheatUnlocked') === false, '틀린 순서는 해금 안 됨');
R(`cheatTap('ver'); cheatTap('ver'); cheatTap('ver');`);
ok(R('settings.cheatUnlocked') === true, '버전×3 → surviv×2 → HTML 순서로 해금');
R(`cheatSeq = []; cheatTap('ver'); cheatSeqT -= 21000; cheatTap('ver'); cheatTap('ver');`);
ok(R('settings.cheatUnlocked') === true, '20초가 지나면 입력 초기화 (다시 숨겨지지 않음)');
R(`settings.mode = 'classic'; cheatSet(true); startGame();`); H.timers.splice(0).forEach(f => f());
ok(R('game.cheat === CHEAT && game.cheated') === true, '치트를 켜고 시작');
ok(R('STATS.games') === g0, '치트 판은 통계에 기록하지 않음');
R(`plane = null; for (const e of entities) { e.state = 'ground'; } for (const o of queryRect(3700, 3700, 5300, 5300)) removeObstacle(o); world.buildings = world.buildings.filter(b => dist(b.x + b.w / 2, b.y + b.h / 2, 4500, 4500) > 900); player.x = 4500; player.y = 4500; resolveEntity(player); CHEAT.god = true;`);
R(`hurt(player, 500, entities[1], 'test');`);
ok(R('player.alive && player.hp === 100') === true, '무적');
R(`CHEAT.god = false; CHEAT.onehit = true; var B = entities[1]; B.state = 'ground'; B.inv.helmet = 3; B.inv.vest = 3; hurt(B, 1, player, 'test');`);
ok(R('B.alive') === false, '한 방');
R(`CHEAT.onehit = false; CHEAT.ammo = true; player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.fireCd = 0; player.deployT = 0; fireWeapon(player);`); step(2);
ok(R('player.inv.guns[0].mag') === 30, '무한 탄약');
R(`CHEAT.ammo = false; CHEAT.freeze = true; var b2 = entities[2]; b2.x = 4800; b2.y = 4500; b2.vx = 200; var bx = b2.x, gt = game.time, px0 = player.x; player.moveX = 1;`);
keyUp('KeyW'); R('keys.KeyD = true;'); step(30); R('keys.KeyD = false;');
ok(R('b2.x') === R('bx') && R('game.time') === R('gt') && R('player.x') > R('px0') + 8, '시간 정지: 나만 움직임 ' + R('JSON.stringify([b2.x, bx, game.time, gt, px0, player.x])'));
R(`CHEAT.freeze = false; CHEAT.speed = 2;`);
ok(R('moveSpeed(player)') > 1.9 * R('(CHEAT.speed = 1, moveSpeed(player))'), '이동 속도 배수');
R(`game.fullmap = true;`);
ok(R(`cheatMapClick(W / 2, H / 2 + 10)`) === true && Math.abs(R('player.x') - R('WORLD / 2')) < 200, '지도 클릭 순간이동');
const nl = R('loots.length'); R(`cheatGive({ kind: 'gun', id: 'awm', mag: 5 })`);
ok(R(`player.inv.guns.some(g => g && g.id === 'awm') || loots.length > ${nl}`), '아이템 소환');
const nv = R('vehicles.length'); R(`cheatVehicle('sports')`); ok(R('vehicles.length') === nv + 1, '차량 소환');
R(`cheatAction('bot')`); ok(R('entities.filter(e => e.alive).length') > 1, '봇 소환');
R(`CHEAT.esp = true; CHEAT.aiDebug = true; CHEAT.fps = true; for (const e of entities) if (e.ai && e !== player) e.ai.mode = 'test';`); draw(); R(`game.fullmap = true`); draw(); R(`game.fullmap = false`);
ok(true, '투시 · AI 디버그 그리기 오류 없음');
R(`cheatPanel(true);`); ok(R(`$('cheatPanel').classList.contains('show')`) === true, '치트 패널 열기');
R(`cheatAction('killAll')`); step(5);
ok(R('entities.filter(e => e.alive && e !== player).length') === 0 && R('game.finished') === true, '모든 봇 처치 → 경기 종료');
R(`CHEAT.esp = false; CHEAT.aiDebug = false; CHEAT.fps = false; cheatSet(false);`);
ok(R('game.cheat') === null, '치트 끄기');
// ---------- v5.2: 미사일 내구도 · 문 앞 내부 보기 · 즉시 승리 ----------
R(`settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; } missiles.length = 0; var MO = entities[1]; MO.x = 300; MO.y = 300; spawnMissile(MO, null); var MS = missiles[0];`);
R(`shootMissile(0, { dmg: 20, vx: 1, vy: 0, owner: player }, MS.x, MS.y);`);
ok(R('missiles.length') === 1 && R('MS.hp') < R('MSL_HP'), '미사일: 한 발로는 안 터짐');
R(`shootMissile(0, { dmg: 20, vx: 1, vy: 0, owner: player }, MS.x, MS.y); shootMissile(0, { dmg: 20, vx: 1, vy: 0, owner: player }, MS.x, MS.y);`);
ok(R('missiles.length') === 0, '미사일: 여러 발 맞히면 그 자리에서 폭발');
R(`var BD = world.buildings.find(b => b.doors.length && b.canvas); var DR = BD.doors[0]; player.x = DR.x + DR.nx * 40; player.y = DR.y + DR.ny * 40; player.building = null; player.state = 'ground'; player.alive = true;`);
ok(R('nearDoor(player, BD)') === true, '문 앞이면 내부 보기');
R(`player.x = BD.x - 400; player.y = BD.y - 400;`);
ok(R('nearDoor(player, BD)') === false, '멀리 있으면 지붕 유지');
R(`for (const e of entities) if (e !== player && e !== entities[1]) { e.alive = false; } player.alive = true; entities[1].alive = true; entities[1].state = 'ground'; player.state = 'ground'; game.finished = false;`);
R(`hurt(entities[1], 9999, player, 'test');`);
ok(R('game.finished && game.winner === player') === true, '마지막 1명 남으면 즉시 승리');
R(`game.finished = false; player.alive = true; for (const e of entities) if (e !== player) { e.alive = false; } var A1 = entities[2], A2 = entities[3]; A1.alive = A2.alive = true; A1.state = A2.state = 'ground'; A1.hp = A2.hp = 100; game.winner = null;`);
R(`hurt(player, 9999, A1, 'test');`); ok(R('game.finished') === false, '봇 2명 남으면 계속');
R(`hurt(A2, 9999, A1, 'test');`); ok(R('game.finished && game.winner === A1') === true, '봇끼리도 마지막 1명이면 즉시 우승');
step(5); ok(R('A1.moveX === 0 && A1.moveY === 0') === true, '경기 끝나면 봇 정지');
// ---------- v5.3 ----------
R(`settings.lang = 'en';`); ok(R(`botNames().every(n => !/[가-힣]/.test(n))`) === true, '영어 설정: 봇 이름 모두 영어'); R(`settings.lang = 'ko';`);
R(`settings.mode = 'classic'; cheatSet(true); startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; } for (const o of queryRect(4100, 4100, 4900, 4900)) removeObstacle(o); player.x = 4500; player.y = 4500;`);
R(`cheatAction('tpCursor');`); ok(R('CHEAT.pick') === 'tp' && R('Math.round(player.x)') === 4500, '순간이동: 버튼만으로는 이동하지 않음');
R(`var tw = worldToScreen(4700, 4500); cheatClick(tw.x, tw.y, 0);`); ok(Math.abs(R('player.x') - 4700) < 60 && R('CHEAT.pick') === null, '한 번 더 클릭한 곳으로 이동');
const nb = R('entities.length'); R(`cheatAction('bot'); var bw = worldToScreen(4800, 4500); cheatClick(bw.x, bw.y, 0);`); ok(R('entities.length') === nb + 1, '클릭 위치에 봇 소환');
R(`cheatAction('cas'); cheatClick(0, 0, 2);`); ok(R('CHEAT.pick') === null && R('strikes.length') === 0, '우클릭으로 선택 취소');
R(`var me0 = player; cheatSpec(true);`); ok(R('viewerEntity() === CHEAT.specT && CHEAT.specT !== player') === true, '관전: 카메라가 대상 따라감');
R(`var tgt = CHEAT.specT; cheatPossess();`); ok(R('player === tgt && !!me0.ai && !tgt.ai && CHEAT.specT === null') === true, '빙의: 대상 조종, 원래 몸은 AI');
R(`cheatSet(false);`);
R(`settings.mode = 'training'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`trSetBotMode(1); var tb = TRAIN.bots[0]; tb.x = player.x + 60; tb.y = player.y; swapSouls(player, tb); trSetBotMode(0);`);
ok(R('player.alive && entities.includes(player) && TRAIN.bots.length === 0') === true, '훈련장: 영혼 교환 후 봇 정리 → 플레이어 유지');
R(`settings.mode = 'classic';`);
// ---------- v5.4 ----------
R(`settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
ok(R(`world.obstacles.filter(o => o.type === 'lamp').every(o => lampOffRoad(o.x, o.y))`) === true, '가로등은 도로 위에 없음');
ok(R(`(keys.ShiftLeft = true, planeFastForward())`) === R('PLANE_FF') && R('player.state') === 'plane', '비행기 안 SHIFT 빨리 감기');
R(`keys.ShiftLeft = false; plane = null; for (const e of entities) { e.state = 'air'; e.air = 0.001; }`); step(3);
ok(R('player.shieldT > game.time && hurt(player, 30, entities[1], "test") === 0') === true, '착지 보호막: 피해 없음');
R(`breakCloak(player);`); ok(R('player.shieldT') === 0 && R('player.invulnT <= game.time') === true, '공격하면 보호막 해제');
var sh = R(`(() => { const e = entities[2]; e.shieldT = game.time + 2; const T = entities[3]; return decideFire(e, T, 600, curGun(e) || { mag: 1, reloadT: 0 }, 0.016); })()`);
ok(sh === false, '봇: 보호막 중에는 멀리 있는 적을 쏘지 않음');
ok(R('SEEK_SPD') > R('BASE_SPEED * STAM.mul'), '추적탄이 질주보다 빠름');
R(`grenades.length = 0; var SG = { type: 'seeker', x: 4000, y: 4000, vx: 0, vy: 0, z: 0, vz: 0, fuse: 5, owner: entities[1], age: 1 }; grenades.push(SG); shootOrdnance({ g: SG }, player);`);
ok(R('SG.fuse') > 0, '추적탄: 한 발로는 안 터짐'); R(`shootOrdnance({ g: SG }, player);`); ok(R('SG.fuse') === 0, '추적탄: 두 발이면 격추');
R(`SG.fuse = 5; SG.chase = true; SG.target = player; SG.lx = SG.x; SG.ly = SG.y; SG.lostT = 0; player.state = 'ground'; player.x = SG.x + 900; player.y = SG.y; SG.x += SEEK_LEASH + 10;`);
R(`var _hl = hasLOS; hasLOS = (() => true); tickSeeker(SG, 0.016); hasLOS = _hl;`); ok(R('SG.fuse') === 0, '추적탄: 잠근 지점에서 너무 멀어지면 폭발');
ok(R(`CAS_MODES[0].delay < CAS_MODES[1].delay && CAS_MODES[1].delay < CAS_MODES[2].delay`) === true, 'CAS: 기총 소사가 가장 빨리 도착');
R(`MUT.rush = true;`); const rs = R('moveSpeed(player)'); R(`MUT.rush = false;`); ok(rs > R('moveSpeed(player)') * 1.25, '광속전 뮤테이터 이동 속도');
R(`drawLeaderboard();`); ok(true, '순위표 그리기 오류 없음');
// ---------- v5.5 ----------
// 시험 좌표(4500, 4500)가 땅인 섬이 나올 때까지 (물 위면 점프가 안 됨)
for (let i = 0; i < 12; i++) { R(`settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f()); if (R('coastDist(4500, 4500) > 700 && !inWater(4500, 4500) && riverInfo(4500, 4500).d > 400')) break; }
R(`plane = null; for (const e of entities) { e.state = 'ground'; e.shieldT = 0; e.invulnT = 0; if (e !== player) { e.x = 200 + e.id * 40; e.y = 200; e.ai = null; } } for (const o of queryRect(4000, 4000, 5000, 5000)) removeObstacle(o); player.x = 4500; player.y = 4500; player.vx = player.vy = 0; player.stam = 100; mines.length = 0; grenades.length = 0;`);
R(`game.view3d = false;`); ok(R('startHop(player)') === false, '2D 시점: 점프 불가');
R(`game.view3d = true;`); ok(R('startHop(player)') === true && R('canAct(player)') === false, '2.5D 시점: 점프, 공중에서 행동 불가');
ok(R('player.stam') === 80, '점프 스태미나 소모');
step(40); ok(!R('player.hop') && R('canAct(player)') === true, '착지 후 다시 행동 가능');
// 상자 넘기: 오른쪽으로 걸어가며 점프
R(`addObstacle(makeCrate(4560, 4477)); player.x = 4520; player.y = 4500; player.hopCd = 0; player.stam = 100; player.exhausted = false; player.hop = null; player.sprinting = false;`);
key('KeyD'); step(2); key('Space'); keyUp('Space'); step(50); keyUp('KeyD');
ok(R('player.x') > 4620, '점프로 상자 넘기 x=' + Math.round(R('player.x')));
R(`player.x = 4520; player.y = 4500; player.hopCd = 0; player.stam = 100;`); key('KeyD'); step(50); keyUp('KeyD');
ok(R('player.x') < 4560, '점프 없이는 상자에 막힘 x=' + Math.round(R('player.x')));
R(`for (const o of queryRect(4000, 4000, 5000, 5000)) removeObstacle(o); player.x = 4500; player.y = 4500; player.hp = 100; player.hopCd = 0; player.stam = 100; player.exhausted = false; player.hop = null; player.fireCd = 0; var MM = { type: 'mine', x: 4500, y: 4500, owner: entities[1], armT: 0, trig: -1, known: new Set(), rot: 0, t: 0 }; mines.push(MM); startHop(player); updateMines(0.016);`);
ok(R('MM.trig < 0') === true, '점프 중에는 지뢰를 밟지 않음');
R(`mines.length = 0; player.hp = 100; player.hop = { t: 0.2, extra: 0 }; explode(4500, 4560, 180, 60, entities[1], 'test');`); const hpHop = R('player.hp');
R(`player.hop = null; player.z = 0; player.hp = 100; explode(4500, 4560, 180, 60, entities[1], 'test');`); const hpGround = R('player.hp');
ok(100 - hpHop < (100 - hpGround) * 0.7, `점프 중 폭발 피해 감소 ${100 - hpHop} < ${100 - hpGround}`);
// 사망 메시지
ok(/저격/.test(R(`settings.lang='ko', deathMessage({ killer: 'A', label: 'AWM', ctx: { gun: 'awm', dist: 800, kHp: 100 } })`)), '사망 메시지: 저격');
ok(/코앞/.test(R(`deathMessage({ killer: 'A', label: 'M870', ctx: { gun: 'm870', dist: 60, kHp: 100 } })`)), '사망 메시지: 산탄 근거리');
ok(/치였/.test(R(`deathMessage({ killer: 'A', label: '지프', ctx: { ram: true } })`)), '사망 메시지: 차량');
ok(/자신/.test(R(`deathMessage({ killer: null, label: '수류탄', ctx: { self: true } })`)), '사망 메시지: 자폭');
ok(/체력 12/.test(R(`deathMessage({ killer: 'A', label: 'AK-47', ctx: { gun: 'ak47', dist: 200, kHp: 12, reloading: true } })`)), '사망 메시지: 상대 체력·재장전');
// 관전 우클릭
R(`var T2 = entities[3]; T2.x = 4700; T2.y = 4500; T2.alive = true; game.spectating = true; game.spectate = entities[2]; var sw = worldToScreen(4700, 4500);`);
ok(R('spectatePickAt(sw.x, sw.y)') === true && R('game.spectate === T2') === true, '관전: 우클릭한 플레이어로 전환');
R(`game.spectating = false;`);
// 다른 차량 엔진음 (도플러) 오류 없음
R(`var VV = vehicles[0]; if (VV) { VV.driver = entities[4]; VV.x = cam.x + 300; VV.y = cam.y; VV.vx = -500; VV.vy = 0; } otherEngT = 0; otherEngineSounds(null);`); ok(true, '다른 차량 엔진음 갱신');
// ---------- 벽 틈에 끼인 캐릭터 구출 ----------
R(`settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; e.x = 200 + e.id * 40; e.y = 200; e.ai = null; }
  var WX = 4500, WY = 4500;
  // 섬마다 물 위치가 달라서: 주변 360 안이 모두 땅인 자리를 고름
  outer: for (let gy = 2000; gy <= 8500; gy += 250) for (let gx = 2000; gx <= 8500; gx += 250) {
    let dry = true; for (let r = 0; r <= 360 && dry; r += 40) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (inWater(gx + Math.cos(a) * r, gy + Math.sin(a) * r) || coastDist(gx + Math.cos(a) * r, gy + Math.sin(a) * r) < 40) { dry = false; break; } }
    if (dry) { WX = gx; WY = gy; break outer; }
  }
  for (const o of queryRect(WX - 400, WY - 400, WX + 400, WY + 400)) removeObstacle(o);
  var w1 = addObstacle({ type: 'wall', shape: 'rect', x: WX - 60, y: WY - 200, w: 60, h: 400 }), w2 = addObstacle({ type: 'wall', shape: 'rect', x: WX + 20, y: WY - 200, w: 60, h: 400 });
  var Wb = entities[1]; Wb.x = WX + 10; Wb.y = WY; Wb.vx = Wb.vy = 0; Wb.moveX = Wb.moveY = 0; Wb.wedgeT = 0; Wb.wedgeN = 0;`);
ok(R('circleBlocked(Wb.x, Wb.y, PR - 4)') === true, '좁은 틈에 끼인 상태 만들기');
step(70);
ok(R('circleBlocked(Wb.x, Wb.y, PR - 4)') === false && R('dist(Wb.x, Wb.y, WX, WY)') < 360, '틈에 끼이면 가까운 빈자리로 이동 ' + R('[Wb.x|0, Wb.y|0].join(",")'));
R(`removeObstacle(w1); removeObstacle(w2);`);
// ---------- v5.0 UI: 스태미나 휠 · 낙하 속도계 · 재장전 링 · 직접 그린 아이콘 ----------
R(`settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; } player.x = 4500; player.y = 4500; resolveEntity(player); player.invulnT = 1e9;`);
R(`player.stam = 40; player.stamShowT = 1; stamFade = 1;`); draw();
ok(R('stamFade') > 0, '스태미나 휠 표시');
R(`player.stam = 100; player.stamShowT = -1;`); for (let i = 0; i < 20; i++) draw();
ok(R('stamFade') === 0, '가득 차면 스태미나 휠 숨김');
R(`player.inv.guns[0] = { id: 'm870', mag: 2, reloadT: 0, reloadMax: 1 }; player.inv.ammo['12g'] = 20; player.slot = 0; player.deployT = 0; startReload(player);`);
ok(R('player.inv.guns[0].reloadT') > 0, '재장전 시작'); draw();
R(`player.inv.guns[0].reloadT = 0; player.inv.guns[0].mag = 0; player.inv.ammo['12g'] = 0;`); draw();
R(`player.state = 'air'; player.air = diveBrakeAir(DIVE.max) * 0.8; player.fall = DIVE.max; player.diveIn = true;`); draw();
ok(R('diveDanger(player)') === true, '급강하 위험 판정 (낙하 속도계 경고)');
R(`player.air = 0.9; player.fall = 1.2;`); draw();
ok(R('diveDanger(player)') === false, '안전 속도면 경고 없음');
R(`player.state = 'ground'; player.air = 0; player.fall = 1;`);
R(`startStrike(player.x + 200, player.y, entities[1], 0, 0);`); draw();
ok(R('strikes.length') > 0, 'CAS 남은 시간 표시');
R(`strikes.length = 0;`);
ok(R(`svgIcon('night').startsWith('<svg') && svgIcon('nope') === ''`) === true, 'SVG 아이콘');
ok(R(`MUTATORS.every(m => !!ICONS[m.id]) && MODES.every(m => !!ICONS[m])`) === true, '모든 뮤테이터·모드에 아이콘');
ok(R(`MUTATORS.every(m => m.icon === undefined)`) === true, '이모지 아이콘 제거');
// v5.1: 스피커 음소거 버튼 · 고화질 토글 동기화
R(`settings.muted = false; settings.volume = 0.7; syncSettingsUI();`);
R(`settings.muted = true; syncSettingsUI();`); ok(R(`$('muteBtn2').classList.contains('off')`) === true, '음소거 상태가 두 스피커 버튼에 반영');
R(`settings.muted = false; syncSettingsUI();`); ok(R(`$('muteBtn').classList.contains('off')`) === false, '음소거 해제 반영');
R(`setGfx('low');`); ok(R(`settings.gfx === 'low' && DPR <= 0.75 && pmax() === GFX_LEVELS.low.part`) === true, '그래픽 낮음: 해상도·입자 수 줄임'); R(`setGfx('auto');`); ok(R(`gfxLevel()`) === 'high', '그래픽 자동: 높음에서 시작');
ok(!(H.ctxCalls.bad > 0), 'ctx 숫자 인자 오류 없음 ' + (H.ctxCalls.bad || 0) + ' ' + (H.ctxCalls.badStack || ''));
