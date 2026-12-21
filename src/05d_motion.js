// ================= 이동 시스템: 스태미나·질주 / 급강하·낙하 피해 / 차량 부스터 =================
// 세 가지 모두 "Shift를 누르면 빨라지지만 게이지가 닳는다"는 같은 규칙으로 통일 (배우기 쉽게)
const STAM = { drain: 28, regen: 23, delay: 0.85, mul: 1.45, restart: 30, caps: [60, 80, 100], lowHp: 20 };
// 스태미나 단계 (v6.6): 1단계 60 → 2단계 80 → 3단계 100. 에너지 음료는 한 단계, 진통제는 두 단계 오르고, 부스트가 다 떨어지면 한 단계 내려감.
// 체력이 20 아래로 떨어지면 1단계로 돌아감. 단계는 원이 얼마나 차는지로만 보임.
function stamCap(e) { return STAM.caps[(e.stamLv || 1) - 1]; }
function setStamLv(e, lv) {
  const was = e.stamLv || 1;
  e.stamLv = clamp(lv, 1, 3);
  if (e.stamLv > was) { e.stamShowT = Math.max(e.stamShowT || 0, 2.2); e.stamUpT = game.time; }   // 단계가 오르면 원을 잠깐 보여 줌
  const c = stamCap(e);
  if (e.stam === undefined || e.stam > c) e.stam = c;
}
const DIVE = { max: 2.6, up: 1.9, down: 1.05, safe: 1.35, dmgMin: 10, dmgMax: 75 };   // 빨리 가속, 천천히 감속 (v6.1)
const BOOST = { mul: 1.32, accel: 1.7, drain: 27, regen: 13, delay: 1.2, restart: 25 };

// ---------- 질주 ----------
function canSprint(e) {
  return canAct(e) && !e.heal && !e.cook && !e.elev && !e.inWater && !(e.sprintCd > 0) && !e.exhausted && !((e.stunT || 0) > game.time);
}
function tickStamina(e, dt) {
  if (e.stam === undefined) e.stam = stamCap(e);
  if (e.hp < STAM.lowHp && (e.stamLv || 1) > 1) { setStamLv(e, 1); if (isPlayerView(e)) Sfx.play('exhaust'); }
  const cap = stamCap(e);
  if (e.stam > cap) e.stam = cap;
  e.sprintCd = (e.sprintCd || 0) - dt;
  const moving = Math.hypot(e.moveX, e.moveY) > 0.3;
  const want = !!e.sprintIn && moving && canSprint(e);
  const was = e.sprinting;
  e.sprinting = want && e.stam > 0;
  if (e.sprinting) {
    e.stam = Math.max(0, e.stam - STAM.drain * dt);
    e.stamRestT = STAM.delay;
    if (e.stam <= 0) {
      e.sprinting = false; e.exhausted = true;
      if (isPlayerView(e)) { Sfx.play('exhaust'); toast(Lg('숨이 찹니다', 'Out of breath'), '#ff8d5c'); }
    }
  } else {
    e.stamRestT = (e.stamRestT || 0) - dt;
    if (e.stamRestT <= 0 && e.stam < cap) {
      const k = (moving ? 0.8 : 1.15) * (e.boost >= 50 ? 1.4 : 1) * (e.exhausted ? 0.85 : 1) * (MUT.rush ? 1.35 : 1);
      e.stam = Math.min(cap, e.stam + STAM.regen * k * dt);
    }
    if (e.exhausted && e.stam >= STAM.restart) e.exhausted = false;
  }
  if (e.sprinting && !was) { e.sprintT = 0; if (isPlayerView(e)) Sfx.play('sprint'); }
  if (e.sprinting) e.sprintT = (e.sprintT || 0) + dt;
  if (e.stam < cap - 0.01 || e.sprinting) e.stamShowT = 1.2; else e.stamShowT = (e.stamShowT || 0) - dt;
  // 지친 상태: 플레이어에게 숨소리
  if (e.exhausted && isPlayerView(e)) { e.breathT = (e.breathT || 0) - dt; if (e.breathT <= 0) { e.breathT = 0.9; Sfx.play('breath'); } }
}
// 회복 아이템(진통제·에너지 드링크) → 한 단계 오르고 그 단계만큼 가득 (체력 20 아래에서는 1단계 그대로)
// up: 오를 단계 수 (음료 1 · 진통제 2, v6.8)
function refillStamina(e, up) {
  if (up && e.hp >= STAM.lowHp) setStamLv(e, (e.stamLv || 1) + (up === true ? 1 : up));
  e.stam = stamCap(e); e.exhausted = false; e.stamRestT = 0; e.stamShowT = 1.2;
}
// 부스트가 다 떨어지면 한 단계 내려감
function boostRanOut(e) { if ((e.stamLv || 1) > 1) setStamLv(e, e.stamLv - 1); }
// 사격·근접 공격 시도 → 질주를 끊고 무기를 드는 짧은 지연
function interruptSprint(e) {
  e.sprintCd = Math.max(e.sprintCd || 0, 0.3);
  if (!e.sprinting) return false;
  e.sprinting = false; e.deployT = Math.max(e.deployT, 0.16);
  return true;
}

