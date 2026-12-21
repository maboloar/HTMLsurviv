// ================= 투척물 확장: 섬광탄 / 집속탄 / 추적탄 / CAS 신호탄 / 대인·대전차 지뢰 + 위치추적 다트 =================
// fuse: 신관(초), cook: 손에 쥐고 있으면 신관이 줄어듦, place: 던지지 않고 발 앞에 설치, r: 예상 범위 표시 반경
const ORD = {
  frag:    { fuse: FRAG_FUSE, cook: true, lethal: true, r: 180, col: '255,159,107', hand: '#4d5e34' },
  smoke:   { fuse: 1.8, r: 175, col: '210,220,232', hand: '#8f99a3' },
  flash:   { fuse: 1.6, cook: true, r: 320, col: '255,248,200', hand: '#d6dade' },
  cluster: { fuse: 2.0, cook: true, lethal: true, r: 230, col: '255,110,80', hand: '#7a3b2e' },
  molotov: { fuse: 2.6, impact: true, lethal: true, r: 92, col: '255,130,50', hand: '#b85c28' },
  seeker:  { fuse: 6, lethal: true, r: 115, col: '110,215,255', hand: '#2c6b8a' },
  cas:     { fuse: 1.3, r: 0, col: '255,70,70', hand: '#c0392b' },
  c4:      { fuse: 4.0, impact: true, stick: true, lethal: true, r: 165, col: '255,80,65', hand: '#3e444c', maxD: 260 },
  mine:    { place: true, lethal: true, r: 105, col: '255,90,90', hand: '#5b6447' },
  atmine:  { place: true, lethal: true, r: 150, col: '255,170,60', hand: '#4a4f57' },
};
// 추적탄: 질주(≈330)보다 빠르지만, 잠근 지점에서 SEEK_LEASH 이상 끌려가면 그 자리에서 폭발
const FLASH_R = 320, SEEK_R = 320, SEEK_SPD = 385, SEEK_LEASH = 520, SEEK_HITS = 2;
const MINE_CAP = { mine: 4, atmine: 2 };
// CAS 종류 (들고 있는 동안 R로 변경)
const CAS_MODES = [
  { id: 'gun',  delay: 0.6, len: 760, wid: 64,  name: () => Lg('기총 소사', 'Gun Run'),        tip: () => Lg('가장 빨리 · 경고 표시 없음 · 좁은 직선을 기관포로 훑음 · 지붕 아래는 안전', 'Fastest · no warning marker · strafes a narrow line · safe under roofs') },
  { id: 'carp', delay: 3.0, len: 650, wid: 230, name: () => Lg('융단 폭격', 'Carpet Bomb'),    tip: () => Lg('직선을 따라 폭탄 7발', '7 bombs along a line') },
  { id: 'prec', delay: 3.9, r: 215,             name: () => Lg('정밀 폭격', 'Precision Strike'), tip: () => Lg('한 지점에 대형 폭탄 1발 · 엄폐물도 부숨', 'One huge bomb · wrecks cover') },
];
let mines = [], strikes = [], darts = [];

// ---------- 소리: 무기를 꺼낼 때 / 아이템을 줍거나 버릴 때 ----------
function equipSound(e) {
  if (e.slot === 3) { Sfx.play('throwSel'); return; }
  if (e.slot === 2) { const id = e.inv.melee; Sfx.play(id === 'pan' ? 'eqPan' : id === 'knife' || id === 'machete' ? 'eqBlade' : id === 'sledge' || id === 'bat' ? 'eqHeavy' : 'eqFists'); return; }
  const g = curGun(e); if (!g) return;
  const G = GUNS[g.id];
  Sfx.play(G.missile ? 'eqLaunch' : G.cls === 'pistol' ? 'eqPistol' : G.cls === 'smg' ? 'eqSmg' : G.cls === 'lmg' ? 'eqHeavy' : G.cls === 'shotgun' ? 'pump' : (G.cls === 'sniper' || G.cls === 'dmr') ? 'eqBolt' : 'eqRifle');
}
function itemSound(it, act) {
  const k = it.kind, drop = act === 'drop';
  const name = k === 'gun' ? (drop ? 'gunDrop' : 'gunPick') : k === 'ammo' ? 'ammoBox' : k === 'gear' ? (drop ? 'gearOff' : 'gear') : k === 'scope' ? 'scopeOn'
    : k === 'throw' ? 'clink' : k === 'gadget' ? 'gadgetPick' : k === 'melee' ? 'eqPan' : k === 'heal' ? (it.id === 'pills' ? 'pillsRattle' : 'pickup') : 'pickup';
  Sfx.play(name);
}
// ---------- 슬롯 4 공통 ----------
function throwTotal(e) { let n = 0; for (const k of THROW_KEYS) n += e.inv[k] || 0; return n; }
function nextThrowType(e, cur, dir) {
  const n = THROW_KEYS.length, i0 = Math.max(0, THROW_KEYS.indexOf(cur));
  for (let s = 1; s <= n; s++) { const k = THROW_KEYS[(i0 + s * (dir || 1) + n * 4) % n]; if (e.inv[k] > 0) return k; }
  return cur;
}
function fixThrowType(e) { if (!(e.inv[e.throwType] > 0)) e.throwType = nextThrowType(e, e.throwType, 1); }
function throwFuse(type, cookT) { const O = ORD[type]; return O.cook ? Math.max(0.05, O.fuse - (cookT || 0)) : O.fuse; }
function cycleCasMode(e) {
  e.casMode = ((e.casMode || 0) + 1) % CAS_MODES.length;
  if (isPlayerView(e)) { Sfx.play('casMode'); toast(Lg('CAS: ', 'CAS: ') + CAS_MODES[e.casMode].name() + ' — ' + CAS_MODES[e.casMode].tip(), '#ff7b7b'); }
}
function throwSound(e, type) {
  const me = isPlayerView(e), x = me ? null : e.x, y = me ? null : e.y;
  if (type === 'frag' || type === 'cluster' || type === 'flash') Sfx.play('pin', x, y, 0.8, 600);
  else if (type === 'seeker') Sfx.play('seekArm', x, y, 0.8, 600);
  else if (type === 'cas') Sfx.play('flareLit', x, y, 0.8, 700);
}
// 손에서 터짐 (쿠킹 시간 초과) → 발밑에서 그대로 폭발
function detonateInHand(e, type) {
  const g = { type, x: e.x + Math.cos(e.angle) * 12, y: e.y + Math.sin(e.angle) * 12, vx: 0, vy: 0, z: 0, vz: 0, fuse: 0, owner: e, rot: 0, k: 3, age: 9 };
  detonateGrenade(g);
}

