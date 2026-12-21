const { makeHarness } = require('./harness');
const H = makeHarness();
H.run(`
var __check = function(label){
  const bad = [];
  for (const e of entities) {
    if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.hp) || !Number.isFinite(e.angle)) bad.push(label+': NaN entity '+e.name+' '+e.x+','+e.y+','+e.hp+','+e.angle);
    if (e.hp < -0.001 || e.hp > 100.001) bad.push(label+': hp out of range '+e.name+' '+e.hp);
    for (const k of AMMO_KEYS) { if (e.inv.ammo[k] < 0 || e.inv.ammo[k] > capOf(e,k)) bad.push(label+': ammo bad '+e.name+' '+k+' '+e.inv.ammo[k]); }
    for (const k of [...THROW_KEYS,'bandage','medkit','soda','pills']) if (e.inv[k] < 0 || e.inv[k] > capOf(e,k)) bad.push(label+': inv bad '+e.name+' '+k+' '+e.inv[k]);
    for (const g of e.inv.guns) if (g && (g.mag < 0 || g.mag > gunMag(g) || (g.dual && !canDual(g.id)))) bad.push(label+': mag bad '+e.name+' '+g.id+' '+g.mag);
    if (e.alive && e.state==='ground' && !e.vehicle && !e.elev && !e.hop && !e.grapple) {   // 그래플로 나는 중에는 장애물 위를 지나감
      for (const o of queryRect(e.x-PR, e.y-PR, e.x+PR, e.y+PR)) {
        if (o.dead) continue;
        let d;
        if (o.shape==='circle') d = dist(e.x,e.y,o.x,o.y) - o.r;
        else d = dist(e.x,e.y,clamp(e.x,o.x,o.x+o.w),clamp(e.y,o.y,o.y+o.h));
        if (d < PR - 3) bad.push(label+': entity inside obstacle '+e.name+' '+o.type+' pen='+(PR-d).toFixed(1));
      }
    }
    if (e.slot<0||e.slot>3) bad.push(label+': bad slot '+e.slot);
    if (e.slot<2 && !e.inv.guns[e.slot]) bad.push(label+': slot points to empty gun '+e.name+' slot '+e.slot);
  }
  for (const L of loots) if (!Number.isFinite(L.x)||!Number.isFinite(L.y)) bad.push(label+': NaN loot');
  for (const v of vehicles) if (!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.angle)) bad.push(label+': NaN vehicle');
  if (!Number.isFinite(zone.r) || zone.r < 0) bad.push(label+': zone bad '+zone.r);
  return bad;
};
`);
const games = +process.argv[2] || 6;
const results = [];
for (let gi = 0; gi < games; gi++) {
  const diff = ['easy','normal','hard'][gi % 3];
  H.run(`settings.difficulty='${diff}'; settings.bots=${[24, 38, 12][gi%3]}; settings.lang = ${gi % 2 ? "'en'" : "'ko'"}; applyLangData(); settings.terrain = ['normal','twin','archi','lake','volcano'][${gi} % 5]; settings.mode = 'custom'; settings.mut = shuffle(MUT_IDS.slice()).slice(0, ${gi % 4}); if (${gi} % 2) settings.mut.push('night'); if (${gi} === 5) settings.mut = MUT_IDS.slice(); if (${gi} % 3 === 1) settings.mut = [...new Set([...settings.mut, 'potato'])]; if (${gi} === 1 || ${gi} === 2) settings.mut = [...new Set([...settings.mut, 'minefield', 'shock'])]; startGame(); `); H.timers.splice(0).forEach(f=>f()); H.run(`game.autopilot = true; player.ai = makeAI(); aiPlanJump(player); game.view3d = ${gi % 2 === 0}; window.__hops = 0; window.__silo = 0; if (!window.__sw) { window.__sw = 1; const _sl = siloLaunch; siloLaunch = function () { window.__silo++; return _sl.apply(null, arguments); }; } if (!window.__hw) { window.__hw = 1; const _sh = startHop; startHop = e => { const r = _sh(e); if (r) window.__hops++; return r; }; }`);
  let t = 0, issues = [], frames = 0, maxLoots = 0, maxParticles = 0;
  const dt = 1/30;
  const stuck = {}, tacT = {};
  while (t < 1100) {
    H.run(`update(${dt}); updateMisc(${dt}, ${dt}); flowUpdate(${dt}); updateHud(${dt});`);
    if (frames % 7 === 0) H.run(`render(${dt}); drawHUD(); game.fullmap = (Math.random()<0.05); if (game.fullmap) drawHUD(); game.fullmap=false;`);
    if (frames % 30 === 0) {
      const bad = H.run(`__check('t=${t.toFixed(0)}')`);
      if (bad.length) { issues.push(...bad.slice(0, 5)); if (issues.length > 30) break; }
      const info = H.run(`({n: loots.length, p: particles.length, fin: game.finished, alive: countAlive()})`);
      const tac = H.run(`(() => { const c = {}; const add = k => c[k] = (c[k] || 0) + 1; for (const e of entities) { if (!e.alive || !e.ai) continue; const ai = e.ai; if (ai.stance) add(ai.stance); if (['stalk','hold','emote'].includes(ai.mode)) add(ai.mode); if (e.emote) add('emo:' + e.emote.k); if (ai.flee) add('flee'); if (e.vehicle && ai.ramYes && game.time < ai.ramUntil && ai.ramFor && ai.ramFor.alive) add('ram'); if (ai.ambush) add('ambush'); if (ai.flank && !ai.flank.done) add('flank'); } return c; })()`);
      for (const k in tac) tacT[k] = (tacT[k] || 0) + tac[k];
      maxLoots = Math.max(maxLoots, info.n); maxParticles = Math.max(maxParticles, info.p);
      if (info.fin) break;
    }
    // 끼임 측정: 10초 동안 전투/회복 없이 30 미만 이동
    if (frames % 300 === 0) {
      const s = H.run(`entities.filter(e=>e.alive&&e.state==='ground'&&e.ai&&!e.elev&&!e.vehicle).map(e=>({id:e.id,x:e.x,y:e.y,mode:e.ai.mode,fight:!!(e.ai.target),heal:!!e.heal}))`);
      for (const e of s) {
        const prev = stuck[e.id];
        if (prev && !e.fight && !e.heal && !prev.fight && Math.hypot(e.x-prev.x, e.y-prev.y) < 30) { stuck.count = (stuck.count||0)+1; (stuck.modes = stuck.modes||{})[e.mode] = ((stuck.modes||{})[e.mode]||0)+1; }
        stuck[e.id] = e;
      }
    }
    t += dt; frames++;
  }
  H.timers.length = 0;
  const end = H.run(`({terrain: world.special, armedV: vehicles.filter(v => VEHICLES[v.type].wpn && v.lastDriver).length, vehAmmoUsed: vehicles.filter(v => VEHICLES[v.type].wpn && v.load < VEH_WPN[VEHICLES[v.type].wpn].load).length, potatoes: MUT.potato ? world.obstacles.filter(o => o.type === "potato" && o.dead).length : -1, boats: vehicles.filter(v => (isBoat(v) || isHover(v)) && v.lastDriver).length, gunboat: vehicles.some(v => v.type === "gunboat" && v.lastDriver), caches: world.caches.filter(c => c.opened).length, vault: world.caches.some(c => c.kind === "vault" && c.opened), fin: game.finished, winner: game.winner && game.winner.name, t: game.time, alive: countAlive(), n: entities.length, kills: entities.reduce((a,e)=>a+e.kills,0), dead: entities.filter(e=>!e.alive).length, zonePhase: zone.phase, airdrops: game.airdropsDone, opened: drops.filter(d=>d.opened).length, drops: drops.length, playerKills: player.kills, playerRank: player.alive?1:player.rank, vehDead: vehicles.filter(v=>v.dead).length, crates: world.obstacles.filter(o=>o.type==='crate'&&o.dead).length, ev: game.lastEvent, code: game.lastCode, muts: game.match.muts.join('+'), msl: entities.filter(e=>e.inv.guns.some(g=>g&&g.id==='javelin')).length, gad: entities.filter(e=>e.inv.gadget).length, drove: entities.filter(e=>e.ai&&e.ai.vehT).length, towers: world.towers.filter(t=>t.occupant).length, bullets: bullets.length, pending: pending.length, fieldMines: mines.filter(m=>m.field!=null).length, fields: (world.minefields||[]).length})`);
  results.push({ diff, hops: H.run("window.__hops"), silo: H.run("window.__silo"), ...end, maxLoots, maxParticles, stuck: stuck.count||0, stuckModes: stuck.modes||{}, tactics: tacT, issues: issues.slice(0, 12) });
  console.log(JSON.stringify(results[results.length-1]));
}
console.log('ctx bad args:', H.ctxCalls.bad || 0, H.ctxCalls.badStack ? H.ctxCalls.badStack.split('\n').slice(0,4).join(' | ') : '');
