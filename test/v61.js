// v6.1.0 기능 테스트: 하구 · 2.5D 점프 · 충격파(여러 겹·전체·거리 감쇠) · 창문 · 점프 전용 구역 · 탄도 미사일 비율 피해
// · 깊은 바다 익사/침수 · 지뢰밭 길찾기 · G 쿠킹 · 투척 클릭 버퍼 · 결과 화면 · 아이템 양·질
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
const key = code => { for (const f of H.winListeners.keydown) f({ code, target: {}, repeat: false, preventDefault() {} }); };
const keyUp = code => { for (const f of H.winListeners.keyup) f({ code, target: {}, preventDefault() {} }); };

R(`settings.bots = 12; settings.mode = 'classic'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0;
  for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.elev = null; e.jump = null; e.hop = null; e.z = 0; e.heal = null; e.cook = null; e.building = null; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(400, WORLD - 400), y = rand(400, WORLD - 400); if (coastDist(x, y) > 300 && circleFree(x, y, 60, 120, { allowRoad: true }) && !buildingAt(x, y)) return { x, y }; } return null; }
  function seaSpot(lo, hi) { for (let i = 0; i < 20000; i++) { const x = rand(800, WORLD - 800), y = rand(800, WORLD - 800), d = coastDist(x, y); if (d < -lo && d > -hi && !vehicles.some(v => dist(v.x, v.y, x, y) < 300)) return { x, y }; } return null; }
  var LS = landSpot(); park(player, LS.x, LS.y);`);

// ---- 하구: 강이 바다와 이어짐 ----
ok(R('!world.river || !world.river.pts.length || world.river.pts.some(p => coastDist(p.x, p.y) < 0)') === true, '하구: 강이 바다까지 이어짐');
ok(R('!world.river || world.river.segs.every(s => coastDist(s.a.x, s.a.y) > -90 || coastDist(s.b.x, s.b.y) > -90)') === true, '하구: 바다 한가운데 강 조각 없음');

// ---- 점프는 2.5D에서만 ----
R('game.view3d = false; MUT.shock = true;');
ok(R('hopAllowed()') === false, '점프: 2D에서는 불가 (충격파 뮤테이터여도)');
R('game.view3d = true;');
ok(R('hopAllowed()') === true, '점프: 2.5D에서 가능');
R('MUT.shock = false;');

// ---- 충격파 ----
ok(R('shockPower(0) === 1 && shockPower(1500) > shockPower(3500) && shockPower(3500) > 0') === true, '충격파: 멀수록 약해짐');
ok(R('shockDamage(50) > shockDamage(3000) && shockDamage(3000) >= SHOCK.dmgMin - 0.01') === true, '충격파: 가까우면 큰 피해 ' + R('shockDamage(50).toFixed(1) + " / " + shockDamage(3000).toFixed(1)'));
ok(R('(() => { const S = { x: 100, y: 100 }; return shockMaxR(S) >= Math.hypot(WORLD - 100, WORLD - 100); })()') === true, '충격파: 맵 끝까지 휩씀');
R(`MUT.shock = true; shocks.length = 0; game.shockT = 0.01;`);
step(3);
const nRings = R('shocks.length');
ok(nRings === 2 || nRings === 3, '충격파: 한 번에 고리 ' + nRings + '개');
ok(R('shocks.every(s => s.t < 0)') === true, '충격파: 발생 전 경고 시간 (5초)');
ok(R('Math.abs(-Math.max(...shocks.map(s => s.t)) - SHOCK.warn) < 0.2') === true, '충격파: 첫 고리 5초 전 예고');
R('shocks.length = 0; MUT.shock = false; game.shockT = 9999;');

// ---- 창문 ----
ok(R('world.buildings.some(b => b.windows && b.windows.length)') === true, '창문: 건물에 창문 생성 (' + R('world.buildings.reduce((n, b) => n + (b.windows ? b.windows.length : 0), 0)') + '개)');
R(`var WB = world.buildings.find(b => b.windows && b.windows.length); var WO = WB.windows[0];`);
ok(R('!WO.open && !hoppable(WO) && WO.destructible') === true, '창문: 깨지기 전에는 못 넘음');
R('damageObstacle(WO, 999, player);');
ok(R('WO.open && WO.broken && WO.height === WIN.sill && hoppable(WO)') === true, '창문: 깨지면 낮은 창틀 (점프로 넘기)');
ok(R('(() => { const cx = WO.x + WO.w / 2, cy = WO.y + WO.h / 2; return !circleFree(cx, cy, 10, 0, {}) || circleBlocked(cx, cy, 10); })()') === true, '창문: 깨져도 걸어서는 못 지나감');

