const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m, H.run(`JSON.stringify({alive: player.alive, hp: player.hp, st: player.state, slot: player.slot, guns: player.inv.guns.map(g=>g&&g.id), veh: !!player.vehicle, pos:[Math.round(player.x),Math.round(player.y)], tx: typeof TX!=='undefined'?[Math.round(TX),Math.round(TY)]:0, heal: !!player.heal, cook: !!player.cook, fin: game.finished, nearLoot: loots.filter(L=>dist(L.x,L.y,player.x,player.y)<60).map(L=>L.item.kind+':'+(L.item.id||'')+':'+Math.round(dist(L.x,L.y,player.x,player.y))), feed: killFeed.slice(0,3).map(k=>k.k+'>'+k.w+'>'+k.v)})`)); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1/60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const key = code => { R(`window.__kd = ${JSON.stringify(code)}`); for (const f of H.winListeners.keydown) f({ code, target: {}, repeat: false, preventDefault(){} }); };
const keyUp = code => { for (const f of H.winListeners.keyup) f({ code }); };
R(`settings.bots = 10; startGame();`); H.timers.splice(0).forEach(f=>f());
ok(R('player.state') === 'plane', '시작 시 비행기 탑승');
step(60 * 3);
key('Space'); keyUp('Space');
ok(R('player.state') === 'air' || R('plane.t < plane.tIn'), 'SPACE 강하 (또는 섬 진입 전)');
step(60 * 12);
ok(R('player.state') === 'ground', '착지 완료: ' + R('player.state'));
// 깨끗한 테스트 공간 확보: 플레이어 주변 장애물/봇 제거
R(`var TX=2600, TY=2600; for (let i=0;i<500;i++){ const x=rand(1150,WORLD-1150), y=rand(1150,WORLD-1150); let wet=false; for(let a=0;a<TAU;a+=0.3) for (let r=0;r<=1100;r+=100) { const qx=x+Math.cos(a)*r, qy=y+Math.sin(a)*r; if (inWater(qx,qy) || onIce(qx,qy) || world.pads.some(p=>dist(p.x,p.y,qx,qy)<60) || world.fields.some(f=>qx>f.x&&qx<f.x+f.w&&qy>f.y&&qy<f.y+f.h)) wet=true; } if(!wet){TX=x;TY=y;break;} }
   for (const e of entities) if (e !== player) { e.x = 100 + e.id * 30; e.y = 100; e.ai.jumpAt = 99; e.state='ground'; }
   player.x = TX; player.y = TY; for (const o of queryRect(TX-1100,TY-1100,TX+1100,TY+1100)) removeObstacle(o); loots = loots.filter(L=>dist(L.x,L.y,TX,TY)>1150); vehicles = vehicles.filter(v=>dist(v.x,v.y,TX,TY)>1200); world.pads = world.pads.filter(p=>dist(p.x,p.y,TX,TY)>1600); world.ramps = world.ramps.filter(p=>dist(p.x,p.y,TX,TY)>1600); world.fields = world.fields.filter(f=>dist(f.x+f.w/2,f.y+f.h/2,TX,TY)>1600);
   zone.x=TX; zone.y=TY; zone.r=3000; zone.nx=TX; zone.ny=TY; zone.nr=2000; zone.t = 999;
   for (const e of entities) if (e!==player) { e.alive = true; e.ai = null; e.moveX = 0; e.moveY = 0; }
   player.inv.guns = [null, null]; player.slot = 2; player.alive = true; player.hp = 100; player.state = 'ground'; game.playerDead = false; game.overlayT = -1; game.overlayShown = false; game.finished = false; game.slowT = 0; killFeed.length = 0; ballistics.length = 0; missiles.length = 0; strikes.length = 0; grenades.length = 0;`);
