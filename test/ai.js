// 봇 전술 AI 테스트: 기억·소리·체력 추정, 교전 자세, 사격선(벽 사격 버그), 엄폐·엿보기, 매복, 차량 도주·돌진, 숨은 적 옆 폭발물, 끝판, 감정 표현, 난이도
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(/\b(const|let) /.test(c) && !/^\s*\(/.test(c) ? `{${c}}` : c);
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) R(`update(${dt}); updateMisc(${dt},${dt}); flowUpdate(${dt}); updateHud(${dt});`); };
R(`settings.bots = 10; settings.mode = 'classic'; settings.difficulty = 'hard'; startGame();`); H.timers.splice(0).forEach(f => f());
R(`plane = null; for (const e of entities) { e.state = 'ground'; e.alive = true; e.hp = 100; e.invulnT = 0; e.z = 0; }
  zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.t = 9999; zone.state = 'wait'; game.rzAt = 0; pending.length = 0; ballistics.length = 0; missiles.length = 0;
  for (const e of entities) if (e !== player) { e.ai = null; e.x = 150 + e.id * 20; e.y = 150; }`);
R(`
  function park(e, x, y) { if (e.vehicle) exitVehicle(e); e.x = x; e.y = y; e.vx = e.vy = e.kx = e.ky = 0; e.hp = 100; e.alive = true; e.state = 'ground'; e.inv.helmet = 0; e.inv.vest = 0; e.invulnT = 0; e.elev = null; e.jump = null; e.hop = null; e.z = 0; e.heal = null; e.shieldT = 0; e.building = null; }
  function landSpot() { for (let i = 0; i < 20000; i++) { const x = rand(500, WORLD - 500), y = rand(500, WORLD - 500); if (coastDist(x, y) > 600 && !world.buildings.some(b => dist(b.x + b.w / 2, b.y + b.h / 2, x, y) < 600) && riverInfo(x, y).d > 600 && !inWater(x, y) && dryAround(x, y)) return { x, y }; } }
  function dryAround(x, y) { for (let r = 100; r <= 1000; r += 100) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (inWater(x + Math.cos(a) * r, y + Math.sin(a) * r)) return false; } return true; }
  var tLS = landSpot(); park(player, tLS.x, tLS.y);
  function clearArea() { for (const o of queryRect(tLS.x - 800, tLS.y - 800, tLS.x + 800, tLS.y + 800)) if (!o.dead) removeObstacle(o); loots = loots.filter(L => dist(L.x, L.y, tLS.x, tLS.y) > 1000); vehicles = vehicles.filter(v => dist(v.x, v.y, tLS.x, tLS.y) > 1000); world.bushes = world.bushes.filter(b => dist(b.x, b.y, tLS.x, tLS.y) > 1000); for (const e of entities) e.bush = null; }
  clearArea();
  function mkBot(x, y, diff) { const b = entities.find(e => e !== player && !e.ai && e.alive && !e.__used); b.__used = true; park(b, x, y); const keep = settings.difficulty; settings.difficulty = diff || 'hard'; b.ai = makeAI(); settings.difficulty = keep; b.inv.guns = [{ id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }, null]; b.inv.ammo['556'] = 90; b.slot = 0; b.deployT = 0; return b; }
  function addBlock(x, y, w, h) { const o = makeWall(x, y, w, h, 'concrete'); addObstacle(o); return o; }
  player.inv.guns = [{ id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }, null]; player.inv.ammo['556'] = 90; player.slot = 0;`);

