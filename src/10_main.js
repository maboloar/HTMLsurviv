// ================= 메인 / 게임 흐름 =================
const $ = id => document.getElementById(id);
let lastFrame = 0, lastWheel = 0, errCount = 0;

function resetState() {
  game.specSpeed = 1;   // 관전 배속은 판마다 1×로 (v7.0.1)
  entities = []; bullets = []; loots = []; vehicles = []; grenades = []; smokes = []; particles = []; decals = [];
  dmgTexts = []; killFeed = []; planes = []; drops = []; shells = []; pending = []; pings = []; noises = [];
  player = null; plane = null; zone = null; redzone = null; EID = 1; LID = 1;
  missiles = []; ballistics = []; wetTracks = []; smokers.clear(); wakes = []; ragdolls = []; orbs = []; barricades = []; meteors = []; shocks = []; laser = null; ulBeams = []; game.ulCam = null; game.siloCam = null; siloUi = []; game.vehBoomT = 0; game.vehBoomDone = false; balloons = []; mines = []; strikes = []; darts = [];
  if (typeof fireZones !== 'undefined') fireZones = []; if (typeof c4s !== 'undefined') c4s = []; if (typeof WHEEL !== 'undefined') WHEEL.open = false; if (typeof resetStormLightning === 'function') resetStormLightning();
  if (typeof EGRID !== 'undefined') { EGRID.ready = false; EGRID.cells.clear(); }
  if (typeof PART_POOL !== 'undefined') PART_POOL.length = 0;
  Object.assign(game, {
    drone: null, training: null, cheated: false, bounty: null, bountyT: 20, meteorShower: null, lastEvent: null, lastRegion: null, regCand: null, regCandT: 0, regSeen: null,
    time: 0, paused: false, finished: false, playerDead: false, winner: null, timeScale: 1, slowT: 0, slowScale: 1,
    overlayT: -1, overlayKind: null, overlayShown: false, spectate: null, spectating: false, fullmap: false,
    streak: 0, lastKillT: -99, deathInfo: null, shotsFired: 0, shotsHit: 0, st: { walk: 0, drive: 0, heals: 0, throws: 0, longKill: 0, guns: {}, firstKillT: 0 }, demoRestartT: 0, demoSwitchT: 10,
    lastTown: null, airdropsDone: 0, rzAt: 0, recorded: false, landSpots: [],
  });
  Object.assign(hud, { flashT: 0, flashMax: 1, trackBeepT: 0, hitmark: 0, killmark: 0, dmgFlash: 0, indicators: [], killNotice: null, banners: [], toast: '', toastT: 0, town: '', townSub: '', townT: 0, healFx: 0, swapFx: 0, hpLag: 100 });
  TRAIN = null; game.cheat = null; cheatPanel(false);
  mouse.down = false; mouse.rdown = false;
  Sfx.setLoop('drone', false); Sfx.setLoop('laser', false); Sfx.setLoop('surf', false); Sfx.setLoop('veh0', false); Sfx.setLoop('veh1', false);
  if (world) for (const S of world.uplinks || []) Sfx.setLoop(S.loop, false);
}
function placeOnGround(e, cx, cy, r) {
  for (let i = 0; i < 300; i++) {
    const p = cx !== undefined ? randInCircle(cx, cy, r) : { x: rand(200, WORLD - 200), y: rand(200, WORLD - 200) }, x = clamp(p.x, 200, WORLD - 200), y = clamp(p.y, 200, WORLD - 200);
    if (inWater(x, y) || circleBlocked(x, y, PR + 4)) continue;
    e.x = x; e.y = y; return;
  }
  e.x = WORLD / 2; e.y = WORLD / 2; resolveEntity(e);
}
function giveStarter(e) {
  const id = pick(['m9', 'mp5', 'ak47', 'm416', 'm870']), G = GUNS[id];
  e.inv.guns[0] = { id, mag: G.mag, reloadT: 0, reloadMax: 1 };
  e.inv.ammo[G.ammo] = Math.min(capOf(e, G.ammo), G.mag * 3);
  e.inv.bandage = 2; e.slot = 0;
}
// ---------- 맵 코드 (시드) ----------
const SPECIAL_FROM_CODE = { N: 'normal', T: 'twin', L: 'lake', V: 'volcano', A: 'archi' };
function seedToStr(n) { return (n >>> 0).toString(36).toUpperCase().padStart(6, '0'); }
function mutMask(ids) { let m = 0; MUT_IDS.forEach((id, i) => { if (ids.includes(id)) m |= 1 << i; }); return m; }
function maskMuts(m) { return MUT_IDS.filter((id, i) => m & (1 << i)); }
function makeCode(seed, special, mask) { return seedToStr(seed) + '-' + SPECIAL_CODE[special] + (mask ? '-' + mask.toString(36).toUpperCase() : ''); }
function parseCode(str) {
  const p = String(str || '').toUpperCase().replace(/[^0-9A-Z-]/g, '').split('-').filter(Boolean);
  if (!p.length) return null;
  const seed = parseInt(p[0], 36);
  if (!(seed > 0) || seed > 2147483646) return null;
  const special = p[1] && SPECIAL_FROM_CODE[p[1][0]] ? SPECIAL_FROM_CODE[p[1][0]] : null;
  const mask = p[2] !== undefined && /^[0-9A-Z]+$/.test(p[2]) ? parseInt(p[2], 36) & ((1 << MUT_IDS.length) - 1) : null;
  return { seed, special, mask };
}
function dailySeed() { const d = new Date(); return hashSeed(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), 3); }
function randomSeed() { return 1 + Math.floor(Math.random() * 2147483000); }
// 아이템 양·질: 커스텀은 따로 고른 값, 오늘의 맵은 보통, 나머지는 난이도를 따름 (쉬움 풍부 · 어려움 부족)
function matchLootK() {
  if (settings.mode === 'custom') return LOOT_LV[settings.loot] || 0;
  if (settings.mode === 'daily' || settings.mode === 'training') return 0;
  return { easy: 1, normal: 0, hard: -1 }[settings.difficulty] || 0;
}
function resolveMatch(code) {
  if (code === undefined && settings.mode === 'daily') return dailyMatch();
  const p = parseCode(code !== undefined ? code : $('seedInput').value);
  const seed = p ? p.seed : randomSeed();
  const special = p && p.special ? p.special : settings.terrain !== 'auto' ? settings.terrain : specialFromSeed(seed);
  const muts = p && p.mask !== null ? maskMuts(p.mask) : code !== undefined ? [] : modeMuts(); // '같은 맵 다시'는 코드 그대로
  if (code === undefined && settings.mode === 'mutation') rollMutators(); // 다음 판은 새로 뽑기
  return { seed, special, muts, code: makeCode(seed, special, mutMask(muts)) };
}
function setupMatch(demo, match) {
  resetState();
  game.demo = demo; game.autopilot = demo;
  if (!match) { const sd = randomSeed(); match = { seed: sd, special: demo ? (chance(0.6) ? 'normal' : specialFromSeed(sd)) : specialFromSeed(sd), muts: [] }; match.code = makeCode(match.seed, match.special, 0); }
  MUT = {}; for (const id of match.muts) MUT[id] = true;
  game.match = match;
  game.lootK = demo ? 0 : matchLootK();
  buildIsland(match.seed, match.special);
  genMinefields(match.seed);
  buildWorldAssets();
  player = makeEntity(demo ? Lg('관전봇', 'Spectator') : settings.name, false);
  player.outfit = '#4cc9f0'; player.skin = '#f6d1a8';
  if (demo) player.ai = makeAI();
  entities.push(player);
  const names = shuffle(botNames()), n = demo ? 21 : (quickBots || settings.bots);
  for (let i = 0; i < n; i++) entities.push(makeEntity(names[i % names.length] + (i >= names.length ? '_' + (Math.floor(i / names.length) + 1) : ''), true));
  initZone();
  scheduleEvent(0);
  if (MUT.minefield && !game.training) for (const e of entities) e.inv.cas = Math.max(e.inv.cas || 0, 1);   // 지뢰밭: 모두 CAS 신호탄 1개로 시작
  if (demo) {
    const R = pick(world.regions.filter(r => r.biome !== 'snow'));
    for (const e of entities) { placeOnGround(e, R.cx, R.cy, 1500); e.state = 'ground'; giveStarter(e); }
    zone.x = clamp(R.cx, 2000, WORLD - 2000); zone.y = clamp(R.cy, 2000, WORLD - 2000); zone.r = 2600; computeNextZone();
    game.spectate = pick(entities);
    cam.x = game.spectate.x; cam.y = game.spectate.y; cam.scale = Math.min(W, H) / 1250;
    prebakeTiles(cam.x, cam.y, 0, 6);
  } else {
    startPlane();
    for (const e of entities) { e.state = 'plane'; e.x = plane.x; e.y = plane.y; if (e.ai) aiPlanJump(e); }
    cam.x = plane.x; cam.y = plane.y; cam.scale = Math.min(W, H) / 2700;
    prebakeTiles(cam.x, cam.y, 1, 4);
  }
  if (!demo && !game.training && typeof recStart === 'function') recStart();
}
// 무거운 섬 생성 전에 로딩 화면을 먼저 그린다
function withLoading(msg, fn) {
  const el = $('busy');
  if (el) { $('busyMsg').textContent = msg; el.classList.add('show'); }
  setTimeout(() => { try { fn(); } finally { if (el) el.classList.remove('show'); } }, 40);
}
function blurActive() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
function showScreen(id, on) { $(id).classList.toggle('show', on); }
let quickBots = 0;
const PLANE_FF = 3;
function planeFastForward() {
  return !game.demo && player && player.alive && player.state === 'plane' && plane && (keys.ShiftLeft || keys.ShiftRight) ? PLANE_FF : 1;
}
// 메인 화면 바로 시작: 클래식/뮤테이션, 지형 랜덤 · 참가 인원 기본값(40)
function quickStart(mode) {
  settings.mode = mode; Store.set('mode', mode);
  const t = settings.terrain; settings.terrain = 'auto';
  startGame(); settings.terrain = t;
  quickBots = 39;
}
function openSetup() {
  blurActive();
  settings.terrain = 'auto';   // 모드 선택 화면도 기본은 지형 랜덤
  const nm = $('nameInput').value.trim().slice(0, 12);
  settings.name = nm || 'Player'; Store.set('name', settings.name);
  showScreen('menu', false); showScreen('setup', true);
  refreshSetup();
}
function startGame(code) {
  blurActive(); quickBots = 0;
  if (typeof code !== 'string' && settings.mode === 'training') { startTraining(); return; }
  const match = resolveMatch(typeof code === 'string' ? code : undefined);
  const nm = $('nameInput').value.trim().slice(0, 12);
  settings.name = nm || 'Player';
  Store.set('name', settings.name); Store.set('difficulty', settings.difficulty); Store.set('bots40', settings.bots);
  Sfx.init(); Sfx.stopLoops(); Sfx.setEnabled(true);
  for (const id of ['menu', 'result', 'pause', 'setup']) showScreen(id, false);
  $('spectateBar').classList.remove('show');
  game.paused = true;
  withLoading(Lg('새로운 섬을 생성하는 중…', 'Generating a new island…') + '  ' + match.code, () => {
    setupMatch(false, match);
    game.lastCode = match.code;
    const sp = { twin: Lg('쌍둥이 섬 — 깊은 바다 건너 큰 섬 둘, 배로 건너세요', 'Twin Isles — two big islands across deep water; take a boat'), archi: Lg('군도 — 크고 작은 섬들이 다리와 얕은 물로 이어짐', 'Archipelago — islands linked by bridges and shallows'), lake: Lg('호수 섬 — 도심을 둘러싼 거대한 호수', 'Lake Island — a vast lake rings the city'), volcano: Lg('화산 지대 — 용암과 분화를 조심하세요', 'Volcano — beware of lava and eruptions') }[match.special];
    // 시작 안내 카드: 지형 · 뮤테이터를 다른 알림과 구분되는 카드로 (아이콘 + 이름 + 한 줄 설명)
    hud.intro = null; hud.introQ = null;
    const rows = [{ kind: 'terrain', icon: match.special || 'normal', name: terrainName(match.special || 'normal'), desc: sp ? sp.split(' — ')[1] : Lg('바다로 둘러싸인 섬 하나', 'One island ringed by sea') }];
    for (const id of match.muts) { const m = MUTATORS.find(q => q.id === id); if (m) rows.push({ kind: 'mut', icon: id, name: mutName(m), desc: mutDesc(m) }); }
    // 비행기 안내(4.5초)가 사라진 뒤 같은 자리에서 지형 → 뮤테이터 순으로 하나씩
    hud.introQ = rows;   // 위쪽 알림이 모두 끝나면 시작 (updateHud), 보이는 동안 다른 알림은 대기
    canvas.classList.add('play');
    game.cheat = settings.cheatOn && settings.cheatUnlocked ? CHEAT : null; game.cheated = !!game.cheat;
    if (!game.cheated) { records.games++; Store.set('games', records.games); STATS.games++; saveStats(); }
    announce(Lg('비행기 탑승! SPACE 또는 클릭으로 원하는 곳에 강하하세요', 'You\'re on the plane! Press SPACE or click to jump'), '#ffcf5c', 4.5);
    schedule(11, () => { if (!game.demo && player && player.state === 'plane') announce(Lg('TIP: V 키로 2D ↔ 2.5D 시점 전환 · M 키로 전체 지도', 'TIP: V toggles 2D ↔ 2.5D · M opens the map'), '#9fe7ff', 4); });
    lastFrame = performance.now();
  });
}
function startDemo() {
  Sfx.stopLoops(); Sfx.setEnabled(false);
  setupMatch(true);
  canvas.classList.remove('play');
}
function goHome() {
  blurActive();
  for (const id of ['result', 'pause']) showScreen(id, false);
  $('spectateBar').classList.remove('show');
  refreshRecords();
  showScreen('menu', true);
  game.paused = true;
  withLoading(Lg('메인 화면으로 돌아가는 중…', 'Returning to the main menu…'), () => { startDemo(); lastFrame = performance.now(); });
}