// ---------- 폭발 처리 ----------
function grenadeLabel(type) {
  return { frag: Lg('수류탄', 'Frag Grenade'), cluster: Lg('집속탄', 'Cluster Bomb'), bomblet: Lg('집속탄', 'Cluster Bomb'), molotov: Lg('화염병', 'Molotov'),
    c4: Lg('점착 C4', 'Sticky C4'), seeker: Lg('추적탄', 'Seeker Grenade'), mine: Lg('대인 지뢰', 'AP Mine'), atmine: Lg('대전차 지뢰', 'AT Mine') }[type] || THROWS.frag.name;
}
function detonateGrenade(g) {
  switch (g.type) {
    case 'frag': explode(g.x, g.y, 180, 95, g.owner, grenadeLabel('frag')); break;
    case 'smoke': spawnSmoke(g.x, g.y); break;
    case 'flash': flashBang(g.x, g.y, g.owner); break;
    case 'molotov': if (typeof spawnFireZone === 'function') spawnFireZone(g.x, g.y, g.owner); break;
    case 'c4': if (typeof stickC4 === 'function') stickC4(g, g.hitVeh || null, g.hitObs || null); break;
    case 'cluster': {
      explode(g.x, g.y, 60, 16, g.owner, grenadeLabel('cluster'), { small: true });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + rand(-0.35, 0.35), sp = rand(150, 290);
        grenades.push({ type: 'bomblet', x: g.x, y: g.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: 6, vz: rand(230, 330), fuse: rand(0.55, 1.0), owner: g.owner, rot: rand(0, TAU), k: 1.6, age: 0 });
      }
      break;
    }
    case 'bomblet': explode(g.x, g.y, 85, 36, g.owner, grenadeLabel('bomblet'), { small: true }); break;
    case 'seeker': explode(g.x, g.y, 115, 72, g.owner, grenadeLabel('seeker'), { small: true }); break;
    case 'cas': startStrike(g.x, g.y, g.owner, g.mode || 0, g.dir || 0); break;
  }
}
// 섬광: 거리·시선·바라보는 방향에 따라 시야가 하얗게 (최대 약 3.8초). 연막과 벽은 막아 줌.
function flashBang(x, y, owner) {
  spawnP({ kind: 'flash', x, y, life: 0.35, size: 900, layer: 1 });
  spawnP({ kind: 'ring', x, y, life: 0.5, size: 10, size2: FLASH_R, color: 'rgba(255,255,240,0.95)', width: 7, layer: 1 });
  for (let i = 0; i < 16; i++) { const a = rand(0, TAU), sp = rand(200, 600); spawnP({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, life: rand(0.3, 0.6), color: '#ffffff', layer: 1 }); }
  addDecal('scorch', x, y, 22);
  Sfx.play('flashbang', x, y, 1.2, 2600);
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground') continue;
    const s = flashStrength(e, x, y);
    if (s < 0.08) continue;
    const dur = 0.4 + 2.7 * s;
    e.blindT = Math.max(e.blindT || 0, game.time + dur); e.blindFrom = { x, y };
    if (e.ai) { e.ai.reactT = Math.max(e.ai.reactT, 0.4); }
    if (isPlayerView(e)) { flashPlayer(dur); if (owner && owner !== e) hud.indicators.push({ x: owner.x, y: owner.y, t: 1.4 }); }
    else if (isPlayerView(owner) && e !== owner) { hud.hitmark = 0.2; e.hpShowT = 2; }
  }
}
// 섬광을 가리는 것: 벽·건물·나무·상자처럼 어느 정도 높은 것 (덤불·깨진 창문은 통과)
const flashBlock = o => !o.dead && o.type !== 'bush' && !(o.type === 'window' && o.broken) && (o.height || 0) >= 26;
function flashStrength(e, x, y) {
  const d = dist(e.x, e.y, x, y);
  if (d > FLASH_R || raycast(x, y, e.x, e.y, flashBlock) || !hasLOS(x, y, e.x, e.y, true)) return 0;
  const rel = Math.abs(angDiff(e.angle, Math.atan2(y - e.y, x - e.x)));
  const face = rel < 0.9 ? 1 : rel < 1.9 ? 0.6 : 0.3;
  const df = d < 130 ? 1 : Math.pow(1 - (d - 130) / (FLASH_R - 130), 0.8);
  let s = df * face;
  if (d < 90) s = Math.max(s, 0.75);
  if (e.vehicle) s *= 0.7;
  return clamp(s, 0, 1);
}
let flashSnap = null;
function flashPlayer(dur) {
  if (dur <= hud.flashT) return;
  hud.flashT = dur; hud.flashMax = dur;
  // 섬광 직전 화면을 잔상으로 남긴다
  try {
    const w = Math.max(2, canvas.width >> 1), h = Math.max(2, canvas.height >> 1);
    if (!flashSnap || flashSnap.width !== w || flashSnap.height !== h) flashSnap = makeCanvas(w, h);
    const g = flashSnap.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(canvas, 0, 0, w, h);
  } catch (err) { flashSnap = null; }
  Sfx.tinnitus(dur);
  shake(5);
}
function isBlind(e) { return (e.blindT || 0) > game.time; }

