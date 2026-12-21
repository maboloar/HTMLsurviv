// v5.8.0 기능 테스트: 미사일 사일로 · 탄도 미사일 · 봇 사일로 활용 · 부서지는 물체 · 차량 충돌 파괴 · 침수
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const key = code => { for (const f of H.winListeners.keydown) f({ code, target: {}, repeat: false, preventDefault() {} }); };
const keyUp = code => { for (const f of H.winListeners.keyup) f({ code, target: {}, preventDefault() {} }); };
const draw = () => R(`render(1/60); drawHUD(); true`);

R(`settings.bots = 12; settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`var CONS0 = world.obstacles.filter(o => !o.dead && o.type === 'console').length;`);   // 시험장 정리 전에 셈 (사일로가 시험장 안에 생길 수도 있음)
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
  var B1 = entities[1], B2 = entities[2], B3 = entities[3], B4 = entities[4], B5 = entities[5];
  function park(e, x, y) { e.x = x; e.y = y; e.vx=e.vy=e.kx=e.ky=0; e.hp = 100; e.alive = true; e.state='ground'; e.inv.helmet=0; e.inv.vest=0; e.invulnT=0; e.cloakT=0; e.elev=null; e.jump=null; e.z=0; e.vehicle=null; e.heal=null; e.cook=null; e.tracks=null; e.blindT=0; e.stam=100; e.exhausted=false; e.fireCd=0; e.deployT=0; e.moveX=0; e.moveY=0; e.sprintIn=false; e.diveIn=false; }
  function reset() { grenades.length = 0; mines.length = 0; strikes.length = 0; darts.length = 0; for (const e of entities) park(e, 200 + e.id * 40, 200); park(player, TX, TY); }
  reset();`);
ok(R('typeof TX') === 'number', '시험장 준비');

// ---- 사일로 생성 ----
ok(R('world.silos.length') === 1, '사일로: 맵마다 1곳 (' + R('world.silos.length') + ')');
ok(R('CONS0') >= 1, '사일로: 조작반 장애물');
// 시험장 안에 사일로 하나 만들기 (조작반 포함)
R(`world.silos.length = 0; var S0 = null; for (const [ox, oy] of [[600, -400], [-600, -400], [600, 400], [-600, 400], [0, -700], [700, 0], [-700, 0]]) { S0 = addMissileSilo(TX + ox, TY + oy); if (S0) break; }`);
ok(R('!!S0') === true, '사일로: 시험장에 설치');

// ---- 플레이어 조작 ----
R(`reset(); park(player, S0.cx, S0.cy + 40); player.inv.ammo.msl = 0; siloInteract(player, S0);`);
ok(R('player.silo === S0 && S0.phase === "select" && game.fullmap') === true, '사일로: 탄약 없이 F로 바로 조작 → 지도 열림');
ok(R('siloExposed(player)') === false, '사일로: 조작 중에도 위치 노출 안 됨');
R(`siloKey('KeyR');`);
ok(R('S0.mode') === 1, '사일로: R로 좌표 타격 방식으로 변경');
R(`siloKey('Digit1');`);
ok(R('S0.mode') === 0, '사일로: 1로 표적 추적 방식');
R(`keys.KeyD = true;`); step(1); R(`keys.KeyD = false;`);
ok(R('!player.silo && S0.phase === "idle"') === true, '사일로: 움직이면 취소');
R(`park(player, S0.cx, S0.cy + 40); siloInteract(player, S0);`);
R(`park(B1, TX - 900, TY + 300); B1.ai = null; siloSelect(S0, B1);`);
ok(R('ballistics.length === 1 && S0.cd === SILO.cd && S0.phase === "cool" && !game.fullmap') === true, '사일로: 표적을 누르면 준비 없이 바로 발사 (재사용 120초)');
ok(R('!siloExposed(player) && incomingBallistic(B1) === ballistics[0]') === true, '사일로: 발사 뒤 노출 없음 · 표적 지정됨');
ok(R('!!game.siloCam && game.siloCam.b === ballistics[0]') === true, '미사일 카메라: 쏜 사람 화면이 미사일을 따라감');
ok(R('ballistics[0].T') < 3.2, '탄도 미사일: 빠르게 도착 (' + R('ballistics[0].T.toFixed(2)') + '초)');
R(`var px0 = player.x; keys.KeyD = true;`); step(10); R(`keys.KeyD = false;`);
ok(R('player.x === px0') === true, '미사일 카메라: 보는 동안 캐릭터는 움직이지 않음 (무방비)');
draw();
// 표적이 움직여도 따라가서 명중 (야외: 발사 때 체력의 90%)
R(`B1.x += 400;`);
let guard = 0; while (R('ballistics.length') && guard++ < 2400) step(1);
ok(R('!!game.siloCam && !!game.siloCam.end') === true, '미사일 카메라: 명중 뒤 폭발 장면을 잠시 보여 줌');
step(130);
ok(R('game.siloCam') === null, '미사일 카메라: 끝나면 원래 화면으로');
ok(Math.abs(R('B1.hp') - 10) < 1.5, '탄도 미사일: 움직인 표적도 명중, 야외 피해 = 체력의 90% (남은 체력 ' + R('B1.hp.toFixed(1)') + ')');
// 건물 안: 70%
R(`B2.ai = null; park(B2, TX - 600, TY - 600); B2.building = { x: 0, y: 0, w: 1, h: 1 }; ballistics.push({ sx: TX, sy: TY, x: TX, y: TY, z: 0, t: 0, T: 0.05, target: B2, tx: B2.x, ty: B2.y, owner: player, trail: [], beepT: 0, vx: 0, vy: 0, va: 0, whistle: true });
  const _bf = B2.building; Object.defineProperty(B2, 'building', { get() { return _bf; }, set() {}, configurable: true });`);
