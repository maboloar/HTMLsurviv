// v6.8.1-a 종합 테스트: 레일건 벽관통·사람/크레인·궤도레이저·폭풍 번개·AI 멈춤해결·창틀·감자·근접타격음·리플레이·랠리
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => {
  for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`);
};

R(`settings.bots = 9; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());
R(`plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.shieldT = 0; e.z = 0; e.inv.helmet = 0; e.inv.vest = 0; if (e !== player) { e.ai = null; e.x = 180 + e.id * 22; e.y = 180; } }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  var spot = { x: WORLD / 2, y: WORLD / 2 };
  for (let i = 0; i < 4000; i++) { const x = rand(700, WORLD - 700), y = rand(700, WORLD - 700); if (coastDist(x, y) > 450 && !inWater(x, y) && !buildingAt(x, y)) { spot = { x, y }; break; } }
  for (const o of queryRect(spot.x - 620, spot.y - 620, spot.x + 620, spot.y + 620)) if (!o.dead && o.type !== 'wall') removeObstacle(o);
  for (const v of vehicles) v.dead = true;
  vehicles.length = 0;
  player.x = spot.x; player.y = spot.y; player.vx = player.vy = 0; player.angle = 0;`);

// 1. 레일건 얇은 벽 관통 + 벽 뒤 적 피해
R(`var thinW = { id: 98101, type: 'wall', shape: 'rect', x: spot.x + 40, y: spot.y - 60, w: 16, h: 120, height: 80, hp: 999, destructible: false, dead: false };
  world.obstacles.push(thinW); gridInsert(thinW);
  var behind = entities.find(e => e !== player && e.alive);
  behind.x = spot.x + 68; behind.y = spot.y; behind.hp = 100;
  player.inv.guns[0] = { id: 'railgun', mag: 4, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.deployT = 0; player.fireCd = 0;
  fireWeapon(player); updateBullets(1 / 60);`);
ok(R(`behind.hp < 100 && behind.hp > 0`) === true, '레일건: 얇은 벽을 뚫고 바로 뒤 적에게 대미지 (' + R('behind.hp.toFixed(1)') + ')');
R(`removeObstacle(thinW);`);

// 2. 사람 캐릭터 & 항구 크레인 그래픽 NaN 없음 (2D / 2.5D)
R(`player.inv.helmet = 3; player.inv.vest = 2; player.inv.pack = 3; player.speedNow = 120;
  var craneO = { kind: 'crane', x: spot.x - 100, y: spot.y - 120, w: 320, h: 260, z: 230 };
  game.view3d = false; drawPawn(player, player, 0); drawOverhead(craneO, player);
  game.view3d = true; P3.T = 0.55; P3.phi = 0.55; drawPawn(player, player, 0); drawOverhead(craneO, player);
  game.view3d = false; P3.T = 0; P3.phi = 0;`);
ok(H.ctxCalls.bad === undefined, '그래픽: 개선된 사람 캐릭터 및 항구 크레인 2D/2.5D NaN 없음');

// 3. 낮은 창문·난간 턱 + 2D 구분 렌더링
ok(R(`WIN.sill === 22 && LEDGE.height === 26`) === true, '창문/난간: 문턱 높이 하향 (WIN.sill=22, LEDGE.height=26)');
R(`var wObs = makeWindow(spot.x + 120, spot.y, WIN.w, 14, { height: 75, wallColor: '#8d7a64' });
  breakWindow(wObs, player); drawWindowObs(wObs, WIN.sill, false); drawRailObs({ x: spot.x + 120, y: spot.y + 40, w: 80, h: 12, color: '#6b7078' }, LEDGE.height);`);
ok(H.ctxCalls.bad === undefined, '창문/난간: 2D 어두운 문턱 렌더링 NaN 없음');

// 4. 감자 모드: 근접=근접만 · 총=총만 · 폭발 감자
R(`MUT.potato = true;
  player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.inv.melee = 'knife'; player.slot = 2;
  var p1 = addObstacle(makePotato(spot.x + 42, spot.y));
  damageObstacle(p1, 999, player, 'melee');`);