// ---------- 추적탄 ----------
function seekerTarget(g) {
  let best = null, bd = SEEK_R;
  for (const e of entities) {
    if (e === g.owner || !e.alive || e.state !== 'ground' || isCloaked(e)) continue;
    const d = dist(g.x, g.y, e.x, e.y);
    if (d < bd && hasLOS(g.x, g.y, e.x, e.y, true)) { bd = d; best = e; }
  }
  return best;
}
function tickSeeker(g, dt) {
  if (!g.chase) {
    g.scanT = (g.scanT || 0) - dt;
    if (g.age > 0.45 && g.scanT <= 0 && Math.hypot(g.vx, g.vy) < 220) {
      g.scanT = 0.1;
      const t = seekerTarget(g);
      if (t) {
        g.chase = true; g.target = t; g.fuse = 3.5; g.k = 0; g.lostT = 0; g.lx = g.x; g.ly = g.y;
        Sfx.play('seekLock', g.x, g.y, 1, 1300);
        if (isPlayerView(t)) { announce(Lg('추적탄이 쫓아옵니다! 달리거나 쏴서 맞히세요', 'Seeker grenade on you! Sprint or shoot it'), '#6fd7ff', 2.2); }
      }
    }
    g.beepT = (g.beepT || 0) - dt;
    if (g.beepT <= 0 && g.age > 0.45) { g.beepT = 0.8; Sfx.play('beep', g.x, g.y, 0.4, 500); }
    return;
  }
  const t = g.target;
  const tx = t.vehicle ? t.vehicle.x : t.x, ty = t.vehicle ? t.vehicle.y : t.y;
  if (!t.alive || t.state !== 'ground' || isCloaked(t)) { g.chase = false; g.fuse = Math.min(g.fuse, 0.5); return; }
  if (!hasLOS(g.x, g.y, tx, ty, true)) { g.lostT += dt; if (g.lostT > 0.7) { g.chase = false; g.fuse = Math.min(g.fuse, 0.6); return; } } else g.lostT = 0;
  const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, 7 * dt);
  g.vx += (dx / d * SEEK_SPD - g.vx) * k; g.vy += (dy / d * SEEK_SPD - g.vy) * k;
  if (g.z <= 0 && g.vz === 0) g.vz = 150;
  g.beepT = (g.beepT || 0) - dt;
  if (g.beepT <= 0) { g.beepT = 0.16; Sfx.play('beep', g.x, g.y, 0.7, 900); }
  if (d < (t.vehicle ? 44 : 30)) g.fuse = 0;
  else if (dist2(g.x, g.y, g.lx, g.ly) > SEEK_LEASH * SEEK_LEASH) { g.chase = false; g.fuse = 0; }   // 너무 멀리 끌려가면 추적 실패 → 그 자리에서 폭발
}

// ---------- 갱신 (grenades 배열 안에서 종류별 처리) ----------
function tickOrdnance(g, dt) {
  g.age = (g.age || 0) + dt;
  if (g.type === 'smoke' && g.fuse < 0.8 && chance(0.4)) spawnP({ kind: 'smoke', x: g.x, y: g.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.8, size: 5, size2: 16, alpha: 0.4, layer: 1 });
  else if (g.type === 'cas' && CAS_MODES[g.mode || 0].id !== 'gun' && chance(0.5)) spawnP({ kind: 'smoke', x: g.x, y: g.y, vx: rand(-15, 15), vy: rand(-25, -5), drag: 0.6, life: 1.2, size: 5, size2: 20, alpha: 0.5, color: 'red', layer: 1 });
  else if (g.type === 'seeker') tickSeeker(g, dt);
  else if (g.type === 'flash' && g.fuse < 0.5 && chance(0.3)) spawnP({ kind: 'spark', x: g.x, y: g.y, vx: rand(-40, 40), vy: rand(-40, 40), drag: 4, life: 0.25, color: '#ffffff', layer: 1 });
}

