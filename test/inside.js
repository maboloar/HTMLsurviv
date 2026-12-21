const { makeHarness } = require('./harness');
const H = makeHarness();
const games = +process.argv[2] || 3;
const seen = {};
for (let gi = 0; gi < games; gi++) {
  H.run(`settings.difficulty='normal'; settings.bots=38; startGame();`); H.timers.splice(0).forEach(f => f()); H.run(`game.autopilot = true; player.ai = makeAI(); aiPlanJump(player);`);
  let t = 0, frames = 0, towerMax = 0, stuckRep = 0;
  const stuck = {};
  while (t < 600) {
    H.run(`update(1/30); updateMisc(1/30,1/30); flowUpdate(1/30);`);
    if (frames % 15 === 0) {
      const r = H.run(`(() => { const out = []; for (const e of entities) { if (!e.alive || e.state !== 'ground' || e.vehicle || e.elev) continue;
        for (const o of queryRect(e.x-PR, e.y-PR, e.x+PR, e.y+PR)) { if (o.dead) continue; const d = o.shape==='circle' ? dist(e.x,e.y,o.x,o.y)-o.r : dist(e.x,e.y,clamp(e.x,o.x,o.x+o.w),clamp(e.y,o.y,o.y+o.h));
          if (d < PR - 3) { const near = queryRect(e.x-60,e.y-60,e.x+60,e.y+60).filter(q=>!q.dead).map(q=>q.type+(q.kind?'/'+q.kind:'')+(q.building?'@'+q.building.type:'')+(q.style?'#'+q.style:'')); out.push(e.name+' in '+o.type+(o.building?'@'+o.building.type:'')+' pen '+(PR-d).toFixed(1)+' near '+[...new Set(near)].join(',')+' mode '+(e.ai?e.ai.mode:'')+' bio '+biomeAt(e.x,e.y)); } } }
        return { out, tw: world.towers.filter(t=>t.occupant && t.occupant.alive && t.occupant.elev===t).length, fin: game.finished }; })()`);
      for (const s of r.out) { const k = s.split(' pen')[0]; if (!seen[k]) { seen[k] = 1; console.log('INSIDE', s); } }
      towerMax = Math.max(towerMax, r.tw);
      if (r.fin) break;
    }
    if (frames % 300 === 0) {
      const s = H.run(`entities.filter(e=>e.alive&&e.state==='ground'&&e.ai&&!e.vehicle&&!e.elev).map(e=>({id:e.id,x:e.x,y:e.y,mode:e.ai.mode,fight:!!(e.ai.target),heal:!!e.heal, near: [...new Set(queryRect(e.x-70,e.y-70,e.x+70,e.y+70).filter(q=>!q.dead).map(q=>q.type+(q.kind?'/'+q.kind:'')+(q.building?'@'+q.building.type:'')))].join(','), dest: e.ai.destLoot ? Math.round(dist(e.x,e.y,e.ai.destLoot.x,e.ai.destLoot.y)) : -1, inB: e.building ? e.building.type : ''}))`);
      for (const e of s) { const p = stuck[e.id]; if (p && !e.fight && !e.heal && !p.fight && Math.hypot(e.x - p.x, e.y - p.y) < 30 && stuckRep < 25) { stuckRep++; console.log('STUCK', e.mode, 'destD', e.dest, 'inB', e.inB, 'near', e.near); } stuck[e.id] = e; }
    }
    t += 1 / 30; frames++;
  }
  console.log('game', gi, 't', t.toFixed(0), 'towerMax', towerMax);
  H.timers.length = 0;
}
