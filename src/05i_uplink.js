// ============================================================
// 궤도 레이저 관제소 (v6.5)
// 군사기지 관제소(command) 북쪽 벽의 위성 조종 컴퓨터. 콘솔 앞에서 F로 접속하면
//  1) 지도에서 네모 구역을 마우스로 옮겨 LMB로 고름 (지도에는 사람이 나오지 않음)
//  2) 그 구역의 위성 카메라(4배율 시야)로 바뀜 — RMB·M은 구역 다시 고르기
//  3) LMB를 누르고 있는 동안만 레이저가 커서를 따라감 (초속 250: 걷기보다 살짝 빠르고 달리기보다 느림)
//     떼거나 8초를 다 쓰면 끝. 재충전 90초 (쏘지 않고 나가면 15초)
// 조작자는 콘솔 앞에 서 있어야 하고(움직이면 끊김) 그동안 무방비. 지붕 있는 건물 안은 피해 절반.
// ============================================================
const UPLINK = { cd: 90, cdCancel: 15, boot: 0.8, pick: 20, charge: 0.45, maxT: 8, dps: 45, inMul: 0.5, speed: 250, r: 58, useR: 64, view: 1320 };
let ulBeams = [];
function addUplink(b, rect, stand, face) {
  const o = addObstacle({ type: 'uplink', shape: 'rect', x: rect[0], y: rect[1], w: rect[2], h: rect[3], metal: true, height: 50, building: b, hp: CONSOLE_HP, maxHp: CONSOLE_HP, destructible: true, hitMul: CONSOLE_HIT });
  const S = { loop: 'ul' + o.id, o, b, x: rect[0] + rect[2] / 2, y: rect[1] + rect[3] / 2, ox: stand[0], oy: stand[1], nx: face[0], ny: face[1], cd: 0, op: null, phase: 'idle', t: 0, pickT: 0, cam: null, beam: null, aiT: null };
  o.uplink = S;
  world.uplinks.push(S);
  return S;
}
function uplinkNear(e, r) { for (const S of world.uplinks) if (dist2(e.x, e.y, S.ox, S.oy) < (r || UPLINK.useR) ** 2) return S; return null; }
function uplinkReady(S) { return S.phase === 'idle' && !S.op && S.cd <= 0 && !S.o.dead && !S.o.broken; }
// 모든 궤도 레이저 (이벤트 1개 + 관제소 빔)
function allLasers() { return laser ? [laser].concat(ulBeams) : ulBeams; }
function uplinkViewSize() { const sc = Math.min(W, H) / UPLINK.view; return { w: W / sc, h: H / sc }; }