// ---------- 갱신 ----------
function update(dt) {
  if (game.cheat && game.cheat.freeze && !game.demo) { cheatFrozenUpdate(dt); return; }
  game.time += dt;
  nav.budget = 0;
  updatePlane(dt);
  if (!game.demo && !(game.cheat && CHEAT.specT)) playerControl(dt);
  const aiFrozen = game.cheat && game.cheat.aiFreeze;
  for (const e of entities) {
    if (!e.alive || e.dummy) continue;
    if (e.ai && (e !== player || game.autopilot)) { if ((aiFrozen || (game.finished && !game.demo)) && e !== player) { e.moveX = e.moveY = 0; e.sprintIn = false; e.firing = false; e.cook = null; } else aiUpdate(e, dt); }
    updateEntity(e, dt);
  }
  separateEntities();
  updateVehicles(dt);
  updateSinking(dt);
  updateBullets(dt);
  bulletsVsBalloons(dt);
  updateOrbs(dt);
  updateMissiles(dt);
  updateSilos(dt);
  updateUplinks(dt);
  updateBallistics(dt);
  updateSiloCam(dt);
  updateBarricades();
  updateEvents(dt);
  if (typeof updateStormLightning === 'function') updateStormLightning(dt);
  if (!game.demo) updateDrone(dt);
  updateGrenades(dt);
  updateOrdnance(dt);
  updateSmokes(dt);
  updatePending(dt);
  if (game.cheat && game.cheat.zoneHold) { const zs = zone.state, zt = zone.t; updateZone(dt); if (zone.state === zs) zone.t = zt; }
  else updateZone(dt * (game.demo ? 1.8 : MUT.storm ? 1.45 : 1));
  updateRedzone(dt);
  updatePlanes(dt);
  updateDrops(dt);
  updateLoots(dt);
  updateParticles(dt);
  updateSmokers(dt);
  updateWakes(dt);
  updateCaches(dt);
  updateRagdolls(dt);
  if (game.training) trainingUpdate(dt);
  if (game.cheat) cheatUpdate(dt);
  if (!game.demo) { const f = player ? player.fall || 1 : 1; Sfx.setLoop('wind', !!player && player.alive && player.state === 'air', { kind: 'wind', gain: 0.2 + (f - 1) * 0.16, cut: 650 + (f - 1) * 650 }); }
  if (game.demo) { updateDemo(dt); return; }
  if (typeof recTick === 'function') recTick(dt);
}
function playerControl(dt) {
  const p = player; if (!p || !p.alive) return;
  const inputOn = !game.paused && !game.overlayShown;
  let mx = 0, my = 0;
  if (inputOn) {
    mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const l = Math.hypot(mx, my); if (l > 0) { mx /= l; my /= l; }
  }
  if (game.drone || game.siloCam || (p.uplink && (p.uplink.phase === 'cam' || p.uplink.phase === 'fire'))) { mx = 0; my = 0; }
  p.moveX = p.vehicle ? 0 : mx; p.moveY = p.vehicle ? 0 : my;
  const shift = inputOn && !game.drone && !p.uplink && !!(keys.ShiftLeft || keys.ShiftRight);
  p.sprintIn = shift && p.state === 'ground'; p.diveIn = shift && p.state === 'air';
  if (p.alive && p.state === 'ground' && !game.demo) { const v = p.vehicle; if (v) game.st.drive += Math.hypot(v.vx, v.vy) * dt; else game.st.walk += (p.speedNow || 0) * dt; }
  if (p.state === 'ground' && !p.vehicle) {
    if (!game.drone && !game.ulCam && !game.siloCam && !(typeof WHEEL !== 'undefined' && WHEEL.open)) {
      const w = aimPoint(p);
      if (Math.abs(w.x - p.x) + Math.abs(w.y - p.y) > 2) p.angle = Math.atan2(w.y - p.y, w.x - p.x);
    }
    updatePlayerLock(p, dt);
    if (inputOn && !game.fullmap && !game.drone && !p.silo && !p.uplink && !game.siloCam) {
      if (p.slot < 2) {
        const g = curGun(p);
        if (g && ((mouse.down && GUNS[g.id].auto) || p.trigBuf > 0)) { if (fireWeapon(p)) p.trigBuf = 0; }
      } else if (p.slot === 2 && mouse.down) fireWeapon(p);
      else if (p.slot === 3 && p.cookBuf) { if (!mouse.down) p.cookBuf = false; else if (startCook(p)) p.cookBuf = false; }
    }
  }
  if (p.state === 'ground' && !game.training) {
    // 경계에서 왔다 갔다 해도 문구가 반복되지 않게: 새 지역에 1.2초 머물러야 바뀌고, 30초 안에 본 지역은 다시 띄우지 않음
    const R = regionAt(p.x, p.y), first = !game.lastRegion;
    if (R === game.lastRegion) game.regCand = null;
    else {
      if (game.regCand !== R) { game.regCand = R; game.regCandT = 0; }
      game.regCandT += dt;
      if (first || game.regCandT >= 1.2) {
        const seen = (game.regSeen || (game.regSeen = new Map())).get(R);
        game.lastRegion = R; game.regCand = null;
        if (first || seen == null || game.time - seen > 30) { hud.town = R.name; hud.townSub = '— ' + BIOMES[R.biome].name + ' · ' + REGION_TIPS_F()[R.biome] + ' —'; hud.townT = first ? 3.6 : 3.2; }
      }
    }
    if (game.lastRegion) (game.regSeen || (game.regSeen = new Map())).set(game.lastRegion, game.time);
  }
}
const REGION_TIPS_F = () => ({
  city: Lg('고층 빌딩과 좋은 전리품, 스포츠카', 'towers, great loot, sports cars'), military: Lg('최고급 장비와 감시탑', 'top-tier gear and watchtowers'), port: Lg('컨테이너 미로와 크레인', 'container maze and cranes'), farm: Lg('밀밭에 숨어 기습', 'ambush from the wheat'),
  desert: Lg('눈에 띄는 넓은 사막 · 버기 추천', 'wide open sands · take a buggy'), snow: Lg('발자국이 남는 설원 · 빙판 주의', 'footprints in the snow · slippery ice'), forest: Lg('울창한 숲과 오두막', 'dense woods and cabins'), plains: Lg('마을과 완만한 평원', 'villages and rolling plains'), volcano: Lg('용암 지대 · 고급 전리품 · 분화 주의', 'lava fields · top loot · eruptions'),
});
function updateDemo(dt) {
  game.demoSwitchT -= dt;
  const s = game.spectate;
  if (!s || !s.alive || game.demoSwitchT <= 0) {
    game.demoSwitchT = 12;
    const alive = entities.filter(e => e.alive);
    const fighting = alive.filter(e => e.ai && e.ai.visible);
    let next = (s && !s.alive && s.killer && s.killer.alive) ? s.killer : null;
    if (!next) next = fighting.length ? pick(fighting) : pick(alive);
    if (next) game.spectate = next;
  }
  if (game.finished) { game.demoRestartT -= dt; if (game.demoRestartT <= 0) startDemo(); }
}
function flowUpdate(dtReal) {
  if (game.overlayT > 0) {
    game.overlayT -= dtReal;
    // 쓰러진 몸(래그돌)이 멈출 때까지 결과 화면을 미룸 (최대 6초 더)
    const rg = player && !player.alive && player.rag;
    if (game.overlayT <= 0 && rg && !rg.rest && ragdolls.includes(rg) && (game.ragWait = (game.ragWait || 0) + dtReal) < 6) game.overlayT = 0.01;
    if (game.overlayT <= 0) { game.overlayT = -1; game.ragWait = 0; if (!game.overlayShown) showResult(); }
  }
  // 래그돌을 따라가다 멈추면(또는 4초) 처치자 쪽으로
  if (game.camRag && player && !player.alive) {
    const r = player.rag;
    if (!r || !ragdolls.includes(r) || r.rest || game.time - game.camRag > 4) { game.camRag = 0; game.spectate = liveKillerOf(player); if (game.spectating && !game.spectate) spectateNext(); updateSpecBar(); }
  } else if (!game.spectating && game.playerDead && game.spectate && !game.spectate.alive) game.spectate = liveKillerOf(game.spectate) || game.spectate;
  if (game.spectating) {
    const s = game.spectate;
    if (!s || !s.alive) {
      const nk = liveKillerOf(s); if (nk) game.spectate = nk; else spectateNext();
      updateSpecBar();
    }
  }
}

