// ============================================================
// 건물 기믹 (v6.0): 건물마다 테마에 맞는 수색 지점 하나 (F로 수색, 잠시 서 있어야 함)
//  · 냉장고→회복, 옷장→장비, 사무실 금고→스코프·가젯, 무기 거치대→좋은 총 …
//  · 벙커 금고실은 최고급이지만 여는 동안 경보가 울려 위치가 모두에게 드러남
//  · 작은 섬의 보물 상자·외진 곳 건물은 더 좋은 보상
// 건물 안 일반 전리품도 건물 종류에 따라 조금씩 다르게 나옴 (themedLoot)
// ============================================================
const CACHE = {
  fridge:   { ko: '냉장고',      en: 'Fridge',          dur: 1.2, col: '#d7e3ea' },
  wardrobe: { ko: '옷장',        en: 'Wardrobe',        dur: 1.6, col: '#8a6542' },
  safe:     { ko: '사무실 금고', en: 'Office safe',     dur: 2.6, col: '#7b838c' },
  register: { ko: '계산대 금고', en: 'Cash register',   dur: 1.4, col: '#5d6d7e' },
  toolbox:  { ko: '공구함',      en: 'Toolbox',         dur: 1.4, col: '#c0392b' },
  pallet:   { ko: '화물 더미',   en: 'Cargo pallet',    dur: 1.8, col: '#a27b4f' },
  rack:     { ko: '무기 거치대', en: 'Weapon rack',     dur: 2.2, col: '#3e4a3a' },
  vault:    { ko: '금고실',      en: 'Vault',           dur: 4.0, col: '#6c7a89', alarm: true },
  locker:   { ko: '군용 사물함', en: 'Footlocker',      dur: 1.6, col: '#4f5d43' },
  hay:      { ko: '건초 더미',   en: 'Haystack',        dur: 1.8, col: '#d4b24c' },
  hunter:   { ko: '사냥 총기함', en: 'Hunting cabinet', dur: 2.0, col: '#6b4a2f' },
  seal:     { ko: '봉인 화물',   en: 'Sealed cargo',    dur: 2.2, col: '#b03a2e' },
  rubble:   { ko: '잔해',        en: 'Rubble',          dur: 1.6, col: '#8d9094' },
  treasure: { ko: '보물 상자',   en: 'Treasure chest',  dur: 3.0, col: '#d4a017' },
};
// 건물 종류 → [수색 지점, 일반 전리품 테마]
const BUILD_THEME = {
  house: ['fridge', 'home'], apartment: ['wardrobe', 'home'], office: ['safe', 'office'], shop: ['register', 'shop'], gas: ['toolbox', 'gas'],
  warehouse: ['pallet', 'cargo'], hangar: ['rack', 'arms'], bunker: ['vault', 'arms'], barracks: ['locker', 'arms'], barn: ['hay', 'farm'],
  cabin: ['hunter', 'hunt'], shed: ['toolbox', 'farm'], container: ['seal', 'cargo'], ruin: ['rubble', null], command: ['locker', 'arms'],
};
const cacheName = c => Lg(CACHE[c.kind].ko, CACHE[c.kind].en);
function gunOf(list) { let id = pickGunWeighted(list); if (id === 'toy' && list.length > 1 && RND() < 0.75) id = pickGunWeighted(list.filter(k => k !== 'toy')); return { kind: 'gun', id, mag: GUNS[id].mag }; }
function gunR(rs) { const r = weighted(rs); if (r === 5) return { kind: 'gun', id: 'javelin', mag: 1 }; if (r === 4) return gunOf(['awm', 'groza']); const l = gunsOfRarity(r); return gunOf(l.length ? l : gunsOfRarity(1)); }
function healItem(id) { return { kind: 'heal', id, n: id === 'bandage' ? randi(3, 5) : 1 }; }
function gearItem(lvW, id) { return { kind: 'gear', id: id || weighted([[38, 'helmet'], [38, 'vest'], [24, 'pack']]), lv: weighted(lvW) }; }
function throwItem(ids) { const id = pick(ids); return { kind: 'throw', id, n: id === 'mine' || id === 'frag' ? 2 : 1 }; }
function gadgetItem() { const id = rollGadget(); return { kind: 'gadget', id, n: GADGETS[id].charges }; }
// 수색 보상 (외진 곳이면 bonus로 한 단계 좋게)
function cacheItems(kind, bonus) {
  const hi = bonus ? 1 : 0, out = [];
  switch (kind) {
    case 'fridge': out.push(healItem(pick(['soda', 'soda', 'pills'])), healItem(chance(0.4 + hi * 0.3) ? 'medkit' : 'bandage')); break;
    case 'wardrobe': out.push(gearItem([[40 - hi * 20, 1], [45, 2], [15 + hi * 20, 3]]), chance(0.5) ? gearItem([[60, 1], [40, 2]], 'pack') : healItem('bandage')); break;
    case 'safe': out.push({ kind: 'scope', lv: weighted([[45, 4], [35, 2], [20 + hi * 20, 8]]) }, chance(0.55 + hi * 0.2) ? gadgetItem() : gunR([[50, 1], [50, 2]])); break;
    case 'register': out.push(throwItem(['frag', 'smoke', 'flash']), healItem(pick(['pills', 'soda']))); break;
    case 'toolbox': out.push({ kind: 'melee', id: weighted([[30, 'machete'], [30, 'bat'], [22, 'sledge'], [18, 'knife']]) }, throwItem(['frag', 'mine', 'atmine'])); break;
    case 'pallet': { const g = gunR([[40, 0], [45, 1], [15 + hi * 15, 2]]); out.push(g); for (let i = 0; i < 2; i++) { const id = pick(AMMO_KEYS.filter(k => k !== 'msl')); out.push({ kind: 'ammo', id, n: AMMO[id].stack }); } break; }
    case 'rack': out.push(gunR([[55 - hi * 20, 2], [40, 3], [5 + hi * 20, 4]]), chance(0.5) ? { kind: 'scope', lv: chance(0.3) ? 8 : 4 } : throwItem(['frag', 'cluster', 'seeker'])); break;
    case 'vault': out.push(gunR([[40, 3], [45, 4], [15, 5]]), gearItem([[100, 3]], chance(0.5) ? 'vest' : 'helmet'), gadgetItem(), throwItem(['cas', 'cluster', 'seeker']), healItem('medkit')); break;
    case 'locker': out.push(gearItem([[30, 1], [55, 2], [15 + hi * 20, 3]]), throwItem(['frag', 'smoke', 'flash', 'mine'])); break;
    case 'hay': out.push(gunR([[40, 1], [45, 2], [15 + hi * 15, 3]]), healItem('bandage')); break;
    case 'hunter': out.push(gunOf(chance(0.55) ? ['mosin', 'mk12'] : ['m870', 'spas']), { kind: 'scope', lv: chance(0.35 + hi * 0.25) ? 8 : 4 }); break;
    case 'seal': out.push(rollItem('crate'), rollItem('crate'), chance(0.3 + hi * 0.3) ? gadgetItem() : rollItem('crate')); break;
    case 'rubble': out.push(rollItem('house'), rollItem(hi ? 'military' : 'house')); break;
    case 'treasure': out.push(gunR([[35, 3], [45, 4], [20, 5]]), gearItem([[40, 2], [60, 3]]), gadgetItem(), { kind: 'scope', lv: 8 }, healItem('medkit')); break;
  }
  return out.filter(Boolean);
}
// 건물 안 일반 전리품: 35%는 건물 테마로
function themedLoot(theme, tier) {
  if (!theme || !chance(0.35)) return rollItem(tier);
  switch (theme) {
    case 'home': return chance(0.6) ? healItem(pick(['bandage', 'soda', 'bandage', 'pills'])) : { kind: 'melee', id: pick(['pan', 'knife', 'bat']) };
    case 'office': return chance(0.5) ? { kind: 'scope', lv: chance(0.7) ? 2 : 4 } : gearItem([[70, 1], [30, 2]], 'helmet');
    case 'shop': return chance(0.5) ? healItem(pick(['soda', 'pills', 'bandage'])) : throwItem(['frag', 'smoke', 'flash']);
    case 'gas': return chance(0.5) ? throwItem(['frag', 'mine']) : { kind: 'ammo', id: '12g', n: AMMO['12g'].stack };
    case 'cargo': { const id = pick(AMMO_KEYS.filter(k => k !== 'msl')); return { kind: 'ammo', id, n: AMMO[id].stack }; }
    case 'arms': return chance(0.6) ? gunR([[30, 1], [50, 2], [20, 3]]) : throwItem(['frag', 'cluster', 'flash', 'smoke']);
    case 'farm': return chance(0.5) ? { kind: 'melee', id: pick(['machete', 'sledge', 'bat']) } : gunOf(['m870', 'm870', 'mosin']);
    case 'hunt': return chance(0.55) ? gunOf(['mosin', 'mk12']) : { kind: 'scope', lv: 4 };
  }
  return rollItem(tier);
}
// 외진 곳: 작은 섬, 화산·설원, 도로에서 먼 건물
function remoteSpot(x, y) {
  if (world.landF && !onMainland(x, y)) return true;
  if (biomeAt(x, y) === 'volcano') return true;
  for (const r of world.roads) for (const p of r.pts) if (dist2(x, y, p.x, p.y) < 1150 * 1150) return false;
  return true;
}
// 건물마다 수색 지점 배치 (섬 생성 중: RND 사용)
// 수색 지점 자리: 가구·장식·난간·점프 구역·문 앞을 피해 벽에 붙은 빈 곳 (v6.5: 침대·책상 위에 겹쳐 그려지던 문제)
const SOFT_DECOR = new Set(['rug', 'mat', 'oil', 'stripe', 'straw', 'helipad']);
function rectGap(r, x, y) { const dx = Math.max(r.x - x, 0, x - (r.x + r.w)), dy = Math.max(r.y - y, 0, y - (r.y + r.h)); return Math.hypot(dx, dy); }
function obsGap(o, x, y) { return o.shape === 'circle' ? dist(o.x, o.y, x, y) - o.r : rectGap(o, x, y); }
function cacheRad(kind) { return kind === 'vault' || kind === 'rack' || kind === 'hay' ? 30 : 24; }
function cacheSpot(b, kind) {
  const rad = cacheRad(kind);
  const obs = queryRect(b.x, b.y, b.x + b.w, b.y + b.h).filter(o => !o.dead && !o.temp);
  const hard = [], soft = [];
  for (const d of world.decor) if (d.b === b) (SOFT_DECOR.has(d.kind) ? soft : hard).push(d);
  const ledges = world.ledges.filter(L => L.b === b);
  let best = null, bs = Infinity;
  for (let x = b.x + rad; x <= b.x + b.w - rad; x += 8) for (let y = b.y + rad; y <= b.y + b.h - rad; y += 8) {
    let wallD = Infinity, ok = true;
    for (const o of obs) {
      const d = obsGap(o, x, y);
      if (o.type === 'wall' || o.type === 'window') { if (d < rad - 2) { ok = false; break; } if (o.building === b) wallD = Math.min(wallD, d); }
      else if (d < rad + 8) { ok = false; break; }
    }
    if (!ok || wallD > 400) continue;
    if (hard.some(d => rectGap(d, x, y) < rad + 2) || ledges.some(L => rectGap(L, x, y) < rad + 14) || b.doors.some(d => dist2(d.x, d.y, x, y) < 90 * 90)) continue;
    if (inLedge(x, y)) continue;
    const sc = wallD + (soft.some(d => rectGap(d, x, y) < rad) ? 30 : 0);
    if (sc < bs) { bs = sc; best = { x, y }; }
  }
  return best;
}
function genCaches() {
  for (const b of world.buildings) {
    const th = BUILD_THEME[b.type]; if (!th || !b.spawns.length) continue;
    if (b.type === 'container' && RND() > 0.35) continue;   // 컨테이너는 일부만 봉인
    let kind = th[0]; if (kind === 'vault' && world.caches.filter(c => c.kind === 'vault').length >= 2) kind = 'locker';   // 금고실은 맵에 2곳까지
    let p = cacheSpot(b, kind);
    if (!p) p = b.spawns[Math.floor(RND() * b.spawns.length)];
    // 그 자리 바로 옆 전리품 자리는 비움 (아이템이 수색 지점 위에 겹치지 않게)
    b.spawns = b.spawns.filter(s => dist2(s.x, s.y, p.x, p.y) > 46 * 46);
    world.caches.push({ kind, x: p.x, y: p.y, b });
  }
  for (const c of world.caches) { c.opened = false; c.by = null; c.prog = 0; c.bonus = c.kind === 'treasure' || remoteSpot(c.x, c.y); c.id = 'k' + Math.round(c.x) + '_' + Math.round(c.y); }
}
function cacheNear(e, r) {
  let best = null, bd = (r || 70) ** 2;
  for (const c of world.caches) { if (c.opened) continue; const d = dist2(e.x, e.y, c.x, c.y); if (d < bd) { bd = d; best = c; } }
  return best;
}
// F로 무엇을 할지: 수색 지점 위에 주울 수 없는 아이템(더 나쁜 장비·가득 찬 탄약)이나 옆에 세운 차가 있어도 수색이 막히지 않게.
// 주울 수 있는 아이템이나 빈 차가 수색 지점보다 더 가까울 때만 그쪽이 먼저 (v6.8)
function cacheFirst(p) {
  if (p.search || p.vehicle || p.elev) return null;
  const c = cacheNear(p, 62); if (!c) return null;
  const dc = dist(p.x, p.y, c.x, c.y);
  const L = nearestLoot(p, PR + 38);
  if (L && canTakeManual(p, L.item) && dist(p.x, p.y, L.x, L.y) < dc) return null;
  for (const v of vehicles) if (!v.dead && !v.driver && dist(p.x, p.y, v.x, v.y) < Math.min(70, dc)) return null;
  return c;
}
function startSearch(e, c) {
  if (!e.alive || e.vehicle || e.elev || c.opened || (c.by && c.by !== e && c.by.alive && c.by.search && c.by.search.c === c)) return false;
  if (e.heal) e.heal = null;
  e.search = { c, t: 0, x: e.x, y: e.y }; c.by = e;
  Sfx.play('creak', isPlayerView(e) ? null : c.x, isPlayerView(e) ? null : c.y, 0.8, 900);
  if (CACHE[c.kind].alarm) {
    e.siloRevealT = Math.max(e.siloRevealT || 0, game.time + CACHE[c.kind].dur + 8);
    Sfx.play('vaultAlarm', c.x, c.y, 1, 3200);
    if (!game.demo && player && player.alive && player !== e && dist(player.x, player.y, c.x, c.y) < 3200) toast(Lg('벙커 금고실 경보 — 누군가 열고 있습니다', 'Bunker vault alarm — someone is breaking in'), '#ff6b6b');
    if (e === player && !game.demo) toast(Lg('경보! 여는 동안 위치가 모두에게 드러납니다', 'Alarm! Everyone can see you while you open it'), '#ff6b6b');
  }
  return true;
}
function cancelSearch(e) { if (!e.search) return; if (e.search.c.by === e) e.search.c.by = null; e.search = null; }
function updateCaches(dt) {
  for (const e of entities) {
    const S = e.search; if (!S) continue;
    const c = S.c;
    if (!e.alive || e.vehicle || e.elev || e.heal || e.cook || c.opened || dist2(e.x, e.y, c.x, c.y) > 95 * 95 || e.flashT > 0) { cancelSearch(e); continue; }
    S.t += dt;
    if (S.t >= CACHE[c.kind].dur) openCache(e, c);
  }
}
function openCache(e, c) {
  c.opened = true; c.openT = game.time; c.by = null; e.search = null;
  if (typeof REC !== 'undefined' && REC.on) recEventCache(c);
  const items = cacheItems(c.kind, c.bonus);
  for (const it of items) spawnLootItem(c.x + rand(-14, 14), c.y + rand(-14, 14), it, true);
  Sfx.play('cacheOpen', isPlayerView(e) ? null : c.x, isPlayerView(e) ? null : c.y, 1, 1000);
  if (inView(c.x, c.y, 60)) for (let i = 0; i < 8; i++) spawnP({ kind: 'spark', x: c.x, y: c.y, vx: rand(-120, 120), vy: rand(-120, 120), drag: 5, life: 0.35, size: 3, color: CACHE[c.kind].col, layer: 1 });
  if (e === player && !game.demo) toast(Lg(`${cacheName(c)} 수색 완료${c.bonus ? ' — 귀한 물건!' : ''}`, `${cacheName(c)} searched${c.bonus ? ' — rare finds!' : ''}`), c.bonus ? '#ffcf5c' : '#9fe7ff');
}
// ---------- 봇 ----------
function aiCacheMove(e) {
  const ai = e.ai;
  if (e.search) { ai.mode = 'search'; return 'stay'; }
  if (ai.target || ai.zoneUrgent) { ai.cacheGo = null; return null; }
  if (ai.cacheGo && (ai.cacheGo.opened || game.time > ai.cacheGoT)) ai.cacheGo = null;
  if (!ai.cacheGo && (ai.cacheScanT = (ai.cacheScanT || 0) - 1) <= 0) {
    ai.cacheScanT = 40;
    let best = null, bd = 1e9;
    for (const c of world.caches) {
      if (c.opened || (c.by && c.by !== e && c.by.alive)) continue;
      const d = dist(e.x, e.y, c.x, c.y), alarm = CACHE[c.kind].alarm;
      if (d > (c.bonus || alarm ? 950 : 520) || !inZoneSafe(c.x, c.y)) continue;
      if (c.b && c.b.ledge && !hopAllowed() && inLedge(c.x, c.y)) continue;
      if (alarm && (e.hp < 70 || ai.aggro < 0.4 || threatNear(e, c.x, c.y, 900))) continue;   // 경보가 울려도 버틸 자신이 있을 때만
      if (threatNear(e, c.x, c.y, 300)) continue;
      const s = d - (c.bonus ? 300 : 0) - (alarm ? 200 : 0);
      if (s < bd) { bd = s; best = c; }
    }
    if (best) { ai.cacheGo = best; ai.cacheGoT = game.time + 18; }
  }
  const c = ai.cacheGo; if (!c) return null;
  if (dist(e.x, e.y, c.x, c.y) < 52) { startSearch(e, c); ai.cacheGo = null; ai.mode = 'search'; return 'stay'; }
  ai.mode = 'cache'; return { x: c.x, y: c.y };
}
// ---------- 그리기 ----------
function drawCaches() {
  for (const c of world.caches) {
    if (!inView(c.x, c.y, 50)) continue;
    const C = CACHE[c.kind], k = c.kind;
    if (c.b && c.b.roofAlpha > 0.98) continue;
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.globalAlpha = c.opened ? 0.55 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-15, -9, 34, 22);
    if (k === 'hay') { ctx.fillStyle = C.col; ctx.beginPath(); ctx.ellipse(0, 0, 22, 15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,90,20,0.6)'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-16, i * 5); ctx.lineTo(16, i * 5 + 2); ctx.stroke(); } }
    else if (k === 'rubble') { ctx.fillStyle = C.col; for (const [x, y, r] of [[-8, 2, 9], [6, -3, 8], [4, 7, 6], [-2, -7, 5]]) { circle(ctx, x, y, r); ctx.fill(); } }
    else if (k === 'vault') { ctx.fillStyle = '#4b5560'; ctx.fillRect(-20, -20, 40, 40); ctx.fillStyle = C.col; circle(ctx, 0, 0, 15); ctx.fill(); ctx.strokeStyle = '#2a3036'; ctx.lineWidth = 3; ctx.beginPath(); const a = c.opened ? 1.2 : 0; for (let i = 0; i < 3; i++) { const q = a + i * TAU / 3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q) * 11, Math.sin(q) * 11); } ctx.stroke(); }
    else if (k === 'rack') { ctx.fillStyle = C.col; ctx.fillRect(-24, -8, 48, 16); ctx.strokeStyle = '#1d231b'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 9, -6); ctx.lineTo(i * 9, 6); } ctx.stroke(); }
    else if (k === 'treasure') { ctx.fillStyle = '#6b4a2f'; ctx.fillRect(-16, -11, 32, 22); ctx.fillStyle = C.col; ctx.fillRect(-16, -2, 32, 4); ctx.fillRect(-3, -11, 6, 22); }
    else { ctx.fillStyle = shadeHex(C.col, -30); ctx.fillRect(-14, -12, 28, 24); ctx.fillStyle = C.col; ctx.fillRect(-12, -10, 24, 20); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-12, -1, 24, 2); if (k === 'safe' || k === 'register') { ctx.fillStyle = '#2d3238'; circle(ctx, 4, -5, 3); ctx.fill(); } }
    ctx.restore(); ctx.globalAlpha = 1;
    // 아직 안 뒤진 곳: 작은 표시 (가까울 때만)
    if (!c.opened && player && dist2(player.x, player.y, c.x, c.y) < 420 * 420) {
      ctx.strokeStyle = c.bonus ? 'rgba(255,207,92,0.8)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
      const r = 26 + Math.sin(game.time * 3) * 2; ctx.beginPath(); ctx.arc(c.x, c.y, r, -0.6, 0.6); ctx.moveTo(c.x + Math.cos(Math.PI - 0.6) * r, c.y + Math.sin(Math.PI - 0.6) * r); ctx.arc(c.x, c.y, r, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke();
    }
    if (c.by && c.by.search && c.by.search.c === c) {
      const k2 = c.by.search.t / CACHE[c.kind].dur;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.x, c.y - 34, 10, 0, TAU); ctx.stroke();
      ctx.strokeStyle = CACHE[c.kind].alarm ? '#ff6b6b' : '#ffcf5c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y - 34, 10, -Math.PI / 2, -Math.PI / 2 + TAU * k2); ctx.stroke();
    }
  }
}
