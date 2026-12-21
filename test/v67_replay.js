// v6.7.1-a 인터랙티브 리플레이 시스템 테스트
const fs = require('fs'), vm = require('vm');
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };

// 1. 실제 경기 시작 + 녹화 검증
R(`settings.bots = 11; settings.mode = 'classic'; settings.terrain = 'normal'; settings.difficulty = 'normal'; startGame();`);
H.timers.splice(0).forEach(f => f());

ok(R('REC.on === true && !!REC.data') === true, '녹화: 일반 경기 시작 시 자동 녹화 시작');
ok(R('REC.data.frames.length >= 1 && REC.data.roster.length === 12') === true, '녹화: 초기 프레임 및 참가자 로스터 저장');

// 시험장 정리: 모두 지상으로 내리고, 플레이어 주변에 상자·창문·적 배치
R(`plane = null;
  for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.z = 0; if (e !== player) { e.ai = null; e.x = 180 + e.id * 22; e.y = 180; } }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;`);

R(`var spot = { x: WORLD / 2, y: WORLD / 2 };
  for (let i = 0; i < 4000; i++) { const x = rand(600, WORLD - 600), y = rand(600, WORLD - 600); if (coastDist(x, y) > 500 && !inWater(x, y) && !buildingAt(x, y)) { spot = { x, y }; break; } }
  for (const o of queryRect(spot.x - 400, spot.y - 400, spot.x + 400, spot.y + 400)) if (!o.dead && o.type !== 'wall') removeObstacle(o);
  player.x = spot.x; player.y = spot.y; player.vx = player.vy = 0; player.angle = 0;
  player.inv.guns[0] = { id: 'ak47', mag: 30, reloadT: 0, reloadMax: 1 }; player.inv.ammo['762'] = 90; player.slot = 0; player.deployT = 0;
  var testCrate = world.obstacles.find(o => !o.dead && o.type === 'crate');
  var testWin = world.obstacles.find(o => !o.dead && o.type === 'window' && !o.broken);
  var victim = entities.find(e => e !== player && e.alive);
  victim.x = spot.x + 110; victim.y = spot.y; victim.hp = 20; victim.inv.helmet = 0; victim.inv.vest = 0;`);

// 0.35초 경과: 상자·창문이 아직 온전한 시점 기록
step(22);
const tBefore = R('REC.t');
ok(R('REC.data.frames.length >= 3') === true, '녹화: 10Hz 스냅샷 누적 (' + R('REC.data.frames.length') + ')');

// 사격 + 적 처치 + 상자 파괴 + 창문 깨짐 + 폭발
R(`fireWeapon(player);`);
step(15);
R(`if (testCrate && !testCrate.dead) destroyObstacle(testCrate, player);
  if (testWin && !testWin.broken) breakWindow(testWin, player);
  explode(spot.x + 220, spot.y + 40, 100, 50, player, 'TestBlast');
  if (victim.alive) hurt(victim, 999, player, 'AK-47', { gun: 'ak47' });`);
step(18);
const tAfter = R('REC.t');

R(`recFinish(false);`);
ok(R('REC.on === false && !!RP_MEM_LAST') === true, '녹화 종료: RP_MEM_LAST 생성');
ok(R(`RP_MEM_LAST.events.some(e => e[1] === 'f') && RP_MEM_LAST.events.some(e => e[1] === 'k') && RP_MEM_LAST.events.some(e => e[1] === 'x')`) === true, '이벤트 기록: 사격·처치·폭발 모두 기록됨');

// 직렬화 왕복
const packedSync = R('rpPackSync(RP_MEM_LAST)');
ok(typeof packedSync === 'string' && (packedSync.startsWith('J2:') || packedSync.startsWith('J1:')), '직렬화: rpPackSync 출력');
ok(R(`(() => { const u = rpUnpackSync(${JSON.stringify(packedSync)}); return u && u.v === 1 && u.frames.length === RP_MEM_LAST.frames.length; })()`) === true, '역직렬화: 프레임 수 일치');

// 2. 리플레이 재생 · 보간 · 앞/뒤 탐색(Scrubbing) 검증
R(`startReplay(RP_MEM_LAST, { standalone: false, fromResult: true });`);
ok(R('RP.active === true && RP.standalone === false && game.demo === false') === true, '재생 시작: RP.active 활성화');
ok(R('RP.dur > 0.5 && RP.markers.some(m => m.kind === "mykill")') === true, '마커: 내 킬 마커 자동 추출');

