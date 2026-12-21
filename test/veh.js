const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(c);
R(`settings.bots=8; startGame(); for (const e of entities){ e.state='ground'; e.x=100+e.id*40; e.y=100; } plane=null;
var TX=WORLD/2, TY=WORLD/2; for (const o of queryRect(TX-900,TY-900,TX+900,TY+900)) removeObstacle(o);
player.x=TX; player.y=TY; vehicles=[makeVehicle('jeep', TX+50, TY)]; vehicles[0].angle=0; enterVehicle(player, vehicles[0]); keys.KeyW=true;`);
for (let i = 0; i < 120; i++) { R('update(1/60)'); if (i % 20 === 0) console.log(i, R('JSON.stringify({fwd: vehicles[0].fwd.toFixed(1), x: vehicles[0].x.toFixed(0), water: inWater(vehicles[0].x, vehicles[0].y), drv: !!vehicles[0].driver, vx: vehicles[0].vx.toFixed(1)})')); }
