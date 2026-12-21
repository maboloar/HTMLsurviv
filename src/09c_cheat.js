// ================= 치트 모드 (숨김 · 디버그용) =================
// 해금: 메인 화면 버전 표시를 연속 3번 클릭 (클릭 사이 0.6초 이내). 다시 3번이면 숨김.
const CHEAT = { pick: null, specT: null, god: false, ammo: false, onehit: false, noclip: false, invis: false, speed: 1, freeze: false, ts: 1, mapTp: true, aiFreeze: false, zoneHold: false, esp: false, aiDebug: false, fps: false };
settings.cheatUnlocked = !!Store.get('cheatUnlocked', false);
settings.cheatOn = settings.cheatUnlocked && !!Store.get('cheatOn', false);
// 버전 표시 연속 3번
const CHEAT_SEQ = ['ver', 'ver', 'ver'];
let cheatSeq = [], cheatSeqT = 0, cheatTab = 'gun', fpsAcc = { n: 0, t: 0, fps: 0 };

function cheatTap(k) {
  const now = performance.now();
  if (cheatSeq.length && now - cheatSeqT > 600) cheatSeq = [];
  if (CHEAT_SEQ[cheatSeq.length] === k) {
    cheatSeqT = now;
    cheatSeq.push(k);
    if (cheatSeq.length === CHEAT_SEQ.length) { cheatSeq = []; cheatToggleUnlock(); }
  } else {
    cheatSeq = k === CHEAT_SEQ[0] ? [k] : [];
    cheatSeqT = now;
  }
}
function cheatToggleUnlock() {
  settings.cheatUnlocked = !settings.cheatUnlocked;
  if (!settings.cheatUnlocked) settings.cheatOn = false;
  Store.set('cheatUnlocked', settings.cheatUnlocked); Store.set('cheatOn', settings.cheatOn);
  const v = $('verTag');
  v.textContent = settings.cheatUnlocked ? Lg('개발자 모드', 'DEV MODE') : Lg('숨김', 'HIDDEN');
  v.classList.add('flip');
  setTimeout(() => { setVerTag(v); v.classList.remove('flip'); }, 1600);
  Sfx.init(); Sfx.setEnabled(true); Sfx.play(settings.cheatUnlocked ? 'cheat' : 'ui'); if (game.demo) setTimeout(() => { if (game.demo) Sfx.setEnabled(false); }, 600);
  cheatSyncUI();
}
function cheatInitUI() {
  $('verTag').addEventListener('click', () => { cheatTap('ver'); const v = $('verTag'); v.classList.remove('tap'); void v.offsetWidth; v.classList.add('tap'); });   // 누를 때 살짝 반응
  $('logoS').addEventListener('click', () => cheatTap('surv'));
  $('logoH').addEventListener('click', () => cheatTap('html'));
  // 다른 곳을 누르면 조합이 끊김
  $('menu').addEventListener('click', ev => { const t = ev.target; if (t && t.closest && !t.closest('#verTag, #logoS, #logoH')) cheatSeq = []; });
  for (const id of ['cheatChk', 'cheatChk2']) $(id).addEventListener('change', () => { cheatSet($(id).checked); blurActive(); });
  $('cheatOpen').addEventListener('click', () => { togglePause(false); cheatPanel(true); });
  cheatSyncUI();
}
function cheatSet(on) {
  settings.cheatOn = !!on && settings.cheatUnlocked; Store.set('cheatOn', settings.cheatOn);
  if (!game.demo && player) {
    game.cheat = settings.cheatOn ? CHEAT : null;
    if (settings.cheatOn) game.cheated = true;
    else cheatPanel(false);
  }
  cheatSyncUI();
}
function cheatSyncUI() {
  const u = settings.cheatUnlocked;
  for (const id of ['cheatRow', 'cheatPause']) $(id).hidden = !u;
  $('cheatChk').checked = settings.cheatOn; $('cheatChk2').checked = settings.cheatOn;
  $('cheatOpen').hidden = !settings.cheatOn;
}
function cheatKey(code) {
  if (!game.cheat) return false;
  if (code === 'Backquote') { cheatPanel(!$('cheatPanel').classList.contains('show')); return true; }
  if (CHEAT.specT) {
    if (code === 'ArrowLeft' || code === 'ArrowRight') { cheatSpecNext(code === 'ArrowRight' ? 1 : -1); return true; }
    if (code === 'KeyP') { cheatPossess(); return true; }
    if (code === 'Backspace') { cheatSpec(false); return true; }
  }
  if (CHEAT.pick && code === 'Escape') { CHEAT.pick = null; toast(Lg('선택 취소', 'Cancelled')); return true; }
  return false;
}