// ---------- CAS ----------
function startStrike(x, y, owner, mode, a) {
  const M = CAS_MODES[mode] || CAS_MODES[0];
  const s = { mode: M.id, x, y, a, t: M.delay, max: M.delay, owner, fired: false, prog: 0, hitCd: new Map(), felt: new Set(), smokeT: 0, jet: null, bombs: null };
  if (M.len) { s.x0 = x - Math.cos(a) * 130; s.y0 = y - Math.sin(a) * 130; s.x1 = s.x0 + Math.cos(a) * M.len; s.y1 = s.y0 + Math.sin(a) * M.len; s.wid = M.wid; }
  else s.r = M.r;
  strikes.push(s);
  if (typeof REC !== 'undefined' && REC.on) recMajor('cas', x, y, M.name());
  Sfx.play('casCall', x, y, 1, 2600);
  // 기총 소사는 경고 구역도 알림도 없음 (아무도 미리 알 수 없음 — 맞고 나서야 피함)
  const pv = M.id !== 'gun' && player && player.alive && !game.demo && strikeHits(s, player.x, player.y, 120);
  if (pv && owner !== player) announce(Lg('항공 지원이 들어옵니다! 붉은 구역을 벗어나세요', 'Air strike incoming! Leave the red zone'), '#ff5d5d', 2.6);
  else if (isPlayerView(owner)) toast(Lg(`${M.name()} 요청 — ${M.delay.toFixed(1)}초 후 도착`, `${M.name()} called — arriving in ${M.delay.toFixed(1)}s`), '#ff7b7b');
}
// 점이 공습 범위 안인가 (pad만큼 여유)
function strikeHits(s, x, y, pad) {
  pad = pad || 0;
  if (s.r) return dist(x, y, s.x, s.y) < s.r + pad;
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L2 = dx * dx + dy * dy, t = clamp(((x - s.x0) * dx + (y - s.y0) * dy) / L2, 0, 1);
  return dist(x, y, s.x0 + dx * t, s.y0 + dy * t) < s.wid / 2 + pad;
}
function strikeNearest(s, x, y) {
  if (s.r) return { x: s.x, y: s.y };
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L2 = dx * dx + dy * dy, t = clamp(((x - s.x0) * dx + (y - s.y0) * dy) / L2, 0, 1);
  return { x: s.x0 + dx * t, y: s.y0 + dy * t };
}
function updateStrikes(dt) {
  for (let i = strikes.length - 1; i >= 0; i--) {
    const s = strikes[i];
    s.t -= dt; s.smokeT -= dt;
    if (s.t > 0 && s.smokeT <= 0 && s.mode !== 'gun') { s.smokeT = 0.06; spawnP({ kind: 'smoke', x: s.x + rand(-6, 6), y: s.y + rand(-6, 6), vx: rand(-20, 20), vy: rand(-45, -15), drag: 0.4, life: 2.2, size: 8, size2: 46, alpha: 0.55, color: 'red', layer: 1 }); }
    if (s.mode === 'gun') {
      if (s.t <= 0.6 && !s.jet) { s.jet = { k: 0 }; Sfx.play('jet', s.x, s.y, 1.2, 4000); }
      if (s.jet) s.jet.k += dt / 1.2;
      if (s.t <= 0) {
        if (!s.fired) { s.fired = true; Sfx.play('gunrun', s.x0, s.y0, 1.3, 3600); }
        const prev = s.prog; s.prog = Math.min(1, s.prog + dt / 0.85);
        const n = Math.max(1, Math.round((s.prog - prev) * 46));
        for (let k = 0; k < n; k++) gunRunImpact(s, lerp(prev, s.prog, (k + 1) / n));
        if (s.prog >= 1 && (!s.jet || s.jet.k >= 1)) strikes.splice(i, 1);
      }
    } else if (s.mode === 'carp') {
      if (s.t <= 1.3 && !s.jet) { s.jet = { k: 0 }; Sfx.play('jet', s.x, s.y, 1.2, 4000); }
      if (s.jet) s.jet.k += dt / 2.2;
      if (s.t <= 0 && !s.fired) {
        s.fired = true; Sfx.play('whistle', s.x, s.y, 1, 2600);
        for (let k = 0; k < 7; k++) {
          const f = (k + 0.5) / 7, bx = lerp(s.x0, s.x1, f) + rand(-18, 18), by = lerp(s.y0, s.y1, f) + rand(-18, 18);
          schedule(k * 0.13, () => { explode(bx, by, 115, 62, s.owner, Lg('CAS 융단 폭격', 'CAS Carpet Bomb'), { cas: true }); addDecal('crater', bx, by, 40); });
        }
      }
      if (s.fired && s.jet.k >= 1) strikes.splice(i, 1);
    } else {
      if (s.t <= 0.9 && !s.whistle) { s.whistle = true; Sfx.play('whistle', s.x, s.y, 1.2, 3000); }
      if (s.t <= 0) {
        explode(s.x, s.y, 215, 135, s.owner, Lg('CAS 정밀 폭격', 'CAS Precision Strike'), { cas: true });
        addDecal('crater', s.x, s.y, 80);
        for (const o of queryRect(s.x - 150, s.y - 150, s.x + 150, s.y + 150)) if (!o.dead && o.destructible) damageObstacle(o, 400, s.owner);
        strikes.splice(i, 1);
      }
    }
  }
}
function gunRunImpact(s, f) {
  const nx = -Math.sin(s.a), ny = Math.cos(s.a), j = rand(-s.wid / 2, s.wid / 2);
  const x = lerp(s.x0, s.x1, f) + nx * j, y = lerp(s.y0, s.y1, f) + ny * j;
  if (x < 0 || y < 0 || x > WORLD || y > WORLD) return;
  if (inView(x, y, 60)) {
    spawnP({ kind: 'smoke', x, y, vx: rand(-30, 30), vy: rand(-30, 30), drag: 2, life: 0.6, size: 6, size2: 22, alpha: 0.4, color: 'dust', layer: 1 });
    sparkFx(x, y, 0, -1, 2, '#ffd27a');
    if (chance(0.25)) addDecal('scorch', x, y, 7);
  }
  for (const m of minesNear(x, y, 32)) if (m.trig < 0 && dist2(x, y, m.x, m.y) < 32 * 32) m.trig = rand(0.03, 0.1);   // 기총 소사는 지나가는 줄의 지뢰를 확실히 터뜨림
  const roof = buildingAt(x, y);
  if (roof && roof.roofStyle) return;           // 지붕이 막아 줌
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground' || e.hop || dist2(e.x, e.y, x, y) > 34 * 34) continue;
    if (e.building && e.building.roofStyle) continue;
    const cd = s.hitCd.get(e.id) || 0; if (cd > game.time) continue;
    s.hitCd.set(e.id, game.time + 0.07);
    hurt(e, e.vehicle && VEHICLES[e.vehicle.type].protect ? 14 : 30, s.owner, Lg('CAS 기총 소사', 'CAS Gun Run'));   // v6.7.2: 2배
    s.felt.add(e.id);   // 맞은 뒤에야 알아채고 피함
  }
  for (const v of vehicles) if (!v.dead && dist2(v.x, v.y, x, y) < 50 * 50) { damageVehicle(v, 18, s.owner); if (v.driver) s.felt.add(v.driver.id); }
  for (const o of queryRect(x - 20, y - 20, x + 20, y + 20)) if (!o.dead && o.destructible) damageObstacle(o, 36, s.owner);
}