step(5);
ok(Math.abs(R('B2.hp') - 30) < 1.5, '탄도 미사일: 건물 안이면 체력의 70% (남은 체력 ' + R('B2.hp.toFixed(1)') + ')');
R(`delete B2.building; B2.building = null;`);

// ---- 좌표 타격 ----
R(`reset(); ballistics.length = 0; S0.cd = 0; S0.phase = 'idle'; park(player, S0.cx, S0.cy + 40); siloInteract(player, S0); siloSetMode(S0, 1);
  var GX = TX - 1300, GY = TY - 200; park(B1, GX, GY); B1.ai = null; park(B2, GX + 345, GY); B2.ai = null; park(B4, GX - 345, GY); B4.ai = null; park(B5, GX + 1000, GY); B5.ai = null;
  B4.building = { x: 0, y: 0, w: 1, h: 1 }; const _b4 = B4.building; Object.defineProperty(B4, 'building', { get() { return _b4; }, set() {}, configurable: true });
  siloStrikeAt(S0, GX, GY);`);
ok(R('ballistics.length === 1 && ballistics[0].mode === "coord" && !ballistics[0].target') === true, '좌표 타격: 지도 위 지점으로 발사');
R(`hurt(player, 5, B5, 'test');`);
ok(R('game.siloCam') === null, '미사일 카메라: 맞으면 바로 원래 화면');
guard = 0; while (R('ballistics.length') && guard++ < 600) step(1);
ok(R('!B1.alive') === true, '좌표 타격: 가운데는 110 피해');
const d2 = 100 - R('B2.hp'), d4 = 100 - R('B4.hp');
ok(d2 > 45 && d2 < 80, '좌표 타격: 반경 절반은 피해가 줄어듦 (' + d2.toFixed(1) + ')');
ok(Math.abs(d4 - d2 * 0.7) < 2, '좌표 타격: 건물 안은 70% (' + d4.toFixed(1) + ' / ' + d2.toFixed(1) + ')');
ok(R('B5.hp') === 100, '좌표 타격: 범위 밖은 피해 없음');
R(`delete B4.building; B4.building = null; for (const e of [B1, B2, B4, B5]) { e.alive = true; e.hp = 100; }`);
// 봇: 좌표 타격 원 안이면 바깥으로
R(`B1.ai = makeAI(); park(B1, TX + 200, TY); ballistics.push({ mode: 'coord', sx: TX, sy: TY, x: TX, y: TY, z: 0, t: 0, T: 4, tx: TX, ty: TY, owner: B3, trail: [], beepT: 0, vx: 0, vy: 0, va: 0 });`);
const run = JSON.parse(R('JSON.stringify(aiBallisticReact(B1))') || 'null');
ok(run && run.x > R('B1.x') + 300, '봇: 좌표 타격 원 안이면 바깥으로 도망 ' + JSON.stringify(run));
R(`ballistics.length = 0; B1.ai = null;`);

