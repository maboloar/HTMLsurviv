// v6.8.0-a 전술 기믹 · 무기 · 동적 날씨 · 리플레이 UI/보관함 종합 테스트
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`);
};

// 매치 시작 및 평지 테스트 영역 확보
R(`settings.bots = 7; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());
R(`plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.shieldT = 0; e.z = 0; if (e !== player) { e.ai = null; e.x = 180 + e.id * 22; e.y = 180; } }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  var spot = { x: WORLD / 2, y: WORLD / 2 };
  for (let i = 0; i < 4000; i++) { const x = rand(600, WORLD - 600), y = rand(600, WORLD - 600); if (coastDist(x, y) > 450 && !inWater(x, y) && !buildingAt(x, y) && !world.buildings.some(b => x > b.x - 420 && x < b.x + b.w + 420 && y > b.y - 420 && y < b.y + b.h + 420) && !queryRect(x - 560, y - 560, x + 560, y + 560).some(o => o.type === 'wall')) { spot = { x, y }; break; } }
  for (const o of queryRect(spot.x - 620, spot.y - 620, spot.x + 620, spot.y + 620)) if (!o.dead && o.type !== 'wall') removeObstacle(o);
  for (const v of vehicles) { v.dead = true; }
  vehicles.length = 0;
  player.x = spot.x; player.y = spot.y; player.vx = player.vy = 0; player.angle = 0; player.stam = 100;`);

// 1. 전술 퀵 휠 (투척물+회복만, 스코프 제외, 0.55× 최대 1.2s 슬로우)
R(`player.inv.frag = 2; player.inv.molotov = 1; player.inv.bandage = 3; player.inv.scopes = [1, 4];`);
ok(R(`(() => {
  const items = wheelCollectItems(player);
  return items.length === 3 && items.some(i => i.id === 'frag') && items.some(i => i.id === 'molotov') && items.some(i => i.id === 'bandage') && !items.some(i => i.kind === 'scope');
})()`) === true, '퀵 휠: 보유 투척물+회복만 수집하고 스코프는 제외');
ok(R(`WHEEL_SLOW === 0.55 && WHEEL_SLOW_MAX === 1.2`) === true, '퀵 휠: 슬로우 0.55x · 최대 1.2s 상수 일치');
ok(R(`(() => {
  openWheel(W / 2, H / 2);
  const s1 = tickWheel(0.5);
  const s2 = tickWheel(0.8);
  const okDraw = (drawQuickWheel(), true);
  mouse.x = WHEEL.cx + 2; mouse.y = WHEEL.cy - 90;
  const committed = closeWheel(true);
  return s1 === 0.55 && s2 === 1 && !WHEEL.open && okDraw && committed;
})()`) === true, '퀵 휠: 1.2s 초과 시 정상 배속 복귀 및 항목 선택 확정');

// 2. 아드레날린 주입기 (3회 · 2.5초 · 실시간 스태미나 소모 · 0이면 시작 불가/중단)
ok(R(`GADGETS.adrenaline.charges === 3 && ADREN.dur === 2.5`) === true, '아드레날린: 기본 3회 · 지속 2.5초');
R(`player.inv.gadget = { id: 'adrenaline', n: 3 }; player.stam = 0; player.adrenT = 0;`);
ok(R(`!activateAdrenaline(player) && player.adrenT === 0`) === true, '아드레날린: 스태미나 0일 때 시작 불가');
R(`player.stam = 100;`);
ok(R(`activateAdrenaline(player) && player.adrenT === 2.5`) === true, '아드레날린: 스태미나 충분할 때 정상 발동');
ok(R(`(() => {
  const scale = tickAdrenalinePlayer(0.4);
  return scale < 1 && player.stam < 100 && player.adrenT < 2.5;
})()`) === true, '아드레날린: 가동 중 실시간 스태미나 소모 및 집중 배율 적용');
ok(R(`(() => {
  player.stam = 5;
  tickAdrenalinePlayer(0.5);
  return player.adrenT === 0 && player.stam === 0;
})()`) === true, '아드레날린: 스태미나 고갈 시 조기 중단');
ok(R(`(() => {
  const bot = entities.find(e => e !== player && e.alive);
  bot.stam = 80; bot.adrenT = 0;
  activateAdrenaline(bot);
  tickAdrenalineEntity(bot, 0.5);
  return bot.adrenT < 2.5 && bot.stam < 80;
})()`) === true, '아드레날린: 봇 전용 tickAdrenalineEntity 정상 동작');