// ---------- 지뢰 ----------
function placeMine(e, type) {
  if (!canAct(e) || e.inv[type] <= 0 || e.fireCd > 0 || e.deployT > 0) return false;
  const a = e.angle, x = e.x + Math.cos(a) * 30, y = e.y + Math.sin(a) * 30;
  let bad = inWater(x, y) || x < 30 || y < 30 || x > WORLD - 30 || y > WORLD - 30 || raycast(e.x, e.y, x, y);
  if (!bad) for (const o of queryRect(x - 14, y - 14, x + 14, y + 14)) if (!o.dead && (o.shape === 'rect' ? (x > o.x - 10 && x < o.x + o.w + 10 && y > o.y - 10 && y < o.y + o.h + 10) : dist2(x, y, o.x, o.y) < (o.r + 10) ** 2)) bad = true;
  if (!bad) for (const m of minesNear(x, y, 36)) if (dist2(x, y, m.x, m.y) < 36 * 36) bad = true;
  if (bad) { if (isPlayerView(e)) { toast(Lg('여기에는 설치할 수 없습니다', "Can't place here"), '#ff9f6b'); e.fireCd = 0.3; } return false; }
  // 같은 사람이 설치한 지뢰가 상한을 넘으면 가장 오래된 것부터 해체
  const own = mines.filter(m => m.owner === e && m.type === type);
  if (own.length >= MINE_CAP[type]) { const o = own[0]; mines.splice(mines.indexOf(o), 1); sparkFx(o.x, o.y, 0, -1, 5, '#aab'); if (typeof REC !== 'undefined' && REC.on) recMineRem(o); }
  e.inv[type]--; e.fireCd = 0.65; e.punchT = 0.3; e.punchSide = 1; e.heal = null;
  mineDirty();
  const nm = { type, x, y, owner: e, armT: 1.5, trig: -1, known: new Set([e.id]), rot: rand(0, TAU), t: 0 };
  mines.push(nm);
  if (typeof REC !== 'undefined' && REC.on) recMineAdd(nm);
  for (let i = 0; i < 5; i++) spawnP({ kind: 'smoke', x, y, vx: rand(-30, 30), vy: rand(-30, 30), drag: 3, life: 0.5, size: 4, size2: 12, alpha: 0.3, color: 'dust', layer: 0 });
  Sfx.play('mineSet', isPlayerView(e) ? null : x, isPlayerView(e) ? null : y, 0.9, 420);
  if (isPlayerView(e) && !e.mineTip) { e.mineTip = true; toast(type === 'mine' ? Lg('대인 지뢰 설치 — 1.5초 후 작동, 나에게는 터지지 않음', 'AP mine placed — arms in 1.5s, never triggers on you') : Lg('대전차 지뢰 설치 — 차량만 반응', 'AT mine placed — only vehicles trigger it'), '#ffcf5c'); }
  afterThrowCheck(e);
  return true;
}
function triggerMine(m, by) {
  if (m.trig >= 0) return;
  m.trig = m.type === 'mine' ? 0.22 : 0.02; if (by) m.detBy = by;
  Sfx.play('mineClick', m.x, m.y, 1, 700);
  if (by && isPlayerView(by) && m.type === 'mine') toast(Lg('딸깍…!', 'Click…!'), '#ff4d6d');
}
function detonateMine(m) {
  const src = m.detBy && m.detBy.name ? m.detBy : m.owner;
  if (m.type === 'mine') explode(m.x, m.y, 105, 80, src, grenadeLabel('mine'), { small: true, mine: true });
  else {
    for (const v of vehicles) if (!v.dead && dist(v.x, v.y, m.x, m.y) < 80) damageVehicle(v, 270, src);
    explode(m.x, m.y, 150, 60, src, grenadeLabel('atmine'), { mine: true });
  }
  addDecal('crater', m.x, m.y, m.type === 'mine' ? 26 : 44);
}
// ---------- 지뢰 공간 색인: 지뢰밭(수백 개)에서도 근처 지뢰만 빠르게 찾기 ----------
const MG = 240;
let mineGrid = null, mineGridArr = null, mineGridN = -1, mineGridF = null, mineGridL = null;
function mineDirty() { mineGrid = null; }
function mineIndex() {
  const f = mines[0], l = mines[mines.length - 1];
  if (mineGrid && mineGridArr === mines && mineGridN === mines.length && mineGridF === f && mineGridL === l) return mineGrid;
  mineGrid = new Map(); mineGridArr = mines; mineGridN = mines.length; mineGridF = f; mineGridL = l;
  for (const m of mines) { const k = Math.floor(m.x / MG) * 4096 + Math.floor(m.y / MG); let a = mineGrid.get(k); if (!a) mineGrid.set(k, a = []); a.push(m); }
  return mineGrid;
}
function minesInRect(x0, y0, x1, y1) {
  const out = []; if (!mines.length) return out;
  const G = mineIndex(), a = Math.floor(x0 / MG), b = Math.floor(y0 / MG), c = Math.floor(x1 / MG), d = Math.floor(y1 / MG);
  for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { const arr = G.get(i * 4096 + j); if (arr) for (const m of arr) if (m.x >= x0 && m.x <= x1 && m.y >= y0 && m.y <= y1) out.push(m); }
  return out;
}
// 위장: 누군가 가까이 와서 드러난 지뢰는 MINE_FADE초에 걸쳐 다시 숨음. 드러나 있는 동안만 총으로 맞힐 수 있음 (대인 3발). 대전차 지뢰는 폭발로만 제거.
const MINE_SEE_R = 95, MINE_HOLD = 6, MINE_FADE = 6, MINE_SHOTS = 3;   // 드러난 뒤 6초는 그대로, 그다음 6초에 걸쳐 다시 숨음
function mineReveal(m) { return m.seenT == null ? 0 : clamp(1 - (game.time - m.seenT - MINE_HOLD) / MINE_FADE, 0, 1); }
function mineShootable(m, by) { return m.type === 'mine' && m.armT <= 0 && (m.owner === by || mineReveal(m) > 0); }
function minesNear(x, y, r) { return minesInRect(x - r, y - r, x + r, y + r); }
function updateMines(dt) {
  for (let i = mines.length - 1; i >= 0; i--) {
    const m = mines[i];
    m.t += dt; m.armT -= dt;
    if (m.trig >= 0) {
      m.trig -= dt;
      if (m.trig <= 0) { mines.splice(i, 1); mineDirty(); if (typeof REC !== 'undefined' && REC.on) recMineRem(m); detonateMine(m); if (m.field != null) fieldNavClear(m.x, m.y); }
      continue;
    }
  }
  if (!mines.length) return;
  // 밟기 판정은 사람·차량 쪽에서 근처 지뢰만 찾아 봄 · 누군가 가까이 오면 위장이 잠시 풀림
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground' || e.elev) continue;
    for (const m of minesNear(e.x, e.y, MINE_SEE_R)) if (dist2(e.x, e.y, m.x, m.y) < MINE_SEE_R * MINE_SEE_R) m.seenT = game.time;
    if (e.vehicle || e.hop) continue;   // 점프 중엔 밟지 않음
    for (const m of minesNear(e.x, e.y, 28)) {
      if (m.type !== 'mine' || m.trig >= 0 || m.armT > 0) continue;   // 설치자 본인도 밟으면 터짐
      if (dist2(e.x, e.y, m.x, m.y) < 28 * 28) triggerMine(m, null);
    }
  }
  for (const v of vehicles) {
    if (v.dead || v.z > 2) continue;
    const D = VEHICLES[v.type], rr = D.len * 0.45 + 12, moving = Math.abs(v.vx) + Math.abs(v.vy) >= 15;
    for (const m of minesNear(v.x, v.y, rr)) {
      if (m.trig >= 0 || m.armT > 0 || (!moving && m.type === 'atmine')) continue;
      if (dist2(v.x, v.y, m.x, m.y) < rr * rr) triggerMine(m, null);
    }
  }
}
// 폭발 → 주변 지뢰 유폭, 추적탄 유폭
let chainOpt = {};
function chainOrdnance(x, y, radius) {
  // 지뢰밭 지뢰는 유폭 확률이 낮음 (한 번에 길 전체가 열리지 않게). 기총 소사·폭격은 높음
  const R2 = (radius * 0.85) ** 2;
  for (const m of minesNear(x, y, radius)) {
    if (m.trig >= 0 || dist2(x, y, m.x, m.y) >= R2) continue;
    if (m.field != null && !chance(chainOpt.cas ? 0.85 : chainOpt.mine ? 0.03 : 0.8)) continue;
    m.trig = rand(0.08, 0.18);
  }
  for (const g of grenades) if (g.type === 'seeker' && dist2(x, y, g.x, g.y) < (radius * 0.6) ** 2) g.fuse = Math.min(g.fuse, 0.08);
  for (const c of c4s) if (c.trig < 0 && dist2(x, y, c.x, c.y) < (radius * 0.7) ** 2) c.trig = rand(0.06, 0.14);
}
// 총알이 지뢰·추적탄·C4에 맞았는가: 맞으면 t(0~1) 반환
function bulletOrdnanceHit(b, dx, dy, bestT) {
  let hit = null;
  for (const m of minesInRect(Math.min(b.x, b.x + dx) - 12, Math.min(b.y, b.y + dy) - 12, Math.max(b.x, b.x + dx) + 12, Math.max(b.y, b.y + dy) + 12)) { if (!mineShootable(m, b.owner)) continue; const t = rayCircle(b.x, b.y, dx, dy, m.x, m.y, 11); if (t < bestT) { bestT = t; hit = { m }; } }
  for (const g of grenades) if (g.type === 'seeker' && g.z < 30) { const t = rayCircle(b.x, b.y, dx, dy, g.x, g.y, 10); if (t < bestT) { bestT = t; hit = { g }; } }
  for (const c of c4s) if (c.trig < 0) { const t = rayCircle(b.x, b.y, dx, dy, c.x, c.y, 11); if (t < bestT) { bestT = t; hit = { c }; } }
  return hit ? { t: bestT, ...hit } : null;
}
function shootOrdnance(hit, shooter) {
  if (hit.m) {
    const m = hit.m; m.hits = (m.hits || 0) + 1; m.seenT = game.time; sparkFx(m.x, m.y, 0, -1, 3);
    if (m.hits >= MINE_SHOTS) { m.detBy = shooter; m.trig = Math.min(m.trig < 0 ? 9 : m.trig, 0.04); }
    if (isPlayerView(shooter)) hud.hitmark = 0.2;
  }
  else if (hit.c) {
    const c = hit.c; c.detBy = shooter; c.trig = 0.01;
    sparkFx(c.x, c.y, 0, -1, 5, '#ffd27a');
    if (isPlayerView(shooter)) { hud.hitmark = 0.2; toast(Lg('C4 폭파!', 'C4 detonated!'), '#7dff8a'); }
  }
  else if (hit.g) {
    hit.g.hits = (hit.g.hits || 0) + 1; sparkFx(hit.g.x, hit.g.y, 0, -1, 3);
    if (isPlayerView(shooter)) hud.hitmark = 0.2;
    if (hit.g.hits < SEEK_HITS) return;   // 2발 맞아야 격추
    hit.g.fuse = 0; hit.g.owner = shooter; if (isPlayerView(shooter)) { toast(Lg('추적탄 격추!', 'Seeker shot down!'), '#7dff8a'); hud.hitmark = 0.25; }
  }
}
// 보는 사람에게 지뢰가 얼마나 보이는가 (0~1): 설치자는 항상, 다른 사람은 가까이 와야 또렷해짐
function mineAlpha(m, viewer) {
  if (!viewer) return 0.25;
  if (m.owner === viewer || game.cheat && game.cheat.esp) return 1;
  const d = dist(m.x, m.y, viewer.x, viewer.y);
  let a = d < 95 ? 0.9 : d < 170 ? lerp(0.9, 0.12, (d - 95) / 75) : 0.12;
  a = Math.max(a, 0.9 * mineReveal(m));
  if (biomeAt(m.x, m.y) === 'snow' || onRoad(m.x, m.y)) a = Math.min(1, a * 1.5);   // 눈밭·도로에서는 더 잘 보임
  if (isWeatherDark() && !wearsNvg(viewer) && d > 95) a *= 0.6;
  return a;
}
function knownMine(m, e) { return m.owner === e || m.known.has(e.id); }