ok(R(`player.inv.guns[0].id === 'm416' && player.inv.melee !== 'knife' && !!MELEE[player.inv.melee]`) === true, '감자 모드: 근접으로 부수면 근접무기만 교체 (총기 유지)');
R(`var prevMelee = player.inv.melee; player.slot = 0;
  var p2 = addObstacle(makePotato(spot.x + 70, spot.y));
  damageObstacle(p2, 999, player, 'gun');`);
ok(R(`player.inv.melee === prevMelee && player.inv.guns[0].id !== 'm416'`) === true, '감자 모드: 총으로 부수면 총기만 교체 (근접 유지)');
R(`var pBoom = makePotato(spot.x + 160, spot.y); pBoom.boom = true; addObstacle(pBoom);
  var boomVic = entities.find(e => e !== player && e.alive);
  boomVic.x = spot.x + 175; boomVic.y = spot.y; boomVic.hp = 100;
  damageObstacle(pBoom, 999, player, 'gun');`);
ok(R(`boomVic.hp < 100 && boomVic.hp >= 70`) === true, '감자 모드: 폭발 감자 터지며 약한 대미지');
R(`MUT.potato = false;`);

// 5. 근접무기 × 재질별 타격음 재생 오류 없음
R(`(() => {
  const obsMat = [makeWall(spot.x + 44, spot.y - 10, 20, 40, 'wood'), makeWall(spot.x + 44, spot.y - 10, 20, 40, 'mwall'), makeWall(spot.x + 44, spot.y - 10, 20, 40, 'concrete')];
  for (const mid of ['fists', 'knife', 'bat', 'pan']) {
    player.inv.melee = mid; player.slot = 2;
    for (const o of obsMat) { o.dead = false; gridInsert(o); player.angle = 0; resolveMelee(player); removeObstacle(o); }
  }
})()`);
ok(R('Sfx.errors') === 0, '사운드: 근접무기(맨손/칼/둔기/팬) × 벽 재질(나무/금속/돌) 타격음 오류 0');

// 6. 폭풍 번개: 경고 → 낙뢰 (현 체력 75% 피해 · 지뢰/차량 연쇄 · 지붕 보호)
R(`MUT.storm = true;
  var lVic = entities.find(e => e !== player && e !== behind && e.alive);
  lVic.x = spot.x + 300; lVic.y = spot.y; lVic.hp = 80; lVic.building = null; lVic.stunT = 0;
  var lCar = makeVehicle('jeep', spot.x + 335, spot.y, 0); vehicles.push(lCar);
  var lMine = { type: 'mine', x: spot.x + 320, y: spot.y + 30, owner: null, armT: 0, trig: -1, known: new Set(), rot: 0, t: 0 }; mines.push(lMine); mineDirty();
  var L = spawnStormLightning(spot.x + 300, spot.y);
  for (let i = 0; i < 60; i++) updateStormLightning(1 / 60);`);
ok(R(`Math.abs(lVic.hp - 20) < 0.5 && lCar.hp < VEHICLES.jeep.hp && lMine.trig >= 0`) === true, '폭풍 번개: 노출 시 현 체력 75% 감소 · 차량 피해 · 지뢰 기폭 연쇄');
R(`var safeVic = entities.find(e => e !== player && e !== lVic && e.alive);
  safeVic.x = spot.x - 300; safeVic.y = spot.y; safeVic.hp = 80; safeVic.building = { roofStyle: 'shingle' };
  spawnStormLightning(spot.x - 300, spot.y);
  for (let i = 0; i < 60; i++) updateStormLightning(1 / 60);
  MUT.storm = false;`);
ok(R(`safeVic.hp === 80`) === true, '폭풍 번개: 지붕 있는 건물 안에서는 번개 피해 면제');