// 3. 그래플링 훅 (5회 · 장애물/차량 후킹 · 허공 실패/환불 · 중도 해제)
ok(R(`GADGETS.grapple.charges === 5 && GRAPPLE.range === 540`) === true, '그래플링 훅: 기본 5회 · 사거리 540');
R(`player.inv.gadget = { id: 'grapple', n: 5 }; player.gadgetCd = 0; player.angle = 0; player.grapple = null; player.x = spot.x; player.y = spot.y;`);
ok(R(`!useGadget(player) && player.inv.gadget.n === 5`) === true, '그래플링 훅: 허공 발사 시 실패 및 충전량 차감 안 됨');
R(`var gWall = { id: 99001, type: 'wall', shape: 'rect', x: spot.x + 210, y: spot.y - 30, w: 40, h: 60, height: 64, hp: 500, destructible: false, dead: false };
  world.obstacles.push(gWall); gridInsert(gWall); player.gadgetCd = 0; player.angle = 0; player.grapple = null;`);
ok(R(`useGadget(player) && !!player.grapple && player.inv.gadget.n === 4`) === true, '그래플링 훅: 장애물 명중 시 이동 시작 및 충전 1 소모');
step(4);
ok(R(`cancelGrapple(player) && player.grapple === null`) === true, '그래플링 훅: 비행 중 중도 해제');
R(`removeObstacle(gWall);`);

// 4. 화염병 & 원격 점착 C4 (화염 지속 + 연막 진화 · 차량 부착 추적 · 최대 3개 · B 기폭 · 사격 파괴)
R(`spawnFireZone(spot.x + 120, spot.y, player);`);
ok(R(`fireZones.length === 1`) === true, '화염병: 화염 지대 생성');
R(`var burnVic = entities.find(e => e !== player && e.alive);
  burnVic.x = spot.x + 120; burnVic.y = spot.y; burnVic.hp = 100; burnVic.z = 0;`);
step(20);
ok(R(`burnVic.hp < 100 && burnVic.burnT > game.time`) === true, '화염병: 범위 내 대상 지속 화상 대미지');
R(`spawnSmoke(spot.x + 120, spot.y);`);
for (let i = 0; i < 6; i++) step(30);
ok(R(`fireZones.length === 0`) === true, '화염병: 연막탄 접촉 시 화염 빠르게 진화');
R(`smokes.length = 0;`);

R(`var car = makeVehicle('jeep', spot.x + 260, spot.y, 0); car.hp = 400; car.fuel = 1;
  vehicles.push(car);
  for (let i = 0; i < 4; i++) stickC4({ x: car.x + 10, y: car.y, owner: player }, car, null);`);
ok(R(`countOwnC4(player) === 3`) === true, 'C4: 소유자당 최대 3개 제한');
R(`car.x += 55; car.y -= 20; updateC4s(0.05);`);
ok(R(`Math.abs(c4s[0].x - (car.x + 10)) < 2 && Math.abs(c4s[0].y - (car.y)) < 2`) === true, 'C4: 부착 차량 이동 시 함께 추적');
ok(R(`detonateC4(player) === 3`) === true, 'C4: B 키 원격 기폭 트리거');
step(25);
ok(R(`c4s.length === 0 && car.hp < 400`) === true, 'C4: 원격 기폭 완료 및 차량 피해');

// 5. 차량 드라이브바이 사격 (7종 허용 / 4종 제외 · 권총/SMG 한정 · 2D/2.5D 그래픽)
ok(R(`['moto','jeep','sports','buggy','jetski','speedboat','hover'].every(t => canDriveByVeh({ type: t, dead: false }))`) === true, '드라이브바이: 비무장 7종 차량 허용');
ok(R(`['apc','mgtruck','misl','gunboat'].every(t => !canDriveByVeh({ type: t, dead: false }))`) === true, '드라이브바이: 무장 차량 4종 제외');
R(`player.alive = true; player.hp = 100; car.dead = false; car.hp = 400; car.driver = player; player.vehicle = car; player.state = 'ground'; player.stunT = 0;
  player.inv.guns[0] = { id: 'ak47', mag: 30, reloadT: 0, reloadMax: 1 };
  player.inv.guns[1] = { id: 'mp5', mag: 30, reloadT: 0, reloadMax: 1 };
  player.slot = 0;`);
