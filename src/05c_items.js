// ================= 아이템: 버리기 / 설명 / 수류탄 궤적 예측 =================
const CLS_NAME = () => ({ pistol: Lg('권총', 'Pistol'), smg: Lg('기관단총', 'SMG'), shotgun: Lg('산탄총', 'Shotgun'), ar: Lg('돌격소총', 'Assault rifle'), dmr: Lg('지정사수소총', 'Marksman rifle'), sniper: Lg('저격총', 'Sniper rifle'), lmg: Lg('경기관총', 'LMG'), launcher: Lg('유도 무기', 'Guided launcher') });

// 앞쪽 바닥에 내려놓기. 내려놓은 사람은 멀어지기 전까지 자동으로 다시 줍지 않는다.
function placeDrop(e, item) {
  const a = e.angle, fx = e.x + Math.cos(a) * (PR + 18), fy = e.y + Math.sin(a) * (PR + 18);
  const ok = !raycast(e.x, e.y, fx, fy);
  const L = dropItem(ok ? fx : e.x, ok ? fy : e.y, item, ok ? Math.cos(a) * 110 : 0, ok ? Math.sin(a) * 110 : 0);
  L.noAuto = e;
  return L;
}
// 배낭을 내려 용량이 줄면 넘치는 만큼 바닥에 쏟는다
function spillOverCap(e) {
  for (const k of AMMO_KEYS) { const over = e.inv.ammo[k] - capOf(e, k); if (over > 0) { e.inv.ammo[k] -= over; placeDrop(e, { kind: 'ammo', id: k, n: over }); } }
  for (const k of [...HEAL_KEYS, ...THROW_KEYS]) { const over = e.inv[k] - capOf(e, k); if (over > 0) { e.inv[k] -= over; placeDrop(e, { kind: HEALS[k] ? 'heal' : 'throw', id: k, n: over }); } }
  if (throwTotal(e) > 0) fixThrowType(e);
  else if (e.slot === 3 && !e.cook) { e.slot = fallbackSlot(e); e.deployT = 0.25; }
}
// what: { kind, slot?, id? }  all: 전부 버리기 (Shift)
function dropFromInv(e, what, all) {
  if (!e.alive || e.state !== 'ground' || e.vehicle) return false;
  const inv = e.inv;
  let item = null;
  switch (what.kind) {
    case 'gun': {
      const g = inv.guns[what.slot]; if (!g || (e.cook && e.slot === what.slot)) return false;
      if (g.dual) {   // 쌍권총은 한 자루만 버림
        const it2 = gunItems(g)[1]; item = it2; g.dual = false; g.mag -= it2.mag; g.reloadT = 0;
        if (e.slot === what.slot) { e.deployT = 0.2; e.fireCd = 0; }
        break;
      }
      unloadGun(e, g);
      item = { kind: 'gun', id: g.id, mag: 0 };
      inv.guns[what.slot] = null; e.lock = null;
      if (e.slot === what.slot) { e.slot = fallbackSlot(e); e.lastSlot = 2; e.deployT = 0.25; e.fireCd = 0; }
      break;
    }
    case 'melee': {
      if (inv.melee === 'fists') return false;
      item = { kind: 'melee', id: inv.melee }; inv.melee = 'fists';
      break;
    }
    case 'throw': {
      const t = what.id || e.throwType; if (inv[t] <= 0 || e.cook) return false;
      const n = all ? inv[t] : 1; inv[t] -= n; item = { kind: 'throw', id: t, n };
      afterThrowCheck(e);
      break;
    }
    case 'heal': {
      const t = what.id; if (inv[t] <= 0) return false;
      const n = all ? inv[t] : 1; inv[t] -= n; item = { kind: 'heal', id: t, n };
      if (e.heal && e.heal.type === t && inv[t] <= 0) e.heal = null;
      break;
    }
    case 'ammo': {
      const k = what.id, have = inv.ammo[k]; if (have <= 0) return false;
      const n = all ? have : Math.min(have, AMMO[k].stack); inv.ammo[k] -= n; item = { kind: 'ammo', id: k, n };
      const g = curGun(e); if (g && g.reloadT > 0 && GUNS[g.id].ammo === k && inv.ammo[k] <= 0) g.reloadT = 0;
      break;
    }
    case 'gadget': {
      const gd = inv.gadget; if (!gd || gd.n <= 0) return false;
      const n = all ? gd.n : 1; gd.n -= n; item = { kind: 'gadget', id: gd.id, n };
      if (gd.n <= 0) inv.gadget = null;
      break;
    }
    case 'gear': {
      const lv = inv[what.id]; if (!lv) return false;
      item = { kind: 'gear', id: what.id, lv }; inv[what.id] = 0;
      if (what.id === 'pack') spillOverCap(e);
      break;
    }
    default: return false;
  }
  placeDrop(e, item);
  if (isPlayerView(e)) { itemSound(item, 'drop'); toast(itemBaseName(item) + (item.n > 1 ? ' ×' + item.n : '') + Lg(' 버림', ' dropped'), '#c3cad5'); }
  return true;
}