// ---- 점프 전용 구역 ----
const nl = R('world.ledges.length');
ok(nl <= 4, '점프 구역: 맵당 최대 4곳 (' + nl + ')');
if (nl) {
  ok(R('world.ledges.every(A => A.b.rails && A.b.rails.length && A.b.rails.every(o => hoppable(o)))') === true, '점프 구역: 난간은 점프로 넘을 수 있음');
  ok(R('world.ledges.every(A => inLedge(A.x + A.w / 2, A.y + A.h / 2))') === true, '점프 구역: 안쪽 판정');
  ok(R('loots.some(L => L.ledge)') === true, '점프 구역: 보상 아이템 배치');
}

// ---- 탄도 미사일: 표적 체력 비율 ----
R(`var T1 = entities[1]; park(T1, LS.x + 200, LS.y); T1.hp = 80;`);
ok(R('ballisticDamage({ target: T1, hp0: 80 })') === 72, '탄도 미사일: 야외 90% (' + R('ballisticDamage({ target: T1, hp0: 80 })') + ')');
R(`T1.building = WB; var _bf = T1.building; Object.defineProperty(T1, 'building', { get() { return _bf; }, set() {}, configurable: true });`);
ok(R('ballisticDamage({ target: T1, hp0: 80 })') === 56, '탄도 미사일: 실내 70% (' + R('ballisticDamage({ target: T1, hp0: 80 })') + ')');
R(`delete T1.building; T1.building = null;`);
R(`var T2 = entities[2]; park(T2, LS.x + 240, LS.y + 30); T1.hp = 100; T2.hp = 100; player.x = LS.x - 2000;
  ballistics.length = 0; ballisticImpact({ x: T1.x, y: T1.y, target: T1, hp0: 100, owner: player, tx: T1.x, ty: T1.y });`);
ok(R('Math.abs((100 - T2.hp) - 90) < 1 && Math.abs((100 - T1.hp) - 90) < 1') === true, '탄도 미사일: 주변 사람도 같은 피해 (' + R('(100 - T1.hp).toFixed(0) + " / " + (100 - T2.hp).toFixed(0)') + ')');
R('park(player, LS.x, LS.y); park(T1, 150, 150); park(T2, 170, 150);');

// ---- 깊은 바다: 익사 · 차량 침수 ----
R(`var SD = seaSpot(900, 2500); var SW = entities[3]; park(SW, SD.x, SD.y); SW.inv.helmet = 0;`);
step(120);
ok(R('SW.hp') < 95, '익사: 깊은 바다에서 체력 감소 (' + R('SW.hp.toFixed(1)') + ')');
ok(R('seaDepthK(SD.x, SD.y) > 0') === true, '익사: 깊이 비율 계산');
R(`park(SW, 170, 170); var CV = makeVehicle('jeep', SD.x + 200, SD.y); vehicles.push(CV); var hp0 = CV.hp;`);
R(`CV.surf = 'water'; CV.z = 0; vehicleWater(CV, VEHICLES.jeep, 0.5);`);
ok(R('CV.hp < hp0 - 10') === true, '침수: 깊은 바다의 차량은 빠르게 망가짐 (' + R('(hp0 - CV.hp).toFixed(0)') + ')');

// ---- 지뢰밭: 봇 길찾기 ----
R(`MUT.minefield = true; genMinefields(game.match.seed);`);
const nf = R('world.minefields.length');
ok(nf > 0, '지뢰밭: 생성 (' + nf + ')');
if (nf) {
  R(`var F = world.minefields[0]; var ax = F.x - F.s * (F.h / 2 + 90), ay = F.y + F.c * (F.h / 2 + 90), bx = F.x + F.s * (F.h / 2 + 90), by = F.y - F.c * (F.h / 2 + 90);`);
  ok(R('fieldCell(F.x, F.y)') === true, '지뢰밭: 칸 인식');
  ok(R('!navSegClear(ax, ay, bx, by)') === true, '지뢰밭: 직선으로 가로지르지 않음');
  const crossed = R(`(() => { const p = findPath(ax, ay, bx, by, 9000); if (!p) return -1; let n = 0; for (let i = 1; i < p.length; i++) for (let k = 0; k <= 8; k++) { const t = k / 8; if (fieldCell(p[i - 1].x + (p[i].x - p[i - 1].x) * t, p[i - 1].y + (p[i].y - p[i - 1].y) * t)) n++; } return n; })()`);
  ok(crossed <= 2, '지뢰밭: 길찾기가 지뢰밭을 돌아감 (지뢰 칸 ' + crossed + ')');
}
R(`MUT.minefield = false; world.minefields = []; mines.length = 0; mineDirty(); buildNav();`);