// ---- 기억과 소리 ----
R(`var tA = mkBot(tLS.x + 300, tLS.y); aiPerceive(tA);`);
ok(R('!!memGet(tA, player)') === true, '기억: 본 적을 기억');
ok(R('Math.abs(memHp(tA, player) - player.hp) < 1') === true, '체력 추정: 어려움(iq 1)은 거의 정확');
R(`player.hp = 40; tA.ai.mem.get(player.id).errT = 0; aiPerceive(tA);`);
ok(R('memHp(tA, player) < 45') === true, '체력 추정: 상대가 다치면 낮게 봄');
R(`player.hp = 100; var tH = mkBot(tLS.x + 1000, tLS.y + 50); addBlock(tLS.x + 500, tLS.y - 300, 40, 700); tH.ai.hearT = 0; noises = [];
  player.angle = Math.PI / 2; player.fireCd = 0; player.deployT = 0; fireWeapon(player); aiHear(tH);`);
ok(R('noises.length') >= 1 && R('!!memGet(tH, player)') === true, '소리: 벽 너머 총성을 듣고 위치를 기억');
ok(R('(() => { const r = memGet(tH, player); return dist(r.x, r.y, player.x, player.y) < 200; })()') === true, '소리: 들은 위치는 대략 정확');
R(`for (let i = 0; i < 200; i++) addNoise(0, 0, player, 100);`);
ok(R('noises.length') <= 90, '소리 목록은 길이 제한');
R(`noises = []; clearArea();`);

// ---- 사격선: 벽에 막히면 쏘지 않음 (건물 밖에서 벽을 쏘던 버그) ----
R(`park(tA, tLS.x + 300, tLS.y); tA.angle = Math.PI; tA.ai.clrT = 0; var tW = addBlock(tLS.x + 140, tLS.y - 60, 30, 120);`);
ok(R('aiShotClear(tA, 300)') === false, '사격선: 벽에 막힘');
ok(R('(() => { tA.ai.clrT = 0; tA.ai.semiT = 0; tA.ai.reactT = 0; return decideFire(tA, player, 300, curGun(tA), 1/60); })()') === false, '사격선: 막혔으면 사격 결정 안 함');
R(`removeObstacle(tW);`);
ok(R('(() => { tA.ai.clrT = 0; return aiShotClear(tA, 300); })()') === true, '사격선: 트이면 쏠 수 있음');
// 상자: 벽 너머 상자는 쏘지 않고 다가감
R(`var tC = makeCrate(tLS.x + 380, tLS.y - 23); addObstacle(tC); var tW2 = addBlock(tLS.x + 330, tLS.y - 80, 20, 160);
  for (const c of world.caches) c.opened = true; park(tA, tLS.x + 260, tLS.y); tA.ai.destCrate = tC; tA.ai.crateT = 0; tA.ai.target = null; tA.ai.visible = false; tA.ai.idleFire = false; tA.ai.faceA = null; tA.ai.crateScanT = 99; tA.ai.lootScanT = 99; tA.ai.mem.clear();
  var tMv = aiIdleMove(tA, 1/60);`);
ok(R('tA.ai.idleFire') === false && R('!!tMv') === true, '상자: 벽 너머 상자는 쏘지 않고 돌아서 다가감');
R(`removeObstacle(tW2); tA.ai.idleFire = false; tMv = aiIdleMove(tA, 1/60);`);
ok(R('tA.ai.idleFire') === true, '상자: 트인 상자는 쏴서 부숨');
R(`clearArea(); tA.ai.destCrate = null;`);

// ---- 교전 자세 ----
R(`park(tA, tLS.x + 300, tLS.y); tA.ai.stance = null; tA.ai.stanceT = 0; aiPerceive(tA);`);
R(`player.heal = { type: 'medkit', t: 3, max: 6 }; tA.ai.stanceT = 0; tA.ai.stance = null; var tSt = []; for (let i = 0; i < 12; i++) { tA.ai.stanceT = 0; tA.ai.stance = null; aiPerceive(tA); tSt.push(aiStance(tA, player, curGun(tA))); }`);
ok(R('tSt.filter(s => s === "push").length') >= 8, '자세: 상대가 회복 중이면 기습 (' + R('tSt.join(",")') + ')');
R(`player.heal = null; tA.hp = 25; player.inv.vest = 3; player.inv.helmet = 3; tA.inv.guns[0] = { id: 'm9', mag: 15, reloadT: 0, reloadMax: 1 }; tA.inv.ammo['9mm'] = 30;
  player.inv.guns[0] = { id: 'awm', mag: 5, reloadT: 0, reloadMax: 1 }; player.inv.ammo['762'] = 20; tA.ai.stanceT = 0; tA.ai.stance = null; aiPerceive(tA);`);
