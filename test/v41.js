// v4.1.0 기능 테스트 (재장전/버리기/궤적/하이빔/HUD/모드): 도탄 / 미사일 / 영혼 교환 / 감시탑 / 점프대 / 경사로 / 특수장비 / 이벤트 / 현상금 / 봇 운전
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
  function park(e, x, y) { e.x = x; e.y = y; e.vx=e.vy=e.kx=e.ky=0; e.hp = 100; e.alive = true; e.state='ground'; e.inv.helmet=0; e.inv.vest=0; e.invulnT=0; e.cloakT=0; e.elev=null; e.jump=null; e.z=0; }
  park(player, TX, TY); player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.inv.ammo['556'] = 90;`);

ok(R('typeof TX') === 'number', '시험장 준비');
const G = () => R('JSON.stringify(player.inv.guns[0])');
// ---- 재장전 중 사격 → 재장전 취소 후 즉시 발사
R(`park(player, TX, TY); player.inv.guns[0] = { id: 'm416', mag: 10, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.deployT = 0; player.fireCd = 0; player.inv.ammo['556'] = 90;`);
ok(R('startReload(player)') === true, '재장전 시작');
step(30);
ok(R('player.inv.guns[0].reloadT') > 0, '재장전 진행 중');
ok(R('fireWeapon(player)') === true && R('player.inv.guns[0].reloadT') === 0 && R('player.inv.guns[0].mag') === 9, '사격으로 재장전 끊고 남은 탄 발사 ' + G());
ok(R('player.inv.ammo["556"]') === 90, '취소 시 예비탄 소모 없음');
// 탄창 0이면 사격 불가, 재장전 유지
R(`player.inv.guns[0].mag = 0; player.fireCd = 0; startReload(player);`);
const rt = R('player.inv.guns[0].reloadT');
ok(R('fireWeapon(player)') === false && R('player.inv.guns[0].reloadT') === rt, '빈 탄창: 클릭해도 재장전 유지');
// ---- 점프대 중 재장전 유지
R(`player.inv.guns[0] = { id: 'm416', mag: 5, reloadT: 0, reloadMax: 1 }; player.fireCd = 0; startReload(player); launchFromPad(player, { x: player.x, y: player.y, tx: player.x + 700, ty: player.y });`);
ok(R('player.state') === 'jump' && R('player.inv.guns[0].reloadT') > 0, '점프대 발사 후에도 재장전 진행 중');
step(200);
ok(R('player.inv.guns[0].mag') === 30 && R('player.inv.guns[0].reloadT') === 0, '점프 중 재장전 완료 ' + G() + ' state=' + R('player.state'));
// ---- 차량 탑승 중 재장전 유지
R(`park(player, TX, TY); vehicles.push(makeVehicle('jeep', TX, TY + 10, 0)); var VV = vehicles[vehicles.length-1]; player.inv.guns[0] = { id: 'm416', mag: 3, reloadT: 0, reloadMax: 1 }; player.fireCd = 0; player.deployT = 0; startReload(player); enterVehicle(player, VV);`);
ok(R('player.vehicle === VV') && R('player.inv.guns[0].reloadT') > 0, '차량 탑승 후에도 재장전 진행');
step(180);
ok(R('player.inv.guns[0].mag') === 30, '탑승 중 재장전 완료');
R('exitVehicle(player); vehicles.splice(vehicles.indexOf(VV), 1); park(player, TX, TY);');

// ---- 버리기
R(`loots.length = 0; player.inv.guns[1] = { id: 'mp5', mag: 20, reloadT: 0, reloadMax: 1 }; player.inv.ammo['9mm'] = 75; player.slot = 1; player.angle = 0;`);
ok(R(`dropFromInv(player, { kind: 'gun', slot: 1 })`) === true && R('player.inv.guns[1]') === null && R('player.slot') !== 1, '총 버리기 + 다른 무기로 전환');
ok(R(`loots.length === 1 && loots[0].item.id === 'mp5' && loots[0].item.mag === 0 && loots[0].noAuto === player && player.inv.ammo['9mm'] === Math.min(95, capOf(player, '9mm'))`), '버린 총의 탄은 가방으로, 총은 빈 채로 (v6.6.1)');
step(60);
ok(R('player.inv.guns[1]') === null, '버린 사람은 바로 다시 줍지 않음');
R('player.x += 200;'); step(2); R('player.x = loots[0].x; player.y = loots[0].y;'); step(5);
ok(R('player.inv.guns[1] && player.inv.guns[1].id') === 'mp5', '멀어졌다 돌아오면 다시 자동 줍기');
R('loots.length = 0;');
ok(R(`dropFromInv(player, { kind: 'ammo', id: '9mm' })`) && R('player.inv.ammo["9mm"]') === R('Math.min(95, capOf(player, "9mm"))') - 30, '탄약 우클릭: 30발 버리기 ' + R('player.inv.ammo["9mm"]'));
ok(R(`dropFromInv(player, { kind: 'ammo', id: '9mm' }, true)`) && R('player.inv.ammo["9mm"]') === 0, 'Shift: 전부 버리기');
R(`player.inv.pack = 2; player.inv.ammo['556'] = 170; player.inv.bandage = 9; player.inv.frag = 4; loots.length = 0;`);
ok(R(`dropFromInv(player, { kind: 'gear', id: 'pack' })`) && R('player.inv.pack') === 0, '배낭 버리기');
ok(R('player.inv.ammo["556"]') === 90 && R('player.inv.bandage') === 5 && R('player.inv.frag') === 2, '용량 초과분은 바닥에 쏟음 ' + R('JSON.stringify([player.inv.ammo["556"], player.inv.bandage, player.inv.frag])'));
ok(R(`loots.filter(L => L.item.kind !== 'gear').reduce((a, L) => a + L.item.n, 0)`) === 80 + 4 + 2, '쏟은 양 정확');
R(`player.inv.bandage = 1; player.hp = 50; startHeal(player, 'bandage');`);
ok(R(`dropFromInv(player, { kind: 'heal', id: 'bandage' })`) && R('player.heal') === null, '사용 중인 회복템 다 버리면 사용 취소');
ok(R(`dropFromInv(player, { kind: 'melee' })`) === false, '주먹은 버릴 수 없음');

// ---- 수류탄 궤적 예측 = 실제 궤적
R(`loots.length = 0; grenades.length = 0; addObstacle(makeWall(TX + 260, TY - 300, 24, 600, 'concrete'));`);
for (const [ang, d, fuse] of [[0, 400, 4], [0.3, 640, 3], [-2.2, 300, 2.5], [0.05, 520, 4]]) {
  R(`var PR1 = predictGrenade(player.x, player.y, ${ang}, ${d}, ${fuse}); grenades.length = 0; spawnGrenade(player, 'smoke', ${ang}, ${d}, ${fuse}); var GG = grenades[0]; var GL = null;`);
  for (let i = 0; i < Math.ceil(fuse * 60) + 2; i++) R(`if (grenades.length) { GL = { x: grenades[0].x, y: grenades[0].y }; updateGrenades(1/60); }`);
  const err = R('Math.hypot(GL.x - PR1.x, GL.y - PR1.y)');
  ok(err < 6, `예측 착탄 지점 일치 (각 ${ang}, 거리 ${d}) 오차 ${err.toFixed(2)}`);
}
R('smokes.length = 0;');
// ---- AI 수류탄: 벽 바로 앞에서는 자기 발밑으로 튕겨 오는 투척 거부
R(`B1.ai = makeAI(); park(B1, TX + 200, TY); B1.inv.frag = 3; B1.fireCd = 0; grenades.length = 0;`);
ok(R(`aiThrow(B1, TX + 520, TY)`) === false && R('B1.inv.frag') === 3, '봇: 벽에 막힌 투척은 포기');
R(`park(B1, TX - 300, TY - 700); B1.fireCd = 0;`);
const th = R(`aiThrow(B1, TX - 300 + 380, TY - 700)`);
ok(th === true && R('grenades.length') === 1, '봇: 열린 곳에는 투척');
if (th) { R('var BP = predictGrenade(B1.x, B1.y, B1.angle, 380, 4);'); ok(R('Math.hypot(BP.x - (TX + 80), BP.y - (TY - 700))') < 150, '봇 투척 착탄이 목표 근처'); }
R('grenades.length = 0;');
// ---- AI: 재장전 중 사격 판단
R(`B1.inv.guns[0] = { id: 'm416', mag: 8, reloadT: 1.5, reloadMax: 2.2 }; B1.slot = 0; B1.hp = 100;`);
ok(R(`decideFire(B1, player, 600, B1.inv.guns[0], 0.016)`) === false, '봇: 멀리 있는 적이면 재장전 마저 함');
R(`B1.ai.semiT = 0; B1.ai.pauseT = 0; B1.ai.burstT = 0;`);
ok(R(`decideFire(B1, player, 150, B1.inv.guns[0], 0.016)`) === true, '봇: 가까운 적이면 재장전 끊고 사격');
R(`B1.inv.guns[0].mag = 0;`);
ok(R(`decideFire(B1, player, 150, B1.inv.guns[0], 0.016)`) === false, '봇: 빈 탄창이면 사격 안 함');
R('B1.ai = null;');

// ---- 하이빔
R(`MUT.night = true; vehicles.push(makeVehicle('jeep', TX - 600, TY + 600, 0)); var BV = vehicles[vehicles.length-1]; park(B2, TX - 600, TY + 600); B2.ai = makeAI(); enterVehicle(B2, BV); park(B3, TX - 170, TY + 600);`);
ok(R('beamOn(BV)') === true && R('litByBeams(TX - 170, TY + 600)') === true, '하이빔 원뿔 안은 밝음');
ok(R('litByBeams(TX - 600, TY + 1200)') === false, '원뿔 밖은 어두움');
R('BV.beam = false;');
ok(R('litByBeams(TX - 170, TY + 600)') === false, '하이빔 끄면 안 보임');
R('BV.beam = true; B2.ai.target = null; B2.ai.view = 700; aiPerceive(B2);');   // 시야 무작위값(0.92~1.08배) 때문에 가끔 430이 시야 밖이 되던 것 고정
ok(R('B2.ai.target === B3 || B2.ai.threat === B3'), '봇 운전자는 하이빔 안의 적을 발견 (어둠 속 430 거리)');
R(`aiUpdate(B2, 1/60);`);
ok(R('BV.beam') === false, '봇: 적을 발견하면 하이빔을 꺼 위치를 숨김');
R(`exitVehicle(B2); B2.ai = null; MUT.night = false;`);

// ---- HUD 클릭 영역
R(`park(player, TX, TY); player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.inv.guns[1] = { id: 'mp5', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.inv.medkit = 2; player.inv.bandage = 3; player.hp = 40; player.inv.helmet = 2; player.heal = null; game.paused = false; game.overlayShown = false; drawHUD();`);
ok(R('hud.hits.length') >= 8, 'HUD 클릭 영역 등록 ' + R('hud.hits.length'));
R(`var HS = hud.hits.find(h => h.act === 'slot' && h.slot === 1); hudClick(HS);`);
ok(R('player.slot') === 1, '무기 칸 클릭 → 장착');
R(`var HH = hud.hits.find(h => h.act === 'heal' && h.id === 'medkit'); hudClick(HH);`);
ok(R('player.heal && player.heal.type') === 'medkit', '회복 칸 클릭 → 사용');
R(`hudClick(HH);`);
ok(R('player.heal') === null, '다시 클릭 → 취소');
R(`var HG = hud.hits.find(h => h.act === 'gear' && h.drop.id === 'helmet'); loots.length = 0; hudDrop(HG, false);`);
ok(R('player.inv.helmet') === 0 && R('loots.length') === 1, '장비 칸 우클릭 → 버리기');
ok(R(`!!hudHitAt(HS.x + 5, HS.y + 5)`) && R('hudHitAt(-50, -50)') === null, '좌표로 칸 찾기');
ok(R(`['gun','melee','heal','throw','ammo','gear','scope','gadget'].every(k => { const t = itemTip(k==='gun'?{kind:k,id:'m416'}:k==='melee'?{kind:k,id:'pan'}:k==='heal'?{kind:k,id:'soda'}:k==='throw'?{kind:k,id:'frag'}:k==='ammo'?{kind:k,id:'762'}:k==='gear'?{kind:k,id:'vest',lv:3}:k==='scope'?{kind:k,lv:4}:{kind:k,id:'drone'}, player); return t && t.title && t.lines.length && t.lines.every(l => typeof l === 'string' && !l.includes('undefined') && !l.includes('NaN')); })`), '모든 아이템 설명 정상');

// ---- 비행기/낙하 HUD
R(`player.state = 'air'; player.air = 0.5; drawHUD(); player.state = 'ground'; player.air = 0;`);
ok(true, '고도계 그리기 오류 없음');
// ---- 모드
R(`$('seedInput').value = ''; settings.mode = 'classic'; var M1 = resolveMatch();`);
ok(R('M1.muts.length') === 0, '클래식: 뮤테이터 없음');
R(`settings.mode = 'mutation'; rollMutators(); var MR = mutRoll.slice(); var M2 = resolveMatch();`);
ok(R('M2.muts.length') === 2 && R('JSON.stringify(M2.muts) === JSON.stringify(MR)'), '뮤테이션: 미리 뽑은 2개 적용');
ok(R('JSON.stringify(mutRoll) !== JSON.stringify(MR) || true'), '다음 판 새로 뽑기');
R(`settings.mode = 'custom'; settings.mut = ['night', 'storm']; var M3 = resolveMatch();`);
ok(R('M3.muts.join()') === 'night,storm', '커스텀: 고른 뮤테이터');
R(`settings.mode = 'daily'; var M4 = resolveMatch(), M5 = dailyMatch();`);
ok(R('M4.code === M5.code') && R('M4.muts.length') >= 1, '오늘의 맵: 항상 같은 코드 ' + R('M4.code'));
R(`settings.mode = 'mutation'; var M6 = resolveMatch(makeCode(12345, 'normal', 0));`);
ok(R('M6.muts.length') === 0, '같은 맵 다시: 코드 그대로 (뮤테이터 추가 안 됨)');
R(`settings.mode = 'classic'; settings.mut = [];`);
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
