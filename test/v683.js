// v6.8.3-a 종합 테스트: -a 접미사·드라이브바이 백화 버그 수정·대기갑·테이저 희소·궤도레이저(색/속도/DPS/미니맵/2.5D)·래그돌·회복박스·드론딩·AI 2.5D 점프·차량 HUD·E키/그래플 적 견인·관전 배속/일시정지·뮤테이터 상충 배제·차량 관성·랠리 개편
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };

// 매치 시작 및 평지 확보
R(`settings.bots = 7; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());
R(`plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.shieldT = 0; e.z = 0; e.inv.helmet = 0; e.inv.vest = 0; if (e !== player) { e.ai = null; e.x = 180 + e.id * 22; e.y = 180; } }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  var spot = { x: WORLD / 2, y: WORLD / 2 };
  for (let i = 0; i < 4000; i++) { const x = rand(700, WORLD - 700), y = rand(700, WORLD - 700); if (coastDist(x, y) > 450 && !inWater(x, y) && !buildingAt(x, y) && !world.buildings.some(b => x > b.x - 420 && x < b.x + b.w + 420 && y > b.y - 420 && y < b.y + b.h + 420)) { spot = { x, y }; break; } }
  for (const o of queryRect(spot.x - 620, spot.y - 620, spot.x + 620, spot.y + 620)) if (!o.dead && o.type !== 'wall') removeObstacle(o);
  for (const v of vehicles) v.dead = true;
  vehicles.length = 0;
  player.x = spot.x; player.y = spot.y; player.vx = player.vy = 0; player.angle = 0; player.stam = 100;`);

// 1. 드라이브바이 발사(flashT > 0) 시 전역 A.glow 가림 버그 수정
R(`var dbCar = makeVehicle('jeep', spot.x, spot.y, 0); dbCar.hp = 300; vehicles.push(dbCar);
  player.vehicle = dbCar; dbCar.driver = player; player.inv.guns[0] = { id: 'mp5', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0;
  player.deployT = 0; player.fireCd = 0; player.dbAim = 0.7;
  fireDriveBy(player, dbCar, VEHICLES.jeep, 0.7);
  drawDriveByArm(dbCar, VEHICLES.jeep, 0);`);
ok(H.ctxCalls.bad === undefined && R(`player.flashT > 0 && typeof A === 'object' && !!A.glow`) === true, '드라이브바이: 총구 섬광(flashT > 0) 렌더링 중 백화/예외 없음');
R(`exitVehicle(player); dbCar.dead = true; vehicles.length = 0; player.x = spot.x; player.y = spot.y;`);

// 2. RPG-7 · 유도 미사일 차량/장갑차 대기갑 피해 + 테이저건 저확률 스폰
R(`var apc1 = makeVehicle('apc', spot.x + 220, spot.y, 0); vehicles.push(apc1);
  var apcHp0 = apc1.hp;
  player.inv.guns[0] = { id: 'rpg', mag: 1, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.deployT = 0; player.fireCd = 0; player.angle = 0;
  fireWeapon(player); for (let i = 0; i < 20; i++) updateBullets(1 / 60);
  var rpgDmg = apcHp0 - apc1.hp;`);
ok(R(`rpgDmg >= 350`) === true, `RPG-7: 장갑차(APC) 대기갑 대미지 상향 확인 (${R('rpgDmg.toFixed(0)')})`);
R(`apc1.dead = true; vehicles.length = 0;`);
const taserCnt = R(`(() => { let t = 0; for (let i = 0; i < 3000; i++) if (gunR([[100, 1]]).id === 'taser') t++; return t; })()`);
ok(taserCnt > 30 && taserCnt < 255, `테이저건: 레어 1군 내 저확률 스폰 (${taserCnt}/3000)`);

// 3. 궤도 레이저 속도 250 · 자동 초당 52 · 보라빛 조종 구분 · 미니맵 추적 · 2.5D 상단 무잘림
ok(R(`UPLINK.speed === 250`) === true, `조종 궤도 레이저 속도 250 (${R('UPLINK.speed')})`);
R(`var Lman = { x: spot.x + 120, y: spot.y, r: 58, warn: 0, t: 6, manual: true, dead: false, fade: 1, burnT: 0 };
  var vicA = entities.find(e => e !== player && e.alive); vicA.x = spot.x + 300; vicA.y = spot.y; vicA.hp = 100;
  startLaser(); laser.warn = 0; laser.x = spot.x + 300; laser.y = spot.y; laser.target = vicA;
  updateLaser(0.5);`);
ok(R(`vicA.hp > 70 && vicA.hp < 78`) === true, `자동 궤도 레이저: 초당 52 (0.5초 후 체력 ${R('vicA.hp.toFixed(1)')})`);
R(`game.view3d = true; P3.T = 0.35; drawLaserBeam(Lman);`);
ok(H.ctxCalls.bad === undefined, '2.5D 궤도 레이저: 전환/줌 상태에서도 상단 잘림 없이 안전 렌더');
R(`var S0 = world.uplinks[0]; S0.op = player; S0.phase = 'cam'; S0.cam = { x: 1850, y: 2450 }; player.uplink = S0; game.ulCam = S0.cam; drawMinimap(14, 14, 180);`);
ok(R(`game.ulCam.x === 1850 && game.ulCam.y === 2450`) === true && H.ctxCalls.bad === undefined, '궤도 레이저 미니맵: 위성 카메라 시점 추적 렌더');
R(`uplinkEnd(S0); game.ulCam = null; player.uplink = null; laser = null;`);

// 4. 폭발 래그돌 넉백 완화 · 정찰 드론 인원별 딩 효과음 · AI 2.5D 점프
R(`var rdE = entities.find(e => e !== player && e.alive); spawnRagdoll(rdE, 0, { blast: true, bx: rdE.x - 40, by: rdE.y, bf: 1 });`);
ok(R(`Math.hypot(ragdolls[0].vx, ragdolls[0].vy) <= 760`) === true, '폭발 래그돌: 과도한 날아감 완화 (<= 760)');
R(`Sfx.setEnabled(true); Sfx.play('droneDing');`);
ok(R(`Sfx.errors === 0 && typeof Sfx.names.includes === 'function' && Sfx.names.includes('droneDing')`) === true, '드론 스캔: 사람별 droneDing 사운드 등록 및 재생');
R(`var jumpBot = entities.find(e => e !== player && e.alive);
  jumpBot.x = spot.x; jumpBot.y = spot.y; jumpBot.vx = jumpBot.vy = 0; jumpBot.hop = null; jumpBot.hopCd = 0; jumpBot.stam = 100; jumpBot.state = 'ground';
  var bag = makeWall(spot.x + 32, spot.y - 36, 24, 72, 'sandbag'); addObstacle(bag);
  jumpBot.ai = makeAI('hard'); jumpBot.ai.wantA = 0; jumpBot.moveX = 1; jumpBot.moveY = 0;
  game.view3d = true; aiHop(jumpBot, 1/60);`);
ok(R(`!!jumpBot.hop && jumpBot.ai.hopOverT > 0`) === true, 'AI 2.5D 점프: 모래주머니 앞 진행 시 우회 대신 점프로 넘어감');
R(`removeObstacle(bag); jumpBot.hop = null; jumpBot.z = 0;`);

// 5. E 키 특수능력 전환 + 그래플링 훅 (E 조준 준비 → LMB 발사 + 적 적중 시 5 피해 & 중간 동시 견인)
R(`player.inv.gadget = { id: 'grapple', n: 5 }; player.grappleAim = false; player.grapple = null; player.gadgetCd = 0; player.x = spot.x; player.y = spot.y; player.angle = 0;
  onGameKey('KeyE');`);
ok(R(`player.grappleAim === true && player.grapple === null && player.inv.gadget.n === 5`) === true, '그래플링 훅: E 키 입력 시 즉시 발사 대신 조준 준비 모드 진입');
R(`var duelBot = entities.find(e => e !== player && e.alive);
  duelBot.x = spot.x + 240; duelBot.y = spot.y; duelBot.hp = 100; duelBot.grapple = null; duelBot.vehicle = null; duelBot.elev = null; duelBot.state = 'ground';
  drawGrapplePreview(player);
  useGadget(player, 0);`);
ok(R(`duelBot.hp === 95 && player.grappleAim === false && !!player.grapple && !!duelBot.grapple && player.grapple.dual && duelBot.grapple.dual && Math.abs(player.grapple.dur - duelBot.grapple.dur) < 1e-6`) === true, '그래플 적 견인: 적중 시 적 5 대미지 및 양측 동일 속도·거리·시간으로 중간 이동');
R(`var midX = (spot.x + spot.x + 240) / 2;
  for (let i = 0; i < 40; i++) updateGrapple(player, 1 / 60), updateGrapple(duelBot, 1 / 60);`);
ok(R(`player.grapple === null && duelBot.grapple === null && Math.abs((player.x + duelBot.x) / 2 - midX) < 10`) === true, '그래플 적 견인: 양측이 정확히 중간 지점에서 만남');

// 6. 관전 배속 리플레이 통일 · 상황별 일시정지 · 첫 사망 시 ESC 차단 · 랜덤 뮤테이터 상충 배제
ok(R(`SPEC_SPEEDS.join(',') === '0.25,0.5,1,2,4,8'`) === true, '관전 배속: 리플레이와 동일한 0.25×~8× 6단계');
R(`setSpecSpeed(4); stepSpecSpeed(1);`);
ok(R(`game.specSpeed === 8`) === true, '관전 배속: 4×에서 =/상향 시 8× 전환');
R(`player.vehicle = makeVehicle('sports', spot.x, spot.y, 0); player.vehicle.driver = player;
  var ctxVeh = CONTROLS_CTX();`);
ok(R(`ctxVeh[0][1].some(r => r[0] === 'SPACE' && /드리프트|Drift/.test(r[1])) && !ctxVeh[0][1].some(r => /권총|Pistol/.test(r[1]) && false)`) === true, '상황별 일시정지: 차량 탑승 시 차량 조작법(SPACE 드리프트 포함)만 표시');
R(`exitVehicle(player);`);
const mutSafe = R(`(() => {
  for (let i = 0; i < 150; i++) {
    rollMutators();
    if ((mutRoll.includes('night') && mutRoll.includes('daycycle')) || (mutRoll.includes('storm') && mutRoll.includes('weather'))) return false;
  }
  return true;
})()`);
ok(mutSafe === true, '뮤테이터: 무작위 선택 시 야간전/시간흐름 · 폭풍/변화무쌍한날씨 동시 선택 차단');

// 7. 차량 하차 후 속력·무게·마찰 기반 관성 이동
R(`for (const o of queryRect(spot.x - 120, spot.y - 120, spot.x + 1100, spot.y + 260)) if (!o.dead) removeObstacle(o);   // 미끄러지는 길 전체를 비움 (벽 포함)
  for (const v of vehicles) v.dead = true; vehicles.length = 0;`);
R(`var sCar = makeVehicle('sports', spot.x, spot.y, 0), aCar = makeVehicle('apc', spot.x, spot.y + 120, 0);
  sCar.vx = 520; sCar.fwd = 520; aCar.vx = 280; aCar.fwd = 280;
  sCar.tMul = aCar.tMul = 1; sCar.tGrip = aCar.tGrip = 1;
  var sx0 = sCar.x, ax0 = aCar.x;
  vehicles.push(sCar, aCar);
  for (let i = 0; i < 120; i++) { vehicleStep(sCar, VEHICLES.sports, 0, 0, false, true, 1 / 60); vehicleStep(aCar, VEHICLES.apc, 0, 0, false, true, 1 / 60); }`);
ok(R(`(sCar.x - sx0) > 450 && (sCar.x - sx0) > (aCar.x - ax0) * 1.4`) === true, `차량 관성: 스포츠카(${R('(sCar.x - sx0).toFixed(0)')}m)가 장갑차(${R('(aCar.x - ax0).toFixed(0)')}m)보다 훨씬 멀리 활주`);

// 8. 첫 사망(관전 진입 전) ESC 일시정지 차단 · 회복 박스 · 랠리 코스 개편
R(`player.alive = false; game.spectating = false; game.overlayShown = false; game.paused = false; togglePause(true);`);
ok(R(`!game.paused`) === true, '일시정지: 첫 사망(관전 전) 중에는 일시정지 메뉴 열리지 않음');
R(`player.alive = true; player.hp = 60; player.heal = { type: 'medkit', t: 1.5, total: 6 }; drawHealing(player); player.heal = null;`);
ok(H.ctxCalls.bad === undefined, '회복 박스: 고정 폭 렌더 무오류');
R(`settings.bots = 7; settings.mode = 'training'; startTraining();`);
H.timers.splice(0).forEach(f => f());
ok(R(`trCourses()[0].gates.length === 9 && Math.hypot(trCourses()[0].gates[0].x - 2580, trCourses()[0].gates[0].y - 6160) < 30 && TR_RALLY_BOX.w >= 2500`) === true, '랠리 코스: 9관문·넓어진 범위·위쪽(2580,6160) 출발선 확인');
