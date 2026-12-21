// ================= v6.8.0-a 전술 시스템: 아드레날린 · 그래플 · 화염병 · C4 · 드라이브바이 · 차량 탈취 · 시간 흐름/동적 날씨 =================
let fireZones = [], c4s = [];
const C4_CAP = 3;

// ---------- 1. 아드레날린 주입기 (특수 장비 T) ----------
const ADREN = { dur: 2.5, scale: 0.44, drain: 22 };
function activateAdrenaline(e) {
  if (!e || !e.alive || e.state !== 'ground' || e.vehicle || e.elev || e.grapple) return false;
  if ((e.adrenT || 0) > 0) return false;
  if ((e.stam === undefined ? 0 : e.stam) <= 0.5) {
    if (isPlayerView(e)) { Sfx.play('dry'); toast(Lg('스태미나가 없어 아드레날린을 사용할 수 없습니다', 'No stamina for Adrenaline'), '#ff8d5c'); }
    return false;
  }
  e.adrenT = ADREN.dur;
  e.adrenMax = ADREN.dur;
  e.stamRestT = STAM.delay;
  e.stamShowT = 1.6;
  Sfx.play('adrenaline', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
  if (isPlayerView(e)) toast(Lg('아드레날린 집중! (2.5초 · 스태미나 소모)', 'Adrenaline focus! (2.5s · drains stamina)'), '#f2b632');
  return true;
}
function tickAdrenalinePlayer(dtReal) {
  const p = player;
  if (!p || !p.alive || (p.adrenT || 0) <= 0 || game.demo || (typeof RP !== 'undefined' && RP.active)) {
    if (typeof Sfx !== 'undefined' && Sfx.setFocus) Sfx.setFocus(0);
    return 1;
  }
  if (game.paused || game.overlayShown) {
    if (typeof Sfx !== 'undefined' && Sfx.setFocus) Sfx.setFocus(0);
    return 1;
  }
  if (p.state !== 'ground' || p.vehicle || p.elev || game.drone || game.ulCam || (p.stam || 0) <= 0.01) {
    p.adrenT = 0;
    if (typeof Sfx !== 'undefined' && Sfx.setFocus) Sfx.setFocus(0);
    return 1;
  }
  p.adrenT = Math.max(0, p.adrenT - dtReal);
  p.stam = Math.max(0, (p.stam || 0) - ADREN.drain * dtReal);
  p.stamRestT = STAM.delay;
  p.stamShowT = 1.2;
  if (p.stam <= 0) {
    p.adrenT = 0;
    p.exhausted = true;
    Sfx.play('exhaust');
    toast(Lg('스태미나 소진 — 아드레날린 집중 중단', 'Out of stamina — Adrenaline ended'), '#ff8d5c');
    if (typeof Sfx !== 'undefined' && Sfx.setFocus) Sfx.setFocus(0);
    return 1;
  }
  if (p.adrenT <= 0) {
    if (typeof Sfx !== 'undefined' && Sfx.setFocus) Sfx.setFocus(0);
    return 1;
  }
  const el = ADREN.dur - p.adrenT;
  const k = clamp(Math.min(el / 0.14, p.adrenT / 0.25), 0, 1);
  if (typeof Sfx !== 'undefined' && Sfx.setFocus) Sfx.setFocus(k);
  return lerp(1, ADREN.scale, k);
}
function tickAdrenalineEntity(e, dt) {
  if (!e || e.adrenT <= 0) return;
  if (e === player && !game.demo && !e.ai) return;   // 플레이어는 dtReal로 tickAdrenalinePlayer가 처리
  e.adrenT = Math.max(0, e.adrenT - dt);
  e.stam = Math.max(0, (e.stam || 0) - ADREN.drain * dt);
  e.stamRestT = STAM.delay;
  if (e.stam <= 0) { e.adrenT = 0; e.exhausted = true; }
}

// ---------- 2. 그래플링 훅 (특수 장비 E) ----------
const GRAPPLE = { range: 540, minD: 65, speed: 960, arcH: 42, cd: 1.6, dmg: 5 };
const grappleObsFilter = o => !o.dead && (o.height || 0) >= 24 && o.type !== 'bush' && !(o.type === 'window' && o.broken);
function findGrappleAnchor(e, a) {
  if (!world) return null;
  const ang = a != null ? a : e.angle;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const ex = e.x + ca * GRAPPLE.range, ey = e.y + sa * GRAPPLE.range;
  let bestD = Infinity, best = null;
  const r = raycast(e.x, e.y, ex, ey, grappleObsFilter);
  if (r && r.t <= 1) {
    const d = r.t * GRAPPLE.range;
    if (d >= GRAPPLE.minD && d < bestD) {
      bestD = d;
      best = { x: e.x + ca * d, y: e.y + sa * d, o: r.o, veh: null, ent: null, ang, d };
    }
  }
  for (const v of vehicles) {
    if (v.dead || v === e.vehicle || (v.z || 0) > 36) continue;
    const D = VEHICLES[v.type];
    if (dist(e.x, e.y, v.x, v.y) > GRAPPLE.range + D.len) continue;
    const t = rayOBB(e.x, e.y, ca * GRAPPLE.range, sa * GRAPPLE.range, v.x, v.y, v.angle, D.len / 2, D.wid / 2);
    if (t <= 1) {
      const d = t * GRAPPLE.range;
      if (d >= GRAPPLE.minD && d < bestD) {
        bestD = d;
        const hx = e.x + ca * d, hy = e.y + sa * d;
        const vc = Math.cos(v.angle), vs = Math.sin(v.angle), dx = hx - v.x, dy = hy - v.y;
        best = { x: hx, y: hy, o: null, veh: v, ent: null, lx: dx * vc + dy * vs, ly: -dx * vs + dy * vc, ang, d };
      }
    }
  }
  for (const o of entities) {
    if (o === e || !o.alive || o.state !== 'ground' || o.vehicle || o.elev || o.grapple || isConcealed(o)) continue;
    const t = rayCircle(e.x, e.y, ca * GRAPPLE.range, sa * GRAPPLE.range, o.x, o.y, PR + 6);
    if (t <= 1) {
      const d = t * GRAPPLE.range;
      if (d >= GRAPPLE.minD && d < bestD) {
        bestD = d;
        best = { x: o.x, y: o.y, o: null, veh: null, ent: o, ang, d };
      }
    }
  }
  return best;
}
function fireGrapple(e, a) {
  if (!e || !e.alive || e.state !== 'ground' || e.vehicle || e.grapple) return false;
  const anc = findGrappleAnchor(e, a);
  if (!anc) {
    if (isPlayerView(e)) { Sfx.play('dry'); toast(Lg('갈고리를 걸 벽·나무·차량·적이 사거리(540m) 안에 없습니다', 'No wall, tree, rock, vehicle or enemy within 540m'), '#8fd3ff'); }
    return false;
  }
  let z0 = 0;
  if (e.elev) {
    z0 = TOWER_Z;
    if (e.elev.occupant === e) e.elev.occupant = null;
    e.elev = null;
  }
  e.heal = null; e.cook = null; e.hop = null; e.search = null; e.sprinting = false; e.grappleAim = false;
  if (anc.ent) {
    const tgt = anc.ent;
    const dx0 = tgt.x - e.x, dy0 = tgt.y - e.y, dd = Math.hypot(dx0, dy0) || 1;
    const ux = dx0 / dd, uy = dy0 / dd, ang0 = Math.atan2(uy, ux);
    const halfTravel = Math.max(12, dd / 2 - (PR + 3));
    const dur = clamp(halfTravel / (GRAPPLE.speed * 0.85), 0.14, 0.55);
    e.vx = 0; e.vy = 0; e.kx = 0; e.ky = 0;
    e.gadgetCd = Math.max(e.gadgetCd || 0, game.time + GRAPPLE.cd);
    breakCloak(e);
    hurt(tgt, GRAPPLE.dmg, e, Lg('그래플링 훅', 'Grappling Hook'), { noArmor: true });
    if (tgt.alive && tgt.state === 'ground' && !tgt.vehicle && !tgt.elev && !tgt.grapple) {
      tgt.heal = null; tgt.cook = null; tgt.hop = null; tgt.search = null; tgt.sprinting = false; tgt.grappleAim = false;
      tgt.vx = 0; tgt.vy = 0; tgt.kx = 0; tgt.ky = 0;
      e.grapple = {
        dual: true, lead: true, ent: tgt,
        sx: e.x, sy: e.y, tx: e.x + ux * halfTravel, ty: e.y + uy * halfTravel,
        hx: tgt.x, hy: tgt.y, t: 0, dur, z0, ang: ang0,
      };
      tgt.grapple = {
        dual: true, lead: false, ent: e,
        sx: tgt.x, sy: tgt.y, tx: tgt.x - ux * halfTravel, ty: tgt.y - uy * halfTravel,
        hx: e.x, hy: e.y, t: 0, dur, z0: 0, ang: ang0 + Math.PI,
      };
      e.angle = ang0; tgt.angle = ang0 + Math.PI;
    }
    Sfx.play('grappleFire', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
    schedule(0.04, () => { if (e.alive && e.grapple) Sfx.play('grappleHit', e.grapple.hx, e.grapple.hy, 0.9, 900); });
    sparkFx(anc.x, anc.y, -ux, -uy, 6, '#ff8b9e');
    if (typeof REC !== 'undefined' && REC.on && typeof recEventGrapple === 'function') recEventGrapple(e, e.x, e.y, anc.x, anc.y, dur);
    return true;
  }
  const padBack = anc.veh ? 22 : PR + 6;
  const tx = anc.x - Math.cos(anc.ang) * Math.min(padBack, anc.d * 0.4);
  const ty = anc.y - Math.sin(anc.ang) * Math.min(padBack, anc.d * 0.4);
  const dur = clamp(anc.d / GRAPPLE.speed, 0.16, 0.72);
  e.grapple = {
    sx: e.x, sy: e.y, tx, ty, hx: anc.x, hy: anc.y,
    veh: anc.veh, lx: anc.lx || 0, ly: anc.ly || 0,
    t: 0, dur, z0, ang: anc.ang,
  };
  e.angle = anc.ang;
  e.vx = 0; e.vy = 0; e.kx = 0; e.ky = 0;
  e.gadgetCd = Math.max(e.gadgetCd || 0, game.time + GRAPPLE.cd);
  breakCloak(e);
  Sfx.play('grappleFire', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
  schedule(0.06, () => { if (e.alive && e.grapple) Sfx.play('grappleHit', e.grapple.hx, e.grapple.hy, 0.9, 900); });
  sparkFx(anc.x, anc.y, -Math.cos(anc.ang), -Math.sin(anc.ang), 5, '#cfe7ff');
  if (typeof REC !== 'undefined' && REC.on && typeof recEventGrapple === 'function') recEventGrapple(e, e.x, e.y, anc.x, anc.y, dur);
  return true;
}
function finishGrapple(e, canceled) {
  const g = e.grapple; if (!g) return;
  e.grapple = null;
  e.z = 0;
  if (canceled) {
    const sp = g.dual ? 110 : 190;
    e.vx = Math.cos(g.ang) * sp;
    e.vy = Math.sin(g.ang) * sp;
  } else {
    const sp = g.dual ? 25 : 60;
    e.vx = Math.cos(g.ang) * sp;
    e.vy = Math.sin(g.ang) * sp;
    if (g.dual) e.fireCd = Math.max(e.fireCd || 0, 0.18);
  }
  resolveEntity(e);
  if (circleBlocked(e.x, e.y, PR - 2)) {
    for (let s = 1; s <= 8; s++) {
      const bx = e.x - Math.cos(g.ang) * s * 10, by = e.y - Math.sin(g.ang) * s * 10;
      if (bx > PR && by > PR && bx < WORLD - PR && by < WORLD - PR && !circleBlocked(bx, by, PR)) { e.x = bx; e.y = by; break; }
    }
    resolveEntity(e);
  }
  Sfx.play('hopLand', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 0.7, 650);
  spawnP({ kind: 'smoke', x: e.x, y: e.y, vx: 0, vy: 0, life: 0.45, size: 7, size2: 18, alpha: 0.3, color: 'dust', layer: 0 });
  if (canceled && g.dual && g.ent && g.ent.grapple && g.ent.grapple.ent === e) finishGrapple(g.ent, true);
}
function cancelGrapple(e) {
  if (!e || !e.grapple) return false;
  finishGrapple(e, true);
  return true;
}
function updateGrapple(e, dt) {
  const g = e.grapple; if (!g) return;
  if (g.dual) {
    if (!g.ent || !g.ent.alive || !g.ent.grapple) { finishGrapple(e, true); return; }
    g.hx = g.ent.x; g.hy = g.ent.y;
  } else if (g.veh && !g.veh.dead) {
    const c = Math.cos(g.veh.angle), s = Math.sin(g.veh.angle);
    g.hx = g.veh.x + c * g.lx - s * g.ly;
    g.hy = g.veh.y + s * g.lx + c * g.ly;
    const dx = g.hx - g.sx, dy = g.hy - g.sy, d = Math.hypot(dx, dy) || 1;
    g.ang = Math.atan2(dy, dx);
    g.tx = g.hx - dx / d * 24;
    g.ty = g.hy - dy / d * 24;
  }
  g.t = Math.min(1, g.t + dt / g.dur);
  const k = smooth(g.t), arc = g.dual ? 14 : GRAPPLE.arcH;
  e.x = clamp(lerp(g.sx, g.tx, k), PR, WORLD - PR);
  e.y = clamp(lerp(g.sy, g.ty, k), PR, WORLD - PR);
  e.z = g.z0 * (1 - k) + 4 * arc * k * (1 - k);
  e.speedNow = GRAPPLE.speed * (g.dual ? 0.85 : 0.9);
  e.angle = g.ang;
  if (g.t >= 1 || (!g.dual && g.veh && dist(e.x, e.y, g.hx, g.hy) < PR + 18)) finishGrapple(e, false);
}

// ---------- 3. 화염병 & 원격 점착 C4 ----------
function spawnFireZone(x, y, owner, quiet) {
  const f = { x, y, r: 92, life: 7.5, t: 0, owner: owner || null, fxT: 0 };
  fireZones.push(f);
  addDecal('scorch', x, y, 42);
  if (!quiet) {
    Sfx.play('molotov', x, y, 1, 1400);
    for (let i = 0; i < 14; i++) {
      const a = rand(0, TAU), sp = rand(40, 190);
      spawnP({ kind: 'fire', x: x + rand(-14, 14), y: y + rand(-14, 14), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3.5, life: rand(0.35, 0.7), size: rand(16, 28), size2: 6, layer: 1 });
    }
    if (typeof REC !== 'undefined' && REC.on && typeof recEventFireZone === 'function') recEventFireZone(x, y, f.r, f.life);
  }
  return f;
}
function updateFireZones(dt) {
  for (let i = fireZones.length - 1; i >= 0; i--) {
    const f = fireZones[i];
    f.t += dt;
    // 연막탄이 위를 덮으면 빠르게 진화
    let smoked = false;
    for (const s of smokes) {
      if (s.r > 35 && dist2(f.x, f.y, s.x, s.y) < (s.r + f.r * 0.55) ** 2) { smoked = true; break; }
    }
    if (smoked) {
      f.t += dt * 5.5;
      if (chance(dt * 8)) spawnP({ kind: 'smoke', x: f.x + rand(-f.r * 0.5, f.r * 0.5), y: f.y + rand(-f.r * 0.5, f.r * 0.5), vx: rand(-15, 15), vy: rand(-45, -15), drag: 1.5, life: 0.7, size: 8, size2: 22, alpha: 0.35, layer: 1 });
    }
    if (f.t >= f.life) { fireZones.splice(i, 1); continue; }
    f.fxT -= dt;
    if (f.fxT <= 0 && !smoked) {
      f.fxT = 0.08;
      if (inView(f.x, f.y, f.r + 60)) {
        const a = rand(0, TAU), d = Math.sqrt(Math.random()) * f.r * 0.85;
        spawnP({ kind: 'fire', x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, vx: rand(-14, 14), vy: rand(-42, -16), drag: 1.2, life: rand(0.28, 0.55), size: rand(11, 20), size2: 4, layer: 1 });
        if (chance(0.3)) spawnP({ kind: 'smoke', x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, vx: rand(-10, 10), vy: rand(-50, -25), drag: 0.8, life: 0.9, size: 7, size2: 22, alpha: 0.22, color: 'dark', layer: 1 });
      }
    }
    if (smoked || (typeof RP !== 'undefined' && RP.active)) continue;
    const r2 = f.r * f.r;
    for (const e of entities) {
      if (!e.alive || e.state !== 'ground' || e.elev || e.hop || (e.z || 0) > 20 || e.inWater) continue;
      if (dist2(e.x, e.y, f.x, f.y) <= r2) {
        hurt(e, 16 * dt, f.owner, Lg('화염병', 'Molotov'), { noArmor: true, remote: true });
        if (e.alive) { e.burnT = Math.max(e.burnT || 0, game.time + 2.0); e.burnSrc = f.owner; }
      }
    }
    for (const v of vehicles) {
      if (v.dead || (v.z || 0) > 20) continue;
      const rr = f.r + 22;
      if (dist2(v.x, v.y, f.x, f.y) <= rr * rr) damageVehicle(v, 22 * dt, f.owner);
    }
  }
}

let c4NextId = 1;
function stickC4(g, veh, obs) {
  const owner = g.owner;
  if (owner) {
    const own = c4s.filter(c => c.owner === owner && c.trig < 0);
    if (own.length >= C4_CAP) {
      const old = own[0], idx = c4s.indexOf(old);
      if (idx >= 0) c4s.splice(idx, 1);
      sparkFx(old.x, old.y, 0, -1, 4, '#aab4be');
      if (typeof REC !== 'undefined' && REC.on && typeof recC4Rem === 'function') recC4Rem(old.id);
    }
  }
  const c = {
    id: c4NextId++, x: g.x, y: g.y, z: veh ? 10 : (obs ? 14 : 0),
    owner, veh: veh || null, lx: 0, ly: 0, la: 0,
    armT: 0.4, trig: -1, hp: 15, t: 0,
  };
  if (veh) {
    const cs = Math.cos(veh.angle), sn = Math.sin(veh.angle), dx = g.x - veh.x, dy = g.y - veh.y;
    c.lx = clamp(dx * cs + dy * sn, -VEHICLES[veh.type].len * 0.42, VEHICLES[veh.type].len * 0.42);
    c.ly = clamp(-dx * sn + dy * cs, -VEHICLES[veh.type].wid * 0.45, VEHICLES[veh.type].wid * 0.45);
    c.la = 0;
  }
  c4s.push(c);
  Sfx.play('c4Stick', isPlayerView(owner) ? null : c.x, isPlayerView(owner) ? null : c.y, 1, 700);
  if (isPlayerView(owner) && !owner.c4Tip) {
    owner.c4Tip = true;
    toast(veh ? Lg('차량에 C4 부착 완료! B 키로 원격 기폭', 'C4 stuck to vehicle! Press B to detonate') : Lg('C4 부착 완료 — B 키로 언제든 기폭', 'C4 planted — press B anytime to detonate'), '#ffcf5c');
  }
  if (typeof REC !== 'undefined' && REC.on && typeof recC4Add === 'function') recC4Add(c);
  return c;
}
function explodeC4(c, by) {
  const src = (by && by.name ? by : null) || c.owner || null;
  if (typeof REC !== 'undefined' && REC.on && typeof recC4Rem === 'function') recC4Rem(c.id);
  for (const v of vehicles) {
    if (!v.dead && (v === c.veh || dist(v.x, v.y, c.x, c.y) < 88)) damageVehicle(v, 240, src);
  }
  explode(c.x, c.y, 165, 115, src, Lg('점착 C4', 'Sticky C4'), { blast: true });
}
function detonateC4(owner) {
  let count = 0;
  for (const c of c4s) {
    if (c.owner !== owner || c.trig >= 0) continue;
    c.trig = 0.04 + count * 0.06;
    c.detBy = owner;
    count++;
  }
  if (count > 0) Sfx.play('c4Beep', isPlayerView(owner) ? null : owner.x, isPlayerView(owner) ? null : owner.y, 1, 700);
  return count;
}
function countOwnC4(e) {
  let n = 0;
  for (const c of c4s) if (c.owner === e && c.trig < 0) n++;
  return n;
}
function updateC4s(dt) {
  for (let i = c4s.length - 1; i >= 0; i--) {
    const c = c4s[i];
    c.t += dt;
    c.armT = Math.max(0, c.armT - dt);
    if (c.veh) {
      if (c.veh.dead) {
        if (typeof RP !== 'undefined' && RP.active) continue;
        c4s.splice(i, 1);
        explodeC4(c, c.detBy || c.owner);
        continue;
      }
      const cs = Math.cos(c.veh.angle), sn = Math.sin(c.veh.angle);
      c.x = c.veh.x + cs * c.lx - sn * c.ly;
      c.y = c.veh.y + sn * c.lx + cs * c.ly;
      c.z = (c.veh.z || 0) + 12;
    }
    if (c.trig >= 0) {
      c.trig -= dt;
      if (c.trig <= 0) {
        c4s.splice(i, 1);
        explodeC4(c, c.detBy || c.owner);
      }
    }
  }
}

// ---------- 4. 차량 드라이브바이 사격 (권총 & SMG 전용, APC·무장차량·미니건 보트 제외) ----------
const DRIVEBY_POS = {
  moto:      { lx: -5, ly: 8,  z3: 22, straddle: true },
  jeep:      { lx: -4, ly: 17, z3: 23, cabin: true },
  sports:    { lx: -5, ly: 15, z3: 15, cabin: true },
  buggy:     { lx: -7, ly: 15, z3: 19, open: true },
  jetski:    { lx: -5, ly: 9,  z3: 15, straddle: true },
  speedboat: { lx: -4, ly: 16, z3: 21, open: true },
  hover:     { lx: 3,  ly: 15, z3: 21, cabin: true },
};
function canDriveByVeh(v) { return !!(v && !v.dead && DRIVEBY_POS[v.type]); }
function driveByGun(e) {
  if (!e || e.slot >= 2) return null;
  const g = e.inv.guns[e.slot];
  if (!g) return null;
  const G = GUNS[g.id];
  return G && (G.cls === 'pistol' || G.cls === 'smg') ? g : null;
}
function driveBySide(v, drv, aim) {
  const rel = angDiff(v.angle, aim);
  if (drv._dbSide && Math.abs(Math.abs(rel) - Math.PI) < 0.25) return drv._dbSide;
  if (drv._dbSide && Math.abs(rel) < 0.16) return drv._dbSide;
  return (drv._dbSide = rel >= 0 ? 1 : -1);
}
function driveByPose(v, D, drv, aim) {
  const A = DRIVEBY_POS[v.type] || DRIVEBY_POS.jeep;
  const side = driveBySide(v, drv, aim);
  const cs = Math.cos(v.angle), sn = Math.sin(v.angle);
  const ly = A.ly * side;
  const sx = v.x + cs * A.lx - sn * ly;
  const sy = v.y + sn * A.lx + cs * ly;
  return { x: sx, y: sy, side, A };
}
function fireDriveBy(drv, v, D, aim) {
  v = v || drv.vehicle; D = D || (v && VEHICLES[v.type]);
  aim = aim != null ? aim : (drv.dbAim != null ? drv.dbAim : (v ? v.angle : drv.angle));
  if (!v || !D) return false;
  const g = driveByGun(drv); if (!g) return false;
  if (drv.deployT > 0 || drv.fireCd > 0) return false;
  const d = GUNS[g.id];
  if (g.reloadT > 0) { if (g.mag > 0) g.reloadT = 0; else return false; }
  if (g.mag <= 0) {
    if (!startReload(drv) && isPlayerView(drv)) { Sfx.play('dry'); drv.fireCd = 0.3; toast(AMMO[d.ammo].name + Lg(' 탄약이 없습니다', ' ammo is empty')); }
    return false;
  }
  g.mag--;
  if (g.dual) drv.hand = !drv.hand;
  drv.fireCd = d.rate * (g.dual ? DUAL.rate : 1);
  drv.revealT = d.silent ? 0.35 : 1.6;
  drv.flashT = d.silent ? 0.02 : 0.06;
  drv.recoilT = 1;
  breakCloak(drv);
  const pose = driveByPose(v, D, drv, aim);
  const sp = Math.hypot(v.vx, v.vy);
  const spread = (sp > 60 ? d.moveSpread * 1.35 : d.spread * 1.15) * (g.dual ? DUAL.spread : 1);
  const md = 14 + d.len * 0.72;
  const a = aim + (Math.random() + Math.random() - 1) * spread;
  bullets.push({
    x: pose.x, y: pose.y, vx: Math.cos(a), vy: Math.sin(a), spd: d.speed,
    dmg: d.dmg, owner: drv, wid: g.id, range: d.range, trav: 0, md,
    color: AMMO[d.ammo].color, high: (v.z || 0) > 20, bounces: 0, rico: !!d.rico, toy: !!d.toy, stun: d.stun || 0,
  });
  const mx = pose.x + Math.cos(aim) * md, my = pose.y + Math.sin(aim) * md;
  if (typeof REC !== 'undefined' && REC.on) recEventFire(drv, g.id, pose.x, pose.y, aim, drv.hand);
  if (isPlayerView(drv)) { shake(d.recoil * 0.7); game.shotsFired++; }
  else if (!d.silent && !d.toy) pings.push({ x: pose.x, y: pose.y, t: 1.4 });
  addNoise(pose.x, pose.y, drv, d.silent ? 280 : 1400);
  Sfx.play(d.sound, isPlayerView(drv) ? null : pose.x, isPlayerView(drv) ? null : pose.y, 1, d.silent ? 650 : 2100);
  if (d.toy) toyFx(mx, my, aim, 7);
  spawnP({ kind: 'smoke', x: mx, y: my, vx: Math.cos(aim) * 35 + rand(-10, 10), vy: Math.sin(aim) * 35 + rand(-10, 10), life: 0.45, size: 5, size2: 14, alpha: 0.22, layer: 1 });
  if (g.mag === 0) startReload(drv);
  return true;
}
function updateDriveBy(v, D, drv, dt) {
  if (!drv || !drv.alive || !canDriveByVeh(v)) return;
  const g = driveByGun(drv);
  if (!g) { drv.dbAim = null; return; }
  let aim = v.angle, fire = false;
  if (drv === player && !game.demo) {
    if (!game.paused && !game.overlayShown && !game.fullmap && !game.drone) {
      const w = aimPoint(drv);
      aim = Math.atan2(w.y - v.y, w.x - v.x);
      fire = GUNS[g.id].auto ? mouse.down : drv.trigBuf > 0;
    } else aim = drv.dbAim != null ? drv.dbAim : v.angle;
  } else if (drv.ai && drv.ai.drive) {
    const dr = drv.ai.drive;
    aim = dr.dbAim != null ? dr.dbAim : v.angle;
    fire = !!dr.dbFire;
  } else if (drv.dbAim != null) aim = drv.dbAim;
  drv.dbAim = aim;
  if (fire && fireDriveBy(drv, v, D, aim)) drv.trigBuf = 0;
}

// ---------- 5. GTA식 차량 탈취 (F 키 · 보트 제외 · 느린 차량 양옆에서만 성공) ----------
const HIJACK = { maxSpd: 165, sidePad: 46, stunVictim: 0.7, stunFail: 0.55 };
function hijackCheck(e, v) {
  if (!e || !v || v.dead || !v.driver || !v.driver.alive || v.driver === e || VEHICLES[v.type].boat || (v.z || 0) > 14) return null;
  const D = VEHICLES[v.type], cs = Math.cos(v.angle), sn = Math.sin(v.angle);
  const dx = e.x - v.x, dy = e.y - v.y;
  const lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs;
  // 앞뒤(정면/후면) 불가, 양 사이드에서만 가능
  if (Math.abs(lx) > D.len * 0.44) return null;
  if (Math.abs(ly) < D.wid * 0.25 || Math.abs(ly) > D.wid / 2 + HIJACK.sidePad) return null;
  const spd = Math.hypot(v.vx, v.vy);
  return { v, side: ly >= 0 ? 1 : -1, spd, ok: spd <= HIJACK.maxSpd };
}
function findHijackCandidate(e) {
  if (!e || !e.alive || e.state !== 'ground' || e.vehicle || e.elev || e.grapple) return null;
  let best = null, bd = 1e9;
  for (const v of vehicles) {
    const chk = hijackCheck(e, v);
    if (!chk) continue;
    const d = dist2(e.x, e.y, v.x, v.y);
    if (d < bd) { bd = d; best = chk; }
  }
  return best;
}
function tryHijack(e) {
  if (!canAct(e) || e.cook || (e.hijackCd || 0) > game.time) return false;
  const chk = findHijackCandidate(e);
  if (!chk) return false;
  const { v, side, spd, ok } = chk;
  const D = VEHICLES[v.type], oldDrv = v.driver;
  if (ok) {
    const cs = Math.cos(v.angle), sn = Math.sin(v.angle), outSide = -side;
    const ox = -sn * outSide, oy = cs * outSide;
    v.driver = null; v.lastDriver = oldDrv;
    oldDrv.vehicle = null;
    oldDrv.x = clamp(v.x + ox * (D.wid / 2 + PR + 10), PR, WORLD - PR);
    oldDrv.y = clamp(v.y + oy * (D.wid / 2 + PR + 10), PR, WORLD - PR);
    resolveEntity(oldDrv);
    oldDrv.kx += ox * 240; oldDrv.ky += oy * 240;
    oldDrv.stunT = Math.max(oldDrv.stunT || 0, game.time + HIJACK.stunVictim);
    if (oldDrv.ai) aiLeaveVehicle(oldDrv);
    if (isPlayerView(oldDrv)) { shake(5); toast(Lg(`${e.name}에게 차량을 탈취당했습니다!`, `${e.name} hijacked your vehicle!`), '#ff6b6b'); }
    v.driver = e; e.vehicle = v; e.heal = null; e.cook = null; e.search = null;
    e.vx = 0; e.vy = 0; e.kx = 0; e.ky = 0; e.x = v.x; e.y = v.y; e.angle = v.angle;
    hurt(oldDrv, 10, e, Lg('차량 탈취', 'Carjack'), { noArmor: true });
    Sfx.play('hijack', v.x, v.y, 1, 900);
    if (isPlayerView(e)) toast(Lg(`${D.name} 탈취 성공!`, `Hijacked ${D.name}!`), '#ffcf5c');
    return true;
  }
  // 너무 빠른 차량 → 튕겨나가며 대미지
  const cs = Math.cos(v.angle), sn = Math.sin(v.angle);
  const ox = -sn * side, oy = cs * side;
  const dmg = Math.round(clamp(12 + (spd - HIJACK.maxSpd) * 0.065, 14, 34));
  e.kx += ox * (340 + spd * 0.35);
  e.ky += oy * (340 + spd * 0.35);
  e.stunT = Math.max(e.stunT || 0, game.time + HIJACK.stunFail);
  e.hijackCd = game.time + 0.9;
  hurt(e, dmg, oldDrv, D.name + Lg(' 탈취 실패', ' Hijack knockback'));
  Sfx.play('crash', v.x, v.y, 0.9, 1000);
  sparkFx(e.x, e.y, ox, oy, 6, '#ffb27a');
  if (isPlayerView(e)) { shake(7); toast(Lg('차량이 너무 빨라 튕겨나갔습니다!', 'Too fast — knocked away by the vehicle!'), '#ff5d5d'); }
  return true;
}

// ---------- 6. 시간 흐름(daycycle) & 변화무쌍한 날씨(weather) 뮤테이터 ----------
const WEATHER_DAY_T = 180;
function weatherState(t, seed) {
  const tm = t || 0, sd = ((seed || 1) % 997) * 0.13;
  let phase = 0.25, sun = 1, darkness = 0, dusk = 0, phaseName = 'day';
  if (MUT.daycycle) {
    // 0.0 아침 → 0.25 한낮 → 0.55 노을 → 0.72~0.88 밤 → 1.0 새벽
    phase = ((tm / WEATHER_DAY_T) + 0.14) % 1;
    sun = Math.sin(phase * TAU);   // +1 한낮, -1 한밤
    darkness = clamp((-sun - 0.12) / 0.88, 0, 1) * 0.58;
    dusk = clamp(1 - Math.abs(sun) * 2.7, 0, 1);
    phaseName = darkness > 0.28 ? 'night' : dusk > 0.35 ? (sun < 0 ? 'dusk' : 'dawn') : 'day';
  }
  let rain = 0, fog = 0;
  if (MUT.weather) {
    const rw = Math.sin(tm * 0.055 + sd) + 0.35 * Math.cos(tm * 0.023 + sd * 2);
    const fw = Math.sin(tm * 0.041 + sd * 1.7 + 1.8) + 0.3 * Math.cos(tm * 0.019 + sd);
    rain = clamp((rw - 0.25) * 1.25, 0, 1);
    fog = clamp((fw - 0.3) * 1.15, 0, 0.9);
  }
  return { phase, darkness, dusk, rain, fog, phaseName };
}
// 어둠의 깊이 (0~1): 야간전은 천천히 짙어졌다 옅어지는 주기, 시간 흐름은 밤의 깊이
function darkDeep() { return MUT.night ? nightDeep() : MUT.daycycle ? clamp(weatherState(game.time, world && world.seed).darkness / 0.58, 0, 1) : 0; }
function isWeatherDark() { return !!(MUT.night || (MUT.daycycle && weatherState(game.time, world && world.seed).darkness > 0.22)); }
function weatherVisionScale() {
  if (!MUT.daycycle && !MUT.weather) return 1;
  const w = weatherState(game.time, world && world.seed);
  return clamp(1 - 0.3 * w.fog - 0.22 * w.darkness, 0.52, 1);
}
function weatherClockStr() {
  const w = weatherState(game.time, world && world.seed);
  const parts = [];
  if (MUT.daycycle) {
    const hr = Math.floor(((w.phase + 0.25) % 1) * 24);
    const ph = w.phaseName === 'night' ? Lg('밤', 'Night') : w.phaseName === 'dusk' ? Lg('노을', 'Dusk') : w.phaseName === 'dawn' ? Lg('새벽', 'Dawn') : Lg('낮', 'Day');
    parts.push(`${String(hr).padStart(2, '0')}:00 ${ph}`);
  }
  if (MUT.weather) {
    const tags = [];
    if (w.rain > 0.25) tags.push(Lg('비', 'Rain'));
    if (w.fog > 0.25) tags.push(Lg('안개', 'Fog'));
    parts.push(tags.length ? tags.join('/') : Lg('맑음', 'Clear'));
  }
  return parts.join(' · ');
}

// ---------- 7. 폭풍 뮤테이터 — 번개(낙뢰) 시스템 ----------
let lightnings = [], stormNextT = 5;
function resetStormLightning() { lightnings = []; stormNextT = 4.5 + Math.random() * 4; }
function spawnStormLightning(x, y) {
  const segs = [];
  let px = 0, py = -560;
  for (let i = 1; i <= 7; i++) {
    const ny = -560 + i * 80;
    const nx = i === 7 ? 0 : clamp(px + rand(-28, 28), -46, 46);
    segs.push([px, py, nx, ny]);
    px = nx; py = ny;
  }
  const L = { x, y, warn: 0.85, warnMax: 0.85, boltT: 0, segs };
  lightnings.push(L);
  if (!game.demo) Sfx.play('thunderWarn', x, y, 0.9, 1700);
  return L;
}
function strikeStormLightning(L) {
  L.boltT = 0.36;
  addDecal('burn', L.x, L.y, 44);
  sparkFx(L.x, L.y, 0, -1, 14, '#cfeaff');
  spawnP({ kind: 'flash', x: L.x, y: L.y, life: 0.22, size: 130, layer: 1 });
  spawnP({ kind: 'ring', x: L.x, y: L.y, life: 0.4, size: 10, size2: 86, color: 'rgba(190,232,255,0.9)', width: 4, layer: 1 });
  if (!game.demo) {
    Sfx.play('thunder', L.x, L.y, 1.25, 3600);
    if (dist(L.x, L.y, cam.x, cam.y) < 2200) {
      game.lightA = Math.max(game.lightA || 0, clamp(1 - dist(L.x, L.y, cam.x, cam.y) / 2400, 0.25, 1));
      shake(clamp(16 - dist(L.x, L.y, cam.x, cam.y) / 95, 0, 12));
    }
  }
  for (const e of entities) {
    if (!e.alive || e.state !== 'ground') continue;
    if (dist2(L.x, L.y, e.x, e.y) > 64 * 64) continue;
    if (e.building && e.building.roofStyle && !e.vehicle) continue;   // 지붕 있는 건물 내부는 안전
    const dmg = Math.max(1, e.hp * 0.75);   // 현재 체력의 75% 피해
    hurt(e, dmg, null, Lg('번개', 'Lightning'), { noArmor: true, remote: true });
    if (e.alive) { e.stunT = Math.max(e.stunT || 0, game.time + 0.65); }
    if (isPlayerView(e)) toast(Lg('번개 직격! 현재 체력 75% 피해', 'Struck by lightning! -75% current HP'), '#9fe7ff');
  }
  for (const v of vehicles) {
    if (v.dead) continue;
    if (dist2(L.x, L.y, v.x, v.y) <= 92 * 92) damageVehicle(v, 145, null);
  }
  for (const o of queryRect(L.x - 100, L.y - 100, L.x + 100, L.y + 100)) {
    if (o.dead || !o.destructible) continue;
    const cx = o.shape === 'rect' ? o.x + o.w / 2 : o.x, cy = o.shape === 'rect' ? o.y + o.h / 2 : o.y;
    if (dist2(L.x, L.y, cx, cy) <= 98 * 98) damageObstacle(o, 180, null, 'blast');
  }
  for (const m of minesNear(L.x, L.y, 115)) {
    if (m.trig < 0 && dist2(L.x, L.y, m.x, m.y) <= 115 * 115) triggerMine(m, null);
  }
  for (const c of c4s) {
    if (c.trig < 0 && dist2(L.x, L.y, c.x, c.y) <= 115 * 115) c.trig = 0.02;
  }
}
function updateStormLightning(dt) {
  for (let i = lightnings.length - 1; i >= 0; i--) {
    const L = lightnings[i];
    if (L.warn > 0) {
      L.warn -= dt;
      if (chance(dt * 12) && inView(L.x, L.y, 90)) sparkFx(L.x + rand(-24, 24), L.y + rand(-24, 24), 0, -1, 2, '#9fe7ff');
      if (L.warn <= 0) strikeStormLightning(L);
    } else {
      L.boltT -= dt;
      if (L.boltT <= 0) lightnings.splice(i, 1);
    }
  }
  if (!MUT.storm || game.training || !zone || (typeof RP !== 'undefined' && RP.active)) return;
  stormNextT -= dt;
  if (stormNextT <= 0) {
    stormNextT = rand(4.8, 9.8);
    let tx = zone.x, ty = zone.y;
    const targets = entities.filter(e => e.alive && e.state === 'ground' && !(e.building && e.building.roofStyle && !e.vehicle) && dist(e.x, e.y, zone.x, zone.y) < zone.r);
    if (targets.length && chance(0.58)) {
      const pickE = pick(targets), a = rand(0, TAU), off = rand(28, 135);
      tx = clamp(pickE.x + Math.cos(a) * off, 120, WORLD - 120);
      ty = clamp(pickE.y + Math.sin(a) * off, 120, WORLD - 120);
    } else {
      const p = randInCircle(zone.x, zone.y, Math.max(80, zone.r * 0.85));
      tx = clamp(p.x, 120, WORLD - 120); ty = clamp(p.y, 120, WORLD - 120);
    }
    spawnStormLightning(tx, ty);
  }
}