// ---------- 처치 / 사망 / 승리 ----------
function slowmo(scale, dur) { game.slowScale = scale; game.slowT = dur; game.slowMax = dur; }
// 죽은 사람에서 시작해 살아 있는 처치자를 따라 올라감 (처치자도 죽었으면 그를 죽인 사람으로)
function liveKillerOf(e) {
  const seen = new Set(); let k = e && e.killer;
  while (k && !seen.has(k)) { if (k.alive && k !== player) return k; seen.add(k); k = k.killer; }
  return null;
}
// 몸이 날아가며 죽었으면 래그돌을 먼저 보여 줌 (멈추면 처치자에게)
function ragFlying(e) { const r = e && e.rag; return !!(r && ragdolls.includes(r) && !r.rest && Math.hypot(r.vx, r.vy) + r.vz > 260); }
function onPlayerKill(victim, label) {
  game.streak = game.time - game.lastKillT < 6 ? game.streak + 1 : 1;
  game.lastKillT = game.time;
  hud.killNotice = { name: victim.name, w: label || '', t: 2.6, streak: game.streak, count: player.kills };
  hud.killmark = 0.35; hud.hitmark = 0.3;
  onStatsKill(label);
  const kd = Math.round(dist(player.x, player.y, victim.x, victim.y)); if (kd > game.st.longKill) game.st.longKill = kd;
  const gk = Object.keys(GUNS).find(k => GUNS[k].name === label || (label || '').startsWith(GUNS[k].name + ' ('));
  if (gk) game.st.guns[gk] = (game.st.guns[gk] || 0) + 1;
  if (!game.st.firstKillT) game.st.firstKillT = game.time;
  game.st.bestStreak = Math.max(game.st.bestStreak || 0, game.streak);
  Sfx.play('kill'); if (game.streak >= 2) Sfx.play('streak');
}
function onPlayerDeath(killer, label) {
  game.playerDead = true;
  game.deathInfo = { killer: killer ? killer.name : null, label: label || '', rank: player.rank, time: game.time, ctx: player.deathCtx || null };
  game.camRag = ragFlying(player) ? game.time : 0;
  game.spectate = game.camRag ? null : (killer && killer.alive ? killer : liveKillerOf(player));
  if (player.deathCtx && player.deathCtx.rico) slowmo(0.34, 1.5); else slowmo(0.22, 2.1);   // 도탄으로 죽었을 때는 조금 덜
  game.overlayT = 1.7; game.overlayKind = 'death';
  canvas.classList.remove('play');
  Sfx.play('lose');
  Sfx.setLoop('engine', false); Sfx.setLoop('surf', false); Sfx.setLoop('veh0', false); Sfx.setLoop('veh1', false);
}
function checkWinner() {
  if (game.finished || game.training) return;
  const alive = countAlive();
  if (alive > 1) return;
  game.finished = true;
  game.winner = entities.find(e => e.alive) || null;
  if (game.demo) { game.demoRestartT = 4; return; }
  if (game.winner === player) {
    // 마지막 1명이 되는 순간 승리 확정: 짧은 축하 후 바로 결과 화면
    slowmo(0.35, 0.8);
    game.overlayT = 1.6; game.overlayKind = 'win';
    Sfx.play('win');
    announce(Lg('최후의 1인! 이겼닭!', 'Last one standing! WINNER!'), '#ffcf5c', 5);
    for (let i = 0; i < 160; i++) {
      const a = rand(0, TAU), sp = rand(150, 520);
      spawnP({ kind: 'confetti', x: player.x, y: player.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200, grav: 380, drag: 1.2, life: rand(2, 3.5), rot: rand(0, TAU), vr: rand(-10, 10), color: pick(['#ffcf5c', '#ff6b8a', '#4cc9f0', '#7dff8a', '#c27dff', '#ffffff']), layer: 1 });
    }
  } else {
    if (game.winner) announce(Lg(`${game.winner.name} 우승!`, `${game.winner.name} wins!`), '#ffcf5c', 5);
    if (game.overlayShown) { if ($('result').classList.contains('show')) showResult(); }   // 결과 화면을 보고 있었으면 우승자 반영
    else if (game.overlayT < 0 || game.spectating) { game.overlayT = 1.6; game.overlayKind = 'death'; }
  }
  if (typeof recFinish === 'function') recFinish(true);
}
function saveRecords() {
  if (game.recorded || game.demo || game.training) return false;
  if (game.cheated) { game.recorded = true; return false; }
  game.recorded = true;
  recordMatch();
  let newRec = false;
  if (player.kills > records.bestKills) { records.bestKills = player.kills; Store.set('bestKills', records.bestKills); newRec = player.kills > 0; }
  if (player.alive && game.winner === player) { records.wins++; Store.set('wins', records.wins); }
  return newRec;
}
function showResult() {
  if (game.demo || !player) return;
  const win = player.alive && game.winner === player;
  const newRec = saveRecords();
  game.overlayShown = true; game.spectating = false; game.fullmap = false;
  $('spectateBar').classList.remove('show');
  canvas.classList.remove('play');
  if (win) $('resTitle').innerHTML = Lg('이겼닭!<br><span style="font-size:.6em">오늘 저녁은 치킨이닭!</span>', 'WINNER!<br><span style="font-size:.6em">Winner winner, chicken dinner!</span>'); else $('resTitle').textContent = Lg('전사했습니다', 'You were eliminated');
  $('resTitle').className = 'title ' + (win ? 'win' : 'lose');
  let sub;
  const di = game.deathInfo;
  if (win) sub = Lg(`${entities.length}명 중 최후의 1인이 되었습니다!`, `Last one standing out of ${entities.length}!`);
  else sub = di ? deathMessage(di) : '';
  if (!win && game.finished && game.winner && game.winner !== player) sub += Lg(` · 우승: ${game.winner.name}`, ` · Winner: ${game.winner.name}`);
  $('resSub').textContent = sub;
  $('stKills').textContent = player.kills;
  $('stDmg').textContent = Math.round(player.dmg);
  $('stTaken').textContent = Math.round(player.taken || 0);
  $('stHeal').textContent = Math.round(game.st.healHp || 0);
  $('stTime').textContent = fmtTime(di && !win ? di.time : game.time);
  $('stAcc').textContent = game.shotsFired ? Math.round(game.shotsHit / game.shotsFired * 100) + '%' : '—';
  $('resCode').textContent = game.lastCode || '';
  $('resNew').innerHTML = game.cheated ? `<span class="newrec">${Lg('치트를 쓴 판 — 기록에 남지 않습니다', 'Cheats used — not recorded')}</span>` : newRec ? Lg('<span class="newrec">최다 처치 신기록!</span>', '<span class="newrec">New kill record!</span>') : '';
  $('specBtn').style.display = (!win && !game.finished && countAlive() > 1) ? '' : 'none';
  if (typeof recCheckpoint === 'function' && !game.training) recCheckpoint();
  const rRow = $('resRpRow');
  if (rRow) rRow.hidden = game.training || !RP_MEM_LAST;
  const dBtn = $('resDeathClipBtn');
  if (dBtn) dBtn.hidden = win || game.training || !RP_MEM_LAST;
  showScreen('result', true);
}
function startSpectate() {
  blurActive();
  showScreen('result', false);
  game.overlayShown = false; game.spectating = true; game.camRag = 0;
  // 관전은 나를 쓰러뜨린 사람 시점부터 (그도 죽었으면 그를 죽인 사람, 없으면 아무나)
  game.spectate = liveKillerOf(player) || (game.spectate && game.spectate.alive ? game.spectate : null);
  if (!game.spectate) spectateNext();
  $('spectateBar').classList.add('show');
  updateSpecBar();
}
function spectateNext(dir) {
  const alive = entities.filter(e => e.alive && e !== player);
  if (!alive.length) return;
  const i = alive.indexOf(game.spectate);
  game.spectate = alive[i < 0 ? 0 : (i + (dir || 1) + alive.length) % alive.length];
  updateSpecBar();
}
function spectatePrev() { spectateNext(-1); }
// 관전 배속 (리플레이와 동일한 0.25×~8×)
const SPEC_SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
function setSpecSpeed(sp) {
  game.specSpeed = sp;
  updateSpecBar(); Sfx.play('ui');
}
function stepSpecSpeed(dir) {
  const cur = game.specSpeed || 1;
  const idx = SPEC_SPEEDS.indexOf(cur);
  setSpecSpeed(SPEC_SPEEDS[idx < 0 ? 2 : clamp(idx + dir, 0, SPEC_SPEEDS.length - 1)]);
}
function cycleSpecSpeed() {
  const cur = game.specSpeed || 1;
  const i = SPEC_SPEEDS.indexOf(cur);
  setSpecSpeed(SPEC_SPEEDS[(i < 0 ? 2 : i + 1) % SPEC_SPEEDS.length]);
}
function buildSpecSpeedSeg() {
  const box = $('specSpeedSeg'); if (!box) return;
  box.innerHTML = '';
  SPEC_SPEEDS.forEach((sp, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.sp = String(sp);
    b.textContent = sp + '×';
    b.dataset.tip = Lg(`관전 배속 ${sp}× (${i + 1} · -/= · SHIFT)`, `Speed ${sp}× (${i + 1} · -/= · SHIFT)`);
    b.addEventListener('click', () => { blurActive(); setSpecSpeed(sp); });
    box.appendChild(b);
  });
}
function spectatePickAt(mx, my) {

  const w = game.fullmap ? cheatMapPoint(mx, my) : screenToWorld(mx, my);
  if (!w) return false;
  const cheatSpec = game.cheat && CHEAT.specT;
  let best = null, bd = (game.fullmap ? 260 : 140) ** 2;
  for (const e of entities) {
    if (!e.alive || e.dummy || (e === player && !cheatSpec) || (cheatSpec && e === player)) continue;
    const d = dist2(e.x, e.y, w.x, w.y); if (d < bd) { bd = d; best = e; }
  }
  if (!best) return false;
  if (cheatSpec) CHEAT.specT = best; else { game.spectate = best; updateSpecBar(); }
  Sfx.play('ui');
  return true;
}
function updateSpecBar() {
  const alive = entities.filter(e => e.alive && e !== player), i = alive.indexOf(game.spectate);
  const sp = game.specSpeed || 1, box = $('specSpeedSeg');
  if (box) {
    for (let k = 0; k < box.children.length; k++) {
      const b = box.children[k], v = +b.dataset.sp;
      b.classList.toggle('on', v === sp);
      b.dataset.tip = Lg(`관전 배속 ${v}× (${k + 1} · -/= · SHIFT)`, `Speed ${v}× (${k + 1} · -/= · SHIFT)`);
    }
  }
  game.specBarKey = '';
  $('specLbl').textContent = Lg('관전 중', 'Spectating') + (game.spectate ? `  ·  ${i + 1}/${alive.length}` : '');
  updateSpecLive();
}
// 관전 막대: 이름·킬·체력을 매 프레임 갱신 (바뀐 때만 DOM을 건드림)
function updateSpecLive() {
  const s = game.spectate;
  const key = s ? s.name + '|' + s.kills : '-';
  if (key === game.specBarKey) return;
  game.specBarKey = key;
  $('specWho').textContent = s ? Lg(`${s.name}  ·  ${s.kills}킬`, `${s.name}  ·  ${s.kills} kills`) : Lg('관전', 'Spectate');
}
function togglePause(force) {
  if (game.demo || game.overlayShown) return;
  const on = force !== undefined ? force : !game.paused;
  if (on && player && !player.alive && !game.spectating) return;   // 첫 사망 연출 중(관전 진입 전)에는 일시정지 불가
  if (on === game.paused) return;
  game.paused = on;
  showScreen('pause', on);
  if (on) { Sfx.stopLoops(); mouse.down = false; syncSettingsUI(); refreshPauseInfo(); }
  else blurActive();
  canvas.classList.toggle('play', !on && player.alive && !game.spectating);
}