// ---- G 길게 누르면 쿠킹 ----
R(`park(player, LS.x, LS.y); player.inv.frag = 3; player.slot = 0; player.fireCd = 0; player.deployT = 0; grenades.length = 0; game.paused = false; game.overlayShown = false;`);
key('KeyG');
ok(R('!!player.cook && player.cook.quick && player.slot !== 3') === true, 'G: 누르면 바로 쿠킹 (무기 그대로)');
step(60);
ok(R('player.cook && player.cook.t > 0.9') === true, 'G: 누르고 있는 동안 쿠킹 진행');
keyUp('KeyG');
ok(R('!player.cook && grenades.length === 1 && player.inv.frag === 2') === true, 'G: 떼면 던짐');
ok(R('grenades[0].fuse < ORD.frag.fuse - 0.8') === true, 'G: 쿠킹한 만큼 신관 짧아짐');
// 마우스를 누르고 있어도 G 쿠킹이 마우스 떼기로 풀리지 않음
R(`player.fireCd = 0; grenades.length = 0;`); key('KeyG');
H.winListeners.mouseup.forEach(f => f({ button: 0 }));
ok(R('!!player.cook') === true, 'G: 마우스를 떼도 쿠킹 유지');
keyUp('KeyG'); step(30);

// ---- 투척물로 바꾼 직후 클릭 ----
R(`player.fireCd = 0; player.slot = 0; grenades.length = 0; mouse.x = W / 2 + 200; mouse.y = H / 2;`);
key('Digit4');
ok(R('player.slot === 3 && player.deployT > 0') === true, '투척: 바꾸는 중 (꺼내는 시간)');
const cv = H.els['game'];
cv.listeners.mousedown.forEach(f => f({ button: 0, clientX: 1100, clientY: 450 }));
R('mouse.down = true;');
step(40);
ok(R('!!player.cook') === true, '투척: 바꾼 직후 누른 클릭도 쿠킹 시작');
R('mouse.down = false;'); H.winListeners.mouseup.forEach(f => f({ button: 0 })); step(5);
ok(R('grenades.length === 1') === true, '투척: 떼면 던짐');

// ---- 결과 화면: 간단한 스탯, 순위 없음 ----
R(`player.taken = 0; player.invulnT = 0; hurt(player, 25, entities[4], 'test'); game.st.healHp = 12;`);
ok(R('player.taken') >= 24, '결과: 받은 피해 누적 (' + R('player.taken') + ')');
R('showResult();');
ok(H.els['stTaken'].textContent !== '' && String(H.els['stHeal'].textContent) === '12' && !H.els['resRank'], '결과: 받은 피해·회복량 표시, 순위 없음 (' + H.els['stTaken'].textContent + ' / ' + H.els['stHeal'].textContent + ' / ' + !!H.els['resRank'] + ')');
R('showScreen("result", false); game.overlayShown = false;');

// ---- 아이템 양·질 ----
const avg = k => R(`(() => { game.lootK = ${k}; let s = 0, g = 0; for (let i = 0; i < 3000; i++) { const it = rollItem('house'); s += itemRarity(it); if (it.kind === 'gadget') g++; } game.lootK = 0; return { s: s / 3000, g }; })()`);
const lo = avg(-1), mid = avg(0), hi = avg(2);
ok(hi.s > mid.s + 0.15 && mid.s > lo.s, '아이템: 단계가 높을수록 좋은 아이템 (' + lo.s.toFixed(2) + ' < ' + mid.s.toFixed(2) + ' < ' + hi.s.toFixed(2) + ')');
ok(hi.g > mid.g * 2, '아이템: 아주 풍부하면 특수 장비 훨씬 많음 (' + mid.g + ' → ' + hi.g + ')');
R(`settings.mode = 'classic'; settings.difficulty = 'easy';`);
ok(R('matchLootK()') === 1, '아이템: 쉬움 = 풍부');
R(`settings.difficulty = 'hard';`);
ok(R('matchLootK()') === -1, '아이템: 어려움 = 부족');
R(`settings.mode = 'custom'; settings.difficulty = 'hard'; settings.loot = 'lavish';`);
ok(R('matchLootK()') === 2, '아이템: 커스텀은 따로 (봇 어려움 + 아주 풍부)');
R(`settings.mode = 'daily';`);
ok(R('matchLootK()') === 0, '아이템: 오늘의 맵은 모두 같음');
R(`settings.mode = 'classic'; settings.difficulty = 'normal'; settings.loot = 'normal';`);

if (!process.exitCode) console.log('\nALL PASSED');