// 7. AI 멈춤 수정 (회복 중 회피 이동 & 엄폐 교착 탈출)
R(`var healBot = entities.find(e => e !== player && e.alive);
  healBot.ai = makeAI(); healBot.x = spot.x; healBot.y = spot.y; healBot.hp = 50; healBot.inv.bandage = 2;
  startHeal(healBot, 'bandage');
  var shooter = entities.find(e => e !== player && e !== healBot && e.alive);
  shooter.x = spot.x + 180; shooter.y = spot.y; healBot.ai.target = shooter; healBot.ai.visible = true;
  var mv = aiCombatMove(healBot, shooter, 180, null, 'duel', 1 / 60);`);
ok(R(`!!mv && Math.hypot(mv.x - healBot.x, mv.y - healBot.y) > 20`) === true, 'AI 회복: 개활지에서 치료 중 멈추지 않고 이동 경로 생성');
R(`healBot.heal = null; healBot.slot = 0; healBot.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0 };
  healBot.ai.cov = { x: healBot.x, y: healBot.y, tx: shooter.x, ty: shooter.y, o: { dead: false }, from: shooter, until: game.time + 5 };
  healBot.ai.coverStallT = 1.2; healBot.ai.peek = { out: false, t: game.time + 1 };
  aiCombatMove(healBot, shooter, 220, { id: 'm416', mag: 30, reloadT: 0 }, 'cover', 1 / 60);`);
ok(R(`healBot.ai.stance === 'duel' && healBot.ai.cov === null`) === true, 'AI 교전: 같은 엄폐 위치 교착 시 즉시 교전 전환');

// 8. 궤도 위성 레이저: 발사 전 WASD 카메라 조정 + 발사 후 초점 추적
R(`var fUp = addUplink({ x: 1000, y: 1000 }, [1000, 1000, 40, 20], [1020, 1045], [0, -1]);
  player.x = 1020; player.y = 1045;
  uplinkStart(player, fUp); fUp.phase = 'map'; uplinkPick(fUp, 3000, 3000);
  var cx0 = fUp.cam.x, cy0 = fUp.cam.y;
  keys.KeyD = true; keys.KeyS = true;
  playerControl(0.2); updateUplinks(0.2);
  keys.KeyD = false; keys.KeyS = false;`);
ok(R(`fUp.phase === 'cam' && fUp.cam.x > cx0 && fUp.cam.y > cy0 && player.uplink === fUp`) === true, '궤도 레이저: 발사 전 WASD로 위성 카메라 이동 (연결 유지)');
R(`uplinkFire(fUp, fUp.cam.x + 260, fUp.cam.y - 180); mouse.down = true;
  var bx0 = fUp.cam.x; updateUplinks(0.25); mouse.down = false;`);
ok(R(`fUp.cam.x > bx0`) === true, '궤도 레이저: 발사 후 발사 초점을 따라 카메라 자동 포커스');
R(`uplinkEnd(fUp);`);