// ---- 봇: 사일로 사용 · 표적 고르기 · 대응 ----
R(`reset(); ballistics.length = 0; S0.cd = 0; S0.phase = 'idle'; game.bounty = B2;
  // 사일로에서 멀리 (섬마다 사일로 위치가 달라서 폭발 범위 안에 들면 표적에서 빠짐)
  var FAR = [[TX - 1200, TY], [TX + 1200, TY], [TX, TY - 1200], [TX, TY + 1200], [TX - 850, TY - 850], [TX + 850, TY + 850], [TX - 850, TY + 850], [TX + 850, TY - 850]].sort((a, b) => dist(b[0], b[1], S0.cx, S0.cy) - dist(a[0], a[1], S0.cx, S0.cy));
  park(B2, FAR[0][0], FAR[0][1]); park(B1, FAR[1][0], FAR[1][1]); B1.kills = 4;
  B3.ai = makeAI(); park(B3, S0.cx - 300, S0.cy + 60); B3.inv.ammo.msl = 0; B3.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0 };
  var OFF = entities.filter(e => ![player, B1, B2, B3].includes(e) && e.alive); for (const e of OFF) e.alive = false;`);
let launched = false; for (let k = 0; k < 1500 && !launched; k++) { step(1); launched = R('ballistics.length > 0'); }
ok(launched, '봇: 탄약 없이 사일로로 가서 발사');
ok(launched && R('ballistics[0].target === B2 || ballistics[0].target === game.bounty'), '봇: 현상수배 대상을 우선 표적으로 ' + R('JSON.stringify({ t: ballistics[0] && ballistics[0].target.name, b2: B2.name, bounty: game.bounty && game.bounty.name, b2alive: B2.alive, b2st: B2.state, d: ballistics[0] && dist(B3.x, B3.y, B2.x, B2.y) | 0, tk: ballistics[0] && ballistics[0].target.kills, hit: B3.lastHit && B3.lastHit.e && B3.lastHit.e.name, steps: game.time | 0 })'));
R(`ballistics.length = 0; game.bounty = null;`);
// 모여서 가만히 있는 적 둘 → 좌표 타격을 고름
R(`var BB = [B1.x, B1.y, B2.x, B2.y]; park(B2, B1.x + 180, B1.y); B1.speedNow = 0; B2.speedNow = 0;`);
const ch = R('JSON.stringify((() => { const c = aiSiloChoose(B3); return c && { T: c.T && c.T.name, x: c.x }; })())');
ok(ch && JSON.parse(ch).x != null && !JSON.parse(ch).T, '봇: 모여 있는 적에게는 좌표 타격 ' + ch);
R(`park(B2, BB[2], BB[3]);`);
ok(R('aiSiloTarget(B3) === B1') === true, '봇: 현상금이 없으면 처치 많은 위협을 표적으로 ' + R('(() => { const t = aiSiloTarget(B3); return JSON.stringify({ t: t && t.name, b1: B1.name, b1st: B1.state, b1d: dist(B3.x, B3.y, B1.x, B1.y) | 0, hitBy: B3.lastHit && B3.lastHit.e && B3.lastHit.e.name, hitT: B3.lastHit && (game.time - B3.lastHit.t) | 0, tk: t && t.kills, tdmg: t && t.dmg | 0 }); })()'));
R(`B1.ai = makeAI(); park(B1, TX - 300, TY + 300); world.buildings.push({ x: TX - 150, y: TY + 250, w: 200, h: 160, roofStyle: 1, doors: [] }); ballistics.push({ sx: TX, sy: TY, x: TX, y: TY, z: 0, t: 0, T: 12, target: B1, tx: B1.x, ty: B1.y, owner: B3, trail: [], beepT: 0, vx: 0, vy: 0, va: 0 });`);
const mv = R('JSON.stringify(aiBallisticReact(B1))');
ok(mv !== 'null', '봇: 탄도 미사일 표적이 되면 가까운 건물로 대피 ' + mv);
R(`world.buildings.pop(); ballistics.length = 0;`);
// 사일로 조작은 노출되지 않으므로 사냥하지 않음 (v6.4.7)
R(`reset(); S0.cd = 0; S0.phase = 'idle'; player.inv.ammo.msl = 2; park(player, S0.cx, S0.cy + 40); siloInteract(player, S0); B1.ai = makeAI(); B1.ai.aggro = 1; park(B1, S0.cx - 900, S0.cy); B1.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0 };`);
let hunting = false; for (let k = 0; k < 30 && !hunting; k++) { R('aiPlan(B1)'); hunting = R('B1.ai.hunt === player'); }
ok(!hunting, '봇: 사일로 조작자 위치를 모름');
R(`siloCancel(S0); B1.ai = null; for (const e of OFF) e.alive = true;`);

