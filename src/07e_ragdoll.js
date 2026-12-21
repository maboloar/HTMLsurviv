// ============================================================
// 래그돌 (v6.0): 쓰러질 때 맞은 방향·세기에 따라 몸이 튕기고 날아가 구르다 멈춤. 잠시 뒤 사라짐
// ============================================================
let ragdolls = [];
const RAG = { life: 7, g: 1300, max: 40 };
function spawnRagdoll(t, src, opt, dmg) {
  opt = opt || {};
  let dx = 0, dy = 0, f = 120, up = 80;
  if (opt.blast) { dx = t.x - opt.bx; dy = t.y - opt.by; const k = opt.bf == null ? 0.5 : opt.bf; f = 200 + 320 * k; up = 210 + 300 * k; }
  else if (opt.ram) { dx = opt.vx || 0; dy = opt.vy || 0; const sp = Math.hypot(dx, dy); f = sp * 0.95 + 120; up = 150 + sp * 0.55; }
  else if (opt.gun) { dx = opt.dx || 0; dy = opt.dy || 0; const G = GUNS[opt.gun], big = G && (G.cls === 'sniper' || G.cls === 'shotgun'); f = 130 + (dmg || 20) * (big ? 6 : 3.2); up = big ? 150 : 55; }
  else if (opt.melee) { if (src) { dx = t.x - src.x; dy = t.y - src.y; } f = 150 + (dmg || 20) * 3.4; up = 100; }
  else if (opt.zone || opt.fall) { f = 25; up = 0; }
  else if (src && src !== t) { dx = t.x - src.x; dy = t.y - src.y; }
  const l = Math.hypot(dx, dy);
  if (l > 1e-3) { dx /= l; dy /= l; } else { const a = rand(0, TAU); dx = Math.cos(a); dy = Math.sin(a); }
  f = Math.min(f, 760); up = Math.min(up, 620);
  if (t.inWater) { f *= 0.4; up *= 0.3; }
  t.rag = ragdolls[ragdolls.push({ x: t.x, y: t.y, z: 0, vx: dx * f + (t.vx || 0) * 0.4, vy: dy * f + (t.vy || 0) * 0.4, vz: up, a: Math.atan2(dy, dx) + Math.PI + rand(-0.4, 0.4),
    spin: rand(-1, 1) * (f / 90 + up / 130), limb: rand(0, TAU), t: 0, life: RAG.life, rest: false,
    outfit: t.outfit || '#7a8a6a', skin: t.skin || '#eabf91', helmet: t.inv ? t.inv.helmet : 0, vest: t.inv ? t.inv.vest : 0 }) - 1];   // 사망 카메라가 따라감
  if (typeof REC !== 'undefined' && REC.on) recEventRag(t.rag, t.id);
  if (ragdolls.length > RAG.max) ragdolls.shift();
}
function updateRagdolls(dt) {
  let j = 0;
  for (const r of ragdolls) {
    r.t += dt;
    if (r.t > r.life) continue;
    ragdolls[j++] = r;
    if (r.rest) continue;
    r.vz -= RAG.g * (MUT.lowgrav ? 0.42 : 1) * dt;
    r.z += r.vz * dt;
    if (r.z <= 0) {
      r.z = 0;
      if (r.vz < -170) {
        const imp = -r.vz; r.vz = imp * 0.3; r.spin *= 0.6; r.vx *= 0.72; r.vy *= 0.72;
        Sfx.play('ragdoll', r.x, r.y, Math.min(1, imp / 500), 800);
        if (inView(r.x, r.y, 40)) spawnP({ kind: 'smoke', x: r.x, y: r.y, vx: rand(-40, 40), vy: rand(-40, 40), drag: 3, life: 0.5, size: 6, size2: 20, alpha: 0.3, color: inWater(r.x, r.y) ? 'rgba(230,245,255,1)' : 'dust', layer: 0 });
      } else r.vz = 0;
    }
    const ground = r.z <= 0.5, wet = ground && inWater(r.x, r.y), fr = ground ? (wet ? 3 : 4.4) : 0.12;
    r.vx -= r.vx * Math.min(1, fr * dt); r.vy -= r.vy * Math.min(1, fr * dt);
    r.spin -= r.spin * Math.min(1, (ground ? 4 : 0.35) * dt);
    r.a += r.spin * dt;
    r.limb += (Math.hypot(r.vx, r.vy) / 45 + Math.abs(r.spin) * 0.5 + (r.z > 0 ? 2 : 0)) * dt;
    // 높은 벽·건물·나무는 공중에서도 막고 튕김. 점프로 넘는 낮은 것만 그 위로 넘어감
    // 빠르게 날아가도 얇은 벽을 뚫지 않도록 잘게 나눠 움직임
    const skip = o => o.height <= HOP.clear && r.z + 4 >= o.height;
    const steps = Math.min(12, Math.max(1, Math.ceil(Math.hypot(r.vx, r.vy) * dt / 6)));
    for (let k = 0; k < steps; k++) {
      const nx = r.x + r.vx * dt / steps, ny = r.y + r.vy * dt / steps, p = { x: nx, y: ny };
      resolveCircle(p, 12, 0, skip);
      if (p.x !== nx || p.y !== ny) {
        const cx = p.x - nx, cy = p.y - ny, cl = Math.hypot(cx, cy) || 1, vn = (r.vx * cx + r.vy * cy) / cl;
        if (vn < 0) {
          r.vx -= 1.55 * vn * cx / cl; r.vy -= 1.55 * vn * cy / cl; r.spin += rand(-6, 6) - vn * 0.004 * (chance(0.5) ? 1 : -1);
          if (r.z > 0) r.vz = Math.min(r.vz, 0);   // 벽에 부딪히면 위로 더 솟지 않고 미끄러져 떨어짐
          if (-vn > 200) { Sfx.play('ragdoll', r.x, r.y, Math.min(1, -vn / 600), 700); if (inView(r.x, r.y, 40)) spawnP({ kind: 'smoke', x: p.x, y: p.y, vx: cx / cl * 60, vy: cy / cl * 60, drag: 3, life: 0.4, size: 5, size2: 16, alpha: 0.3, color: 'dust' }); }
        }
      }
      r.x = clamp(p.x, 20, WORLD - 20); r.y = clamp(p.y, 20, WORLD - 20);
    }
    if (ground && !wet && Math.hypot(r.vx, r.vy) > 150 && chance(dt * 9)) addDecal('blood', r.x, r.y, rand(8, 14));
    if (ground && Math.abs(r.vx) + Math.abs(r.vy) < 6 && Math.abs(r.spin) < 0.08) r.rest = true;
  }
  ragdolls.length = j;
}