ok(R(`driveByGun(player) === null`) === true, '드라이브바이: AR 장착 시 불가');
R(`equip(player, 1); player.deployT = 0; player.fireCd = 0;`);
ok(R(`!!driveByGun(player) && fireDriveBy(player, car, VEHICLES.jeep, Math.PI / 2) && bullets.some(b => b.owner === player && b.wid === 'mp5')`) === true, '드라이브바이: SMG 장착 시 창밖 사격 가능');
ok(R(`(() => {
  player.dbAim = 0.6;
  const keep3d = game.view3d;
  game.view3d = false; drawDriveByArm(car, VEHICLES.jeep, 0);
  game.view3d = true; drawDriveByArm(car, VEHICLES.jeep, 0);
  game.view3d = keep3d;
  return true;
})()`) === true && H.ctxCalls.bad === undefined, '드라이브바이: 2D 및 2.5D 창밖 팔+총 렌더링 NaN 없음');

// 6. GTA식 차량 탈취 (F 키 · 양옆만 가능 · 보트 제외 · 느리면 성공/빠르면 피해+튕겨남)
R(`player.vehicle = null; car.driver = null;
  var botDrv = entities.find(e => e !== player && e.alive);
  botDrv.vehicle = car; car.driver = botDrv; botDrv.x = car.x; botDrv.y = car.y;
  car.vx = 0; car.vy = 0; car.angle = 0;`);
R(`player.x = car.x + VEHICLES.jeep.len * 0.8; player.y = car.y;`);
ok(R(`hijackCheck(player, car) === null`) === true, '차량 탈취: 정면 위치에서는 불가');
R(`player.x = car.x; player.y = car.y + VEHICLES.jeep.wid * 0.5 + 16; car.vx = 280;`);
ok(R(`(() => {
  const hpBefore = player.hp;
  player.hijackCd = 0;
  const hit = tryHijack(player);
  return hit && player.hp < hpBefore && !player.vehicle && car.driver === botDrv && player.stunT > game.time;
})()`) === true, '차량 탈취: 고속 차량 시도 시 튕겨나며 피해 및 기절');
R(`car.vx = 40; player.x = car.x; player.y = car.y + VEHICLES.jeep.wid * 0.5 + 16; player.stunT = 0; player.hijackCd = 0;`);
ok(R(`tryHijack(player) && player.vehicle === car && car.driver === player && botDrv.vehicle === null && botDrv.stunT > game.time`) === true, '차량 탈취: 저속 차량 옆에서 F 키 성공 (운전자 기절 하차)');
ok(R(`(() => {
  const boat = { type: 'jetski', x: spot.x, y: spot.y, vx: 0, vy: 0, angle: 0, dead: false, driver: botDrv, z: 0 };
  player.vehicle = null;
  return hijackCheck(player, boat) === null;
})()`) === true, '차량 탈취: 보트류는 탈취 대상 제외');

// 7. RPG-7 · 레일건 · 테이저건 · 카타나 패링 (전진 베기 없음)
ok(R(`!!GUNS.rpg && GUNS.rpg.rocket && !!GUNS.railgun && GUNS.railgun.pierce && !!GUNS.taser && GUNS.taser.noDual && !canDual('taser')`) === true, '신규 화기: RPG-7 · 레일건 · 테이저건(쌍수 불가) 등록');
ok(R(`!!MELEE.katana && MELEE.katana.parry && !('katanaDash' in player) && !('dashSlash' in MELEE.katana)`) === true, '카타나: 패링 지원 · 전진 베기 미도입 확인');
R(`player.vehicle = null; car.dead = true; player.x = spot.x; player.y = spot.y; player.inv.melee = 'katana'; player.slot = 2; player.angle = 0; player.fireCd = 0; player.parryT = game.time + 0.22;
  bullets = [{ x: player.x + 28, y: player.y, vx: -1, vy: 0, spd: 900, dmg: 35, owner: botDrv, wid: 'ak47', range: 900, trav: 10, md: 0, bounces: 0, color: '#fff' }];
  updateBullets(0.02);`);
