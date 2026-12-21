// v5.6.0 기능 테스트: 충격파 · 근접 무기 · 낮은 엄폐물 넘어 투척 · 영혼 교환 추적 · 자동 조준 · 지뢰밭 · 미니 순위표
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

// ---- 충격파 ----
R(`reset(); MUT.shock = true; shocks.length = 0; shocks.push({ x: TX - 300, y: TY, t: 0.4, r: 0, hit: new Set() }); player.hp = 100;`);
step(50);
ok(R('player.hp') < 100, '충격파: 땅에 선 사람은 피해 ' + R('player.hp.toFixed(0)'));
R(`reset(); shocks.length = 0; shocks.push({ x: TX - 300, y: TY, t: 0.4, r: 0, hit: new Set() }); player.hp = 100;`);
for (let k = 0; k < 50; k++) { R(`if (!player.hop && shocks.length && Math.abs(shocks[0].r - 300) < 140) { player.stam = 100; player.hopCd = 0; player.hop = { t: 0, dur: HOP.dur }; }`); step(1); }
ok(R('player.hp') === 100, '충격파: 점프 중이면 안 맞음');
R(`reset(); shocks.length = 0; game.view3d = true; B1.ai = makeAI(); B1.ai.react = 0.3; park(B1, TX, TY + 300); shocks.push({ x: TX - 400, y: TY + 300, t: -0.3, r: 0, hit: new Set() }); B1.stam = 100;`);
let hopped = false, hitB = false; R(`settings.difficulty = 'hard';`);
for (let tr = 0; tr < 3 && !hopped; tr++) {   // 어려움도 5% 확률로 타이밍을 놓치므로 최대 3번 시도
  if (tr) R(`B1.hp = 100; B1.hop = null; B1.stam = 100; B1.ai.shockRollT = undefined; shocks.length = 0; park(B1, TX, TY + 300); shocks.push({ x: TX - 400, y: TY + 300, t: -0.3, r: 0, hit: new Set() });`);
  hitB = false; for (let k = 0; k < 300 && !hopped && !hitB; k++) { step(1); hopped = R('!!B1.hop'); hitB = R('B1.hp < 100'); }
}
ok(hopped || !hitB, '봇: 충격파가 오면 점프하거나 피함');
R(`settings.difficulty = 'normal'; B1.hop = null; B1.ai = null; MUT.shock = false; shocks.length = 0;`);

// ---- 근접 무기 ----
ok(R(`['knife','bat','machete','pan','sledge'].every(k => MELEE[k] && MELEE[k].name && itemTip({ kind: 'melee', id: k }).lines.length >= 2)`) === true, '근접 무기 5종 + 설명');
R(`reset(); park(B3, TX, TY); park(player, TX - 600, TY); B3.inv.melee = 'knife'; B3.slot = 2; park(B1, TX + 30, TY); B1.angle = 0; B3.angle = 0; B3.fireCd = 0; B1.hp = 100;`);
R(`fireWeapon(B3);`); step(30);
ok(R('B1.hp') <= 100 - R('MELEE.knife.dmg') * 2 + 1, '단검: 등 뒤에서 찌르면 2배 ' + R('B1.hp'));
R(`reset(); park(B3, TX, TY); park(player, TX - 600, TY); B3.inv.melee = 'machete'; B3.slot = 2; park(B1, TX + 30, TY); B1.angle = Math.PI; B3.angle = 0; B3.fireCd = 0;`);
R(`fireWeapon(B3);`); step(20); const h1 = R('B1.hp'); step(60);
ok(R('B1.hp') < h1, '마체테: 출혈 피해 ' + h1 + ' → ' + R('B1.hp.toFixed(0)'));
R(`B1.inv.bandage = 1; B1.bleedT > 0 ? (B1.bleedT = 0) : 0;`);
R(`reset(); park(B3, TX, TY); park(player, TX - 600, TY); B3.inv.melee = 'bat'; B3.slot = 2; park(B1, TX + 32, TY - 14); park(B2, TX + 32, TY + 14); B3.angle = 0; B3.fireCd = 0;`);
R(`fireWeapon(B3);`); step(25);
ok(R('B1.hp < 100 && B2.hp < 100') === true, '야구 방망이: 두 명 동시 타격');
R(`player.inv.melee = 'fists';`);

// ---- 낮은 엄폐물 넘어 투척 ----
R(`reset(); var cr = makeCrate(TX + 150, TY - 23); addObstacle(cr);`);
const lob = R(`(() => { const r = predictGrenade(TX, TY, 0, 320, 3, false); return r.x; })()`);
ok(lob > R('TX') + 210, '수류탄: 낮은 상자를 넘어감 x=' + Math.round(lob));
R(`removeObstacle(cr); var wl = makeWall(TX + 150, TY - 60, 20, 120); addObstacle(wl);`);
const blk = R(`(() => { const r = predictGrenade(TX, TY, 0, 320, 3, false); return r.x; })()`);
ok(blk < R('TX') + 150, '수류탄: 높은 벽에는 튕김 x=' + Math.round(blk));
R(`removeObstacle(wl);`);

