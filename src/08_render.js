// ================= 렌더링: 카메라 / 2D·2.5D 투영 / 에셋 / 지형 타일 =================
const cam = { x: WORLD / 2, y: WORLD / 2, scale: 1, shake: 0, sx: 0, sy: 0 };
const view = { x0: 0, y0: 0, x1: 0, y1: 0, yb: 0 };
// 기울어진 정사영: 화면y = (y - cy)·cosφ - z·sinφ
const P3 = { phi: 0, T: 0, cyk: 1, zk: 0, k3: 0 };
const PHI3 = 0.62;
const ASSETS = {};
const A = ASSETS;   // 하위 테스트/코드 호환 별칭
let patterns = {};
let vignetteCanvas = null;
const HELMET_COL = [null, '#7b875a', '#55657c', '#23272e'];
const VEST_COL = [null, '#93a06c', '#5d6f88', '#2a2f37'];
const PACK_COL = [null, '#8a6a45', '#5f6b4a', '#3d4450'];
const AMMO_GLOW = {};
for (const k of AMMO_KEYS) { const n = parseInt(AMMO[k].color.slice(1), 16); AMMO_GLOW[k] = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},0.4)`; }

function shake(a) { cam.shake = Math.max(cam.shake, a); }
function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }

// ---------- 사전 렌더링 에셋 ----------
function softSprite(size, c) {
  const cv = makeCanvas(size, size), g = cv.getContext('2d'), h = size / 2;
  const gr = g.createRadialGradient(h, h, 0, h, h, h);
  gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(0.45, `rgba(${c},0.6)`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return cv;
}
function glowSprite(size, inner, mid, outer) {
  const cv = makeCanvas(size, size), g = cv.getContext('2d'), h = size / 2;
  const gr = g.createRadialGradient(h, h, 0, h, h, h);
  gr.addColorStop(0, inner || 'rgba(255,255,240,1)'); gr.addColorStop(0.2, mid || 'rgba(255,225,140,0.85)');
  gr.addColorStop(0.5, outer || 'rgba(255,150,50,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return cv;
}
function fireSprite(size) {
  const cv = makeCanvas(size, size), g = cv.getContext('2d'), h = size / 2;
  const gr = g.createRadialGradient(h, h, 0, h, h, h);
  gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(0.35, 'rgba(255,170,60,0.9)');
  gr.addColorStop(0.7, 'rgba(220,70,20,0.5)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return cv;
}
function wrapDraw(S, x, y, pad, fn) {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    const xx = x + ox, yy = y + oy;
    if (xx < -pad || xx > S + pad || yy < -pad || yy > S + pad) continue;
    fn(xx, yy);
  }
}
function speckTile(S, base, n, cols, size) {
  const c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const x = Math.random() * S, y = Math.random() * S, s = rand(size[0], size[1]);
    g.fillStyle = pick(cols);
    wrapDraw(S, x, y, 4, (xx, yy) => g.fillRect(xx, yy, s, s));
  }
  return [c, g];
}
function blades(g, S, n, cols, len) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = Math.random() * S, y = Math.random() * S, a = -Math.PI / 2 + rand(-0.7, 0.7), L = rand(len[0], len[1]), col = pick(cols);
    wrapDraw(S, x, y, 10, (xx, yy) => { g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + Math.cos(a) * L, yy + Math.sin(a) * L); g.stroke(); });
  }
}
function softBlobs(g, S, n, cols, r) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * S, y = Math.random() * S, rr = rand(r[0], r[1]), col = pick(cols);
    wrapDraw(S, x, y, rr, (xx, yy) => { const gr = g.createRadialGradient(xx, yy, 0, xx, yy, rr); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(xx - rr, yy - rr, rr * 2, rr * 2); });
  }
}
function makeGrassTile() {
  const [c, g] = speckTile(256, '#6e9d47', 2400, ['rgba(40,80,25,0.1)', 'rgba(175,215,115,0.08)'], [1, 2.6]);
  softBlobs(g, 256, 8, ['rgba(40,80,25,0.10)', 'rgba(190,220,120,0.08)'], [20, 50]);
  blades(g, 256, 560, ['rgba(58,102,38,0.5)', 'rgba(145,195,92,0.45)'], [3, 7]);
  for (let i = 0; i < 12; i++) { const x = Math.random() * 256, y = Math.random() * 256, col = pick(['#fff6d6', '#ffd9ec', '#ffe680', '#d9ecff']); wrapDraw(256, x, y, 4, (xx, yy) => { g.fillStyle = col; circle(g, xx, yy, 1.4); g.fill(); }); }
  return c;
}
function makeForestTile() {
  const [c, g] = speckTile(256, '#4a7536', 2600, ['rgba(20,50,15,0.14)', 'rgba(120,160,70,0.08)'], [1, 2.8]);
  softBlobs(g, 256, 10, ['rgba(20,45,15,0.16)', 'rgba(90,70,40,0.12)'], [18, 46]);
  for (let i = 0; i < 70; i++) { const x = Math.random() * 256, y = Math.random() * 256, a = rand(0, TAU), col = pick(['#8a5a2b', '#a5682a', '#6b4a2b', '#c08a3a']); wrapDraw(256, x, y, 6, (xx, yy) => { g.save(); g.translate(xx, yy); g.rotate(a); g.fillStyle = col; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(0, 0, 3.2, 1.6, 0, 0, TAU); g.fill(); g.restore(); }); }
  blades(g, 256, 300, ['rgba(30,60,25,0.5)', 'rgba(110,150,70,0.4)', 'rgba(70,50,30,0.4)'], [3, 8]);
  return c;
}
function makeFarmTile() {
  const [c, g] = speckTile(256, '#8fa94e', 2200, ['rgba(70,90,30,0.1)', 'rgba(210,220,130,0.1)'], [1, 2.6]);
  softBlobs(g, 256, 6, ['rgba(150,120,70,0.14)', 'rgba(220,230,140,0.1)'], [20, 50]);
  blades(g, 256, 420, ['rgba(90,120,40,0.45)', 'rgba(190,205,110,0.45)'], [3, 7]);
  for (let i = 0; i < 10; i++) { const x = Math.random() * 256, y = Math.random() * 256; wrapDraw(256, x, y, 4, (xx, yy) => { g.fillStyle = '#ffe36b'; circle(g, xx, yy, 1.6); g.fill(); }); }
  return c;
}
function makeDirtTile() {
  const [c, g] = speckTile(256, '#8d825c', 2600, ['rgba(60,50,30,0.14)', 'rgba(190,180,140,0.1)', 'rgba(110,120,60,0.12)'], [1, 3]);
  softBlobs(g, 256, 9, ['rgba(110,95,60,0.2)', 'rgba(100,115,60,0.16)'], [18, 50]);
  blades(g, 256, 160, ['rgba(110,120,60,0.5)', 'rgba(150,140,90,0.4)'], [3, 6]);
  for (let i = 0; i < 26; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = rand(1.5, 3.5); wrapDraw(256, x, y, 5, (xx, yy) => { g.fillStyle = 'rgba(90,85,75,0.6)'; circle(g, xx, yy, r); g.fill(); }); }
  return c;
}
function makePaveTile(base, slab, stain) {
  const S = 256, [c, g] = speckTile(S, base, 2000, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.05)'], [1, 2.4]);
  softBlobs(g, S, stain, ['rgba(30,30,35,0.12)', 'rgba(60,50,40,0.1)'], [10, 34]);
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.5;
  for (let x = 0; x <= S; x += slab) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, S); g.stroke(); }
  for (let y = 0; y <= S; y += slab) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(S, y + 0.5); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.06)';
  for (let x = 1; x <= S; x += slab) { g.beginPath(); g.moveTo(x + 1.5, 0); g.lineTo(x + 1.5, S); g.stroke(); }
  return c;
}
function makeSandTile() {
  const S = 256, [c, g] = speckTile(S, '#d9bd84', 2600, ['rgba(150,110,60,0.12)', 'rgba(255,240,200,0.12)'], [1, 2.2]);
  g.lineWidth = 2.2;
  for (let k = 0; k < 14; k++) {
    const y0 = k * S / 14 + rand(-4, 4), amp = rand(3, 6), ph = rand(0, TAU);
    for (const [off, col] of [[0, 'rgba(255,236,190,0.35)'], [3, 'rgba(160,120,70,0.22)']]) {
      g.strokeStyle = col; g.beginPath();
      for (let x = 0; x <= S; x += 8) { const y = y0 + off + Math.sin(x / S * TAU * 2 + ph) * amp; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
  }
  return c;
}
function makeSnowTile() {
  const S = 256, [c, g] = speckTile(S, '#e9eff5', 1400, ['rgba(160,185,215,0.12)', 'rgba(255,255,255,0.6)'], [1, 2.4]);
  softBlobs(g, S, 12, ['rgba(170,195,225,0.16)', 'rgba(255,255,255,0.4)'], [20, 60]);
  for (let i = 0; i < 60; i++) { const x = Math.random() * S, y = Math.random() * S; wrapDraw(S, x, y, 3, (xx, yy) => { g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(xx, yy, 1.6, 1.6); }); }
  return c;
}
function makeAshTile() {
  const S = 256, [c, g] = speckTile(S, '#4a3f3b', 2400, ['rgba(20,14,12,0.18)', 'rgba(140,120,110,0.1)', 'rgba(90,70,60,0.15)'], [1, 3]);
  softBlobs(g, S, 10, ['rgba(25,18,16,0.25)', 'rgba(110,90,80,0.14)'], [20, 60]);
  g.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) { let x = Math.random() * S, y = Math.random() * S; g.strokeStyle = 'rgba(20,12,10,0.45)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rand(-22, 22); y += rand(-22, 22); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = Math.random() * S, y = Math.random() * S; wrapDraw(S, x, y, 3, (xx, yy) => { g.fillStyle = pick(['rgba(255,120,40,0.55)', 'rgba(255,180,80,0.4)']); g.fillRect(xx, yy, 1.8, 1.8); }); }
  return c;
}
function makeWoodTile() {
  const S = 64, c = makeCanvas(S, S), g = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    g.fillStyle = shadeHex('#a77b4f', randi(-14, 10)); g.fillRect(0, i * 16, S, 16);
    g.fillStyle = 'rgba(60,35,15,0.5)'; g.fillRect(0, i * 16 + 15, S, 1);
    const sx = (i * 23) % S; g.fillRect(sx, i * 16, 1, 16);
    g.strokeStyle = 'rgba(90,55,25,0.18)'; g.lineWidth = 1;
    for (let k = 0; k < 3; k++) { const y = i * 16 + rand(3, 13); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(20, y + rand(-2, 2), 44, y + rand(-2, 2), S, y); g.stroke(); }
  }
  return c;
}
function makeConcreteTile() {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#9b9c97'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { g.fillStyle = chance(0.5) ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, S, S);
  return c;
}
function makeFloorTile() {
  const S = 64, c = makeCanvas(S, S), g = c.getContext('2d');
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#d7d3c8' : '#c9c4b7'; g.fillRect(i * 32, j * 32, 32, 32); }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let k = 0; k <= 64; k += 32) { g.beginPath(); g.moveTo(k + 0.5, 0); g.lineTo(k + 0.5, S); g.moveTo(0, k + 0.5); g.lineTo(S, k + 0.5); g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(0,0,0,0.04)'; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  return c;
}
function makeEarthTile() {
  const [c] = speckTile(64, '#7a6447', 500, ['rgba(40,25,10,0.18)', 'rgba(200,170,110,0.14)', 'rgba(220,190,90,0.25)'], [1, 3]);
  return c;
}
function makeMetalTile() {
  const S = 32, c = makeCanvas(S, S), g = c.getContext('2d');
  g.fillStyle = '#6c737d'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(i * 8, 0, 3, S); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(i * 8 + 3, 0, 1, S); }
  return c;
}
function makePlankTile() {
  const S = 64, c = makeCanvas(S, S), g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = shadeHex('#8b6239', randi(-14, 12)); g.fillRect(i * 8, 0, 8, S); g.fillStyle = 'rgba(40,20,5,0.45)'; g.fillRect(i * 8 + 7, 0, 1, S); }
  return c;
}
function makeWheatTile() {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d');
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * S, y = Math.random() * S, a = -Math.PI / 2 + rand(-0.5, 0.5), L = rand(6, 13), col = pick(['#e8c45a', '#d9b04a', '#f4d77a', '#c99a3a', '#b88a30']);
    wrapDraw(S, x, y, 14, (xx, yy) => { g.strokeStyle = col; g.lineWidth = rand(1.4, 2.4); g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + Math.cos(a) * L, yy + Math.sin(a) * L); g.stroke(); g.fillStyle = col; g.beginPath(); g.ellipse(xx + Math.cos(a) * L, yy + Math.sin(a) * L, 1.8, 3.2, a + Math.PI / 2, 0, TAU); g.fill(); });
  }
  return c;
}
function makeIceTile() {
  const S = 256, [c, g] = speckTile(S, '#bfe0f2', 600, ['rgba(255,255,255,0.4)', 'rgba(120,170,210,0.15)'], [1, 3]);
  softBlobs(g, S, 10, ['rgba(255,255,255,0.35)', 'rgba(130,180,220,0.2)'], [20, 60]);
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { let x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rand(-30, 30); y += rand(-30, 30); g.lineTo(x, y); } g.stroke(); }
  return c;
}
function makeTreeSprite(v, kind) {
  const S = 240, c = makeCanvas(S, S), g = c.getContext('2d'), cx = S / 2, R = S * 0.45;
  if (kind === 'oak') {
    const deep = ['#1f4d21', '#275a24', '#1d4429'][v];
    const base = ['#2e6d2d', '#3a7c33', '#296037'][v];
    const mid = ['#428c3a', '#4e9b41', '#3b8248'][v];
    const light = ['#69b54e', '#76c257', '#5aa660'][v];
    const outer = [], inner = [];
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + rand(-0.18, 0.18); outer.push([cx + Math.cos(a) * R * 0.56, cx + Math.sin(a) * R * 0.56, R * rand(0.36, 0.46)]); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rand(-0.22, 0.22); inner.push([cx + Math.cos(a) * R * 0.28, cx + Math.sin(a) * R * 0.28, R * rand(0.28, 0.36)]); }
    g.fillStyle = 'rgba(8,22,8,0.46)'; for (const l of outer) { circle(g, l[0] + 4, l[1] + 5, l[2]); g.fill(); }
    g.fillStyle = deep; for (const l of outer) { circle(g, l[0], l[1], l[2]); g.fill(); }
    g.fillStyle = base;
    for (const l of outer) { circle(g, l[0] - 2, l[1] - 2, l[2] * 0.88); g.fill(); }
    circle(g, cx, cx, R * 0.56); g.fill();
    g.fillStyle = mid; for (const l of inner) { circle(g, l[0] - 2, l[1] - 2, l[2]); g.fill(); }
    circle(g, cx - 2, cx - 2, R * 0.34); g.fill();
    // 햇빛이 닿는 좌상단 잎 다발 하이라이트 & 잎 틈새 음영
    g.fillStyle = light;
    for (let i = 0; i < 18; i++) {
      const a = rand(-Math.PI * 0.95, Math.PI * 0.35), d = rand(R * 0.06, R * 0.58);
      const lx = cx + Math.cos(a) * d - R * 0.08, ly = cx + Math.sin(a) * d - R * 0.08;
      circle(g, lx, ly, rand(R * 0.07, R * 0.14)); g.fill();
    }
    g.strokeStyle = 'rgba(12,34,12,0.38)'; g.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) { const l = inner[i]; g.beginPath(); g.arc(l[0], l[1], l[2] * 0.82, 0.4, 2.2); g.stroke(); }
  } else if (kind === 'palm') {
    // 야자수: 아래층 진한 잎 + 위층 밝은 잎 2단 패스 + 중앙 갈매기 잎맥 + 코코넛 열매
    const n = 8 + (v % 2), rot = rand(0, TAU), cols = ['#388235', '#49983f', '#2e7130', '#58a847'];
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < n; i++) {
        if ((i % 2) !== layer) continue;
        const a = rot + i / n * TAU + rand(-0.1, 0.1), L = R * rand(layer ? 0.84 : 0.9, 1.0), w = R * (layer ? 0.19 : 0.21);
        g.save(); g.translate(cx + 3, cx + 4); g.rotate(a);
        g.fillStyle = 'rgba(8,24,10,0.36)';
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.48, -w, L, 0); g.quadraticCurveTo(L * 0.48, w * 0.8, 0, 0); g.fill();
        g.restore();
        g.save(); g.translate(cx, cx); g.rotate(a);
        g.fillStyle = cols[(i + layer) % cols.length];
        g.beginPath();
        g.moveTo(0, 0);
        for (let k = 1; k <= 6; k++) {
          const t = k / 6, px = L * t, env = Math.sin(t * Math.PI) * w;
          g.lineTo(px - L * 0.03, -env * 0.72);
          g.lineTo(px, -env * 1.08);
        }
        g.lineTo(L, 0);
        for (let k = 6; k >= 1; k--) {
          const t = k / 6, px = L * t, env = Math.sin(t * Math.PI) * w * 0.92;
          g.lineTo(px, env * 1.05);
          g.lineTo(px - L * 0.03, env * 0.68);
        }
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(18,52,18,0.65)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -w * 0.12, L * 0.96, 0); g.stroke();
        g.strokeStyle = 'rgba(205,235,140,0.22)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(L * 0.08, -1); g.quadraticCurveTo(L * 0.48, -w * 0.24, L * 0.86, -1); g.stroke();
        g.restore();
      }
    }
    for (let i = 0; i < 3; i++) {
      const bx = cx + Math.cos(i * 2.1 + 0.4) * R * 0.1, by = cx + Math.sin(i * 2.1 + 0.4) * R * 0.1;
      g.fillStyle = '#5a3c20'; circle(g, bx, by, R * 0.085); g.fill();
      g.fillStyle = '#8b6239'; circle(g, bx - 1.5, by - 1.5, R * 0.032); g.fill();
    }
  } else {
    // 침엽수(소나무·설송): 11갈래 잔가지 단차 + 단차별 그림자 + 실제 가지 끝 눈 덮임
    const snow = kind === 'snowpine';
    const tiers = [[1, '#194226', '#215230'], [0.78, '#225331', '#2c683c'], [0.56, '#2a6338', '#387b47'], [0.34, '#367543', '#499356']];
    for (const [k, darkCol, col] of tiers) {
      const n = 11, rot = rand(0, TAU);
      g.fillStyle = 'rgba(6,18,10,0.34)'; g.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = (i % 2 ? 0.58 : 1) * R * k; g.lineTo(cx + 3 + Math.cos(a) * rr, cx + 4 + Math.sin(a) * rr); }
      g.closePath(); g.fill();
      g.fillStyle = darkCol; g.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = (i % 2 ? 0.6 : 1) * R * k; g.lineTo(cx + Math.cos(a) * rr, cx + Math.sin(a) * rr); }
      g.closePath(); g.fill();
      g.fillStyle = col; g.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = (i % 2 ? 0.54 : 0.94) * R * k; g.lineTo(cx - 1.5 + Math.cos(a) * rr, cx - 1.5 + Math.sin(a) * rr); }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1.6; g.stroke();
      if (snow) {
        g.fillStyle = 'rgba(240,248,255,0.9)';
        for (let i = 0; i < n; i++) {
          const a = rot + i / n * TAU, tip = R * k * 0.92, midR = R * k * 0.64;
          const aL = a - 0.13, aR = a + 0.13;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * tip, cx + Math.sin(a) * tip);
          g.lineTo(cx + Math.cos(aL) * midR, cx + Math.sin(aL) * midR);
          g.quadraticCurveTo(cx + Math.cos(a) * midR * 0.85, cx + Math.sin(a) * midR * 0.85, cx + Math.cos(aR) * midR, cx + Math.sin(aR) * midR);
          g.closePath(); g.fill();
        }
      }
    }
    g.fillStyle = snow ? '#f6fbff' : '#589c59'; circle(g, cx, cx, R * 0.11); g.fill();
  }
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createRadialGradient(cx - R * 0.28, cx - R * 0.28, R * 0.15, cx, cx, R * 1.08);
  gr.addColorStop(0, 'rgba(255,255,215,0.16)'); gr.addColorStop(1, 'rgba(0,22,0,0.44)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'source-over';
  return c;
}
function makeBushSprite(v) {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d'), cx = S / 2, R = S * 0.42;
  const base = ['#3f8a3a', '#4b9340', '#8a8a4a', '#4a7a52'][v], light = ['#74c25e', '#86c95f', '#c4b56a', '#9fc7a5'][v];
  const lobes = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rand(-0.3, 0.3); lobes.push([cx + Math.cos(a) * R * 0.5, cx + Math.sin(a) * R * 0.5, R * rand(0.45, 0.55)]); }
  lobes.push([cx, cx, R * 0.6]);
  g.fillStyle = base; for (const l of lobes) { circle(g, l[0], l[1], l[2]); g.fill(); }
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU), d = rand(0, R * 0.6); g.fillStyle = `rgba(${chance(0.5) ? '130,205,100' : '40,90,35'},0.35)`; circle(g, cx + Math.cos(a) * d, cx + Math.sin(a) * d, rand(4, 9)); g.fill(); }
  g.globalCompositeOperation = 'source-atop';
  const gr = g.createRadialGradient(cx - R * 0.3, cx - R * 0.3, R * 0.1, cx, cx, R * 1.1);
  gr.addColorStop(0, light); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,30,0,0.4)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'source-over';
  if (v === 1) for (let i = 0; i < 6; i++) { const a = rand(0, TAU), d = rand(R * 0.2, R * 0.7); g.fillStyle = '#d64545'; circle(g, cx + Math.cos(a) * d, cx + Math.sin(a) * d, 2.4); g.fill(); }
  if (v === 3) for (let i = 0; i < 9; i++) { const a = rand(0, TAU), d = rand(0, R * 0.6); g.fillStyle = 'rgba(250,253,255,0.9)'; circle(g, cx + Math.cos(a) * d, cx + Math.sin(a) * d, rand(4, 8)); g.fill(); }
  return c;
}
function makeCrateSprite(mil) {
  const c = makeCanvas(92, 92), g = c.getContext('2d'); g.scale(2, 2);
  const dark = mil ? '#3f4a2e' : '#7a4f26', mid = mil ? '#5f6e41' : '#b07a3f';
  g.fillStyle = dark; rrect(g, 0, 0, 46, 46, 3); g.fill();
  g.fillStyle = mid; g.fillRect(4, 4, 38, 38);
  g.strokeStyle = 'rgba(30,25,15,0.45)'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(4, 4 + i * 9.5); g.lineTo(42, 4 + i * 9.5); g.stroke(); }
  if (mil) { g.fillStyle = '#e8e0b0'; g.font = `900 9px ${FONT}`; g.textAlign = 'center'; g.fillText('AMMO', 23, 26); g.strokeStyle = dark; g.lineWidth = 3; g.strokeRect(6, 6, 34, 34); }
  else { g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.moveTo(6, 6); g.lineTo(40, 40); g.moveTo(40, 6); g.lineTo(6, 40); g.stroke(); }
  g.strokeStyle = 'rgba(255,220,160,0.25)'; g.lineWidth = 1; g.strokeRect(4.5, 4.5, 37, 37);
  g.fillStyle = '#2a2017'; for (const p of [[7, 7], [39, 7], [7, 39], [39, 39]]) { circle(g, p[0], p[1], 1.3); g.fill(); }
  return c;
}
function makeBarrelSprite() {
  const S = 88, c = makeCanvas(S, S), g = c.getContext('2d'); g.translate(S / 2, S / 2); g.scale(2, 2);
  const gr = g.createRadialGradient(-6, -6, 2, 0, 0, 21);
  gr.addColorStop(0, '#ff6b5b'); gr.addColorStop(0.7, '#c0392b'); gr.addColorStop(1, '#7d1f16');
  g.fillStyle = gr; circle(g, 0, 0, 20); g.fill();
  g.strokeStyle = '#5e1610'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; circle(g, 0, 0, 14); g.stroke();
  g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -8); g.lineTo(7.5, 5.5); g.lineTo(-7.5, 5.5); g.closePath(); g.fill();
  g.fillStyle = '#222'; g.fillRect(-1, -3.5, 2, 5); g.fillRect(-1, 2.6, 2, 1.6);
  g.fillStyle = '#8a2a20'; circle(g, 10, -9, 3); g.fill();
  return c;
}
function makeBloodSprite() {
  const S = 64, c = makeCanvas(S, S), g = c.getContext('2d');
  for (let i = 0; i < 9; i++) { const a = rand(0, TAU), d = rand(0, 18); g.fillStyle = `rgba(${randi(110, 140)},12,14,${rand(0.5, 0.8)})`; circle(g, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, rand(4, 11)); g.fill(); }
  for (let i = 0; i < 10; i++) { const a = rand(0, TAU), d = rand(18, 30); g.fillStyle = 'rgba(120,10,12,0.6)'; circle(g, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, rand(1, 2.6)); g.fill(); }
  return c;
}
function makeScorchSprite(col, n) {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d');
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), d = rand(0, 22), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = rand(26, 44);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  return c;
}
function makeCraterSprite() {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d');
  let gr = g.createRadialGradient(64, 64, 10, 64, 64, 62); gr.addColorStop(0, 'rgba(30,22,18,0.75)'); gr.addColorStop(0.6, 'rgba(60,45,35,0.45)'); gr.addColorStop(0.85, 'rgba(120,100,80,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(150,130,110,0.35)'; g.lineWidth = 4; circle(g, 64, 64, 40); g.stroke();
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU), d = rand(42, 58); g.fillStyle = 'rgba(70,55,45,0.5)'; circle(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, rand(2, 5)); g.fill(); }
  gr = g.createRadialGradient(64, 64, 0, 64, 64, 20); gr.addColorStop(0, 'rgba(255,120,40,0.5)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return c;
}
function buildAssets() {
  A.soft = softSprite(64, [255, 255, 255]);
  A.dark = softSprite(64, [92, 88, 84]);
  A.gray = softSprite(64, [208, 211, 216]);
  A.dust = softSprite(64, [196, 178, 140]);
  A.snowP = softSprite(64, [240, 246, 252]);
  A.red = softSprite(64, [235, 62, 50]);
  A.glow = glowSprite(128);
  A.cyan = glowSprite(128, 'rgba(240,255,255,1)', 'rgba(140,240,255,0.85)', 'rgba(60,180,255,0.35)');
  A.purple = glowSprite(128, 'rgba(255,240,255,1)', 'rgba(220,160,255,0.85)', 'rgba(140,80,255,0.35)');
  A.fire = fireSprite(64);
  const T = {
    grass: makeGrassTile(), forest: makeForestTile(), farmgrass: makeFarmTile(), dirt: makeDirtTile(),
    pavement: makePaveTile('#9c9e9c', 64, 8), port: makePaveTile('#80858a', 128, 22), sand: makeSandTile(), snow: makeSnowTile(), ash: makeAshTile(),
  };
  A.ground = T;
  A.wood = makeWoodTile(); A.concrete = makeConcreteTile(); A.metal = makeMetalTile(); A.planks = makePlankTile();
  A.tile = makeFloorTile(); A.earth = makeEarthTile(); A.wheat = makeWheatTile(); A.ice = makeIceTile();
  A.trees = { oak: [0, 1, 2].map(v => makeTreeSprite(v, 'oak')), pine: [0, 1].map(v => makeTreeSprite(v, 'pine')), snowpine: [0, 1].map(v => makeTreeSprite(v, 'snowpine')), palm: [0, 1].map(v => makeTreeSprite(v, 'palm')) };
  A.bushes = [0, 1, 2, 3].map(makeBushSprite);
  A.crate = makeCrateSprite(false); A.crateMil = makeCrateSprite(true); A.barrel = makeBarrelSprite();
  A.blood = [0, 1, 2].map(makeBloodSprite);
  A.scorch = makeScorchSprite('rgba(28,22,16,0.2)', 14);
  A.burn = makeScorchSprite('rgba(20,30,40,0.22)', 8);
  A.crater = makeCraterSprite();
  patterns = {};
}
function pat(name) { if (!patterns[name]) patterns[name] = ctx.createPattern(A[name], 'repeat'); return patterns[name]; }

// ---------- 지붕 ----------
function buildRoof(b) {
  if (!b.roofStyle) return null;
  const pad = 8, sc = 0.8, W2 = b.w + pad * 2, H2 = b.h + pad * 2;
  const c = makeCanvas(W2 * sc, H2 * sc), g = c.getContext('2d'); g.scale(sc, sc);
  const col = b.roofColor, horiz = b.w >= b.h, rng = mulberry((b.seed * 1e9) | 0);
  g.fillStyle = shadeHex(col, -48); rrect(g, 0, 0, W2, H2, 7); g.fill();
  g.fillStyle = col; rrect(g, 3, 3, W2 - 6, H2 - 6, 5); g.fill();
  g.save(); rrect(g, 3, 3, W2 - 6, H2 - 6, 5); g.clip();
  const st = b.roofStyle;
  if (st === 'gable') {
    if (horiz) {
      g.fillStyle = shadeHex(col, 16); g.fillRect(0, 0, W2, H2 / 2);
      g.fillStyle = shadeHex(col, -16); g.fillRect(0, H2 / 2, W2, H2 / 2);
      g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 2;
      for (let y = 14; y < H2; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(W2, y); g.stroke(); }
      g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.1)';
      for (let y = 0; y < H2; y += 14) for (let x = (y / 14) % 2 ? 11 : 0; x < W2; x += 22) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke(); }
      g.fillStyle = shadeHex(col, -55); g.fillRect(0, H2 / 2 - 4, W2, 8);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, H2 / 2 - 4, W2, 2);
    } else {
      g.fillStyle = shadeHex(col, 16); g.fillRect(0, 0, W2 / 2, H2);
      g.fillStyle = shadeHex(col, -16); g.fillRect(W2 / 2, 0, W2 / 2, H2);
      g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 2;
      for (let x = 14; x < W2; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H2); g.stroke(); }
      g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.1)';
      for (let x = 0; x < W2; x += 14) for (let y = (x / 14) % 2 ? 11 : 0; y < H2; y += 22) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y); g.stroke(); }
      g.fillStyle = shadeHex(col, -55); g.fillRect(W2 / 2 - 4, 0, 8, H2);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(W2 / 2 - 4, 0, 2, H2);
    }
    const cxp = rng() < 0.5 ? W2 * 0.22 : W2 * 0.72, cyp = rng() < 0.5 ? H2 * 0.25 : H2 * 0.68;
    g.fillStyle = '#5b4b44'; g.fillRect(cxp - 13, cyp - 13, 26, 26); g.fillStyle = '#2b2522'; g.fillRect(cxp - 8, cyp - 8, 16, 16);
    if (b.region && b.region.biome === 'snow') { g.fillStyle = 'rgba(245,250,255,0.75)'; for (let i = 0; i < 26; i++) { circle(g, rng() * W2, rng() * H2, 10 + rng() * 26); g.fill(); } }
  } else if (st === 'metal' || st === 'container') {
    const step = st === 'metal' ? 10 : 8;
    if (horiz) for (let x = 0; x < W2; x += step) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x, 0, step / 2, H2); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + step / 2, 0, 1, H2); }
    else for (let y = 0; y < H2; y += step) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(0, y, W2, step / 2); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y + step / 2, W2, 1); }
    if (st === 'metal') {
      g.fillStyle = 'rgba(170,215,235,0.45)';
      const n = 3;
      for (let i = 0; i < n; i++) { if (horiz) g.fillRect(W2 * (i + 0.6) / (n + 0.2) - 22, H2 / 2 - 34, 44, 68); else g.fillRect(W2 / 2 - 34, H2 * (i + 0.6) / (n + 0.2) - 22, 68, 44); }
      if (b.type === 'hangar') { g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `900 ${Math.round(Math.min(W2, H2) * 0.22)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(1 + ((b.seed * 9) | 0)).padStart(2, '0'), W2 / 2, H2 / 2); }
    } else {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      if (horiz) g.fillRect(W2 * 0.35, H2 / 2 - 6, W2 * 0.3, 12); else g.fillRect(W2 / 2 - 6, H2 * 0.35, 12, H2 * 0.3);
    }
  } else if (st === 'flat') {
    // 평지붕: 파라펫, 실외기, 채광창
    g.fillStyle = shadeHex(col, -8); g.fillRect(10, 10, W2 - 20, H2 - 20);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
    for (let x = 10; x < W2 - 10; x += 40) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, H2 - 10); g.stroke(); }
    for (let y = 10; y < H2 - 10; y += 40) { g.beginPath(); g.moveTo(10, y); g.lineTo(W2 - 10, y); g.stroke(); }
    const n = 2 + ((rng() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const w = 34 + rng() * 26, h = 26 + rng() * 16, x = 24 + rng() * (W2 - 48 - w), y = 24 + rng() * (H2 - 48 - h);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 4, y + 5, w, h);
      g.fillStyle = '#b7bcc2'; g.fillRect(x, y, w, h); g.fillStyle = '#8d939a'; circle(g, x + w / 2, y + h / 2, Math.min(w, h) * 0.34); g.fill();
      g.strokeStyle = '#5d636a'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + w / 2 - Math.min(w, h) * 0.3, y + h / 2 + k * 3); g.lineTo(x + w / 2 + Math.min(w, h) * 0.3, y + h / 2 + k * 3); g.stroke(); }
    }
    if (b.glass) { g.fillStyle = 'rgba(150,200,230,0.5)'; g.fillRect(W2 / 2 - 50, H2 / 2 - 50, 100, 100); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.strokeRect(W2 / 2 - 50, H2 / 2 - 50, 100, 100); g.beginPath(); g.moveTo(W2 / 2, H2 / 2 - 50); g.lineTo(W2 / 2, H2 / 2 + 50); g.moveTo(W2 / 2 - 50, H2 / 2); g.lineTo(W2 / 2 + 50, H2 / 2); g.stroke(); }
    if (b.type === 'apartment' || b.type === 'office') { g.fillStyle = '#e8e8e8'; g.beginPath(); g.arc(W2 - 46, 46, 22, 0, TAU); g.fill(); g.fillStyle = '#c0392b'; g.font = `900 26px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', W2 - 46, 47); }
    if (b.type === 'gas') { g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `900 ${Math.round(Math.min(W2, H2) * 0.16)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.type === 'gas' ? 'GAS' : 'MART', W2 / 2, H2 / 2); }
    g.strokeStyle = shadeHex(col, -35); g.lineWidth = 10; g.strokeRect(5, 5, W2 - 10, H2 - 10);
  } else if (st === 'command') {
    bakeCommandRoof(g, W2, H2, col);
  } else if (st === 'bunker') {
    g.fillStyle = '#4f5449'; g.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 22; i++) { g.fillStyle = pick(['rgba(70,80,50,0.6)', 'rgba(110,100,70,0.5)', 'rgba(40,45,35,0.5)']); circle(g, rng() * W2, rng() * H2, 14 + rng() * 30); g.fill(); }
    for (const [x, y] of [[0.25, 0.3], [0.75, 0.7]]) { g.fillStyle = '#2b2e28'; circle(g, W2 * x, H2 * y, 13); g.fill(); g.fillStyle = '#6b6e66'; circle(g, W2 * x, H2 * y, 8); g.fill(); }
  } else {
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
    if (horiz) for (let x = 12; x < W2; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H2); g.stroke(); }
    else for (let y = 12; y < H2; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W2, y); g.stroke(); }
  }
  const gr = g.createLinearGradient(0, 0, W2, H2); gr.addColorStop(0, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0.14)');
  g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 3; rrect(g, 1.5, 1.5, W2 - 3, H2 - 3, 6); g.stroke();
  return c;
}