ok(R(`bullets[0] && bullets[0].owner === player && bullets[0].bounces >= 1 && bullets[0].vx > 0`) === true, '카타나: 정면 사격 패링으로 적 탄환 반사');

R(`var tTarget = entities.find(e => e !== player && e !== botDrv && e.alive);
  tTarget.x = player.x + 80; tTarget.y = player.y; tTarget.hp = 100; tTarget.inv.helmet = 0; tTarget.inv.vest = 0; tTarget.stunImmT = 0; tTarget.stunT = 0;
  bulletHitEntity({ x: tTarget.x, y: tTarget.y, vx: 1, vy: 0, spd: 800, dmg: 18, owner: player, wid: 'taser', stun: 1.5, high: false }, tTarget, {});`);
ok(R(`tTarget.stunT > game.time && tTarget.stunImmT > game.time`) === true, '테이저건: 명중 시 기절 및 재기절 면역 부여');

// 8. 시간 흐름 & 변화무쌍한 날씨 뮤테이터 (분리)
ok(R(`MUT_IDS.indexOf('potato') === 10 && MUT_IDS.indexOf('weather') === 11 && MUT_IDS.indexOf('daycycle') === 12`) === true, '뮤테이터: potato(10)·weather(11)·daycycle(12) 비트 호환 유지');
R(`MUT.daycycle = true; MUT.weather = true; world.seed = 4242;`);
ok(R(`(() => {
  const wDay = weatherState(15, 4242), wNight = weatherState(125, 4242);
  return wDay.phaseName !== wNight.phaseName && wNight.darkness > wDay.darkness && weatherVisionScale() <= 1;
})()`) === true, '시간 흐름·날씨: 시간 경과에 따른 낮/밤 전환 및 결정론적 시야 배율');
R(`MUT.daycycle = false; MUT.weather = false;`);

// 9. 리플레이 UI · 조작 · 보관함 전체 삭제 검증
R(`recFinish(false); startReplay(RP_MEM_LAST, { standalone: false, fromResult: true });`);
ok(R(`(() => {
  rpApplyIconSlots();
  return rpEl('rpMenuBtn').innerHTML.includes('M4 6.5h16') && rpEl('rpMenuBtn').dataset.tip.length > 0;
})()`) === true, '리플레이 UI: 메뉴 아이콘(햄버거 3선) 변경 및 data-tip 툴팁 설정');
ok(R(`(() => {
  rpSetSpeed(1);
  const up = rpKeyDown('Equal');
  const spUp = RP.speed;
  const dn = rpKeyDown('Minus');
  const dn2 = rpKeyDown('Minus');
  const qIgnored = !rpKeyDown('KeyE');
  return up && spUp === 2 && dn && dn2 && RP.speed === 0.5 && qIgnored;
})()`) === true, '리플레이 배속: - / = 키로 배속 변경 (Q/E는 자유이동/미사용)');
ok(R(`(() => {
  RP.rosterOpen = false;
  drawReplayControlsHud();
  drawHUD();
  return true;
})()`) === true && H.ctxCalls.bad === undefined, '리플레이 HUD: 좌측 조작 안내 & 하단 코너 정렬 NaN 없이 렌더링');
ok(R(`(() => {
  rpClearArm(false);
  rpClearArm(true);
  const armed = rpEl('rpClearAllBtn').classList.contains('armed') && rpEl('rpClearWarn').textContent.length > 0;
  rpClearArm(false);
  return armed && typeof RP_DB.clearAll === 'function';
})()`) === true, '리플레이 보관함: 전체 삭제 2단계 경고 및 clearAll 지원');

// 10. 기각된 항목 부재 확인
ok(R(`!GUNS.gravity && !GUNS.emp && !THROWS.emp && !VEHICLES.heli && !VEHICLES.chopper`) === true, '기각 항목: 중력건 · EMP · 전투헬기 미도입 확인');

// v7.0.1: 관전 배속은 다음 판에 이어지지 않음
R(`game.specSpeed = 4; startGame();`); H.timers.splice(0).forEach(f => f());
ok(R('game.specSpeed') === 1, '관전 배속은 새 판에서 1×로 돌아감 (v7.0.1)');
