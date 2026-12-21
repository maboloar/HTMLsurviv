const { makeHarness } = require('./harness');
const H = makeHarness();
let t0 = Date.now();
H.run(`settings.bots=38; startGame(); game.autopilot = true; player.ai = makeAI(); aiPlanJump(player);`);
console.log('setupMatch(38 bots) ms', Date.now() - t0);
t0 = Date.now(); H.run('buildNav()'); console.log('buildNav ms', Date.now() - t0);
const blocked = H.run('nav.blocked.reduce((a,b)=>a+b,0) / nav.blocked.length'); console.log('blocked frac', blocked.toFixed(3));
// 업데이트 비용 (렌더 제외)
let worst = 0, total = 0, n = 0, maxBudget = 0;
for (let f = 0; f < 30 * 200; f++) {
  const a = process.hrtime.bigint(); H.run('update(1/60)'); const ms = Number(process.hrtime.bigint() - a) / 1e6;
  total += ms; n++; worst = Math.max(worst, ms); maxBudget = Math.max(maxBudget, H.run('nav.budget'));
  if (H.run('game.finished')) break;
}
console.log('update avg ms', (total / n).toFixed(2), 'worst', worst.toFixed(1), 'maxBudget', maxBudget, 'frames', n);