function uplinkStart(e, S) {
  if (!canAct(e) || !uplinkReady(S) || e.vehicle || e.elev || e.silo) return false;
  S.op = e; S.phase = 'boot'; S.t = 0; S.pickT = 0; S.cam = null; S.beam = null; S.aiT = null; e.uplink = S;
  e.heal = null; e.cook = null; e.sprintIn = false;
  if (e.search) cancelSearch(e);
  breakCloak(e);
  Sfx.play('uplinkBoot', e === player ? null : S.x, e === player ? null : S.y, 1, 1600);
  if (e === player) game.fullmap = true;
  return true;
}
// 접속 종료: 쏘았으면 90초, 그냥 나가면 15초 재충전 (부팅 중 취소는 바로 다시 쓸 수 있음)
function uplinkEnd(S, msg) {
  const e = S.op, fired = !!S.fired;
  if (S.beam) { S.beam.dead = true; S.beam = null; }
  Sfx.setLoop(S.loop, false);
  if (e) {
    e.uplink = null;
    if (e === player) { game.ulCam = null; if (S.phase === 'map' || S.phase === 'boot') game.fullmap = false; if (msg) toast(msg, '#ff9f6b'); }
  }
  S.cd = fired ? (game.training ? 10 : UPLINK.cd) : S.phase === 'boot' || game.training ? 0 : UPLINK.cdCancel;
  S.phase = S.cd > 0 ? 'cool' : 'idle';
  S.op = null; S.cam = null; S.t = 0; S.fired = false; S.aiT = null;
}
// 지도에서 구역 고르기 → 위성 카메라
function uplinkPick(S, wx, wy) {
  if (S.phase !== 'map') return false;
  const v = uplinkViewSize();
  S.cam = { x: clamp(wx, Math.min(v.w / 2, WORLD / 2), WORLD - Math.min(v.w / 2, WORLD / 2)), y: clamp(wy, Math.min(v.h / 2, WORLD / 2), WORLD - Math.min(v.h / 2, WORLD / 2)) };
  S.phase = 'cam'; S.t = 0;
  if (S.op === player) { game.fullmap = false; game.ulCam = S.cam; Sfx.play('uplinkZoom'); prebakeTiles(S.cam.x, S.cam.y, 0, 3); }
  return true;
}
function uplinkBack(S) {
  if (S.phase !== 'cam') return;
  S.phase = 'map'; S.cam = null; S.t = 0;
  if (S.op === player) { game.ulCam = null; game.fullmap = true; Sfx.play('ui'); }
}
// 레이저 시작 (위성 카메라에서 LMB를 누른 자리)
function uplinkFire(S, wx, wy) {
  if (S.phase !== 'cam') return false;
  const B = { x: clamp(wx, 0, WORLD), y: clamp(wy, 0, WORLD), ax: wx, ay: wy, r: UPLINK.r, warn: UPLINK.charge, warnMax: UPLINK.charge, t: UPLINK.maxT, owner: S.op, S, manual: true, burnT: 0, fade: 1, dead: false };
  ulBeams.push(B); S.beam = B; S.phase = 'fire'; S.t = 0; S.fired = true;
  if (typeof REC !== 'undefined' && REC.on) recMajor('uplink', B.x, B.y, Lg('궤도 레이저', 'Orbital laser'));
  Sfx.play('uplinkCharge', B.x, B.y, 1, 3000);
  if (!game.demo && player && player.alive && S.op !== player) {
    const d = dist(player.x, player.y, B.x, B.y);
    if (d < 1600) announce(Lg('조종 궤도 레이저가 가까이 내려옵니다 — 달리거나 건물 안으로!', 'Steered orbital laser nearby — sprint or get indoors!'), '#c985ff', 2.5);
    else toast(Lg('누군가 궤도 레이저를 조종하고 있습니다', 'Someone is steering the orbital laser'), '#c985ff');
  }
  return true;
}
function updateUplinks(dt) {
  for (const S of world.uplinks) {
    wreckSmoke(S.o, dt);
    if (S.phase === 'cool') { S.cd -= dt; if (S.cd <= 0) { S.cd = 0; S.phase = 'idle'; } continue; }
    const e = S.op; if (!e) continue;
    const moved = e === player && !e.ai && (e.moveX || e.moveY);
    if (!e.alive || e.state !== 'ground' || e.vehicle || e.elev || dist(e.x, e.y, S.ox, S.oy) > UPLINK.useR + 30 || moved || S.o.dead || S.o.broken) {
      uplinkEnd(S, e.alive ? Lg('위성 연결이 끊겼습니다', 'Uplink lost') : null); continue;
    }
    S.t += dt;
    if (S.phase === 'boot') { if (S.t >= UPLINK.boot) { S.phase = 'map'; S.t = 0; } continue; }
    if (S.phase === 'map' || S.phase === 'cam') {
      S.pickT += dt;
      if (e === player && S.phase === 'map' && !game.fullmap) { uplinkEnd(S, Lg('위성 연결 취소', 'Uplink cancelled')); continue; }
      if (e === player && !e.ai && S.phase === 'cam' && S.cam) {
        const mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        const my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
        if (mx || my) {
          const ml = Math.hypot(mx, my), panSpd = 920 * dt;
          const v = uplinkViewSize(), hw = Math.min(v.w / 2, WORLD / 2), hh = Math.min(v.h / 2, WORLD / 2);
          S.cam.x = clamp(S.cam.x + (mx / ml) * panSpd, hw, WORLD - hw);
          S.cam.y = clamp(S.cam.y + (my / ml) * panSpd, hh, WORLD - hh);
        }
      }
      if (S.pickT > UPLINK.pick) { uplinkEnd(S, Lg('위성 연결 시간 초과', 'Uplink timed out')); continue; }
    }
    if (S.phase === 'fire') updateUplinkBeam(S, dt);
  }
  for (let i = ulBeams.length - 1; i >= 0; i--) { const B = ulBeams[i]; if (B.dead) { B.fade -= dt * 2.5; if (B.fade <= 0) ulBeams.splice(i, 1); } }
}
function updateUplinkBeam(S, dt) {
  const B = S.beam, e = S.op;
  if (!B) return;
  if (e === player && !e.ai) {
    if (!mouse.down) { uplinkEnd(S); return; }
    const w = screenToWorld(mouse.x, mouse.y, 0); B.ax = w.x; B.ay = w.y;
  } else { aiUplinkAim(e, S, B); if (S.phase !== 'fire') return; }
  // 커서(조준점)를 일정한 속도로 따라감
  const dx = B.ax - B.x, dy = B.ay - B.y, d = Math.hypot(dx, dy);
  if (d > 1) { const m = Math.min(d, UPLINK.speed * dt); B.x = clamp(B.x + dx / d * m, 0, WORLD); B.y = clamp(B.y + dy / d * m, 0, WORLD); }
  if (B.warn > 0) { B.warn -= dt; if (B.warn <= 0) { Sfx.play('laser', B.x, B.y, 1, 3200); shake(clamp(10 - dist(B.x, B.y, cam.x, cam.y) / 120, 0, 6)); } }
  else {
    B.t -= dt;
    laserBurn(B, dt, { dps: UPLINK.dps, inMul: UPLINK.inMul, owner: e, skip: e, label: Lg('궤도 레이저', 'Orbital Laser'), remote: true, manual: true });
    if (!game.demo) Sfx.setLoop(S.loop, true, e === player ? { kind: 'plane', gain: 0.12, freq: 70, cut: 900 } : { kind: 'plane', gain: 0.16, x: B.x, y: B.y, maxD: 1800 });
  }
  // 위성 카메라: 발사 후 발사 초점을 화면 중심으로 부드럽게 추적
  if (S.cam) {
    const v = uplinkViewSize(), hw = Math.min(v.w / 2, WORLD / 2), hh = Math.min(v.h / 2, WORLD / 2), k = 1 - Math.exp(-7 * dt);
    S.cam.x = clamp(lerp(S.cam.x, B.x, k), hw, WORLD - hw);
    S.cam.y = clamp(lerp(S.cam.y, B.y, k), hh, WORLD - hh);
  }
  if (B.t <= 0) uplinkEnd(S, e === player ? (game.training ? Lg('레이저 에너지 소진', 'Laser energy spent') : Lg('레이저 에너지 소진 — 재충전 90초', 'Laser energy spent — recharging 90s')) : null);
}
// 레이저 한 프레임 피해 (이벤트 레이저와 관제소 빔이 같이 씀)
function laserBurn(L, dt, o) {
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground' || e === o.skip) continue;
    if (dist2(e.x, e.y, L.x, L.y) >= (L.r + PR * 0.4) ** 2) continue;
    const roof = o.inMul && e.building && e.building.roofStyle && !e.vehicle;
    hurt(e, o.dps * dt * (roof ? o.inMul : 1), o.owner || null, o.label, { noArmor: false, remote: !!o.remote, from: { x: L.x, y: L.y } });
  }
  for (const v of vehicles) if (!v.dead && dist2(v.x, v.y, L.x, L.y) < (L.r + 20) ** 2) damageVehicle(v, 70 * dt, o.owner || null);
  for (const q of queryRect(L.x - L.r, L.y - L.r, L.x + L.r, L.y + L.r)) if (!q.dead && q.destructible) damageObstacle(q, 160 * dt, o.owner || null);
  for (const m of minesNear(L.x, L.y, L.r)) if (m.trig < 0 && dist2(m.x, m.y, L.x, L.y) < L.r * L.r) triggerMine(m, o.owner || null);   // 레이저는 지뢰도 태워 터뜨림
  L.burnT -= dt;
  if (L.burnT <= 0) {
    L.burnT = 0.12;
    addDecal('burn', L.x + rand(-14, 14), L.y + rand(-14, 14), rand(26, 40));
    for (let i = 0; i < 3; i++) { const a = rand(0, TAU); spawnP({ kind: 'spark', x: L.x, y: L.y, vx: Math.cos(a) * rand(150, 380), vy: Math.sin(a) * rand(150, 380), drag: 3, life: 0.4, color: o.manual ? pick(['#edd6ff', '#c985ff', '#ffffff']) : pick(['#bff8ff', '#7df9ff', '#ffffff']), layer: 1 }); }
    spawnP({ kind: 'smoke', x: L.x, y: L.y, vx: rand(-30, 30), vy: rand(-30, 30), drag: 1, life: 1.2, size: 14, size2: 40, alpha: 0.3, color: 'dark', layer: 1 });
  }
}

