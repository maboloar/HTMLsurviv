const { makeHarness } = require('./harness');
const H = makeHarness();
const N = +process.argv[2] || 6, bots = +process.argv[3] || 24;
const ends = [];
for (let i = 0; i < N; i++) {
  const diff = ['easy','normal','hard'][i % 3];
  H.run(`settings.difficulty='${diff}'; settings.bots=${bots}; startGame(); game.autopilot = true; player.ai = makeAI(); aiPlanJump(player);`);
  let f = 0; while (f < 30 * 1100) { H.run(`update(1/30); updateMisc(1/30,1/30);`); f++; if (f % 30 === 0 && H.run('game.finished')) break; }
  const r = H.run(`(()=>{const d=entities.filter(e=>!e.alive).map(e=>e.deathT); return {end: Math.round(game.time), first60: d.filter(t=>t<60).length, zoneDeaths: entities.filter(e=>!e.alive&&e.killLabel==='독가스').length, phase: zone.phase, opened: drops.filter(x=>x.opened).length, drops: drops.length};})()`);
  ends.push(r.end); console.log(diff, JSON.stringify(r));
}
console.log('avg end', Math.round(ends.reduce((a,b)=>a+b,0)/ends.length));