// ---------- 패널 ----------
const CHEAT_TABS = () => [['gun', Lg('총기', 'Guns')], ['throw', Lg('투척', 'Throw')], ['gear', Lg('회복·장비', 'Heal·gear')], ['gadget', Lg('특수', 'Gadgets')], ['veh', Lg('차량', 'Vehicles')]];
function cheatItems(tab) {
  if (tab === 'gun') return GUN_KEYS.map(id => [GUNS[id].name, () => cheatGive({ kind: 'gun', id, mag: GUNS[id].mag })]);
  if (tab === 'throw') return THROW_KEYS.map(id => [THROWS[id].name, () => cheatGive({ kind: 'throw', id, n: capOf(player, id) })]);
  if (tab === 'gear') return [...HEAL_KEYS.map(id => [HEALS[id].name, () => cheatGive({ kind: 'heal', id, n: capOf(player, id) })]),
    ...['helmet', 'vest', 'pack'].map(id => [Lg({ helmet: '헬멧', vest: '조끼', pack: '배낭' }[id], { helmet: 'Helmet', vest: 'Vest', pack: 'Pack' }[id]) + ' 3', () => cheatGive({ kind: 'gear', id, lv: 3 })]),
    ...[2, 4, 8].map(lv => [Lg(`스코프 ${lv}배`, `Scope ${lv}x`), () => cheatGive({ kind: 'scope', lv })]),
    ...Object.keys(MELEE).filter(k => k !== 'fists').map(id => [MELEE[id].name, () => cheatGive({ kind: 'melee', id })])];
  if (tab === 'gadget') return GADGET_KEYS.map(id => [GADGETS[id].name, () => cheatGive({ kind: 'gadget', id, n: GADGETS[id].charges })]);
  return Object.keys(VEHICLES).map(t => [VEHICLES[t].name, () => cheatVehicle(t)]);
}
function cheatPanel(open) {
  const el = $('cheatPanel');
  if (!open || !game.cheat || game.demo) { el.classList.remove('show'); return; }
  cheatRender();
  el.classList.add('show');
}
function cheatRender() {
  const el = $('cheatPanel'), C = CHEAT;
  const tg = (k, label) => `<button class="ct${C[k] ? ' on' : ''}" data-t="${k}">${label}</button>`;
  const sg = (k, vals) => `<div class="cseg">${vals.map(([v, l]) => `<button class="${C[k] === v ? 'on' : ''}" data-s="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const ac = (id, label) => `<button class="ca" data-a="${id}">${label}</button>`;
  el.innerHTML = `
    <div class="chead"><b>${Lg('치트', 'CHEATS')}</b><span>${Lg('` 키로 닫기 · 이 판은 기록되지 않음', '` to close · this match is not recorded')}</span><button class="cx" data-a="close">×</button></div>
    <h5>${Lg('플레이어', 'PLAYER')}</h5>
    <div class="cgrid">${tg('god', Lg('무적', 'God mode'))}${tg('ammo', Lg('무한 탄약', 'Infinite ammo'))}${tg('onehit', Lg('한 방', 'One-hit kill'))}${tg('noclip', Lg('벽 통과', 'No-clip'))}${tg('invis', Lg('봇에게 안 보임', 'Invisible to bots'))}</div>
    <div class="crow"><span>${Lg('이동 속도', 'Speed')}</span>${sg('speed', [[1, '1×'], [1.5, '1.5×'], [2, '2×'], [3, '3×']])}</div>
    <div class="cgrid">${ac('heal', Lg('체력·부스트 가득', 'Full HP & boost'))}${ac('kit', Lg('최고 장비 한 벌', 'Best loadout'))}${ac('nades', Lg('모든 투척물', 'All throwables'))}</div>
    <h5>${Lg('시간', 'TIME')}</h5>
    <div class="cgrid">${tg('freeze', Lg('시간 정지 (나만 움직임)', 'Time freeze (only you move)'))}</div>
    <div class="crow"><span>${Lg('속도', 'Rate')}</span>${sg('ts', [[0.25, '¼'], [0.5, '½'], [1, '1×'], [2, '2×']])}</div>
    <h5>${Lg('순간이동', 'TELEPORT')}</h5>
    <div class="cgrid">${tg('mapTp', Lg('지도(M) 클릭으로 이동', 'Click the map (M) to go'))}${ac('tpCursor', Lg('클릭한 곳으로', 'To where I click'))}${ac('tpEnemy', Lg('가장 가까운 적에게', 'To nearest enemy'))}${ac('tpZone', Lg('안전 구역 중심으로', 'To zone centre'))}</div>
    <h5>${Lg('아이템 소환', 'SPAWN ITEMS')}</h5>
    <div class="ctabs">${CHEAT_TABS().map(([k, l]) => `<button class="${cheatTab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
    <div class="citems">${cheatItems(cheatTab).map(([l], i) => `<button data-i="${i}">${l}</button>`).join('')}</div>
    <h5>${Lg('월드', 'WORLD')}</h5>
    <div class="cgrid">${ac('bot', Lg('봇 소환 (클릭 위치)', 'Spawn bot (click spot)'))}${ac('killNear', Lg('가장 가까운 봇 처치', 'Kill nearest bot'))}${ac('killAll', Lg('모든 봇 처치', 'Kill all bots'))}${tg('aiFreeze', Lg('봇 정지', 'Freeze bots'))}
      ${ac('drop', Lg('보급 투하 (근처)', 'Airdrop nearby'))}${tg('zoneHold', Lg('자기장 멈춤', 'Hold the zone'))}${ac('zoneNext', Lg('자기장 다음 단계', 'Advance the zone'))}
      ${ac('meteor', Lg('유성우', 'Meteors'))}${ac('laser', Lg('궤도 레이저', 'Orbital laser'))}${ac('balloon', Lg('보급 기구', 'Supply balloon'))}${ac('cas', Lg('공습 (클릭 위치)', 'Air strike (click spot)'))}</div>
    <h5>${Lg('관전 · 빙의', 'SPECTATE · POSSESS')}</h5>
    <div class="cgrid">${ac('spec', CHEAT.specT ? Lg('관전 끝내기', 'Stop spectating') : Lg('관전 시작', 'Start spectating'))}${ac('specNext', Lg('다음 대상', 'Next target'))}${ac('possess', Lg('관전 대상에 빙의', 'Possess target'))}</div>
    <h5>${Lg('보기', 'VIEW')}</h5>
    <div class="cgrid">${tg('esp', Lg('적·지뢰 투시', 'ESP: enemies & mines'))}${tg('aiDebug', Lg('봇 생각 보기', 'Show bot AI'))}${tg('fps', Lg('FPS 표시', 'Show FPS'))}</div>`;
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    Sfx.play('ui');
    if (b.dataset.t) { C[b.dataset.t] = !C[b.dataset.t]; game.cheated = true; }
    else if (b.dataset.s) C[b.dataset.s] = +b.dataset.v;
    else if (b.dataset.tab) cheatTab = b.dataset.tab;
    else if (b.dataset.i !== undefined) { const it = cheatItems(cheatTab)[+b.dataset.i]; if (it) it[1](); }
    else if (b.dataset.a) cheatAction(b.dataset.a);
    b.blur();
    if (el.classList.contains('show')) cheatRender();
  };
}

// ---------- 동작 ----------
function cheatCursor() { return screenToWorld(mouse.x, mouse.y); }
// ---------- 클릭 위치 지정: 버튼 → 커서가 바뀜 → 화면이나 지도(M)를 한 번 더 클릭 ----------
function cheatPick(kind) {
  CHEAT.pick = kind; cheatPanel(false);
  const nm = { tp: Lg('순간이동', 'Teleport'), bot: Lg('봇 소환', 'Spawn bot'), cas: Lg('공습', 'Air strike') }[kind];
  toast(Lg(`${nm}: 화면이나 지도(M)에서 LMB로 위치 선택 · RMB/ESC 취소`, `${nm}: LMB a spot on screen or the map (M) · RMB/ESC cancels`), '#c9b3ff');
}
// 지도 좌표 → 월드 좌표 (지도가 열려 있지 않거나 지도 밖이면 null)
function cheatMapPoint(mx, my) {
  if (!game.fullmap) return null;
  const MR = siloMapRect(), S = MR.S, x = MR.x, y = MR.y;
  if (mx < x || my < y || mx > x + S || my > y + S) return null;
  return { x: (mx - x) / S * WORLD, y: (my - y) / S * WORLD };
}
// 마우스 클릭 처리: 소비했으면 true
function cheatClick(mx, my, button) {
  if (!game.cheat || !CHEAT.pick) return false;
  if (button === 2) { CHEAT.pick = null; toast(Lg('선택 취소', 'Cancelled')); return true; }
  const w = game.fullmap ? cheatMapPoint(mx, my) : screenToWorld(mx, my);
  if (!w) return true;
  const k = CHEAT.pick; CHEAT.pick = null; game.cheated = true;
  const x = clamp(w.x, 100, WORLD - 100), y = clamp(w.y, 100, WORLD - 100);
  if (k === 'tp') cheatTeleport(x, y);
  else if (k === 'bot') cheatAction('botAt', { x, y });
  else if (k === 'cas') startStrike(x, y, player, player.casMode || 0, player.angle);
  game.fullmap = false;
  return true;
}
// ---------- 관전 · 빙의 ----------
function cheatSpecList() { return entities.filter(e => e.alive && e !== player && !e.dummy && e.state !== 'plane'); }
function cheatSpec(on) {
  if (!on) { CHEAT.specT = null; toast(Lg('관전 종료 — 내 캐릭터로 복귀', 'Spectating off — back to you'), '#c9b3ff'); return; }
  const L = cheatSpecList(); if (!L.length) { toast(Lg('관전할 대상이 없습니다', 'Nobody to spectate')); return; }
  const p = player; L.sort((a, b) => dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y));
  CHEAT.specT = L[0]; cheatPanel(false);
  toast(Lg('관전 중 — ←/→ 대상 변경 · P 빙의 · Backspace 복귀', 'Spectating — ←/→ switch · P possess · Backspace return'), '#c9b3ff');
}
function cheatSpecNext(dir) {
  const L = cheatSpecList(); if (!L.length) return;
  if (!CHEAT.specT) { cheatSpec(true); return; }
  const i = L.indexOf(CHEAT.specT); CHEAT.specT = L[(i + dir + L.length) % L.length];
}
// 관전 대상의 몸을 차지: 원래 몸은 그 봇의 AI가 맡음
function cheatPossess() {
  const t = CHEAT.specT, p = player;
  if (!t || !t.alive || !p) { toast(Lg('먼저 관전할 대상을 고르세요', 'Pick someone to spectate first')); return; }
  for (const f of ['name', 'isBot', 'ai', 'kills', 'dmg']) { const v = t[f]; t[f] = p[f]; p[f] = v; }
  if (!p.ai) p.ai = makeAI();
  resetAITransient(p.ai); t.ai = null; t.heal = null; t.cook = null; t.moveX = t.moveY = 0;
  if (game.training && TRAIN && t.trBot) { t.trBot = false; t.noDrop = false; p.trBot = true; p.noDrop = true; const i = TRAIN.bots.indexOf(t); if (i >= 0) TRAIN.bots[i] = p; }
  player = t; CHEAT.specT = null; game.cheated = true;
  spawnP({ kind: 'ring', x: t.x, y: t.y, life: 0.6, size: 10, size2: 110, color: 'rgba(194,125,255,0.9)', width: 5, layer: 1 });
  Sfx.play('swap'); toast(Lg('빙의 완료 — 이제 이 캐릭터를 조종합니다', 'Possessed — you control this body now'), '#c9b3ff');
}
function cheatGive(item) {
  const p = player; if (!p || !p.alive) return;
  const a = p.angle, L = spawnLootItem(p.x + Math.cos(a) * 34, p.y + Math.sin(a) * 34, item, false);
  if (p.state === 'ground' && !p.vehicle) { const r = takeLoot(p, L, true); if (r) afterTake(p, L, r); }
}
function cheatVehicle(type) {
  const p = player, a = p.angle, x = clamp(p.x + Math.cos(a) * 130, 100, WORLD - 100), y = clamp(p.y + Math.sin(a) * 130, 100, WORLD - 100);
  vehicles.push(makeVehicle(type, x, y, a));
}
function cheatTeleport(x, y) {
  const p = player; if (!p || !p.alive) return;
  x = clamp(x, 60, WORLD - 60); y = clamp(y, 60, WORLD - 60);
  if (p.vehicle) { const v = p.vehicle; v.x = x; v.y = y; v.vx = v.vy = v.fwd = 0; }
  else { if (p.elev) descendTower(p); p.x = x; p.y = y; p.vx = p.vy = p.kx = p.ky = 0; if (p.state === 'ground' && !CHEAT.noclip) resolveEntity(p); }
  cam.x = x; cam.y = y; prebakeTiles(x, y, tileLod, 3);
  for (let i = 0; i < 12; i++) spawnP({ kind: 'spark', x, y, vx: rand(-200, 200), vy: rand(-200, 200), drag: 3, life: 0.4, size: 3, color: '#c9b3ff', layer: 1 });
  Sfx.play('cheat');
}
function cheatBots() { return entities.filter(e => e.alive && e !== player && !e.dummy); }
function cheatAction(id, at) {
  const p = player; if (!p) return;
  game.cheated = true;
  switch (id) {
    case 'close': cheatPanel(false); break;
    case 'heal': p.hp = 100; p.boost = 100; p.stamLv = 3; p.stam = 100; p.exhausted = false; hud.hpLag = 100; break;
    case 'kit': {
      for (const [i, id2] of [[0, 'm416'], [1, GUNS.awm ? 'awm' : 'kar98']].filter(q => GUNS[q[1]])) p.inv.guns[i] = { id: id2, mag: GUNS[id2].mag, reloadT: 0, reloadMax: 1 };
      p.inv.helmet = 3; p.inv.vest = 3; p.inv.pack = 3; p.inv.scopes = [1, 2, 4, 8]; p.inv.scope = 4; p.inv.melee = 'pan';
      for (const k of AMMO_KEYS) p.inv.ammo[k] = capOf(p, k);
      for (const k of HEAL_KEYS) p.inv[k] = capOf(p, k);
      toast(Lg('최고 장비 지급', 'Best loadout given'), '#c9b3ff'); break;
    }
    case 'nades': for (const k of THROW_KEYS) p.inv[k] = capOf(p, k); toast(Lg('모든 투척물 지급', 'All throwables given'), '#c9b3ff'); break;
    case 'tpCursor': cheatPick('tp'); break;
    case 'tpEnemy': { let best = null, bd = Infinity; for (const e of cheatBots()) { const d = dist2(e.x, e.y, p.x, p.y); if (d < bd && e.state === 'ground') { bd = d; best = e; } } if (best) cheatTeleport(best.x - 180, best.y); break; }
    case 'tpZone': cheatTeleport(zone.x, zone.y); break;
    case 'bot': cheatPick('bot'); break;
    case 'spec': cheatSpec(!CHEAT.specT); cheatRender(); break;
    case 'specNext': cheatSpecNext(1); break;
    case 'possess': cheatPossess(); break;
    case 'botAt': {
      const w = at, names = shuffle(botNames()), b = makeEntity(names[0] + '_' + randi(1, 99), true);
      b.state = 'ground'; b.x = clamp(w.x, 100, WORLD - 100); b.y = clamp(w.y, 100, WORLD - 100); resolveEntity(b); giveStarter(b);
      entities.push(b); break;
    }
    case 'killNear': { let best = null, bd = Infinity; for (const e of cheatBots()) { const d = dist2(e.x, e.y, p.x, p.y); if (d < bd) { bd = d; best = e; } } if (best) { if (best.state !== 'ground') best.state = 'ground'; killEntity(best, p, Lg('치트', 'Cheat')); } break; }
    case 'killAll': for (const e of cheatBots()) { if (e.state !== 'ground') { e.state = 'ground'; e.x = clamp(e.x, 100, WORLD - 100); e.y = clamp(e.y, 100, WORLD - 100); } killEntity(e, null, Lg('치트', 'Cheat')); } break;
    case 'drop': { const z = { nx: zone.nx, ny: zone.ny, nr: zone.nr }; zone.nx = p.x; zone.ny = p.y; zone.nr = 500; launchAirdrop(); Object.assign(zone, z); break; }
    case 'zoneNext': if (zone.state !== 'done') zone.t = Math.min(zone.t, 0.05); break;
    case 'meteor': startMeteors(); break;
    case 'laser': startLaser(); break;
    case 'balloon': startBalloon(); break;
    case 'cas': cheatPick('cas'); break;
  }
}
// 매 프레임: 무한 탄약 등
function cheatUpdate(dt) {
  const C = game.cheat, p = player; if (!C || !p) return;
  if (C.specT && !C.specT.alive) { const L = cheatSpecList(); C.specT = L.length ? L[0] : null; }
  if (C.specT && p.alive) { p.moveX = p.moveY = 0; p.sprintIn = false; p.invulnT = Math.max(p.invulnT || 0, game.time + 0.5); }
  if (!p.alive) return;
  if (C.ammo) {
    for (const g of p.inv.guns) if (g) { g.mag = gunMag(g); if (g.reloadT > 0) g.reloadT = 0; }
    if (!p.cook && p.inv[p.throwType] !== undefined && throwTotal(p) > 0) p.inv[p.throwType] = Math.max(p.inv[p.throwType], 1);
    if (p.inv.gadget && p.inv.gadget.n < 1 && !game.drone) p.inv.gadget.n = 1;
  }
  if (C.god) { p.hp = Math.max(p.hp, 1); p.blindT = 0; if (hud.flashT > 0.2) hud.flashT = 0.2; }
}
// 시간 정지: 나만 움직임 (총알 · 수류탄도 공중에 멈춤)
function cheatFrozenUpdate(dt) {
  playerControl(dt);
  if (player && player.alive) updateEntity(player, dt);
  updateParticles(dt * 0.15);
}
function cheatMapClick(mx, my) {
  if (!game.cheat || !CHEAT.mapTp) return false;
  const MR = siloMapRect(), S = MR.S, x = MR.x, y = MR.y;
  if (mx < x || my < y || mx > x + S || my > y + S) return false;
  const p = player; if (!p || !p.alive || p.state === 'plane') return false;
  cheatTeleport((mx - x) / S * WORLD, (my - y) / S * WORLD);
  game.fullmap = false;
  return true;
}

// ---------- 그리기 ----------
function cheatFrame(dtReal) {
  // 지도·위치 선택 중에는 실제 마우스 커서 표시
  canvas.classList.toggle('cur', !!(game.fullmap || (game.cheat && CHEAT.pick)));
  fpsAcc.n++; fpsAcc.t += dtReal; if (fpsAcc.t >= 0.5) { fpsAcc.fps = fpsAcc.n / fpsAcc.t; fpsAcc.n = 0; fpsAcc.t = 0; } }
function drawCheatWorld(vt) {
  const C = game.cheat; if (!C || game.demo) return;
  if (C.esp) {
    for (const e of entities) {
      if (!e.alive || e === player || e.dummy || e.state === 'plane' || !inView(e.x, e.y, 80)) continue;
      const s = wts(e.x, e.y, e.state === 'air' ? 60 : 0);
      ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.strokeStyle = 'rgba(255,60,90,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(s.x - 14, s.y - 34, 28, 40);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(s.x - 14, s.y - 40, 28, 4); ctx.fillStyle = '#7dff8a'; ctx.fillRect(s.x - 14, s.y - 40, 28 * e.hp / 100, 4);
      txt(`${e.name}  ${Math.round(dist(e.x, e.y, player.x, player.y))}`, s.x, s.y - 48, 10, '#ff8da0', 'center', 800, 3);
      ctx.restore();
    }
  }
  if (C.aiDebug) {
    for (const e of entities) {
      if (!e.alive || !e.ai || e === player || !inView(e.x, e.y, 80)) continue;
      const ai = e.ai;
      if (ai.target && ai.target.alive) { ctx.strokeStyle = 'rgba(255,80,80,0.6)'; ctx.lineWidth = 1.5 / cam.scale; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ai.target.x, ai.target.y); ctx.stroke(); }
      else if (ai.dest) { ctx.strokeStyle = 'rgba(120,200,255,0.4)'; ctx.lineWidth = 1.5 / cam.scale; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ai.dest.x, ai.dest.y); ctx.stroke(); ctx.setLineDash([]); }
      const s = wts(e.x, e.y, 0);
      ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const line2 = (ai.target ? '→ ' + ai.target.name : '') + (ai.passive ? ' · passive' : '') + (isBlind(e) ? ' · blind' : '') + (e.sprinting ? ' · sprint' : '');
      txt(ai.mode || '—', s.x, s.y + 30, 10, '#9fe7ff', 'center', 800, 3);
      if (line2) txt(line2, s.x, s.y + 43, 9.5, '#ffd27a', 'center', 700, 3);
      ctx.restore();
    }
  }
}
function drawCheatHud() {
  const C = game.cheat; if (!C) return;
  if (C.pick) { const nm = { tp: Lg('여기로 순간이동', 'Teleport here'), bot: Lg('여기에 봇 소환', 'Spawn bot here'), cas: Lg('여기에 공습', 'Strike here') }[C.pick]; txt(nm + Lg(' — 클릭', ' — click'), mouse.x, mouse.y - 22, 12, '#e2d4ff', 'center', 900, 3); }
  if (C.specT && C.specT.alive) { const s = Lg(`관전: ${C.specT.name}  ·  ←/→ 변경  ·  P 빙의  ·  Backspace 복귀`, `Spectating ${C.specT.name}  ·  ←/→ switch  ·  P possess  ·  Backspace return`); ctx.font = `800 13px ${FONT}`; const w = ctx.measureText(s).width + 30; panel(W / 2 - w / 2, 46, w, 28, 14, 0.75); txt(s, W / 2, 60, 13, '#e2d4ff', 'center', 800); }
  const parts = [Lg('치트', 'CHEAT')];
  if (C.god) parts.push(Lg('무적', 'GOD'));
  if (C.freeze) parts.push(Lg('시간 정지', 'FROZEN'));
  if (C.ts !== 1) parts.push('×' + C.ts);
  if (C.fps) parts.push(Math.round(fpsAcc.fps) + ' FPS');
  const s = parts.join('  ·  ');
  ctx.font = `800 11px ${FONT}`; const w = ctx.measureText(s).width + 18;
  panel(W / 2 - w / 2, 8, w, 20, 6, 0.55);
  txt(s, W / 2, 18.5, 11, '#c9b3ff', 'center', 800);
}
// 미니맵 · 지도에 모든 적 표시
function drawCheatMarkers(toS, big) {
  if (!game.cheat || !CHEAT.esp) return;
  for (const e of entities) {
    if (!e.alive || e === player || e.dummy) continue;
    const [ex, ey] = toS(e.state === 'plane' && plane ? plane.x : e.x, e.state === 'plane' && plane ? plane.y : e.y);
    ctx.fillStyle = '#ff3b5c'; circle(ctx, ex, ey, 2.4 * big); ctx.fill();
  }
}
