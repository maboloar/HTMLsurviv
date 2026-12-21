// ================= 인터랙티브 리플레이: 녹화 · 압축 저장 · 재생 엔진 =================
const RP_REC_DT = 0.1;         // 초당 10프레임 상태 스냅샷 (재생 시 보간)
const RP_KEY_N = 20;           // 인벤토리/차량 전체 키프레임 간격 (2초)
const RP_MAX_SAVED = 15;       // 브라우저 보관함 최대 저장 경기 수
const RP_SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
const RP_ST = ['plane', 'air', 'ground', 'jump'];
const RP_ZS = ['wait', 'shrink', 'done'];

let RP_MEM_LAST = null;        // IndexedDB 미지원·메모리 폴백용 최근 경기
let RP_LAST_PACKED = null;     // 방금 끝난 경기의 캐시된 압축 문자열

const REC = {
  on: false,
  t: 0,
  nextT: 0,
  fIdx: 0,
  data: null,
  vehPrev: [],
  mineNextId: 1,
  baseObsMaxId: 0,
  eMap: null,
  lastMuts: [],
};

const RP = {
  active: false,
  standalone: false,
  data: null,
  t: 0,
  dur: 0,
  paused: false,
  speed: 1,
  frameIdx: 0,
  evIdx: 0,
  camMode: 'follow',           // 'follow' | 'free' | 'auto'
  followId: 0,
  freeX: WORLD / 2,
  freeY: WORLD / 2,
  zoomMul: 1,
  xray: false,
  hideHud: false,
  rosterOpen: false,
  menuOpen: false,
  fromResult: false,
  markers: [],
  eById: new Map(),
  obsMap: new Map(),
  obsEvents: [],
  cacheEvents: [],
  lootBase: [],
  lootEvents: [],
  mineBase: [],
  mineEvents: [],
  trailsMap: new Map(),
  dynObs: [],
  firePulse: new Map(),
  autoSwitchT: 0,
  panDrag: null,
  lastSeekCamT: -99,
};

function r1(n) { return Math.round((n || 0) * 10) / 10; }
function r2(n) { return Math.round((n || 0) * 100) / 100; }

function recCloneItem(it) {
  if (!it) return null;
  const o = { kind: it.kind };
  if (it.id !== undefined) o.id = it.id;
  if (it.n !== undefined) o.n = it.n;
  if (it.lv !== undefined) o.lv = it.lv;
  if (it.mag !== undefined) o.mag = it.mag;
  return o;
}

// ---------- 녹화 (실제 경기 중에만) ----------
function recStart() {
  REC.on = false;
  REC.data = null;
  if (RP.active || game.demo || game.training || !world || !player) return;
  RP_LAST_PACKED = null;
  REC.on = true;
  REC.t = 0;
  REC.nextT = 0;
  REC.fIdx = 0;
  REC.vehPrev = [];
  REC.mineNextId = 1;
  REC.baseObsMaxId = OID - 1;
  for (const m of mines) m._rid = REC.mineNextId++;
  REC.eMap = new Map();
  const roster = entities.map(e => [e.id, e.name, e.isBot ? 1 : 0, e.outfit, e.skin]);
  const initVehs = vehicles.map(v => [v.type, Math.round(v.x), Math.round(v.y), r2(v.angle), Math.round(v.hp), r2(v.fuel == null ? 1 : v.fuel)]);
  const M = game.match || {};
  REC.data = {
    v: 1,
    ver: VERSION,
    at: Date.now(),
    dur: 0,
    meta: {
      seed: M.seed || world.seed,
      special: M.special || world.special || 'normal',
      muts: (M.muts || []).slice(),
      code: M.code || game.lastCode || '',
      lootK: game.lootK || 0,
      difficulty: settings.difficulty,
      mode: settings.mode || 'classic',
      playerId: player.id,
      playerName: player.name,
      totalPlayers: entities.length,
      winnerId: 0,
      winnerName: '',
      playerRank: entities.length,
      playerKills: 0,
      playerDmg: 0,
      playerTaken: 0,
      playerHeal: 0,
      playerAcc: 0,
      playerTime: 0,
      deathInfo: null,
      cheated: !!game.cheated,
    },
    roster,
    initVehs,
    events: [],
    frames: [],
  };
  recCaptureFrame(0);
  REC.nextT = RP_REC_DT;
}

function recCaptureFrame(t) {
  if (!REC.on || !REC.data) return;
  const idx = REC.fIdx++;
  const keyframe = idx % RP_KEY_N === 0;
  const Z = zone;
  const zArr = Z ? [Math.round(Z.x), Math.round(Z.y), Math.round(Z.r), Math.round(Z.nx), Math.round(Z.ny), Math.round(Z.nr), Z.phase | 0, RP_ZS.indexOf(Z.state), r1(Z.t)] : null;
  const plArr = plane ? [Math.round(plane.x), Math.round(plane.y), r2(plane.dx), r2(plane.dy), r2(plane.t), Math.round(plane.len), r2(plane.tIn), r2(plane.tOut), Math.round(plane.x0), Math.round(plane.y0)] : 0;
  const rzArr = redzone ? [Math.round(redzone.x), Math.round(redzone.y), Math.round(redzone.r), redzone.state === 'active' ? 1 : 0] : 0;

  const eArr = [];
  const invMap = keyframe ? {} : null;
  for (const e of entities) {
    if (!e.alive || e.dummy) continue;
    const g0 = e.inv.guns[0], g1 = e.inv.guns[1];
    const vIdx = e.vehicle ? vehicles.indexOf(e.vehicle) : -1;
    const elIdx = e.elev ? world.towers.indexOf(e.elev) : -1;
    let flags = 0;
    if (e.hop) flags |= 1;
    if (e.inWater) flags |= 2;
    if (e.sprinting) flags |= 4;
    if (isCloaked(e)) flags |= 8;
    if ((e.blindT || 0) > game.time) flags |= 16;
    if (e.cook) flags |= 32;
    if (e.hand) flags |= 64;
    if (e.spottedT > game.time) flags |= 128;
    const gp = (e.inv.helmet & 3) | ((e.inv.vest & 3) << 2) | ((e.inv.pack & 3) << 4) | ((e.inv.scope & 15) << 6) | ((e.inv.nvg ? 1 : 0) << 10);
    const hl = e.heal ? e.heal.type + ':' + r1(e.heal.t / (e.heal.total || 1)) : '';
    const rk = (e.slot < 2 && e.inv.guns[e.slot] && e.inv.guns[e.slot].reloadT > 0) ? r2(1 - e.inv.guns[e.slot].reloadT / (e.inv.guns[e.slot].reloadMax || 1)) : 0;
    eArr.push([
      e.id, Math.round(e.x), Math.round(e.y), Math.round(viewHeight(e)), r2(e.angle),
      r1(e.hp), Math.round(e.boost || 0), RP_ST.indexOf(e.state), r2(e.air || 0), e.slot,
      g0 ? g0.id : '', g0 ? (g0.dual ? 1 : 0) : 0, g0 ? g0.mag : 0,
      g1 ? g1.id : '', g1 ? (g1.dual ? 1 : 0) : 0, g1 ? g1.mag : 0,
      e.inv.melee, gp, vIdx, elIdx, flags, e.kills | 0, Math.round(e.dmg || 0),
      hl, rk, e.throwType || 'frag'
    ]);
    if (invMap) {
      invMap[e.id] = [
        AMMO_KEYS.map(k => e.inv.ammo[k] | 0),
        HEAL_KEYS.map(k => e.inv[k] | 0),
        THROW_KEYS.map(k => e.inv[k] | 0),
        e.inv.scopes.slice(),
        e.inv.gadget ? e.inv.gadget.id : '',
        e.inv.gadget ? e.inv.gadget.n : 0,
      ];
    }
  }

  const vArr = [];
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    let fl = 0;
    if (v.dead) fl |= 1;
    if (v.sunk != null) fl |= 2;
    if (v.boostOn) fl |= 4;
    if (v.beam !== false) fl |= 8;
    if ((v.wetT || 0) > 0) fl |= 16;
    if ((v.over || 0) > 0) fl |= 32;
    const cur = [i, Math.round(v.x), Math.round(v.y), Math.round(v.z || 0), r2(v.angle), Math.round(v.hp), r2(v.fuel == null ? 1 : v.fuel), r2(v.tur != null ? v.tur : v.angle), fl, Math.round(v.fwd || 0)];
    const prev = REC.vehPrev[i];
    if (keyframe || !prev || prev[1] !== cur[1] || prev[2] !== cur[2] || prev[3] !== cur[3] || prev[4] !== cur[4] || prev[5] !== cur[5] || prev[6] !== cur[6] || prev[7] !== cur[7] || prev[8] !== cur[8]) {
      vArr.push(cur);
      REC.vehPrev[i] = cur;
    }
  }

  const fx = {};
  let hasFx = false;
  if (grenades.length) { hasFx = true; fx.gr = grenades.map(g => [g.type, Math.round(g.x), Math.round(g.y), Math.round(g.z || 0), r2(g.rot || 0), r1(g.fuse)]); }
  if (missiles.length) { hasFx = true; fx.ms = missiles.map(m => [Math.round(m.x), Math.round(m.y), Math.round(m.z || 0), r2(m.a), m.lost ? 1 : 0, Math.round(m.hp)]); }
  if (ballistics.length) { hasFx = true; fx.bl = ballistics.map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.z || 0), Math.round(b.tx), Math.round(b.ty), r2(b.va || 0), r1(Math.max(0, b.T - b.t))]); }
  if (orbs.length) { hasFx = true; fx.ob = orbs.map(o => [Math.round(o.x), Math.round(o.y), o.high ? 1 : 0]); }
  if (smokes.length) { hasFx = true; fx.sm = smokes.map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.r), r1(s.t), Math.round(s.life)]); }
  if (drops.length) { hasFx = true; fx.dr = drops.map(d => [Math.round(d.x), Math.round(d.y), r2(d.z), d.landed ? 1 : 0, d.opened ? 1 : 0, r2(d.sway || 0), d.special ? 1 : 0]); }
  if (planes.length) { hasFx = true; fx.ps = planes.map(p => [Math.round(p.x), Math.round(p.y), r2(p.dx), r2(p.dy)]); }
  if (shocks.length) { hasFx = true; fx.sh = shocks.map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.r), r1(s.t), s.ev | 0]); }
  if (meteors.length) { hasFx = true; fx.mt = meteors.map(m => [Math.round(m.x), Math.round(m.y), Math.round(m.r), r2(m.t), r2(m.max), r2(m.a), m.big ? 1 : 0, m.lava ? 1 : 0]); }
  if (balloons.length) { hasFx = true; fx.ba = balloons.map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.z), Math.round(b.hp), Math.round(b.max)]); }
  const ls = allLasers();
  if (ls.length) { hasFx = true; fx.ls = ls.map(L => [Math.round(L.x), Math.round(L.y), Math.round(L.r), r2(L.warn), r2(L.warnMax || 2.4), r2(L.t), L.manual ? 1 : 0, L.dead ? 1 : 0, r2(L.fade == null ? 1 : L.fade)]); }
  if (strikes.length) { hasFx = true; fx.st = strikes.map(s => [s.mode, Math.round(s.x), Math.round(s.y), Math.round(s.x0 || s.x), Math.round(s.y0 || s.y), Math.round(s.x1 || s.x), Math.round(s.y1 || s.y), r2(s.a || 0), Math.round(s.r || 0), Math.round(s.wid || 0), r2(s.t), s.jet ? r2(s.jet.k) : -1, s.fired ? 1 : 0]); }
  if (barricades.length) { hasFx = true; fx.bc = barricades.filter(o => !o.dead).map(o => [Math.round(o.x), Math.round(o.y), Math.round(o.w), Math.round(o.h), Math.round(o.hp), Math.round(o.maxHp || 180)]); }

  const fr = { t: r2(t), z: zArr, pl: plArr, rz: rzArr, bty: game.bounty && game.bounty.alive ? game.bounty.id : 0, e: eArr, v: vArr };
  if (invMap) fr.inv = invMap;
  if (hasFx) fr.fx = fx;
  REC.data.frames.push(fr);
  REC.data.dur = r2(t);
}

