// ================= 렌더링: 월드 그리기 (2D·2.5D 공용 파이프라인) =================
const solidQ = [];
let occl = null;          // 시점 캐릭터의 화면상 위치(가림 판정용, 지면 좌표계)
let occlKey = 0;

function render(dt) {
  const vt = viewerEntity();
  updateCamera(dt, vt);
  tileFrame++;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#21618f'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!world) return;
  const s = cam.scale;
  const shx = cam.shake > 0 ? rand(-cam.shake, cam.shake) : 0, shy = cam.shake > 0 ? rand(-cam.shake, cam.shake) : 0;
  const cx = cam.x + shx / s, cy = cam.y + shy / s;
  cam.sx = cx; cam.sy = cy;
  ctx.setTransform(DPR * s, 0, 0, DPR * s * P3.cyk, DPR * (W / 2 - cx * s), DPR * (H / 2 - cy * s * P3.cyk));
  view.x0 = cx - W / 2 / s; view.x1 = cx + W / 2 / s;
  view.y0 = cy - H / 2 / (s * P3.cyk); view.y1 = cy + H / 2 / (s * P3.cyk); view.yb = view.y1 + 260 * P3.T;
  const visObs = queryRect(view.x0 - 140, view.y0 - 140, view.x1 + 140, view.yb + 140);
  const vz = viewHeight(vt);
  occl = vt && vt.alive && vt.state !== 'plane' ? { x: vt.x, y: vt.y - (vz + 24) * P3.T } : null;
  occlKey = vt ? vt.y + 4 : 0;
  updateRoofs(vt, dt);

  drawOcean();
  drawGround();
  drawWater();
  drawPadsRamps();
  drawSiloPads();
  drawFootprints();
  drawDecals();
  drawWetTracks();
  drawWakes();
  drawBoatsUnderBridges();
  drawCaches();
  drawFallen();
  if (game.training) drawTrainingMarks();
  drawMines(vt);
  if (typeof drawFireZones === 'function') drawFireZones();
  if (typeof drawC4s === 'function') drawC4s();
  drawStrikeZones();
  drawSeekerLinks();
  drawLoot();
  drawShadows(visObs);
  drawParticles(0);
  drawRagdolls();
  queueSolids(visObs, vt);
  drawSolids(vt);
  if (typeof drawGrappleRopes === 'function') drawGrappleRopes();
  drawBullets();
  drawHigh(visObs, vt);
  drawSmokes();
  drawParticles(1);
  drawOrbsMissiles();
  drawDarts();
  drawLaser();
  if (typeof drawStormLightning === 'function') drawStormLightning();
  drawDrops();
  drawBalloons();
  drawMeteors();
  drawShocks();
  drawAirEntities(vt);
  drawBallistics();
  drawPlanes();
  drawStrikeJets();
  drawParticles(2);
  drawCheatWorld(vt);
  drawZone(vt);
  drawRedzone();

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawNames(vt);
  if (typeof RP !== 'undefined' && RP.active && typeof drawReplayOverlay === 'function') drawReplayOverlay(vt);
  drawDmgTexts();
  drawScreenFx(vt, dt);
  drawThrowPreview(vt);
}
// ---------- 수류탄 예상 궤적 (점선 + 착탄 범위) ----------
const PRED = { pts: [], key: '', res: null };
function wts(x, y, z) { return { x: W / 2 + (x - cam.sx) * cam.scale, y: H / 2 + ((y - cam.sy) * P3.cyk - (z || 0) * P3.zk) * cam.scale }; }