ok(R('aiStance(tA, player, curGun(tA))') === 'retreat', '자세: 체력·장비가 크게 불리하면 이탈');
R(`tA.hp = 100; player.inv.vest = 0; player.inv.helmet = 0; tA.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 };`);
// 쉬움은 엄폐 자세를 쓰지 않음
R(`var tE = mkBot(tLS.x - 300, tLS.y, 'easy'); var tES = new Set(); for (let i = 0; i < 40; i++) { tE.ai.stanceT = 0; tE.ai.stance = null; tE.hp = rand(30, 100); tES.add(aiStance(tE, player, curGun(tE))); }`);
ok(R('!tES.has("cover")') === true && R('tE.ai.iq < 0.4') === true, '난이도: 쉬움은 엄폐·엿보기를 쓰지 않음');
ok(R('DIFF.easy.iq < DIFF.normal.iq && DIFF.normal.iq < DIFF.hard.iq') === true, '난이도: 전술 수준 쉬움 < 보통 < 어려움');
R(`tE.alive = false;`);

// ---- 엄폐 지점과 엿보기 ----
R(`clearArea(); park(tA, tLS.x + 300, tLS.y); var tRock = makeRock(tLS.x + 250, tLS.y + 40, 40); addObstacle(tRock); tA.ai.cov = null; var tCv = aiCoverFrom(tA, player, 320);`);
ok(R('!!tCv') === true, '엄폐: 근처 바위 뒤 자리를 찾음');
ok(R('!!tCv && !!raycast(player.x, player.y, tCv.x, tCv.y) && !circleBlocked(tCv.x, tCv.y, PR - 4)') === true, '엄폐: 적에게서 가려지고 설 수 있는 자리');
ok(R('(() => { const p = aiPeekPoint(tA, tCv, player); return !!p && hasLOS(p.x, p.y, player.x, player.y, false); })()') === true, '엿보기: 옆으로 나가면 적이 보임');
R(`tA.ai.stance = 'cover'; tA.ai.stanceT = game.time + 9; tA.ai.peek = { out: false, t: game.time + 5 }; var tCm = aiCombatMove(tA, player, 300, curGun(tA), 'cover', 1/60);`);
ok(R('!!tCm && dist(tCm.x, tCm.y, tCv.x, tCv.y) < 1') === true, '엿보기: 숨는 차례에는 엄폐 자리로');
R(`tA.ai.peek = { out: true, t: game.time + 5 }; tCm = aiCombatMove(tA, player, 300, curGun(tA), 'cover', 1/60);`);
ok(R('!!tCm && hasLOS(tCm.x, tCm.y, player.x, player.y, false)') === true, '엿보기: 나가는 차례에는 적이 보이는 옆자리로');
R(`removeObstacle(tRock);`);

// ---- 매복 ----
R(`tA.ai.ambush = null; var tRec = memRec(tA, player); aiSetAmbush(tA, tRec); var tAm = aiAmbushing(tA);`);
ok(R('tAm') === true && R('tA.ai.faceA != null') === true, '매복: 자리를 지키며 적이 올 쪽을 겨눔');
R(`tA.ai.target = null; tA.ai.reactT = 0; aiPerceive(tA);`);
ok(R('tA.ai.reactT < tA.ai.react * 0.5') === true && R('!tA.ai.ambush') === true, '매복: 겨누던 쪽에서 나타나면 빨리 반응');

