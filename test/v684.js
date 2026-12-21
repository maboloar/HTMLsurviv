// v6.8.4-a 종합 테스트: 모듈 분리·ASSETS·파티클풀·엔티티격자·클래식 캐릭터 복귀·밸런스·후반 AI·차량<30% 파손·1366x768 HUD·R2 리플레이 압축/15개·차량 타임어택·무기 TTK·15초 킬캠
const fs = require('fs');
const path = require('path');
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };

// 1. 모듈 분리 & ASSETS 별칭 & 클래식 팔 제거 캐릭터 복귀
ok(fs.existsSync(path.join(__dirname, '..', 'src', '08ba_draw_world.js')) && fs.existsSync(path.join(__dirname, '..', 'src', '08bb_draw_actors.js')), '렌더 모듈 분리: 08ba_draw_world.js · 08bb_draw_actors.js 존재');
ok(R(`ASSETS === A && !!ASSETS.glow`) === true, 'ASSETS 전역 스프라이트 캐시 및 하위 별칭 유지');
const actorSrc = fs.readFileSync(path.join(__dirname, '..', 'src', '08bb_draw_actors.js'), 'utf8');
ok(!/drawSleeve/.test(actorSrc), '캐릭터 그래픽: 도보 팔/소매(drawSleeve) 제거 및 초기 클래식 복귀');

