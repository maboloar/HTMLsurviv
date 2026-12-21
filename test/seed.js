// 시드 결정성 / 검증 통계 / 특수 지형
const { makeHarness } = require('./harness');
const H = makeHarness();
const R = c => H.run(c);
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const sig = () => R(`(() => { let h = 0; const add = v => { h = (h * 31 + Math.round(v)) | 0; }; for (const b of world.buildings) { add(b.x); add(b.y); add(b.rot); } for (const o of world.obstacles) { add(o.x); add(o.y); } for (const r of world.regions) add(r.cx); for (const p of world.pads) add(p.x); return h + ':' + world.buildings.length + ':' + world.obstacles.length; })()`);
const build = (code) => { R(`resetState(); MUT = {}; var __m = resolveMatch(${JSON.stringify(code)}); for (const id of __m.muts) MUT[id] = true; buildIsland(__m.seed, __m.special);`); return R('__m.code'); };
const c1 = build('K7Q2X9'); const s1 = sig(); const loot1 = R('loots.length');
const c2 = build('K7Q2X9'); const s2 = sig();
ok(s1 === s2, `같은 코드 = 같은 섬 (${c1}) ${s1}`);
ok(R('loots.length') === loot1, '같은 코드 = 같은 전리품 수 ' + loot1);
build(c1.split('-').slice(0, 2).join('-') + '-' + (1 << 4).toString(36)); // 차량 대란
ok(sig() === s1, '뮤테이터를 바꿔도 지형은 동일');
ok(R('vehicles.length') > 60, '차량 대란 = 차량 ' + R('vehicles.length'));
const c3 = build('K7Q2XA'); ok(sig() !== s1, '다른 코드 = 다른 섬');
// 코드 파싱
ok(JSON.stringify(R(`parseCode('k7q2x9-v-1f')`)) === JSON.stringify({ seed: parseInt('K7Q2X9', 36), special: 'volcano', mask: parseInt('1F', 36) & 127 }), '코드 파싱 (소문자/지형/마스크)');
ok(R(`parseCode('!!!')`) === null && R(`parseCode('')`) === null, '잘못된 코드 무시');
ok(R(`makeCode(12345, 'lake', 5)`) === '0009IX-L-5', '코드 생성 ' + R(`makeCode(12345, 'lake', 5)`));
// 특수 지형 각각
for (const sp of ['normal', 'twin', 'lake', 'volcano', 'archi']) {
  const t0 = Date.now();
  build(R(`seedToStr(${1000 + sp.length * 7919})`) + '-' + { normal: 'N', twin: 'T', lake: 'L', volcano: 'V', archi: 'A' }[sp]);
  const info = R(`JSON.stringify({ sp: world.special, b: world.buildings.length, att: world.genAttempts, val: world.validation, reasons: world.genReasons, lava: world.lava.length, ring: !!world.ring, bridges: world.bridges.length, veh: vehicles.length, loot: loots.length, volcano: world.regions.some(r => r.biome === 'volcano'), wide: world.river.segs.length ? world.river.pts[3].w : 0, majors: world.nMajor, boats: vehicles.filter(v => VEHICLES[v.type].boat || VEHICLES[v.type].hover).length })`);
  const j = JSON.parse(info);
  ok(j.sp === sp && (sp !== 'lake' || j.ring) && (sp !== 'volcano' || (j.lava >= 3 && j.volcano)) && (sp !== 'twin' || (j.majors === 2 && j.boats >= 10)) && (sp !== 'archi' || j.majors >= 4), `${sp} 생성 ${Date.now() - t0}ms ` + info);
}
// 검증 통계
const stats = { att: {}, fails: 0, minB: 999, t: 0 };
for (let i = 0; i < 40; i++) {
  const t0 = Date.now();
  build(R(`seedToStr(${7 + i * 104729})`));
  stats.t += Date.now() - t0;
  const a = R('world.genAttempts'); stats.att[a] = (stats.att[a] || 0) + 1;
  if (R('world.genReasons.length')) { stats.fails++; console.log('  unresolved', R('JSON.stringify(world.genReasons)')); }
  stats.minB = Math.min(stats.minB, R('world.buildings.length'));
  // 전리품이 장애물 안에 없는지
  const bad = R(`loots.filter(L => circleBlocked(L.x, L.y, 4)).length`);
  if (bad) console.log('  loot in obstacle', bad);
}
console.log('validation attempts histogram', JSON.stringify(stats.att), 'unresolved', stats.fails, 'min buildings', stats.minB, 'avg ms', Math.round(stats.t / 40));
ok(stats.fails <= 1, '검증 실패 섬 거의 없음');
console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