// 줍기 (E)
R(`spawnLootItem(TX+20, TY, {kind:'gun', id:'m416', mag:30}, false); updateLoots(0.1);`);
step(2);
ok(R('player.inv.guns[0] && player.inv.guns[0].id') === 'm416', '빈 슬롯 총기 자동 획득');
ok(R('player.slot') === 0, '총기 획득 시 자동 장착');
step(30); R('for (const L of loots.slice()) if (L.item.kind==="ammo" && dist(L.x,L.y,TX,TY)<100) { player.x=L.x; player.y=L.y; updateEntity(player, 1/60); }');
ok(R('player.inv.ammo["556"]') > 0, '동봉 탄약 자동 획득: ' + R('player.inv.ammo["556"]'));
ok(R('player.inv.guns[0].mag') === 0, '주운 총은 빈 탄창 (v6.6.1)');
R('startReload(player);'); step(240);
ok(R('player.inv.guns[0].mag') > 0, '탄을 주워 장전: ' + R('player.inv.guns[0].mag'));
// 사격
R('player.angle = 0; mouse.down = true; mouse.x = W/2 + 300; mouse.y = H/2;');
const m0 = R('player.inv.guns[0].mag');
step(30);
R('mouse.down = false;');
ok(R('player.inv.guns[0].mag') < m0, `자동 사격으로 탄 소모 ${m0} → ${R('player.inv.guns[0].mag')}`);
ok(R('game.shotsFired') > 0, '사격 통계');
// 재장전
key('KeyR'); step(2);
ok(R('player.inv.guns[0].reloadT') > 0, '재장전 시작');
step(60 * 2.5);
ok(R('player.inv.guns[0].mag') === 30, '재장전 완료');
// 두 번째 총 + 교체
R(`player.x=TX; player.y=TY; spawnLootItem(TX, TY+20, {kind:'gun', id:'m870', mag:5}, false);`); step(10);
ok(R('player.inv.guns[1] && player.inv.guns[1].id') === 'm870', '두 번째 슬롯 획득');
key('Digit2'); step(30);
ok(R('player.slot') === 1, '2번 키 교체');
key('KeyQ'); step(30);
ok(R('player.slot') === 0, 'Q 빠른 교체');
key('Digit3'); step(5); ok(R('player.slot') === 2, '3번 근접');
// 세 번째 총 → E로 교체
R(`player.slot = 0; loots.push({id:9999, x: player.x+10, y: player.y, vx:0, vy:0, item:{kind:'gun', id:'scar', mag:20}, age:0, phase:0});`);
step(2);
ok(R('player.inv.guns[0].id') === 'm416', '총 슬롯이 가득 차면 자동 교체 안 함');
key('KeyF'); step(2);
ok(R('player.inv.guns[0].id') === 'scar' && R('loots.some(L=>L.item.kind==="gun"&&L.item.id==="m416")'), 'F로 현재 무기 교체, 기존 무기 드랍');
// 회복
R('player.hp = 40; player.inv.bandage = 3; player.inv.medkit = 1;');
key('Digit5'); step(2); ok(R('!!player.heal'), '붕대 사용 시작');
step(60 * 2.6); ok(Math.round(R('player.hp')) === 55 && R('player.inv.bandage') === 2, '붕대 +15: ' + R('player.hp').toFixed(1));
key('KeyH'); step(2); ok(R('player.heal && player.heal.type') === 'medkit', 'H 자동 회복은 구급상자 선택(체력<55)');
step(60 * 6.2); ok(R('player.hp') >= 99.9, '구급상자 체력 100');
R('player.inv.soda = 1;'); key('Digit7'); step(60 * 2.8); ok(R('player.boost') > 20, '부스트 증가: ' + R('player.boost').toFixed(1));
// 수류탄 쿠킹/투척
R('player.inv.frag = 2;'); key('Digit4'); step(30); ok(R('player.slot') === 3, '4번 투척물');
for (const f of [H.box]) {}
R(`mouse.x = W/2 + 200; mouse.y = H/2;`);
H.run(`canvas.listeners = canvas.listeners || {};`);
const cv = H.els['game'];
cv.listeners.mousedown.forEach(f => f({ button: 0, clientX: 1100, clientY: 450 }));
step(60); ok(R('!!player.cook'), '쿠킹 중');
H.winListeners.mouseup.forEach(f => f({ button: 0 }));
ok(R('grenades.length') === 1 && R('!player.cook'), '투척');
const gfuse = R('grenades[0].fuse'); ok(gfuse > 2.8 && gfuse < 3.1, '쿠킹 시간만큼 신관 감소: ' + gfuse.toFixed(2));
step(60 * 3.5); ok(R('grenades.length') === 0, '폭발');
ok(R('decals.some(d=>d.type==="scorch")'), '그을음 데칼');
// 손에서 터지기
R('player.hp = 100; player.inv.helmet=0; player.inv.vest=0;');
key('Digit4'); step(20);
cv.listeners.mousedown.forEach(f => f({ button: 0, clientX: 1100, clientY: 450 }));
step(60 * 4.2);
ok(R('player.hp') < 20 || !R('player.alive'), '손에서 폭발 시 큰 피해: ' + R('player.hp').toFixed(0));
H.winListeners.mouseup.forEach(f => f({ button: 0 }));
R('player.alive = true; player.hp = 100; game.playerDead=false; game.overlayT=-1; game.finished=false; game.slowT=0; player.slot = 0;');
// 차량
R(`loots = loots.filter(L => dist(L.x, L.y, player.x, player.y) > 140); vehicles.push(makeVehicle('jeep', player.x + 50, player.y)); vehicles[vehicles.length-1].angle = 0;`);
key('KeyF'); step(2); ok(!!R('player.vehicle'), 'F 차량 탑승');
keys = null; R('keys.KeyW = true'); step(60 * 2); R('keys.KeyW = false');
const vs = R('Math.abs(player.vehicle.fwd)'); ok(vs > 150, '가속: ' + vs.toFixed(0));
ok(Math.abs(R('player.x - player.vehicle.x')) < 0.01, '운전자 위치 = 차량 위치');
// 들이받기
R(`const bot = entities[1]; bot.x = player.vehicle.x + 90; bot.y = player.vehicle.y; bot.hp = 100; bot.inv.vest = 0; bot.inv.helmet = 0;`);
R('keys.KeyW = true'); step(30); R('keys.KeyW = false');
ok(R('entities[1].hp') < 100, '차량 들이받기 피해: ' + R('entities[1].hp').toFixed(0));
key('KeyF'); step(2); ok(!R('player.vehicle'), 'F 하차');
R('entities[1].x = 100; entities[1].y = 100;');
R('player.x = TX - 300; player.y = TY; resolveEntity(player);');
ok(R('(()=>{const v=vehicles[vehicles.length-1];const D=VEHICLES[v.type];return !pointInVehicle(v,player.x,player.y,PR-2);})()'), '하차 위치가 차량 밖');
// 보급
R(`spawnDrop(player.x + 200, player.y); drops[0].z = 0.01;`); step(5);
ok(R('drops[0].landed') && R('drops[0].obstacle && !drops[0].obstacle.dead'), '보급 착지 → 장애물');
R('player.x = drops[0].x - 60; player.y = drops[0].y;'); step(1);
key('KeyF'); step(2);
ok(R('drops[0].opened'), 'E로 보급상자 열기');
R('player.x -= 400;'); step(60);
{ const info = R('JSON.stringify({n: loots.filter(L=>dist(L.x,L.y,drops[0].x,drops[0].y)<200).length, inv: [player.inv.helmet, player.inv.vest, player.inv.pack, player.inv.scopes.join(), player.inv.medkit, player.inv.pills], near: loots.filter(L=>dist(L.x,L.y,drops[0].x,drops[0].y)<400).map(L=>L.item.kind+Math.round(dist(L.x,L.y,drops[0].x,drops[0].y)))})'); ok(JSON.parse(info).n >= 6, '보급 아이템 산개 ' + info); }
// 스코프
R(`player.inv.scopes=[1,4]; player.inv.scope=4;`); key('KeyZ'); ok(R('player.inv.scope') === 1, 'Z 스코프 순환');
// 지도/일시정지
key('KeyM'); ok(R('game.fullmap'), 'M 전체 지도'); key('Escape'); ok(!R('game.fullmap'), 'ESC로 지도 닫기');
key('Escape'); ok(R('game.paused'), 'ESC 일시정지'); const tp = R('game.time'); R('if(!game.paused) throw 1'); key('Escape'); ok(!R('game.paused'), 'ESC 재개');
// 사망 → 결과 → 관전
R(`hurt(player, 999, entities[1], 'AK-47');`);
ok(!R('player.alive') && R('game.playerDead'), '사망 처리');
for (let i = 0; i < 200; i++) R(`update(1/60*game.timeScale); flowUpdate(1/60); if (game.slowT>0){game.slowT-=1/60; game.timeScale = game.slowT>0?game.slowScale:1;}`);
ok(R('game.overlayShown'), '결과 화면 표시');
ok(H.els['resTitle'].textContent === '전사했습니다', '결과 제목: ' + H.els['resTitle'].textContent);
ok(H.els['stTaken'] && /^\d+$/.test(H.els['stTaken'].textContent) && !H.els['resRank'], '결과: 받은 피해 표시, 순위 없음 (' + (H.els['stTaken'] || {}).textContent + ')');
H.els['specBtn'].listeners.click[0]();
ok(R('game.spectating') && R('!!game.spectate'), '관전 시작: ' + R('game.spectate && game.spectate.name'));
key('Space'); ok(R('game.spectating'), 'SPACE 다음 관전 대상');
key('Escape'); ok(R('game.paused && game.spectating && !game.overlayShown'), '관전 중 ESC → 관전 일시정지 메뉴');
H.els['pResultsBtn'].listeners.click[0](); ok(R('game.overlayShown && !game.spectating && !game.paused'), '관전 일시정지 → 결과 보기');
// 승리 흐름
R(`settings.bots = 8; startGame();`); H.timers.splice(0).forEach(f=>f()); R(`for (const e of entities) { e.state='ground'; placeOnGround(e); } plane = null;`);
R(`for (const e of entities) if (e !== player) hurt(e, 999, player, 'M416');`);
ok(R('game.finished') && R('game.winner === player'), '최후의 1인 승리');
for (let i = 0; i < 400; i++) R(`update(1/60*game.timeScale); flowUpdate(1/60); if (game.slowT>0){game.slowT-=1/60; game.timeScale = game.slowT>0?game.slowScale:1;}`);
ok(R('game.overlayShown') && H.els['resTitle'].innerHTML.includes('치킨'), '승리 화면');
ok(R('records.wins') >= 1, '우승 기록 저장');
R('zone.r = 0; zone.dps = 50;'); step(120); ok(R('player.alive'), '승리 후에는 독가스 피해 없음');
// 렌더 경로 (각 상태)
for (let i = 0; i < 5; i++) R('render(1/60); drawHUD();');
R('Sfx.setEnabled(true); for (const n of Sfx.names) { Sfx.play(n); Sfx.play(n, player.x + 300, player.y); }');
ok(R('Sfx.errors') === 0, '모든 효과음 재생 오류 없음 (' + R('Sfx.names.length') + '종)');
console.log('ctx non-finite args:', H.ctxCalls.bad || 0);
