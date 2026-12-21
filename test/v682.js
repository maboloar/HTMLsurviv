// v6.8.2-a 종합 테스트: 버전명 정리 · 미사일 캐릭터 락온 경고 · 시간/날씨 분리 · 2.5D 사물/나무 그래픽 · 상황별 일시정지 · 차량 체력바 자동 숨김 · 30분 경과 경고
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };

// 매치 시작 및 테스트 환경 확보
R(`settings.bots = 7; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());
R(`plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.shieldT = 0; e.z = 0; }
  player.x = WORLD / 2; player.y = WORLD / 2; player.vx = player.vy = 0; game.demo = false;`);

// 2. 미사일 추적 경고: 상단 warnPanel 미사용 + 캐릭터 위 락온 그래픽 렌더
R(`missiles.length = 0;
  missiles.push({ x: player.x + 260, y: player.y - 40, vx: -400, vy: 40, spd: 420, target: player, owner: entities[1], lost: false });`);
ok(R(`(() => {
  hud.warnY = 0;
  for (const v3 of [false, true]) {
    game.view3d = v3; P3.T = v3 ? 1 : 0;
    drawMissileWarning(player);
  }
  return hud.warnY === 0;
})()`) === true, '미사일 경고: 상단 경고창 미사용(warnY=0) 및 2D/2.5D 캐릭터 조준선 렌더 무오류');
R(`missiles.length = 0;`);

// 3. 시간 흐름(daycycle) · 변화무쌍한 날씨(weather) 뮤테이터 분리 & 순서/비트마스크 호환
ok(R(`(() => {
  const ids = MUTATORS.slice(0, 4).map(m => m.id);
  return ids[0] === 'night' && ids[1] === 'daycycle' && ids[2] === 'storm' && ids[3] === 'weather';
})()`) === true, '뮤테이터 순서: night → daycycle → storm → weather');
ok(R(`MUT_IDS.indexOf('potato') === 10 && MUT_IDS.indexOf('weather') === 11 && MUT_IDS.indexOf('daycycle') === 12`) === true, 'MUT_IDS 비트마스크 호환 유지 (potato=10, weather=11, daycycle=12)');
ok(R(`(() => {
  const m = mutMask(['night', 'daycycle', 'weather', 'potato']);
  const back = maskMuts(parseCode(makeCode(12345, 'normal', m)).mask);
  return back.includes('daycycle') && back.includes('weather') && back.includes('potato') && back.includes('night');
})()`) === true, '맵 코드 인코딩/디코딩: daycycle · weather 왕복 복원');
ok(R(`(() => {
  MUT.night = false; MUT.daycycle = true; MUT.weather = false; world.seed = 4242;
  const wn = weatherState(125, 4242);
  game.time = 125;
  const darkOk = wn.darkness > 0.22 && isWeatherDark() === true && wn.rain === 0 && wn.fog === 0;
  MUT.daycycle = false; MUT.weather = true;
  let maxRain = 0, maxFog = 0, minVis = 1;
  for (let t = 0; t <= 240; t += 10) {
    game.time = t;
    const ww = weatherState(t, 4242);
    if (ww.darkness !== 0 || isWeatherDark()) return false;
    maxRain = Math.max(maxRain, ww.rain); maxFog = Math.max(maxFog, ww.fog); minVis = Math.min(minVis, weatherVisionScale());
  }
  MUT.weather = false; game.time = 0;
  return darkOk && maxRain > 0.3 && maxFog > 0.3 && minVis < 0.95;
})()`) === true, '효과 분리: daycycle=어둠/시간대만 · weather=비/안개만 독립 동작');

// 4. 2.5D 사물 · 점프 가능 오브젝트 · 나무 디자인 렌더 무오류
ok(R(`(() => {
  game.view3d = true; P3.T = 1; game.paused = false;
  for (const k of ['oak', 'pine', 'snowpine', 'palm']) if (!makeTreeSprite(0, k)) return false;
  const samples = [
    { id: 1, type: 'wall', style: 'sandbag', shape: 'rect', x: 100, y: 100, w: 72, h: 16, height: 22, hp: 50, maxHp: 50 },
    { id: 2, type: 'crate', shape: 'rect', x: 100, y: 140, w: 46, h: 46, height: 34, mil: false, hp: 40, maxHp: 60 },
    { id: 3, type: 'crate', shape: 'rect', x: 160, y: 140, w: 46, h: 46, height: 38, mil: true, hp: 60, maxHp: 60 },
    { id: 4, type: 'barrel', shape: 'circle', x: 240, y: 160, r: 18, height: 36, hp: 30, maxHp: 50 },
    { id: 5, type: 'rock', shape: 'circle', x: 300, y: 160, r: 28, height: 48, shade: 0, tint: 'snow', verts: [-24,-10, 0,-26, 25,-12, 22,18, -16,22] },
    { id: 6, type: 'hay', shape: 'circle', x: 360, y: 160, r: 24, height: 30, rot: 0.4, hp: 40, maxHp: 40 },
    { id: 7, type: 'dumpster', shape: 'rect', x: 410, y: 140, w: 68, h: 36, height: 40, color: '#2e6b4a' },
    { id: 8, type: 'pump', shape: 'rect', x: 490, y: 140, w: 28, h: 28, height: 48, hp: 40, maxHp: 60 },
    { id: 9, type: 'logs', shape: 'rect', x: 540, y: 140, w: 64, h: 24, horiz: true, height: 26, hp: 50, maxHp: 50 },
    { id: 10, type: 'logs', shape: 'rect', x: 620, y: 140, w: 26, h: 64, horiz: false, height: 26, hp: 50, maxHp: 50 },
    { id: 11, type: 'cblock', shape: 'rect', x: 660, y: 140, w: 60, h: 20, horiz: true, height: 28, color: '#8c949c' },
    { id: 12, type: 'barricade', shape: 'rect', x: 730, y: 140, w: 64, h: 16, height: 32, hp: 50, maxHp: 120, expire: 99 },
    { id: 13, type: 'window', shape: 'rect', x: 810, y: 140, w: 64, h: 16, height: 22, color: '#b5a38d', broken: true, hp: 0, maxHp: 12 },
    { id: 14, type: 'window', shape: 'rect', x: 880, y: 140, w: 64, h: 16, height: 70, color: '#b5a38d', broken: false, hp: 10, maxHp: 12 },
    { id: 15, type: 'rail', shape: 'rect', x: 960, y: 140, w: 80, h: 12, height: 26, color: '#7a838e' },
    { id: 16, type: 'tree', shape: 'circle', x: 1080, y: 160, r: 15, canopy: 72, kind: 'oak', variant: 0, rot: 0.2, height: 70 },
    { id: 17, type: 'tree', shape: 'circle', x: 1160, y: 160, r: 14, canopy: 60, kind: 'snowpine', variant: 1, rot: 0.5, height: 70 },
    { id: 18, type: 'tree', shape: 'circle', x: 1240, y: 160, r: 14, canopy: 54, kind: 'palm', variant: 0, rot: 0.8, height: 70 },
  ];
  for (const s of samples) drawObstacle(s, false, s.y);
  for (const fk of ['counter', 'locker', 'fridge', 'shelf', 'hay', 'bench', 'stove']) {
    drawObstacle({ id: 20, type: 'furn', kind: fk, shape: 'rect', x: 120, y: 240, w: 48, h: 24, height: 28, hp: 50, maxHp: 50 }, false, 240);
  }
  return true;
})()`) === true, '2.5D 그래픽: 점프 사물·장애물·가구·나무(줄기/수관) 전체 무오류 렌더');

// 5. 일시정지 메뉴 상황별 표시 (플레이 / 훈련장 / 관전) & 설명 간결화
ok(R(`(() => {
  game.spectating = false; game.training = false;
  refreshPauseInfo();
  const playHtml = $('ctlPause').innerHTML;
  const playOk = !$('pKillsBox').hidden && !$('autoLootWrap').hidden && $('pResultsBtn').hidden && playHtml.includes('RMB') && !playHtml.includes('관전 조작');
  game.training = true;
  refreshPauseInfo();
  const trOk = $('pAliveBox').hidden && $('pCopy').hidden && $('ctlPause').innerHTML.includes('<b>J</b>');
  game.training = false; game.spectating = true;
  refreshPauseInfo();
  const specHtml = $('ctlPause').innerHTML;
  const specOk = $('pKillsBox').hidden && $('autoLootWrap').hidden && !$('pResultsBtn').hidden && $('cheatPause').hidden && specHtml.includes('SHIFT') && !specHtml.includes('RMB 홀드');
  game.spectating = false;
  return playOk && trOk && specOk;
})()`) === true, '일시정지 메뉴: 플레이·훈련장·관전 상황별 항목/조작법 전환');

// 6. 차량 내구도 바 자동 숨김 (피해 후 3.5초 표시 → 시간 경과 후 숨김 → 재피격 시 다시 표시)
ok(R(`(() => {
  const v = makeVehicle('jeep', player.x + 120, player.y, 0);
  vehicles.push(v);
  damageVehicle(v, 35, player);
  const shownAfterHit = v.hpShowT > 3.0 && v.hp < VEHICLES.jeep.hp;
  for (let i = 0; i < 40; i++) updateVehicles(0.1);
  const hiddenLater = v.hpShowT === 0 && v.hp < VEHICLES.jeep.hp;
  damageVehicle(v, 10, player);
  const shownAgain = v.hpShowT > 3.0;
  return shownAfterHit && hiddenLater && shownAgain;
})()`) === true, '차량 내구도 바: 피해 직후 표시 → 경과 후 자동 숨김 → 재피격 시 재표시');

// 7. 플레이 시간 30분 경과 시 적색 스타일(.over30) & 큰 알림음(playtimeWarn)
ok(R(`(() => {
  const el = $('playTime');
  el.classList.remove('show', 'over30');
  playNext = 15; playShown = false;
  tickPlayTime(PLAY_T0 + 16 * 60000);
  const at16 = el.classList.contains('show') && !el.classList.contains('over30');
  tickPlayTime(PLAY_T0 + 31 * 60000);
  const at31 = el.classList.contains('show') && el.classList.contains('over30');
  const sfxOk = typeof Sfx.play === 'function';
  Sfx.play('playtimeWarn');
  return at16 && at31 && sfxOk;
})()`) === true, '플레이 시간 안내: 30분 미만 기본색 · 30분 이상 적색(.over30) 및 playtimeWarn 출력');