function recTick(dt) {
  if (!REC.on || !REC.data) return;
  REC.t += dt;
  if (REC.t + 1e-6 >= REC.nextT) {
    recCaptureFrame(REC.t);
    while (REC.nextT <= REC.t + 1e-6) REC.nextT += RP_REC_DT;
  }
}

function recFinishMeta() {
  if (!REC.data || !player) return;
  const M = REC.data.meta;
  const di = game.deathInfo;
  M.winnerId = game.winner ? game.winner.id : 0;
  M.winnerName = game.winner ? game.winner.name : '';
  M.playerRank = (player.alive && game.winner === player) ? 1 : (player.rank || countAlive() + 1);
  M.playerKills = player.kills | 0;
  M.playerDmg = Math.round(player.dmg || 0);
  M.playerTaken = Math.round(player.taken || 0);
  M.playerHeal = Math.round(game.st.healHp || 0);
  M.playerAcc = game.shotsFired ? Math.round(game.shotsHit / game.shotsFired * 100) : 0;
  M.playerTime = r1(di && !(player.alive && game.winner === player) ? di.time : game.time);
  M.deathInfo = di ? { killer: di.killer, label: di.label, rank: di.rank, time: r1(di.time), ctx: di.ctx } : null;
  M.cheated = !!game.cheated;
  REC.data.dur = Math.max(REC.data.dur, r2(REC.t));
}

function recCheckpoint() {
  if (!REC.on || !REC.data) return null;
  recCaptureFrame(REC.t);
  recFinishMeta();
  RP_MEM_LAST = REC.data;
  RP_LAST_PACKED = null;
  return REC.data;
}

function recFinish(saveToDb) {
  if (!REC.on || !REC.data) return RP_MEM_LAST;
  recCheckpoint();
  REC.on = false;
  if (saveToDb && typeof RP_DB !== 'undefined' && RP_DB.supported()) {
    RP_DB.save(REC.data).catch(() => {});
  }
  return REC.data;
}

// ---------- 이벤트 기록 헬퍼 ----------
function recEventFire(e, wid, x, y, a, hand) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'f', e ? e.id : 0, wid, Math.round(x), Math.round(y), r2(a), hand ? 1 : 0]);
}
function recEventMelee(e, meleeId, x, y, a) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'm', e ? e.id : 0, meleeId, Math.round(x), Math.round(y), r2(a)]);
}
function recEventHit(x, y, dx, dy, kind) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'h', Math.round(x), Math.round(y), r1(dx), r1(dy), kind | 0]);
}
function recEventDmg(t, src, x, y, val) {
  if (!REC.on || !REC.data || val < 1) return;
  REC.data.events.push([r2(REC.t), 'd', t ? t.id : 0, src ? src.id : 0, Math.round(x), Math.round(y), Math.round(val)]);
}
function recEventExpl(x, y, r, small) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'x', Math.round(x), Math.round(y), Math.round(r), small ? 1 : 0]);
}
function recEventKill(killer, victim, label, opt) {
  if (!REC.on || !REC.data) return;
  let fl = 0;
  if (opt && opt.zone) fl |= 1;
  if (opt && opt.msl) fl |= 2;
  if (opt && opt.swap) fl |= 4;
  if (killer && killer === player) fl |= 8;
  if (victim && victim === player) fl |= 16;
  REC.data.events.push([r2(REC.t), 'k', killer ? killer.id : 0, victim ? victim.id : 0, label || '', Math.round(victim.x), Math.round(victim.y), victim.rank | 0, fl]);
}
function recEventObs(obsId, kind, ang) {
  if (!REC.on || !REC.data || !obsId || obsId > REC.baseObsMaxId) return;
  REC.data.events.push([r2(REC.t), 'o', obsId, kind | 0, ang ? r2(ang) : 0]);
}
function recEventCache(c) {
  if (!REC.on || !REC.data || !world || !world.caches) return;
  const idx = world.caches.indexOf(c);
  if (idx >= 0) REC.data.events.push([r2(REC.t), 'c', idx]);
}
function recEventRag(r, eid) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'r', Math.round(r.x), Math.round(r.y), Math.round(r.vx), Math.round(r.vy), Math.round(r.vz), r2(r.a), r2(r.spin), eid | 0]);
}
function recEventFireZone(x, y, r, life) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'fz', Math.round(x), Math.round(y), Math.round(r || 92), r1(life || 7.5)]);
}
function recC4Add(c) {
  if (!REC.on || !REC.data || !c) return;
  const vid = c.veh ? vehicles.indexOf(c.veh) : -1;
  REC.data.events.push([r2(REC.t), 'c4a', c.id, Math.round(c.x), Math.round(c.y), Math.round(c.z || 0), vid, r1(c.lx || 0), r1(c.ly || 0), c.owner ? c.owner.id : 0]);
}
function recC4Rem(cid) {
  if (!REC.on || !REC.data || !cid) return;
  REC.data.events.push([r2(REC.t), 'c4r', cid]);
}
function recEventGrapple(e, sx, sy, hx, hy, dur) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'gr', e ? e.id : 0, Math.round(sx), Math.round(sy), Math.round(hx), Math.round(hy), r2(dur || 0.4)]);
}
function recEventRail(x1, y1, x2, y2, z) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'rl', Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2), Math.round(z || 0)]);
}
function recEventParry(x, y, a) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'pr', Math.round(x), Math.round(y), r2(a)]);
}
function recLootAdd(L) {
  if (!REC.on || !REC.data || !L) return;
  REC.data.events.push([r2(REC.t), 'la', L.id, Math.round(L.x), Math.round(L.y), recCloneItem(L.item)]);
}
function recLootRem(lid) {
  if (!REC.on || !REC.data || !lid) return;
  REC.data.events.push([r2(REC.t), 'lr', lid]);
}
function recMineAdd(m) {
  if (!REC.on || !REC.data || !m) return;
  if (!m._rid) m._rid = REC.mineNextId++;
  REC.data.events.push([r2(REC.t), 'ma', m._rid, Math.round(m.x), Math.round(m.y), m.type, m.owner ? m.owner.id : 0]);
}
function recMineRem(m) {
  if (!REC.on || !REC.data || !m || !m._rid) return;
  REC.data.events.push([r2(REC.t), 'mr', m._rid]);
}
function recMajor(kind, x, y, label) {
  if (!REC.on || !REC.data) return;
  REC.data.events.push([r2(REC.t), 'ev', kind, Math.round(x || 0), Math.round(y || 0), label || '']);
}

