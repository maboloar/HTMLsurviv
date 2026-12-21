const { makeHarness } = require('./harness');
const h = makeHarness();
const t0 = Date.now();
for (let k = 0; k < 3; k++) { h.run("resetState()");
  const a = Date.now();
  h.run(`genWorld(); spawnVehicles();`);
  const b = Date.now();
  h.run(`buildNav();`);
  const c = Date.now();
  h.run(`buildWorldAssets();`);
  const d = Date.now();
  const info = JSON.parse(h.run(`JSON.stringify({ regions: world.regions.map(r=>r.biome+':'+r.name), b: world.buildings.length, bt: Object.entries(world.buildings.reduce((m,b)=>(m[b.type]=(m[b.type]||0)+1,m),{})).map(e=>e.join(':')).join(' '),
    obs: world.obstacles.length, bush: world.bushes.length, fields: world.fields.length, lakes: world.lakes.length, roads: world.roads.length, bridges: world.bridges.length, towers: world.towers.length, pads: world.pads.length, ramps: world.ramps.length, veh: vehicles.length, vehT: vehicles.map(v=>v.type).join(','), loot: loots.length, decor: world.decor.length, over: world.overheads.length })`));
  console.log(`gen ${b-a}ms nav ${c-b}ms assets ${d-c}ms`, JSON.stringify(info));
}
// 타일 굽기
const e = Date.now();
h.run(`for (let i=0;i<6;i++) bakeTile(0, 5+i, 7); for (let i=0;i<4;i++) bakeTile(1, i, 3);`);
console.log('tiles 10 baked', Date.now()-e, 'ms');
console.log('ctx bad', h.ctxCalls.bad || 0, h.ctxCalls.badStack || '');