// 경기 초기화
R(`settings.bots = 7; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());
R(`plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.shieldT = 0; e.z = 0; e.inv.helmet = 0; e.inv.vest = 0; if (e !== player) { e.ai = null; e.x = 180 + e.id * 22; e.y = 180; } }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  var spot = { x: WORLD / 2, y: WORLD / 2 };
  for (let i = 0; i < 4000; i++) { const x = rand(700, WORLD - 700), y = rand(700, WORLD - 700); if (coastDist(x, y) > 450 && !inWater(x, y) && !buildingAt(x, y) && !world.buildings.some(b => x > b.x - 500 && x < b.x + b.w + 500 && y > b.y - 500 && y < b.y + b.h + 500) && !queryRect(x - 560, y - 560, x + 560, y + 560).some(o => o.type === 'wall')) { spot = { x, y }; break; } }
  for (const o of queryRect(spot.x - 620, spot.y - 620, spot.x + 620, spot.y + 620)) if (!o.dead && o.type !== 'wall') removeObstacle(o);
  for (const v of vehicles) v.dead = true;
  vehicles.length = 0;
  player.x = spot.x; player.y = spot.y; player.vx = player.vy = 0; player.angle = 0; player.stam = 100;`);

// 2. 파티클 풀링 & 엔티티 공간 격자
R(`PART_POOL.length = 0; particles.length = 0;
  spawnP({ kind: 'chip', x: 10, y: 10, vx: 5, vy: 5, life: 0.05, size: 4, z: 12, vz: 20, color: '#fff' });
  updateParticles(0.1);
  var pooled = PART_POOL.length;
  var p2 = spawnP({ kind: 'smoke', x: 20, y: 20, life: 0.5, size: 6, size2: 12, alpha: 0.3, color: 'dark' });`);
ok(R(`pooled >= 1 && PART_POOL.length === 0 && particles.length === 1 && p2.z === undefined && p2.vz === undefined`) === true, '파티클 풀: 수거 및 이전 필드 잔존 없이 재사용');
R(`var tg = entities.find(e => e !== player && e.alive);
  tg.x = spot.x + 255; tg.y = spot.y; tg.hp = 100; tg.vehicle = null;
  rebuildEntityGrid();
  var qOut = [];
  queryEntities(spot.x, spot.y - 25, spot.x + 280, spot.y + 25, qOut);`);
ok(R(`EGRID.ready && qOut.includes(tg)`) === true, '엔티티 공간 격자: 경계 부근 엔티티 정확 탐색');

// 3. 스턴/그래플 밸런스 & 후반 AI 차량 이탈 + 창문 탈출
ok(R(`GUNS.taser.stun === 1.25`) === true, '테이저건 스턴 시간 1.25초로 조정');
R(`tg.stunT = 0; tg.stunImmT = 0;
  bulletHitEntity({ wid: 'taser', dmg: 18, stun: 1.25, vx: 1, vy: 0, trav: 10, bounces: 0, owner: player }, tg, tg.x, tg.y);`);
ok(R(`tg.stunImmT >= game.time + 5.4`) === true, '테이저건 감전 후 재스턴 면역 5.5초 확인');
R(`player.inv.gadget = { id: 'grapple', n: 5 }; player.gadgetCd = 0; player.grapple = null;
  tg.x = spot.x + 220; tg.y = spot.y; tg.hp = 100; tg.grapple = null;
  useGadget(player, 0);
  finishGrapple(player, false); finishGrapple(tg, false);`);
ok(R(`player.fireCd >= 0.17 && tg.fireCd >= 0.17`) === true, '그래플 적 견인 직후 0.18초 사격 딜레이 부여');

R(`var aiB = entities.find(e => e !== player && e.alive);
  aiB.ai = makeAI('hard');
  var aiCar = makeVehicle('jeep', spot.x, spot.y, 0); aiCar.hp = aiCar.fuel = 100; vehicles.push(aiCar);
  aiB.vehicle = aiCar; aiCar.driver = aiB;
  zone.r = 450; zone.x = spot.x; zone.y = spot.y;
  aiDrive(aiB, 1/60);`);
ok(R(`aiB.vehicle === null`) === true, '후반 AI: 좁은 자기장(r < 550) 내 안전 시 차량에서 능동 하차');
R(`aiCar.dead = true; vehicles.length = 0; zone.r = WORLD * 2;
  var bld = { id: 98401, x: spot.x - 60, y: spot.y - 60, w: 120, h: 120, roofStyle: 'flat' };
  var winO = { id: 98402, type: 'window', shape: 'rect', x: spot.x + 48, y: spot.y - 16, w: 14, h: 32, height: 80, broken: false, dead: false, destructible: true, hp: 40, maxHp: 40 };
  world.obstacles.push(winO); gridInsert(winO);
  aiB.x = spot.x; aiB.y = spot.y; aiB.vx = aiB.vy = 0; aiB.stunT = 0; aiB.inWater = false; aiB.building = bld; aiB.ai.wantA = 0; aiB.ai.stuckN = 1; aiB.ai.winCd = 0; aiB.hop = null; aiB.hopCd = 0; game.view3d = true;
  aiWindowBreak(aiB);
  var brokeWin = !!winO.broken;
  aiB.ai.winCd = 0; aiB.stam = 100;
  var jumpedOut = aiWindowBreak(aiB);
  var hopWas = !!aiB.hop;
  removeObstacle(winO); aiB.building = null; aiB.hop = null; aiB.z = 0;`);
ok(R(`brokeWin && jumpedOut && hopWas`) === true, '후반 AI: 건물 내 갇힘/위급 시 창문 파괴 후 2.5D 점프 탈출');

// 4. 차량 체력 30% 미만 엔진 손상 (속도 저하, 보닛 연기, 계기판 경고)
R(`var dCar = makeVehicle('sports', spot.x, spot.y, 0); dCar.fuel = 1; vehicles.push(dCar);
  player.alive = true; player.state = 'ground'; game.paused = false; game.overlayShown = false; game.drone = null;
  dCar.hp = VEHICLES.sports.hp * 0.25; dCar.driver = player; player.vehicle = dCar; dCar.angle = 0; dCar.vx = 0; dCar.vy = 0; dCar.fwd = 0; dCar.tMul = 1; dCar.tGrip = 1; dCar.terrT = 999; dCar.fxT = 0; particles.length = 0;
  keys.KeyW = true; for (let i = 0; i < 65; i++) updateVehicles(1 / 60);
  keys.KeyW = false;
  drawVehicleDash(player);
  var dDmgd = vehDamaged(dCar);
  exitVehicle(player); dCar.dead = true; vehicles.length = 0;`);
ok(R(`dDmgd && dCar.fwd > 100 && dCar.fwd <= VEHICLES.sports.maxSpeed * (dCar.tMul || 1) * 0.785 && particles.some(p => p.kind === 'smoke')`) === true && H.ctxCalls.bad === undefined, '차량 <30% 엔진 손상: 최고 속도 제한(0.78×), 보닛 연기, 계기판 경고 렌더');

// 5. 1366x768 HUD 클램프 검증
R(`W = 1366; H = 768; game.spectating = true; game.spectate = entities[1]; game.paused = false; game.overlayShown = false; game.fullmap = false;
  player.alive = true; player.heal = { type: 'bandage', t: 1, total: 2.4 };
  drawSpectateControlsHud(); drawHealing(player);
  player.heal = null; game.spectating = false;`);
ok(H.ctxCalls.bad === undefined, '1366×768 해상도: 관전/회복 HUD 클램프 무오류 렌더');

// 6. R2 리플레이 델타+사전 압축 & 15경기 보관함 & 하위 호환
ok(R(`RP_MAX_SAVED === 15`) === true, '리플레이 보관함: 최대 15경기 저장');
R(`recStart();
  for (let i = 0; i < 30; i++) { player.x += 5; recCaptureFrame(i * 0.1); }
  recEventFire(player, 'm416', player.x, player.y, 0.2, 0);
  recFinish(false);
  var rawJ1 = 'J1:' + JSON.stringify(RP_MEM_LAST);
  var rawJ2 = rpPackSync(RP_MEM_LAST);
  var decJ2 = rpUnpackSync(rawJ2);
  var decJ1 = rpUnpackSync(rawJ1);`);
ok(R(`rawJ2.startsWith('J2:') && rawJ2.length < rawJ1.length && decJ2.frames.length === RP_MEM_LAST.frames.length && decJ2.frames[15].e[0][1] === RP_MEM_LAST.frames[15].e[0][1] && decJ2.events[0][3] === 'm416' && decJ1.frames.length === RP_MEM_LAST.frames.length`) === true, `R2 압축: J2(${R('rawJ2.length')}B) < J1(${R('rawJ1.length')}B) 손실 없는 왕복 및 J1 호환`);

// 7. 훈련장 이동 차량/장갑차 파괴 4웨이브 타임어택 + 무기 TTK 리포트
R(`settings.bots = 7; settings.mode = 'training'; startTraining();`);
H.timers.splice(0).forEach(f => f());
R(`trVehChalStart();
  for (let w = 0; w < 4; w++) { const tv = TRAIN.vchal.v; trVehChalUpdate(0.5); damageVehicle(tv, 9999, player); trVehChalUpdate(0.1); }`);
ok(R(`TRAIN.vchal === null && TRAIN.bestT.vchal > 0`) === true, `훈련장 차량 파괴 타임어택: 4웨이브(마지막 APC) 완주 및 최고 기록(${R('TRAIN.bestT.vchal.toFixed(2)')}s) 저장`);
R(`var dm = entities.find(e => e.dummy); dm.state = 'ground'; dm.hp = 100; dm.dummy.engageT = 0;
  player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0;
  game.time += 1; hurt(dm, 40, player, 'M416');
  game.time += 0.35; hurt(dm, 70, player, 'M416');
  drawTrainingHud();`);
ok(R(`!!TRAIN.lastTtk && Math.abs(TRAIN.lastTtk.ttk - 0.35) < 0.02 && TRAIN.lastTtk.wpn === 'M416' && TRAIN.wpnTtk['M416'] < 0.4`) === true && H.ctxCalls.bad === undefined, '훈련장 무기 TTK 리포트: 교전 시간·발수·최고 TTK 집계 및 HUD 표시');

// 8. 15초 킬캠 하이라이트 리플레이
R(`game.training = false; RP_MEM_LAST = decJ2; RP_MEM_LAST.dur = 30; RP_MEM_LAST.events = [[24.5, 'k', 2, RP_MEM_LAST.meta.playerId, 'M416', 5000, 5000, 5, 16]];
  player.alive = false; game.winner = null; showResult();`);
ok(H.els['resDeathClipBtn'] && !H.els['resDeathClipBtn'].hidden, '사망 결과 화면: [사망 직전 15초 보기] 버튼 표시');
R(`startReplay(RP_MEM_LAST, { standalone: false, fromResult: true, startAt: 24.5 - 15, killcam: true });`);
ok(R(`RP.active && Math.abs(RP.t - 9.5) < 0.2`) === true, '킬캠 실행: startAt(사망 15초 전) 시점으로 정확히 탐색 재생');
R(`RP.active = false; player.alive = true; game.winner = player; game.finished = true; showResult();`);
ok(H.els['resDeathClipBtn'] && H.els['resDeathClipBtn'].hidden, '우승 결과 화면: [사망 직전 15초 보기] 버튼 숨김');

// 9. 섬 간 이동 · 연안 우회 · 바다 들락날락(ping-pong) 방지 AI 검증
R(`settings.bots = 7; settings.mode = 'classic'; settings.terrain = 'twin'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());
ok(R(`(() => {
  if (!world.majors || world.majors.length < 2) return false;
  plane = null;
  const a = world.majors[0], b = world.majors[1];
  const rA = landRegionStrict(a.x, a.y), rB = landRegionStrict(b.x, b.y);
  if (!(rA > 0 && rB > 0 && rA !== rB && needSeaCross(a.x, a.y, b.x, b.y))) return false;
  const bot = entities.find(e => e !== player && e.alive);
  bot.state = 'ground'; bot.z = 0; bot.stunT = 0; bot.ai = makeAI('hard');
  bot.x = a.x; bot.y = a.y; bot.vx = bot.vy = 0;
  bot.ai.dest = { x: b.x, y: b.y };
  for (const v of vehicles) v.dead = true;
  vehicles.length = 0;
  const nearBoat = makeVehicle('speedboat', a.x + 220, a.y, 0); nearBoat.fuel = 1; vehicles.push(nearBoat);
  const farBoat = makeVehicle('speedboat', b.x + 80, b.y, 0); farBoat.fuel = 1; vehicles.push(farBoat);
  const pick1 = aiPickBoat(bot, bot.ai.dest);
  nearBoat.dead = true; vehicles.splice(0, 1);
  const pick2 = aiPickBoat(bot, bot.ai.dest);
  return aiWantBoat(bot, bot.ai.dest) && !!pick1 && pick1.v === nearBoat && pick2 === null;
})()`) === true, '섬 AI(twin): 분리된 섬 판별 → 본인 섬의 보트 선택 및 반대편 섬 보트 수영 차단');

