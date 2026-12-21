// ---------- v6.3 감자 모드 뮤테이터 (surviv.io의 potato mode를 참고) ----------
// 1) 총으로 적을 쓰러뜨리면 그 총이 무작위 총으로 바뀜 (탄창 가득 + 그 탄약 조금)
// 2) 섬 곳곳의 감자를 부수면 손에 든 총이 무작위로 바뀜 (총이 없으면 빈칸에 새 총)
const POTATO_N = 150;
function potatoPool(not) { return GUN_KEYS.filter(k => k !== not && !GUNS[k].missile && !GUNS[k].toy); }
function potatoMeleePool(not) { return Object.keys(MELEE).filter(k => k !== 'fists' && k !== not); }
function makePotato(x, y) { return { type: 'potato', shape: 'circle', x, y, r: 17, hp: 24, maxHp: 24, destructible: true, height: 22, rot: rand(0, TAU), sq: rand(0.8, 0.95) }; }
// 섬 생성 뒤에 따로 깜 (뮤테이터를 바꿔도 지형은 같게)
function genPotatoes() {
  for (let i = 0, n = 0; i < 6000 && n < POTATO_N; i++) {
    const x = rand(300, WORLD - 300), y = rand(300, WORLD - 300);
    if (!onMainland(x, y) || coastDist(x, y) < 80 || inWater(x, y) || buildingAt(x, y) || !circleFree(x, y, 20, 26, { allowRoad: true })) continue;
    const p = makePotato(x, y);
    if (chance(0.12)) p.boom = true;
    addObstacle(p); n++;
  }
}
// 슬롯 s의 총을 무작위 총으로 바꿈
function potatoReroll(e, s, why) {
  const old = e.inv.guns[s], id = pick(potatoPool(old ? old.id : null)), G = GUNS[id];
  e.inv.guns[s] = { id, mag: G.mag, reloadT: 0 };
  e.inv.ammo[G.ammo] = Math.min(capOf(e, G.ammo), (e.inv.ammo[G.ammo] || 0) + Math.ceil(G.mag * (G.shell ? 1 : 0.6)));
  if (e.slot === s) { e.deployT = 0.25; e.burstLeft = 0; e.lock = null; }
  for (let i = 0; i < 10; i++) spawnP({ kind: 'chip', x: e.x, y: e.y, vx: rand(-160, 160), vy: rand(-160, 160), z: 10, vz: rand(120, 260), drag: 2, life: rand(0.6, 1), size: rand(3, 5), rot: rand(0, TAU), vr: rand(-10, 10), color: pick(['#c99a5b', '#b0814a', '#e3c48c']), layer: 1 });
  Sfx.play('potato', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
  if (e === player && !game.demo) toast(Lg(`감자! ${why} → ${G.name}`, `Potato! ${why} → ${G.name}`));
}
function potatoRerollMelee(e, why) {
  const id = pick(potatoMeleePool(e.inv.melee)), M = MELEE[id];
  if (!M) return;
  e.inv.melee = id;
  if (e.slot === 2) { e.deployT = 0.2; e.meleeT = -1; }
  for (let i = 0; i < 10; i++) spawnP({ kind: 'chip', x: e.x, y: e.y, vx: rand(-160, 160), vy: rand(-160, 160), z: 10, vz: rand(120, 260), drag: 2, life: rand(0.6, 1), size: rand(3, 5), rot: rand(0, TAU), vr: rand(-10, 10), color: pick(['#c99a5b', '#b0814a', '#e3c48c']), layer: 1 });
  Sfx.play('potato', isPlayerView(e) ? null : e.x, isPlayerView(e) ? null : e.y, 1, 900);
  if (e === player && !game.demo) toast(Lg(`감자! ${why} → ${M.name}`, `Potato! ${why} → ${M.name}`));
}
function potatoOnKill(killer, gunId) {
  if (!MUT.potato || !killer || !killer.alive || !gunId) return;
  const s = killer.inv.guns.findIndex(g => g && g.id === gunId);
  if (s >= 0) potatoReroll(killer, s, Lg('처치', 'Kill'));
}
function potatoBroken(o, src) {
  for (let i = 0; i < 12; i++) spawnP({ kind: 'chip', x: o.x, y: o.y, vx: rand(-200, 200), vy: rand(-200, 200), z: 8, vz: rand(100, 240), drag: 2, life: rand(0.6, 1.1), size: rand(3, 6), rot: rand(0, TAU), vr: rand(-10, 10), color: pick(['#c99a5b', '#a8743d', '#f0dfb0']), layer: 0 });
  Sfx.play('potato', o.x, o.y, 1, 1000);
  if (o.boom) {
    explode(o.x, o.y, 105, 22, null, Lg('폭발 감자', 'Boom Potato'), { small: true });
    return;
  }
  if (!src || !src.alive || !src.inv) return;
  if (o.lastHitKind === 'melee') {
    potatoRerollMelee(src, Lg('감자(근접)', 'Potato Melee'));
    return;
  }
  const s = src.slot < 2 && src.inv.guns[src.slot] ? src.slot : src.inv.guns.findIndex(g => !g);
  if (s >= 0) potatoReroll(src, s, Lg('감자', 'Potato'));
}
function drawPotato(o) {
  const T = P3.T, Hh = o.height;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(o.x + 4, o.y + 5, o.r, o.r * o.sq, o.rot, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(o.x, o.y - Hh * 0.6 * T); ctx.rotate(o.rot);
  ctx.fillStyle = '#a8743d'; ctx.beginPath(); ctx.ellipse(0, 1.5, o.r, o.r * o.sq, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c99a5b'; ctx.beginPath(); ctx.ellipse(-1, 0, o.r - 1.5, o.r * o.sq - 2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a5d2e'; for (const [x, y] of [[-6, -3], [5, 2], [-1, 6], [8, -5]]) { circle(ctx, x, y, 1.6); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.beginPath(); ctx.ellipse(-5, -5, 5, 2.5, -0.5, 0, TAU); ctx.fill();
  if (o.hp < o.maxHp) { ctx.strokeStyle = 'rgba(60,35,15,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(1, 0); ctx.lineTo(-2, 6); ctx.stroke(); }
  ctx.restore();
}
// 봇: 싸울 상대가 없을 때 가까운 감자를 부숴 총을 바꿔 봄 (지금 총이 별로일수록 자주)
function aiPotato(e) {
  const ai = e.ai;
  if (!MUT.potato || ai.target || e.heal || !canAct(e) || game.time < (ai.potT || 0)) return false;
  ai.potT = game.time + rand(2, 4);
  const g = curGun(e), worse = !g || gunScore(e, g.id) < 30;
  if (!worse && !chance(0.35)) return false;
  let best = null, bd = 420;
  for (const o of queryRect(e.x - 420, e.y - 420, e.x + 420, e.y + 420)) {
    if (o.type !== 'potato' || o.dead) continue;
    const d = dist(e.x, e.y, o.x, o.y); if (d < bd && !raycast(e.x, e.y, o.x, o.y, q => q !== o)) { bd = d; best = o; }
  }
  if (!best) return false;
  if (e.slot > 1 && (e.inv.guns[0] || e.inv.guns[1])) equip(e, e.inv.guns[0] ? 0 : 1);
  e.angle = Math.atan2(best.y - e.y, best.x - e.x);
  for (let k = 0; k < 3; k++) { e.fireCd = 0; if (!fireWeapon(e)) break; }
  ai.potT = game.time + 0.6;
  return true;
}
