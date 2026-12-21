const { makeHarness } = require('./harness');
const H = makeHarness();
let restarts = 0, prevWorld = H.run('world');
for (let f = 0; f < 30 * 900; f++) {
  H.run('update(1/30); updateMisc(1/30, 1/30); if (Math.random() < 0.1) render(1/30);');
  if (H.run('world') !== prevWorld) { restarts++; prevWorld = H.run('world'); }
}
console.log('demo restarts in 900s:', restarts, 'demo?', H.run('game.demo'), 'alive', H.run('countAlive()'));