// ---- 영혼 교환 추적 ----
R(`reset(); park(B1, TX + 400, TY + 160); player.inv.gadget = { id: 'swap', n: 1 }; player.angle = -1.2; player.gadgetCd = 0; var pid = player.id;`);
R(`orbs.length = 0; fireOrb(player, B1);`);
let swapped = false; for (let k = 0; k < 120 && !swapped; k++) { step(1); swapped = R('orbs.length === 0'); }
ok(swapped && R('player.x !== TX || player.y !== TY') === true, '영혼 교환: 엉뚱한 방향으로 쏴도 잠근 적을 쫓아가 교환');
R(`reset(); orbs.length = 0; if (player !== entities[0]) swapSouls(player, entities[0]); reset();`);
ok(R('player === entities[0]') === true, '테스트용으로 몸 되돌리기');

// ---- 자동 조준 ----
R(`reset(); park(B1, TX + 300, TY + 200); player.inv.gadget = { id: 'aimbot', n: 1 }; player.gadgetCd = 0; useGadget(player); player.aimLock = B1; player.angle = Math.PI;`);
ok(R('aimbotOn(player)') === true, '자동 조준 켜짐');
const ang = R('aimbotAngle(player, 3000)');
ok(Math.abs(ang - Math.atan2(200, 300)) < 0.05, '자동 조준: 총이 어느 쪽을 보든 대상 방향 ' + ang);
R(`player.aimT = 0;`); ok(R('aimbotAngle(player, 3000)') === null, '시간 끝나면 꺼짐');

// ---- 지뢰밭 ----
R(`MUT.minefield = true; mines.length = 0; genMinefields(game.match.seed);`);
const mf = R('world.minefields.length'), mn = R('mines.filter(m => m.field != null).length');
ok(mf >= 3 && mn > 150, '지뢰밭 생성: ' + mf + '곳, 지뢰 ' + mn + '개');
ok(R(`mines.some(m => m.type === 'atmine') && mines.some(m => m.type === 'mine')`) === true, '대인·대전차 지뢰 섞임');
const sig = R(`JSON.stringify(mines.slice(0, 5).map(m => [Math.round(m.x), Math.round(m.y)]))`);
R(`mines.length = 0; genMinefields(game.match.seed);`);
ok(R(`JSON.stringify(mines.slice(0, 5).map(m => [Math.round(m.x), Math.round(m.y)]))`) === sig, '같은 시드면 같은 지뢰밭');
// 수류탄 한 발로 길 전체가 열리지 않음
R(`var F = world.minefields[0]; var before = mines.filter(m => m.field === 0).length; for (const e of entities) park(e, 100 + e.id * 30, 100); explode(F.x, F.y, 130, 90, null, 'test');`);
step(60);
const left = R('mines.filter(m => m.field === 0).length'), before = R('before');
ok(left > before * 0.35, '수류탄 유폭은 일부만: ' + before + ' → ' + left);
// 기총 소사는 지나간 줄을 정리
R(`startStrike(F.x - F.c * 300 + F.c * 130, F.y - F.s * 300 + F.s * 130, null, 0, Math.atan2(F.s, F.c)); for (const e of entities) park(e, 100 + e.id * 30, 100);`);
step(400);
const lane = R(`minesNear(F.x, F.y, 22).filter(m => m.field === 0).length`), left2 = R('mines.filter(m => m.field === 0).length');
ok(left2 < left && lane === 0, '기총 소사: 지나간 줄의 지뢰 제거 ' + left + ' → ' + left2);
ok(R(`(() => { let n = 0; for (let u = -F.w / 2; u <= F.w / 2; u += NAV) { const x = F.x + u * F.c, y = F.y + u * F.s; if (nav.cost[Math.floor(y / NAV) * NAV_N + Math.floor(x / NAV)] < 60) n++; } return n; })()`) > 3, '뚫린 길은 길찾기 비용 복구');
const t0 = Date.now(); R(`for (let k = 0; k < 120; k++) updateMines(1/60);`);
ok(Date.now() - t0 < 400, '지뢰 수백 개여도 빠름 ' + (Date.now() - t0) + 'ms/120프레임');
draw(); R(`game.fullmap = true;`); draw(); R(`game.fullmap = false; MUT.minefield = false; mines.length = 0; world.minefields = [];`);