// ---- 숨은 적 옆 폭발물 ----
R(`clearArea(); park(tA, tLS.x + 420, tLS.y); var tBar = makeBarrel(tLS.x + 40, tLS.y + 60); addObstacle(tBar); var tBl = addBlock(tLS.x + 70, tLS.y - 80, 30, 120);
  var tR2 = memRec(tA, player); tR2.x = player.x; tR2.y = player.y; tR2.t = game.time; tA.ai.hxT = 0;`);
ok(R('(() => { const p = aiHiddenExplosive(tA, tR2); return !!p && dist(p.x, p.y, tBar.x, tBar.y) < 1; })()') === true, '간접 사살: 벽 뒤 적 옆의 통을 노림');
R(`clearArea();`);

// ---- 차량 도주 ----
R(`park(tA, tLS.x + 300, tLS.y); vehicles.push(makeVehicle('jeep', tLS.x + 380, tLS.y + 40, 0)); var tJ = vehicles[vehicles.length - 1]; tJ.fuel = 1; tA.ai.fleeVehT = 0; tA.ai.vehGo = null;
  var tRm = aiRetreatMove(tA, player, 300);`);
ok(R('!!tRm && dist(tRm.x, tRm.y, tJ.x, tJ.y) < 1') === true, '도주: 가까운 차로 달려감');
R(`park(tA, tJ.x - 10, tJ.y + 40); tA.ai.fleeVehT = 0; tRm = aiRetreatMove(tA, player, 300);`);
ok(R('tA.vehicle === tJ') === true && R('!!tA.ai.flee') === true, '도주: 차에 타고 적 반대쪽으로 몰고 감');
ok(R('dist(tA.ai.driveDest.x, tA.ai.driveDest.y, player.x, player.y) > dist(tA.x, tA.y, player.x, player.y)') === true, '도주: 목적지가 적에게서 멀어짐');
R(`aiPerceive(tA); tA.ai.target = player; tA.ai.visible = true; aiDrive(tA, 1/60);`);
ok(R('tA.vehicle === tJ') === true, '도주: 적이 보여도 내리지 않음');
R(`tA.ai.flee.until = game.time - 1; aiDrive(tA, 1/60);`);
ok(R('!tA.vehicle') === true && R('tA.ai.stance') === 'retreat', '도주: 끝나면 내려서 회복 자세');

// ---- 차량 돌진 ----
R(`clearArea(); vehicles.push(makeVehicle('jeep', tLS.x + 400, tLS.y, Math.PI)); var tJ2 = vehicles[vehicles.length - 1]; tJ2.fuel = 1; park(tA, tJ2.x, tJ2.y + 40); enterVehicle(tA, tJ2);
  tA.ai.flee = null; tA.ai.ramFor = player; tA.ai.ramRollT = game.time + 9; tA.ai.ramYes = true; tA.ai.ramUntil = game.time + 9; tA.ai.target = player; tA.ai.visible = true; tA.ai.driveDest = { x: tLS.x + 3000, y: tLS.y };
  aiDrive(tA, 1/60);`);
ok(R('tA.vehicle === tJ2') === true && R('tA.ai.drive.thr') > 0 && R('Math.abs(tA.ai.drive.steer)') < 0.5, '돌진: 걷는 적을 향해 차를 몰아 들이받음');
R(`tA.ai.ramYes = false; aiDrive(tA, 1/60);`);
ok(R('!tA.vehicle') === true, '돌진 안 함: 가까운 적이면 내려서 총으로');

// ---- 원한: 처치를 빼앗기면 그 상대를 노림 (감정 표현은 v6.4.7에서 삭제) ----
R(`clearArea(); park(tA, tLS.x + 600, tLS.y + 600); tA.ai.mem.clear(); tA.ai.target = null; tA.ai.visible = false; tA.ai.zoneUrgent = false; tA.lastHit = null;
  var tB = mkBot(tLS.x + 700, tLS.y - 300); var tVic = entities.find(e => e !== player && !e.ai && e.alive && !e.__used); tVic.__used = true; park(tVic, tB.x + 150, tB.y);
  hurt(tVic, 55, tB, 'M416', {}); hurt(tVic, 100, tA, 'M416', {});`);