// ---------- 플레이어 조작 ----------
function uplinkInteract(p, S) {
  if (S.o.broken) { toast(Lg('관제 콘솔이 파괴되었습니다', 'The console is destroyed'), '#ff6b6b'); return; }
  if (p.uplink) { uplinkEnd(p.uplink, Lg('위성 연결 종료', 'Uplink closed')); return; }
  if (S.op && S.op !== p) { toast(Lg('다른 사람이 조작 중입니다', 'Someone else is at the controls'), '#ff9f6b'); return; }
  if (S.cd > 0) { toast(Lg(`레이저 재충전 중 — ${Math.ceil(S.cd)}초`, `Laser recharging — ${Math.ceil(S.cd)}s`), '#ff9f6b'); Sfx.play('dry'); return; }
  uplinkStart(p, S);
}
// 마우스 (소비했으면 true): 지도 단계 LMB 구역 선택 · RMB 취소 / 카메라 단계 LMB 발사 · RMB 구역 다시
function uplinkClick(mx, my, button) {
  const S = player && player.uplink;
  if (!S || game.demo) return false;
  if (S.phase === 'map') {
    if (button === 2) { uplinkEnd(S, Lg('위성 연결 취소', 'Uplink cancelled')); return true; }
    if (button === 0) { const R = siloMapRect(); if (mx >= R.x && my >= R.y && mx <= R.x + R.S && my <= R.y + R.S) uplinkPick(S, (mx - R.x) / R.k, (my - R.y) / R.k); }
    return true;
  }
  if (S.phase === 'cam') {
    if (button === 2) { uplinkBack(S); return true; }
    if (button === 0) { const w = screenToWorld(mx, my, 0); uplinkFire(S, w.x, w.y); }
    return true;
  }
  return S.phase === 'boot' || S.phase === 'fire';
}
// ESC: 접속 끊기 / M: 카메라에서 지도로
function uplinkKey(code) {
  const S = player && player.uplink; if (!S) return false;
  if (code === 'Escape') { uplinkEnd(S, Lg('위성 연결 취소', 'Uplink cancelled')); return true; }
  if (code === 'KeyM') { if (S.phase === 'cam') uplinkBack(S); return true; }
  return false;
}