// ---------- 직렬화 · 델타+사전 압축(R2) · IndexedDB 저장소 ----------
function rpArrEq(a, b) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function rpEncodeCompact(data) {
  if (!data || data.v === 2) return data;
  const dict = [''], dMap = new Map([['', 0]]);
  const addS = s => {
    const k = s == null ? '' : String(s);
    let id = dMap.get(k);
    if (id === undefined) { id = dict.length; dict.push(k); dMap.set(k, id); }
    return id;
  };
  const initVehs = (data.initVehs || []).map(r => [addS(r[0]), r[1], r[2], r[3], r[4], r[5]]);
  const prevEnt = new Map();
  let prevZ = null;
  const frames = (data.frames || []).map((fr, idx) => {
    const cf = { t: fr.t };
    if (!rpArrEq(fr.z, prevZ)) { cf.z = fr.z; prevZ = fr.z; }
    if (fr.pl) cf.pl = fr.pl;
    if (fr.rz) cf.rz = fr.rz;
    if (fr.bty) cf.bty = fr.bty;
    if (fr.v && fr.v.length) cf.v = fr.v;
    if (fr.inv) {
      const inv = {};
      for (const eid in fr.inv) {
        const iv = fr.inv[eid];
        inv[eid] = [iv[0], iv[1], iv[2], iv[3], addS(iv[4]), iv[5]];
      }
      cf.inv = inv;
    }
    if (fr.fx) {
      const fx = Object.assign({}, fr.fx);
      if (fx.gr) fx.gr = fx.gr.map(g => [addS(g[0]), g[1], g[2], g[3], g[4], g[5]]);
      if (fx.st) fx.st = fx.st.map(s => { const ns = s.slice(); ns[0] = addS(s[0]); return ns; });
      cf.fx = fx;
    }
    const keyframe = idx % RP_KEY_N === 0;
    const ce = [];
    for (const row of (fr.e || [])) {
      const pr = prevEnt.get(row[0]);
      let sameMeta = false;
      if (pr && !keyframe) {
        sameMeta = true;
        for (let j = 10; j <= 25; j++) if (row[j] !== pr[j]) { sameMeta = false; break; }
      }
      if (sameMeta) {
        ce.push([row[0], row[1] - pr[1], row[2] - pr[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9]]);
      } else {
        const nr = row.slice();
        nr[10] = addS(row[10]); nr[13] = addS(row[13]); nr[16] = addS(row[16]); nr[23] = addS(row[23]); nr[25] = addS(row[25]);
        ce.push(nr);
      }
      prevEnt.set(row[0], row);
    }
    cf.e = ce;
    return cf;
  });
  const events = (data.events || []).map(ev => {
    const ne = ev.slice(), tp = ev[1];
    ne[1] = addS(tp);
    if (tp === 'f') ne[3] = addS(ev[3]);
    else if (tp === 'm') ne[3] = addS(ev[3]);
    else if (tp === 'k') ne[4] = addS(ev[4]);
    else if (tp === 'ma') ne[5] = addS(ev[5]);
    else if (tp === 'ev') { ne[2] = addS(ev[2]); ne[5] = addS(ev[5]); }
    return ne;
  });
  return {
    v: 2, ver: data.ver, at: data.at, dur: data.dur, meta: data.meta, roster: data.roster,
    initVehs, lootBase: data.lootBase, mineBase: data.mineBase, dict, frames, events,
  };
}
function rpDecodeCompact(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (obj.v !== 2) return obj;
  const dict = obj.dict || [''];
  const getS = i => typeof i === 'number' ? (dict[i] || '') : (i || '');
  const initVehs = (obj.initVehs || []).map(r => [getS(r[0]), r[1], r[2], r[3], r[4], r[5]]);
  const prevEnt = new Map();
  let prevZ = null;
  const frames = (obj.frames || []).map(cf => {
    const z = cf.z !== undefined ? (prevZ = cf.z) : prevZ;
    let inv;
    if (cf.inv) {
      inv = {};
      for (const eid in cf.inv) {
        const iv = cf.inv[eid];
        inv[eid] = [iv[0], iv[1], iv[2], iv[3], getS(iv[4]), iv[5]];
      }
    }
    let fx;
    if (cf.fx) {
      fx = Object.assign({}, cf.fx);
      if (fx.gr) fx.gr = fx.gr.map(g => [getS(g[0]), g[1], g[2], g[3], g[4], g[5]]);
      if (fx.st) fx.st = fx.st.map(s => { const ns = s.slice(); ns[0] = getS(s[0]); return ns; });
    }
    const e = [];
    for (const cRow of (cf.e || [])) {
      let row;
      if (cRow.length === 10) {
        const pr = prevEnt.get(cRow[0]);
        row = pr ? [cRow[0], pr[1] + cRow[1], pr[2] + cRow[2], cRow[3], cRow[4], cRow[5], cRow[6], cRow[7], cRow[8], cRow[9], ...pr.slice(10)]
          : [cRow[0], cRow[1], cRow[2], cRow[3], cRow[4], cRow[5], cRow[6], cRow[7], cRow[8], cRow[9], '', 0, 0, '', 0, 0, 'fists', 0, -1, -1, 0, 0, 0, '', 0, 'frag'];
      } else {
        row = cRow.slice();
        row[10] = getS(cRow[10]); row[13] = getS(cRow[13]); row[16] = getS(cRow[16]); row[23] = getS(cRow[23]); row[25] = getS(cRow[25]);
      }
      prevEnt.set(row[0], row);
      e.push(row);
    }
    const out = { t: cf.t, z, pl: cf.pl || 0, rz: cf.rz || 0, bty: cf.bty || 0, e, v: cf.v || [] };
    if (inv) out.inv = inv;
    if (fx) out.fx = fx;
    return out;
  });
  const events = (obj.events || []).map(ev => {
    const ne = ev.slice(), tp = getS(ev[1]);
    ne[1] = tp;
    if (tp === 'f') ne[3] = getS(ev[3]);
    else if (tp === 'm') ne[3] = getS(ev[3]);
    else if (tp === 'k') ne[4] = getS(ev[4]);
    else if (tp === 'ma') ne[5] = getS(ev[5]);
    else if (tp === 'ev') { ne[2] = getS(ev[2]); ne[5] = getS(ev[5]); }
    return ne;
  });
  return {
    v: 1, ver: obj.ver, at: obj.at, dur: obj.dur, meta: obj.meta, roster: obj.roster,
    initVehs, lootBase: obj.lootBase, mineBase: obj.mineBase, frames, events,
  };
}
function rpPackSync(data) { return 'J2:' + JSON.stringify(rpEncodeCompact(data)); }
function rpUnpackSync(str) {
  if (typeof str !== 'string') return str && typeof str === 'object' ? rpDecodeCompact(str) : null;
  const s = str.trim();
  if (s.startsWith('J2:')) return rpDecodeCompact(JSON.parse(s.slice(3)));
  if (s.startsWith('J1:')) return JSON.parse(s.slice(3));
  if (s.startsWith('{')) return rpDecodeCompact(JSON.parse(s));
  return null;
}

function u8ToB64(u8) {
  let bin = '';
  const ch = 0x8000;
  for (let i = 0; i < u8.length; i += ch) bin += String.fromCharCode.apply(null, u8.subarray(i, i + ch));
  return btoa(bin);
}
function b64ToU8(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

async function rpCompress(data) {
  const json = JSON.stringify(rpEncodeCompact(data));
  if (typeof CompressionStream === 'undefined' || typeof TextEncoder === 'undefined' || typeof btoa === 'undefined') return 'J2:' + json;
  try {
    const cs = new CompressionStream('deflate-raw');
    const w = cs.writable.getWriter();
    w.write(new TextEncoder().encode(json));
    w.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return 'Z2:' + u8ToB64(new Uint8Array(buf));
  } catch (e) {
    return 'J2:' + json;
  }
}

async function rpDecompress(str) {
  if (str && typeof str === 'object') return rpDecodeCompact(str);
  const s = String(str || '').trim();
  if (s.startsWith('J2:') || s.startsWith('J1:') || s.startsWith('{')) return rpUnpackSync(s);
  if (s.startsWith('Z2:') || s.startsWith('Z1:')) {
    if (typeof DecompressionStream === 'undefined' || typeof TextDecoder === 'undefined' || typeof atob === 'undefined') {
      throw new Error('DecompressionStream unavailable');
    }
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter();
    w.write(b64ToU8(s.slice(3)));
    w.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return rpDecodeCompact(JSON.parse(new TextDecoder().decode(buf)));
  }
  return null;
}

const RP_DB = {
  dbName: 'HTMLsurvivReplays',
  storeName: 'replays',
  supported() { return typeof indexedDB !== 'undefined'; },
  open() {
    return new Promise((res, rej) => {
      if (!this.supported()) { rej(new Error('no indexedDB')); return; }
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(this.storeName)) db.createObjectStore(this.storeName, { keyPath: 'id' });
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  },
  async save(data) {
    if (!data || !data.meta || !this.supported()) return null;
    const packed = await rpCompress(data);
    const id = 'rp_' + data.at + '_' + (data.meta.seed || 0);
    const M = data.meta;
    const rec = {
      id, at: data.at, dur: data.dur, code: M.code, special: M.special, muts: M.muts,
      name: M.playerName, rank: M.playerRank, total: M.totalPlayers, kills: M.playerKills,
      dmg: M.playerDmg, winner: M.winnerName, bytes: packed.length, payload: packed,
    };
    const db = await this.open();
    await new Promise((res, rej) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).put(rec);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    const list = await this.list();
    if (list.length > RP_MAX_SAVED) {
      const dropIds = list.slice(RP_MAX_SAVED).map(x => x.id);
      await new Promise((res, rej) => {
        const tx = db.transaction(this.storeName, 'readwrite');
        const st = tx.objectStore(this.storeName);
        for (const did of dropIds) st.delete(did);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    }
    return id;
  },
  async list() {
    if (!this.supported()) return [];
    const db = await this.open();
    return new Promise((res, rej) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).getAll();
      req.onsuccess = () => {
        const rows = (req.result || []).map(({ payload, ...meta }) => meta).sort((a, b) => b.at - a.at);
        res(rows);
      };
      req.onerror = () => rej(req.error);
    });
  },
  async load(id) {
    const db = await this.open();
    const rec = await new Promise((res, rej) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).get(id);
      req.onsuccess = () => res(req.result || null);
      req.onerror = () => rej(req.error);
    });
    if (!rec) return null;
    return rpDecompress(rec.payload);
  },
  memId(data) {
    return data && data.meta ? 'rp_' + data.at + '_' + (data.meta.seed || 0) : '';
  },
  async remove(id) {
    if (RP_MEM_LAST && (id === '__mem__' || this.memId(RP_MEM_LAST) === id)) {
      RP_MEM_LAST = null;
      RP_LAST_PACKED = null;
    }
    if (!this.supported() || id === '__mem__') return;
    const db = await this.open();
    await new Promise((res, rej) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).delete(id);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  },
  async clearAll() {
    RP_MEM_LAST = null;
    if (!this.supported()) return;
    const db = await this.open();
    await new Promise((res, rej) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).clear();
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  },
};