ok(R('aiGrudge(tB) === tA') === true, '처치를 빼앗기면 그 상대를 노림');
ok(R('(() => { tB.ai.stanceT = 0; tB.ai.stance = null; aiPerceive(tB); const a = aiAssess(tB, tA); tB.ai.grudge = null; const b = aiAssess(tB, tA); return a > b + 0.3; })()') === true, '원한: 그 상대에겐 더 공격적');
R(`aiSetGrudge(tB, tA, 20); tB.ai.target = null; tB.ai.visible = false; var tGm = memRec(tB, tA); tGm.x = tA.x; tGm.y = tA.y; tGm.t = game.time; park(tB, tA.x + 900, tA.y);`);
ok(R('(() => { const s = aiStalk(tB); return !!s && dist(s.x, s.y, tA.x, tA.y) < 1; })()') === true, '원한: 기억을 따라 쫓아감');
ok(R('typeof EMO === "undefined" && typeof aiReact === "undefined" && tB.emote === undefined') === true, '감정 표현 없음');
R(`tB.ai.grudge = null;`);
// ---- 사거리 판단 (v6.5): 적 사거리 안에서는 회복하지 않고 엄폐 → 회복 / 반격·선제타격·이탈 ----
R(`clearArea(); player.state = 'air'; park(tA, tLS.x, tLS.y + 400); park(tB, tA.x + 900, tA.y);
  function tReset(e) { e.ai.mem.clear(); e.ai.target = null; e.ai.visible = false; e.ai.evade = null; e.ai.pursue = null; e.lastHit = null; e.ai.expoT = 0; e.ai.safe = null; e.ai.cov = null; e.heal = null; e.ai.healCd = 0; e.dmgBy = null; e.ai.stance = null; e.ai.stanceT = 0; e.ai.zoneUrgent = false; }
  tReset(tA); tReset(tB);
  tA.inv.bandage = 5; tA.inv.medkit = 1; tA.inv.guns = [{ id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }, null]; tA.inv.ammo['556'] = 90; tA.slot = 0;
  tB.inv.guns = [{ id: 'awm', mag: 5, reloadT: 0, reloadMax: 1 }, null]; tB.inv.ammo['762'] = 20; tB.slot = 0;
  memSee(tA, tB); tA.hp = 50;`);