// ---------- 입력 ----------
function interact() {
  const p = player;
  if (p.vehicle) { exitVehicle(p); return; }
  if (p.elev) { descendTower(p); return; }
  for (const d of drops) if (d.landed && !d.opened && dist(p.x, p.y, d.x, d.y) < PR + 64) { openDrop(d, p); return; }
  const S = siloNear(p);
  if (S) { siloInteract(p, S); return; }
  const U = p.uplink || uplinkNear(p);
  if (U) { uplinkInteract(p, U); return; }
  if (game.training && trInteract(p)) return;
  if (p.search) { cancelSearch(p); return; }
  { const CF = cacheFirst(p); if (CF) { startSearch(p, CF); return; } }
  if (typeof findHijackCandidate === 'function' && findHijackCandidate(p) && tryHijack(p)) return;
  let L = nearestLoot(p, PR + 38);
  // 주울 수 없는 아이템보다 옆의 차량 탑승이 우선
  if ((!L || !canTakeManual(p, L.item)) && vehicles.some(v => !v.dead && !v.driver && dist(p.x, p.y, v.x, v.y) < 70)) { toggleVehicle(); return; }
  if (!L) {
    const C = cacheNear(p, 62); if (C) { startSearch(p, C); return; }
    const t = towerNear(p, 48);
    if (t && !climbTower(p, t)) toast(Lg('지금은 오를 수 없습니다', 'Can\'t climb right now'), '#ff9f6b');
    return;
  }
  const r = takeLoot(p, L, true);
  if (r) afterTake(p, L, r);
  else toast(L.item.kind === 'gear' ? Lg('더 좋은 장비를 착용 중입니다', 'You already wear better gear') : L.item.kind === 'scope' ? Lg('이미 가진 스코프입니다', 'You already have that scope') : Lg('더 이상 들 수 없습니다', 'Can\'t carry any more'), '#ff9f6b');
}
function toggleVehicle() {
  const p = player;
  if (p.vehicle) { exitVehicle(p); return; }
  let best = null, bd = 70;
  for (const v of vehicles) { if (v.dead || v.driver) continue; const d = dist(p.x, p.y, v.x, v.y); if (d < bd) { bd = d; best = v; } }
  if (best) enterVehicle(p, best);
}
function cycleScope(p) {
  const s = p.inv.scopes, i = s.indexOf(p.inv.scope);
  p.inv.scope = s[(i + 1) % s.length];
  toast(Lg(`스코프 ${p.inv.scope}배율`, `Scope ${p.inv.scope}x`), '#9fe7ff'); Sfx.play('scopeOn');
}
function quickSwap(p) {
  let t = p.lastSlot;
  const ok = s => s >= 0 && s <= 3 && s !== p.slot && ((s < 2 && p.inv.guns[s]) || s === 2 || (s === 3 && throwTotal(p) > 0));
  if (!ok(t)) t = [0, 1, 2].find(ok);
  if (t !== undefined) equip(p, t);
}
// 2D에서 SPACE: 두 번째 누름부터 안내 (5초 동안 안 누르면 다시 두 번 눌러야 뜸)
let hopTaps = 0, hopTapT = -99;
function hopHintTap() {
  const now = performance.now() / 1000;
  if (now - hopTapT > 5) hopTaps = 0;
  hopTapT = now; hopTaps++;
  return hopTaps >= 2;
}
function onGameKey(code) {
  const p = player;
  if (cheatKey(code)) return;
  if (game.siloCam && p && p.alive) { if (code === 'Space') siloCamEnd(); return; }   // 미사일 카메라: SPACE로 바로 복귀, 다른 키는 막음
  if (game.fullmap && siloKey(code)) return;
  if (code === 'KeyM') { if (uplinkKey('KeyM')) return; game.fullmap = !game.fullmap; return; }
  if (code === 'KeyB' && typeof countOwnC4 === 'function' && countOwnC4(p) > 0) { detonateC4(p); return; }
  if (game.training && p.alive && p.state === 'ground' && trainingKey(code)) return;
  if (game.spectating) {
    if (code === 'ShiftLeft' || code === 'ShiftRight') { cycleSpecSpeed(); return; }
    if (code === 'Minus' || code === 'NumpadSubtract') { stepSpecSpeed(-1); return; }
    if (code === 'Equal' || code === 'NumpadAdd') { stepSpecSpeed(1); return; }
    const spIdx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(code);
    const spNum = ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6'].indexOf(code);
    if (spIdx >= 0) { setSpecSpeed(SPEC_SPEEDS[spIdx]); return; }
    if (spNum >= 0) { setSpecSpeed(SPEC_SPEEDS[spNum]); return; }
    if (code === 'Space' || code === 'ArrowRight' || code === 'KeyD') spectateNext();
    else if (code === 'ArrowLeft' || code === 'KeyA') spectatePrev();
    return;
  }
  if (!p.alive) return;
  if (p.state === 'plane') { if (code === 'Space') jumpFromPlane(p); return; }
  if ((code === 'Space' || code === 'KeyE') && p.grapple && typeof cancelGrapple === 'function') { cancelGrapple(p); return; }
  if (code === 'Space' && !game.drone && p.elev && p.state === 'ground' && towerLeap(p)) return;
  if (code === 'Space' && !game.drone && !p.vehicle && p.state === 'ground') { if (!startHop(p) && !hopAllowed() && isPlayerView(p) && hopHintTap()) { toast(Lg('점프는 2.5D 시점(V)에서 가능합니다', 'Jumping works in the 2.5D view (V)'), '#9fe7ff'); } return; }
  if (p.state !== 'ground') return;
  if (game.drone) { if (code === 'KeyE') endDrone(); return; }
  if (code === 'KeyF') { interact(); return; }
  if (code === 'KeyL') { toggleBeam(p); return; }
  if (p.vehicle) {
    if (code === 'KeyZ') { cycleScope(p); return; }
    if (typeof canDriveByVeh === 'function' && canDriveByVeh(p.vehicle)) {
      if (code === 'Digit1' || code === 'Numpad1') equip(p, 0);
      else if (code === 'Digit2' || code === 'Numpad2') equip(p, 1);
      else if (code === 'KeyQ') equip(p, p.slot === 0 ? 1 : 0);
      else if (code === 'KeyR') startReload(p);
    }
    return;
  }
  // 영혼 교환 조준 중: E 말고 다른 행동 키를 누르면 조준을 끄고 원래대로
  if (p.swapAim && code !== 'KeyE' && !/^(KeyW|KeyA|KeyS|KeyD|Arrow|Shift|Space|Tab|Escape)/.test(code)) p.swapAim = false;
  switch (code) {
    case 'KeyR': if (p.slot === 3 && p.throwType === 'cas' && p.inv.cas > 0) cycleCasMode(p); else startReload(p); break;
    case 'Digit1': case 'Numpad1': equip(p, 0); break;
    case 'Digit2': case 'Numpad2': equip(p, 1); break;
    case 'Digit3': case 'Numpad3': equip(p, 2); break;
    case 'Digit4': case 'Numpad4': if (throwTotal(p) > 0) equip(p, 3); else toast(Lg('투척물이 없습니다', 'No throwables')); break;
    case 'KeyQ': quickSwap(p); break;
    case 'KeyX': if (p.heal) { p.heal = null; Sfx.play('dry'); toast(Lg('사용 취소', 'Cancelled'), '#c5ccd6'); } break;
    case 'KeyE':
      if (!p.inv.gadget) toast(Lg('특수 장비가 없습니다', 'No gadget'), '#ff9f6b');
      else if (p.inv.gadget.id === 'swap') { p.swapAim = !p.swapAim; p.gLock = null; Sfx.play(p.swapAim ? 'lock' : 'ui'); }   // E: 대상 고르기 켜기/끄기
      else if (p.inv.gadget.id === 'grapple') {
        if ((p.gadgetCd || 0) > game.time) { Sfx.play('dry'); break; }
        p.grappleAim = !p.grappleAim; Sfx.play('ui');
      } else useGadget(p);
      break;
    case 'Digit5': case 'Numpad5': startHeal(p, 'bandage'); break;
    case 'Digit6': case 'Numpad6': startHeal(p, 'medkit'); break;
    case 'Digit7': case 'Numpad7': startHeal(p, 'soda'); break;
    case 'Digit8': case 'Numpad8': startHeal(p, 'pills'); break;
    case 'KeyH': autoHeal(p); break;
    case 'KeyG': { if (throwTotal(p) <= 0) toast(Lg('투척물이 없습니다', 'No throwables')); else startCook(p, true); break; }   // 누르고 있으면 쿠킹, 떼면 투척
    case 'KeyB': if (typeof countOwnC4 === 'function' && countOwnC4(p) > 0) detonateC4(p); break;
    case 'KeyZ': cycleScope(p); break;
  }
}
function toggleBeam(p) {
  if (!p.vehicle) return;
  if (!MUT.night && !(typeof isWeatherDark === 'function' && isWeatherDark())) { toast(Lg('하이빔은 야간전이나 어두운 시간대에만 쓸 수 있어요', 'High beams only matter at night'), '#9fe7ff'); return; }
  p.vehicle.beam = p.vehicle.beam === false;
  toast(p.vehicle.beam ? Lg('하이빔 켜짐 — 멀리 보이지만 내 위치도 드러납니다', 'High beams ON — see far, but you are visible') : Lg('하이빔 꺼짐 — 은밀하게 이동', 'High beams OFF — stealthy driving'), '#ffe08a');
  Sfx.play('ui');
}
function releaseCook() {
  if (!game.demo && player && player.alive && player.cook) { const w = aimPoint(player); releaseThrow(player, w.x, w.y); }
}
// 경기 중에 창을 닫거나 새로고침하면 브라우저 확인 창 (문구는 브라우저가 정함)
window.addEventListener('beforeunload', ev => {
  if (!player || game.demo || game.finished || !player.alive || $('menu').classList.contains('show') || (typeof RP !== 'undefined' && RP.active)) return;
  ev.preventDefault(); ev.returnValue = '';
  return '';
});
window.addEventListener('keydown', ev => {
  const t = ev.target;
  if (t && t.tagName === 'INPUT' && t.type === 'text') { if (ev.code === 'Enter' || ev.code === 'NumpadEnter') { if ($('setup').classList.contains('show')) startGame(); else quickStart('classic'); } return; }
  keys[ev.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(ev.code)) ev.preventDefault();
  if (typeof RP !== 'undefined' && RP.active) { rpKeyDown(ev.code, ev); return; }
  if (game.demo) {
    if (ev.code === 'Enter' || ev.code === 'NumpadEnter') { if ($('setup').classList.contains('show')) startGame(); else if ($('menu').classList.contains('show')) quickStart('classic'); }
    if (ev.code === 'Escape' && $('setup').classList.contains('show')) { showScreen('setup', false); showScreen('menu', true); }
    if (ev.code === 'Escape' && $('stats').classList.contains('show')) { resetArm(false); showScreen('stats', false); showScreen('menu', true); refreshRecords(); }
    if (ev.code === 'Escape' && $('replays') && $('replays').classList.contains('show')) { showScreen('replays', false); showScreen('menu', true); }
    return;
  }
  if (ev.code === 'Escape' && !game.paused && !game.overlayShown && uplinkKey('Escape')) return;
  if (ev.code === 'Escape' && !game.paused && !game.overlayShown && game.siloCam) { siloCamEnd(); return; }
  if (ev.code === 'Escape') {
    if (game.fullmap) { game.fullmap = false; return; }
    if (game.overlayShown) return;
    if (player && !player.alive && !game.spectating) return;
    togglePause(); return;
  }
  if (game.paused || game.overlayShown || ev.repeat) return;
  if (ev.code === 'KeyV') { game.view3d = !game.view3d; Store.set('view3d', game.view3d); toast(game.view3d ? Lg('2.5D 시점', '2.5D view') : Lg('2D 시점', '2D view'), '#9fe7ff'); Sfx.play('ui'); return; }
  onGameKey(ev.code);
});
window.addEventListener('keyup', ev => { keys[ev.code] = false; if (ev.code === 'KeyG' && player && player.cook && player.cook.quick) releaseCook(); });
canvas.addEventListener('mousedown', ev => {
  mouse.x = ev.clientX; mouse.y = ev.clientY;
  if (typeof RP !== 'undefined' && RP.active) { rpMouseDown(mouse.x, mouse.y, ev.button); return; }
  if (!game.demo && !game.paused && game.fullmap && player && player.silo && siloClick(mouse.x, mouse.y, ev.button)) { mouse.down = false; return; }
  if (!game.demo && !game.paused && game.siloCam) { if (ev.button === 2) siloCamEnd(); mouse.down = false; return; }   // 미사일 카메라: RMB로 복귀
  if (!game.demo && !game.paused && player && player.uplink && uplinkClick(mouse.x, mouse.y, ev.button)) { mouse.down = ev.button === 0 && !!player.uplink && player.uplink.phase === 'fire'; mouse.pressed = false; return; }
  if (!game.demo && !game.paused && cheatClick(mouse.x, mouse.y, ev.button)) { mouse.down = false; return; }
  // 영혼 교환 조준 중 LMB: 잠근 대상에게 발사 (총은 쏘지 않음)
  if (ev.button === 0 && !game.demo && !game.paused && player && player.alive && player.swapAim && player.state === 'ground' && !game.fullmap) {
    mouse.down = false;
    if (swapTarget(player)) { if (useGadget(player)) player.swapAim = false; } else toast(Lg('대상 위에 커서를 잠시 두세요', 'Hold the cursor on a target'), '#d7b3ff');
    return;
  }
  // 관전 중 LMB: 커서 아래(또는 가장 가까운) 플레이어로 관전 대상 변경
  if (ev.button === 0 && !game.demo && !game.paused && (game.spectating || (game.cheat && CHEAT.specT))) { spectatePickAt(mouse.x, mouse.y); return; }
  // 화면 아래 아이템 칸: 좌클릭 장착/사용, 우클릭 버리기 (사격보다 우선)
  if ((ev.button === 0 || ev.button === 2) && !game.demo && !game.paused && !game.overlayShown && !game.fullmap && !game.spectating && !game.drone && player && player.alive && player.state === 'ground') {
    const h = hudHitAt(mouse.x, mouse.y);
    if (h) { Sfx.init(); if (ev.button === 0) hudClick(h); else hudDrop(h, ev.shiftKey); return; }
  }
  if (ev.button === 2) {
    mouse.rdown = true;
    if (game.drone) { endDrone(); return; }
    if (player && player.grappleAim) { player.grappleAim = false; Sfx.play('ui'); return; }
    Sfx.init();
    if (typeof openWheel === 'function') openWheel(mouse.x, mouse.y);
    return;
  }
  if (ev.button !== 0) return;
  if (typeof WHEEL !== 'undefined' && WHEEL.open && typeof closeWheel === 'function') closeWheel(false);
  mouse.down = true; mouse.pressed = true;
  if (game.fullmap && !game.demo && !game.paused && cheatMapClick(mouse.x, mouse.y)) { mouse.down = false; return; }
  if (game.demo || game.paused || game.overlayShown || game.fullmap) return;
  Sfx.init();
  const p = player;
  if (game.spectating) return;
  if (!p || !p.alive) return;
  if (p.state === 'plane') { jumpFromPlane(p); return; }
  if (p.state !== 'ground' || game.drone) return;
  if (p.vehicle) { if (typeof canDriveByVeh === 'function' && canDriveByVeh(p.vehicle) && driveByGun(p)) p.trigBuf = 0.18; return; }
  if (p.grappleAim && p.inv.gadget && p.inv.gadget.id === 'grapple' && p.inv.gadget.n > 0) {
    const w = aimPoint(p), aimA = Math.atan2(w.y - p.y, w.x - p.x);
    if (useGadget(p, aimA)) p.grappleAim = false;
    mouse.down = false; return;
  }
  if (p.slot === 3) { if (!startCook(p)) p.cookBuf = true; } else p.trigBuf = 0.18;   // 투척물로 바꾼 직후 누른 클릭도 놓치지 않음
});
window.addEventListener('mouseup', ev => { if (typeof RP !== 'undefined' && RP.active) { rpMouseUp(ev.clientX, ev.clientY, ev.button); return; } if (ev.button === 2) { mouse.rdown = false; if (typeof closeWheel === 'function') closeWheel(true); return; } if (ev.button !== 0) return; mouse.down = false; if (player) player.cookBuf = false; if (!(player && player.cook && player.cook.quick)) releaseCook(); });
window.addEventListener('mousemove', ev => { mouse.x = ev.clientX; mouse.y = ev.clientY; if (typeof WHEEL !== 'undefined' && WHEEL.open && typeof updateWheelHover === 'function') updateWheelHover(mouse.x, mouse.y); if (typeof RP !== 'undefined' && RP.active) rpMouseMove(mouse.x, mouse.y); });
window.addEventListener('wheel', ev => {
  if (typeof RP !== 'undefined' && RP.active) { rpWheel(ev.deltaY); return; }
  const p = player;
  if (game.demo || game.paused || game.overlayShown || !p || !p.alive || p.state !== 'ground' || game.fullmap || game.drone) return;
  if (p.vehicle) {
    if (typeof canDriveByVeh === 'function' && canDriveByVeh(p.vehicle)) equip(p, p.slot === 0 ? 1 : 0);
    return;
  }
  if (game.cheat && ($('cheatPanel').classList.contains('show') || CHEAT.specT)) return;   // 치트 창이 열려 있으면 휠로 무기 바꾸지 않음
  p.swapAim = false;
  const now = performance.now(); if (now - lastWheel < 110) return; lastWheel = now;
  const dir = ev.deltaY > 0 ? 1 : -1; let s = p.slot;
  for (let i = 0; i < 4; i++) { s = (s + dir + 4) % 4; if ((s < 2 && p.inv.guns[s]) || s === 2 || (s === 3 && throwTotal(p) > 0)) break; }
  equip(p, s);
}, { passive: true });
canvas.addEventListener('contextmenu', ev => ev.preventDefault());
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; releaseCook(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !game.demo && !game.paused && !game.overlayShown && player && player.alive) togglePause(true);
});
window.addEventListener('resize', resize);
function gfxName(v) { return { auto: Lg('자동', 'Auto'), low: Lg('낮음', 'Low'), medium: Lg('보통', 'Medium'), high: Lg('높음', 'High') }[v]; }
function setGfx(v) {
  settings.gfx = v; Store.set('gfx', v); if (v === 'auto') { gfxAuto = 'high'; gfxWatch.t = 0; }
  resize(); syncSettingsUI(); blurActive();
}
// 자동: 게임 중 프레임 시간이 계속 길면 한 단계씩 낮춤 (올리지는 않음 — 화질이 왔다 갔다 하지 않게)
const gfxWatch = { ema: 16.7, t: 0 };
function gfxAutoTick(dtReal) {
  if (settings.gfx !== 'auto' || game.demo || game.paused || !dtReal) return;
  gfxWatch.ema += (dtReal * 1000 - gfxWatch.ema) * 0.05;
  gfxWatch.t = gfxWatch.ema > (gfxAuto === 'high' ? 21 : 26) ? gfxWatch.t + dtReal : 0;
  if (gfxWatch.t > 4 && gfxAuto !== 'low') {
    gfxAuto = gfxAuto === 'high' ? 'medium' : 'low'; gfxWatch.t = 0; gfxWatch.ema = 16.7;
    resize(); syncSettingsUI();
    toast(Lg(`화면이 버벅여 그래픽을 '${gfxName(gfxAuto)}'으로 낮췄습니다`, `Lowered graphics to ${gfxName(gfxAuto)} for smoother play`), '#9fe7ff');
  }
}
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, GFX().dpr);
  W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  buildVignette();
}