// ---------- 스카이다이빙 급강하 ----------
// e.fall: 하강 속도 배율 (1 = 기본). Shift를 누르면 최대 DIVE.max까지 오르고, 떼면 천천히 돌아온다.
// 착지 순간에도 DIVE.safe보다 빠르면 낙하 피해.
function tickDive(e, dt) {
  if (!(e.fall >= 1)) e.fall = 1;
  if (e.diveIn) e.fall = Math.min(DIVE.max, e.fall + DIVE.up * dt);
  else e.fall = Math.max(1, e.fall - DIVE.down * dt);
}
// 지금 속도에서 Shift를 떼면 안전 속도까지 줄어드는 동안 잃는 고도(air 단위)
function diveBrakeAir(f) {
  if (f <= DIVE.safe) return 0;
  const t = (f - DIVE.safe) / DIVE.down;
  return (f + DIVE.safe) / 2 * t / AIR_TIME;
}
function diveDanger(e) { return e.state === 'air' && e.fall > DIVE.safe && e.air <= diveBrakeAir(e.fall) + 0.004; }
function fallDamage(e, f) {
  if (!(f > DIVE.safe)) return 0;
  const k = clamp((f - DIVE.safe) / (DIVE.max - DIVE.safe), 0, 1);
  return Math.round(lerp(DIVE.dmgMin, DIVE.dmgMax, k));
}
function applyLandingImpact(e, f) {
  const dmg = fallDamage(e, f);
  if (!dmg) return;
  const inv = e.invulnT; e.invulnT = 0;
  hurt(e, dmg, null, Lg('낙하', 'Fall'), { noArmor: true });
  if (e.alive) e.invulnT = inv;
  e.vx *= 0.2; e.vy *= 0.2;
  for (let i = 0; i < 16; i++) { const a = rand(0, TAU); spawnP({ kind: 'smoke', x: e.x, y: e.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, drag: 2.5, life: 0.9, size: 10, size2: 30, alpha: 0.45, color: 'dust', layer: 0 }); }
  addDecal('crater', e.x, e.y, 14 + dmg * 0.2);
  Sfx.play('fallHit', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
  if (isPlayerView(e)) { shake(6 + dmg * 0.12); toast(Lg(`낙하 피해 −${dmg}`, `Fall damage −${dmg}`), '#ff4d6d'); }
}

// ---------- 차량 부스터 ----------
function tickBoost(v, want, dt) {
  if (v.boost === undefined) { v.boost = 100; v.boostLock = false; v.boostRestT = 0; }
  const was = v.boostOn;
  v.boostOn = !!want && !v.boostLock && v.boost > 0 && v.z <= 0 && v.fwd > 40;
  if (v.boostOn) {
    v.boost = Math.max(0, v.boost - BOOST.drain * dt); v.boostRestT = BOOST.delay;
    if (v.boost <= 0) { v.boostOn = false; v.boostLock = true; }
  } else {
    v.boostRestT -= dt;
    if (v.boostRestT <= 0) v.boost = Math.min(100, v.boost + BOOST.regen * dt);
    if (v.boostLock && v.boost >= BOOST.restart) v.boostLock = false;
  }
  if (v.boostOn && !was) Sfx.play('boost', v.x, v.y, 1, 1300);
  if (v.boostOn) {
    v.boostFx = (v.boostFx || 0) - dt;
    if (v.boostFx <= 0) {
      v.boostFx = 0.025;
      const D = VEHICLES[v.type], c = Math.cos(v.angle), s = Math.sin(v.angle), bx = v.x - c * D.len * 0.52, by = v.y - s * D.len * 0.52;
      spawnP({ kind: 'fire', x: bx + rand(-3, 3), y: by + rand(-3, 3), vx: -c * 160 + v.vx * 0.5, vy: -s * 160 + v.vy * 0.5, drag: 3, life: 0.22, size: 10, size2: 3, layer: 1 });
    }
  }
}

// ---------- 제자리 점프 (SPACE, 2.5D 시점에서만) ----------
// 낮은 장애물(상자·통·건초·통나무·모래주머니 등)을 넘고, 공중에 있는 동안 지뢰·기총 소사를 피하며 폭발 피해가 줄어듦.
// 공중에서는 사격·회복·투척 불가, 점프마다 스태미나 소모.
const HOP = { dur: 0.55, h: 42, cost: 20, cd: 0.3, clear: 47, blast: 0.55 };
function hopAllowed() { return !!game.view3d; }   // 2.5D 시점에서만 (봇 포함)
function hoppable(o) { return o.height <= HOP.clear && !(o.type === 'wall' && o.style !== 'sandbag') && o.type !== 'car' && o.type !== 'tree'; }
function canHop(e) {
  return hopAllowed() && e.alive && e.state === 'ground' && !e.vehicle && !e.elev && !e.hop && !e.jump && !e.grapple && !e.heal && !e.cook
    && !e.inWater && !((e.stunT || 0) > game.time) && (e.hopCd || 0) <= game.time && (e.stam === undefined ? 100 : e.stam) >= HOP.cost;
}
function startHop(e) {
  if (!canHop(e)) return false;
  e.stam = (e.stam === undefined ? 100 : e.stam) - HOP.cost; e.stamRestT = STAM.delay; e.stamShowT = 1.2;
  e.hop = { t: 0, extra: 0 }; e.z = 0;
  if (e.sprinting) { e.vx *= 1.08; e.vy *= 1.08; }
  if (isPlayerView(e)) Sfx.play('hop'); else Sfx.play('hop', e.x, e.y, 0.5, 500);
  return true;
}
function tickHop(e, dt) {
  const h = e.hop; if (!h) return;
  h.t += dt;
  const k = Math.min(1, h.t / HOP.dur);
  e.z = 4 * HOP.h * k * (1 - k);
  if (k < 1) return;
  // 낮은 장애물 위에서 끝나면 조금 더 떠서 넘어가게 (최대 0.25초)
  if (circleBlocked(e.x, e.y, PR - 2) && h.extra < 0.25) { h.extra += dt; e.z = 6; return; }
  e.hop = null; e.z = 0; e.hopCd = game.time + HOP.cd;
  resolveEntity(e);
  if (isPlayerView(e)) Sfx.play('hopLand');
  spawnP({ kind: 'smoke', x: e.x, y: e.y, vx: 0, vy: 0, life: 0.4, size: 6, size2: 16, alpha: 0.25, color: 'dust', layer: 0 });
}
function hopSkip(o) { return hoppable(o); }
