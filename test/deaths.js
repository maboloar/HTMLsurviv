const { makeHarness } = require('./harness');
const H = makeHarness();
for (const diff of ['normal','normal','hard']) {
  H.run(`settings.difficulty='${diff}'; settings.bots=24; startGame(); game.autopilot = true; player.ai = makeAI(); aiPlanJump(player);`);
  let t = 0, frames = 0;
  while (t < 1100) { H.run(`update(1/30); updateMisc(1/30,1/30);`); t += 1/30; frames++; if (frames % 30 === 0 && H.run('game.finished')) break; }
  const r = H.run(`entities.filter(e=>!e.alive).map(e=>[Math.round(e.deathT), e.killLabel, e.killer?1:0]).sort((a,b)=>a[0]-b[0])`);
  const hist = {}; for (const [tt] of r) { const b = Math.floor(tt/30)*30; hist[b] = (hist[b]||0)+1; }
  const labels = {}; for (const x of r) labels[x[1]] = (labels[x[1]]||0)+1;
  console.log(diff, 'end', H.run('Math.round(game.time)'), 'hist/30s', JSON.stringify(hist), JSON.stringify(labels));
}