// ---------- AI ----------
// 쓸 만한가: 싸우는 중이 아니고, 근처(1.6km)에 준비된 관제소가 있고, 자기장 안
function aiUplinkPlan(e) {
  const ai = e.ai;
  if (ai.ulGo || e.uplink || e.vehicle || e.elev || ai.target || ai.zoneUrgent || e.hp < 50 || ai.iq < 0.3 || !world.uplinks.length) return;
  for (const S of world.uplinks) {
    if (!uplinkReady(S) || dist(e.x, e.y, S.ox, S.oy) > 1600 || !inZoneSafe(S.ox, S.oy)) continue;
    if (entities.some(o => o !== e && o.ai && o.ai.ulGo === S)) continue;
    ai.ulGo = S; ai.ulGoT = game.time + 30; return;
  }
}
function aiUplinkMove(e) {
  const ai = e.ai, S = ai.ulGo;
  if (!S) return null;
  if (!uplinkReady(S) || game.time > ai.ulGoT || ai.target) { ai.ulGo = null; return null; }
  if (dist(e.x, e.y, S.ox, S.oy) < 26) { uplinkStart(e, S); ai.ulGo = null; return null; }
  ai.mode = 'uplink';
  return { x: S.ox, y: S.oy };
}
// 조작 중: 가까이 적이 보이면 끊고 싸움. 표적을 골라 그 구역을 보고, 잠깐 살핀 뒤 레이저로 쫓음
function aiUplinkOperate(e) {
  const S = e.uplink, ai = e.ai, T = ai.target, lh = e.lastHit;
  if ((T && T.alive && ai.visible && dist(e.x, e.y, T.x, T.y) < 450) || (lh && !lh.remote && game.time - lh.t < 0.6)) { uplinkEnd(S); return false; }
  e.moveX = 0; e.moveY = 0; e.firing = false; e.sprintIn = false;
  if (S.phase === 'map') {
    const t = aiUplinkTarget(e);
    if (!t) { uplinkEnd(S); return true; }
    S.aiT = t; uplinkPick(S, t.x, t.y);
  } else if (S.phase === 'cam' && S.t > 0.5 + (1 - ai.iq) * 0.9) {
    const t = S.aiT;
    if (!t || !t.alive || t.state !== 'ground') { uplinkEnd(S); return true; }
    const a = rand(0, TAU), off = 60 + (1 - ai.iq) * 120;
    uplinkFire(S, t.x + Math.cos(a) * off, t.y + Math.sin(a) * off);
  }
  if (e.ai) ai.mode = 'uplink';
  return true;
}
// 표적: 현상수배 > 나를 때린 적 > 처치 많은 위협, 다친 적 우선. 지붕 아래·차 안은 덜 노림, 내 근처는 제외
function aiUplinkTarget(e) {
  let best = null, bs = -Infinity;
  const lh = e.lastHit, hitBy = lh && game.time - lh.t < 40 ? lh.e : null;
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || (o.dummy && !game.training) || (e.trBot && o.trBot)) continue;
    const d = dist(e.x, e.y, o.x, o.y); if (d < 500) continue;
    let s = o.kills * 50 + (100 - o.hp) * 1.2 + rand(0, 40);
    if (o === game.bounty) s += 600;
    if (o === hitBy) s += 400;
    if (o.building && o.building.roofStyle) s -= 140;
    if (o.vehicle) s -= 90;
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// 빔 조준: 표적을 조금 앞질러 겨눔 (둔할수록 흔들림). 표적이 쓰러지면 빔 근처의 다른 사람, 없으면 끝냄
function aiUplinkAim(e, S, B) {
  let T = S.aiT;
  if (!T || !T.alive || T.state !== 'ground') {
    T = null; let bd = 700;
    for (const o of entities) if (o !== e && o.alive && o.state === 'ground' && !(o.dummy && !game.training) && !(e.trBot && o.trBot)) { const d = dist(B.x, B.y, o.x, o.y); if (d < bd) { bd = d; T = o; } }
    S.aiT = T;
    if (!T) { uplinkEnd(S); return; }
  }
  const iq = e.ai ? e.ai.iq : 1, lead = 0.35 * iq, wob = (1 - iq) * 70;
  B.ax = T.x + (T.vx || 0) * lead + Math.sin(game.time * 2.3 + e.id) * wob;
  B.ay = T.y + (T.vy || 0) * lead + Math.cos(game.time * 1.9 + e.id) * wob;
}