// ---- v5.6.2 지뢰 규칙 ----
R(`reset(); mines.push({ type: 'mine', x: TX + 10, y: TY, owner: player, armT: 0, trig: -1, known: new Set([player.id]), rot: 0, t: 0 }); player.hp = 100;`); step(30);
ok(R('mines.length') === 0 && R('player.hp') < 100, '내 지뢰도 밟으면 터짐');
R(`reset(); mines.push({ type: 'mine', x: TX + 300, y: TY, owner: B2, armT: 0, trig: -1, known: new Set(), rot: 0, t: 0 });`);
ok(R('mineShootable(mines[0], player)') === false, '위장된 지뢰는 총으로 못 맞힘');
R(`mines[0].seenT = game.time;`); ok(R('mineShootable(mines[0], player)') === true, '드러난 지뢰는 맞힐 수 있음');
R(`shootOrdnance({ m: mines[0] }, player); shootOrdnance({ m: mines[0] }, player);`); ok(R('mines[0].trig') < 0, '두 발로는 안 터짐');
R(`shootOrdnance({ m: mines[0] }, player);`); ok(R('mines[0].trig') >= 0, '세 발이면 터짐');
R(`reset(); mines.push({ type: 'atmine', x: TX + 300, y: TY, owner: B2, armT: 0, trig: -1, known: new Set(), rot: 0, t: 0, seenT: game.time });`);
ok(R('mineShootable(mines[0], player)') === false, '대전차 지뢰는 총으로 못 터뜨림');
R(`mines.length = 0;`);
// ---- 공중에서 차량 하차 ----
R(`reset(); vehicles.push(makeVehicle('jeep', TX, TY)); var VJ = vehicles[vehicles.length - 1]; enterVehicle(player, VJ); VJ.z = 200; VJ.vz = 100; exitVehicle(player);`);
ok(R('player.state') === 'air' && R('player.air') > 0, '공중에서 내리면 낙하산');
step(400); ok(R('player.state') === 'ground', '낙하 후 착지');
R(`vehicles.splice(vehicles.indexOf(VJ), 1);`);
// ---- v5.7 차량 연료 ----
R(`reset(); vehicles.push(makeVehicle('jeep', TX, TY, 0)); var VF = vehicles[vehicles.length - 1]; VF.fuel = 0.5; enterVehicle(player, VF); keys.KeyW = true;`); step(120);
ok(R('VF.fuel') < 0.5, '달리면 연료 소모 ' + R('VF.fuel.toFixed(3)'));
R(`VF.fuel = 0; VF.vx = VF.vy = VF.fwd = 0; var x0 = VF.x;`); step(60);
ok(Math.abs(R('VF.x - x0')) < 2, '연료가 없으면 못 달림'); R(`keys.KeyW = false; exitVehicle(player);`);
R(`var PM = makePump(VF.x + 40, VF.y - 20); addObstacle(PM); world.pumps = null; VF.fuel = 0.2; VF.vx = VF.vy = VF.fwd = 0;`); step(60);
ok(R('VF.fuel') > 0.25, '주유기 옆에서 자동 주유 ' + R('VF.fuel.toFixed(2)'));
R(`PM.dead = true; var f1 = VF.fuel;`); step(60); ok(R('VF.fuel') === R('f1'), '부서진 주유기는 작동 안 함');
R(`removeObstacle(PM); world.pumps = null; vehicles.splice(vehicles.indexOf(VF), 1);`);
ok(R(`(() => { let n = 0, lo = 0; for (let i = 0; i < 400; i++) { const f = rollFuel(); if (f >= 0.8) n++; if (f < 0.15) lo++; } return n > 300 && lo > 20; })()`) === true, '대부분 80~100%, 가끔 거의 빈 차');
// 봇: 연료가 없으면 내림
R(`reset(); vehicles.push(makeVehicle('jeep', TX + 300, TY, 0)); var VB = vehicles[vehicles.length - 1]; B1.ai = makeAI(); park(B1, TX + 300, TY); enterVehicle(B1, VB); B1.ai.driveDest = { x: TX + 3000, y: TY }; VB.fuel = 0;`); step(30);
ok(R('!B1.vehicle') === true, '봇: 연료가 떨어지면 내림'); R(`B1.ai = null; vehicles.splice(vehicles.indexOf(VB), 1);`);
// ---- v5.7.1 통계 · 현상금 표시 ----
R(`game.st.walk = 1234; game.st.longKill = 321; game.st.guns = { m416: 2 }; game.statsSaved = false; var gk0 = STATS.gunKills.m416 || 0; recordMatch();`);
ok(R('STATS.longKill >= 321 && STATS.gunKills.m416 === gk0 + 2 && STATS.walk >= 1234') === true, '통계: 거리·최장 처치·총별 처치 기록');
R(`if (typeof clearTimeout === "undefined") globalThis.clearTimeout = () => {}; renderStats();`); ok(R(`$('statsBody').innerHTML.includes('vhist')`) === true, '통계 화면 그리기');
R(`game.bounty = B1; B1.alive = true; keys.Tab = true;`); draw(); R(`keys.Tab = false;`); draw(); R(`game.bounty = null;`); ok(true, '현상금 표시가 있는 순위표 그리기');
// ---- 미니 순위표 / 그래픽 ----
R(`settings.miniLb = true;`); draw(); ok(true, '미니 순위표 그리기');
ok(!(H.ctxCalls.bad > 0), 'ctx 숫자 인자 오류 없음 ' + (H.ctxCalls.bad || 0) + ' ' + (H.ctxCalls.badStack || ''));