// ---------- HTML 내보내기 · 불러오기 · 단독 리플레이 감지 ----------
function buildReplayHtml(data, packed) {
  if (!PAGE_HTML) return null;
  const raw = packed || rpPackSync(data);
  const safe = raw.replace(/<\//g, '<\\/');
  const tag = '<scr' + 'ipt id="htmlsurviv-replay" type="application/json">' + safe + '</scr' + 'ipt>';
  const re = new RegExp('<scr' + 'ipt id="htmlsurviv-replay"[\\s\\S]*?<\\/scr' + 'ipt>', 'i');
  if (re.test(PAGE_HTML)) return PAGE_HTML.replace(re, () => tag);
  const idx = PAGE_HTML.lastIndexOf('</body>');
  if (idx >= 0) return PAGE_HTML.slice(0, idx) + tag + '\n' + PAGE_HTML.slice(idx);
  return PAGE_HTML + '\n' + tag;
}

function replayFileName(data) {
  const M = (data && data.meta) || {};
  const code = (M.code || 'match').replace(/[^0-9A-Za-z-]/g, '');
  const d = new Date(data && data.at ? data.at : Date.now());
  const pad = n => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `htmlsurviv-replay-${code}-${stamp}.html`;
}

async function exportReplayHtml(data) {
  const d = data || RP.data || RP_MEM_LAST;
  if (!d) { toast(Lg('내보낼 리플레이가 없습니다', 'No replay to export'), '#ff9f6b'); return; }
  if (!PAGE_HTML) { toast(Lg('이 환경에서는 내보낼 수 없습니다', 'Export is not available here'), '#ff9f6b'); return; }
  try {
    const packed = (d === RP_MEM_LAST && RP_LAST_PACKED) ? RP_LAST_PACKED : await rpCompress(d);
    if (d === RP_MEM_LAST) RP_LAST_PACKED = packed;
    const html = buildReplayHtml(d, packed);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = replayFileName(d);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    Sfx.play('ui');
    toast(Lg('리플레이 HTML을 저장했습니다', 'Replay HTML exported'), '#7dff8a');
  } catch (e) {
    toast(Lg('리플레이 내보내기 실패', 'Could not export replay'), '#ff9f6b');
  }
}

async function parseReplayText(text) {
  const s = String(text || '').trim();
  const re = new RegExp('<scr' + 'ipt\\s+id=["\']htmlsurviv-replay["\'][^>]*>([\\s\\S]*?)<\\/scr' + 'ipt>', 'i');
  const m = s.match(re);
  const payload = m ? m[1].replace(/<\\\//g, '</').trim() : s;
  const data = await rpDecompress(payload);
  if (!data || !data.v || !data.meta || !Array.isArray(data.frames)) throw new Error('invalid replay');
  return data;
}

async function importReplayFile(file) {
  if (!file) return false;
  try {
    const text = await file.text();
    const data = await parseReplayText(text);
    if (RP_DB.supported()) await RP_DB.save(data);
    else RP_MEM_LAST = data;
    if (typeof rpRefreshLibrary === 'function') await rpRefreshLibrary();
    toast(Lg('리플레이를 보관함에 추가했습니다', 'Replay added to library'), '#7dff8a');
    return true;
  } catch (e) {
    toast(Lg('올바른 리플레이 파일이 아닙니다', 'Invalid replay file'), '#ff6b6b');
    return false;
  }
}

async function importReplayFiles(files) {
  const list = files ? Array.from(files) : [];
  if (!list.length) return 0;
  if (list.length === 1) return (await importReplayFile(list[0])) ? 1 : 0;
  let added = 0;
  for (const f of list) {
    try {
      const text = await f.text();
      const data = await parseReplayText(text);
      if (RP_DB.supported()) await RP_DB.save(data);
      else RP_MEM_LAST = data;
      added++;
    } catch (e) { /* skip invalid */ }
  }
  if (typeof rpRefreshLibrary === 'function') await rpRefreshLibrary();
  if (added > 0) {
    Sfx.play('ui');
    toast(added === 1 ? Lg('리플레이를 보관함에 추가했습니다', 'Replay added to library') : Lg(`리플레이 ${added}개를 보관함에 추가했습니다`, `${added} replays added to library`), '#7dff8a');
  } else {
    toast(Lg('올바른 리플레이 파일이 아닙니다', 'Invalid replay file'), '#ff6b6b');
  }
  return added;
}

function rpUpdateTitle() {
  if (typeof document === 'undefined') return;
  if (RP.active && RP.data && RP.data.meta) {
    const M = RP.data.meta;
    document.title = Lg(
      `HTMLsurviv 리플레이 · #${M.playerRank} ${M.playerName} (${M.code || ''})`,
      `HTMLsurviv Replay · #${M.playerRank} ${M.playerName} (${M.code || ''})`
    );
  } else {
    document.title = 'HTMLsurviv';
  }
}

function rpDetectEmbedded() {
  const el = document.getElementById('htmlsurviv-replay');
  if (!el || !el.textContent || !el.textContent.trim()) return false;
  const raw = el.textContent.replace(/<\\\//g, '</').trim();
  try {
    const syncData = rpUnpackSync(raw);
    if (syncData && syncData.meta && Array.isArray(syncData.frames)) {
      startReplay(syncData, { standalone: true, fromResult: false });
      return true;
    }
  } catch (e) { /* fall through to async */ }
  return rpDecompress(raw).then(data => {
    if (!data || !data.meta || !Array.isArray(data.frames)) return false;
    startReplay(data, { standalone: true, fromResult: false });
    return true;
  }).catch(() => false);
}

// ---------- 재생 엔진 ----------
function rpMakeDummyEntity(row) {
  const [id, name, bot, outfit, skin] = row;
  const e = makeEntity(name, !!bot);
  e.id = id;
  e.outfit = outfit || e.outfit;
  e.skin = skin || e.skin;
  e.ai = null;
  e.alive = true;
  e.state = 'plane';
  e.prev = null;
  return e;
}

function rpCloneObsBase() {
  RP.obsMap = new Map();
  for (const o of world.obstacles) {
    RP.obsMap.set(o.id, {
      o,
      origHp: o.hp,
      origH: o.height,
      origBroken: !!o.broken,
      origOpen: !!o.open,
      origDestr: !!o.destructible,
      origBurnt: !!o.burnt,
      origColor: o.color,
    });
  }
  RP.lootBase = loots.map(L => ({ id: L.id, x: L.x, y: L.y, phase: L.phase || 0, item: recCloneItem(L.item) }));
  RP.mineBase = mines.map((m, i) => ({ id: m._rid || (i + 1), x: m.x, y: m.y, type: m.type, ownerId: m.owner ? m.owner.id : 0, rot: m.rot || 0, field: m.field }));
}

function rpPrecompute(data) {
  RP.obsEvents = [];
  RP.cacheEvents = [];
  RP.lootEvents = [];
  RP.mineEvents = [];
  RP.markers = [];
  RP.trailsMap = new Map();
  for (const r of data.roster) RP.trailsMap.set(r[0], []);
  const pid = data.meta.playerId;

  for (const ev of data.events) {
    const [t, k] = ev;
    if (k === 'o') RP.obsEvents.push(ev);
    else if (k === 'c') RP.cacheEvents.push(ev);
    else if (k === 'la' || k === 'lr') RP.lootEvents.push(ev);
    else if (k === 'ma' || k === 'mr') RP.mineEvents.push(ev);
    else if (k === 'k') {
      const fl = ev[8] || 0;
      const isMeK = !!(fl & 8), isMeV = !!(fl & 16);
      const killer = RP.eById.get(ev[2]), victim = RP.eById.get(ev[3]);
      const kn = killer ? killer.name : '', vn = victim ? victim.name : '';
      const kind = isMeV ? 'death' : isMeK ? 'mykill' : 'kill';
      const label = isMeV ? Lg('내 사망', 'Your death') : (kn ? `${kn} → ${vn}` : vn);
      RP.markers.push({ t, kind, label, x: ev[5], y: ev[6], victimId: ev[3], killerId: ev[2] });
    } else if (k === 'ev') {
      RP.markers.push({ t, kind: 'major', label: ev[5] || ev[2], x: ev[3], y: ev[4] });
    }
  }

  // 존 단계 전환 마커 + 1초 간격 이동 경로 샘플
  let prevPhase = -1, lastTrailT = -99;
  for (const fr of data.frames) {
    if (fr.z && fr.z[6] !== prevPhase) {
      if (prevPhase >= 0) RP.markers.push({ t: fr.t, kind: 'zone', label: Lg(`자기장 ${fr.z[6] + 1}단계`, `Zone Phase ${fr.z[6] + 1}`) });
      prevPhase = fr.z[6];
    }
    if (fr.t - lastTrailT >= 0.99) {
      lastTrailT = fr.t;
      for (const er of fr.e) {
        if (er[7] < 2) continue;   // 강하 이후만 경로 기록
        const arr = RP.trailsMap.get(er[0]);
        if (arr) arr.push([er[1], er[2], fr.t]);
      }
    }
  }
  // 플레이어가 킬/사망 없을 때도 기본 마커 정렬 유지
  RP.markers.sort((a, b) => a.t - b.t);
  RP._pid = pid;
}

function startReplay(data, opt) {
  RP.rosterSig = ''; RP.rosterAt = 0;
  opt = opt || {};
  resetState();
  RP.active = true;
  RP.standalone = !!opt.standalone;
  RP.fromResult = !!opt.fromResult;
  RP.data = data;
  RP.t = 0;
  RP.dur = Math.max(0.1, data.dur || (data.frames.length ? data.frames[data.frames.length - 1].t : 0.1));
  RP.paused = false;
  RP.speed = 1;
  RP.frameIdx = 0;
  RP.evIdx = 0;
  RP.camMode = 'follow';
  RP.zoomMul = 1;
  RP.xray = false;
  RP.hideHud = false;
  RP.rosterOpen = false;
  RP.menuOpen = false;
  RP.dynObs = [];
  RP.firePulse = new Map();
  RP.autoSwitchT = 0;
  RP.lastSeekCamT = -99;

  const M = data.meta;
  game.demo = false;
  game.autopilot = false;
  game.paused = false;
  game.finished = false;
  game.overlayShown = false;
  game.training = false;
  game.cheated = !!M.cheated;
  game.lootK = M.lootK || 0;
  game.match = { seed: M.seed, special: M.special || 'normal', muts: (M.muts || []).slice(), code: M.code || '' };
  game.lastCode = M.code || '';
  MUT = {};
  for (const id of game.match.muts) MUT[id] = true;

  buildIsland(M.seed, M.special || 'normal');
  genMinefields(M.seed);
  buildWorldAssets();
  rpCloneObsBase();

  // 참가자 및 초기 차량 구성
  entities = [];
  RP.eById = new Map();
  for (const row of data.roster) {
    const e = rpMakeDummyEntity(row);
    entities.push(e);
    RP.eById.set(e.id, e);
  }
  player = RP.eById.get(M.playerId) || entities[0] || makeEntity('Player', false);
  RP.followId = player.id;

  vehicles = (data.initVehs || []).map(row => {
    const v = makeVehicle(row[0], row[1], row[2], row[3]);
    v.hp = row[4]; v.fuel = row[5];
    return v;
  });

  initZone();
  rpPrecompute(data);

  for (const id of ['menu', 'setup', 'stats', 'result', 'pause', 'replays']) showScreen(id, false);
  if ($('spectateBar')) $('spectateBar').classList.remove('show');
  canvas.classList.remove('play');
  canvas.classList.add('cur');

  Sfx.init(); Sfx.stopLoops(); Sfx.setEnabled(true);
  const startT = opt.startAt != null ? clamp(opt.startAt, 0, RP.dur) : 0;
  rpSeek(startT, true);
  cam.x = player.x; cam.y = player.y;
  RP.freeX = player.x; RP.freeY = player.y;
  cam.scale = Math.min(W, H) / 1600;
  prebakeTiles(cam.x, cam.y, 1, 4);

  if (typeof rpShowHud === 'function') rpShowHud(true);
  if (typeof rpSyncUI === 'function') rpSyncUI();
  rpUpdateTitle();
  if (opt.killcam) toast(Lg('사망 직전 15초 재생 중 · SPACE 일시정지', 'Replaying last 15s before death · SPACE pause'), '#ffcf5c');
}

function rpExitTo(target) {
  RP.active = false;
  RP.data = null;
  RP.menuOpen = false;
  RP.rosterOpen = false;
  RP.dynObs = [];
  rpUpdateTitle();
  Sfx.stopLoops();
  canvas.classList.remove('cur');
  if (typeof rpShowHud === 'function') rpShowHud(false);
  if (target === 'result' && RP.fromResult && RP_MEM_LAST) {
    showScreen('result', true);
    return;
  }
  if (target === 'library') {
    showScreen('menu', true);
    startDemo();
    if (typeof openReplayLibrary === 'function') openReplayLibrary();
    return;
  }
  goHome();
}

function rpViewerEntity() {
  if (!RP.active) return null;
  if (RP.camMode === 'free') return null;
  const e = RP.eById.get(RP.followId);
  if (e) return e;
  return entities.find(x => x.alive) || player;
}

// ---------- 되감기 가능한 월드 상태 복원 (장애물·창문·수색·전리품·지뢰) ----------
function rpResetWorldToT(targetT) {
  // 1. 기본 장애물 복원
  for (const [, rec] of RP.obsMap) {
    const o = rec.o;
    if (o.dead) { o.dead = false; gridInsert(o); }
    o.hp = rec.origHp;
    o.height = rec.origH;
    o.broken = rec.origBroken;
    o.open = rec.origOpen;
    o.destructible = rec.origDestr;
    o.burnt = rec.origBurnt;
    o.color = rec.origColor;
    o.hitT = 0;
  }
  // 동적 장애물(에어드랍·바리케이드) 제거
  for (const o of RP.dynObs) if (!o.dead) removeObstacle(o);
  RP.dynObs = [];
  world.fallen = [];

  for (const ev of RP.obsEvents) {
    if (ev[0] > targetT) break;
    const rec = RP.obsMap.get(ev[2]);
    if (!rec) continue;
    const o = rec.o, kind = ev[3];
    if (kind === 0) { if (!o.dead) removeObstacle(o); }
    else if (kind === 1) { o.broken = true; o.open = true; o.destructible = false; o.height = WIN.sill; o.hp = 0; }
    else if (kind === 2) { world.fallen.push({ x: o.x, y: o.y, a: ev[4], len: o.height * 0.9, t: ev[0] }); }
    else if (kind === 3) { if (o.dead) { o.dead = false; gridInsert(o); } o.burnt = true; o.color = '#2b2b2b'; o.destructible = false; }
    else if (kind === 4) { o.broken = true; o.destructible = false; o.hp = 0; }   // 사일로·관제 콘솔 파괴
  }

  // 2. 건물 수색 지점 복원
  for (const c of world.caches) { c.opened = false; c.openT = 0; c.by = null; }
  for (const ev of RP.cacheEvents) {
    if (ev[0] > targetT) break;
    const c = world.caches[ev[2]];
    if (c) { c.opened = true; c.openT = ev[0]; }
  }

  // 3. 바닥 아이템 복원
  const lMap = new Map();
  for (const b of RP.lootBase) lMap.set(b.id, { id: b.id, x: b.x, y: b.y, vx: 0, vy: 0, item: recCloneItem(b.item), age: targetT, phase: b.phase, settle: false });
  for (const ev of RP.lootEvents) {
    if (ev[0] > targetT) break;
    if (ev[1] === 'la') lMap.set(ev[2], { id: ev[2], x: ev[3], y: ev[4], vx: 0, vy: 0, item: recCloneItem(ev[5]), age: targetT - ev[0], phase: (ev[2] * 1.7) % TAU, settle: false });
    else if (ev[1] === 'lr') lMap.delete(ev[2]);
  }
  loots = Array.from(lMap.values());

  // 4. 지뢰 복원
  const mMap = new Map();
  for (const b of RP.mineBase) mMap.set(b.id, { _rid: b.id, type: b.type, x: b.x, y: b.y, owner: RP.eById.get(b.ownerId) || null, armT: 0, trig: -1, known: new Set(), rot: b.rot, t: 0, field: b.field });
  for (const ev of RP.mineEvents) {
    if (ev[0] > targetT) break;
    if (ev[1] === 'ma') mMap.set(ev[2], { _rid: ev[2], type: ev[5], x: ev[3], y: ev[4], owner: RP.eById.get(ev[6]) || null, armT: Math.max(0, 1.5 - (targetT - ev[0])), trig: -1, known: new Set(), rot: (ev[2] * 2.1) % TAU, t: targetT - ev[0] });
    else if (ev[1] === 'mr') mMap.delete(ev[2]);
  }
  mines = Array.from(mMap.values());
  mineDirty();

  // 5. 최근 7초 킬피드 복원
  killFeed = [];
  const pid = RP.data.meta.playerId;
  for (const ev of RP.data.events) {
    if (ev[0] > targetT) break;
    if (ev[1] === 'k' && targetT - ev[0] <= 7) {
      const k = RP.eById.get(ev[2]), v = RP.eById.get(ev[3]), fl = ev[8] || 0;
      killFeed.unshift({
        k: k ? k.name : null, v: v ? v.name : '?', w: ev[4] || '',
        t: Math.max(0.1, 7 - (targetT - ev[0])),
        kp: !!(k && k.id === pid), vp: !!(v && v.id === pid),
        zone: !!(fl & 1), msl: !!(fl & 2), swap: !!(fl & 4),
      });
    }
  }
  if (killFeed.length > 6) killFeed.length = 6;
}

function rpSyncDynObs() {
  for (const o of RP.dynObs) if (!o.dead) removeObstacle(o);
  RP.dynObs = [];
  for (const d of drops) {
    if (d.landed && !d.opened) {
      const o = addObstacle({ type: 'airdrop', shape: 'rect', x: d.x - 32, y: d.y - 32, w: 64, h: 64 });
      RP.dynObs.push(o);
    }
  }
  for (const b of barricades) RP.dynObs.push(addObstacle(b));
}

// ---------- 시간 탐색 · 스냅샷 보간 ----------
function rpFindFrameIdx(T) {
  const frames = RP.data.frames;
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (frames[mid].t <= T) lo = mid; else hi = mid - 1;
  }
  return lo;
}

function rpFindEventIdx(T) {
  const evs = RP.data.events;
  let lo = 0, hi = evs.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (evs[mid][0] <= T) lo = mid + 1; else hi = mid;
  }
  return lo;
}

function rpApplyTime(T) {
  const frames = RP.data.frames;
  if (!frames.length) return;
  const idx = rpFindFrameIdx(T);
  RP.frameIdx = idx;
  const f0 = frames[idx], f1 = frames[Math.min(idx + 1, frames.length - 1)];
  const span = f1.t - f0.t;
  const a = span > 1e-4 ? clamp((T - f0.t) / span, 0, 1) : 0;

  // 존 보간
  if (f0.z) {
    const z0 = f0.z, z1 = f1.z || z0;
    zone.x = lerp(z0[0], z1[0], a); zone.y = lerp(z0[1], z1[1], a); zone.r = lerp(z0[2], z1[2], a);
    zone.nx = z0[3]; zone.ny = z0[4]; zone.nr = z0[5];
    zone.phase = z0[6]; zone.state = RP_ZS[z0[7]] || 'wait'; zone.t = Math.max(0, lerp(z0[8], z1[8], a));
  }
  // 수송기 보간
  if (f0.pl) {
    const p0 = f0.pl, p1 = f1.pl || p0;
    plane = {
      x: lerp(p0[0], p1[0], a), y: lerp(p0[1], p1[1], a),
      dx: p0[2], dy: p0[3], t: lerp(p0[4], p1[4], a),
      len: p0[5], tIn: p0[6], tOut: p0[7], x0: p0[8], y0: p0[9],
    };
  } else plane = null;
  // 폭격 구역
  if (f0.rz) redzone = { x: f0.rz[0], y: f0.rz[1], r: f0.rz[2], state: f0.rz[3] ? 'active' : 'warn', t: 1 };
  else redzone = null;
  game.bounty = f0.bty ? (RP.eById.get(f0.bty) || null) : null;

  // 차량 키프레임 + 델타 복원 + 보간
  const kBase = Math.floor(idx / RP_KEY_N) * RP_KEY_N;
  const vState = new Array(vehicles.length);
  for (let fi = kBase; fi <= idx; fi++) {
    for (const vr of frames[fi].v) vState[vr[0]] = vr;
  }
  const vNext = new Map();
  if (f1 !== f0) for (const vr of f1.v) vNext.set(vr[0], vr);
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i], r0 = vState[i];
    if (!r0) continue;
    const r1v = vNext.get(i);
    v.driver = null;
    v.dead = !!(r0[8] & 1);
    v.sunk = (r0[8] & 2) ? 0.5 : null;
    v.boostOn = !!(r0[8] & 4);
    v.beam = !!(r0[8] & 8);
    v.wetT = (r0[8] & 16) ? 3 : 0;
    v.over = (r0[8] & 32) ? 1 : 0;
    if (r1v && !(r1v[8] & 1)) {
      v.x = lerp(r0[1], r1v[1], a); v.y = lerp(r0[2], r1v[2], a); v.z = lerp(r0[3], r1v[3], a);
      v.angle = r0[4] + angDiff(r0[4], r1v[4]) * a;
      v.tur = r0[7] + angDiff(r0[7], r1v[7]) * a;
      v.hp = lerp(r0[5], r1v[5], a);
      v.fuel = lerp(r0[6], r1v[6], a);
      v.fwd = lerp(r0[9] || 0, r1v[9] || 0, a);
    } else {
      v.x = r0[1]; v.y = r0[2]; v.z = r0[3]; v.angle = r0[4]; v.tur = r0[7]; v.hp = r0[5]; v.fuel = r0[6]; v.fwd = r0[9] || 0;
    }
  }

  // 엔티티 인벤토리 키프레임
  const invFrame = frames[kBase] && frames[kBase].inv ? frames[kBase].inv : null;

  // 다음 프레임 엔티티 맵
  const nextMap = new Map();
  if (f1 !== f0) for (const er of f1.e) nextMap.set(er[0], er);
  for (const e of entities) e._seen = false;
  for (const t of world.towers) t.occupant = null;

  for (const er of f0.e) {
    const e = RP.eById.get(er[0]);
    if (!e) continue;
    e._seen = true;
    e.alive = true;
    const ne = nextMap.get(er[0]);
    const x0 = er[1], y0 = er[2];
    const ex = ne ? lerp(x0, ne[1], a) : x0;
    const ey = ne ? lerp(y0, ne[2], a) : y0;
    const dtPrev = Math.max(0.016, span || RP_REC_DT);
    e.vx = ne ? (ne[1] - x0) / dtPrev : 0;
    e.vy = ne ? (ne[2] - y0) / dtPrev : 0;
    e.speedNow = Math.hypot(e.vx, e.vy);
    e.x = ex; e.y = ey;
    e.z = ne ? lerp(er[3], ne[3], a) : er[3];
    e.angle = ne ? er[4] + angDiff(er[4], ne[4]) * a : er[4];
    e.hp = er[5]; e.boost = er[6];
    e.state = RP_ST[er[7]] || 'ground';
    e.air = ne ? lerp(er[8], ne[8], a) : er[8];
    e.slot = er[9];
    e.inv.guns[0] = er[10] ? { id: er[10], dual: !!er[11], mag: er[12], reloadT: 0, reloadMax: 1 } : null;
    e.inv.guns[1] = er[13] ? { id: er[13], dual: !!er[14], mag: er[15], reloadT: 0, reloadMax: 1 } : null;
    if (er[24] > 0 && e.slot < 2 && e.inv.guns[e.slot]) {
      e.inv.guns[e.slot].reloadMax = 1;
      e.inv.guns[e.slot].reloadT = clamp(1 - er[24], 0.01, 1);
    }
    e.inv.melee = er[16] || 'fists';
    const gp = er[17];
    e.inv.helmet = gp & 3; e.inv.vest = (gp >> 2) & 3; e.inv.pack = (gp >> 4) & 3; e.inv.scope = (gp >> 6) & 15 || 1; e.inv.nvg = (gp >> 10) & 1;
    const vIdx = er[18];
    e.vehicle = vIdx >= 0 && vehicles[vIdx] && !vehicles[vIdx].dead ? vehicles[vIdx] : null;
    if (e.vehicle) e.vehicle.driver = e;
    const elIdx = er[19];
    e.elev = elIdx >= 0 && world.towers[elIdx] ? world.towers[elIdx] : null;
    if (e.elev) e.elev.occupant = e;
    const fl = er[20];
    e.hop = (fl & 1) ? { t: 0.3, dur: 0.5, z: e.z } : null;
    e.inWater = !!(fl & 2);
    e.sprinting = !!(fl & 4);
    e.cloakT = (fl & 8) ? T + 1 : 0;
    e.blindT = (fl & 16) ? T + 1 : 0;
    e.cook = (fl & 32) ? { type: er[25] || 'frag', t: 0 } : null;
    e.hand = !!(fl & 64);
    e.spottedT = (fl & 128) ? T + 1 : 0;
    e.kills = er[21];
    e.dmg = er[22];
    if (er[23]) {
      const [ht, hk] = er[23].split(':');
      e.heal = { type: ht, t: +(hk || 0), total: 1 };
    } else e.heal = null;
    e.throwType = er[25] || 'frag';
    if (invFrame && invFrame[e.id]) {
      const iv = invFrame[e.id];
      AMMO_KEYS.forEach((k, i) => { e.inv.ammo[k] = iv[0][i] || 0; });
      HEAL_KEYS.forEach((k, i) => { e.inv[k] = iv[1][i] || 0; });
      THROW_KEYS.forEach((k, i) => { e.inv[k] = iv[2][i] || 0; });
      e.inv.scopes = iv[3] && iv[3].length ? iv[3].slice() : [1];
      e.inv.gadget = iv[4] ? { id: iv[4], n: iv[5] || 1 } : null;
    }
    e.building = e.state === 'ground' ? buildingAt(e.x, e.y) : null;
    e.bush = null; e.field = null;
    if (e.state === 'ground' && !e.elev) {
      for (const b of world.bushes) { if (dist2(e.x, e.y, b.x, b.y) < (b.r * 0.85) ** 2) { e.bush = b; break; } }
      if (!e.bush) for (const f of world.fields) if (e.x > f.x + 6 && e.x < f.x + f.w - 6 && e.y > f.y + 6 && e.y < f.y + f.h - 6) { e.field = f; break; }
    }
    if (e.speedNow > 20 && e.state === 'ground' && !e.vehicle) e.stepT = (e.stepT || 0) + (RP.paused ? 0 : 0.08);
  }
  for (const e of entities) if (!e._seen) { e.alive = false; e.vehicle = null; e.elev = null; e.heal = null; e.cook = null; }

  // 동적 이펙트 객체(수류탄·미사일·연막·보급·레이저 등) 재구성
  const fx = f0.fx || {}, fx1 = (f1 && f1.fx) || {};
  grenades = (fx.gr || []).map((g, i) => {
    const n = fx1.gr && fx1.gr[i] && fx1.gr[i][0] === g[0] ? fx1.gr[i] : null;
    return { type: g[0], x: n ? lerp(g[1], n[1], a) : g[1], y: n ? lerp(g[2], n[2], a) : g[2], z: n ? lerp(g[3], n[3], a) : g[3], rot: g[4], fuse: g[5], age: 1 };
  });
  missiles = (fx.ms || []).map((m, i) => {
    const n = fx1.ms && fx1.ms[i] ? fx1.ms[i] : null;
    return { x: n ? lerp(m[0], n[0], a) : m[0], y: n ? lerp(m[1], n[1], a) : m[1], z: n ? lerp(m[2], n[2], a) : m[2], a: m[3], lost: !!m[4], hp: m[5], hitT: 0 };
  });
  ballistics = (fx.bl || []).map((b, i) => {
    const n = fx1.bl && fx1.bl[i] ? fx1.bl[i] : null;
    return { x: n ? lerp(b[0], n[0], a) : b[0], y: n ? lerp(b[1], n[1], a) : b[1], z: n ? lerp(b[2], n[2], a) : b[2], tx: b[3], ty: b[4], va: b[5], t: 1, T: 1 + b[6], trail: [] };
  });
  orbs = (fx.ob || []).map((o, i) => {
    const n = fx1.ob && fx1.ob[i] ? fx1.ob[i] : null;
    return { x: n ? lerp(o[0], n[0], a) : o[0], y: n ? lerp(o[1], n[1], a) : o[1], high: !!o[2] };
  });
  smokes = (fx.sm || []).map(s => {
    const puffs = [];
    for (let k = 0; k < 14; k++) puffs.push({ a: k / 14 * TAU, d: 0.15 + ((k * 37) % 10) * 0.06, s: 0.6 + (k % 3) * 0.1, sp: (k % 2 ? 0.12 : -0.12), sh: 0.9 });
    return { x: s[0], y: s[1], r: s[2], maxR: 175, t: s[3], life: s[4], puffs };
  });
  drops = (fx.dr || []).map(d => ({ x: d[0], y: d[1], z: d[2], landed: !!d[3], opened: !!d[4], sway: d[5], special: !!d[6] }));
  planes = (fx.ps || []).map((p, i) => {
    const n = fx1.ps && fx1.ps[i] ? fx1.ps[i] : null;
    return { x: n ? lerp(p[0], n[0], a) : p[0], y: n ? lerp(p[1], n[1], a) : p[1], dx: p[2], dy: p[3] };
  });
  shocks = (fx.sh || []).map((s, i) => {
    const n = fx1.sh && fx1.sh[i] && fx1.sh[i][4] === s[4] ? fx1.sh[i] : null;
    return { x: s[0], y: s[1], r: n && s[3] >= 0 ? lerp(s[2], n[2], a) : s[2], t: s[3] + (n ? (n[3] - s[3]) * a : 0), ev: s[4], hit: new Set() };
  });
  meteors = (fx.mt || []).map(m => ({ x: m[0], y: m[1], r: m[2], t: Math.max(0.01, m[3] - a * RP_REC_DT), max: m[4], a: m[5], big: !!m[6], lava: !!m[7] }));
  balloons = (fx.ba || []).map((b, i) => {
    const n = fx1.ba && fx1.ba[i] ? fx1.ba[i] : null;
    return { x: n ? lerp(b[0], n[0], a) : b[0], y: n ? lerp(b[1], n[1], a) : b[1], z: b[2], hp: b[3], max: b[4], bob: T * 2, hitT: 0 };
  });
  laser = null; ulBeams = [];
  for (const L of (fx.ls || [])) {
    const obj = { x: L[0], y: L[1], r: L[2], warn: L[3], warnMax: L[4], t: L[5], manual: !!L[6], dead: !!L[7], fade: L[8] };
    if (obj.manual) ulBeams.push(obj); else laser = obj;
  }
  strikes = (fx.st || []).map(s => ({ mode: s[0], x: s[1], y: s[2], x0: s[3], y0: s[4], x1: s[5], y1: s[6], a: s[7], r: s[8], wid: s[9], t: s[10], jet: s[11] >= 0 ? { k: s[11] } : null, fired: !!s[12] }));
  barricades = (fx.bc || []).map(b => ({ type: 'barricade', shape: 'rect', x: b[0], y: b[1], w: b[2], h: b[3], hp: b[4], maxHp: b[5], height: 48, metal: true }));
  rpSyncDynObs();
}