// ---------- 설명 (마우스 호버) ----------
// 반환: { title, color, lines: [문자열...] }
function itemTip(it, owner) {
  const pct = v => Math.round(v * 100) + '%';
  switch (it.kind) {
    case 'gun': {
      const G = GUNS[it.id], lines = [];
      lines.push(`${RARITY[G.rarity].name} ${CLS_NAME()[G.cls]} · ${AMMO[G.ammo].name}`);
      if (G.missile) lines.push(Lg('적을 0.6초 조준하면 락온 → 추적 발사', 'Aim at a target 0.6s to lock on, then fire'));
      else {
        lines.push(Lg(`피해 ${G.dmg}${G.pellets ? '×' + G.pellets : ''} · 초당 ${(1 / G.rate).toFixed(1)}발 · 탄창 ${G.mag}`, `Damage ${G.dmg}${G.pellets ? '×' + G.pellets : ''} · ${(1 / G.rate).toFixed(1)} shots/s · mag ${G.mag}`));
        lines.push(Lg(`사거리 ${G.range} · 재장전 ${G.reload}초${G.shell ? ' (한 발씩)' : ''}`, `Range ${G.range} · reload ${G.reload}s${G.shell ? ' (per shell)' : ''}`));
      }
      const sp = G.burst ? Lg('한 번 누르면 3발 점사', 'Fires a 3-round burst') : G.rico ? Lg('총알이 벽에 맞으면 한 번 튕겨 나감', 'Bullets ricochet once off walls')
        : G.silent ? Lg('소음기: 총소리가 작고 지도에 안 뜸', 'Suppressed: quiet, no map ping') : G.toy ? Lg('탄약 필요 없음 · 색종이가 나감', 'No ammo needed · shoots confetti')
        : G.rocket ? Lg('비유도 직사 로켓 · 착탄 지점 광역 폭발 및 차량/엄폐물 큰 피해', 'Unguided rocket · heavy blast on impact vs vehicles & cover')
        : G.pierce ? Lg('전자기 탄환이 적을 뚫고 얇은 엄폐물 1개를 관통', 'Electromagnetic slug pierces enemies and 1 thin cover')
        : G.stun ? Lg('근거리 감전으로 1.45초 동안 이동 속도·행동을 둔화시킴', 'Close-range shock slows movement and interrupts actions for 1.45s')
        : G.vehMul ? Lg('차량·장애물에 큰 피해 · 반동이 매우 큼', 'Heavy damage to vehicles and cover · huge recoil') : null;
      if (sp) lines.push(sp);
      return { title: G.name, color: RARITY[G.rarity].color, lines };
    }
    case 'melee': {
      const M = MELEE[it.id], sp = {
        knife: Lg('가장 빠른 공격 · 등 뒤에서 찌르면 피해 2배 · 이동 속도 12% 증가', 'Fastest strikes · double damage from behind · +12% move speed'),
        bat: Lg('넓게 휘둘러 최대 2명 · 크게 밀쳐냄', 'Wide swing hits up to 2 · huge knockback'),
        machete: Lg('베면 3초간 출혈 (붕대로 멈춤) · 상자·덤불을 빨리 부숨', 'Cuts cause 3s bleeding (bandage stops it) · chops crates fast'),
        pan: Lg('들면 앞쪽, 메고 있으면 등 뒤 총알을 막음', 'Blocks bullets in front when held, behind when carried'),
        sledge: Lg('느리지만 한 방이 강함 · 장애물·차량을 부숨 · 들면 조금 느려짐', 'Slow but brutal · smashes cover and vehicles · slows you a little'),
        katana: Lg('휘두르는 순간 정면 총알을 튕겨냄 · 넓은 2인 타격 및 출혈', 'Swinging briefly parries frontal bullets · wide 2-target slash with bleed'),
      }[it.id];
      return { title: M.name, color: RARITY[M.rarity].color, lines: [Lg(`근접 피해 ${M.dmg}`, `Melee damage ${M.dmg}`), ...(sp ? [sp] : [])] };
    }
    case 'heal': {
      const Hd = HEALS[it.id];
      return { title: Hd.name, color: Hd.color, lines: [Hd.hp ? Lg(`체력 ${Hd.hp >= 100 ? '최대까지' : '+' + Hd.hp} 회복 · ${Hd.time}초`, `Heals ${Hd.hp >= 100 ? 'to full' : '+' + Hd.hp} HP · ${Hd.time}s`) : Lg(`부스트 +${Hd.boost} · ${Hd.time}초`, `Boost +${Hd.boost} · ${Hd.time}s`),
        ...(Hd.boost ? [Lg('부스트: 서서히 체력 회복', 'Boost: slowly heals')] : []),
        ...(Hd.boost ? [it.id === 'pills' ? Lg('스태미나 가득 · 최대치 두 단계 상승', 'Refills stamina · max +2 levels') : Lg('스태미나 가득 · 최대치 한 단계 상승', 'Refills stamina · max +1 level')] : it.id === 'medkit' ? [Lg('위치추적 다트도 제거', 'Also removes tracker darts')] : [])] };
    }
    case 'throw': return throwTip(it.id, owner);
    case 'ammo': {
      const A = AMMO[it.id], users = GUN_KEYS.filter(k => GUNS[k].ammo === it.id).map(k => GUNS[k].name);
      const lines = [Lg('사용 무기: ', 'Used by: ') + users.join(', ')];
      if (owner) lines.push(Lg(`보유 ${owner.inv.ammo[it.id]} / 최대 ${capOf(owner, it.id)}`, `Carrying ${owner.inv.ammo[it.id]} / max ${capOf(owner, it.id)}`));
      return { title: A.name + Lg(' 탄약', ' ammo'), color: A.color, lines };
    }
    case 'gear': {
      const lv = it.lv, nm = itemName(it);
      if (it.id === 'nvg') return { title: nm, color: RARITY[3].color, lines: [Lg('어두운 밤에도 모든 곳이 보입니다', 'See everything, even on the darkest night'), Lg('헬멧과 함께 쓸 수 없음', 'Cannot be worn with a helmet')] };
      const line = it.id === 'helmet' ? Lg(`받는 피해 ${pct(HELMET_RED[lv])} 감소`, `Reduces damage by ${pct(HELMET_RED[lv])}`)
        : it.id === 'vest' ? Lg(`받는 피해 ${pct(VEST_RED[lv])} 감소`, `Reduces damage by ${pct(VEST_RED[lv])}`)
        : Lg(`휴대 용량 증가 (탄약 ${CAPS['556'][lv]} · 붕대 ${CAPS.bandage[lv]})`, `More carry space (ammo ${CAPS['556'][lv]} · bandages ${CAPS.bandage[lv]})`);
      return { title: nm, color: RARITY[Math.min(4, lv)].color, lines: [line] };
    }
    case 'scope': return { title: itemName(it), color: '#9fe7ff', lines: [Lg('Z로 배율 변경', 'Z to switch zoom')] };
    case 'gadget': { const G = GADGETS[it.id]; return { title: G.name, color: G.color, lines: [G.desc, Lg('E 키 또는 클릭으로 사용', 'Press E or click to use')] }; }
  }
  return null;
}

