// ================= UI: 직접 그린 아이콘 · 스태미나 휠 · 낙하 속도계 · 재장전 링 =================
// 아이콘: 24×24 선 그림. 메뉴(DOM)는 SVG로, 게임 화면(캔버스)은 Path2D로 같은 모양을 그린다.
const ICONS = {
  night: 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z',
  storm: 'M7 16.5a4 4 0 0 1 .4-8A5.5 5.5 0 0 1 18 10a3.3 3.3 0 0 1-.5 6.5M12.5 12l-2.2 4h3.4l-2.2 4.5',
  lowgrav: 'M16.5 12a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0M3 15.5c1 1.8 17.6-4.6 18-7',
  sniper: 'M18 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5',
  cars: 'M3.5 16.5h17v-4l-2-5h-13l-2 5zM3.5 12.5h17M6.5 16.5v2.5M17.5 16.5v2.5M7 14.5h.01M17 14.5h.01',
  golden: 'M6.5 4.5h11l3.5 5-9 10.5-9-10.5zM3 9.5h18M10 4.5l2 15.5 2-15.5',
  chaos: 'M19.5 15a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0M12 11.5L4 3.5M15.5 10.5L10 5M11 15.5L5.5 10',
  classic: 'M3 11a9 7 0 0 1 18 0zM3 11l9 9.5 9-9.5M8.5 11l3.5 9.5 3.5-9.5',
  mutation: 'M4.5 4.5h15v15h-15zM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01',
  custom: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  daily: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5v4.5M15.5 3.5v4.5M8 14.5h3',
  training: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9M12 11.8v.4',
  loot: 'M7 9a5 5 0 0 1 10 0v11H7zM9.5 4.5h5M7 13.5h10M11 13.5v2h2v-2',
  zone: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0',
  win: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.8 3.8M16 6h3.5a3.5 3.5 0 0 1-3.8 3.8M12 13v4M8 20.5h8M9.5 17h5',
  normal: 'M3 19c2-4 4-6 7-6s4 2 6 2 3-1 5-2M8 13l2-5 2 4M15 13.5l1.5-3 1.5 3M3 19h18',
  twin: 'M2.5 15.5c2-3.5 5.5-3.5 7.5 0M13 13.5c2.4-4.5 6-4.5 8.5 0M2 19h20',
  archi: 'M2 16c1.2-2.2 3.4-2.2 4.6 0M9 12.5c1.6-3 4.4-3 6 0M16.5 17c1.1-2 3.1-2 4.2 0M5 8.5c.9-1.6 2.4-1.6 3.3 0M2 20h20',
  lake: 'M3 9.5c3-2 6 2 9 0s6-2 9 0M3 14.5c3-2 6 2 9 0s6-2 9 0M3 19.5c3-2 6 2 9 0s6-2 9 0',
  volcano: 'M2.5 20l6.5-10h6l6.5 10zM10.5 6.5l.8 2M14.5 4l-1 4M12 2.5v4',
  chart: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6',
  dice: 'M4.5 4.5h15v15h-15zM9 9h.01M15 15h.01M15 9h.01M9 15h.01',
  minefield: 'M4 20h16M7 20a5 3 0 0 1 10 0M12 14v-3M12 4l5 7H7z',
  aimbot: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 12h.01M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0',
  fuel: 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M8 7h4M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3',
  wrench: 'M14.5 5.5a4 4 0 0 0 4.8 4.8l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0 4.8 4.8M14.5 5.5l2-2',
  beam: 'M9 6a6 6 0 0 0 0 12zM13 8h8M13 12h8M13 16h8',
  ammo: 'M9 21V10c0-3 1.5-5.5 3-7 1.5 1.5 3 4 3 7v11zM9 17h6',
  missile: 'M12 2.5c2 1.8 3 4 3 7v8h-6v-8c0-3 1-5.2 3-7zM9 13.5l-3 3v3h3M15 13.5l3 3v3h-3M10.5 20.5l1.5 1.5 1.5-1.5',
  skull: 'M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4 2.5 5v3h9v-3c1.3-1 2.5-2.5 2.5-5a7 7 0 0 0-7-7zM9 11h.01M15 11h.01M10 18v3M14 18v3',
  crown: 'M3.5 8.5l4.5 4 4-6.5 4 6.5 4.5-4-1.8 10H5.3zM5.5 21h13',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  alert: 'M12 3.5L2.8 19.5h18.4zM12 9.5v4.5M12 16.8h.01',
  drop: 'M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0c0-4.2-6-10.8-6-10.8zM9.5 14.5a2.5 2.5 0 0 0 2.5 2.5',
  hand: 'M8 12.5V6a1.5 1.5 0 0 1 3 0v5.5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11.5V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.6 6.5-6.2 6.5-2.6 0-4.3-1.3-5.4-3.4L3.6 13.5a1.5 1.5 0 0 1 2.6-1.5L8 14.5',
  question: 'M8.8 8.8a3.3 3.3 0 1 1 4.7 3c-1 .5-1.5 1.2-1.5 2.2v.6M12 18h.01',
  flame: 'M12 21c-3.5 0-6-2.4-6-5.8 0-3.6 3-5.7 4-9.2 2.6 2 3.3 4.2 3 6.2 1-.6 1.6-1.7 1.8-2.8 1.6 1.6 3.2 3.6 3.2 5.8 0 3.4-2.5 5.8-6 5.8z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  shock: 'M12 11.5v1M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.5 9.5 0 0 0 0 13M18.5 5.5a9.5 9.5 0 0 1 0 13',
  potato: 'M7.5 6.5c3-3 9.5-2.5 11.5 1.5s.5 10-3.5 11.5-10.5 1-11.5-3 .5-7.5 3.5-10zM10 10.5h.01M14.5 9.5h.01M12.5 14.5h.01',
  rush: 'M13 3L5 13.5h6L10 21l8-10.5h-6z',
  scope: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15M12 2v5M12 17v5M2 12h5M17 12h5',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  play: 'M7 4.5v15l12-7.5z',
  sliders: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4M4 12h14',
  chevL: 'M15 5l-7 7 7 7',
  chevR: 'M9 5l7 7-7 7',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
  home: 'M4 11l8-6.5 8 6.5M6 9.5V20h12V9.5',
  redo: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v5h-5',
  back: 'M10 5.5L3.5 12l6.5 6.5M4 12h16.5',
  sound: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11',
  muted: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9.5l5 5M21.5 9.5l-5 5',
  film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.5h4M4 14.5h4M16 9.5h4M16 14.5h4',
  pause: 'M7.5 5v14M16.5 5v14',
  skipPrev: 'M6 5v14M18 5l-9 7 9 7z',
  skipNext: 'M18 5v14M6 5l9 7-9 7z',
  stepBack: 'M15 6l-6 6 6 6M9 6v12',
  stepFwd: 'M9 6l6 6-6 6M15 6v12',
  camFree: 'M4 12h16M12 4v16M7 9l-3 3 3 3M17 9l3 3-3 3M9 7l3-3 3 3M9 17l3 3 3-3',
  camFollow: 'M12 7a3 3 0 1 0 0 6a3 3 0 1 0 0-6M6.5 20a5.5 5.5 0 0 1 11 0M3 7V3h4M21 7V3h-4M3 17v4h4M21 17v4h-4',
  camAuto: 'M4 6h16v12H4zM10 9.5l5 2.5-5 2.5z',
  layers: 'M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5',
  map: 'M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  upload: 'M12 16V5M7 10l5-5 5 5M5 20h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5L17 7M7 17l-1.5 1.5',
  menu: 'M4 6.5h16M4 12h16M4 17.5h16',
  weather: 'M7 17.5a4 4 0 0 1 .4-7.8A5.2 5.2 0 0 1 17 11a3 3 0 0 1-.4 6.5zM9 20l-1 2M13.5 20l-1 2M5 12.5h14',
  daycycle: 'M12 3v2.5M12 18.5V21M4.5 12H2M7 7L5.2 5.2M7 17l-1.8 1.8M12 7a5 5 0 0 0 0 10V7zM15.5 8.5A5.5 5.5 0 0 1 15.5 17a4.5 4.5 0 0 0 0-8.5z',
  eyeOff: 'M3 3l18 18M10.5 10.5a2.5 2.5 0 0 0 3.5 3.5M6.5 6.5C4.2 8.2 2.5 12 2.5 12S6 18.5 12 18.5c1.9 0 3.6-.5 5-1.3M9.5 5.8C10.3 5.6 11.1 5.5 12 5.5c6 0 9.5 6.5 9.5 6.5s-1 1.9-2.8 3.6',
};
function svgIcon(id, cls) {
  const d = ICONS[id]; if (!d) return '';
  return `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
}
const iconPaths = {};
function drawIcon(id, x, y, s, col, lw) {
  if (typeof Path2D === 'undefined' || !ICONS[id]) return false;
  const p = iconPaths[id] || (iconPaths[id] = new Path2D(ICONS[id]));
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.strokeStyle = col; ctx.lineWidth = lw || 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(p);
  ctx.restore();
  return true;
}

// ---------- 스태미나 휠: 캐릭터 옆에 작게, 쓸 때만 나타남 ----------
// 가득 차고 1초 지나면 사라지고, 지치면 붉게 깜빡인다. 차량에서는 같은 자리에 부스터 휠.
let stamFade = 0;
function drawStaminaWheel(p, dt) {
  const v = p.vehicle;
  let k, show, col, bg = 'rgba(0,0,0,0.45)', warn = false, label = '', capK = 1;
  if (v) { k = (v.boost === undefined ? 100 : v.boost) / 100; show = k < 0.995 || v.boostOn; col = v.boostLock ? '#ff7a59' : v.boostOn ? '#7df9ff' : '#4cc9f0'; warn = !!v.boostLock; }
  else { k = (p.stam === undefined ? 100 : p.stam) / 100; show = (p.stamShowT || 0) > 0; col = p.exhausted ? '#ff7a59' : k < 0.3 ? '#ffcf5c' : '#7ee07e'; warn = !!p.exhausted; capK = stamCap(p) / 100; }
  stamFade = clamp(stamFade + (show ? 1 : -1) * (dt || 1 / 60) * 5, 0, 1);
  if (stamFade <= 0.01) return;
  const s = worldToScreen(p.x, p.y, viewHeight(p) + LEG_H);
  const r = 8.5 * clamp(cam.scale * 1.5, 0.85, 1.25), cx = s.x + r + 20 * clamp(cam.scale * 1.5, 0.85, 1.3), cy = s.y - r - 12;
  const pulse = warn ? 0.55 + 0.45 * Math.sin(game.time * 14) : 1;
  ctx.save(); ctx.globalAlpha = stamFade;
  ctx.lineWidth = r * 0.55; ctx.lineCap = 'butt';
  // 배경 고리도 지금 단계 최대치(60/80/100%)까지만
  ctx.strokeStyle = bg; ctx.beginPath(); if (capK >= 0.999) circle(ctx, cx, cy, r); else ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * capK); ctx.stroke();
  ctx.globalAlpha = stamFade * pulse;
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0, 1)); ctx.stroke();
  // 다시 달릴 수 있는 지점 표시 (지쳤을 때)
  if (warn) {
    const rk = (v ? BOOST.restart : STAM.restart) / 100, a = -Math.PI / 2 + TAU * rk;
    ctx.globalAlpha = stamFade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - r * 0.4), cy + Math.sin(a) * (r - r * 0.4)); ctx.lineTo(cx + Math.cos(a) * (r + r * 0.4), cy + Math.sin(a) * (r + r * 0.4)); ctx.stroke();
  }
  // 단계가 막 올랐을 때: 원 바깥으로 퍼지는 고리
  const up = v ? 1 : game.time - (p.stamUpT || -9);
  if (up < 0.7) { const u = up / 0.7; ctx.globalAlpha = stamFade * (1 - u); ctx.strokeStyle = '#b8ffb8'; ctx.lineWidth = 2; circle(ctx, cx, cy, r * (1.2 + u * 1.3)); ctx.stroke(); }
  ctx.restore();
  if (label && stamFade > 0.5) txt(label, cx, cy + r + 10, 8.5, 'rgba(255,255,255,0.7)', 'center', 900, 2);
}

// ---------- 고도계 + 낙하 속도계 (항공 계기 스타일: 고도 테이프 + 수직 속도) ----------
// 안전 범위 표시는 없음 — 플레이어가 감으로 조절. 착지 시 낙하 피해가 30 이상일 속도면 빨갛게.
function fallSpeedMs(f) { return DROP_ALT / AIR_TIME * (f || 1); }
function drawAltimeter(p) {
  const k = clamp(p.air, 0, 1), alt = k * DROP_ALT, f = p.fall || 1, vs = fallSpeedMs(f);
  const hot = fallDamage(p, f) >= 30;
  const h = Math.round(clamp(H * 0.32, 170, 260)), x = Math.round(W / 2 + clamp(W * 0.17, 150, 260)), y = Math.round(H / 2 - h / 2);
  const tw = 64, gap = 8, vw = 62, pw = tw + gap + vw + 20;
  panel(x - 10, y - 30, pw, h + 48, 4, 0.6);
  txt('ALT', x + tw / 2, y - 15, 10, '#8b95a7', 'center', 900);
  txt('V/S', x + tw + gap + vw / 2, y - 15, 10, '#8b95a7', 'center', 900);
  // 고도 테이프: 현재 고도를 가운데 두고 눈금이 위아래로 흐름 (±220m 보임)
  const span = 440, ppm = h / span, cy = y + h / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, tw, h); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x, y, tw, h);
  ctx.fillStyle = 'rgba(126,224,126,0.18)'; const gy = cy + alt * ppm; if (gy < y + h) ctx.fillRect(x, gy, tw, y + h - gy);   // 지면
  for (let m = Math.floor((alt - span / 2) / 20) * 20; m <= alt + span / 2; m += 20) {
    if (m < 0) continue;
    const ty = cy - (m - alt) * ppm, big = m % 100 === 0;
    ctx.fillStyle = big ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.25)'; ctx.fillRect(x + tw - (big ? 12 : 7), ty - 0.5, big ? 12 : 7, 1);
    if (big) txt(String(m), x + tw - 16, ty, 10, '#aeb6c2', 'right', 800);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, h - 1);
  // 현재 고도 지시 상자
  ctx.fillStyle = '#0c1118'; ctx.fillRect(x - 2, cy - 11, tw + 4, 22); ctx.strokeStyle = '#e6e9ee'; ctx.lineWidth = 1.2; ctx.strokeRect(x - 1.5, cy - 10.5, tw + 3, 21);
  txt(Math.round(alt) + 'm', x + tw / 2, cy, 13, '#ffffff', 'center', 900);
  // 수직 속도: 세로 막대(아래로 차오름) + 숫자
  const vx = x + tw + gap, vmax = fallSpeedMs(DIVE.max), vk = clamp(vs / vmax, 0, 1), col = hot ? '#ff4d4d' : '#e6e9ee';
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(vx, y, 8, h);
  ctx.fillStyle = hot ? 'rgba(255,77,77,0.85)' : 'rgba(159,231,255,0.7)'; ctx.fillRect(vx, y, 8, h * vk);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.strokeRect(vx + 0.5, y + 0.5, 7, h - 1);
  if (hot) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(game.time * 14);
  txt(String(Math.round(vs)), vx + 14 + (vw - 14) / 2, cy - 4, 20, col, 'center', 900);
  ctx.globalAlpha = 1;
  txt('m/s', vx + 14 + (vw - 14) / 2, cy + 14, 10, hot ? '#ff8a8a' : '#8b95a7', 'center', 800);
  // 아래로 향하는 화살표 (속도에 비례해 길어짐)
  const ay = cy + 30, al = 8 + 18 * vk, axx = vx + 14 + (vw - 14) / 2;
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(axx, ay); ctx.lineTo(axx, ay + al); ctx.moveTo(axx - 4, ay + al - 5); ctx.lineTo(axx, ay + al); ctx.lineTo(axx + 4, ay + al - 5); ctx.stroke();
}

// ---------- 재장전 · 탄약: 조준선 주변 ----------
function drawReloadRing(p, mx, my) {
  const g = curGun(p); if (!g || p.slot > 1) return;
  const G = GUNS[g.id];
  if (g.reloadT > 0) {
    const k = clamp(1 - g.reloadT / (g.reloadMax || 1), 0, 1), r = 19;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5; circle(ctx, mx, my, r); ctx.stroke();
    ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
    // 산탄총처럼 한 발씩 넣는 총: 들어간 탄 수
    const label = G.shell ? `${g.mag} / ${gunMag(g)}` : Lg('재장전', 'RELOAD');
    txt(label, mx, my + r + 14, 12, '#ffe29a', 'center', 900, 3);
    return;
  }
  const res = p.inv.ammo[G.ammo];
  if (g.mag <= 0) {
    // 탄이 하나도 없으면: 총을 꺼낼 때와 빈 총을 쏘려 할 때만 잠깐 보였다가 사라짐
    const a = (0.6 + 0.4 * Math.sin(game.time * 10)) * (res > 0 ? 1 : firstHint('noammo' + p.slot + g.id + (p.dryAt || 0), 'ammo'));
    ctx.globalAlpha = a;
    txt(res > 0 ? Lg('R 재장전', 'R  Reload') : Lg('탄약 없음', 'No ammo'), mx, my + 30, 12, '#ff6b6b', 'center', 900, 3);
    ctx.globalAlpha = 1;
  } else if (g.mag <= Math.ceil(gunMag(g) * 0.25)) {
    // 남은 탄을 작은 점으로 (최대 10개)
    const n = Math.min(g.mag, 10), w = n * 5;
    for (let i = 0; i < n; i++) { ctx.fillStyle = '#ffb35c'; ctx.fillRect(mx - w / 2 + i * 5, my + 24, 3, 6); }
    if (g.mag <= 3 && res <= 0) txt(Lg('예비탄 없음', 'No reserve'), mx, my + 40, 9.5, '#ff9f6b', 'center', 800, 3);
  }
}

// ---------- 순위표 ----------
// 정렬: 생존자 먼저 → 처치 → 피해량 → 늦게 탈락한 순
function lbRanking() {
  const list = entities.filter(e => !e.dummy && !(game.training && e === TRAIN.range));
  list.sort((a, b) => (b.alive - a.alive) || b.kills - a.kills || (b.dmg || 0) - (a.dmg || 0) || (b.deathT || 0) - (a.deathT || 0));
  return list;
}
const LB_GOLD = '#f2b632', LB_RANK = ['#f2b632', '#cfd5de', '#d39a62'];
function lbStatus(e) { return !e.alive ? Lg('탈락', 'Out') : e.state === 'plane' ? Lg('기내', 'Plane') : e.state === 'air' ? Lg('낙하', 'Falling') : Lg('생존', 'Alive'); }
// Tab을 누르고 있는 동안 (게임은 계속 진행)
function lbBountyMark(x, y) { const r = 5; ctx.fillStyle = '#ffcf5c'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
function drawLeaderboard() {
  const list = lbRanking(), me = viewerEntity();
  const rh = 24, rows = Math.min(list.length, Math.max(6, Math.floor((H - 260) / rh)));
  let shown = list.slice(0, rows);
  if (player && list.indexOf(player) >= rows) shown = shown.slice(0, rows - 1).concat([player]);   // 내 줄은 항상 보이게
  const w = 470, h = 82 + shown.length * rh, x = Math.round(W / 2 - w / 2), y = Math.round(Math.max(96, H / 2 - h / 2));
  panel(x, y, w, h, 3, 0.92);
  txt(Lg('순위표', 'LEADERBOARD'), x + 18, y + 22, 15, '#ffffff', 'left', 900);
  txt(Lg(`생존 ${countAlive()} / ${list.length}`, `${countAlive()} / ${list.length} alive`), x + w - 18, y + 22, 12, '#8a93a2', 'right', 800);
  const cx = [x + 30, x + 52, x + w - 168, x + w - 104, x + w - 18], hy = y + 52;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 10, y + 38, w - 20, 1); ctx.fillRect(x + 10, hy + 10, w - 20, 1);
  txt('#', cx[0], hy, 10.5, '#6f7886', 'right', 800); txt(Lg('이름', 'NAME'), cx[1], hy, 10.5, '#6f7886', 'left', 800);
  txt(Lg('처치', 'KILLS'), cx[2], hy, 10.5, '#6f7886', 'center', 800); txt(Lg('피해량', 'DMG'), cx[3], hy, 10.5, '#6f7886', 'center', 800); txt(Lg('상태', 'STATUS'), cx[4], hy, 10.5, '#6f7886', 'right', 800);
  shown.forEach((e, i) => {
    const ry = y + 66 + i * rh, rank = list.indexOf(e) + 1, mine = e === player, yy = ry + rh / 2;
    if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,0.025)'; ctx.fillRect(x + 10, ry, w - 20, rh); }
    if (mine || e === me) { ctx.fillStyle = mine ? 'rgba(242,182,50,0.12)' : 'rgba(76,179,224,0.10)'; ctx.fillRect(x + 10, ry, w - 20, rh); ctx.fillStyle = mine ? LB_GOLD : '#4cb3e0'; ctx.fillRect(x + 10, ry, 3, rh); }
    if (i > 0 && rank !== list.indexOf(shown[i - 1]) + 2) { ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x + 20, ry, w - 40, 1); }   // 건너뛴 순위
    const col = !e.alive ? '#5f6774' : mine ? LB_GOLD : '#e6e9ee';
    txt(String(rank), cx[0], yy, 12, e.alive && rank <= 3 ? LB_RANK[rank - 1] : col, 'right', 900);
    txt(e.name, cx[1], yy, 12.5, col, 'left', mine ? 900 : 700);
    if (e === game.bounty && e.alive) { ctx.font = `${mine ? 900 : 700} 12.5px ${FONT}`; lbBountyMark(cx[1] + ctx.measureText(e.name).width + 10, yy); }
    txt(String(e.kills), cx[2], yy, 13, col, 'center', 900);
    txt(String(Math.round(e.dmg || 0)), cx[3], yy, 12, e.alive ? '#a9b1bd' : '#5f6774', 'center', 700);
    ctx.fillStyle = e.alive ? (e.state === 'ground' ? '#4fb36a' : '#4cb3e0') : '#4a515c';
    const st = lbStatus(e); ctx.font = `700 11px ${FONT}`; const sw = ctx.measureText(st).width;
    ctx.fillRect(cx[4] - sw - 10, yy - 2.5, 5, 5);
    txt(st, cx[4], yy, 11, e.alive ? '#a9b1bd' : '#5f6774', 'right', 700);
  });
}
// 미니 순위표: 1~5위 + 내 순위 (오른쪽 위, 맵 정보 아래). 일시정지 메뉴에서 켜고 끔.
function drawMiniBoard(x, y, w) {
  if (game.demo || !player || plane && player.state === 'plane' && game.time < 3) return;
  const list = lbRanking(), mi = list.indexOf(player);
  const top = list.slice(0, 5), extra = mi >= 5 ? player : null, rh = 18;
  const h = 24 + top.length * rh + (extra ? rh + 5 : 0) + 4;
  panel(x, y, w, h, 3, 0.55);
  txt(Lg('순위', 'RANK'), x + 9, y + 12, 10, '#8a93a2', 'left', 800);
  txt(Lg('처치', 'K'), x + w - 9, y + 12, 10, '#8a93a2', 'right', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 6, y + 22, w - 12, 1);
  const row = (e, ry) => {
    const rank = list.indexOf(e) + 1, mine = e === player, yy = ry + rh / 2, col = !e.alive ? '#5f6774' : mine ? LB_GOLD : '#dfe3e9';
    if (mine) { ctx.fillStyle = 'rgba(242,182,50,0.12)'; ctx.fillRect(x + 3, ry, w - 6, rh); ctx.fillStyle = LB_GOLD; ctx.fillRect(x + 3, ry, 2, rh); }
    txt(String(rank), x + 20, yy, 11, e.alive && rank <= 3 ? LB_RANK[rank - 1] : col, 'right', 900);
    ctx.font = `${mine ? 900 : 700} 11.5px ${FONT}`;
    const bty = e === game.bounty && e.alive;
    let nm = e.name; const maxW = w - 64 - (bty ? 14 : 0); while (nm.length > 1 && ctx.measureText(nm).width > maxW) nm = nm.slice(0, -1);
    txt(nm === e.name ? nm : nm + '…', x + 27, yy, 11.5, col, 'left', mine ? 900 : 700);
    if (bty) lbBountyMark(x + 27 + ctx.measureText(nm === e.name ? nm : nm + '…').width + 9, yy);
    txt(String(e.kills), x + w - 9, yy, 11.5, col, 'right', 900);
  };
  top.forEach((e, i) => row(e, y + 25 + i * rh));
  if (extra) { const ry = y + 25 + top.length * rh + 3; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x + 6, ry - 2, w - 12, 1); row(extra, ry + 2); }
}

// ---------- 차량 계기판 (HP 막대 바로 위) ----------
function vehKeyChip(k, x, y) {
  ctx.font = `900 10px ${FONT}`; const w = Math.max(16, ctx.measureText(k).width + 8);
  ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x, y - 8, w, 16); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y - 7.5, w - 1, 15);
  txt(k, x + w / 2, y, 10, '#e6e9ee', 'center', 900); return w;
}
function drawVehicleDash(p) {
  const v = p.vehicle; if (!v) return;
  const D = VEHICLES[v.type], dark = MUT.night || (typeof isWeatherDark === 'function' && isWeatherDark());
  const w = (D.gun || D.wpn) ? (dark ? 396 : 344) : (dark ? 336 : 320), h = D.gun || D.wpn ? 111 : 92, x = Math.round(W / 2 - w / 2), y = H - 60 - 10 - h;
  panel(x, y, w, h, 4, 0.62);
  // 속도계: 반원 게이지 + 바늘
  const kmh = Math.round(Math.abs(v.fwd) * 0.36), vmax = D.maxSpeed * 0.36 * 1.35, sk = clamp(kmh / vmax, 0, 1);
  const cx = x + 52, cy = y + 44, r = 30, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
  ctx.lineCap = 'butt'; ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
  ctx.strokeStyle = v.boostOn ? '#7df9ff' : '#ffcf5c'; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + (a1 - a0) * sk); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9)); ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5)); ctx.stroke(); }
  // 가운데 숫자: 고정 폭 숫자(tabular) + 얇은 단위, 계기판처럼
  ctx.save(); ctx.font = `800 21px ${FONT}`; if ('fontVariantNumeric' in ctx) ctx.fontVariantNumeric = 'tabular-nums';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.5px';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(String(kmh), cx, cy + 1);
  ctx.restore();
  txt('km/h', cx, cy + 17, 8.5, '#8b95a7', 'center', 700);
  // 오른쪽: 이름 + 내구도 + 연료
  const rx = x + 100;
  txt(D.name, rx, y + 13, 12, '#ffffff', 'left', 900);
  const hk0 = v.hp / D.hp;
  if (hk0 < 0.3 && Math.sin(game.time * 12) > -0.25) {
    ctx.font = `900 12px ${FONT}`; const nw = ctx.measureText(D.name).width;
    const bx0 = rx + nw + 8, eb = Lg('엔진 손상', 'ENG DMG');
    ctx.font = `900 9px ${FONT}`; const bw0 = ctx.measureText(eb).width + 10;
    ctx.fillStyle = 'rgba(229,72,77,0.88)'; rrect(ctx, bx0, y + 5, bw0, 15, 2); ctx.fill();
    txt(eb, bx0 + bw0 / 2, y + 12.5, 9, '#ffffff', 'center', 900);
  }
  if (dark) { const on = beamOn(v); drawIcon('beam', x + w - 26, y + 5, 16, on ? '#ffe08a' : '#5d6676', 2); }
  // 막대 줄: 숫자(라벨)는 판 안쪽 오른쪽 끝에 맞추고, 가장 긴 라벨만큼 막대를 줄임 (탄 수가 길어도 안 삐져나옴)
  const rows = [];
  const bar = (iy, icon, k, col, label, warn) => rows.push({ iy, icon, k, col, label: String(label), warn });
  const hk = clamp(v.hp / D.hp, 0, 1), fk = clamp(v.fuel == null ? 1 : v.fuel, 0, 1);
  const filling = fk < 1 && !game.training && Math.abs(v.vx) + Math.abs(v.vy) < 60 && (isBoat(v) ? !!boatFuelSpot(v) : pumpNear(v.x, v.y, FUEL.pumpR));
  bar(y + 33, 'wrench', hk, hk < 0.25 ? '#ff4d6d' : hk < 0.5 ? '#ffb547' : '#eef3f8', String(Math.ceil(Math.max(0, v.hp))), hk < 0.25);
  bar(y + 52, 'fuel', fk, filling ? '#7dff8a' : fk < FUEL.low ? '#ff4d6d' : '#ffcf5c', filling ? '+' + Math.round(fk * 100) + '%' : Math.round(fk * 100) + '%', fk < FUEL.low && !filling);
  if (D.gun) { const hk2 = clamp(v.heat || 0, 0, 1), over = v.over > 0; bar(y + 71, 'flame', over ? v.over / MINIGUN.lock : hk2, over ? '#ff4d6d' : hk2 > 0.7 ? '#ff9a5c' : '#c9d3de', over ? Lg('과열', 'HOT') : Math.round(hk2 * 100) + '%', over); }
  if (D.wpn) { const W = VEH_WPN[D.wpn], ld = v.load == null ? W.load : v.load, inv = p.inv.ammo[W.ammo] || 0, k = ld / W.load; bar(y + 71, D.wpn === 'mg' ? 'ammo' : 'missile', k, ld + inv <= 0 ? '#ff4d6d' : '#c9d3de', inv > 0 ? ld + ' / ' + inv : String(ld), ld + inv <= 0); }
  ctx.font = `900 11.5px ${FONT}`;
  const lw = Math.max(30, ...rows.map(r => ctx.measureText(r.label).width)), right = x + w - 10, bx = rx + 22, bw = Math.max(40, right - lw - 8 - bx);
  for (const r of rows) {
    const { iy } = r;
    drawIcon(r.icon, rx, iy - 8, 16, r.warn ? r.col : '#aeb6c2', 2);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(bx, iy - 4, bw, 8);
    if (r.warn) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(game.time * 10);
    ctx.fillStyle = r.col; ctx.fillRect(bx, iy - 4, bw * clamp(r.k, 0, 1), 8);
    ctx.globalAlpha = 1;
    for (let i = 1; i < 4; i++) { ctx.fillStyle = 'rgba(10,14,20,0.6)'; ctx.fillRect(bx + bw * i / 4 - 0.5, iy - 4, 1, 8); }
    txt(r.label, right, iy, 11.5, r.warn ? r.col : '#e6e9ee', 'right', 900);
  }
  // 조작 안내 (작게, 모든 탑승물 SPACE 드리프트 공통 표시 + 드라이브바이 안내 제거)
  let kx = x + 10; const ky = y + h - 11;
  ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x + 8, y + h - 22, w - 16, 1);
  const items = [['F', Lg('하차', 'Exit')], ['SHIFT', Lg('부스터', 'Boost')], ['SPACE', Lg('드리프트', 'Drift')]];
  if (D.gun) items.push(['LMB', Lg('미니건', 'Minigun')]);
  else if (D.wpn) items.push(['LMB', vehWpnName(D)]);
  if (dark) items.push(['L', Lg('하이빔', 'Beams')]);
  ctx.globalAlpha = 0.85;
  for (const [k, t] of items) { kx += vehKeyChip(k, kx, ky) + 4; ctx.font = `800 10px ${FONT}`; txt(t, kx, ky, 10, '#aeb6c2', 'left', 800); kx += ctx.measureText(t).width + 12; }
  ctx.globalAlpha = 1;
}