// ---------- UI ----------
function CONTROLS_PLAY(isTr) {
  const move = [
    ['WASD', Lg('이동', 'Move')],
    ['SPACE', Lg('점프 · 강하', 'Jump · drop')],
    ['SHIFT', Lg('달리기', 'Sprint')],
    [Lg('마우스', 'Mouse'), Lg('조준 · LMB 사격', 'Aim · LMB fire')],
    ['R', Lg('재장전 · CAS 전환', 'Reload · switch CAS')],
    ['1 2 3 4', Lg('무기 · 4 투척 전환', 'Weapons · 4 cycle throw')],
    ['G', Lg('즉시 투척 · 홀드 쿠킹', 'Quick-throw · cook')],
    ['RMB 홀드', Lg('전술 퀵 휠', 'Hold RMB: quick wheel')],
    ['B', Lg('점착 C4 기폭', 'Detonate C4')],
    ['Z', Lg('스코프 배율 전환', 'Cycle scope')],
  ];
  const items = [
    [Lg('LMB / RMB', 'LMB / RMB'), Lg('슬롯 사용 · 버리기', 'Use slot · drop')],
    ['5 6 7 8 / H', Lg('회복 · H 자동 회복', 'Heals · H auto-heal')],
    ['E', Lg('특수 장비 · 그래플 조준', 'Gadget · ready grapple')],
    ['X', Lg('회복 취소', 'Cancel heal')],
    ['F', Lg('줍기 · 상호작용 · 탑승·탈취', 'Loot · interact · vehicle')],
  ];
  if (isTr) items.push(['J', Lg('새 캐릭터로 다시 시작', 'Respawn fresh')]);
  const view = [
    ['M', Lg('전체 지도', 'Full map')],
    ['V', Lg('2D ↔ 2.5D 시점', '2D ↔ 2.5D view')],
    ['TAB', Lg('순위표', 'Leaderboard')],
    ['ESC', Lg('일시정지 · 설정', 'Pause · settings')],
  ];
  return [[Lg('이동 · 전투', 'MOVE & FIGHT'), move], [Lg('아이템 · 상호작용', 'ITEMS & INTERACT'), items], [Lg('화면', 'VIEW'), view]];
}
function CONTROLS_SPEC() {
  return [[Lg('관전 조작', 'SPECTATE CONTROLS'), [
    ['← → / SPACE', Lg('이전 · 다음 플레이어', 'Previous · next player')],
    ['LMB', Lg('클릭한 플레이어 관전', 'Click player to watch')],
    ['- / = · 1~6 · SHIFT', Lg('관전 배속 0.25×~8×', 'Spectate speed 0.25×–8×')],
    ['V', Lg('2D ↔ 2.5D 시점', '2D ↔ 2.5D view')],
    ['M', Lg('전체 지도', 'Full map')],
    ['TAB', Lg('순위표', 'Leaderboard')],
    ['ESC', Lg('일시정지 · 설정', 'Pause · settings')],
  ]]];
}
function CONTROLS_CTX() {
  if (!player) return CONTROLS_PLAY(false);
  if (game.spectating) return CONTROLS_SPEC();
  const view = [
    ['M', Lg('전체 지도', 'Full map')],
    ['V', Lg('2D ↔ 2.5D 시점', '2D ↔ 2.5D view')],
    ['TAB', Lg('순위표', 'Leaderboard')],
    ['ESC', Lg('일시정지 · 설정', 'Pause · settings')],
  ];
  if (player.state === 'plane') return [[Lg('비행기 강하', 'PLANE DROP'), [['SPACE / LMB', Lg('강하', 'Jump / Drop')], ['SHIFT', Lg('시간 빨리 감기', 'Fast-forward')]]], [Lg('화면', 'VIEW'), view]];
  if (player.state === 'air') return [[Lg('낙하산 조종', 'PARACHUTE'), [['WASD', Lg('방향 조종', 'Steer')], ['SHIFT', Lg('급강하', 'Dive fast')]]], [Lg('화면', 'VIEW'), view]];
  if (game.drone) return [[Lg('정찰 드론', 'RECON DRONE'), [['WASD', Lg('드론 이동', 'Fly drone')], ['E / RMB', Lg('조종 종료 · 복귀', 'Exit drone')]]], [Lg('화면', 'VIEW'), view]];
  if (game.ulCam) return [[Lg('궤도 레이저', 'ORBITAL LASER'), [['WASD', Lg('위성 시점 이동', 'Pan camera')], ['LMB 홀드', Lg('레이저 발사', 'Hold LMB fire')], ['RMB / M', Lg('구역 다시 선택', 'Re-pick zone')]]], [Lg('화면', 'VIEW'), view]];
  if (player.vehicle) {
    const v = player.vehicle, D = VEHICLES[v.type];
    const veh = [['WASD', Lg('운전 · 조종', 'Drive · steer')], ['SPACE', Lg('드리프트', 'Drift')], ['SHIFT', Lg('부스터', 'Boost')], ['F', Lg('하차', 'Exit vehicle')]];
    if (D.gun || D.wpn) veh.push(['LMB', Lg('차량 무기 발사', 'Fire vehicle weapon')]);
    else if (typeof canDriveByVeh === 'function' && canDriveByVeh(v)) {
      veh.push(['LMB', Lg('드라이브바이 사격', 'Drive-by fire')]);
      veh.push(['1 / 2 / Q / R', Lg('권총·SMG 교체 · 재장전', 'Switch pistol/SMG · reload')]);
    }
    veh.push(['Z', Lg('스코프 배율', 'Scope zoom')]);
    if (MUT.night || (typeof isWeatherDark === 'function' && isWeatherDark())) veh.push(['L', Lg('하이빔', 'High beams')]);
    return [[Lg('차량 조종', 'VEHICLE CONTROLS'), veh], [Lg('화면', 'VIEW'), view]];
  }
  return CONTROLS_PLAY(!!game.training);
}
function renderControlsHtml(groups) {
  return groups.map(g => `<div class="kgroup"><h4>${g[0]}</h4><div class="keys">${g[1].map(c => `<b>${c[0]}</b><span>${c[1]}</span>`).join('')}</div></div>`).join('');
}
const HOWTO = () => [
  ['classic', Lg('강하', 'Drop'), Lg('비행기에서 <em>SPACE</em>나 클릭으로 원하는 곳에 뛰어내려요.', 'Press <em>SPACE</em> or click to jump from the plane wherever you like.')],
  ['loot', Lg('파밍', 'Loot'), Lg('무기·방어구·회복템을 주워요. 걸어가면 자동, 필요하면 <em>F</em>.', 'Grab guns, armor and heals — walk over them or press <em>F</em>.')],
  ['zone', Lg('생존', 'Survive'), Lg('원 밖에 있으면 체력이 깎여요! <em>M</em> 지도로 안전 구역을 확인하고 차량으로 이동해요.', 'Staying outside the circle drains your health! Check the zone with <em>M</em>, drive there.')],
  ['win', Lg('우승', 'Win'), Lg('마지막까지 살아남은 1명이 승리합니다.', 'The last player standing wins.')],
];
function fillControls() {
  const menuGroups = CONTROLS_PLAY(false);
  menuGroups[2][1].push(['← →', Lg('관전 대상 전환 · LMB 선택', 'Spectate switch · LMB pick')]);
  $('ctlMenu').innerHTML = renderControlsHtml(menuGroups);
  if ($('ctlPause')) $('ctlPause').innerHTML = renderControlsHtml(CONTROLS_PLAY(false));
  $('howList').innerHTML = `<div class="how">${HOWTO().map(h => `<div><i>${svgIcon(h[0])}</i><b>${h[1]}</b><span>${h[2]}</span></div>`).join('')}</div>
    <div class="tips">${Lg('<em>SHIFT</em> 달리기 · <em>V</em> 2D/2.5D 전환 · 2.5D <em>SPACE</em> 점프 · 아이템 호버 설명 · 처음이라면 <em>훈련장</em> 추천', '<em>SHIFT</em> sprint · <em>V</em> 2D/2.5D · <em>SPACE</em> jump in 2.5D · hover items for info · try <em>Training</em> first')}</div>`;
  $('featList').innerHTML = renderChangelog();
}
function refreshPauseInfo() {
  if (!player) return;
  const isSpec = !!game.spectating, isTr = !!game.training;
  $('pAlive').textContent = countAlive(); $('pKills').textContent = player.kills; $('pTime').textContent = fmtTime(game.time);
  $('pCode').textContent = isTr ? Lg('훈련장', 'Training') : game.lastCode || '';
  if ($('pAliveBox')) $('pAliveBox').hidden = isTr;
  if ($('pKillsBox')) $('pKillsBox').hidden = isSpec;
  if ($('pCopy')) $('pCopy').hidden = isTr;
  if ($('autoLootWrap')) $('autoLootWrap').hidden = isSpec;
  if ($('pResultsBtn')) $('pResultsBtn').hidden = !isSpec;
  if ($('cheatPause')) $('cheatPause').hidden = isSpec || !settings.cheatUnlocked;
  if ($('ctlPause')) $('ctlPause').innerHTML = renderControlsHtml(CONTROLS_CTX());
  const terr = game.match ? `<span class="chip terr">${svgIcon(game.match.special || 'normal')} ${terrainName(game.match.special || 'normal')}</span>` : '';
  $('pMuts').innerHTML = terr + ((game.match && game.match.muts.length ? game.match.muts : []).map(id => { const m = MUTATORS.find(q => q.id === id); return `<span class="chip" title="${mutDesc(m)}">${svgIcon(m.id)} ${mutName(m)}</span>`; }).join('') || `<span class="chip dim">${Lg('뮤테이터 없음', 'No mutators')}</span>`);
}
function refreshRecords() {
  const S = STATS;
  $('recWins').textContent = S.wins; $('recGames').textContent = S.games; $('recKills').textContent = S.kills;
  $('recKd').textContent = (S.kills / Math.max(1, S.deaths)).toFixed(2); $('recAvg').textContent = S.finished ? '#' + (S.rankSum / S.finished).toFixed(1) : '—';
  $('recBest').textContent = S.bestKills;
  const spark = $('recSpark'); if (spark) spark.innerHTML = S.recent.slice(0, 12).reverse().map(m => `<i title="#${m.r}" style="height:${Math.max(8, (1 - (m.r - 1) / Math.max(1, m.n - 1)) * 100)}%;background:${m.w ? '#ffcf5c' : m.r <= 10 ? '#4cc9f0' : '#5d6676'}"></i>`).join('');
}
function openStats() { blurActive(); renderStats(); showScreen('menu', false); showScreen('stats', true); }
function syncSettingsUI() {
  const v = Math.round(settings.volume * 100);
  $('volRange').value = v; $('volRange2').value = v; $('volVal').textContent = v; $('volVal2').textContent = v;
  for (const id of ['gfxSeg', 'gfxSeg2']) for (const b of $(id).children) { b.classList.toggle('on', b.dataset.v === settings.gfx); b.textContent = gfxName(b.dataset.v); }   // 언어 바꿔도 맞게
  $('v3Chk').checked = !!game.view3d; $('miniLbChk').checked = !!settings.miniLb; $('autoLootChk').checked = !!settings.autoLoot;
  const ga = $('gfxAutoNote'); if (ga) ga.textContent = settings.gfx === 'auto' ? Lg('지금: ', 'Now: ') + gfxName(gfxAuto) : '';
  const off = settings.muted || settings.volume <= 0;
  for (const id of ['muteBtn', 'muteBtn2']) { const b = $(id); b.innerHTML = svgIcon(off ? 'muted' : 'sound'); b.classList.toggle('off', off); b.title = off ? Lg('소리 켜기', 'Unmute') : Lg('음소거', 'Mute'); }
  for (const id of ['volRange', 'volRange2']) $(id).classList.toggle('muted', !!settings.muted);
}
function initUI() {
  $('nameInput').value = settings.name;
  const segs = [...document.querySelectorAll('#diffSeg button, #diffSeg2 button')];
  const refreshSeg = () => segs.forEach(b => b.classList.toggle('on', b.dataset.v === settings.difficulty));
  segs.forEach(b => b.addEventListener('click', () => { settings.difficulty = b.dataset.v; Store.set('difficulty', settings.difficulty); refreshSeg(); refreshSetup(); Sfx.init(); Sfx.setEnabled(true); Sfx.play('ui'); if (game.demo) Sfx.setEnabled(false); blurActive(); }));
  refreshSeg();
  for (const b of [...$('lootSeg').children]) b.addEventListener('click', () => { settings.loot = b.dataset.v; Store.set('loot', settings.loot); Sfx.init(); Sfx.setEnabled(true); Sfx.play('ui'); if (game.demo) Sfx.setEnabled(false); refreshSetup(); blurActive(); });
  const br = $('botRange');
  br.value = settings.bots + 1; $('botVal').textContent = settings.bots + 1;
  br.addEventListener('input', () => { settings.bots = clamp(+br.value - 1, 9, 59); $('botVal').textContent = settings.bots + 1; });
  br.addEventListener('change', () => { Store.set('bots40', settings.bots); blurActive(); });
  for (const id of ['volRange', 'volRange2']) {
    $(id).addEventListener('input', () => { settings.volume = clamp(+$(id).value / 100, 0, 1); if (settings.muted && settings.volume > 0) { settings.muted = false; Store.set('muted', false); } Sfx.applyVolume(); syncSettingsUI(); });
    $(id).addEventListener('change', () => { Store.set('volume', settings.volume); blurActive(); });
  }
  // 음소거는 소리 막대 옆 스피커 버튼: 누르면 끄고 켬, 0에서 켜면 50으로
  for (const id of ['muteBtn', 'muteBtn2']) $(id).addEventListener('click', () => {
    if (settings.muted || settings.volume <= 0) { settings.muted = false; if (settings.volume <= 0) { settings.volume = 0.5; Store.set('volume', 0.5); } }
    else settings.muted = true;
    Store.set('muted', settings.muted); Sfx.applyVolume(); syncSettingsUI(); blurActive();
  });
  for (const id of ['gfxSeg', 'gfxSeg2']) {
    const box = $(id); box.innerHTML = '';
    for (const v of ['auto', 'low', 'medium', 'high']) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = gfxName(v);
      b.addEventListener('click', () => setGfx(v)); box.appendChild(b);
    }
  }
  $('autoLootChk').addEventListener('change', () => { settings.autoLoot = $('autoLootChk').checked; Store.set('autoLoot', settings.autoLoot); blurActive(); });
  $('playTimeX').addEventListener('click', () => { playShown = false; $('playTime').classList.remove('show'); blurActive(); });
  $('miniLbChk').addEventListener('change', () => { settings.miniLb = $('miniLbChk').checked; Store.set('miniLb', settings.miniLb); blurActive(); });
  const setView = v => { game.view3d = v; Store.set('view3d', v); syncSettingsUI(); blurActive(); };
  $('v3Chk').addEventListener('change', () => setView($('v3Chk').checked));
  const TABS = ['How', 'Keys', 'New'];
  const tab = (on, quiet) => { TABS.forEach((t, i) => { $('tab' + t).classList.toggle('on', i === on); $('pane' + t).classList.toggle('on', i === on); }); Store.set('menuTab', on); if (!quiet) blurActive(); };
  TABS.forEach((t, i) => $('tab' + t).addEventListener('click', () => tab(i)));
  const t0 = Store.get('menuTab', 0); tab(t0 >= 0 && t0 < 3 ? t0 : 0, true);
  fillControls();
  const btn = (id, fn) => $(id).addEventListener('click', () => { blurActive(); fn(); });
  btn('playBtn', openSetup);
  btn('playClassic', () => quickStart('classic'));
  btn('playMutation', () => quickStart('mutation'));
  btn('statsBtn', openStats);
  btn('statsBack', () => { resetArm(false); showScreen('stats', false); showScreen('menu', true); refreshRecords(); });
  btn('statsReset', resetStatsClick);
  btn('againBtn', () => startGame());
  btn('sameBtn', () => startGame(game.lastCode));
  btn('setupGo', () => startGame());
  btn('setupBack', () => { showScreen('setup', false); showScreen('menu', true); });
  btn('specPrev', spectatePrev);
  btn('copyBtn', () => copyCode(game.lastCode));
  btn('exportBtn', exportGameHtml);
  btn('pCopy', () => copyCode(game.lastCode));
  initSetupUI();
  btn('langKo', () => setLang('ko'));
  btn('langEn', () => setLang('en'));
  btn('specBtn', startSpectate);
  btn('homeBtn', goHome);
  btn('resumeBtn', () => togglePause(false));
  btn('pResultsBtn', () => { togglePause(false); showResult(); });
  btn('restartBtn', () => (game.training ? startTraining() : startGame()));
  btn('quitBtn', goHome);
  btn('specNext', () => spectateNext());
  buildSpecSpeedSeg();
  btn('specExit', showResult);
  cheatInitUI();
  if (typeof rpInitUI === 'function') rpInitUI();
  syncSettingsUI();
  refreshRecords();
}