function throwTip(id, owner) {
  const T = THROWS[id], col = 'rgb(' + ORD[id].col + ')';
  const L = {
    frag: [Lg(`폭발 반경 넓음 · 신관 ${FRAG_FUSE}초`, `Wide blast · ${FRAG_FUSE}s fuse`), Lg('누르고 있으면 쿠킹 · 점선이 예상 궤적', 'Hold to cook · dotted line shows the path')],
    smoke: [Lg('15초간 시야를 가리는 연막', 'Blocks vision for 15s'), Lg('연막 안에서는 추적 미사일·섬광도 막힘', 'Blocks missile lock-on and flashes')],
    flash: [Lg('보는 사람의 화면을 최대 4초간 하얗게', 'Whites out screens for up to 4s'), Lg('등을 돌리면 덜 눈부심 · 벽과 연막이 막아 줌', 'Look away to resist · walls and smoke block it')],
    cluster: [Lg('터지면서 소형 폭탄 6발을 흩뿌림', 'Bursts into 6 bomblets'), Lg('넓은 지역 제압용 · 쿠킹 가능', 'Area denial · can be cooked')],
    molotov: [Lg('닿는 즉시 깨져 7.5초간 불길 지대 형성 (지속 화상)', 'Shatters on impact into a 7.5s fire zone (burn DoT)'), Lg('연막탄을 던지면 불을 즉시 끌 수 있음', 'Smoke grenades extinguish the flames')],
    seeker: [Lg(`멈춘 뒤 ${SEEK_R} 안의 적을 감지해 굴러가 폭발`, `Rolls after the nearest enemy within ${SEEK_R}`), Lg('질주로 따돌리거나 총으로 맞혀 터뜨릴 수 있음', 'Outrun it by sprinting or shoot it')],
    cas: [Lg('붉은 연막 지점에 항공 지원 호출', 'Calls an air strike on the red smoke'), Lg('들고 있을 때 R로 종류 변경: ', 'Press R while held to switch: ') + CAS_MODES.map(m => m.name()).join(' / ') + (owner ? ' · ' + Lg('현재 ', 'now ') + CAS_MODES[owner.casMode || 0].name() : '')],
    c4: [Lg('바닥·벽·이동 중인 차량에 부착되는 원격 폭탄', 'Sticks to ground, walls, or moving vehicles'), Lg('B 키로 언제든 기폭 · 총으로 쏴서 터뜨릴 수도 있음 (최대 3개)', 'Press B anytime to detonate · can also be shot (max 3)')],
    mine: [Lg('클릭하면 발 앞에 설치 · 1.5초 뒤 작동', 'Click to place · arms in 1.5s'), Lg('적이 밟으면 폭발 · 가까이 와야 보임 · 쏘면 터짐', 'Explodes when stepped on · hard to spot · can be shot')],
    atmine: [Lg('차량이 지나가면 큰 폭발 (사람은 반응 안 함)', 'Big blast under vehicles (ignores people)'), Lg('도로 위에 설치하면 효과적', 'Best placed on roads')],
  }[id];
  return { title: T.name, color: col, lines: L };
}
// ---------- 수류탄 궤적 예측 (실제 물리와 동일한 계산) ----------
function predictGrenade(x0, y0, a, d, fuse, out) {
  const k = THROW_K, v0 = d * k, step = 1 / 60, grav = 900 * (MUT.lowgrav ? 0.4 : 1);
  let x = x0 + Math.cos(a) * (PR + 4), y = y0 + Math.sin(a) * (PR + 4);
  if (raycast(x0, y0, x, y)) { x = x0; y = y0; }
  let vx = Math.cos(a) * v0, vy = Math.sin(a) * v0, z = 8, vz = 250 + d * 0.3, t = 0, n = 0;
  const pts = out || []; pts.length = 0;
  pts.push(x, y, z);
  const f = Math.exp(-k * step);
  while (t < fuse && n < 400) {
    vz -= grav * step; z += vz * step;
    if (z <= 0) { z = 0; if (vz < -90) vz = -vz * 0.35; else vz = 0; }
    vx *= f; vy *= f;
    const nx = x + vx * step, ny = y + vy * step, hit = raycast(x, y, nx, ny, z > THROW_CLEAR_Z ? throwBlockFilter : null);
    if (hit) {
      const hx = x + (nx - x) * hit.t, hy = y + (ny - y) * hit.t, nn = surfaceNormal(hit.o, hx, hy), dot = vx * nn.x + vy * nn.y;
      if (dot < 0) { vx -= 2 * dot * nn.x; vy -= 2 * dot * nn.y; }
      vx *= 0.45; vy *= 0.45; x = hx + nn.x * 2; y = hy + nn.y * 2;
    } else { x = nx; y = ny; }
    x = clamp(x, 4, WORLD - 4); y = clamp(y, 4, WORLD - 4);
    t += step; n++;
    if (n % 2 === 0) pts.push(x, y, z);
    if (z === 0 && vz === 0 && vx * vx + vy * vy < 25) break; // 멈춤
  }
  pts.push(x, y, z);
  return { x, y, pts };
}