function rpPlayEvent(ev, audioOn) {
  const [, k] = ev;
  switch (k) {
    case 'f': {
      const e = RP.eById.get(ev[2]), wid = ev[3], x = ev[4], y = ev[5], a = ev[6], hand = !!ev[7];
      const G = GUNS[wid]; if (!G) break;
      if (e) { e.flashT = G.silent ? 0.02 : 0.06; e.recoilT = 1; e.revealT = G.silent ? 0.35 : 1.6; }
      RP.firePulse.set(ev[2], RP.t);
      if (!G.missile) {
        const pel = G.pellets || 1, md = PR + G.len;
        const hs = (e && e.inv.guns[e.slot] && e.inv.guns[e.slot].dual) ? (hand ? 8 : -8) : 0;
        const hx = -Math.sin(a) * hs, hy = Math.cos(a) * hs;
        for (let i = 0; i < pel; i++) {
          const sa = a + (pel > 1 ? rand(-G.spread, G.spread) : 0);
          bullets.push({ x: x + hx, y: y + hy, vx: Math.cos(sa), vy: Math.sin(sa), spd: G.speed, dmg: G.dmg, owner: e, wid, range: G.range, trav: 0, md, color: AMMO[G.ammo].color, high: !!(e && e.elev), bounces: 0, rico: !!G.rico, toy: !!G.toy, rocket: !!G.rocket, pierce: !!G.pierce, stun: G.stun || 0, replayVisual: true });
        }
      }
      if (audioOn) Sfx.play(G.sound || 'pistol', x, y, 0.85, G.silent ? 700 : 2200);
      break;
    }
    case 'm': {
      const e = RP.eById.get(ev[2]);
      if (e) { const M = MELEE[ev[3]] || MELEE.fists; e.meleeT = M.swing; e.punchT = M.swing; e.punchSide = -(e.punchSide || 1); }
      if (audioOn) Sfx.play('melee', ev[4], ev[5], 0.8, 900);
      break;
    }
    case 'h': {
      const [, , x, y, dx, dy, kind] = ev;
      if (kind === 0) bloodFx(x, y, dx, dy, 4);
      else if (kind === 1) sparkFx(x, y, dx, dy, 4);
      else if (kind === 2) chipFx(x, y, dx, dy, 4, ['#a07a4f', '#80848a']);
      else if (kind === 3) toyFx(x, y, Math.atan2(dy, dx), 8);
      break;
    }
    case 'd': {
      const vt = rpViewerEntity();
      if (vt && (ev[3] === vt.id || ev[2] === vt.id)) {
        if (ev[3] === vt.id) { hud.hitmark = 0.2; dmgTexts.push({ target: RP.eById.get(ev[2]) || null, x: ev[4], y: ev[5] - PR - 8, v: ev[6], age: 0 }); }
        if (ev[2] === vt.id) { hud.dmgFlash = Math.min(0.8, hud.dmgFlash + 0.2 + ev[6] / 90); hud.indicators.push({ x: ev[4], y: ev[5], t: 1.2 }); }
      }
      break;
    }
    case 'x': {
      explosionFx(ev[2], ev[3], ev[4], !!ev[5]);
      if (dist(ev[2], ev[3], cam.x, cam.y) < 1600) shake(clamp(14 - dist(ev[2], ev[3], cam.x, cam.y) / 80, 0, 12));
      if (audioOn) Sfx.play(ev[5] ? 'bomb' : 'explosion', ev[2], ev[3], 1.1, 3200);
      break;
    }
    case 'k': {
      const killer = RP.eById.get(ev[2]), victim = RP.eById.get(ev[3]), fl = ev[8] || 0;
      const pid = RP.data.meta.playerId;
      killFeed.unshift({ k: killer ? killer.name : null, v: victim ? victim.name : '?', w: ev[4] || '', t: 7, kp: !!(killer && killer.id === pid), vp: !!(victim && victim.id === pid), zone: !!(fl & 1), msl: !!(fl & 2), swap: !!(fl & 4) });
      if (killFeed.length > 6) killFeed.length = 6;
      bloodFx(ev[5], ev[6], 0, 0, 14);
      addDecal('blood', ev[5], ev[6], 30);
      const vt = rpViewerEntity();
      if (vt && killer && killer.id === vt.id) hud.killmark = 0.35;
      if (audioOn && killer && vt && killer.id === vt.id) Sfx.play('kill');
      break;
    }
    case 'o': {
      const rec = RP.obsMap.get(ev[2]);
      if (!rec) break;
      const o = rec.o, kind = ev[3];
      if (kind === 0 && !o.dead) {
        removeObstacle(o);
        const cx = o.shape === 'rect' ? o.x + o.w / 2 : o.x, cy = o.shape === 'rect' ? o.y + o.h / 2 : o.y;
        chipFx(cx, cy, 1, 0, 6, ['#9a8364', '#6b5a46']);
        if (audioOn) Sfx.play('crate', cx, cy, 0.8, 1200);
      } else if (kind === 1 && !o.broken) {
        o.broken = true; o.open = true; o.destructible = false; o.height = WIN.sill; o.hp = 0;
        const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
        chipFx(cx, cy, 0, 1, 6, ['#cfe9f5', '#ffffff']);
        if (audioOn) Sfx.play('glass', cx, cy, 0.9, 1200);
      } else if (kind === 2) {
        world.fallen.push({ x: o.x, y: o.y, a: ev[4], len: o.height * 0.9, t: RP.t });
        if (audioOn) Sfx.play('pole', o.x, o.y, 0.9, 1300);
      } else if (kind === 3) {
        if (o.dead) { o.dead = false; gridInsert(o); }
        o.burnt = true; o.color = '#2b2b2b'; o.destructible = false;
      } else if (kind === 4 && !o.broken) {
        o.broken = true; o.destructible = false; o.hp = 0;
        if (audioOn) Sfx.play('breakMetal', o.x + o.w / 2, o.y + o.h / 2, 1.1, 1500);
      }
      break;
    }
    case 'c': {
      const c = world.caches[ev[2]];
      if (c && !c.opened) { c.opened = true; c.openT = RP.t; if (audioOn) Sfx.play('cacheOpen', c.x, c.y, 0.8, 900); }
      break;
    }
    case 'r': {
      const [, , x, y, vx, vy, vz, a, spin, eid] = ev;
      const e = RP.eById.get(eid);
      const rg = { x, y, z: 0, vx, vy, vz, a, spin, limb: 0, t: 0, life: RAG.life, rest: false, outfit: e ? e.outfit : '#7a8a6a', skin: e ? e.skin : '#eabf91', helmet: e ? e.inv.helmet : 0, vest: e ? e.inv.vest : 0 };
      ragdolls.push(rg);
      if (e) e.rag = rg;
      if (ragdolls.length > RAG.max) ragdolls.shift();
      break;
    }
    case 'la': {
      if (!loots.some(L => L.id === ev[2])) loots.push({ id: ev[2], x: ev[3], y: ev[4], vx: 0, vy: 0, item: recCloneItem(ev[5]), age: 0, phase: (ev[2] * 1.7) % TAU, settle: false });
      break;
    }
    case 'lr': {
      const i = loots.findIndex(L => L.id === ev[2]);
      if (i >= 0) loots.splice(i, 1);
      break;
    }
    case 'ma': {
      if (!mines.some(m => m._rid === ev[2])) {
        mines.push({ _rid: ev[2], type: ev[5], x: ev[3], y: ev[4], owner: RP.eById.get(ev[6]) || null, armT: 1.5, trig: -1, known: new Set(), rot: (ev[2] * 2.1) % TAU, t: 0 });
        mineDirty();
      }
      break;
    }
    case 'mr': {
      const i = mines.findIndex(m => m._rid === ev[2]);
      if (i >= 0) { mines.splice(i, 1); mineDirty(); }
      break;
    }
    case 'ev': {
      if (ev[5]) announce(ev[5], '#ffcf5c', 3);
      break;
    }
    case 'fz': {
      spawnFireZone(ev[2], ev[3], null, true);
      if (audioOn) Sfx.play('molotov', ev[2], ev[3], 0.9, 1400);
      break;
    }
    case 'c4a': {
      if (!c4s.some(c => c._rid === ev[2])) {
        const v = ev[6] >= 0 ? vehicles[ev[6]] : null;
        c4s.push({ id: ev[2], _rid: ev[2], x: ev[3], y: ev[4], z: ev[5] || 0, owner: RP.eById.get(ev[9]) || null, veh: v || null, lx: ev[7] || 0, ly: ev[8] || 0, la: 0, armT: 0, trig: -1, hp: 15, t: 0 });
      }
      if (audioOn) Sfx.play('c4Stick', ev[3], ev[4], 0.8, 700);
      break;
    }
    case 'c4r': {
      const idx = c4s.findIndex(c => c._rid === ev[2]);
      if (idx >= 0) c4s.splice(idx, 1);
      break;
    }
    case 'gr': {
      sparkFx(ev[5], ev[6], ev[3] - ev[5], ev[4] - ev[6], 5, '#cfe7ff');
      if (audioOn) Sfx.play('grappleFire', ev[3], ev[4], 0.85, 900);
      break;
    }
    case 'rl': {
      particles.push({ kind: 'railbeam', x: ev[2], y: ev[3], x2: ev[4], y2: ev[5], z: ev[6] || 0, life: 0.24, t: 0, layer: 2 });
      break;
    }
    case 'pr': {
      sparkFx(ev[2], ev[3], Math.cos(ev[4]), Math.sin(ev[4]), 7, '#d8f6ff');
      if (audioOn) Sfx.play('parry', ev[2], ev[3], 0.9, 1000);
      break;
    }
  }
}