ok(R('(() => { const X = aiExposure(tA); return !!X && X.foe === tB; })()') === true, '사거리: 시야 밖 900 거리의 저격수도 위협으로 봄');
R(`maybeHeal(tA);`);
ok(R('!tA.heal') === true, '사거리: 저격수 사거리 안 트인 곳에서는 회복하지 않음');
// 엄폐물은 A–B 사이선 옆에: A는 아직 보이고, 그 뒤로 가면 가려짐
R(`var tWall = addBlock(tA.x + 140, tA.y + 60, 30, 200); tA.ai.expoT = 0; tA.ai.safe = null; tA.ai.cov = null; tA.ai.seenT = game.time - 5; var tSp = aiIdleMove(tA, 1/60);`);
ok(R('!!tSp && !hasLOS(tB.x, tB.y, tSp.x, tSp.y, false) && tA.ai.mode === "healcover"') === true, '사거리: 회복하려고 저격수에게서 가려지는 곳으로 감 ' + R('JSON.stringify({ sp: tSp && [tSp.x | 0, tSp.y | 0], a: [tA.x | 0, tA.y | 0], mode: tA.ai.mode, los: hasLOS(tB.x, tB.y, tA.x, tA.y, true) })'));
ok(R('tA.ai.healCd <= 0.3') === true, '사거리: 트인 곳에서 회복을 미뤄도 가려지면 곧바로 다시 시도');
R(`park(tA, tSp.x, tSp.y); tA.hp = 50; tA.ai.expoT = 0; tA.ai.healCd = 0; maybeHeal(tA);`);
ok(R('!!tA.heal') === true, '사거리: 가려진 곳에 도착하면 회복');
R(`removeObstacle(tWall); tReset(tA); park(tA, tLS.x, tLS.y + 400); tA.hp = 100; memSee(tA, tB);`);
ok(R('aiRangeResponse(tA, tB, 900)') === 'evade', '사거리: 내 총이 안 닿고 상대 저격총은 닿으면 이탈·엄폐');
R(`tB.inv.guns = [{ id: 'm870', mag: 5, reloadT: 0, reloadMax: 1 }, null]; tB.inv.ammo['12g'] = 20; memSee(tA, tB);`);
ok(R('aiRangeResponse(tA, tB, 650)') === 'fight', '사거리: 내가 더 멀리 쏘면(소총 대 산탄총) 먼저 때림');
R(`tB.inv.guns = [{ id: 'm9', mag: 15, reloadT: 0, reloadMax: 1 }, null]; tB.inv.ammo['9mm'] = 30; memSee(tA, tB);`);
ok(R('aiRangeResponse(tA, tB, 540)') === 'fight', '사거리: 상대 사거리 안이어도 해볼 만하면 반격');
// 교전 거리 밖이지만 상대 사거리 안 → 이탈 표시
R(`tReset(tA); park(tA, tLS.x, tLS.y + 400); park(tB, tA.x + 600, tA.y); tA.hp = 30; tA.inv.bandage = 0; tA.inv.medkit = 0;
  tB.inv.guns = [{ id: 'awm', mag: 5, reloadT: 0, reloadMax: 1 }, null]; tB.inv.ammo['762'] = 20; tB.slot = 0; tA.ai.view = 700; aiPerceive(tA);`);
ok(R('!tA.ai.target && !!tA.ai.evade && tA.ai.evade.foe === tB') === true, '사거리: 교전 거리 밖 저격수 사거리 안이면 이탈을 고름 ' + R('JSON.stringify([!!tA.ai.target, !!tA.ai.evade, !!memGet(tA, tB), dist(tA.x,tA.y,tB.x,tB.y), hasLOS(tA.x,tA.y,tB.x,tB.y,true), tA.ai.view])'));
// 회복 중 보이는 적이 사거리 안에 들면 회복을 끊음
R(`tReset(tA); park(tA, tLS.x, tLS.y + 400); park(tB, tA.x + 350, tA.y); tA.hp = 60; tA.inv.bandage = 5; tA.inv.medkit = 1; startHeal(tA, 'medkit'); tA.heal.t = 0.5;
  tB.inv.guns = [{ id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }, null]; tB.inv.ammo['556'] = 90; tA.ai.think = 0; aiUpdate(tA, 1/60);`);
// 바로 옆(120 안)에 가려지는 자리가 있으면 회복을 이어 가며 그리로 들어가는 것도 맞는 대응
ok(R('!tA.heal || (tA.ai.mode === "healcover" && !!tA.ai.safe && dist(tA.x, tA.y, tA.ai.safe.p.x, tA.ai.safe.p.y) <= 120)') === true, '사거리: 회복 중 적이 사거리 안에 보이면 회복을 끊거나 바로 옆 엄폐로 ' + R('JSON.stringify({ tgt: tA.ai.target && tA.ai.target.name, b: tB.name, vis: tA.ai.visible, mode: tA.ai.mode, los: hasLOS(tA.x, tA.y, tB.x, tB.y, true), d: dist(tA.x, tA.y, tB.x, tB.y) | 0, alive: tB.alive, st: tB.state, heal: tA.heal && [tA.heal.type, tA.heal.t.toFixed(2), tA.heal.total], ev: !!tA.ai.evade, sp: tA.ai.safe && tA.ai.safe.p && [tA.ai.safe.p.x - tA.x | 0, tA.ai.safe.p.y - tA.y | 0, !!tA.ai.safe.p.o], dx: [tB.x - tA.x | 0] })'));
// ---- 나를 노린 적 추격 사살 ----
R(`tReset(tA); tReset(tB); park(tA, tLS.x, tLS.y + 400); park(tB, tA.x + 500, tA.y); tB.hp = 30; memSee(tA, tB);
  tA.dmgBy = new Map([[tB, { d: 45, t: game.time }]]); aiPursuePlan(tA);`);