// ---------- 매치 설정 화면 / 언어 ----------
function copyCode(code) {
  if (!code) return;
  try { if (navigator.clipboard) navigator.clipboard.writeText(code); } catch (e) { /* 무시 */ }
  toast(Lg('맵 코드 복사됨: ', 'Map code copied: ') + code, '#9fe7ff');
  for (const id of ['copyBtn', 'pCopy']) { const b = $(id); if (b) { b.innerHTML = svgIcon('check'); b.classList.add('ok'); setTimeout(() => { b.innerHTML = svgIcon('copy'); b.classList.remove('ok'); }, 1400); } }
}
const TERRAINS = ['auto', 'normal', 'twin', 'lake', 'volcano', 'archi'];
const terrainName = t => ({ auto: Lg('랜덤', 'Random'), normal: Lg('클래식', 'Classic'), twin: Lg('쌍둥이 섬', 'Twin Isles'), archi: Lg('군도', 'Archipelago'), lake: Lg('호수 섬', 'Lake Island'), volcano: Lg('화산 지대', 'Volcano') })[t];
function buildMutGrid() {
  const grid = $('mutGrid'); grid.innerHTML = '';
  for (const m of MUTATORS) {
    const b = document.createElement('button');
    b.id = 'mut_' + m.id; b.className = 'mut' + (settings.mut.includes(m.id) ? ' on' : '');
    b.innerHTML = `<i>${svgIcon(m.id)}</i><b>${mutName(m)}</b><span>${mutDesc(m)}</span>`;
    b.addEventListener('click', () => { toggleMut(m.id); blurActive(); });
    grid.appendChild(b);
  }
}
function toggleMut(id) {
  const i = settings.mut.indexOf(id);
  if (i >= 0) settings.mut.splice(i, 1); else settings.mut.push(id);
  Store.set('mutators', settings.mut); refreshSetup();
}
// ---------- 모드 ----------
const MODES = ['classic', 'mutation', 'custom', 'daily', 'training'];
const MODE_INFO = () => ({
  classic: ['classic', Lg('클래식', 'Classic'), Lg('뮤테이터 없는 정통 배틀로얄', 'Pure battle royale, no mutators')],
  mutation: ['mutation', Lg('뮤테이션', 'Mutation'), Lg('매 판 무작위 뮤테이터 2개', '2 random mutators each match')],
  custom: ['custom', Lg('커스텀', 'Custom'), Lg('지형과 뮤테이터를 직접 골라요', 'Pick terrain and mutators yourself')],
  daily: ['daily', Lg('오늘의 맵', 'Daily'), Lg('모두가 같은 섬 · 매일 바뀜', 'Same island for everyone, daily')],
  training: ['training', Lg('훈련장', 'Training'), Lg('혼자서 모든 무기와 기능 연습', 'Practice every weapon and feature solo')],
});
settings.mode = MODES.includes(Store.get('mode', '')) ? Store.get('mode', '') : (settings.mut.length ? 'custom' : 'classic');
const MUT_CONFLICTS = [['night', 'daycycle'], ['storm', 'weather']];
function mutConflicts(a, b) { return MUT_CONFLICTS.some(p => (p[0] === a && p[1] === b) || (p[1] === a && p[0] === b)); }
let mutRoll = [];
function rollMutators() {
  const first = pick(MUT_IDS);
  const rest = MUT_IDS.filter(id => id !== first && !mutConflicts(first, id));
  mutRoll = rest.length ? [first, pick(rest)] : [first];
}
function dailyMatch() {
  const sd = dailySeed(), special = specialFromSeed(sd);
  // 날짜로 정해지는 뮤테이터 1~2개 (모두 동일, 상충 뮤테이터 동시 선택 제외)
  const h = hashSeed(sd, 77), n = 1 + (h % 2), muts = [];
  let pool = MUT_IDS.slice();
  for (let k = 0; k < n && pool.length; k++) {
    const m = pool[hashSeed(sd, 80 + k) % pool.length];
    muts.push(m);
    pool = pool.filter(id => id !== m && !mutConflicts(m, id));
  }
  return { seed: sd, special, muts, code: makeCode(sd, special, mutMask(muts)) };
}
function modeMuts() { return settings.mode === 'mutation' ? mutRoll.slice() : settings.mode === 'custom' ? settings.mut.slice() : []; }
const chipsHtml = ids => ids.length ? ids.map(id => { const m = MUTATORS.find(q => q.id === id); return `<span class="chip">${svgIcon(m.id)} ${mutName(m)}</span>`; }).join('') : `<span class="chip dim">${Lg('뮤테이터 없음', 'No mutators')}</span>`;
function buildModeGrid() {
  const grid = $('modeGrid'); grid.innerHTML = '';
  const info = MODE_INFO();
  for (const m of MODES) {
    const b = document.createElement('button');
    b.id = 'mode_' + m; b.className = 'mode';
    b.innerHTML = `<i>${svgIcon(info[m][0])}</i><b>${info[m][1]}</b><span>${info[m][2]}</span>`;
    b.addEventListener('click', () => setMode(m));
    grid.appendChild(b);
  }
}
function setMode(m) { settings.mode = m; Store.set('mode', m); if (m === 'mutation' && !mutRoll.length) rollMutators(); refreshSetup(); blurActive(); }
function refreshSetup() {
  const mode = settings.mode, daily = mode === 'daily';
  for (const m of MODES) { const b = $('mode_' + m); if (b && b.classList) b.classList.toggle('on', m === mode); $('mp_' + m).classList.toggle('on', m === mode); }
  for (const m of MUTATORS) { const b = $('mut_' + m.id); if (b && b.classList) b.classList.toggle('on', settings.mut.includes(m.id)); }
  for (const t of TERRAINS) { const b = $('terr_' + t); if (b) { b.textContent = terrainName(t); b.classList.toggle('on', settings.terrain === t); } }
  $('mutCount').textContent = settings.mut.length ? `${settings.mut.length} / ${MUT_IDS.length}` : '';
  const allOn = settings.mut.length === MUT_IDS.length;
  $('mutAll').textContent = allOn ? Lg('모두 끄기', 'Turn all off') : Lg('모두 켜기', 'Turn all on');
  $('classicDesc').textContent = Lg('정통 배틀로얄. 지형은 아래에서 고를 수 있어요.', 'Classic battle royale. Choose the terrain below.');
  if (mode === 'mutation' && !mutRoll.length) rollMutators();
  $('rollChips').innerHTML = chipsHtml(mutRoll);
  const dm = dailyMatch();
  $('dailyCode').textContent = dm.code; $('dailyChips').innerHTML = `<span class="chip dim">${terrainName(dm.special)}</span>` + chipsHtml(dm.muts);
  const tr = mode === 'training', custom = mode === 'custom';
  $('terrField').style.display = daily || tr ? 'none' : '';
  // 난이도: 커스텀에서는 봇만, 나머지 모드에서는 봇과 아이템 양·질을 함께 정함
  $('lootField').style.display = custom ? '' : 'none';
  $('diffTitle').textContent = custom ? Lg('봇 난이도', 'BOT DIFFICULTY') : Lg('난이도', 'DIFFICULTY');
  const lootTxt = { easy: Lg('아이템 풍부', 'rich loot'), normal: Lg('아이템 보통', 'normal loot'), hard: Lg('아이템 부족', 'scarce loot') }[settings.difficulty];
  $('diffHint').textContent = custom || tr ? '' : daily ? Lg('봇 실력만 바뀝니다 (오늘의 맵은 아이템이 모두 같음)', 'Bot skill only (daily map loot is the same for everyone)') : Lg(`봇 실력과 함께 바뀜 · 지금: ${lootTxt}`, `Also sets loot · now: ${lootTxt}`);
  for (const b of $('lootSeg').children) b.classList.toggle('on', b.dataset.v === settings.loot);
  $('diffHint').style.display = $('diffHint').textContent ? '' : 'none';
  $('seedBox').style.display = daily || tr ? 'none' : '';
  $('setupGo').innerHTML = tr ? Lg('훈련 시작 <small>Enter</small>', 'Start training <small>Enter</small>') : Lg('출격 <small>Enter</small>', 'Deploy <small>Enter</small>');
  const p = parseCode($('seedInput').value);
  $('seedHint').textContent = p ? Lg(`이 코드의 섬으로 시작${p.special ? ' · 지형: ' + terrainName(p.special) : ''}${p.mask !== null ? ' · 코드의 뮤테이터가 모드보다 우선' : ''}`, `Uses this island${p.special ? ' · terrain: ' + terrainName(p.special) : ''}${p.mask !== null ? " · the code's mutators override the mode" : ''}`)
    : ($('seedInput').value.trim() ? Lg('코드 형식이 올바르지 않아요 — 비우면 무작위 섬', 'Invalid code — leave empty for a random island') : Lg('비워 두면 매번 새로운 무작위 섬이 생성됩니다', 'Leave empty for a brand-new random island'));
  // 요약
  const usingCode = !daily && p;
  const terr = daily ? dm.special : usingCode && p.special ? p.special : settings.terrain;
  const muts = daily ? dm.muts : usingCode && p.mask !== null ? maskMuts(p.mask) : modeMuts();
  if (tr) { $('setupSummary').innerHTML = Lg('전용 훈련 기지 · 보급 무한 · 쓰러지면 부활 · <b>기록에 남지 않음</b>', 'Dedicated base · unlimited supplies · respawn · <b>not recorded</b>'); return; }
  $('setupSummary').innerHTML = `${Lg('지형', 'Terrain')} <b>${terrainName(terr)}</b> · ${Lg('뮤테이터', 'Mutators')} <b>${muts.length ? muts.map(id => mutName(MUTATORS.find(q => q.id === id))).join(', ') : Lg('없음', 'none')}</b>${usingCode ? ' · ' + Lg('맵 코드', 'code') + ' <b>' + $('seedInput').value.toUpperCase() + '</b>' : ''}`;
}
function initSetupUI() {
  settings.mut = settings.mut.filter(id => MUT_IDS.includes(id));
  buildModeGrid(); buildMutGrid(); rollMutators();
  for (const t of TERRAINS) $('terr_' + t).addEventListener('click', () => { settings.terrain = t; Store.set('terrain', t); refreshSetup(); blurActive(); });
  $('seedInput').addEventListener('input', refreshSetup);
  $('seedRand').addEventListener('click', () => { const sd = randomSeed(); $('seedInput').value = seedToStr(sd); refreshSetup(); blurActive(); });
  $('seedClear').addEventListener('click', () => { $('seedInput').value = ''; refreshSetup(); blurActive(); });
  $('rollBtn').addEventListener('click', () => { rollMutators(); refreshSetup(); blurActive(); });
  $('mutRandom').addEventListener('click', () => { settings.mut = shuffle(MUT_IDS.slice()).slice(0, 2); Store.set('mutators', settings.mut); refreshSetup(); blurActive(); });
  $('mutAll').addEventListener('click', () => { settings.mut = settings.mut.length === MUT_IDS.length ? [] : MUT_IDS.slice(); Store.set('mutators', settings.mut); refreshSetup(); blurActive(); });
}
function applyLangDom() {
  const en = settings.lang === 'en';
  for (const el of document.querySelectorAll('[data-en]')) {
    if (!el.dataset || el.dataset.en === undefined) continue;
    if (el.dataset.ko === undefined) el.dataset.ko = el.innerHTML;
    el.innerHTML = en ? el.dataset.en : el.dataset.ko;
  }
  for (const el of document.querySelectorAll('[data-ph-en]')) {
    if (!el.dataset || el.dataset.phEn === undefined) continue;
    if (el.dataset.phKo === undefined) el.dataset.phKo = el.placeholder;
    el.placeholder = en ? el.dataset.phEn : el.dataset.phKo;
  }
  $('langKo').classList.toggle('on', !en); $('langEn').classList.toggle('on', en);
  document.title = 'HTMLsurviv v' + VERSION;
  fillControls(); buildModeGrid(); buildMutGrid(); refreshSetup(); refreshRecords();
  if ($('stats').classList.contains('show')) renderStats();
  setVerTag($('verTag'));
  applyIcons();
  if (typeof syncSettingsUI === 'function' && $('gfxSeg').children.length) syncSettingsUI();
}
// 버전 표시 (6.6.6에는 작은 십자가)
function setVerTag(el) {
  if (!el) return;
  el.innerHTML = 'v' + VERSION + (VERSION === '6.6.6' ? ' <svg viewBox="0 0 10 14" width="7" height="10" style="vertical-align:-1px;opacity:.8"><path d="M5 0v14M1 4.5h8" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>' : '');
}
// 메인 메뉴: 지금 실행 중인 게임을 HTML 파일 하나로 내려받기 (이름은 htmlsurviv-v버전.html)
function exportFileName() { return `htmlsurviv-v${VERSION}.html`; }
function exportGameHtml() {
  if (!PAGE_HTML) { toast(Lg('이 환경에서는 저장할 수 없습니다', 'Saving is not available here'), '#ff9f6b'); return; }
  try {
    const url = URL.createObjectURL(new Blob([PAGE_HTML], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = exportFileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    Sfx.play('ui');
  } catch (e) { toast(Lg('저장하지 못했습니다', 'Could not save the file'), '#ff9f6b'); }
}
// 버튼 안 아이콘과 아이콘 전용 버튼의 툴팁 (언어가 바뀔 때마다 다시)
function applyIcons() {
  const slots = [['icClassic', 'classic'], ['icMutation', 'mutation'], ['icModes', 'sliders'], ['icExport', 'download']];
  { const b = $('exportBtn'); if (b) b.title = Lg('이 게임을 HTML 파일 하나로 내려받기', 'Download this game as a single HTML file'); }
  for (const [id, ic] of slots) { const el = $(id); if (el) el.innerHTML = svgIcon(ic); }
  const btns = [['copyBtn', 'copy', Lg('맵 코드 복사', 'Copy map code')], ['pCopy', 'copy', Lg('맵 코드 복사', 'Copy map code')],
    ['specPrev', 'chevL', Lg('이전 플레이어 (←)', 'Previous player (←)')], ['specNext', 'chevR', Lg('다음 플레이어 (→ / SPACE)', 'Next player (→ / SPACE)')]];
  { const c = $('cheatOpen'); if (c) { const t = Lg('치트 패널 열기 (~)', 'Open cheat panel (~)'); c.title = t; if (c.setAttribute) c.setAttribute('aria-label', t); } }
  for (const [id, ic, tip] of btns) { const el = $(id); if (el) { if (!el.classList.contains('ok')) el.innerHTML = svgIcon(ic); el.title = tip; if (el.setAttribute) el.setAttribute('aria-label', tip); } }
  if (typeof rpApplyIconSlots === 'function') rpApplyIconSlots();
}
function setLang(l) { settings.lang = l; Store.set('lang', l); applyLangData(); applyLangDom(); if (game.paused) refreshPauseInfo(); if (game.spectating) updateSpecBar(); if (typeof rpUpdateTitle === 'function') rpUpdateTitle(); if (typeof rpRefreshLibrary === 'function' && $('replays') && $('replays').classList.contains('show')) rpRefreshLibrary(); blurActive(); }

// ---------- 루프 ----------
// 연속 플레이 알림: 페이지를 연 뒤 15분마다, X를 누르기 전까지 분이 계속 늘어남 (30분 이상 적색 강조 + 큰 알림음)
const PLAY_T0 = typeof performance !== 'undefined' ? performance.now() : 0;
let playNext = 15, playShown = false;
function tickPlayTime(now) {
  const min = Math.floor((now - PLAY_T0) / 60000), el = $('playTime'), over30 = min >= 30;
  if (min >= playNext) {
    playNext = (Math.floor(min / 15) + 1) * 15;
    playShown = true;
    el.classList.add('show');
    el.classList.toggle('over30', over30);
    Sfx.init(); Sfx.setEnabled(true);
    Sfx.play(over30 ? 'playtimeWarn' : 'playtime', null, null, over30 ? 1.35 : 1);
    if (game.demo) setTimeout(() => { if (game.demo) Sfx.setEnabled(false); }, 1300);
  }
  if (playShown) {
    el.classList.toggle('over30', over30);
    $('playTimeTxt').innerHTML = Lg(`<b>${min}분</b>째 플레이하고 있습니다 · 과도한 게임은 일상생활에 지장을 줄 수 있습니다`, `You've been playing for <b>${min} min</b> · Too much gaming can get in the way of daily life`);
  }
}
function frame(now) {
  tickPlayTime(now);
  requestAnimationFrame(frame);
  let dtReal = (now - lastFrame) / 1000; lastFrame = now;
  if (!(dtReal > 0)) dtReal = 0;
  if (dtReal > 0.05) dtReal = 0.05;
  cheatFrame(dtReal);
  if (!game.demo && world) gfxAutoTick(dtReal);
  // 슬로우 모션: 앞부분은 깊게, 끝에서 부드럽게 원래 속도로
  if (game.slowT > 0) { game.slowT -= dtReal; const k = clamp(game.slowT / Math.min(0.6, game.slowMax || 0.6), 0, 1); game.timeScale = game.slowT > 0 ? lerp(1, game.slowScale, k) : 1; } else game.timeScale = 1;
  if (typeof tickAdrenalinePlayer === 'function') game.timeScale = Math.min(game.timeScale, tickAdrenalinePlayer(dtReal));
  if (typeof tickWheel === 'function') game.timeScale = Math.min(game.timeScale, tickWheel(dtReal));
  try {
    if (typeof RP !== 'undefined' && RP.active && world) {
      rpTick(dtReal);
      render(dtReal);
      drawHUD();
      if (keys.Tab && world && !game.fullmap) drawLeaderboard();
    } else {
      if (!game.paused && world) {
        const sp = game.spectating && !game.paused ? (game.specSpeed || 1) : 1;
        const spSteps = sp > 1 ? Math.ceil(sp) : 1;
        const dt = dtReal * game.timeScale * (sp / spSteps) * (game.cheat && !game.demo ? game.cheat.ts : 1);
        // 비행기 SHIFT / 관전 고배속 시 같은 dt로 여러 번 돌려 물리 안정성 유지
        const ff = planeFastForward() * spSteps;
        for (let i = 0; i < ff; i++) { update(dt); updateMisc(dt, dtReal); }
        if (!game.demo) { flowUpdate(dtReal); updateHud(dtReal); }
      }
      render(game.paused ? 0 : dtReal);
      if (!game.demo) { drawHUD(); if (keys.Tab && player && world && !game.fullmap) drawLeaderboard(); }   // 순위표는 모든 HUD 위에
    }
  } catch (err) {
    if (errCount++ < 5) console.error(err);
  }
  mouse.pressed = false;
}
function boot() {
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches) { const t = document.querySelector('.tip'); if (t) t.innerHTML += Lg('<br><em>※ 이 게임은 키보드와 마우스가 필요합니다.</em>', '<br><em>※ This game needs a keyboard and mouse.</em>'); }
  game.view3d = !!Store.get('view3d', false);
  applyLangData();
  buildAssets();
  resize();
  initUI();
  applyLangDom();
  const rpRes = typeof rpDetectEmbedded === 'function' ? rpDetectEmbedded() : false;
  if (rpRes === true) {
    showScreen('menu', false);
  } else if (rpRes && typeof rpRes.then === 'function') {
    showScreen('menu', false);
    rpRes.then(ok => { if (!ok) { showScreen('menu', true); startDemo(); } });
  } else {
    startDemo();
  }
  const ld = $('loading'); if (ld) ld.remove();
  lastFrame = performance.now();
  requestAnimationFrame(frame);
}
boot();