// ---------- 위치추적 다트 ----------
function fireDart(e) {
  const a = e.angle;
  darts.push({ x: e.x + Math.cos(a) * (PR + 6), y: e.y + Math.sin(a) * (PR + 6), vx: Math.cos(a), vy: Math.sin(a), spd: 1500, trav: 0, range: 1100, owner: e, high: !!(e.elev || e.aimHigh) });
  Sfx.play('dart', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 700);
  return true;
}
function updateDarts(dt) {
  for (let i = darts.length - 1; i >= 0; i--) {
    const o = darts[i], step = o.spd * dt, dx = o.vx * step, dy = o.vy * step;
    let bt = Infinity, hitE = null;
    const r = raycast(o.x, o.y, o.x + dx, o.y + dy, o.high ? tallFilter : null);
    if (r) bt = r.t;
    for (const e of entities) {
      if (e === o.owner || !e.alive || e.state !== 'ground') continue;
      const t = rayCircle(o.x, o.y, dx, dy, e.vehicle ? e.vehicle.x : e.x, e.vehicle ? e.vehicle.y : e.y, e.vehicle ? 30 : PR + 3);
      if (t < bt) { bt = t; hitE = e; }
    }
    if (bt <= 1) {
      o.x += dx * bt; o.y += dy * bt;
      if (hitE) tagTarget(hitE, o.owner);
      else { sparkFx(o.x, o.y, -o.vx, -o.vy, 3, '#ff8be0'); Sfx.play('metal', o.x, o.y, 0.5, 600); }
      darts.splice(i, 1); continue;
    }
    o.x += dx; o.y += dy; o.trav += step;
    if (o.trav > o.range) darts.splice(i, 1);
  }
}
const TRACK_TIME = 25;
function tagTarget(t, by) {
  t.tracks = (t.tracks || []).filter(k => k.by !== by && k.until > game.time);
  t.tracks.push({ by, until: game.time + TRACK_TIME });
  spawnP({ kind: 'ring', x: t.x, y: t.y, life: 0.6, size: 8, size2: 70, color: 'rgba(255,91,208,0.9)', width: 4, layer: 1 });
  Sfx.play('tagged', t.x, t.y, 1, 1100);
  if (isPlayerView(by)) { toast(Lg(`${t.name} 위치추적 시작 — ${TRACK_TIME}초`, `Tracking ${t.name} — ${TRACK_TIME}s`), '#ff8be0'); hud.hitmark = 0.25; }
  if (isPlayerView(t)) announce(Lg('위치추적 다트에 맞았습니다! 구급상자로 제거할 수 있어요', 'You were tagged by a tracker! A medkit removes it'), '#ff8be0', 3);
}
function isTrackedBy(t, by) { if (!t.tracks || !t.alive) return false; for (const k of t.tracks) if (k.by === by && k.until > game.time) return true; return false; }
function trackLeft(t, by) { if (!t.tracks) return 0; let m = 0; for (const k of t.tracks) if ((!by || k.by === by) && k.until > m) m = k.until; return Math.max(0, m - game.time); }
function clearTracks(t) { if (t.tracks && t.tracks.length) { t.tracks = []; if (isPlayerView(t)) toast(Lg('위치추적 다트 제거', 'Tracker removed'), '#7dff8a'); } }