// ---------- 지형 ----------
function drawOcean() {
  if (view.x0 > 0 && view.y0 > 0 && view.x1 < WORLD && view.yb < WORLD) return;
  const t = game.time;
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const d = 30 + i * 70 + (t * 22) % 70;
    ctx.globalAlpha = clamp(1 - d / 380, 0, 1);
    ctx.strokeRect(-d, -d, WORLD + d * 2, WORLD + d * 2);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = world.landF ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5 + Math.sin(t * 2) * 1.5;
  ctx.strokeRect(-3, -3, WORLD + 6, WORLD + 6);
}
// 지형 타일 그리기
//  · LOD는 히스테리시스로 고르고(경계에서 깜빡이지 않게), 보이는 타일이 너무 많으면 한 단계 거친 LOD로
//  · 아직 굽지 못한 타일은 다른 LOD의 타일 → 바닥 전용 이미지 순으로 대신 채운다 (지도 기호가 비치지 않게)
//  · 타일끼리는 1~2px 겹쳐 그려 소수점 좌표에서 생기는 이음매(격자선)를 없앤다
function tileCount(lod, x0, y0, x1, y1) { const s = TILE_LOD[lod].span; return (Math.floor((x1 - 1) / s) - Math.floor(x0 / s) + 1) * (Math.floor((y1 - 1) / s) - Math.floor(y0 / s) + 1); }
function drawGroundImage(img, x0, y0, x1, y1, pad) {
  const k = 1 / MAPS, ax = Math.max(0, x0 - pad), ay = Math.max(0, y0 - pad), bx = Math.min(WORLD, x1 + pad), by = Math.min(WORLD, y1 + pad);
  if (bx > ax && by > ay) ctx.drawImage(img, ax * k, ay * k, (bx - ax) * k, (by - ay) * k, ax, ay, bx - ax, by - ay);
}
function drawGround() {
  const x0 = Math.max(0, view.x0), y0 = Math.max(0, view.y0), x1 = Math.min(WORLD, view.x1), y1 = Math.min(WORLD, view.y1);
  if (x1 <= x0 || y1 <= y0) return;
  const gimg = world.groundCanvas || world.mapCanvas;
  if (cam.scale < 0.17) { tileNeed = 0; drawGroundImage(gimg, x0, y0, x1, y1, 0); return; }
  let lod = tileLod;
  if (lod === 0 && cam.scale < 0.5) lod = 1; else if (lod === 1 && cam.scale > 0.6) lod = 0;
  if (lod === 0 && tileCount(0, x0, y0, x1, y1) > 56) lod = 1;
  tileLod = lod;
  const n = tileCount(lod, x0, y0, x1, y1);
  if (n > 72) { tileNeed = 0; drawGroundImage(gimg, x0, y0, x1, y1, 0); return; }
  tileNeed = n;
  const span = TILE_LOD[lod].span, ov = 1.5 / (cam.scale * DPR);
  const tx0 = Math.floor(x0 / span), tx1 = Math.floor((x1 - 1) / span), ty0 = Math.floor(y0 / span), ty1 = Math.floor((y1 - 1) / span);
  const ccx = (x0 + x1) / 2, ccy = (y0 + y1) / 2, need = [];
  const t0 = performance.now();
  let baked = 0;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const c = tileGet(lod, tx, ty, false);
    if (c) ctx.drawImage(c, tx * span, ty * span, span + ov, span + ov);
    else need.push([tx, ty, dist2((tx + 0.5) * span, (ty + 0.5) * span, ccx, ccy)]);
  }
  need.sort((a, b) => a[2] - b[2]);
  for (const q of need) {
    const ax = q[0] * span, ay = q[1] * span;
    if (baked < 3 && (baked === 0 || performance.now() - t0 < 7)) { ctx.drawImage(tileGet(lod, q[0], q[1], true), ax, ay, span + ov, span + ov); baked++; }
    else drawTileFallback(lod, ax, ay, span, ov, gimg);
  }
  // 여유가 있으면 이동 방향 쪽 주변 타일을 미리 굽기
  if (!baked && need.length === 0 && performance.now() - t0 < 3) {
    const vt = viewerEntity(), mvx = vt ? (vt.vehicle ? vt.vehicle.vx : vt.vx) || 0 : 0, mvy = vt ? (vt.vehicle ? vt.vehicle.vy : vt.vy) || 0 : 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort((a, b) => (b[0] * mvx + b[1] * mvy) - (a[0] * mvx + a[1] * mvy));
    for (const [dx, dy] of dirs) {
      const tx = dx > 0 ? tx1 + 1 : dx < 0 ? tx0 - 1 : Math.floor(ccx / span), ty = dy > 0 ? ty1 + 1 : dy < 0 ? ty0 - 1 : Math.floor(ccy / span);
      if (tx < 0 || ty < 0 || tx * span >= WORLD || ty * span >= WORLD) continue;
      if (!tileGet(lod, tx, ty, false)) { tileGet(lod, tx, ty, true); break; }
    }
  }
}
// 빈 타일 자리: 다른 LOD의 캐시 타일로 먼저 채우고, 없으면 바닥 전용 이미지
function drawTileFallback(lod, ax, ay, span, ov, gimg) {
  if (lod === 0) {
    const s1 = TILE_LOD[1].span, c = tileGet(1, Math.floor(ax / s1), Math.floor(ay / s1), false);
    if (c) { const k = c.width / s1, sx = (ax - Math.floor(ax / s1) * s1) * k; ctx.drawImage(c, sx, (ay - Math.floor(ay / s1) * s1) * k, span * k, span * k, ax, ay, span + ov, span + ov); return; }
  } else {
    const s0 = TILE_LOD[0].span, n = span / s0;
    let all = true;
    for (let j = 0; j < n && all; j++) for (let i = 0; i < n; i++) if (!tileCache.has(tileKey(0, ax / s0 + i, ay / s0 + j))) { all = false; break; }
    if (all) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ctx.drawImage(tileGet(0, ax / s0 + i, ay / s0 + j, false), ax + i * s0, ay + j * s0, s0 + ov, s0 + ov); return; }
  }
  drawGroundImage(gimg, ax, ay, ax + span, ay + span, ov);
}
function drawWater() {
  const vis = [];
  for (const s of world.river.segs) if (!(s.x1 < view.x0 || s.x0 > view.x1 || s.y1 < view.y0 || s.y0 > view.yb)) vis.push(s);
  if (vis.length) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 3; ctx.setLineDash([22, 46]); ctx.lineDashOffset = -game.time * 34;
    // 호수 안 구간은 흐름 무늬를 그리지 않음 (끊긴 곳은 새로 시작)
    ctx.beginPath(); let prev = null;
    for (const s of vis) {
      const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
      if (world.lakes.some(l => l.river && inLake(l, mx, my))) { prev = null; continue; }
      if (prev !== s.a) ctx.moveTo(s.a.x, s.a.y);
      ctx.lineTo(s.b.x, s.b.y); prev = s.b;
    }
    ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }
  for (const l of world.lakes) {
    if (l.frozen || !inView(l.x, l.y, l.R * 1.3)) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const k = ((game.time * 0.12 + i / 3) % 1); ctx.globalAlpha = 1 - k; circle(ctx, l.x, l.y, l.R * (0.25 + k * 0.7)); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // 용암 빛
  if (world.lava.length) {
    ctx.globalCompositeOperation = 'lighter';
    for (const l of world.lava) {
      if (!inView(l.x, l.y, l.R * 2)) continue;
      const p = 0.55 + 0.25 * Math.sin(game.time * 2.2 + l.x);
      ctx.globalAlpha = p * 0.6; ctx.drawImage(ASSETS.glow, l.x - l.R * 1.6, l.y - l.R * 1.6, l.R * 3.2, l.R * 3.2);
      for (let k = 0; k < 4; k++) { const ph = (game.time * 0.7 + k * 0.25 + l.y * 0.001) % 1, a = k * 1.9 + l.p1, rr = l.R * 0.6 * ((k * 0.37) % 1 + 0.2); ctx.globalAlpha = (1 - ph) * 0.7; ctx.fillStyle = '#ffe08a'; circle(ctx, l.x + Math.cos(a) * rr, l.y + Math.sin(a) * rr, 4 + ph * 10); ctx.fill(); }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  // 다리 난간 (2.5D)
  if (P3.T > 1e-3) for (const br of world.bridges) {
    if (!inView(br.x, br.y, br.len)) continue;
    ctx.save(); ctx.translate(br.x, br.y);
    const c = Math.cos(br.angle), s = Math.sin(br.angle);
    ctx.strokeStyle = br.road ? '#9aa0a6' : '#5a3d22'; ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      const ox = -s * br.wid / 2 * side, oy = c * br.wid / 2 * side, hh = 16 * P3.T;
      ctx.beginPath(); ctx.moveTo(-c * br.len / 2 + ox, -s * br.len / 2 + oy - hh); ctx.lineTo(c * br.len / 2 + ox, s * br.len / 2 + oy - hh); ctx.stroke();
    }
    ctx.restore();
  }
}
function drawPadsRamps() {
  const t = game.time;
  for (const p of world.pads) {
    if (!inView(p.x, p.y, 80)) continue;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = '#2c3440'; circle(ctx, 0, 0, 40); ctx.fill();
    ctx.strokeStyle = '#7d8a99'; ctx.lineWidth = 5; ctx.stroke();
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 + pulse * 0.35; ctx.drawImage(ASSETS.cyan, -44, -44, 88, 88);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.rotate(p.a);
    ctx.fillStyle = '#e9fdff';
    for (let i = 0; i < 3; i++) {
      const o = ((t * 1.6 + i / 3) % 1) * 36 - 18;
      ctx.globalAlpha = 1 - Math.abs(o) / 20;
      ctx.beginPath(); ctx.moveTo(o + 10, 0); ctx.lineTo(o - 4, -12); ctx.lineTo(o - 4, -6); ctx.lineTo(o - 10, -6); ctx.lineTo(o - 10, 6); ctx.lineTo(o - 4, 6); ctx.lineTo(o - 4, 12); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 0.18; ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 4; ctx.setLineDash([10, 18]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(Math.min(p.d, 520), 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const r of world.ramps) {
    if (!inView(r.x, r.y, 120)) continue;
    const c = Math.cos(r.a), s = Math.sin(r.a), hl = r.len / 2, hw = r.wid / 2, T = P3.T, Hh = 30;
    const P = (lx, ly, z) => [r.x + c * lx - s * ly, r.y + s * lx + c * ly - z * T];
    const b1 = P(-hl, -hw, 0), b2 = P(-hl, hw, 0), f1 = P(hl, -hw, Hh), f2 = P(hl, hw, Hh), g1 = P(hl, -hw, 0), g2 = P(hl, hw, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(b1[0] + 6, b1[1] + 8); ctx.lineTo(b2[0] + 6, b2[1] + 8); ctx.lineTo(g2[0] + 14, g2[1] + 18); ctx.lineTo(g1[0] + 14, g1[1] + 18); ctx.closePath(); ctx.fill();
    if (T > 1e-3) { ctx.fillStyle = '#6b5a2a'; ctx.beginPath(); ctx.moveTo(g1[0], g1[1]); ctx.lineTo(g2[0], g2[1]); ctx.lineTo(f2[0], f2[1]); ctx.lineTo(f1[0], f1[1]); ctx.closePath(); ctx.fill(); }
    const gr = ctx.createLinearGradient(b1[0], b1[1], f1[0], f1[1]); gr.addColorStop(0, '#8a7a3a'); gr.addColorStop(1, '#e0c04a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(f2[0], f2[1]); ctx.lineTo(f1[0], f1[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 6;
    for (let k = 0; k < 3; k++) { const lx = -hl + 18 + k * 26, z = Hh * (lx + hl) / r.len; const a1 = P(lx, -hw * 0.6, z), a2 = P(lx + 12, 0, z + 4), a3 = P(lx, hw * 0.6, z); ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.lineTo(a3[0], a3[1]); ctx.stroke(); }
  }
}
function drawFootprints() {
  const fp = world.footprints; if (!fp.length) return;
  ctx.fillStyle = 'rgba(110,135,170,0.45)';
  for (const f of fp) {
    const age = game.time - f.t; if (age > 30 || !inView(f.x, f.y, 10)) continue;
    ctx.globalAlpha = clamp(1 - age / 30, 0, 1) * 0.8;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.6, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
const DECAL_LIFE = 180, DECAL_FADE = 60;
function drawDecals() {
  // 자국은 3분 뒤부터 1분에 걸쳐 서서히 사라짐
  if (decals.length && game.time - (decals[0].t || 0) > DECAL_LIFE + DECAL_FADE) decals = decals.filter(d => game.time - (d.t || 0) < DECAL_LIFE + DECAL_FADE);
  for (const d of decals) {
    if (!inView(d.x, d.y, d.r * 2)) continue;
    const age = game.time - (d.t || 0), fa = age > DECAL_LIFE ? clamp(1 - (age - DECAL_LIFE) / DECAL_FADE, 0, 1) : 1;
    ctx.globalAlpha = fa;
    if (d.type === 'scorch') ctx.drawImage(ASSETS.scorch, d.x - d.r * 1.25, d.y - d.r * 1.25, d.r * 2.5, d.r * 2.5);
    else if (d.type === 'burn') ctx.drawImage(ASSETS.burn, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
    else if (d.type === 'crater') ctx.drawImage(ASSETS.crater, d.x - d.r * 1.3, d.y - d.r * 1.3, d.r * 2.6, d.r * 2.6);
    else { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot); ctx.globalAlpha = 0.85 * fa; ctx.drawImage(ASSETS.blood[d.v], -d.r, -d.r, d.r * 2, d.r * 2); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
}
function drawLoot() {
  for (const L of loots) {
    if (!inView(L.x, L.y, 30)) continue;
    const it = L.item, col = itemColor(it), rar = itemRarity(it);
    const bob = Math.sin(game.time * 3 + L.phase) * 1.2;
    ctx.save(); ctx.translate(L.x, L.y + bob);
    if (rar >= 3 && it.kind !== 'ammo') {
      ctx.globalAlpha = 0.35 + Math.sin(game.time * 4 + L.phase) * 0.15;
      ctx.strokeStyle = col; ctx.lineWidth = 3; circle(ctx, 0, 0, 21 + Math.sin(game.time * 4 + L.phase) * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(8,12,18,0.6)'; circle(ctx, 0, 0, 15.5); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.drawImage(getIcon(it), -12.5, -12.5, 25, 25);
    ctx.restore();
  }
}
function drawShadows(vis) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  for (const o of vis) {
    if (o.dead || (o.building && o.building.canvas && o.building.roofAlpha > 0.99) || o.type === 'tree' || o.type === 'furn') continue;
    const Hh = Math.min(o.height, 240), ox = 3 + Hh * 0.06, oy = 5 + Hh * 0.08;
    if (o.shape === 'rect') ctx.rect(o.x + ox, o.y + oy, o.w, o.h);
    else { ctx.moveTo(o.x + ox + o.r, o.y + oy); ctx.arc(o.x + ox, o.y + oy, o.r, 0, TAU); }
  }
  for (const v of vehicles) {
    if (!inView(v.x, v.y, 80)) continue;
    const D = VEHICLES[v.type], c = Math.cos(v.angle), s = Math.sin(v.angle), hl = D.len / 2 * (v.type === 'moto' ? 0.85 : 1), hw = D.wid / 2 * (v.type === 'moto' ? 0.45 : 1), ox = 5 + (v.z || 0) * 0.3, oy = 7 + (v.z || 0) * 0.4;   // 오토바이는 가는 그림자
    ctx.moveTo(v.x + ox + c * hl - s * hw, v.y + oy + s * hl + c * hw);
    ctx.lineTo(v.x + ox + c * hl + s * hw, v.y + oy + s * hl - c * hw);
    ctx.lineTo(v.x + ox - c * hl + s * hw, v.y + oy - s * hl - c * hw);
    ctx.lineTo(v.x + ox - c * hl - s * hw, v.y + oy - s * hl + c * hw);
    ctx.closePath();
  }
  for (const e of entities) {
    if (!e.alive || (e.state !== 'ground' && e.state !== 'jump') || e.vehicle || !inView(e.x, e.y, 40)) continue;
    const z = e.elev ? TOWER_Z : (e.z || 0), r = PR * (1 - Math.min(0.4, z / 600));
    ctx.moveTo(e.x + 4 + z * 0.3 + r, e.y + 6 + z * 0.35); ctx.arc(e.x + 4 + z * 0.3, e.y + 6 + z * 0.35, r, 0, TAU);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  for (const o of vis) if (!o.dead && o.type === 'tree') { const r = o.canopy * 0.92; ctx.moveTo(o.x + 16 + r, o.y + 20); ctx.arc(o.x + 16, o.y + 20, r, 0, TAU); }
  for (const b of world.buildings) if (b.roofStyle && b.x < view.x1 && b.x + b.w > view.x0 && b.y < view.yb && b.y + b.h > view.y0) { const ox = 6 + b.height * 0.07, oy = 10 + b.height * 0.09; ctx.rect(b.x + ox, b.y + oy, b.w + 8, b.h + 8); }
  for (const t of world.towers) if (inView(t.x, t.y, 160)) ctx.rect(t.x - 48 + 14, t.y - 48 + 18, 96, 96);
  for (const o of world.overheads) if (o.x < view.x1 + 100 && o.x + o.w > view.x0 - 100 && o.y < view.yb + 100 && o.y + o.h > view.y0 - 100) { const ox = o.z * 0.12, oy = o.z * 0.15; if (o.kind === 'canopy') ctx.rect(o.x + ox, o.y + oy, o.w, o.h); else { ctx.rect(o.x + ox, o.y + oy, o.w, 24); ctx.rect(o.x + ox, o.y + o.h - 24 + oy, o.w, 24); } }
  ctx.fill();
}

// ---------- 정렬된 입체 패스 ----------
// 문 앞에 서면 들어가기 전에 안을 미리 볼 수 있음
const DOOR_PEEK = 80;
function nearDoor(vt, b) {
  if (!vt || !vt.alive || vt.state !== 'ground' || vt.elev || vt.vehicle) return false;
  if (vt.x < b.x - DOOR_PEEK || vt.x > b.x + b.w + DOOR_PEEK || vt.y < b.y - DOOR_PEEK || vt.y > b.y + b.h + DOOR_PEEK) return false;
  for (const d of b.doors) if (dist2(vt.x, vt.y, d.x, d.y) < DOOR_PEEK * DOOR_PEEK) return true;
  return false;
}
function updateRoofs(vt, dt) {
  const inB = vt && vt.alive && vt.state === 'ground' && !vt.elev ? vt.building : null;
  for (const b of world.buildings) {
    if (!b.canvas) continue;
    const target = inB === b || (inB === null && nearDoor(vt, b)) ? 0 : 1;
    b.roofAlpha += (target - b.roofAlpha) * Math.min(1, dt * 9);
    if (target === 1 && b.roofAlpha > 0.995) b.roofAlpha = 1;
  }
}
function vehKey(v) { const D = VEHICLES[v.type]; return v.y + Math.abs(Math.sin(v.angle)) * D.len / 2 + Math.abs(Math.cos(v.angle)) * D.wid / 2; }
function queueSolids(vis, vt) {
  solidQ.length = 0;
  for (const o of vis) {
    if (o.dead) continue;
    const b = o.building;
    if (b && b.canvas && b.roofAlpha >= 0.995) continue;
    solidQ.push({ k: o.shape === 'rect' ? o.y + o.h : o.y + o.r * 0.6, t: 0, o, cut: !!(b && b.canvas) });
  }
  for (const b of world.buildings) {
    if (!b.canvas || b.roofAlpha < 0.01) continue;
    if (b.x - 20 > view.x1 || b.x + b.w + 20 < view.x0 || b.y - 20 > view.yb || b.y + b.h + 20 < view.y0) continue;
    solidQ.push({ k: b.y + b.h + 0.5, t: 1, o: b });
  }
  for (const v of vehicles) if (!v.under && inView(v.x, v.y, 90)) solidQ.push({ k: vehKey(v), t: 2, o: v });
  for (const e of entities) {
    if (!e.alive || e.vehicle || e.elev || (e.state !== 'ground' && e.state !== 'jump' && !e.dummy) || !inView(e.x, e.y, 60)) continue;
    solidQ.push({ k: e.y + 4, t: 3, o: e });
  }
  for (const g of grenades) if (inView(g.x, g.y, 40)) solidQ.push({ k: g.y, t: 4, o: g });
  solidQ.sort((a, b) => a.k - b.k);
}
// 시점 캐릭터를 가리는 높은 물체는 반투명
function occAlpha(k, x0, x1, ytop, ybot) {
  if (!occl || k <= occlKey || P3.T < 0.05) return 1;
  return (occl.x > x0 - 6 && occl.x < x1 + 6 && occl.y > ytop && occl.y < ybot) ? 0.42 : 1;
}
function drawSolids(vt) {
  for (const it of solidQ) {
    switch (it.t) {
      case 0: drawObstacle(it.o, it.cut, it.k); break;
      case 1: drawBuildingBox(it.o, it.k); break;
      case 2: drawVehicle(it.o, it.k); break;
      case 3: drawPawn(it.o, vt, it.o.state === 'jump' || it.o.hop ? (it.o.z || 0) : 0); break;
      case 4: drawGrenade(it.o); break;
    }
  }
  ctx.globalAlpha = 1;
}
function side(x, y, w, h, Hh, col) { if (P3.T < 1e-3 || Hh <= 0) return; ctx.fillStyle = col; ctx.fillRect(x, y + h - Hh * P3.T, w, Hh * P3.T); }
function cyl(x, y, r, Hh, col) { if (P3.T < 1e-3 || Hh <= 0) return; ctx.fillStyle = col; ctx.fillRect(x - r, y - Hh * P3.T, r * 2, Hh * P3.T); circle(ctx, x, y, r); ctx.fill(); }
