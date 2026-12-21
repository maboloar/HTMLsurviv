const { makeHarness } = require('./harness');
const H = makeHarness();
const cases = [];
for (let g = 0; g < 4; g++) {
  H.run(`settings.difficulty='normal'; settings.bots=30; startGame(); game.autopilot = true; player.ai = makeAI(); aiPlanJump(player);`);
  let f = 0; const prev = {};
  while (f < 30 * 600) {
    H.run('update(1/30)'); f++;
    if (f % 30 === 0 && H.run('game.finished')) break;
    if (f % 150 === 0) {
      const s = JSON.parse(H.run(`JSON.stringify(entities.filter(e=>e.alive&&e.state==='ground'&&e.ai).map(e=>({id:e.id,x:e.x,y:e.y,mode:e.ai.mode,fight:!!e.ai.target||!!e.ai.lastSeen&&game.time-e.ai.seenT<5,heal:!!e.heal, crate:!!(e.ai.mode==='crate'), b: e.building? e.building.type:null, water: e.inWater, dest: e.ai.mode==='zone'? e.ai.zoneDest : e.ai.mode==='loot' && e.ai.destLoot ? {x:e.ai.destLoot.x,y:e.ai.destLoot.y} : e.ai.dest, stuckN: e.ai.stuckN, un: e.ai.unstuckT})))`));
      for (const e of s) {
        const p = prev[e.id];
        if (p && !e.fight && !e.heal && !p.fight && !p.heal && e.mode !== 'crate' && Math.hypot(e.x - p.x, e.y - p.y) < 25) {
          const near = JSON.parse(H.run(`JSON.stringify(queryRect(${e.x}-60,${e.y}-60,${e.x}+60,${e.y}+60).filter(o=>!o.dead).map(o=>o.type+(o.building?':'+o.building.type:'')))`));
          cases.push({ g, t: Math.round(f/30), mode: e.mode, b: e.b, water: e.water, pos: [Math.round(e.x), Math.round(e.y)], dest: e.dest && [Math.round(e.dest.x), Math.round(e.dest.y)], near });
        }
        prev[e.id] = e;
      }
    }
  }
}
console.log(cases.length); for (const c of cases.slice(0, 25)) console.log(JSON.stringify(c));