// ---- 부서지는 물체 ----
R(`reset(); var bar = addObstacle(makeBarrel(TX + 200, TY)); damageObstacle(bar, 16, player);`);
ok(R('smokers.has(bar)') === true, '폭발물: 피해를 입으면 연기');
R(`damageObstacle(bar, 12, player);`);
step(330);
ok(R('bar.dead') === true, '폭발물: 25% 아래면 불이 붙어 스스로 폭발');
R(`var lamp = addObstacle(makeLamp(TX + 300, TY)); var nf = world.fallen.length; damageObstacle(lamp, 200, player);`);
ok(R('lamp.dead && world.fallen.length === nf + 1') === true, '가로등: 부서지면 쓰러짐');
R(`var fr = addObstacle(makeFurn('fridge', TX + 400, TY + 200, 34, 34)); pending.length = 0; damageObstacle(fr, 999, player);`);
ok(R('fr.dead && pending.length > 0') === true, '가전제품: 부서지면 폭발 예약');
step(20);
R(`var wreck = addObstacle(makeCar(TX - 300, TY - 300, true)); pending.length = 0; damageObstacle(wreck, 999, player);`);
ok(R(`wreck.dead && world.obstacles.some(o => !o.dead && o.type === 'car' && o.burnt)`) === true, '폐차: 폭발 후 불탄 잔해가 남음');
step(20);

// ---- 차량 충돌 파괴 ----
function ram(type, mk) {
  R(`reset(); vehicles = vehicles.filter(v => dist(v.x, v.y, TX, TY) > 1600); var tgt = addObstacle(${mk}); var rv = makeVehicle('${type}', TX - 200, TY + 500, 0); rv.fuel = 1; vehicles.push(rv); rv.vx = 330; rv.fwd = 330; var hp0 = rv.hp;`);
  step(50);
  return R('JSON.stringify([tgt.dead, hp0 - rv.hp])');
}
let r1 = JSON.parse(ram('jeep', 'makeLamp(TX - 125, TY + 500)'));
ok(r1[0] === true && r1[1] > 0 && r1[1] < 30, '지프: 가로등을 부수고 지나감 (내구도 ' + r1[1].toFixed(1) + ' 감소)');
let r2 = JSON.parse(ram('moto', 'makeLamp(TX - 125, TY + 500)'));
ok(r2[0] === false, '오토바이: 가로등은 못 부숨');
let r3 = JSON.parse(ram('jeep', 'makeCactus(TX - 125, TY + 500)'));
ok(r3[0] === true, '지프: 선인장 파괴');
let r4 = JSON.parse(ram('buggy', 'makeBarrel(TX - 125, TY + 500)'));
ok(r4[0] === true, '빠르게 들이받은 폭발물은 바로 폭발');
step(20);

// ---- 침수 ----
R(`world.ring = null; vehicles = vehicles.filter(v => dist(v.x, v.y, TX, TY) > 1600); var wv = makeVehicle('jeep', TX, TY, 0); vehicles.push(wv);
  var _wd = 0.8; waterDepth = () => _wd; inWater = (x, y) => dist(x, y, TX, TY) < 300 && _wd > 0;`);
// 물 피해만 따로 잼 (다른 사건의 피해가 섞이지 않게)
R(`wv.surf = 'water'; wv.terrT = 99; wv.z = 0; var h0 = wv.hp; for (let i = 0; i < 60; i++) vehicleWater(wv, VEHICLES.jeep, 1 / 60);`);
const deep = R('h0 - wv.hp');
R(`_wd = 0.15; wv.hp = h0; wv.wetT = 0; for (let i = 0; i < 60; i++) vehicleWater(wv, VEHICLES.jeep, 1 / 60);`);
const shallow = R('h0 - wv.hp');
ok(deep > 10 && shallow < 1, `침수: 깊으면 빨리(${deep.toFixed(1)}/초), 얕으면 거의 안 상함(${shallow.toFixed(2)}/초)`);
R(`_wd = 0.7;`); step(10);
R(`wv.surf = 'plains'; wv.terrT = 99; wv.vx = 200; wv.fwd = 200; wv.x = TX + 500; var nt = wetTracks.length;`); step(40);
ok(R('wv.wetT > 0 && wetTracks.length > nt') === true, '침수: 나온 뒤 물기와 물 자국');
draw();
R(`wv.surf = 'water'; wv.x = TX; wv.dead = false; wv.hp = 100; wv.z = 0; _wd = 0.95; for (let i = 0; i < 6; i++) vehicleWater(wv, VEHICLES.jeep, 1 / 60);`);
ok(R('!wv.dead && wv.hp < 100') === true, '침수: 아주 깊은 물에서는 빠르게 망가짐 (v6.6: 바로 부서지지 않음)');
R(`for (let i = 0; i < 600 && !wv.dead; i++) vehicleWater(wv, VEHICLES.jeep, 1 / 60);`);
ok(R('wv.dead && wv.sunk != null') === true, '침수: 다 망가지면 가라앉음');