function updateOrdnance(dt) {
  updateMines(dt);
  updateStrikes(dt);
  updateDarts(dt);
  if (typeof updateFireZones === 'function') updateFireZones(dt);
  if (typeof updateC4s === 'function') updateC4s(dt);
  if (hud.flashT > 0) hud.flashT = Math.max(0, hud.flashT - dt);
  // 추적당하는 플레이어: 주기적인 경고음
  const p = player;
  if (p && p.alive && !game.demo && trackLeft(p) > 0) { hud.trackBeepT = (hud.trackBeepT || 0) - dt; if (hud.trackBeepT <= 0) { hud.trackBeepT = 3.5; Sfx.play('trackPing'); } }
}

// ---------- 지뢰밭 뮤테이터 ----------
// 도로를 가로막는 띠 모양 지뢰밭 + 들판 한가운데 지뢰밭. 경고 표지판으로 테두리를 알려 주고, 지뢰 자체는 가까이 가야 보임.
// 대인 지뢰 위주에 대전차 지뢰 섞임. 총·수류탄 유폭으로는 일부만 터지고(지뢰밭 유폭 확률 낮음) CAS 기총 소사는 지나간 줄을 확실히 정리.
const MF = { roadN: 7, openN: 4, gap: 40, jit: 11, cost: 150 };   // cost: 지뢰가 남은 칸의 길찾기 비용 (봇은 거의 항상 돌아감)
function inMinefield(x, y, pad) {
  for (const F of world.minefields || []) {
    const dx = x - F.x, dy = y - F.y, u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c;
    if (Math.abs(u) < F.w / 2 + (pad || 0) && Math.abs(v) < F.h / 2 + (pad || 0)) return F;
  }
  return null;
}
// 지뢰밭 지뢰가 터진 자리 주변에 남은 지뢰가 없으면 길찾기 비용을 되돌림 → 뚫린 길로 봇이 지나감
function fieldNavClear(x, y) {
  const i0 = Math.floor((x - 40) / NAV), i1 = Math.floor((x + 40) / NAV), j0 = Math.floor((y - 40) / NAV), j1 = Math.floor((y + 40) / NAV);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= NAV_N || j >= NAV_N || nav.cost[j * NAV_N + i] !== MF.cost) continue;
    const cx = (i + 0.5) * NAV, cy = (j + 0.5) * NAV;
    if (!minesNear(cx, cy, 34).some(m => m.trig < 0 && dist2(m.x, m.y, cx, cy) < 34 * 34)) nav.cost[j * NAV_N + i] = 1;
  }
}
// 아직 지뢰가 남은 지뢰밭 칸인가 (길이 뚫린 칸은 비용이 1로 돌아감)
function fieldCell(x, y) {
  const i = Math.floor(x / NAV), j = Math.floor(y / NAV);
  return i >= 0 && j >= 0 && i < NAV_N && j < NAV_N && nav.cost[j * NAV_N + i] === MF.cost;
}
// 선분이 남은 지뢰밭을 지나는가 (봇의 직진·경로 다듬기에서 사용)
function segInField(x1, y1, x2, y2) {
  if (!world.minefields || !world.minefields.length) return false;
  const L = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(L / (NAV * 0.8));
  for (let k = 1; k <= n; k++) { const t = k / n; if (fieldCell(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return true; }
  return false;
}
function genMinefields(seed) {
  world.minefields = [];
  if (!MUT.minefield || game.training) return;
  withSeed(hashSeed(seed, 77), () => {
    const okSpot = (x, y, r) => x > 300 && y > 300 && x < WORLD - 300 && y < WORLD - 300 && !inWater(x, y) && !world.buildings.some(b => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) && !world.minefields.some(F => dist(F.x, F.y, x, y) < 1700);
    // 1) 도로를 가로지르는 띠
    const cands = [];
    // 점프대 착지 지점(저중력 포함)이나 점프대 자체와 겹치는 지뢰밭은 만들지 않음
    const padClash = F => (world.pads || []).some(P => [[P.x, P.y], [P.tx, P.ty], [P.x + (P.tx - P.x) * 1.35, P.y + (P.ty - P.y) * 1.35]].some(([px, py]) => {
      const dx = px - F.x, dy = py - F.y, u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c;
      return Math.abs(u) < F.w / 2 + 170 && Math.abs(v) < F.h / 2 + 170;
    }));
    const addField = F => { if (padClash(F)) return false; world.minefields.push(F); return true; };
    for (const R of world.roads) for (let i = 2; i < R.pts.length - 2; i += 3) { const a = R.pts[i - 1], b = R.pts[i + 1]; cands.push({ x: R.pts[i].x, y: R.pts[i].y, ang: Math.atan2(b.y - a.y, b.x - a.x), w: R.w }); }
    for (let k = 0, made = 0; k < 400 && made < MF.roadN && cands.length; k++) {
      const c = cands[Math.floor(RND() * cands.length)];
      if (!okSpot(c.x, c.y, 260)) continue;
      // 길과 수직으로 놓인 띠: 폭(가로질러) = 도로 폭 + 양옆 여유, 깊이(길 방향) 150~200
      const across = c.ang + Math.PI / 2;
      if (addField({ x: c.x, y: c.y, w: (c.w + rand(260, 360)) * 2.2, h: rand(150, 200), c: Math.cos(across), s: Math.sin(across), road: true })) made++;
    }
    // 2) 들판의 넓은 지뢰밭
    for (let k = 0, made = 0; k < 400 && made < MF.openN; k++) {
      const x = rand(900, WORLD - 900), y = rand(900, WORLD - 900);
      if (!okSpot(x, y, 320) || onRoad(x, y)) continue;
      const a = rand(0, Math.PI);
      if (addField({ x, y, w: rand(420, 560) * 2.2, h: rand(200, 280), c: Math.cos(a), s: Math.sin(a), road: false })) made++;
    }
    // 지뢰 깔기: 엇갈린 격자 + 흔들기
    world.minefields.forEach((F, fi) => {
      F.signs = [];
      for (let u = -F.w / 2 + 16; u <= F.w / 2 - 16; u += MF.gap) for (let v = -F.h / 2 + 16, row = 0; v <= F.h / 2 - 16; v += MF.gap * 0.87, row++) {
        const uu = u + (row % 2 ? MF.gap / 2 : 0) + rand(-MF.jit, MF.jit), vv = v + rand(-MF.jit, MF.jit);
        if (Math.abs(uu) > F.w / 2 - 10) continue;
        const x = F.x + uu * F.c - vv * F.s, y = F.y + uu * F.s + vv * F.c;
        if (inWater(x, y) || circleBlocked(x, y, 12) || buildingAt(x, y)) continue;
        const at = onRoad(x, y) ? RND() < 0.35 : RND() < 0.12;
        mines.push({ type: at ? 'atmine' : 'mine', x, y, owner: null, armT: 0, trig: -1, known: new Set(), rot: rand(0, TAU), t: rand(0, 5), field: fi });
      }
      // 경고 표지판: 네 모서리 + 긴 변 가운데
      for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) {
        const u = su * (F.w / 2 + 14), v = sv * (F.h / 2 + 14);
        F.signs.push({ x: F.x + u * F.c - v * F.s, y: F.y + u * F.s + v * F.c });
      }
      // 길찾기 비용: 봇은 웬만하면 돌아감 (막지는 않음)
      const r = Math.hypot(F.w, F.h) / 2;
      for (let j = Math.floor((F.y - r) / NAV); j <= Math.floor((F.y + r) / NAV); j++) for (let i = Math.floor((F.x - r) / NAV); i <= Math.floor((F.x + r) / NAV); i++) {
        if (i < 0 || j < 0 || i >= NAV_N || j >= NAV_N) continue;
        if (inMinefield((i + 0.5) * NAV, (j + 0.5) * NAV, 18)) nav.cost[j * NAV_N + i] = MF.cost;
      }
    });
  });
  mineDirty();
}