// ---------- 지형 타일 캐시 ----------
const TILE_LOD = [{ span: 512, res: 1 }, { span: 1024, res: 0.375 }];
const tileCache = new Map();
let tileScratch = null, tileAccum = null, tileFrame = 0, tileNeed = 0, tileLod = 0;
const GROUND_PAT = { volcano: 'ash', plains: 'grass', forest: 'forest', city: 'pavement', military: 'dirt', port: 'port', farm: 'farmgrass', desert: 'sand', snow: 'snow' };
function buildBiomeMasks() {
  const N = BG_N;
  world.masks = BIOME_KEYS.map((k, bi) => {
    const c = makeCanvas(N, N), g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data, w = world.bw[bi];
    let any = false;
    for (let i = 0; i < N * N; i++) { const a = Math.round(w[i] * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = a; if (a > 2) any = true; }
    g.putImageData(img, 0, 0);
    return any ? c : null;
  });
}
function biomeWeightIn(bi, x0, y0, x1, y1) {
  const N = BG_N, w = world.bw[bi];
  const i0 = clamp(Math.floor(x0 / BG_CELL) - 1, 0, N - 1), i1 = clamp(Math.floor(x1 / BG_CELL) + 1, 0, N - 1);
  const j0 = clamp(Math.floor(y0 / BG_CELL) - 1, 0, N - 1), j1 = clamp(Math.floor(y1 / BG_CELL) + 1, 0, N - 1);
  let m = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (w[j * N + i] > m) m = w[j * N + i];
  return m;
}
function roadPath(g, rd) { g.beginPath(); g.moveTo(rd.pts[0].x, rd.pts[0].y); for (let i = 1; i < rd.pts.length; i++) g.lineTo(rd.pts[i].x, rd.pts[i].y); }
// 호수 물 (가장자리 얕은 띠 + 안쪽). 강을 그린 뒤 한 번 더 덮어 강이 호수 안까지 그려지지 않게 함
function lakeWater(g, l) {
  lakePath(g, l, 10); g.fillStyle = l.frozen ? '#a9cfe4' : '#4f97c8'; g.fill();
  lakePath(g, l, 0);
  if (l.frozen) { g.save(); g.clip(); g.fillStyle = g.createPattern(A.ice, 'repeat'); g.fill(); g.restore(); }
  else { const gr = g.createRadialGradient(l.x, l.y, l.R * 0.1, l.x, l.y, l.R * 1.1); gr.addColorStop(0, '#1f5b93'); gr.addColorStop(1, '#3a84bd'); g.fillStyle = gr; g.fill(); }
}
function lakePath(g, l, add) {
  g.beginPath();
  for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = lakeRad(l, a) + add; if (i === 0) g.moveTo(l.x + Math.cos(a) * r, l.y + Math.sin(a) * r); else g.lineTo(l.x + Math.cos(a) * r, l.y + Math.sin(a) * r); }
  g.closePath();
}
const RIVER_LAYERS = [[46, '#c9b47e', 1], [22, '#a39d6b', 1], [6, '#4f97c8', 1], [0, '#3479b3', 0.7], [0, '#2b6aa2', 0.4]];
function bakeTile(lod, tx, ty) {
  const L = TILE_LOD[lod], span = L.span, px = Math.round(span * L.res), x0 = tx * span, y0 = ty * span, x1 = x0 + span, y1 = y0 + span;
  const c = makeCanvas(px, px), g = c.getContext('2d');
  if (!tileScratch || tileScratch.width !== px) { tileScratch = makeCanvas(px, px); tileAccum = makeCanvas(px, px); }
  const sg = tileScratch.getContext('2d'), ag = tileAccum.getContext('2d');
  const toW = gg => gg.setTransform(L.res, 0, 0, L.res, -x0 * L.res, -y0 * L.res);
  // 1) 바이옴 혼합 (가중치 합 = 1 이므로 가산 합성으로 정확히 블렌딩)
  ag.setTransform(1, 0, 0, 1, 0, 0); ag.globalCompositeOperation = 'source-over'; ag.clearRect(0, 0, px, px);
  for (let bi = 0; bi < BIOME_KEYS.length; bi++) {
    if (!world.masks[bi] || biomeWeightIn(bi, x0, y0, x1, y1) < 0.004) continue;
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, px, px);
    toW(sg); sg.fillStyle = sg.createPattern(A.ground[GROUND_PAT[BIOME_KEYS[bi]]], 'repeat'); sg.fillRect(x0, y0, span, span);
    sg.globalCompositeOperation = 'destination-in'; sg.imageSmoothingEnabled = true;
    sg.drawImage(world.masks[bi], x0 / BG_CELL, y0 / BG_CELL, span / BG_CELL, span / BG_CELL, x0, y0, span, span);
    ag.globalCompositeOperation = 'lighter'; ag.drawImage(tileScratch, 0, 0);
  }
  g.fillStyle = '#6c9b48'; g.fillRect(0, 0, px, px);
  g.drawImage(tileAccum, 0, 0);
  toW(g);
  // 2) 큰 얼룩 (전역 격자에서 결정되어 타일 경계가 이어짐)
  const BC = 320;
  for (let j = Math.floor((y0 - 200) / BC); j <= Math.floor((y1 + 200) / BC); j++) for (let i = Math.floor((x0 - 200) / BC); i <= Math.floor((x1 + 200) / BC); i++) {
    const h1 = vhash(i, j, world.seed + 101), h2 = vhash(i, j, world.seed + 202), h3 = vhash(i, j, world.seed + 303);
    const bx = (i + h1) * BC, by = (j + h2) * BC, r = 90 + h3 * 150;
    const bio = BIOMES[biomeAt(clamp(bx, 0, WORLD - 1), clamp(by, 0, WORLD - 1))];
    const dark = h3 < 0.5, rgb = hexRgb(bio.color);
    const col = dark ? `rgba(${rgb[0] * 0.6 | 0},${rgb[1] * 0.6 | 0},${rgb[2] * 0.6 | 0},0.13)` : `rgba(${Math.min(255, rgb[0] * 1.2) | 0},${Math.min(255, rgb[1] * 1.2) | 0},${Math.min(255, rgb[2] * 1.15) | 0},0.1)`;
    const gr = g.createRadialGradient(bx, by, 0, bx, by, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(bx - r, by - r, r * 2, r * 2);
  }
  const hit = (bx0, by0, bx1, by1, pad) => !(bx1 + pad < x0 || bx0 - pad > x1 || by1 + pad < y0 || by0 - pad > y1);
  // 3) 밀밭 바닥
  for (const f of world.fields) if (hit(f.x, f.y, f.x + f.w, f.y + f.h, 20)) {
    g.fillStyle = '#b8963f'; g.fillRect(f.x - 8, f.y - 8, f.w + 16, f.h + 16);
    g.fillStyle = '#d6b45a'; g.fillRect(f.x, f.y, f.w, f.h);
    g.strokeStyle = 'rgba(120,90,30,0.35)'; g.lineWidth = 5;
    for (let k = 14; k < (f.rows ? f.h : f.w); k += 22) { g.beginPath(); if (f.rows) { g.moveTo(f.x, f.y + k); g.lineTo(f.x + f.w, f.y + k); } else { g.moveTo(f.x + k, f.y); g.lineTo(f.x + k, f.y + f.h); } g.stroke(); }
  }
  // 4) 호수
  for (const l of world.lakes) if (hit(l.x - l.R * 1.3, l.y - l.R * 1.3, l.x + l.R * 1.3, l.y + l.R * 1.3, 60)) {
    lakePath(g, l, 34); g.fillStyle = l.frozen ? 'rgba(235,242,250,0.9)' : '#cdb985'; g.fill();
    lakeWater(g, l);
  }
  const RG = world.ring;
  if (RG && hit(RG.x - RG.r1 - 60, RG.y - RG.r1 - 60, RG.x + RG.r1 + 60, RG.y + RG.r1 + 60, 0)) {
    const ann = (a, b) => { g.beginPath(); g.arc(RG.x, RG.y, b, 0, TAU); g.arc(RG.x, RG.y, Math.max(1, a), 0, TAU, true); };
    ann(RG.r0 - 34, RG.r1 + 34); g.fillStyle = '#cdb985'; g.fill();
    ann(RG.r0 - 10, RG.r1 + 10); g.fillStyle = '#4f97c8'; g.fill();
    ann(RG.r0, RG.r1); const gr = g.createRadialGradient(RG.x, RG.y, RG.r0, RG.x, RG.y, RG.r1); gr.addColorStop(0, '#3a84bd'); gr.addColorStop(0.5, '#1f5b93'); gr.addColorStop(1, '#3a84bd'); g.fillStyle = gr; g.fill();
  }
  for (const l of world.lava) if (hit(l.x - l.R * 1.4, l.y - l.R * 1.4, l.x + l.R * 1.4, l.y + l.R * 1.4, 40)) {
    lakePath(g, l, 38); g.fillStyle = '#231816'; g.fill();
    lakePath(g, l, 14); g.fillStyle = '#7a2410'; g.fill();
    lakePath(g, l, 0); const gr = g.createRadialGradient(l.x, l.y, l.R * 0.1, l.x, l.y, l.R * 1.1); gr.addColorStop(0, '#ffe08a'); gr.addColorStop(0.45, '#ff8a1c'); gr.addColorStop(1, '#c2360e'); g.fillStyle = gr; g.fill();
    g.save(); lakePath(g, l, 0); g.clip(); g.strokeStyle = 'rgba(60,20,10,0.55)'; g.lineWidth = 5;
    const rr = mulberry((l.x * 7 + l.y * 13) | 0);
    for (let k = 0; k < 10; k++) { let x = l.x + (rr() - 0.5) * l.R * 1.6, y = l.y + (rr() - 0.5) * l.R * 1.6; g.beginPath(); g.moveTo(x, y); for (let m = 0; m < 4; m++) { x += (rr() - 0.5) * 50; y += (rr() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
    g.restore();
  }
  // 5) 강
  g.lineCap = 'round'; g.lineJoin = 'round';
  const rs = world.river.segs.filter(s => hit(s.x0, s.y0, s.x1, s.y1, 60));
  for (const [add, col, mul] of RIVER_LAYERS) {
    g.strokeStyle = col;
    for (const s of rs) { g.lineWidth = ((s.a.w + s.b.w) / 2) * mul + add; g.beginPath(); g.moveTo(s.a.x, s.a.y); g.lineTo(s.b.x, s.b.y); g.stroke(); }
  }
  // 강이 흘러드는 호수는 물을 다시 덮어 이음매를 자연스럽게 (모래 둑은 강이 뚫고 들어온 모양)
  if (rs.length) for (const l of world.lakes) if (l.river && hit(l.x - l.R * 1.3, l.y - l.R * 1.3, l.x + l.R * 1.3, l.y + l.R * 1.3, 60)) lakeWater(g, l);
  // 5.5) 바다 · 해변 (강 하구를 가로지르는 해안 조각은 그리지 않음)
  drawCoast(g, x0, y0, x1, y1, tileScratch, toW);
  toW(g); if (world.landF && (x1 > WORLD || y1 > WORLD)) { g.fillStyle = SEA_COL; if (x1 > WORLD) g.fillRect(WORLD, y0, x1 - WORLD, span); if (y1 > WORLD) g.fillRect(x0, WORLD, span, y1 - WORLD); }   // 월드 밖은 바다
  // 6) 도로
  const roads = world.roads.filter(rd => hit(rd.bb[0], rd.bb[1], rd.bb[2], rd.bb[3], 120));
  for (const rd of roads) if (rd.kind === 'dirt') {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(90,70,45,0.35)'; g.lineWidth = rd.w + 26; roadPath(g, rd); g.stroke();
    g.strokeStyle = '#9a8158'; g.lineWidth = rd.w; roadPath(g, rd); g.stroke();
    g.strokeStyle = 'rgba(70,52,32,0.45)'; g.lineWidth = 9;
    for (const side of [-1, 1]) { g.beginPath(); for (let i = 0; i < rd.pts.length; i++) { const a = rd.pts[Math.max(0, i - 1)], b = rd.pts[Math.min(rd.pts.length - 1, i + 1)], an = Math.atan2(b.y - a.y, b.x - a.x), o = 22 * side, x = rd.pts[i].x - Math.sin(an) * o, y = rd.pts[i].y + Math.cos(an) * o; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
  }
  for (const rd of roads) if (rd.kind === 'street') { g.strokeStyle = '#b4b6b3'; g.lineWidth = rd.w + 70; g.lineCap = 'square'; roadPath(g, rd); g.stroke(); }
  for (const rd of roads) { if (rd.kind === 'dirt') continue; g.strokeStyle = rd.kind === 'street' ? '#7d8080' : 'rgba(60,55,50,0.55)'; g.lineWidth = rd.w + (rd.kind === 'street' ? 12 : 22); g.lineCap = rd.kind === 'street' ? 'square' : 'round'; roadPath(g, rd); g.stroke(); }
  for (const rd of roads) { if (rd.kind === 'dirt') continue; g.strokeStyle = '#4b4d50'; g.lineWidth = rd.w; g.lineCap = rd.kind === 'street' ? 'square' : 'round'; roadPath(g, rd); g.stroke(); }
  for (const rd of roads) {
    g.lineCap = 'butt';
    if (rd.kind === 'dirt') continue;
    if (rd.kind === 'highway') {
      g.strokeStyle = 'rgba(240,240,235,0.55)'; g.lineWidth = 4;
      for (const side of [-1, 1]) {
        g.beginPath();
        for (let i = 0; i < rd.pts.length; i++) {
          const a = rd.pts[Math.max(0, i - 1)], b = rd.pts[Math.min(rd.pts.length - 1, i + 1)], an = Math.atan2(b.y - a.y, b.x - a.x), o = (rd.w / 2 - 10) * side;
          const x = rd.pts[i].x - Math.sin(an) * o, y = rd.pts[i].y + Math.cos(an) * o;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,205,60,0.85)'; g.lineWidth = 5; g.setLineDash([46, 34]); g.lineDashOffset = 0; roadPath(g, rd); g.stroke(); g.setLineDash([]);
    } else { g.strokeStyle = 'rgba(245,245,240,0.7)'; g.lineWidth = 4; g.setLineDash([36, 30]); roadPath(g, rd); g.stroke(); g.setLineDash([]); }
  }
  // 7) 다리
  // 굽은 다리는 여러 토막이 겹치므로 그림자 → 상판 → 가장자리·차선 순서로 나눠 그림 (이음매에 그림자 띠가 안 생기게)
  const BRS = world.bridges.filter(br => hit(br.x - br.len, br.y - br.len, br.x + br.len, br.y + br.len, 20));
  const brPass = fn => { for (const br of BRS) { g.save(); g.translate(br.x, br.y); g.rotate(br.angle); fn(br); g.restore(); } };
  brPass(br => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-br.len / 2 + 6, -br.wid / 2 + 10, br.len, br.wid); });
  brPass(br => { g.fillStyle = br.road ? '#55575a' : g.createPattern(A.planks, 'repeat'); g.fillRect(-br.len / 2, -br.wid / 2, br.len, br.wid); });
  brPass(br => {
    if (br.road) {
      g.fillStyle = '#8d9094'; g.fillRect(-br.len / 2, -br.wid / 2, br.len, 9); g.fillRect(-br.len / 2, br.wid / 2 - 9, br.len, 9);
      if (br.len > 160) { g.strokeStyle = 'rgba(255,205,60,0.8)'; g.lineWidth = 4; g.setLineDash([30, 24]); g.beginPath(); g.moveTo(-br.len / 2, 0); g.lineTo(br.len / 2, 0); g.stroke(); g.setLineDash([]); }
    } else { g.fillStyle = '#5a3d22'; g.fillRect(-br.len / 2, -br.wid / 2, br.len, 7); g.fillRect(-br.len / 2, br.wid / 2 - 7, br.len, 7); }
  });
  // 8) 바닥 장식 / 건물 바닥
  for (const d of world.decor) if (!d.b && hit(d.x, d.y, d.x + d.w, d.y + d.h, 10)) drawDecor(g, d);
  for (const b of world.buildings) {
    if (!hit(b.x, b.y, b.x + b.w, b.y + b.h, 60)) continue;
    const fl = b.floor;
    g.fillStyle = g.createPattern(fl === 'wood' ? A.wood : fl === 'tile' ? A.tile : fl === 'metal' ? A.metal : fl === 'dirt' ? A.earth : A.concrete, 'repeat');
    g.fillRect(b.x, b.y, b.w, b.h);
    for (const d of world.decor) if (d.b === b) drawDecor(g, d);
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 12; g.strokeRect(b.x + 22, b.y + 22, b.w - 44, b.h - 44);
    // 출입구: 문턱 + 매트 + 바닥 화살표
    for (const dr of b.doors) {
      const hz = dr.ny !== 0, mx = dr.x + dr.nx * 30, my = dr.y + dr.ny * 30;
      g.fillStyle = 'rgba(255,230,160,0.16)'; circle(g, dr.x + dr.nx * 20, dr.y + dr.ny * 20, 60); g.fill();
      g.fillStyle = '#6b3a2a'; rrect(g, mx - (hz ? 34 : 13), my - (hz ? 13 : 34), hz ? 68 : 26, hz ? 26 : 68, 4); g.fill();
      g.strokeStyle = '#c9a35a'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath();
      const ax = dr.x - dr.nx * 10, ay = dr.y - dr.ny * 10, px2 = -dr.ny, py2 = dr.nx;
      g.moveTo(ax - dr.nx * 16 + px2 * 12, ay - dr.ny * 16 + py2 * 12); g.lineTo(ax - dr.nx * 30, ay - dr.ny * 30); g.lineTo(ax - dr.nx * 16 - px2 * 12, ay - dr.ny * 16 - py2 * 12); g.closePath(); g.fill();
    }
  }
  return c;
}
function drawDecor(g, d) {
  const { x, y, w, h } = d, hz = w >= h;
  switch (d.kind) {
    case 'bed': g.fillStyle = '#5b4636'; g.fillRect(x, y, w, h); g.fillStyle = '#e8e4dc'; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = '#5d7fb8'; if (hz) g.fillRect(x + w * 0.4, y + 4, w * 0.6 - 4, h - 8); else g.fillRect(x + 4, y + h * 0.4, w - 8, h * 0.6 - 4); g.fillStyle = '#fff'; if (hz) g.fillRect(x + 8, y + 8, w * 0.22, h - 16); else g.fillRect(x + 8, y + 8, w - 16, h * 0.22); break;
    case 'rug': { g.fillStyle = '#8a3b3b'; rrect(g, x, y, w, h, 6); g.fill(); g.strokeStyle = '#d9b45a'; g.lineWidth = 3; rrect(g, x + 6, y + 6, w - 12, h - 12, 4); g.stroke(); g.fillStyle = 'rgba(217,180,90,0.5)'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w * 0.18, h * 0.18, 0, 0, TAU); g.fill(); break; }
    case 'table': g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + 3, y + 4, w, h); g.fillStyle = '#9a6b3d'; rrect(g, x, y, w, h, 4); g.fill(); g.strokeStyle = '#6b4523'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#e9e1d0'; circle(g, x + w * 0.3, y + h * 0.4, 5); g.fill(); circle(g, x + w * 0.7, y + h * 0.6, 5); g.fill(); break;
    case 'sofa': g.fillStyle = '#3f5b7a'; rrect(g, x, y, w, h, 8); g.fill(); g.fillStyle = '#56789c'; rrect(g, x + 8, y + 8, w - 16, h - 12, 6); g.fill(); break;
    case 'tv': g.fillStyle = '#16181b'; g.fillRect(x, y, w, h); g.fillStyle = '#2f4a66'; g.fillRect(x + 3, y + 3, w - 6, h - 6); break;
    case 'plant': g.fillStyle = '#8a5a3a'; circle(g, x + w / 2, y + h / 2, w * 0.4); g.fill(); g.fillStyle = '#3f8a3a'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circle(g, x + w / 2 + Math.cos(a) * w * 0.3, y + h / 2 + Math.sin(a) * w * 0.3, w * 0.28); g.fill(); } break;
    case 'desk': g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + 3, y + 4, w, h); g.fillStyle = '#c9c3b6'; g.fillRect(x, y, w, h); g.fillStyle = '#26292e'; g.fillRect(x + w * 0.35, y + 6, w * 0.3, h * 0.35); g.fillStyle = '#4c5560'; circle(g, x + w / 2, y + h + 12, 9); g.fill(); break;
    case 'cot': g.fillStyle = '#4f5a3f'; g.fillRect(x, y, w, h); g.fillStyle = '#6e7a55'; g.fillRect(x + 3, y + 3, w - 6, h - 6); g.fillStyle = '#d9d3c0'; g.fillRect(x + 4, y + 4, hz ? 18 : w - 8, hz ? h - 8 : 18); break;
    case 'bath': g.fillStyle = '#e8eef2'; rrect(g, x, y, w, h, 12); g.fill(); g.fillStyle = '#9fd0ea'; rrect(g, x + 6, y + 6, w - 12, h - 12, 9); g.fill(); break;
    case 'mat': g.fillStyle = '#5a6b7a'; g.fillRect(x, y, w, h); break;
    case 'pallet': g.fillStyle = '#a67c4e'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(60,35,15,0.5)'; for (let k = 6; k < (hz ? w : h); k += 10) hz ? g.fillRect(x + k, y, 2, h) : g.fillRect(x, y + k, w, 2); break;
    case 'oil': g.fillStyle = 'rgba(20,20,25,0.35)'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0.3, 0, TAU); g.fill(); break;
    case 'stripe': g.strokeStyle = 'rgba(255,205,60,0.75)'; g.lineWidth = 6; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke(); break;
    case 'straw': g.fillStyle = 'rgba(220,185,90,0.6)'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU); g.fill(); break;
    case 'rubble': for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#8d9094' : '#6f7276'; g.fillRect(x + ((i * 37) % w), y + ((i * 23) % h), 12, 9); } break;
    case 'lawn': g.fillStyle = '#5f9a44'; rrect(g, x, y, w, h, 20); g.fill(); g.strokeStyle = '#8aa38a'; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#c9c3a8'; g.lineWidth = 16; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); break;
    case 'cross': g.fillStyle = 'rgba(245,245,240,0.8)'; if (hz) for (let k = 4; k < w; k += 20) g.fillRect(x + k, y, 10, h); else for (let k = 4; k < h; k += 20) g.fillRect(x, y + k, w, 10); break;
    case 'parking': g.fillStyle = '#55585b'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(245,245,240,0.7)'; g.lineWidth = 3; for (let px = x + 20; px <= x + w - 20; px += 56) { g.beginPath(); g.moveTo(px - 6, y + 4); g.lineTo(px - 6, y + 100); g.moveTo(px - 6, y + h - 4); g.lineTo(px - 6, y + h - 100); g.stroke(); } break;
    case 'apron': g.fillStyle = '#7a7d80'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.strokeRect(x + 10, y + 10, w - 20, h - 20); break;
    case 'helipad': g.fillStyle = '#3d4247'; circle(g, x + w / 2, y + h / 2, w / 2); g.fill(); g.strokeStyle = '#f1c40f'; g.lineWidth = 8; circle(g, x + w / 2, y + h / 2, w / 2 - 12); g.stroke(); g.fillStyle = '#f5f5f5'; g.font = `900 ${Math.round(w * 0.45)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', x + w / 2, y + h / 2 + 4); break;
    case 'dock': g.fillStyle = '#8d8a80'; g.fillRect(x, y, w, h); g.fillStyle = g.createPattern(A.planks, 'repeat'); g.fillRect(x + 12, y, w - 24, h); g.fillStyle = '#f1c40f'; for (let k = y; k < y + h; k += 60) g.fillRect(x + (w > 200 ? (x < 500 ? w - 14 : 2) : 0), k, 12, 30); break;
  }
}
function tileKey(lod, tx, ty) { return lod * 1e6 + tx * 1000 + ty; }
function tileGet(lod, tx, ty, allowBake) {
  const key = tileKey(lod, tx, ty);
  let t = tileCache.get(key);
  if (t) { t.used = tileFrame; return t.c; }
  if (!allowBake) return null;
  t = { c: bakeTile(lod, tx, ty), used: tileFrame };
  tileCache.set(key, t);
  // 화면에 보이는 타일 수에 맞춰 캐시 크기를 정하고, 이번 프레임에 쓰는 타일은 절대 지우지 않는다
  // (예전: 52개 고정 → 큰 화면/줌아웃에서 보이는 타일을 지웠다 다시 굽는 일이 반복되며 격자 무늬로 깜빡임)
  const cap = Math.max(52, tileNeed + 20);
  while (tileCache.size > cap) {
    let ok = null, ou = Infinity;
    for (const [k, v] of tileCache) if (v.used < ou && v.used < tileFrame) { ou = v.used; ok = k; }
    if (ok === null) break;
    tileCache.delete(ok);
  }
  return t.c;
}
function clearTiles() { tileCache.clear(); }
function prebakeTiles(x, y, lod, n) {
  const span = TILE_LOD[lod].span, tx = Math.floor(x / span), ty = Math.floor(y / span);
  for (let r = 0, made = 0; r <= 3 && made < n; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r || made >= n) continue;
    const a = tx + i, b = ty + j; if (a < 0 || b < 0 || a * span >= WORLD || b * span >= WORLD) continue;
    if (!tileCache.has(tileKey(lod, a, b))) { tileGet(lod, a, b, true); made++; }
  }
}

// ---------- 지도 ----------
// groundOnly: 지형 타일을 아직 굽지 못했을 때 임시로 깔 바닥 이미지 (건물 테두리·나무 같은 지도 기호 없이 바닥만)
function buildMapCanvas(groundOnly) {
  const S = Math.round(WORLD / MAPS), k = 1 / MAPS, c = makeCanvas(S, S), g = c.getContext('2d');
  const N = BG_N, sm = makeCanvas(N, N), sg = sm.getContext('2d'), img = sg.createImageData(N, N), d = img.data;
  const cols = BIOME_KEYS.map(b => hexRgb(BIOMES[b].color));
  for (let i = 0; i < N * N; i++) {
    let r = 0, gg = 0, bb = 0;
    for (let b = 0; b < cols.length; b++) { const w = world.bw[b][i]; if (w > 0) { r += cols[b][0] * w; gg += cols[b][1] * w; bb += cols[b][2] * w; } }
    const n = (vhash(i % N, (i / N) | 0, world.seed + 9) - 0.5) * 10;
    d[i * 4] = r + n; d[i * 4 + 1] = gg + n; d[i * 4 + 2] = bb + n; d[i * 4 + 3] = 255;
  }
  sg.putImageData(img, 0, 0);
  g.fillStyle = '#6c9b48'; g.fillRect(0, 0, S, S);
  g.imageSmoothingEnabled = true; g.drawImage(sm, 0, 0, N * BG_CELL * k, N * BG_CELL * k);
  g.save(); g.scale(k, k);
  for (const f of world.fields) { g.fillStyle = '#d6b45a'; g.fillRect(f.x, f.y, f.w, f.h); }
  for (const l of world.lakes) { lakePath(g, l, 30); g.fillStyle = l.frozen ? '#f4f8fb' : '#cdb985'; g.fill(); lakePath(g, l, 0); g.fillStyle = l.frozen ? '#b7d9ec' : '#3479b3'; g.fill(); }
  if (world.ring) { const R = world.ring; g.beginPath(); g.arc(R.x, R.y, R.r1 + 30, 0, TAU); g.arc(R.x, R.y, R.r0 - 30, 0, TAU, true); g.fillStyle = '#cdb985'; g.fill(); g.beginPath(); g.arc(R.x, R.y, R.r1, 0, TAU); g.arc(R.x, R.y, R.r0, 0, TAU, true); g.fillStyle = '#2f6da6'; g.fill(); }
  for (const l of world.lava) { lakePath(g, l, 30); g.fillStyle = '#231816'; g.fill(); lakePath(g, l, 0); g.fillStyle = '#ff7a1c'; g.fill(); }
  g.lineCap = 'round'; g.lineJoin = 'round';
  const rl = (g, L) => { g.lineCap = 'round'; for (const [add, col, mul] of L) { g.strokeStyle = col; for (const s of world.river.segs) { g.lineWidth = ((s.a.w + s.b.w) / 2) * mul + add; g.beginPath(); g.moveTo(s.a.x, s.a.y); g.lineTo(s.b.x, s.b.y); g.stroke(); } } };
  rl(g, [[44, '#cdb985', 1], [6, '#4a90c2', 1], [0, '#2f6da6', 0.55]]);
  for (const l of world.lakes) if (l.river) { lakePath(g, l, 0); g.fillStyle = l.frozen ? '#b7d9ec' : '#3479b3'; g.fill(); }
  drawCoast(g, 0, 0, WORLD, WORLD, null);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const rd of world.roads) { g.strokeStyle = groundOnly ? (rd.kind === 'street' ? '#a9aba8' : 'rgba(60,55,50,0.5)') : 'rgba(40,40,45,0.5)'; g.lineWidth = rd.w + (groundOnly ? (rd.kind === 'street' ? 70 : 22) : 40); roadPath(g, rd); g.stroke(); }
  for (const rd of world.roads) { g.strokeStyle = rd.kind === 'dirt' ? '#9a8158' : groundOnly ? '#4b4d50' : '#5a5c60'; g.lineWidth = rd.w; roadPath(g, rd); g.stroke(); }
  for (const rd of world.roads) if (rd.kind === 'highway') { g.strokeStyle = 'rgba(255,205,60,0.8)'; g.lineWidth = 12; roadPath(g, rd); g.stroke(); }
  for (const br of world.bridges) { g.save(); g.translate(br.x, br.y); g.rotate(br.angle); g.fillStyle = br.road ? '#6d7074' : '#8b6239'; g.fillRect(-br.len / 2, -br.wid / 2, br.len, br.wid); g.restore(); }
  for (const d of world.decor) if (!d.b && (d.kind === 'lawn' || d.kind === 'parking' || d.kind === 'dock' || d.kind === 'helipad')) { g.fillStyle = d.kind === 'lawn' ? '#5f9a44' : d.kind === 'dock' ? '#8d8a80' : '#55585b'; g.fillRect(d.x, d.y, d.w, d.h); }
  if (groundOnly) {
    for (const b of world.buildings) { g.fillStyle = b.floor === 'wood' ? '#9c7a55' : b.floor === 'dirt' ? '#7a6447' : b.floor === 'metal' ? '#7d8288' : '#a3a39d'; g.fillRect(b.x, b.y, b.w, b.h); }
    g.restore();
    return c;
  }
  for (const o of world.obstacles) {
    if (o.dead) continue;
    if (o.type === 'tree') { g.fillStyle = o.kind === 'snowpine' ? 'rgba(60,100,80,0.9)' : 'rgba(32,82,36,0.85)'; circle(g, o.x, o.y, o.canopy * 0.75); g.fill(); }
    else if (o.type === 'rock') { g.fillStyle = o.tint === 'sand' ? '#b08d5e' : o.tint === 'snow' ? '#c8d2da' : o.tint === 'obsidian' ? '#2c2830' : '#8a8f96'; circle(g, o.x, o.y, o.r); g.fill(); }
    else if (o.type === 'cblock') { g.fillStyle = o.color; g.fillRect(o.x, o.y, o.w, o.h); }
    else if (o.type === 'silo') { g.fillStyle = '#b8bfc6'; circle(g, o.x, o.y, o.r); g.fill(); }
    else if (o.type === 'wall' && !o.building) { g.fillStyle = o.style === 'mwall' ? '#4f5446' : '#5a5f66'; g.fillRect(o.x, o.y, Math.max(8, o.w), Math.max(8, o.h)); }
  }
  for (const b of world.bushes) { g.fillStyle = 'rgba(70,140,60,0.8)'; circle(g, b.x, b.y, b.r); g.fill(); }
  for (const b of world.buildings) {
    g.fillStyle = b.roofStyle ? b.roofColor : '#9b9c97'; g.fillRect(b.x, b.y, b.w, b.h);
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 8; g.strokeRect(b.x, b.y, b.w, b.h);
  }
  for (const t of world.towers) { g.fillStyle = '#8b6239'; g.fillRect(t.x - 55, t.y - 55, 110, 110); g.strokeStyle = '#2b1c10'; g.lineWidth = 10; g.strokeRect(t.x - 55, t.y - 55, 110, 110); }
  for (const p of world.pads) { g.fillStyle = '#4ff3ff'; circle(g, p.x, p.y, 60); g.fill(); }
  for (const S of world.silos) { g.fillStyle = '#6f747a'; g.fillRect(S.x - 132, S.y - 132, 264, 264); g.fillStyle = '#d9a514'; circle(g, S.x, S.y, 64); g.fill(); }
  g.restore();
  return c;
}
function buildWorldAssets() {
  buildBiomeMasks();
  clearTiles();
  world.mapCanvas = buildMapCanvas();
  world.groundCanvas = buildMapCanvas(true);
  tileLod = 0;
  for (const b of world.buildings) b.canvas = buildRoof(b);
}
function buildVignette() {
  vignetteCanvas = makeCanvas(Math.max(2, W / 2), Math.max(2, H / 2));
  const g = vignetteCanvas.getContext('2d'), w = vignetteCanvas.width, h = vignetteCanvas.height;
  const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) * 0.58);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

// ---------- 아이콘 ----------
const iconCache = new Map();
const GUN_SHAPES = {
  pistol: [[0.12, 0.22, 0.78, 0.26], [0.18, 0.45, 0.22, 0.45], [0.38, 0.45, 0.12, 0.16]],
  smg: [[0.0, 0.34, 0.14, 0.14], [0.12, 0.28, 0.62, 0.26], [0.74, 0.35, 0.22, 0.1], [0.46, 0.52, 0.12, 0.38], [0.24, 0.52, 0.1, 0.3]],
  ar: [[0.0, 0.32, 0.2, 0.24], [0.18, 0.28, 0.45, 0.24], [0.62, 0.35, 0.38, 0.08], [0.42, 0.5, 0.1, 0.36], [0.27, 0.5, 0.08, 0.28], [0.3, 0.18, 0.18, 0.1]],
  shotgun: [[0.0, 0.34, 0.25, 0.24], [0.23, 0.3, 0.3, 0.22], [0.52, 0.31, 0.48, 0.1], [0.58, 0.44, 0.22, 0.12], [0.3, 0.5, 0.08, 0.28]],
  sniper: [[0.0, 0.36, 0.22, 0.22], [0.2, 0.36, 0.3, 0.16], [0.5, 0.4, 0.5, 0.07], [0.24, 0.16, 0.26, 0.13], [0.3, 0.5, 0.08, 0.26]],
  dmr: [[0.0, 0.34, 0.2, 0.22], [0.18, 0.32, 0.36, 0.2], [0.54, 0.37, 0.46, 0.07], [0.26, 0.14, 0.22, 0.12], [0.4, 0.5, 0.09, 0.3], [0.27, 0.5, 0.08, 0.26]],
  lmg: [[0.0, 0.32, 0.18, 0.26], [0.16, 0.26, 0.48, 0.3], [0.62, 0.36, 0.38, 0.09], [0.34, 0.54, 0.2, 0.3], [0.22, 0.54, 0.08, 0.28], [0.8, 0.44, 0.03, 0.4]],
  launcher: [[0.0, 0.3, 1.0, 0.26], [0.0, 0.24, 0.12, 0.38], [0.88, 0.22, 0.12, 0.42], [0.36, 0.56, 0.1, 0.3], [0.3, 0.08, 0.2, 0.18]],
};
function drawGunShape(g, cls, x, y, w, h, color, id) {
  if (id === 'python') { drawRevolverIcon(g, x, y, w, h, color); return; }
  if (id === 'rpg') {
    g.fillStyle = '#4c4333'; g.fillRect(x, y + h * 0.36, w * 0.78, h * 0.22);
    g.fillStyle = '#332d22'; g.fillRect(x, y + h * 0.28, w * 0.1, h * 0.38);
    g.fillStyle = '#5f6f46'; g.beginPath(); g.moveTo(x + w * 0.76, y + h * 0.26); g.lineTo(x + w * 0.99, y + h * 0.47); g.lineTo(x + w * 0.76, y + h * 0.68); g.closePath(); g.fill();
    g.fillStyle = '#735334'; g.fillRect(x + w * 0.28, y + h * 0.58, w * 0.1, h * 0.28);
    return;
  }
  if (id === 'railgun') {
    g.fillStyle = '#4c5560'; g.fillRect(x, y + h * 0.36, w * 0.44, h * 0.24);
    g.fillStyle = '#6f7c8a'; g.fillRect(x + w * 0.42, y + h * 0.33, w * 0.56, h * 0.09); g.fillRect(x + w * 0.42, y + h * 0.5, w * 0.56, h * 0.09);
    g.fillStyle = '#b9d6e8'; g.fillRect(x + w * 0.44, y + h * 0.43, w * 0.5, h * 0.05);
    g.fillStyle = '#242930'; g.fillRect(x + w * 0.22, y + h * 0.18, w * 0.24, h * 0.14); g.fillRect(x + w * 0.25, y + h * 0.58, w * 0.1, h * 0.26);
    return;
  }
  if (id === 'taser') {
    g.fillStyle = '#d4a62a'; g.fillRect(x + w * 0.16, y + h * 0.24, w * 0.62, h * 0.28);
    g.fillStyle = '#252930'; g.fillRect(x + w * 0.2, y + h * 0.5, w * 0.2, h * 0.38); g.fillRect(x + w * 0.76, y + h * 0.26, w * 0.16, h * 0.24);
    g.fillStyle = '#9fe7ff'; g.fillRect(x + w * 0.9, y + h * 0.28, w * 0.08, h * 0.05); g.fillRect(x + w * 0.9, y + h * 0.42, w * 0.08, h * 0.05);
    return;
  }
  const shp = GUN_SHAPES[cls] || GUN_SHAPES.ar;
  g.fillStyle = 'rgba(0,0,0,0.55)';
  for (const r of shp) g.fillRect(x + r[0] * w - 1.2, y + r[1] * h - 1.2, r[2] * w + 2.4, r[3] * h + 2.4);
  g.fillStyle = color;
  for (const r of shp) g.fillRect(x + r[0] * w, y + r[1] * h, r[2] * w, r[3] * h);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  for (const r of shp) g.fillRect(x + r[0] * w, y + r[1] * h, r[2] * w, Math.max(1, r[3] * h * 0.3));
}
// 리볼버 아이콘: 긴 총열 + 위 리브, 홈 파인 원통 탄창, 공이치기, 둥글게 휜 나무 손잡이
function drawRevolverIcon(g, x, y, w, h, color) {
  const X = t => x + t * w, Y = t => y + t * h;
  const body = () => {
    g.beginPath();
    g.moveTo(X(0.40), Y(0.26)); g.lineTo(X(0.97), Y(0.26)); g.lineTo(X(0.97), Y(0.40)); g.lineTo(X(0.58), Y(0.42));   // 총열
    g.lineTo(X(0.56), Y(0.56)); g.lineTo(X(0.36), Y(0.58));                                                             // 탄창 아래 프레임
    g.quadraticCurveTo(X(0.36), Y(0.70), X(0.44), Y(0.70)); g.lineTo(X(0.44), Y(0.62)); g.quadraticCurveTo(X(0.30), Y(0.66), X(0.32), Y(0.56)); // 방아쇠울
    g.lineTo(X(0.26), Y(0.52)); g.lineTo(X(0.22), Y(0.20)); g.lineTo(X(0.32), Y(0.22)); g.closePath();
  };
  const grip = () => {
    g.beginPath(); g.moveTo(X(0.20), Y(0.44)); g.lineTo(X(0.31), Y(0.50));
    g.quadraticCurveTo(X(0.26), Y(0.80), X(0.20), Y(0.96)); g.lineTo(X(0.04), Y(0.92)); g.quadraticCurveTo(X(0.12), Y(0.70), X(0.20), Y(0.44)); g.closePath();
  };
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2.6; g.strokeStyle = 'rgba(0,0,0,0.55)'; body(); g.stroke(); grip(); g.stroke();
  g.fillStyle = color; body(); g.fill();
  g.fillStyle = '#7a4a2a'; grip(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X(0.13 + k * 0.03), Y(0.60 + k * 0.1)); g.lineTo(X(0.24 + k * 0.02), Y(0.62 + k * 0.1)); g.stroke(); }
  // 원통 탄창 (홈 3줄)
  g.fillStyle = shadeHex(color, -25); g.fillRect(X(0.36), Y(0.24), w * 0.2, h * 0.3);
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 3; k++) g.fillRect(X(0.38 + k * 0.055), Y(0.28), Math.max(1, w * 0.02), h * 0.22);
  // 위 리브·가늠쇠·공이치기
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(X(0.40), Y(0.26), w * 0.57, Math.max(1, h * 0.05));
  g.fillStyle = shadeHex(color, -35); g.fillRect(X(0.92), Y(0.18), w * 0.04, h * 0.08);
  g.beginPath(); g.moveTo(X(0.22), Y(0.22)); g.lineTo(X(0.14), Y(0.12)); g.lineTo(X(0.19), Y(0.10)); g.lineTo(X(0.28), Y(0.22)); g.closePath(); g.fill();
}
function drawGadgetIcon(g, id, S) {
  const c = S / 2;
  if (id === 'drone') {
    g.strokeStyle = '#dfe6ee'; g.lineWidth = S * 0.07; g.beginPath(); g.moveTo(S * 0.22, S * 0.22); g.lineTo(S * 0.78, S * 0.78); g.moveTo(S * 0.78, S * 0.22); g.lineTo(S * 0.22, S * 0.78); g.stroke();
    for (const [x, y] of [[0.22, 0.22], [0.78, 0.22], [0.22, 0.78], [0.78, 0.78]]) { g.fillStyle = 'rgba(159,231,255,0.5)'; circle(g, S * x, S * y, S * 0.15); g.fill(); g.strokeStyle = '#9fe7ff'; g.lineWidth = S * 0.03; g.stroke(); }
    g.fillStyle = '#3c4652'; rrect(g, c - S * 0.13, c - S * 0.13, S * 0.26, S * 0.26, S * 0.05); g.fill(); g.fillStyle = '#ff5d5d'; circle(g, c, c, S * 0.04); g.fill();
  } else if (id === 'swap') {
    const gr = g.createRadialGradient(c - S * 0.08, c - S * 0.08, S * 0.02, c, c, S * 0.32); gr.addColorStop(0, '#f6e6ff'); gr.addColorStop(0.5, '#c27dff'); gr.addColorStop(1, '#5a2a9a');
    g.fillStyle = gr; circle(g, c, c, S * 0.3); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = S * 0.05; g.beginPath(); g.arc(c, c, S * 0.17, 0.3, Math.PI - 0.3); g.stroke(); g.beginPath(); g.arc(c, c, S * 0.17, Math.PI + 0.3, TAU - 0.3); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c - S * 0.2, c + S * 0.02); g.lineTo(c - S * 0.1, c + S * 0.02); g.lineTo(c - S * 0.15, c + S * 0.1); g.fill(); g.beginPath(); g.moveTo(c + S * 0.2, c - S * 0.02); g.lineTo(c + S * 0.1, c - S * 0.02); g.lineTo(c + S * 0.15, c - S * 0.1); g.fill();
  } else if (id === 'aimbot') {
    g.strokeStyle = '#ff5a5a'; g.lineWidth = S * 0.07; g.beginPath(); g.arc(c, c, S * 0.26, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(c, S * 0.12); g.lineTo(c, S * 0.36); g.moveTo(c, S * 0.64); g.lineTo(c, S * 0.88); g.moveTo(S * 0.12, c); g.lineTo(S * 0.36, c); g.moveTo(S * 0.64, c); g.lineTo(S * 0.88, c); g.stroke();
    g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(c, c, S * 0.06, 0, TAU); g.fill();
  } else if (id === 'barricade') {
    g.fillStyle = '#8f99a3'; rrect(g, S * 0.14, S * 0.3, S * 0.72, S * 0.4, S * 0.05); g.fill();
    g.save(); rrect(g, S * 0.14, S * 0.3, S * 0.72, S * 0.4, S * 0.05); g.clip(); g.fillStyle = '#f1c40f'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(S * (0.14 + i * 0.16), S * 0.7); g.lineTo(S * (0.22 + i * 0.16), S * 0.7); g.lineTo(S * (0.38 + i * 0.16), S * 0.3); g.lineTo(S * (0.3 + i * 0.16), S * 0.3); g.fill(); } g.restore();
    g.fillStyle = '#4b535c'; g.fillRect(S * 0.2, S * 0.7, S * 0.08, S * 0.12); g.fillRect(S * 0.72, S * 0.7, S * 0.08, S * 0.12);
  } else if (id === 'grapple') {
    g.strokeStyle = '#8fd3ff'; g.lineWidth = S * 0.07; g.lineCap = 'round';
    g.beginPath(); g.moveTo(S * 0.22, S * 0.78); g.lineTo(S * 0.66, S * 0.34);
    g.moveTo(S * 0.66, S * 0.34); g.lineTo(S * 0.78, S * 0.22);
    g.moveTo(S * 0.66, S * 0.34); g.lineTo(S * 0.42, S * 0.24);
    g.moveTo(S * 0.66, S * 0.34); g.lineTo(S * 0.76, S * 0.58);
    g.stroke();
    g.strokeStyle = '#9aa6b2'; g.lineWidth = S * 0.05; g.beginPath(); g.arc(S * 0.22, S * 0.78, S * 0.08, 0, TAU); g.stroke();
  } else if (id === 'adrenaline') {
    g.save(); g.translate(c, c); g.rotate(-Math.PI / 4);
    g.fillStyle = '#dfe6ee'; g.fillRect(-S * 0.24, -S * 0.09, S * 0.42, S * 0.18);
    g.fillStyle = '#f2b632'; g.fillRect(-S * 0.18, -S * 0.06, S * 0.26, S * 0.12);
    g.fillStyle = '#9aa6b2'; g.fillRect(S * 0.18, -S * 0.02, S * 0.16, S * 0.04);
    g.fillStyle = '#b7c0cc'; g.fillRect(-S * 0.32, -S * 0.12, S * 0.06, S * 0.24);
    g.restore();
  } else {
    g.strokeStyle = '#7dffcf'; g.lineWidth = S * 0.06; g.setLineDash([S * 0.08, S * 0.06]); circle(g, c, c * 0.95, S * 0.26); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(125,255,207,0.3)'; circle(g, c, c * 0.95, S * 0.2); g.fill();
    g.fillStyle = '#e8fff6'; circle(g, c - S * 0.07, c * 0.9, S * 0.035); g.fill(); circle(g, c + S * 0.07, c * 0.9, S * 0.035); g.fill();
  }
}
function drawItemIcon(g, it, S) {
  const c = S / 2;
  g.save();
  switch (it.kind) {
    case 'gun': { const G = GUNS[it.id]; drawGunShape(g, G.cls, S * 0.06, S * 0.18, S * 0.88, S * 0.62, shadeHex(G.color, 30), it.id); break; }
    case 'ammo': {
      const col = AMMO[it.id].color;
      if (it.id === 'msl') { g.fillStyle = '#5b6b4a'; rrect(g, S * 0.1, S * 0.4, S * 0.66, S * 0.2, S * 0.06); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(S * 0.76, S * 0.4); g.lineTo(S * 0.94, S * 0.5); g.lineTo(S * 0.76, S * 0.6); g.fill(); g.fillStyle = '#3a4430'; g.fillRect(S * 0.08, S * 0.32, S * 0.1, S * 0.36); break; }
      for (let i = 0; i < 3; i++) {
        const x = S * (0.26 + i * 0.22);
        g.fillStyle = shadeHex(col, -40); g.fillRect(x - S * 0.07, S * 0.42, S * 0.14, S * 0.38);
        g.fillStyle = col; g.fillRect(x - S * 0.07, S * 0.4, S * 0.14, S * 0.32);
        g.beginPath(); g.moveTo(x - S * 0.07, S * 0.4); g.lineTo(x, S * 0.2); g.lineTo(x + S * 0.07, S * 0.4); g.fillStyle = '#d9b24a'; g.fill();
      }
      break;
    }
    case 'heal': {
      if (it.id === 'bandage') { g.fillStyle = '#f1f1f1'; rrect(g, S * 0.18, S * 0.3, S * 0.64, S * 0.4, S * 0.08); g.fill(); g.fillStyle = '#d8d8d8'; g.fillRect(S * 0.45, S * 0.3, S * 0.1, S * 0.4); g.fillStyle = '#e04848'; g.fillRect(S * 0.2, S * 0.47, S * 0.6, S * 0.06); }
      else if (it.id === 'medkit') { g.fillStyle = '#e94b4b'; rrect(g, S * 0.16, S * 0.24, S * 0.68, S * 0.54, S * 0.1); g.fill(); g.fillStyle = '#fff'; g.fillRect(S * 0.44, S * 0.32, S * 0.12, S * 0.38); g.fillRect(S * 0.31, S * 0.45, S * 0.38, S * 0.12); g.fillStyle = '#b33'; g.fillRect(S * 0.38, S * 0.16, S * 0.24, S * 0.09); }
      else if (it.id === 'soda') { g.fillStyle = '#3d8bff'; rrect(g, S * 0.32, S * 0.16, S * 0.36, S * 0.68, S * 0.08); g.fill(); g.fillStyle = '#cfe3ff'; g.fillRect(S * 0.32, S * 0.4, S * 0.36, S * 0.12); g.fillStyle = '#9aa'; g.fillRect(S * 0.36, S * 0.13, S * 0.28, S * 0.05); }
      else { g.fillStyle = '#ff9f1c'; rrect(g, S * 0.3, S * 0.28, S * 0.4, S * 0.56, S * 0.08); g.fill(); g.fillStyle = '#fff'; g.fillRect(S * 0.28, S * 0.16, S * 0.44, S * 0.14); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(S * 0.36, S * 0.46, S * 0.28, S * 0.16); }
      break;
    }
    case 'gear': {
      if (it.id === 'nvg') {   // 야간투시경 아이콘: 머리띠 + 쌍안 렌즈
        g.strokeStyle = '#3a4234'; g.lineWidth = S * 0.08; g.beginPath(); g.arc(c, S * 0.62, S * 0.3, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
        g.fillStyle = '#2b3026'; rrect(g, S * 0.18, S * 0.44, S * 0.64, S * 0.2, S * 0.05); g.fill();
        for (const x of [S * 0.34, S * 0.66]) { g.fillStyle = '#1b1f18'; circle(g, x, S * 0.62, S * 0.15); g.fill(); g.fillStyle = '#7dff8e'; circle(g, x, S * 0.62, S * 0.08); g.fill(); }
        break;
      }
      const col = [null, '#8f9b68', '#62749a', '#3a3f48'][it.lv];
      if (it.id === 'helmet') { g.fillStyle = col; g.beginPath(); g.arc(c, S * 0.6, S * 0.32, Math.PI, 0); g.closePath(); g.fill(); g.fillRect(S * 0.12, S * 0.58, S * 0.76, S * 0.08); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(c - S * 0.08, S * 0.5, S * 0.12, Math.PI, 0); g.fill(); }
      else if (it.id === 'vest') { g.fillStyle = col; g.beginPath(); g.moveTo(S * 0.24, S * 0.2); g.lineTo(S * 0.4, S * 0.2); g.lineTo(c, S * 0.32); g.lineTo(S * 0.6, S * 0.2); g.lineTo(S * 0.76, S * 0.2); g.lineTo(S * 0.8, S * 0.82); g.lineTo(S * 0.2, S * 0.82); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(S * 0.28, S * 0.5, S * 0.44, S * 0.08); }
      else { g.fillStyle = col; rrect(g, S * 0.24, S * 0.22, S * 0.52, S * 0.62, S * 0.12); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; rrect(g, S * 0.32, S * 0.5, S * 0.36, S * 0.24, S * 0.06); g.fill(); g.strokeStyle = shadeHex(col, -30); g.lineWidth = S * 0.06; g.beginPath(); g.arc(c, S * 0.24, S * 0.12, Math.PI, 0); g.stroke(); }
      g.fillStyle = '#fff'; g.font = `900 ${Math.round(S * 0.3)}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(it.lv, S * 0.96, S * 0.96); g.fillText(it.lv, S * 0.96, S * 0.96);
      break;
    }
    case 'scope': {
      g.strokeStyle = '#dfe6ee'; g.lineWidth = S * 0.08; circle(g, c, c, S * 0.3); g.stroke();
      g.lineWidth = S * 0.035; g.beginPath(); g.moveTo(c, S * 0.24); g.lineTo(c, S * 0.76); g.moveTo(S * 0.24, c); g.lineTo(S * 0.76, c); g.stroke();
      g.fillStyle = '#fff'; g.font = `900 ${Math.round(S * 0.28)}px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(it.lv + 'x', S, S * 0.98); g.fillText(it.lv + 'x', S, S * 0.98);
      break;
    }
    case 'throw': {
      if (it.id === 'frag') { g.fillStyle = '#4d5e34'; g.beginPath(); g.ellipse(c, S * 0.56, S * 0.24, S * 0.28, 0, 0, TAU); g.fill(); g.fillStyle = '#9aa'; g.fillRect(c - S * 0.08, S * 0.2, S * 0.16, S * 0.12); g.strokeStyle = '#ccc'; g.lineWidth = S * 0.04; circle(g, c + S * 0.14, S * 0.22, S * 0.07); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(c - S * 0.22, S * 0.52, S * 0.44, S * 0.05); }
      else if (it.id === 'molotov') { g.fillStyle = '#9a4f24'; g.beginPath(); g.roundRect ? (rrect(g, S * 0.33, S * 0.4, S * 0.34, S * 0.46, S * 0.08)) : g.fillRect(S * 0.33, S * 0.4, S * 0.34, S * 0.46); g.fill(); g.fillStyle = '#b86832'; g.fillRect(c - S * 0.08, S * 0.24, S * 0.16, S * 0.18); g.fillStyle = '#ffd06b'; circle(g, c, S * 0.18, S * 0.09); g.fill(); g.fillStyle = '#ff6b35'; circle(g, c, S * 0.2, S * 0.05); g.fill(); }
      else if (it.id === 'c4') { g.fillStyle = '#3b424a'; rrect(g, S * 0.2, S * 0.28, S * 0.6, S * 0.44, S * 0.07); g.fill(); g.fillStyle = '#252a30'; g.fillRect(S * 0.2, S * 0.44, S * 0.6, S * 0.12); g.fillStyle = '#d4b84a'; g.fillRect(S * 0.28, S * 0.33, S * 0.22, S * 0.09); g.fillStyle = '#ff4d4d'; circle(g, S * 0.68, S * 0.37, S * 0.06); g.fill(); }
      else { g.fillStyle = '#8f99a3'; rrect(g, S * 0.32, S * 0.2, S * 0.36, S * 0.64, S * 0.06); g.fill(); g.fillStyle = '#e9edf2'; g.fillRect(S * 0.32, S * 0.42, S * 0.36, S * 0.12); g.fillStyle = '#556'; g.fillRect(S * 0.38, S * 0.14, S * 0.24, S * 0.08); }
      break;
    }
    case 'melee': {
      if (it.id === 'pan') {
        g.fillStyle = '#2b2f36'; circle(g, S * 0.42, S * 0.46, S * 0.28); g.fill(); g.fillStyle = '#3c424b'; circle(g, S * 0.42, S * 0.46, S * 0.2); g.fill();
        g.strokeStyle = '#6b4a2b'; g.lineWidth = S * 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(S * 0.62, S * 0.62); g.lineTo(S * 0.88, S * 0.88); g.stroke();
      } else {   // 대각선으로 놓인 무기 (몸 그리기와 같은 모양)
        g.save(); g.translate(S * 0.2, S * 0.8); g.rotate(-Math.PI / 4); g.scale(S / 52, S / 52); drawMeleeWeapon(it.id, it.id === 'knife' ? 22 : 34, g); g.restore();
      }
      break;
    }
    case 'gadget': drawGadgetIcon(g, it.id, S); break;
  }
  g.restore();
}
function getIcon(it) {
  const key = it.kind + ':' + (it.id || '') + ':' + (it.lv || '');
  let c = iconCache.get(key);
  if (!c) { c = makeCanvas(64, 64); drawItemIcon(c.getContext('2d'), it, 64); iconCache.set(key, c); }
  return c;
}

// ---------- 카메라 / 투영 ----------
function viewerEntity() {
  if (typeof RP !== 'undefined' && RP.active) return rpViewerEntity();
  if (game.demo) return game.spectate && game.spectate.alive ? game.spectate : (entities.find(e => e.alive) || player);
  if (game.cheat && CHEAT.specT && CHEAT.specT.alive) return CHEAT.specT;
  if (player && player.alive) return player;
  if (game.spectate && game.spectate.alive) return game.spectate;
  return player;
}
function viewHeight(e) {
  if (!e) return 0;
  if (e.state === 'plane') return 900;
  if (e.state === 'air') return e.air * 700;
  if (e.state === 'jump' || e.hop) return e.z || 0;
  if (e.elev) return TOWER_Z;
  if (e.vehicle) return e.vehicle.z || 0;
  return 0;
}
function updateTilt(dt, v) {
  let tgt = game.view3d ? PHI3 : 0;
  if (typeof RP !== 'undefined' && RP.active) {
    if (RP.camMode !== 'free' && v && (v.state === 'plane' || (v.state === 'air' && v.air > 0.3))) tgt = 0.8;
  } else if (game.demo) tgt = (Math.floor(game.time / 22) % 2) ? PHI3 : 0;
  else if (v === player && v && (v.state === 'plane' || (v.state === 'air' && v.air > 0.3))) tgt = 0.8;
  if (game.drone) tgt = 0.95;
  if (game.ulCam) tgt = 0;   // 위성 카메라는 바로 위에서
  if (game.siloCam) tgt = PHI3;   // 미사일 카메라는 비스듬히 (높이가 느껴지게)
  P3.phi += (tgt - P3.phi) * (1 - Math.exp(-4.2 * dt));
  if (Math.abs(tgt - P3.phi) < 2e-4) P3.phi = tgt;
  P3.T = Math.tan(P3.phi); P3.cyk = Math.cos(P3.phi); P3.zk = Math.sin(P3.phi); P3.k3 = clamp(P3.phi / PHI3, 0, 1);
}
function updateCamera(dt, v) {
  updateTilt(dt, v);
  let tx = v ? v.x : WORLD / 2, ty = v ? v.y : WORLD / 2, vs;
  if (v && !v.alive && v.rag && ragdolls.includes(v.rag)) { tx = v.rag.x; ty = v.rag.y; }   // 쓰러지면 날아가는 몸을 따라감
  if (game.siloCam) { const C = game.siloCam; tx = C.x; ty = ballisticScreenY(C.y, C.z); vs = siloCamView(C); }
  else if (game.ulCam) { tx = game.ulCam.x; ty = game.ulCam.y; vs = UPLINK.view; }
  else if (game.drone) { tx = game.drone.x; ty = game.drone.y; vs = 1650; }
  else if (v && v.state === 'plane' && plane) { tx = plane.x; ty = plane.y; vs = 2700; }
  else if (v && v.state === 'air') vs = lerp(SCOPE_VIEW[v.inv.scope] || 900, 2600, v.air);
  else {
    vs = v ? (SCOPE_VIEW[v.inv.scope] || 900) : 1200;
    if (v && v.building && !v.vehicle && !v.elev && v.state === 'ground') vs = INDOOR_VIEW;
    if (v && v.vehicle) vs += Math.min(600, Math.abs(v.vehicle.fwd) * 1.1) + (v.vehicle.z > 0 ? 200 : 0);
    if (v && v.elev) vs *= 1.3;
    if (v && v.state === 'jump') vs += 450;
  }
  if (game.demo) vs = 1250;
  if (game.ulCam) vs = UPLINK.view;
  if (game.siloCam) vs = siloCamView(game.siloCam);
  const rpFree = typeof RP !== 'undefined' && RP.active && RP.camMode === 'free';
  if (typeof RP !== 'undefined' && RP.active) {
    if (rpFree) { tx = RP.freeX; ty = RP.freeY; vs = 1350; }
    vs /= (RP.zoomMul || 1);
  }
  vs *= 1 + P3.k3 * 0.08;
  const z = game.drone || game.ulCam || game.siloCam || rpFree ? 0 : viewHeight(v);
  ty -= z * P3.T;
  const target = Math.min(W, H) / vs;
  cam.scale += (target - cam.scale) * (1 - Math.exp(-(game.siloCam ? 5 : 4) * dt));
  const kp = 1 - Math.exp(-(game.demo ? 2.5 : game.drone ? 10 : rpFree ? 24 : 18) * dt);
  cam.x += (tx - cam.x) * kp; cam.y += (ty - cam.y) * kp;
  cam.shake = Math.max(0, cam.shake - dt * 32);
  if (game.siloCam) Sfx.setListener(tx, game.siloCam.y, false);   // 미사일 카메라: 소리도 미사일 쪽에서
  else Sfx.setListener(v ? v.x : cam.x, v ? v.y : cam.y, !!(v && v.building));
  updateAmbience(dt, v);
}
function worldToScreen(x, y, z) { return { x: W / 2 + (x - cam.x) * cam.scale, y: H / 2 + ((y - cam.y) * P3.cyk - (z || 0) * P3.zk) * cam.scale }; }
function screenToWorld(sx, sy, z) { return { x: cam.x + (sx - W / 2) / cam.scale, y: cam.y + ((sy - H / 2) / cam.scale + (z || 0) * P3.zk) / P3.cyk }; }
function inView(x, y, m) { return x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.yb + m; }
function lift(z) { if (z && P3.T > 1e-4) ctx.translate(0, -z * P3.T); }
// 플레이어 조준점: 2.5D에서 높은 곳의 대상(감시탑/기구)에 커서를 올리면 그 대상을 겨냥
function aimPoint(e) {
  const gz = 16 + (e.elev ? TOWER_Z : 0);
  let w = screenToWorld(mouse.x, mouse.y, gz);
  if (P3.T > 0.05) {
    let best = null, bd = 34;
    const cand = (x, y, z, r) => { const s = worldToScreen(x, y, z); const d = Math.hypot(s.x - mouse.x, s.y - mouse.y) - r * cam.scale; if (d < bd) { bd = d; best = { x, y }; } };
    for (const o of entities) if (o !== e && o.alive && o.state === 'ground' && o.elev) cand(o.x, o.y, TOWER_Z + 20, PR);
    for (const B of balloons) cand(B.x, B.y, B.z, 40);
    if (best) w = best;
  }
  return w;
}