ok(R(`(() => {
  plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.z = 0; e.stunT = 0; }
  const bot = entities.find(e => e !== player && e.alive);
  const a = world.majors[0], b = world.majors[1];
  for (const v of vehicles) v.dead = true;
  vehicles.length = 0;
  bot.ai = makeAI('normal');
  bot.x = a.x; bot.y = a.y; bot.vx = bot.vy = 0;
  zone.x = WORLD / 2; zone.y = WORLD / 2; zone.r = WORLD * 2; zone.nr = WORLD * 2;
  bot.ai.dest = { x: b.x, y: b.y };
  bot.ai.seaPlanCd = 0; bot.ai.vehCd = 0;
  let deepEntries = 0, wasDeep = false;
  for (let i = 0; i < 180; i++) {
    update(1 / 60); updateMisc(1 / 60, 1 / 60);
    if (bot.deep && !wasDeep) deepEntries++;
    wasDeep = !!bot.deep;
  }
  return deepEntries === 0 && !bot.deep;
})()`) === true, '섬 AI(단절/보트없음): 비긴급 이동 시 바다 들락날락 없이 목표 취소·육지 유지');

let bayVerified = null;
for (let s = 1; s <= 15 && bayVerified === null; s++) {
  R(`settings.bots = 5; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame(seedToStr(${777 + s * 919}));`);
  H.timers.splice(0).forEach(f => f());
  bayVerified = R(`(() => {
    const a = world.majors[0];
    let p1 = null, p2 = null;
    for (let y = 400; y < WORLD - 400 && !p2; y += 220) {
      for (let x = 400; x < WORLD - 400 && !p2; x += 220) {
        if (coastDist(x, y) > 80 && sameLandRegion(x, y, a.x, a.y)) {
          if (!p1) p1 = { x, y };
          else if (dist(p1.x, p1.y, x, y) > 1400 && seaBetween(p1.x, p1.y, x, y)) p2 = { x, y };
        }
      }
    }
    if (!p1 || !p2) return null;
    const F = landField(p2.x, p2.y);
    const wp = landNext(F, p1.x, p1.y, 5);
    return !!F && !!wp && landRegionNear(wp.x, wp.y, 1) > 0;
  })()`);
}
ok(bayVerified === true, '연안 우회(landField): 같은 육지 내 만/해협 건너편 목표를 육지/도로/다리 경로로 안내');