ok(R('!!tA.ai.pursue && tA.ai.pursue.e === tB') === true, '추격: 나를 때린 적이 약해졌고 이길 만하면 쫓아감');
R(`var tPr = memRec(tB.id ? tA : tA, tB); tPr.t = game.time - 0.8; tPr.vx = 200; tPr.vy = 0; var tPm = aiPursueMove(tA);`);
ok(R('!!tPm && tPm.x > tPr.x + 100') === true, '추격: 보이지 않으면 달아나던 방향을 짚어 감');
ok(R('(() => { tA.ai.stanceT = 0; tA.ai.stance = null; return aiStance(tA, tB, curGun(tA)); })()') === 'push', '추격: 보이면 몰아붙임');
R(`tA.hp = 25; tA.ai.pursue.checkT = 0; aiPursuePlan(tA);`);
ok(R('!tA.ai.pursue && tA.ai.stance === "retreat"') === true, '추격: 내가 위험해지면 그만두고 물러남 ' + R('JSON.stringify([!!tA.ai.pursue, tA.ai.stance, tA.hp])'));
R(`tReset(tA); tA.hp = 100; tB.hp = 100; memSee(tA, tB); tA.dmgBy = new Map([[tB, { d: 45, t: game.time }]]); tA.ai.pursueCd = 0; aiPursuePlan(tA);`);
ok(R('!tA.ai.pursue') === true, '추격: 상대가 멀쩡하면 쫓지 않음');
R(`tReset(tA); tReset(tB); player.state = 'ground';`);
// ---- 끝판 ----
R(`for (const e of entities) if (e !== tA && e !== player) e.alive = false; zone.state = 'done'; zone.r = 700; zone.x = tLS.x; zone.y = tLS.y; zone.nr = 700; zone.nx = tLS.x; zone.ny = tLS.y; aliveMemo.t = -1;
  park(tA, tLS.x + 300, tLS.y + 300); tA.ai.mem.clear(); tA.ai.hold = null; tA.ai.target = null; addObstacle(makeRock(tLS.x - 150, tLS.y + 80, 34));`);
ok(R('aiAliveN()') <= 4, '끝판: 남은 인원 계산');
ok(R('(() => { const h = aiEndgameHold(tA); return h === null || (h && dist(h.x, h.y, tLS.x, tLS.y) < 700); })()') === true, '끝판: 원 안 자리로 가서 기다림');
R(`var tRm4 = memRec(tA, player); tRm4.x = player.x; tRm4.y = player.y; tRm4.t = game.time;`);
ok(R('(() => { const s = aiStalk(tA); return !!s && dist(s.x, s.y, player.x, player.y) < 1; })()') === true, '끝판: 기억 속 적을 찾아감');

// ---- 전체 진행 중 오류 없음 ----
let runOk = true;
try {
  R(`for (const e of entities) if (e !== player) { e.alive = true; e.hp = 100; e.state = 'ground'; if (!e.ai) { const k = settings.difficulty; e.ai = makeAI(); } e.x = tLS.x + rand(-600, 600); e.y = tLS.y + rand(-600, 600); }
    zone.r = WORLD * 2; zone.nr = WORLD * 2; zone.state = 'wait'; player.invulnT = game.time + 999;`);
  step(600, 1 / 30);
} catch (e) { runOk = false; console.log(e.message); }
ok(runOk, '봇 10명이 전술을 쓰며 20초 교전해도 오류 없음');

if (!process.exitCode) console.log('ALL PASSED');