function rpSeek(targetT, silent) {
  if (!RP.active || !RP.data) return;
  const prevT = RP.t;
  RP.t = clamp(targetT, 0, RP.dur);
  game.time = RP.t;
  bullets = []; particles = []; ragdolls = []; dmgTexts = []; wakes = []; wetTracks = []; decals = []; shells = []; pings = [];
  fireZones = []; c4s = [];
  hud.banners = []; hud.indicators = []; hud.hitmark = 0; hud.killmark = 0; hud.dmgFlash = 0;
  rpResetWorldToT(RP.t);
  rpApplyTime(RP.t);
  RP.evIdx = rpFindEventIdx(RP.t);
  RP.firePulse.clear();
  if (Math.abs(RP.t - prevT) > 1.5 || silent) {
    const vt = rpViewerEntity();
    if (vt) { cam.x = vt.x; cam.y = vt.y; }
    RP.lastSeekCamT = RP.t;
  }
  if (!silent && typeof rpSyncUI === 'function') rpSyncUI();
}

function rpAutoDirector(dtReal) {
  RP.autoSwitchT -= dtReal;
  const cur = RP.eById.get(RP.followId);
  if (cur && cur.alive && RP.autoSwitchT > 0) return;
  RP.autoSwitchT = cur && !cur.alive ? 0 : 7;
  // 최근 사격 중이거나 교전 중인 생존자 우선
  let best = null, bestScore = -1;
  for (const e of entities) {
    if (!e.alive) continue;
    let sc = e.kills * 3 + (e.state === 'ground' ? 5 : 1);
    const fp = RP.firePulse.get(e.id);
    if (fp != null && RP.t - fp < 1.2) sc += 30;
    if (e.id === RP.data.meta.playerId) sc += 4;
    if (sc > bestScore) { bestScore = sc; best = e; }
  }
  if (best && best.id !== RP.followId) {
    RP.followId = best.id;
    if (typeof rpSyncUI === 'function') rpSyncUI();
  }
}