// 9. 리플레이: 불러오기 비자동재생 · 개별 삭제 · 동적 Title · 랠리 코스
async function runAsync() {
  R(`recFinish(false); RP_MEM_LAST = REC.data || { v:1, dur:3, meta:{ code:'K1A2B3', playerId:1, playerName:'Tester', playerRank:2, totalPlayers:10, seed:123 }, roster:[[1,'Tester',0,'#4cc9f0','#f6d1a8']], frames:[{t:0,z:[4500,4500,4000,4500,4500,4000,0,0,0],e:[[1,4500,4500,0,0,100,0,2,0,0,'m416',0,30,'',0,0,'fists',0,-1,-1,0,0,0,'',0,'frag']],v:[]}], events:[], initVehs:[] };`);
  const packed = R(`rpPackSync(RP_MEM_LAST)`);
  R(`RP.active = false; RP_MEM_LAST = null; rpEl('replays').classList.add('show');`);
  await R(`importReplayFile({ text: async () => ${JSON.stringify(packed)} })`);
  ok(R(`RP.active === false && !!RP_MEM_LAST`) === true, '리플레이 불러오기: 자동 재생 없이 보관함 목록에 추가');
  await R(`RP_DB.remove('__mem__')`);
  ok(R(`RP_MEM_LAST === null`) === true, '리플레이 개별 삭제: 메모리 fallback 항목까지 깔끔히 삭제');
  R(`rpNoteDismissed = false; rpRefreshLibrary(); var visBefore = !rpEl('rpStorageNote').hidden;
    rpNoteDismissed = true; rpRefreshLibrary(); var visAfter = rpEl('rpStorageNote').hidden;`);
  ok(R(`visBefore && visAfter`) === true, '리플레이 보관함: 데이터 삭제 주의 안내 문구 표시 및 세션 내 닫기 동작');
  R(`var dTitle = ''; if (typeof document !== 'undefined') Object.defineProperty(document, 'title', { set(v) { dTitle = v; }, get() { return dTitle; }, configurable: true });
    RP.active = true; RP.data = { meta: { code: 'Z9Y8X7', playerName: 'Ace', playerRank: 1 } };
    settings.lang = 'ko'; rpUpdateTitle(); var tKo = document.title;
    settings.lang = 'en'; rpUpdateTitle(); var tEn = document.title;
    settings.lang = 'ko'; RP.active = false; rpUpdateTitle();`);
  ok(R(`tKo.includes('리플레이') && tKo.includes('#1 Ace') && tEn.includes('Replay') && tEn.includes('Z9Y8X7') && document.title === 'HTMLsurviv'`) === true, '리플레이 Title: 한/영 언어에 맞춰 HTML title 동적 반영');

  // 랠리 코스: 위쪽 도로 연결부(2580, 6160) 시작 · 구역 이탈 종료 · 재진입 시 기록 유지 & 훈련장 재시작 시 초기화
  R(`settings.bots = 7; settings.mode = 'training'; startTraining();`);
  H.timers.splice(0).forEach(f => f());
  ok(R(`(() => { const g0 = trCourses()[0].gates[0]; return Math.hypot(g0.x - 2580, g0.y - 6160) < 40; })()`) === true, '랠리 코스: 출발선이 위쪽 도로 연결부(2580,6160) 위에 위치');
  R(`var rv = vehicles.find(v => v.type === 'moto' && !v.dead);
    player.x = rv.x; player.y = rv.y; enterVehicle(player, rv);
    var rg = trCourses()[0].gates; rv.x = rg[0].x; rv.y = rg[0].y; trUpdateCourses(0.1);`);
  ok(R(`!!TRAIN.run && TRAIN.run.c.id === 'rally'`) === true, '랠리 코스: 출발선 통과 시 랩 기록 시작');
  R(`rv.x = 3250; rv.y = 6160; trUpdateCourses(0.1);`);
  ok(R(`TRAIN.run === null`) === true, '랠리 코스: 구역 밖으로 나가면 기록 측정 종료');
  R(`for (let i = 0; i < rg.length; i++) { rv.x = rg[i].x; rv.y = rg[i].y; trUpdateCourses(1.2); }
    rv.x = rg[0].x; rv.y = rg[0].y; trUpdateCourses(1.2);
    rv.x = 3250; rv.y = 6160; trUpdateCourses(0.1);
    rv.x = rg[0].x; rv.y = rg[0].y; TRAIN.station = trStationAt(rv.x, rv.y);`);
  ok(R(`TRAIN.bestT.rally > 0 && TRAIN.rallyLast > 0 && !(Store.get('trBest', {}).rally)`) === true, '랠리 코스: 구역 재진입 시 세션 최고/지난 기록 유지(단 LocalStorage 미저장)');
  R(`startTraining();`);
  H.timers.splice(0).forEach(f => f());
  ok(R(`!TRAIN.bestT.rally && TRAIN.rallyLast === null`) === true, '랠리 코스: 훈련장 나갔다 돌아오면 기록 초기화');
}
runAsync().catch(err => { console.error(err); process.exitCode = 1; });