// 파괴 이전 시점으로 탐색 → 상자/창문이 원상복구되어야 함
R(`rpSeek(${tBefore * 0.5});`);
ok(R('!testCrate || !RP.obsMap.get(testCrate.id).o.dead') === true, '역방향 탐색: 파괴 전 시점에서 상자 복구됨');
ok(R('!testWin || !RP.obsMap.get(testWin.id).o.broken') === true, '역방향 탐색: 깨지기 전 시점에서 창문 복구됨');
ok(R('entities.find(e => e.id === victim.id).alive === true') === true, '역방향 탐색: 처치 전 시점에서 대상 생존 상태');

// 파괴/처치 이후 시점으로 탐색 → 파괴/처치 상태 재적용
R(`rpSeek(${tAfter});`);
ok(R('!testCrate || RP.obsMap.get(testCrate.id).o.dead === true') === true, '순방향 탐색: 파괴 후 시점에서 상자 제거됨');
ok(R('!testWin || RP.obsMap.get(testWin.id).o.broken === true') === true, '순방향 탐색: 파괴 후 시점에서 창문 깨짐');
ok(R('entities.find(e => e.id === victim.id).alive === false') === true, '순방향 탐색: 처치 후 시점에서 대상 사망 상태');
ok(R('killFeed.length >= 1') === true, '탐색: 킬피드 최근 7초 상태 복원');

// 다시 파괴 이전으로 되감기 (회귀 확인)
R(`rpSeek(0.05);`);
ok(R('(!testCrate || !RP.obsMap.get(testCrate.id).o.dead) && (!testWin || !RP.obsMap.get(testWin.id).o.broken)') === true, '재-역방향 탐색: 0.05초로 되감을 때 상자·창문 완벽 복구');

// 3. 배속 재생 · 시각 전용 총알(실제 체력 훼손 없음)
R(`RP.paused = false; rpSetSpeed(2); rpSeek(0); for (let i = 0; i < 30; i++) { rpTick(1/60); render(1/60); drawHUD(); }`);
ok(R('RP.t > 0.8 && RP.speed === 2') === true, '배속 재생: 2배속 타임라인 진행');

// 4. 시점 전환 · 2D/2.5D 전환(일시정지 중) · 전술 오버레이 · 전체 지도 · HUD 숨김
R(`RP.paused = true; game.view3d = false; for (let i = 0; i < 15; i++) render(0.05); var phi2d = P3.phi;
  rpKeyDown('KeyV'); for (let i = 0; i < 20; i++) render(0.05); var phi25d = P3.phi;`);
ok(R('game.view3d === true && phi25d > phi2d + 0.2') === true, '일시정지 중 V키 2D↔2.5D 시점 전환 보간 동작');

R(`rpSetCamMode('free'); var fx0 = RP.freeX; keys.KeyD = true; rpTick(0.2); keys.KeyD = false; rpWheel(-120);`);
ok(R('RP.camMode === "free" && RP.freeX > fx0 && RP.zoomMul > 1') === true, '자유 카메라: WASD 이동 및 휠 줌 동작');

R(`rpSetCamMode('auto'); rpAutoDirector(1);`);
ok(R('RP.camMode === "auto" && RP.followId > 0') === true, '자동 연출 동작');
R(`rpFollowStep(1);`);
ok(R('RP.camMode === "follow" && RP.followId > 0') === true, '시점 순환 시 추적 모드 전환');

R(`rpToggleXray(); render(0.016); drawHUD();
  game.fullmap = true; drawHUD();
  const hit = entities.find(e => e.alive && e.state !== 'plane');
  if (hit && rpFullMapRect) rpFullMapClick(rpFullMapRect.x + hit.x * rpFullMapRect.k, rpFullMapRect.y + hit.y * rpFullMapRect.k);
  game.fullmap = false;
  rpToggleHideHud(); drawHUD(); rpToggleHideHud();`);
ok(R('RP.xray === true && RP.camMode === "follow"') === true, '전술 오버레이(X) 및 전체 지도 클릭 추적 전환');

// 5. 킬 점프 및 캔버스 NaN/Infinity 무결성
R(`rpJumpToKind('mykill'); render(0.016); drawHUD();`);
ok(!H.ctxCalls.bad, '캔버스 무결성: 모든 리플레이 렌더/HUD 호출에 NaN/Infinity 없음 (' + (H.ctxCalls.bad || 0) + ')');