function rpTick(dtReal) {
  if (!RP.active || !RP.data) return;
  game.time = RP.t;
  // 자유 카메라 WASD 이동 (일시정지 중에도 동작)
  if (RP.camMode === 'free' && !RP.menuOpen) {
    const mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (mx || my) {
      const l = Math.hypot(mx, my), sp = (keys.ShiftLeft || keys.ShiftRight ? 1600 : 850) / Math.max(0.25, RP.zoomMul);
      RP.freeX = clamp(RP.freeX + (mx / l) * sp * dtReal, 0, WORLD);
      RP.freeY = clamp(RP.freeY + (my / l) * sp * dtReal, 0, WORLD);
    }
  }
  if (RP.paused) {
    updateHud(dtReal);
    return;
  }
  const dtSim = dtReal * RP.speed;
  RP.t = Math.min(RP.dur, RP.t + dtSim);
  game.time = RP.t;
  rpApplyTime(RP.t);

  const evs = RP.data.events;
  const audioOn = RP.speed <= 2.5 && !settings.muted;
  let firedCount = 0;
  while (RP.evIdx < evs.length && evs[RP.evIdx][0] <= RP.t) {
    rpPlayEvent(evs[RP.evIdx], audioOn && firedCount < 16);
    if (evs[RP.evIdx][1] === 'f' || evs[RP.evIdx][1] === 'x') firedCount++;
    RP.evIdx++;
  }

  // 시각 전용 투사체·파티클·래그돌·화염 지대 갱신
  const stepDt = Math.min(0.05, dtSim);
  updateBullets(stepDt);
  updateParticles(stepDt);
  updateRagdolls(stepDt);
  updateFireZones(stepDt);
  updateC4s(stepDt);
  updateHud(dtReal);
  for (const e of entities) {
    if (e.flashT > 0) e.flashT = Math.max(0, e.flashT - dtSim);
    if (e.recoilT > 0) e.recoilT = Math.max(0, e.recoilT - dtSim * 8);
    if (e.meleeT > 0) e.meleeT = Math.max(-1, e.meleeT - dtSim);
    if (e.punchT > 0) e.punchT = Math.max(0, e.punchT - dtSim);
  }
  if (RP.camMode === 'auto') rpAutoDirector(dtReal);

  if (RP.t >= RP.dur) {
    RP.paused = true;
    if (typeof rpSyncUI === 'function') rpSyncUI();
  } else if (typeof rpSyncTimeUI === 'function') {
    rpSyncTimeUI();
  }
}

