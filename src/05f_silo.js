// ---------- 미사일 사일로 (v5.8, v6.7.2 개편) ----------
// 맵마다 1곳. 탄약 없이 재사용 대기(120초)만 있다. 조작하면 바로 지도가 열리고 두 방식 중 하나로 쏜다:
//  ① 표적 추적: 고른 사람을 끝까지 쫓아감 — 피해 = 발사 시점 체력의 90% (건물·장갑차 안 70%), 폭발 범위 안의 다른 사람도 같은 숫자
//  ② 좌표 타격: 지도에서 찍은 곳에 떨어짐 — 반경 690, 가운데 110에서 바깥으로 갈수록 줄어듦 (실내 70%)
// 쏜 사람의 화면은 발사부터 폭발까지 미사일을 따라간다 (그동안 캐릭터는 무방비, 맞거나 SPACE·RMB면 바로 복귀).
const SILO = { cd: 120, useR: 62, outRate: 0.9, inRate: 0.7, splashR: 230, strikeR: 690, strikeDmg: 110, reveal: 4, alt: 1900, asc: 0.85, des: 0.65 };
const SILO_MODES = [
  { id: 'track', name: () => Lg('표적 추적', 'Hunter-Killer'), tip: () => Lg('고른 사람을 끝까지 쫓아감 · 체력의 90% (실내 70%)', 'Chases one player · 90% of their HP (70% indoors)') },
  { id: 'coord', name: () => Lg('좌표 타격', 'Grid Strike'), tip: () => Lg('찍은 곳에 떨어짐 · 아주 넓은 폭발', 'Lands on the marked spot · huge blast') },
];
let ballistics = [];
// 조작반은 부술 수 있음 (v6.8): 수류탄을 바로 옆에서 맞을 정도. 총알·근접은 30%만 (주먹이면 한참 쳐야 함)
const CONSOLE_HP = 120, CONSOLE_HIT = 0.3;
function makeSiloConsole(x, y) { return { type: 'console', shape: 'rect', x: x - 22, y: y - 13, w: 44, h: 26, metal: true, height: 46, hp: CONSOLE_HP, maxHp: CONSOLE_HP, destructible: true, hitMul: CONSOLE_HIT }; }
function addMissileSilo(x, y) {
  if (!circleFree(x, y, 150, 24)) return null;
  const S = { x, y, cx: x, cy: y + 118, cd: 0, op: null, phase: 'idle', t: 0, target: null, doors: 0, launchT: -99, sirenT: 0 };
  S.con = addObstacle(makeSiloConsole(S.cx, S.cy)); S.con.silo = S;
  world.silos.push(S);
  return S;
}
// 섬 생성 마지막에: 군사기지 근처를 먼저, 그다음 들판·농장·사막·설원·숲 (도시·항구·화산 제외)
function genSilos() {
  const n = 1;   // v6.7.2: 맵마다 한 곳
  const pref = ['military', 'plains', 'farm', 'desert', 'snow', 'forest'];
  for (let i = 0; i < 900 && world.silos.length < n; i++) {
    const regs = world.regions.filter(R => pref.includes(R.biome) && (world.silos.length || i > 300 || R.biome === 'military'));
    if (!regs.length) continue;
    const R = pick(regs), p = randInCircle(R.cx, R.cy, 1350);
    if (p.x < 700 || p.y < 700 || p.x > WORLD - 700 || p.y > WORLD - 700) continue;
    if (world.silos.some(S => dist(S.x, S.y, p.x, p.y) < 3200)) continue;
    addMissileSilo(p.x, p.y);
  }
}
function siloNear(e, r) {
  for (const S of world.silos) if (dist(e.x, e.y, S.cx, S.cy) < (r || SILO.useR)) return S;
  return null;
}
function siloBroken(S) { return !!(S.con && (S.con.broken || S.con.dead)); }
function siloReady(S) { return S.phase === 'idle' && !S.op && S.cd <= 0 && !siloBroken(S); }
function siloExposed(e) { return (e.siloRevealT || 0) > game.time; }   // 금고실 경보만 (사일로 조작은 노출 안 됨, v6.4.7)
function siloCovered(e) { return !!e.building || !!(e.vehicle && VEHICLES[e.vehicle.type].protect); }
function siloTargets(e) { return entities.filter(o => o !== e && o.alive && (!o.dummy || game.training) && (o.state === 'ground' || o.state === 'air')); }
function siloStart(e, S) {
  if (!canAct(e) || !siloReady(S)) return false;
  S.op = e; S.phase = 'select'; S.t = 0; S.target = null; S.mode = e.siloMode || 0; S.sirenT = 0; e.silo = S;
  e.heal = null; e.cook = null; e.sprintIn = false;
  breakCloak(e);
  Sfx.play('siloBoot', isPlayerView(e) ? null : S.x, isPlayerView(e) ? null : S.y, 1, 2200);
  if (isPlayerView(e)) game.fullmap = true;
  return true;
}
function siloCancel(S, msg) {
  const e = S.op;
  if (e) { e.silo = null; if (isPlayerView(e)) { game.fullmap = false; if (msg) toast(msg, '#ff9f6b'); } }
  S.op = null; S.phase = 'idle'; S.target = null; S.t = 0;
}
function siloSetMode(S, m) {
  m = ((m % SILO_MODES.length) + SILO_MODES.length) % SILO_MODES.length;
  if (S.mode === m) return;
  S.mode = m; if (S.op) S.op.siloMode = m;
  if (S.op && isPlayerView(S.op)) Sfx.play('casMode');
}
// ① 표적 추적: 사람을 고르면 바로 발사
function siloSelect(S, T) {
  if (!S.op || S.phase !== 'select' || !T || !T.alive || T === S.op) return false;
  return siloLaunch(S, T, T.x, T.y);
}
// ② 좌표 타격: 지도 위 한 점
function siloStrikeAt(S, x, y) {
  if (!S.op || S.phase !== 'select') return false;
  return siloLaunch(S, null, clamp(x, 0, WORLD), clamp(y, 0, WORLD));
}
function siloFlight(d) { return SILO.asc + SILO.des + 0.45 + d / 11000; }   // 보통 2.5초 안팎
function siloLaunch(S, T, x, y) {
  const e = S.op; if (!e) return false;
  const coord = !T, fl = siloFlight(dist(S.x, S.y, x, y));
  const b = { mode: coord ? 'coord' : 'track', sx: S.x, sy: S.y, x: S.x, y: S.y, z: 0, t: 0, T: fl, target: T, hp0: T ? T.hp : 0, tx: x, ty: y, owner: e, trail: [], beepT: 0, vx: S.x, vy: S.y, va: -Math.PI / 2, whistle: false };
  ballistics.push(b);
  if (typeof REC !== 'undefined' && REC.on) recMajor('silo', x, y, Lg('탄도 미사일 발사', 'Ballistic launch'));
  S.cd = game.training ? 8 : SILO.cd; S.phase = 'cool'; S.launchT = game.time; S.op = null; S.target = null; e.silo = null;
  if (isPlayerView(e)) { game.fullmap = false; siloCamStart(b); }
  Sfx.play('siloLaunch', S.x, S.y, 1.3, 5200);
  shake(clamp(16 - dist(S.x, S.y, cam.x, cam.y) / 90, 0, 12));
  for (let i = 0; i < 34; i++) { const a = rand(0, TAU), sp = rand(80, 340); spawnP({ kind: 'smoke', x: S.x + Math.cos(a) * 30, y: S.y + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 1.3, life: rand(1.8, 3.4), size: 24, size2: 84, alpha: 0.5, layer: 1 }); }
  for (let i = 0; i < 16; i++) spawnP({ kind: 'fire', x: S.x + rand(-30, 30), y: S.y + rand(-30, 30), vx: rand(-90, 90), vy: rand(-90, 90), life: rand(0.4, 0.8), size: 30, size2: 6, layer: 1 });
  spawnP({ kind: 'ring', x: S.x, y: S.y, life: 0.6, size: 40, size2: 320, color: 'rgba(255,230,200,0.8)', width: 8, layer: 1 });
  if (!game.demo) {
    killFeed.unshift({ k: e.name, v: T ? T.name : Lg('좌표 타격', 'Grid Strike'), w: Lg('탄도 미사일 발사', 'Ballistic launch'), t: 7, kp: e === player, vp: T === player, msl: true });
    if (T === player) announce(Lg('탄도 미사일이 당신을 노립니다! 피할 수 없음 — 건물 안으로!', 'A ballistic missile is locked on you! Unavoidable — get indoors!'), '#ff4d4d', 3);
    else if (coord && player && player.alive && player !== e && dist(player.x, player.y, x, y) < SILO.strikeR + 150) announce(Lg('탄도 미사일 낙하 지점! 붉은 원 밖으로!', 'Ballistic strike zone! Get out of the red circle!'), '#ff4d4d', 2.6);
    else if (e !== player) toast(Lg('탄도 미사일 발사 감지', 'Ballistic launch detected'), '#ff9f6b');
  }
  return true;
}
// ---------- 발사한 사람의 화면: 미사일을 따라가는 카메라 ----------
function siloCamStart(b) {
  if (game.demo) return;
  game.siloCam = { b, x: b.sx, y: b.sy, z: 0, end: 0, t: 0 };
  prebakeTiles(b.tx, b.ty, 1, 3);
}
function siloCamEnd() { game.siloCam = null; }
function updateSiloCam(dt) {
  const C = game.siloCam; if (!C) return;
  C.t += dt;
  if (!player || !player.alive || game.finished) { game.siloCam = null; return; }
  const b = C.b;
  if (!C.end) {
    if (ballistics.includes(b)) { C.x = b.x; C.y = b.y; C.z = b.z; }
    else { C.end = game.time; C.x = b.tx; C.y = b.ty; C.z = 0; }
  } else if (game.time - C.end > 1.7) game.siloCam = null;
}
// 카메라가 볼 범위 (높이 올라갈수록 넓게, 떨어질 때 가까이, 터진 뒤 폭발 전체)
function siloCamView(C) {
  if (C.end) return C.b.mode === 'coord' ? 2300 : 1500;
  const hk = clamp(C.z / SILO.alt, 0, 1);
  return C.b.t < SILO.asc ? lerp(1300, 3300, hk) : lerp(1500, 3300, hk);
}
// 탄도 미사일 궤적: 수직 상승 → 고고도 순항(대상 위로) → 급강하. 대상이 움직이면 끝까지 따라간다
function ballisticPos(b) {
  const A = SILO.asc, D = SILO.des, t = b.t, H = SILO.alt;
  const ang = Math.atan2(b.ty - b.sy, b.tx - b.sx), ox = b.tx - Math.cos(ang) * 520, oy = b.ty - Math.sin(ang) * 520;
  if (t < A) { const u = t / A; return { x: b.sx, y: b.sy, z: H * u * u }; }
  if (t < b.T - D) { const u = siloEase((t - A) / Math.max(0.1, b.T - A - D)); return { x: lerp(b.sx, ox, u), y: lerp(b.sy, oy, u), z: H }; }
  const u = clamp((t - (b.T - D)) / D, 0, 1);
  return { x: lerp(ox, b.tx, u), y: lerp(oy, b.ty, u), z: H * (1 - u * u) };
}
function siloEase(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
function updateSilos(dt) {
  for (const S of world.silos) {
    wreckSmoke(S.con, dt);
    const opening = S.phase === 'select' || game.time - S.launchT < 3;
    S.doors = clamp(S.doors + (opening ? 1.3 : -0.5) * dt, 0, 1);
    if (S.phase === 'cool') { S.cd -= dt; if (S.cd <= 0) { S.cd = 0; S.phase = 'idle'; } continue; }
    const e = S.op; if (!e) continue;
    const moved = e === player && !e.ai && (e.moveX || e.moveY);
    if (!e.alive || e.state !== 'ground' || e.vehicle || dist(e.x, e.y, S.cx, S.cy) > SILO.useR + 24 || moved) {
      siloCancel(S, e.alive ? Lg('사일로 조작 취소', 'Silo operation cancelled') : null); continue;
    }
    if (isPlayerView(e) && !game.fullmap && !game.paused) { siloCancel(S, Lg('사일로 조작 취소', 'Silo operation cancelled')); continue; }
    S.t += dt; S.sirenT -= dt;
    if (S.sirenT <= 0) { S.sirenT = 1.2; Sfx.play('siren', S.x, S.y, 0.8, 2600); }
  }
}
function updateBallistics(dt) {
  for (let i = ballistics.length - 1; i >= 0; i--) {
    const b = ballistics[i], T = b.target;
    b.t += dt;
    if (T && T.alive && T.state !== 'plane') { b.tx = clamp(T.x, 0, WORLD); b.ty = clamp(T.y, 0, WORLD); }
    const p = ballisticPos(b); b.x = p.x; b.y = p.y; b.z = p.z;
    // 연기 자취 (월드 좌표 + 고도)
    const tr = b.trail; tr.push({ x: b.x + rand(-4, 4), y: b.y + rand(-4, 4), z: b.z, t: game.time });
    while (tr.length && game.time - tr[0].t > 2.6) tr.shift();
    if (tr.length > 160) tr.splice(0, tr.length - 160);
    const left = b.T - b.t;
    if (T === player && T.alive && !game.demo) {
      b.beepT -= dt;
      if (b.beepT <= 0) { b.beepT = clamp(left / 9, 0.09, 1); Sfx.play('ballisticWarn'); }
    }
    if (!b.whistle && left < 2) { b.whistle = true; Sfx.play('ballWhistle', b.tx, b.ty, 1, 1800); }
    if (left <= 0) { ballistics.splice(i, 1); ballisticImpact(b); }
  }
}
function ballisticImpact(b) {
  const T = b.target, x = b.tx, y = b.ty, coord = b.mode === 'coord', R = coord ? SILO.strikeR : SILO.splashR;
  if (coord) explode(x, y, SILO.strikeR, SILO.strikeDmg, b.owner, Lg('좌표 타격 미사일', 'Grid Strike Missile'), { coord: true, objR: 320 });
  else {
    const label = Lg('탄도 미사일', 'Ballistic Missile');
    // 피해 = 발사 시점 표적 체력의 90% (건물 안 70%). 폭발 범위 안의 다른 사람도 같은 숫자를 그대로 받음
    const dmg = ballisticDamage(b);
    if (T && T.alive && T.state === 'ground' && dist(T.x, T.y, x, y) < 40) {
      if (T.vehicle) damageVehicle(T.vehicle, 320, b.owner);
      if (T.alive) hurt(T, dmg, b.owner, label, { blast: true, ballistic: true, noArmor: true });
    }
    explode(x, y, SILO.splashR, 60, b.owner, label, { skip: T, flat: dmg });
  }
  Sfx.play('bigBoom', x, y, 1.5, coord ? 9000 : 6000);
  if (coord) Sfx.play('quake', x, y, 1, 6000);
  shake(clamp((coord ? 34 : 26) - dist(x, y, cam.x, cam.y) / (coord ? 110 : 70), 0, coord ? 26 : 20));
  // 불덩이 · 충격파 고리 · 버섯구름 기둥
  spawnP({ kind: 'flash', x, y, life: 0.35, size: R * 3.2, layer: 1 });
  spawnP({ kind: 'ring', x, y, life: 0.7, size: 30, size2: R * 1.15, color: 'rgba(255,235,200,0.95)', width: coord ? 16 : 9, layer: 1 });
  spawnP({ kind: 'ring', x, y, life: 1.1, size: 20, size2: R * 0.8, color: 'rgba(255,140,60,0.7)', width: coord ? 26 : 12, layer: 1 });
  const nF = coord ? 40 : 18;
  for (let i = 0; i < nF; i++) { const a = rand(0, TAU), sp = rand(80, coord ? 620 : 380); spawnP({ kind: 'fire', x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.2, life: rand(0.5, 1.1), size: coord ? 46 : 32, size2: 8, layer: 1 }); }
  for (let i = 0; i < nF; i++) { const a = rand(0, TAU), sp = rand(120, coord ? 520 : 420); spawnP({ kind: 'smoke', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 1.6, life: rand(2, 3.6), size: 28, size2: coord ? 130 : 90, alpha: 0.45, layer: 1 }); }
  for (let i = 0; i < (coord ? 14 : 6); i++) spawnP({ kind: 'smoke', x: x + rand(-40, 40), y: y + rand(-40, 40), vx: rand(-25, 25), vy: rand(-150, -60), drag: 0.5, life: rand(3, 4.5), size: 40, size2: coord ? 170 : 110, alpha: 0.5, layer: 1 });
  addDecal('crater', x, y, coord ? 150 : 90);
  if (coord) for (let i = 0; i < 10; i++) { const a = rand(0, TAU), r = rand(160, SILO.strikeR * 0.75); addDecal('scorch', x + Math.cos(a) * r, y + Math.sin(a) * r, rand(30, 60)); }
  if (game.siloCam && game.siloCam.b === b) slowmo(0.4, 0.8);
}
function ballisticDamage(b) { const T = b.target; return Math.max(1, Math.round((b.hp0 || 100) * (T && siloCovered(T) ? SILO.inRate : SILO.outRate))); }
function incomingBallistic(e) { for (const b of ballistics) if (b.target === e) return b; return null; }

// ---------- 플레이어 조작 ----------
// 지도에서 표적 클릭 (소비했으면 true)
let siloUi = [];   // 지도 위 방식 버튼 (그릴 때 채움)
function siloClick(mx, my, button) {
  const p = player, S = p && p.silo;
  if (!S || game.demo) return false;
  if (button === 2) { siloCancel(S, Lg('사일로 조작 취소', 'Silo operation cancelled')); return true; }
  if (S.phase !== 'select') return true;
  for (const u of siloUi) if (mx >= u.x && mx <= u.x + u.w && my >= u.y && my <= u.y + u.h) { siloSetMode(S, u.m); return true; }
  if (SILO_MODES[S.mode].id === 'track') { const T = siloPickAt(mx, my); if (T) siloSelect(S, T); return true; }
  const R = siloMapRect();
  if (mx >= R.x && my >= R.y && mx <= R.x + R.S && my <= R.y + R.S) siloStrikeAt(S, (mx - R.x) / R.k, (my - R.y) / R.k);
  return true;
}
// 지도를 연 동안 키: R · 1 · 2로 방식 변경
function siloKey(code) {
  const S = player && player.silo; if (!S) return false;
  if (code === 'KeyR' || code === 'Tab') { siloSetMode(S, S.mode + 1); return true; }
  if (code === 'Digit1' || code === 'Digit2') { siloSetMode(S, code === 'Digit1' ? 0 : 1); return true; }
  return false;
}
function siloInteract(p, S) {
  if (p.silo) { siloCancel(S, Lg('사일로 조작 취소', 'Silo operation cancelled')); return; }
  if (siloBroken(S)) { toast(Lg('조작반이 파괴되었습니다', 'The console is destroyed'), '#ff6b6b'); return; }
  if (S.op && S.op !== p) { toast(Lg('다른 사람이 조작 중입니다', 'Someone else is at the controls'), '#ff9f6b'); return; }
  if (S.cd > 0) { toast(Lg(`재장전 중 — ${Math.ceil(S.cd)}초`, `Reloading — ${Math.ceil(S.cd)}s`), '#ff9f6b'); return; }
  siloStart(p, S);
}
// 전체 지도 사각형 (지도 그리기·사일로·관제소·치트 클릭이 모두 같은 값을 씀)
function siloMapRect() { const Sz = Math.min(W * 0.86, H * 0.8); return { x: (W - Sz) / 2, y: (H - Sz) / 2 - 12, S: Sz, k: Sz / WORLD }; }
function siloPickAt(mx, my) {
  const R = siloMapRect(); let best = null, bd = 22;
  for (const o of siloTargets(player)) { const d = Math.hypot(R.x + o.x * R.k - mx, R.y + o.y * R.k - my); if (d < bd) { bd = d; best = o; } }
  return best;
}

// ---------- AI ----------
// 사일로를 쓸 만한가: 미사일 2발 + 근처의 준비된 사일로 + 싸우는 중이 아님
function aiSiloPlan(e) {
  const ai = e.ai;
  if (ai.siloGo || e.vehicle || e.elev || ai.target || ai.zoneUrgent || e.hp < 40) return;
  for (const S of world.silos) {
    if (!siloReady(S) || dist(e.x, e.y, S.cx, S.cy) > 1500 || !inZoneSafe(S.cx, S.cy)) continue;
    if (entities.some(o => o !== e && o.ai && o.ai.siloGo === S)) continue;
    ai.siloGo = S; ai.siloGoT = game.time + 30; return;
  }
}
// 사일로로 이동 (aiIdleMove에서): 도착하면 조작 시작
function aiSiloMove(e) {
  const ai = e.ai, S = ai.siloGo;
  if (!S) return null;
  if (!siloReady(S) || game.time > ai.siloGoT || ai.target) { ai.siloGo = null; return null; }
  if (dist(e.x, e.y, S.cx, S.cy) < 44) { siloStart(e, S); ai.siloGo = null; return null; }
  ai.mode = 'silo';
  return { x: S.cx, y: S.cy + 30 };
}
// 조작 중: 가까이 적이 보이면 포기하고 싸움, 아니면 잠깐 살펴본 뒤 두 방식 중 더 이득인 쪽으로 발사
function aiSiloOperate(e) {
  const S = e.silo, ai = e.ai, T = ai.target;
  if (T && T.alive && ai.visible && dist(e.x, e.y, T.x, T.y) < 450) { siloCancel(S); return false; }
  e.moveX = 0; e.moveY = 0; e.firing = false; e.sprintIn = false;
  if (S.phase === 'select' && S.t > 0.45 + (1 - (ai.iq == null ? 0.5 : ai.iq)) * 1.1) {
    const plan = aiSiloChoose(e);
    if (!plan) siloCancel(S);
    else if (plan.T) { siloSetMode(S, 0); siloSelect(S, plan.T); }
    else { siloSetMode(S, 1); siloStrikeAt(S, plan.x, plan.y); }
  }
  return true;
}
// 추적 표적 고르기: 현상수배 > 나를 공격한 적 > 처치 수가 많은 위협, 너무 가까운 대상(폭발 범위)은 제외
function aiSiloTarget(e) {
  let best = null, bs = -1;
  const hitBy = e.lastHit && game.time - e.lastHit.t < 40 ? e.lastHit.e : null;
  for (const o of siloTargets(e)) {
    if (o.state !== 'ground') continue;
    const d = dist(e.x, e.y, o.x, o.y); if (d < SILO.splashR + 120) continue;
    let s = o.kills * 60 + Math.min(400, o.dmg * 0.3) + rand(0, 40);
    if (o === game.bounty) s += 1000;
    if (o === hitBy) s += 600;
    s += o.hp * 0.8;   // 체력이 많을수록 큰 피해
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// 표적 추적 점수와 좌표 타격 점수(모여 있거나 숨어 있는 적)를 비교
function aiSiloChoose(e) {
  const T = aiSiloTarget(e), hitBy = e.lastHit && game.time - e.lastHit.t < 40 ? e.lastHit.e : null;
  let best = null, bs = 0;
  if (T) { bs = T.hp * (siloCovered(T) ? SILO.inRate : SILO.outRate) + (T === game.bounty ? 150 : 0) + (T === hitBy ? 40 : 0); best = { T }; }
  const foes = siloTargets(e).filter(o => o.state === 'ground');
  for (const c of foes) {
    if (dist(e.x, e.y, c.x, c.y) < SILO.strikeR + 220) continue;   // 나까지 휘말리면 안 됨
    let sc = 0;
    for (const o of foes) {
      const d = dist(c.x, c.y, o.x, o.y); if (d > SILO.strikeR * 0.85) continue;
      const dmg = SILO.strikeDmg * (0.15 + 0.85 * (1 - d / SILO.strikeR)) * (siloCovered(o) ? SILO.inRate : 1);
      const still = o.building || o.elev || (o.speedNow || 0) < 60 ? 1 : 0.55;   // 움직이는 적은 빠져나갈 수 있음
      sc += Math.min(o.hp, dmg) * still + (o === game.bounty ? 60 : 0) + (o === hitBy ? 40 : 0);
    }
    if (sc > bs * 1.15) { bs = sc; best = { x: c.x, y: c.y }; }
  }
  return best;
}
// 탄도 미사일에 노려지면: 회복하고 가까운 건물 안으로 (피해가 체력의 90% → 70%)
// 좌표 타격 원 안이면: 시간 안에 원 밖으로 나갈 수 있으면 바깥으로, 아니면 가까운 지붕 밑으로
function aiBallisticReact(e) {
  const b = incomingBallistic(e);
  if (!b) {
    for (const c of ballistics) {
      if (c.mode !== 'coord') continue;
      const d = dist(e.x, e.y, c.tx, c.ty); if (d > SILO.strikeR + 60) continue;
      const left = c.T - c.t, run = left * moveSpeed(e) * 1.25, out = SILO.strikeR + 60 - d;
      if (e.elev) descendTower(e);
      const ux = d > 1 ? (e.x - c.tx) / d : 1, uy = d > 1 ? (e.y - c.ty) / d : 0;
      if (run < out && !e.building) { const B = nearestRoofedBuilding(e.x, e.y, Math.min(500, run)); if (B) return { x: B.x + B.w / 2, y: B.y + B.h / 2 }; }
      if (e.building && run < out) return null;
      e.sprintIn = true;
      return { x: clamp(e.x + ux * (out + 200), 60, WORLD - 60), y: clamp(e.y + uy * (out + 200), 60, WORLD - 60) };
    }
    return null;
  }
  const left = b.T - b.t;
  if (e.elev) descendTower(e);
  if (!e.heal && e.hp < 92 && e.inv.bandage + e.inv.medkit > 0 && left > 3 && !(e.ai.target && e.ai.visible)) maybeHeal(e);
  if (e.building) return null;
  const B = nearestRoofedBuilding(e.x, e.y, Math.min(700, left * moveSpeed(e) * 0.9));
  return B ? { x: B.x + B.w / 2, y: B.y + B.h / 2 } : null;
}