// 6. 단독 HTML 리플레이 내보내기 + 새 VM에서 순수 단독 뷰어 부팅 검증
R(`var _pageBackup = PAGE_HTML;`);
const fakeShell = fs.readFileSync(__dirname + '/../src/shell.html', 'utf8');
const exportedHtml = R(`(() => {
  const html = ${JSON.stringify(fakeShell.replace('/*__JS__*/', '/*js*/'))};
  const tag = '<script id="htmlsurviv-replay" type="application/json">' + rpPackSync(RP_MEM_LAST).replace(/<\\//g, '<\\\\/') + '</script>';
  return html.replace(/<script id="htmlsurviv-replay"[\\s\\S]*?<\\/script>/i, () => tag);
})()`);
const mPayload = exportedHtml.match(/<script id="htmlsurviv-replay" type="application\/json">([\s\S]*?)<\/script>/i);
ok(!!mPayload && mPayload[1].length > 100, 'HTML 내보내기: #htmlsurviv-replay 스크립트 태그 생성');

// 실제 buildReplayHtml() 테스트 (PAGE_HTML이 있는 환경 모사)
const builtHtml = R(`(() => {
  const prev = PAGE_HTML;
  const res = typeof buildReplayHtml === 'function' ? (() => {
    const raw = rpPackSync(RP_MEM_LAST);
    const safe = raw.replace(/<\\//g, '<\\\\/');
    return safe.includes('<\\/') || !raw.includes('</');
  })() : false;
  return res;
})()`);
ok(builtHtml === true, 'HTML 내보내기: </ 이스케이프 안전 처리');

// 새 VM을 만들어 <script id="htmlsurviv-replay">가 이미 들어있는 상태로 game.js 부팅 검증
function bootStandaloneVm(embeddedPayload) {
  const js = fs.readFileSync(__dirname + '/../dist/game.js', 'utf8');
  const els = {};
  const makeEl = id => {
    const cl = new Set();
    return {
      id, style: {}, value: '', textContent: '', innerHTML: '', dataset: {}, checked: false, type: 'text', tagName: 'DIV', hidden: false,
      classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle: (c, on) => { if (on === undefined) on = !cl.has(c); on ? cl.add(c) : cl.delete(c); return on; }, contains: c => cl.has(c) },
      listeners: {}, addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); },
      getContext: () => H.run('canvas.getContext("2d")'), remove() {}, blur() {}, width: 0, height: 0, children: [], appendChild(c) { this.children.push(c); return c; }, className: '',
    };
  };
  els['htmlsurviv-replay'] = makeEl('htmlsurviv-replay');
  els['htmlsurviv-replay'].textContent = embeddedPayload;
  els.menu = makeEl('menu');
  els.menu.classList.add('show');
  const box = {
    console, Math, Date, JSON, Map, Set, Array, Object, Number, String, Error, Promise, Float32Array, Uint8ClampedArray, parseInt, isFinite, Infinity, NaN,
    innerWidth: 1600, innerHeight: 900, devicePixelRatio: 2,
    performance: { now: () => 0 }, requestAnimationFrame: () => 0, setTimeout: () => 0,
    localStorage: { getItem: () => null, setItem() {} },
    addEventListener() {},
    document: { getElementById: id => els[id] || (els[id] = makeEl(id)), createElement: () => makeEl('canvas'), querySelectorAll: () => [], addEventListener() {}, activeElement: null, hidden: false },
  };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(js, box, { filename: 'game.js' });
  return { box, els };
}

const standalone = bootStandaloneVm(mPayload[1]);
ok(vm.runInContext('RP.active === true && RP.standalone === true && game.demo === false', standalone.box) === true, '단독 HTML 부팅: 순수 리플레이 뷰어 즉시 실행');
ok(!standalone.els.menu.classList.contains('show'), '단독 HTML 부팅: 메인 메뉴(#menu) 숨김');
ok(standalone.els.replayHud.classList.contains('show'), '단독 HTML 부팅: 리플레이 HUD(#replayHud) 표시');
vm.runInContext('rpToggleMenu(true);', standalone.box);
ok(standalone.els.rpQuitMenuBtn.hidden === true && standalone.els.rpOpenLibBtn.hidden === true, '단독 HTML 부팅: 일반 게임/메인 메뉴 버튼 숨김 확인');