// ---------- 조작 헬퍼 ----------
function rpTogglePlay() {
  if (!RP.active) return;
  if (RP.t >= RP.dur - 0.01 && RP.paused) rpSeek(0);
  RP.paused = !RP.paused;
  if (typeof rpSyncUI === 'function') rpSyncUI();
}

function rpSetSpeed(sp) {
  RP.speed = sp;
  if (typeof rpSyncUI === 'function') rpSyncUI();
}
function rpStepSpeed(dir) {
  if (!RP.active) return RP.speed;
  let idx = RP_SPEEDS.indexOf(RP.speed);
  if (idx < 0) {
    idx = 2;
    for (let i = 0; i < RP_SPEEDS.length; i++) if (Math.abs(RP_SPEEDS[i] - RP.speed) < Math.abs(RP_SPEEDS[idx] - RP.speed)) idx = i;
  }
  const nextIdx = clamp(idx + (dir > 0 ? 1 : -1), 0, RP_SPEEDS.length - 1);
  if (nextIdx === idx) return RP.speed;
  const next = RP_SPEEDS[nextIdx];
  rpSetSpeed(next);
  toast(Lg('배속 ', 'Speed ') + next + '×', '#ffcf5c');
  return next;
}

function rpSetCamMode(mode) {
  if (mode === 'free' && RP.camMode !== 'free') {
    const vt = rpViewerEntity();
    RP.freeX = vt ? vt.x : cam.x;
    RP.freeY = vt ? vt.y : cam.y;
  }
  RP.camMode = mode;
  if (typeof rpSyncUI === 'function') rpSyncUI();
}

function rpFollowEntity(id) {
  const e = RP.eById.get(id);
  if (!e) return;
  RP.followId = e.id;
  RP.camMode = 'follow';
  if (!e.alive) {
    // 탈락한 참가자 선택 시 사망 3.5초 전 시점으로 이동해 줄지 확인
    const km = RP.markers.find(m => (m.kind === 'kill' || m.kind === 'death') && m.victimId === e.id);
    if (km && RP.t > km.t) rpSeek(Math.max(0, km.t - 3.5));
  }
  if (typeof rpSyncUI === 'function') rpSyncUI();
}

function rpFollowStep(dir) {
  const alive = entities.filter(e => e.alive);
  const list = alive.length ? alive : entities;
  if (!list.length) return;
  const idx = list.findIndex(e => e.id === RP.followId);
  const next = list[(idx < 0 ? 0 : (idx + dir + list.length) % list.length)];
  RP.followId = next.id;
  RP.camMode = 'follow';
  if (typeof rpSyncUI === 'function') rpSyncUI();
}

function rpJumpEvent(dir) {
  const list = RP.markers.filter(m => m.kind === 'kill' || m.kind === 'mykill' || m.kind === 'death' || m.kind === 'major');
  if (!list.length) return;
  if (dir > 0) {
    const nxt = list.find(m => m.t > RP.t + 0.35);
    if (nxt) rpSeek(Math.max(0, nxt.t - 1.5));
  } else {
    let prv = null;
    for (const m of list) if (m.t < RP.t - 2.2) prv = m;
    if (prv) rpSeek(Math.max(0, prv.t - 1.5));
    else rpSeek(0);
  }
}

function rpJumpToKind(kind) {
  if (kind === 'end') {
    rpSeek(Math.max(0, RP.dur - 20));
    return;
  }
  if (kind === 'death') {
    const m = RP.markers.find(x => x.kind === 'death');
    if (m) { RP.followId = RP.data.meta.playerId; if (RP.camMode === 'free') RP.camMode = 'follow'; rpSeek(Math.max(0, m.t - 4)); }
    return;
  }
  if (kind === 'mykill') {
    const list = RP.markers.filter(x => x.kind === 'mykill');
    if (!list.length) { toast(Lg('기록된 킬이 없습니다', 'No player kills recorded'), '#8a93a2'); return; }
    const nxt = list.find(x => x.t > RP.t + 0.4) || list[0];
    RP.followId = RP.data.meta.playerId;
    if (RP.camMode === 'free') RP.camMode = 'follow';
    rpSeek(Math.max(0, nxt.t - 2.5));
  }
}

function rpToggleXray() {
  RP.xray = !RP.xray;
  if (typeof rpSyncUI === 'function') rpSyncUI();
}

function rpToggleHideHud() {
  RP.hideHud = !RP.hideHud;
  if (typeof rpSyncUI === 'function') rpSyncUI();
}

function rpToggleRoster() {
  RP.rosterOpen = !RP.rosterOpen;
  if (typeof rpSyncUI === 'function') rpSyncUI();
}
