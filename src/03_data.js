// ================= 게임 데이터 =================
const RARITY = [
  { name: '일반', color: '#c9ced6' },
  { name: '고급', color: '#63d471' },
  { name: '희귀', color: '#4ea8ff' },
  { name: '영웅', color: '#c27dff' },
  { name: '전설', color: '#ffb83b' },
];
const AMMO = {
  '9mm': { name: '9mm', color: '#f4c542', stack: 30 },
  '556': { name: '5.56mm', color: '#5fd068', stack: 30 },
  '762': { name: '7.62mm', color: '#4ea8ff', stack: 30 },
  '12g': { name: '12게이지', color: '#ff5b4f', stack: 10 },
  'msl': { name: '미사일', color: '#ff8a3c', stack: 2 },
};
const AMMO_KEYS = Object.keys(AMMO);

// cls: pistol smg shotgun ar dmr sniper lmg launcher
const GUNS = {
  m9:     { name: 'M9',         cls: 'pistol',  ammo: '9mm', dmg: 13,  rate: 0.16,  auto: false, speed: 1700, spread: 0.05,  moveSpread: 0.09, mag: 15,  reload: 1.4, range: 750,  rarity: 0, recoil: 1.2, len: 16, w: 5, color: '#3a3f47', sound: 'pistol',  moveMul: 1.0 },
  deagle: { name: '데저트 이글', cls: 'pistol',  ammo: '762', dmg: 36,  rate: 0.32,  auto: false, speed: 2000, spread: 0.035, moveSpread: 0.08, mag: 7,   reload: 1.9, range: 900,  rarity: 2, recoil: 3.2, len: 19, w: 6, color: '#b7bcc4', sound: 'deagle',  moveMul: 1.0 },
  mp5:    { name: 'MP5',        cls: 'smg',     ammo: '9mm', dmg: 10,  rate: 0.075, auto: true,  speed: 1650, spread: 0.07,  moveSpread: 0.10, mag: 30,  reload: 2.0, range: 700,  rarity: 0, recoil: 0.8, len: 27, w: 6, color: '#2d3138', sound: 'smg',     moveMul: 1.0 },
  vector: { name: '벡터',       cls: 'smg',     ammo: '9mm', dmg: 9,   rate: 0.05,  auto: true,  speed: 1650, spread: 0.075, moveSpread: 0.09, mag: 33,  reload: 1.8, range: 650,  rarity: 2, recoil: 0.7, len: 26, w: 7, color: '#45484d', sound: 'smg',     moveMul: 1.0 },
  m870:   { name: 'M870',       cls: 'shotgun', ammo: '12g', dmg: 11,  rate: 0.9,   auto: false, speed: 1500, spread: 0.2,   moveSpread: 0.22, mag: 5,   reload: 0.55, shell: true, range: 420, rarity: 0, recoil: 4,   len: 32, w: 6, color: '#6b4528', sound: 'shotgun', moveMul: 1.0, pellets: 9, pump: true },
  spas:   { name: 'SPAS-12',    cls: 'shotgun', ammo: '12g', dmg: 10,  rate: 0.5,  auto: false, speed: 1500, spread: 0.17,  moveSpread: 0.19, mag: 8,   reload: 0.45, shell: true, range: 440, rarity: 3, recoil: 3.5, len: 34, w: 7, color: '#24272c', sound: 'shotgun', moveMul: 1.0, pellets: 8 },
  ak47:   { name: 'AK-47',      cls: 'ar',      ammo: '762', dmg: 14,  rate: 0.1,   auto: true,  speed: 1900, spread: 0.055, moveSpread: 0.10, mag: 30,  reload: 2.5, range: 1100, rarity: 1, recoil: 1.5, len: 36, w: 6, color: '#7a4f2c', sound: 'ar',      moveMul: 0.97 },
  m416:   { name: 'M416',       cls: 'ar',      ammo: '556', dmg: 13,  rate: 0.085, auto: true,  speed: 1950, spread: 0.04,  moveSpread: 0.085, mag: 30, reload: 2.2, range: 1100, rarity: 1, recoil: 1.2, len: 35, w: 6, color: '#2f343b', sound: 'ar',      moveMul: 0.97 },
  scar:   { name: 'SCAR-H',     cls: 'ar',      ammo: '762', dmg: 17,  rate: 0.11,  auto: true,  speed: 2000, spread: 0.035, moveSpread: 0.09, mag: 20,  reload: 2.4, range: 1200, rarity: 2, recoil: 1.7, len: 37, w: 7, color: '#b39b72', sound: 'ar',      moveMul: 0.96 },
  mk12:   { name: 'MK12',       cls: 'dmr',     ammo: '556', dmg: 32,  rate: 0.26,  auto: false, speed: 2400, spread: 0.012, moveSpread: 0.07, mag: 20,  reload: 2.6, range: 1600, rarity: 2, recoil: 2.2, len: 42, w: 6, color: '#46553f', sound: 'dmr',     moveMul: 0.95 },
  m249:   { name: 'M249',       cls: 'lmg',     ammo: '556', dmg: 12,  rate: 0.075, auto: true,  speed: 1900, spread: 0.07,  moveSpread: 0.12, mag: 100, reload: 5.2, range: 1100, rarity: 3, recoil: 1.3, len: 40, w: 9, color: '#353a30', sound: 'lmg',     moveMul: 0.86 },
  mosin:  { name: '모신나강',    cls: 'sniper',  ammo: '762', dmg: 74,  rate: 1.25,  auto: false, speed: 2700, spread: 0.006, moveSpread: 0.12, mag: 5,   reload: 0.75, shell: true, range: 2000, rarity: 3, recoil: 5, len: 46, w: 5, color: '#6b4a2b', sound: 'sniper',  moveMul: 0.94, bolt: true },
  awm:    { name: 'AWM',        cls: 'sniper',  ammo: '762', dmg: 108, rate: 1.45,  auto: false, speed: 3000, spread: 0.004, moveSpread: 0.12, mag: 5,   reload: 3.0, range: 2400, rarity: 4, recoil: 6,   len: 50, w: 6, color: '#55733a', sound: 'sniper',  moveMul: 0.93, airdrop: true, bolt: true },
  groza:  { name: '그로자',      cls: 'ar',      ammo: '762', dmg: 15,  rate: 0.075, auto: true,  speed: 2000, spread: 0.04,  moveSpread: 0.08, mag: 40,  reload: 2.2, range: 1150, rarity: 4, recoil: 1.4, len: 32, w: 7, color: '#2a2a2a', sound: 'ar',      moveMul: 0.97, airdrop: true },
  // v6.3 신규: burst 점사(한 번 누르면 3발), rico 벽에 맞으면 꼭 한 번 튕김, silent 소음기(지도에 안 뜸), free 탄약 필요 없음, toy 장난감, vehMul/objMul 차량·물체 피해 배율
  famas:  { name: 'FAMAS',      cls: 'ar',      ammo: '556', dmg: 17,  rate: 0.34,  auto: false, speed: 2050, spread: 0.022, moveSpread: 0.07, mag: 30,  reload: 2.3, range: 1200, rarity: 2, recoil: 1.4, len: 33, w: 6, color: '#3b4048', sound: 'ar',      moveMul: 0.97, burst: 3, burstGap: 0.055 },
  python: { name: '리볼버',     cls: 'pistol',  ammo: '9mm', dmg: 30,  rate: 0.4,   auto: false, speed: 1900, spread: 0.03,  moveSpread: 0.07, mag: 6,   reload: 2.3, range: 900,  rarity: 1, recoil: 2.6, len: 20, w: 6, color: '#8d939b', sound: 'revolver', moveMul: 1.0, rico: true, kick: 22 },
  ump:    { name: 'UMP-SD',     cls: 'smg',     ammo: '9mm', dmg: 12,  rate: 0.09,  auto: true,  speed: 1600, spread: 0.06,  moveSpread: 0.09, mag: 25,  reload: 2.1, range: 680,  rarity: 2, recoil: 0.6, len: 34, w: 6, color: '#3e4a3d', sound: 'silenced', moveMul: 1.0, silent: true },
  saiga:  { name: '사이가-12',   cls: 'shotgun', ammo: '12g', dmg: 7,   rate: 0.28,  auto: true,  speed: 1450, spread: 0.23,  moveSpread: 0.25, mag: 10,  reload: 2.9, range: 380,  rarity: 3, recoil: 3,   len: 33, w: 7, color: '#2b2e33', sound: 'autoShotgun', moveMul: 0.97, pellets: 7, kick: 75 },
  m82:    { name: 'M82 대물',    cls: 'sniper',  ammo: '762', dmg: 88,  rate: 0.95,  auto: false, speed: 2800, spread: 0.008, moveSpread: 0.16, mag: 5,   reload: 3.4, range: 2300, rarity: 4, recoil: 7.5, len: 54, w: 8, color: '#5b5f55', sound: 'antimat', moveMul: 0.86, vehMul: 3, objMul: 3, kick: 300 },
  toy:    { name: '장난감 총',   cls: 'pistol',  ammo: '9mm', dmg: 1,   rate: 0.2,   auto: false, speed: 900,  spread: 0.05,  moveSpread: 0.08, mag: 12,  reload: 1.1, range: 620,  rarity: 1, recoil: 0.4, len: 17, w: 7, color: '#ff7ab8', sound: 'toy',     moveMul: 1.05, toy: true, free: true, kick: 0 },
  // 추적 미사일: 조준점 근처 적을 0.6초 조준하면 락온 → 발사 시 추적 (건물/덤불/연막에 숨으면 놓침)
  javelin:{ name: '추적 미사일', cls: 'launcher', ammo: 'msl', dmg: 0,  rate: 1.0,   auto: false, speed: 600,  spread: 0.01,  moveSpread: 0.06, mag: 1,   reload: 2.6, range: 2600, rarity: 4, recoil: 6,   len: 44, w: 10, color: '#4b5d3a', sound: 'launch', moveMul: 0.9, special: true, missile: true },
  // v6.8.0-a 신규: 비유도 직사 로켓, 관통 레일건, 근접 감전 테이저건
  rpg:    { name: 'RPG-7',     cls: 'launcher', ammo: 'msl', dmg: 0,  rate: 1.1,   auto: false, speed: 920,  spread: 0.015, moveSpread: 0.06, mag: 1,   reload: 2.5, range: 1450, rarity: 3, recoil: 6.5, len: 46, w: 9,  color: '#5b513e', sound: 'rpg',     moveMul: 0.91, rocket: true, blastR: 160, blastDmg: 92, vehMul: 2.4, objMul: 2.2 },
  railgun:{ name: '레일건',     cls: 'sniper',   ammo: '762', dmg: 94, rate: 1.35,  auto: false, speed: 3600, spread: 0.003, moveSpread: 0.1,  mag: 4,   reload: 3.1, range: 2400, rarity: 4, recoil: 6.5, len: 52, w: 8,  color: '#58626e', sound: 'railgun', moveMul: 0.91, airdrop: true, pierce: true, vehMul: 1.6, objMul: 1.8, kick: 190 },
  taser:  { name: '테이저건',   cls: 'pistol',   ammo: '9mm', dmg: 18, rate: 0.65,  auto: false, speed: 1350, spread: 0.04,  moveSpread: 0.075,mag: 3,   reload: 1.7, range: 270,  rarity: 1, recoil: 1.0, len: 16, w: 6,  color: '#d4a62a', sound: 'taser',   moveMul: 1.03, stun: 1.25, noDual: true, kick: 4, spawnW: 0.22 },
  vehmg:  { name: '차량 기관총', cls: 'lmg',     ammo: '556', dmg: 12,  rate: 0.09,  auto: true,  speed: 1950, spread: 0.045, moveSpread: 0.07, mag: 999, reload: 1,   range: 1100, rarity: 9, recoil: 0.8, len: 40, w: 9, color: '#2c302b', sound: 'lmg',     moveMul: 1, special: true, mount: true },
  minigun:{ name: '미니건',     cls: 'lmg',     ammo: '556', dmg: 9,   rate: 0.065, auto: true,  speed: 1750, spread: 0.06,  moveSpread: 0.09, mag: 999, reload: 1,   range: 1050, rarity: 9, recoil: 0.6, len: 40, w: 9, color: '#2c302b', sound: 'minigun', moveMul: 1, special: true, mount: true },
};
const GUN_KEYS = Object.keys(GUNS).filter(k => !GUNS[k].mount);   // 미니건은 보트 고정 무기
// 쌍권총: 같은 권총 두 자루를 주우면 한 칸에 합쳐짐 (탄창 2배, 좌우 번갈아 빠르게, 재장전은 더 김, 조금 덜 정확)
const DUAL = { rate: 0.58, reload: 2, spread: 1.25 };
function canDual(id) { return !!GUNS[id] && GUNS[id].cls === 'pistol' && !GUNS[id].mount && !GUNS[id].noDual; }
function gunMag(g) { return GUNS[g.id].mag * (g.dual ? 2 : 1); }
function gunName(g) { return (g.dual ? Lg('듀얼 ', 'Dual ') : '') + GUNS[g.id].name; }
// 총 한 칸을 바닥 아이템으로 (쌍권총은 두 자루로 나눔)
function gunItems(g) {
  if (!g.dual) return [{ kind: 'gun', id: g.id, mag: g.mag }];
  const a = Math.ceil(g.mag / 2);
  return [{ kind: 'gun', id: g.id, mag: a }, { kind: 'gun', id: g.id, mag: g.mag - a }];
}
// 반동으로 뒤로 밀리는 세기 (지정 안 하면 종류별 기본값). 연사 총은 한 발은 작지만 계속 쏘면 조금씩 밀림
const KICK = { pistol: 10, smg: 5, ar: 8, dmr: 24, lmg: 7, shotgun: 55, sniper: 120, launcher: 140 };
for (const k in GUNS) if (GUNS[k].kick === undefined) GUNS[k].kick = KICK[GUNS[k].cls] || 8;
const MELEE = {
  // anim: punch(번갈아 주먹)/stab(찌르기)/swing(휘두르기)/smash(내려찍기) · swing: 동작 시간 · windup: 휘두른 뒤 판정까지
  // kb: 넉백 · multi: 한 번에 맞히는 최대 인원 · obst: 장애물 피해 배율 · move: 들고 있을 때 이동 배율 · rank: 봇이 고르는 순서
  fists:   { name: '주먹',      dmg: 18, rate: 0.42, reach: 30, arc: 1.2, rarity: 0, anim: 'punch', swing: 0.24, windup: 0.08, kb: 170, multi: 1, obst: 1.4, move: 1.07, rank: 0 },
  knife:   { name: '단검',      dmg: 26, rate: 0.3,  reach: 32, arc: 0.8, rarity: 1, anim: 'stab',  swing: 0.2,  windup: 0.06, kb: 90,  multi: 1, obst: 0.8, move: 1.12, rank: 1, backstab: 2 },
  bat:     { name: '야구방망이', dmg: 32, rate: 0.55, reach: 46, arc: 1.9, rarity: 2, anim: 'swing', swing: 0.3,  windup: 0.12, kb: 420, multi: 2, obst: 1.6, move: 1.05, rank: 2 },
  machete: { name: '마체테',    dmg: 34, rate: 0.45, reach: 42, arc: 1.5, rarity: 2, anim: 'swing', swing: 0.26, windup: 0.1,  kb: 140, multi: 1, obst: 2.2, move: 1.07, rank: 3, bleed: 14 },
  pan:     { name: '프라이팬',   dmg: 40, rate: 0.6,  reach: 38, arc: 1.3, rarity: 3, anim: 'swing', swing: 0.28, windup: 0.1,  kb: 220, multi: 1, obst: 1.4, move: 1.07, rank: 4 },
  sledge:  { name: '오함마',    dmg: 62, rate: 1.05, reach: 44, arc: 1.1, rarity: 3, anim: 'smash', swing: 0.5,  windup: 0.3,  kb: 360, multi: 1, obst: 5,   move: 0.93, rank: 5, veh: 2.5 },
  katana:  { name: '카타나',    dmg: 40, rate: 0.44, reach: 48, arc: 1.65,rarity: 3, anim: 'swing', swing: 0.28, windup: 0.09, kb: 150, multi: 2, obst: 1.6, move: 1.09, rank: 6, bleed: 10, parry: 0.28 },
};
const HEALS = {
  bandage: { name: '붕대',          key: '5', time: 2.4, hp: 15,  color: '#f2f2f2' },
  medkit:  { name: '구급상자',      key: '6', time: 6.0, hp: 100, color: '#ff5b5b' },
  soda:    { name: '에너지 드링크', key: '7', time: 2.6, boost: 25, color: '#4ea8ff' },
  pills:   { name: '진통제',        key: '8', time: 4.2, boost: 50, color: '#ffb83b' },
};
const HEAL_KEYS = Object.keys(HEALS);
// 슬롯 4: 투척물 + 설치물. 순서 = 4번을 다시 눌렀을 때 바뀌는 순서
const THROWS = {
  frag: { name: '수류탄' }, smoke: { name: '연막탄' }, flash: { name: '섬광탄' }, cluster: { name: '집속탄' },
  molotov: { name: '화염병' }, seeker: { name: '추적탄' }, cas: { name: 'CAS 신호탄' }, c4: { name: '점착 C4' }, mine: { name: '대인 지뢰' }, atmine: { name: '대전차 지뢰' },
};
const THROW_KEYS = Object.keys(THROWS);
const THROW_RARITY = { frag: 0, smoke: 0, flash: 1, cluster: 2, molotov: 1, seeker: 2, cas: 4, c4: 2, mine: 1, atmine: 2 };
// 특수 장비 (E 키). 한 종류만 보유, 같은 종류는 충전 수가 쌓임
const GADGETS = {
  drone:      { name: '정찰 드론',        charges: 1, rarity: 3, color: '#9fe7ff', desc: '10초간 2.5D 드론 시점으로 정찰 · 발견한 적 15초 표시' },
  swap:       { name: '영혼 교환기',      charges: 1, rarity: 4, color: '#c27dff', desc: '적을 조준해 잠근 뒤 쏘면 구체가 쫓아가 몸을 바꿈' },
  barricade:  { name: '방패 바리케이드',  charges: 2, rarity: 2, color: '#aab4be', desc: '총알을 튕겨내는 철제 방벽 설치' },
  cloak:      { name: '광학 위장',        charges: 1, rarity: 3, color: '#7dffcf', desc: '7초간 투명화 (공격하면 해제)' },
  tracker:    { name: '위치추적기',       charges: 3, rarity: 3, color: '#ff8be0', desc: '다트를 맞힌 적의 위치를 25초간 어디서든 표시' },
  grapple:    { name: '그래플링 훅',      charges: 5, rarity: 2, color: '#8fd3ff', desc: 'E 조준 후 LMB 발사 · 벽·차량 이동 또는 적(5 피해)과 중간 지점으로 함께 견인 (공중 SPACE/E 취소)' },
  adrenaline: { name: '아드레날린 주입기',charges: 3, rarity: 3, color: '#f2b632', desc: '2.5초간 주변 시간이 느려짐 · 스태미나를 실시간 소모 (고갈 시 중단)' },
  aimbot:     { name: '자동 조준기',      charges: 1, rarity: 4, color: '#ff5a5a', desc: '8초간 커서 근처 적에게 즉시 고정 · 어떤 총이든 그 적을 향해 발사' },
};
const GADGET_KEYS = Object.keys(GADGETS);
const HELMET_RED = [0, 0.08, 0.14, 0.2];
const VEST_RED = [0, 0.16, 0.26, 0.38];
const GEAR_NAMES = { helmet: '헬멧', vest: '방탄조끼', pack: '배낭', nvg: '야간투시경' };
const CAPS = {
  '9mm': [90, 180, 270, 360], '556': [90, 180, 270, 360], '762': [60, 120, 180, 240], '12g': [15, 30, 45, 60], 'msl': [2, 3, 4, 6],
  frag: [2, 4, 6, 8], smoke: [2, 3, 4, 6], flash: [2, 3, 4, 5], cluster: [1, 2, 2, 3], molotov: [2, 3, 4, 5], seeker: [1, 2, 3, 4], cas: [1, 1, 2, 2], c4: [1, 2, 3, 4], mine: [2, 3, 4, 5], atmine: [1, 2, 2, 3],
  bandage: [5, 10, 15, 20], medkit: [1, 2, 3, 4], soda: [2, 4, 6, 8], pills: [1, 2, 3, 4],
};
const SCOPE_VIEW = { 1: 900, 2: 1080, 4: 1320, 8: 1680 };
const INDOOR_VIEW = 740;   // 건물 안: 스코프와 상관없이 1배율보다 조금 더 가깝게
const IDEAL_RANGE = { pistol: 250, smg: 210, shotgun: 120, ar: 360, dmr: 520, sniper: 620, lmg: 360, launcher: 520 };

// offroad: 모래/눈 위 속도 배율. 도로에서는 모든 차량 +22%
const VEHICLES = {
  moto:   { name: '오토바이', hp: 90,  maxSpeed: 470, accel: 450, rev: 140, turn: 3.1, len: 50, wid: 20, grip: 6,   ram: 0.09, mass: 0.6, protect: false, color: '#d23c3c', offroad: 0.8,  vh: 16 },
  jeep:   { name: '지프',     hp: 280, maxSpeed: 380, accel: 310, rev: 120, turn: 2.3, len: 70, wid: 38, grip: 4.2, ram: 0.14, mass: 1.6, protect: true,  color: '#5d7a45', offroad: 0.95, vh: 28 },
  sports: { name: '스포츠카', hp: 150, maxSpeed: 560, accel: 430, rev: 150, turn: 2.6, len: 72, wid: 34, grip: 5.2, ram: 0.12, mass: 1.1, protect: true,  color: '#f2b705', offroad: 0.62, vh: 20 },
  buggy:  { name: '버기',     hp: 170, maxSpeed: 430, accel: 400, rev: 140, turn: 2.9, len: 58, wid: 36, grip: 4.6, ram: 0.11, mass: 1.0, protect: false, color: '#e67e22', offroad: 1.05, vh: 22 },
  // 배: 물 위에서만 제대로 달림 (다리 아래로 지나감). 호버크래프트는 땅과 물 모두
  jetski:    { name: '제트스키',     hp: 85,  maxSpeed: 540, accel: 560, rev: 120, turn: 3.0, len: 46,  wid: 20, grip: 1.7, ram: 0.08, mass: 0.5, protect: false, color: '#ececec', offroad: 0,    vh: 14, boat: true },
  speedboat: { name: '고속정',       hp: 210, maxSpeed: 470, accel: 300, rev: 110, turn: 1.9, len: 94,  wid: 40, grip: 1.3, ram: 0.13, mass: 1.4, protect: true,  color: '#f2efe6', offroad: 0,    vh: 24, boat: true },
  gunboat:   { name: '미니건 보트',  hp: 320, maxSpeed: 360, accel: 230, rev: 100, turn: 1.6, len: 106, wid: 46, grip: 1.2, ram: 0.14, mass: 1.8, protect: false, color: '#5b6b56', offroad: 0,    vh: 26, boat: true, gun: true },
  // v6.3: 장갑차(armor: 총알 피해 배율), 기관총 트럭·미사일 차량(wpn: 05h_vehwpn.js의 VEH_WPN)
  apc:     { name: '장갑차',      hp: 640, maxSpeed: 290, accel: 210, rev: 110, turn: 1.55, len: 88, wid: 48, grip: 4.6, ram: 0.2,  mass: 3.2, protect: true,  color: '#56603f', offroad: 1.0,  vh: 32, armor: 0.4 },
  mgtruck: { name: '기관총 트럭', hp: 300, maxSpeed: 380, accel: 300, rev: 120, turn: 2.2,  len: 78, wid: 40, grip: 4.2, ram: 0.14, mass: 1.7, protect: false, color: '#8a7a52', offroad: 0.95, vh: 26, wpn: 'mg' },
  misl:    { name: '미사일 차량', hp: 260, maxSpeed: 330, accel: 250, rev: 110, turn: 1.9,  len: 86, wid: 42, grip: 4.2, ram: 0.14, mass: 1.9, protect: true,  color: '#4d5a52', offroad: 0.85, vh: 28, wpn: 'msl' },
  hover:     { name: '호버크래프트', hp: 170, maxSpeed: 440, accel: 330, rev: 130, turn: 2.2, len: 78,  wid: 46, grip: 1.0, ram: 0.11, mass: 1.2, protect: false, color: '#d35400', offroad: 0.95, vh: 22, hover: true },
};

const DIFF = {
  easy:   { name: '쉬움',   aimErr: 0.17,  react: 0.8, lead: 0.0, view: 520, burst: 0.55, aggro: 0.35, nade: 0.15, turn: 7, iq: 0.3 },
  normal: { name: '보통',   aimErr: 0.1,   react: 0.5, lead: 0.5, view: 620, burst: 0.85, aggro: 0.55, nade: 0.35, turn: 9, iq: 0.65 },
  hard:   { name: '어려움', aimErr: 0.055, react: 0.3, lead: 0.9, view: 700, burst: 1.15, aggro: 0.75, nade: 0.6,  turn: 12, iq: 1 },
};

// 존 단계 (월드 9000 기준)
const PHASES = [
  { wait: 85, shrink: 50, r: 3300, dps: 1.5 },
  { wait: 52, shrink: 38, r: 2100, dps: 2.5 },
  { wait: 42, shrink: 30, r: 1300, dps: 4 },
  { wait: 34, shrink: 24, r: 800,  dps: 6 },
  { wait: 26, shrink: 18, r: 450,  dps: 9 },
  { wait: 18, shrink: 13, r: 220,  dps: 13 },
  { wait: 12, shrink: 10, r: 0,    dps: 20 },
];

// 지역(바이옴)
const BIOMES = {
  plains:   { name: '평원',     color: '#6c9b48', ground: 'grass',     tier: 'house' },
  forest:   { name: '숲',       color: '#4c7a37', ground: 'forest',    tier: 'house' },
  city:     { name: '도심',     color: '#85898e', ground: 'pavement',  tier: 'city' },
  military: { name: '군사기지', color: '#8a7f5c', ground: 'dirt',      tier: 'military' },
  port:     { name: '항구',     color: '#7a828c', ground: 'pavement',  tier: 'city' },
  farm:     { name: '농장',     color: '#94a84f', ground: 'farmgrass', tier: 'house' },
  desert:   { name: '사막',     color: '#d8b679', ground: 'sand',      tier: 'house' },
  snow:     { name: '설원',     color: '#e4ebf0', ground: 'snow',      tier: 'house' },
  volcano:  { name: '화산',     color: '#4d403b', ground: 'ash',       tier: 'military' },
};
const BIOME_KEYS = Object.keys(BIOMES);
const REGION_NAMES = {
  plains: ['초록 평원', '바람 언덕'], forest: ['고요한 숲', '안개 숲'], city: ['네모 시티'], military: ['철갑 기지'],
  port: ['블루 하버'], farm: ['황금 들녘', '해바라기 농장'], desert: ['붉은 협곡'], snow: ['서리 고원'], volcano: ['불의 산'],
};

const BOT_NAMES = ['감자튀김', '김치전사', '라면왕', '치킨각', '도토리묵', '삼겹살', '배그고수', '떡볶이', '호떡장인', '붕어빵',
  'Frosty', 'Haymaker', 'RedOctagon', 'skyrats', 'Corlist', 'Lil_Kris', 'NoobMaster', 'Cherry', 'Vikendi', 'Butcher',
  '야생의곰', '숲속닌자', '새벽세시', '조용한암살자', '탄창부족', '헤드샷', '존버장인', '풀숲러', '총알배송', '보급충',
  'ZeroG', 'Kraken', 'Nyx', 'Maverick', 'Tofu', 'Pixel', 'Glitch', 'Raven', 'Mochi', 'Spud',
  'Blaze', 'Echo', 'Viper', 'Ghost', 'Rook', 'Onyx', 'Juno', 'Zephyr', 'Atlas', 'Nova',
  '김밥천국', '고등어', '순대국', '짜장면', '냉면', '호랑이', '반달곰', '고양이', '두부', '만두'];
// 영어로 설정하면 한글 닉네임 대신 쓰는 이름
const BOT_EN = { '감자튀김': 'FrenchFry', '김치전사': 'KimchiKnight', '라면왕': 'RamenKing', '치킨각': 'ChickenTime', '도토리묵': 'Acorn', '삼겹살': 'Bacon', '배그고수': 'ProGamer', '떡볶이': 'SpicyRice', '호떡장인': 'Pancake', '붕어빵': 'FishBun',
  '야생의곰': 'WildBear', '숲속닌자': 'ForestNinja', '새벽세시': 'ThreeAM', '조용한암살자': 'SilentBlade', '탄창부족': 'LowAmmo', '헤드샷': 'Headshot', '존버장인': 'Camper', '풀숲러': 'Bushman', '총알배송': 'BulletMail', '보급충': 'LootGoblin',
  '김밥천국': 'GimbapHeaven', '고등어': 'Mackerel', '순대국': 'Sundae', '짜장면': 'Noodles', '냉면': 'ColdNoodle', '호랑이': 'Tiger', '반달곰': 'MoonBear', '고양이': 'Kitty', '두부': 'TofuBlock', '만두': 'Dumpling' };
function botNames() { return settings.lang === 'en' ? BOT_NAMES.map(n => BOT_EN[n] || n) : BOT_NAMES.slice(); }

// ---------- 전리품 테이블 ----------
const LOOT_TABLES = {
  ground:   [[30, 'gun'], [22, 'ammo'], [28, 'heal'], [12, 'gear'], [6, 'throw'], [3, 'scope'], [0.8, 'gadget']],
  house:    [[36, 'gun'], [14, 'ammo'], [24, 'heal'], [16, 'gear'], [8, 'throw'], [3, 'scope'], [1.2, 'melee'], [1.6, 'gadget']],
  crate:    [[40, 'gun'], [10, 'ammo'], [22, 'heal'], [16, 'gear'], [10, 'throw'], [4, 'scope'], [1.5, 'melee'], [2.2, 'gadget']],
  city:     [[38, 'gun'], [14, 'ammo'], [22, 'heal'], [16, 'gear'], [8, 'throw'], [4, 'scope'], [1.2, 'melee'], [2.4, 'gadget']],
  military: [[44, 'gun'], [14, 'ammo'], [14, 'heal'], [18, 'gear'], [11, 'throw'], [5, 'scope'], [3.4, 'gadget']],
  meteor:   [[45, 'gun'], [20, 'gear'], [12, 'heal'], [6, 'scope'], [18, 'gadget']],
};
const GUN_RAR = {
  ground:   [[70, 0], [26, 1], [4, 2]],
  house:    [[46, 0], [38, 1], [14, 2], [2, 3]],
  crate:    [[30, 0], [40, 1], [24, 2], [6, 3]],
  city:     [[36, 0], [38, 1], [20, 2], [5, 3], [1, 5]],
  military: [[16, 0], [34, 1], [32, 2], [13, 3], [5, 5]],
  meteor:   [[30, 2], [50, 3], [20, 5]],
};
function gunsOfRarity(r) { return GUN_KEYS.filter(k => GUNS[k].rarity === r && !GUNS[k].airdrop && !GUNS[k].special); }
function pickGunWeighted(list) { return weighted(list.map(id => [(GUNS[id] && GUNS[id].spawnW) || 1, id])); }
function rollGadget() { return weighted([[19, 'barricade'], [16, 'cloak'], [14, 'drone'], [12, 'swap'], [13, 'tracker'], [13, 'grapple'], [10, 'adrenaline'], [3, 'aimbot']]); }
// ---------- 뮤테이터 ----------
let MUT = {};
const MUTATORS = [
  { id: 'night',   ko: ['야간전', '어둠 속 전투 · 손전등과 총구 섬광만이 빛'], en: ['Night Ops', 'Fight in the dark · only flashlights and muzzle flashes'] },
  { id: 'daycycle',ko: ['시간 흐름', '낮·노을·밤·새벽이 실시간으로 순환 · 밤에는 시야 축소 및 하이빔 활성'], en: ['Day-Night Cycle', 'Real-time day, dusk, night & dawn cycle · darker nights & high beams'] },
  { id: 'storm',   ko: ['폭풍', '안전 구역이 빨리 줄어들고 보급품 2배 · 비와 낙뢰(체력 75% 피해 · 폭발 연쇄)'], en: ['Storm', 'Faster zone, double airdrops, rain & lightning strikes'] },
  { id: 'weather', ko: ['변화무쌍한 날씨', '비와 안개가 실시간으로 변함 · 빗길 미끄러움 · 안개 시야 축소'], en: ['Dynamic Weather', 'Shifting rain & fog · wet slippery roads · reduced fog vision'] },
  { id: 'lowgrav', ko: ['저중력', '점프대·수류탄·차량 점프가 멀리, 높이'], en: ['Low Gravity', 'Jump pads, grenades and car jumps go far'] },
  { id: 'sniper',  ko: ['저격전', '저격총과 DMR만 등장, 스코프 대량'], en: ['Snipers Only', 'Only snipers & DMRs drop, scopes everywhere'] },
  { id: 'cars',    ko: ['차량 대란', '차량 3배 · 경사로 증가 · 단단한 차체'], en: ['Car Chaos', '3× vehicles, more ramps, tougher cars'] },
  { id: 'golden',  ko: ['황금 섬', '전리품 등급 상승 · 봇도 정예'], en: ['Golden Island', 'Better loot everywhere — and elite bots'] },
  { id: 'chaos',   ko: ['혼돈 이벤트', '유성우·레이저·기구가 쉴 새 없이'], en: ['Event Chaos', 'Meteors, lasers and balloons nonstop'] },
  { id: 'rush',    ko: ['광속전', '모두 이동 속도 1.3배 · 스태미나 회복도 빠름'], en: ['Rush Hour', 'Everyone moves 1.3× faster · stamina recovers faster'] },
  { id: 'minefield', ko: ['지뢰밭', '도로와 들판 곳곳에 빽빽한 지뢰밭 — 표지판을 보면 돌아가거나 CAS 기총 소사로 길을 내세요'], en: ['Minefields', 'Dense minefields on roads and fields — go around, or clear a lane with a CAS gun run'] },
  { id: 'shock',   ko: ['충격파', '맵 전체를 휩쓰는 충격파 — 2.5D 시점에서 SPACE 점프로 피하기'], en: ['Shockwaves', 'Rings sweep the whole map — jump them with SPACE in 2.5D view'] },
  { id: 'potato',  ko: ['감자 모드', '총으로 부수면 총기 · 근접으로 부수면 근접무기 교체 · 가끔 약하게 폭발'], en: ['Potato Mode', 'Gun/melee breaks reroll that slot type · occasional explosive potato'] },
];
// 기존 맵 코드 비트마스크(potato=10, weather=11) 호환을 위해 MUT_IDS 비트 순서를 별도 고정
const MUT_IDS = ['night', 'storm', 'lowgrav', 'sniper', 'cars', 'golden', 'chaos', 'rush', 'minefield', 'shock', 'potato', 'weather', 'daycycle'];
const mutName = m => Lg(m.ko[0], m.en[0]), mutDesc = m => Lg(m.ko[1], m.en[1]);
const SNIPER_POOL = ['mk12', 'mosin', 'mk12', 'mosin', 'deagle'];
// 아이템 양·질 단계 (v6.1): 부족 −1 · 보통 0 · 풍부 +1 · 아주 풍부 +2. 쉬움/어려움 난이도는 풍부/부족, 커스텀은 따로 고름
const LOOT_LV = { scarce: -1, normal: 0, rich: 1, lavish: 2 };
function lootK() { return (typeof game !== 'undefined' && game.lootK) || 0; }
// 같은 종류 안에서 한 단계씩 좋게(k>0) 또는 나쁘게(k<0)
function lootShift(it, tier, k) {
  if (!k) return it;
  if (it.kind === 'gun') { for (let i = 0; i < Math.abs(k); i++) { const b = rollItemBase(tier); if (b.kind === 'gun' && (k > 0 ? GUNS[b.id].rarity > GUNS[it.id].rarity : GUNS[b.id].rarity < GUNS[it.id].rarity)) it = b; } return it; }
  if (it.kind === 'gear' && it.id !== 'nvg') return Object.assign({}, it, { lv: clamp(it.lv + (k > 0 ? (chance(0.45 * k) ? 1 : 0) : (chance(0.4) ? -1 : 0)), 1, 3) });
  if (it.kind === 'scope') { const L = [2, 4, 8], i = L.indexOf(it.lv); return { kind: 'scope', lv: L[clamp(i + (k > 0 ? (chance(0.4 * k) ? 1 : 0) : (chance(0.4) ? -1 : 0)), 0, 2)] }; }
  if (it.kind === 'heal' && k > 0 && it.id === 'bandage' && chance(0.3 * k)) return { kind: 'heal', id: 'medkit', n: 1 };
  if (it.kind === 'throw' && k > 0 && chance(0.2 * k)) { const id = weighted([[32, 'cluster'], [28, 'seeker'], [20, 'c4'], [20, 'cas']]); return { kind: 'throw', id, n: 1 }; }
  return it;
}
function rollItem(tier) {
  let it = rollItemBase(tier);
  if (MUT.golden) { const b = rollItemBase(tier); if (itemRarity(b) > itemRarity(it)) it = b; }
  const k = lootK();
  if (k > 0 && tier !== 'meteor' && chance(0.035 * k)) { const id = rollGadget(); it = { kind: 'gadget', id, n: GADGETS[id].charges }; }   // 특수 장비도 더 자주
  else it = lootShift(it, tier, k);
  if (MUT.sniper) {
    if (it.kind === 'gun' && !GUNS[it.id].special) { const id = pick(SNIPER_POOL); it = { kind: 'gun', id, mag: GUNS[id].mag }; }
    else if (it.kind === 'ammo' && it.id !== 'msl') { const id = chance(0.5) ? '556' : '762'; it = { kind: 'ammo', id, n: AMMO[id].stack }; }
    else if (it.kind === 'throw' && chance(0.4)) it = { kind: 'scope', lv: weighted([[40, 4], [40, 8], [20, 2]]) };
  }
  return it;
}
function rollItemBase(tier) {
  const kind = weighted(LOOT_TABLES[tier] || LOOT_TABLES.ground);
  const gearHigh = tier === 'military' || tier === 'meteor';
  switch (kind) {
    case 'gun': {
      const r = weighted(GUN_RAR[tier] || GUN_RAR.ground);
      if (r === 5) return { kind: 'gun', id: 'javelin', mag: 1 };
      let list = gunsOfRarity(r);
      if (!list.length) list = gunsOfRarity(0);
      let id = pickGunWeighted(list);
      if (id === 'toy' && list.length > 1 && RND() < 0.75) id = pickGunWeighted(list.filter(k => k !== 'toy'));   // 장난감 총은 드물게
      return { kind: 'gun', id, mag: GUNS[id].mag };
    }
    case 'ammo': {
      const id = tier === 'military' && chance(0.1) ? 'msl' : pick(AMMO_KEYS.filter(k => k !== 'msl'));
      return { kind: 'ammo', id, n: AMMO[id].stack };
    }
    case 'heal': {
      const id = weighted([[46, 'bandage'], [14, 'medkit'], [26, 'soda'], [14, 'pills']]);
      return { kind: 'heal', id, n: id === 'bandage' ? randi(2, 3) : 1 };
    }
    case 'gear': {
      if ((MUT.night || MUT.daycycle) && chance(tier === 'ground' ? (MUT.night ? 0.1 : 0.07) : (MUT.night ? 0.2 : 0.14))) return { kind: 'gear', id: 'nvg', lv: 1 };   // 야간전·시간 흐름 전용
      const id = weighted([[38, 'helmet'], [38, 'vest'], [24, 'pack']]);
      const lv = weighted(tier === 'ground' ? [[75, 1], [22, 2], [3, 3]] : gearHigh ? [[25, 1], [50, 2], [25, 3]] : [[50, 1], [40, 2], [10, 3]]);
      return { kind: 'gear', id, lv };
    }
    case 'throw': {
      const hi = tier === 'military' || tier === 'meteor';
      const id = weighted([[31, 'frag'], [15, 'smoke'], [12, 'flash'], [11, 'molotov'], [7, 'cluster'], [7, 'seeker'], [8, 'mine'], [hi ? 6 : 4, 'c4'], [4, 'atmine'], [hi ? 4 : 0, 'cas']]);
      return { kind: 'throw', id, n: id === 'mine' ? 2 : 1 };
    }
    case 'scope': return { kind: 'scope', lv: weighted(gearHigh ? [[40, 2], [45, 4], [15, 8]] : [[65, 2], [30, 4], [5, 8]]) };
    case 'melee': return { kind: 'melee', id: weighted([[26, 'knife'], [20, 'bat'], [18, 'machete'], [14, 'pan'], [11, 'sledge'], [11, 'katana']]) };
    case 'gadget': { const id = rollGadget(); return { kind: 'gadget', id, n: GADGETS[id].charges }; }
  }
  return { kind: 'heal', id: 'bandage', n: 1 };
}
function airdropItems() {
  const gun = MUT.sniper ? weighted([[44, 'awm'], [24, 'railgun'], [20, 'mosin'], [12, 'javelin']]) : weighted([[22, 'awm'], [20, 'groza'], [14, 'railgun'], [12, 'm249'], [9, 'spas'], [8, 'mk12'], [8, 'javelin'], [7, 'rpg']]);
  const G = GUNS[gun];
  const items = [
    { kind: 'gun', id: gun, mag: G.mag },
    { kind: 'ammo', id: G.ammo, n: G.ammo === 'msl' ? 3 : AMMO[G.ammo].stack * 2 },
    { kind: 'gear', id: chance(0.5) ? 'vest' : 'helmet', lv: 3 },
    { kind: 'scope', lv: chance(0.6) ? 8 : 4 },
    { kind: 'heal', id: 'medkit', n: 1 },
    { kind: 'heal', id: 'pills', n: 1 },
  ];
  if (chance(0.5)) items.push({ kind: 'gear', id: 'pack', lv: 3 });
  if (chance(0.6)) items.push({ kind: 'throw', id: 'frag', n: 2 });
  if (chance(0.55)) items.push({ kind: 'throw', id: 'cas', n: 1 });
  else items.push({ kind: 'throw', id: pick(['flash', 'cluster', 'seeker', 'molotov', 'c4']), n: 2 });
  if (chance(MUT.golden ? 0.9 : 0.5)) { const id = rollGadget(); items.push({ kind: 'gadget', id, n: GADGETS[id].charges }); }
  return items;
}
function itemName(it) {
  switch (it.kind) {
    case 'gun': return GUNS[it.id].name;
    case 'ammo': return AMMO[it.id].name + ' ×' + it.n;
    case 'heal': return HEALS[it.id].name + (it.n > 1 ? ' ×' + it.n : '');
    case 'gear': return GEAR_NAMES[it.id] + (it.id === 'nvg' ? '' : ' Lv.' + it.lv);
    case 'throw': return THROWS[it.id].name + (it.n > 1 ? ' ×' + it.n : '');
    case 'scope': return it.lv + Lg('배율 스코프', 'x Scope');
    case 'melee': return MELEE[it.id].name;
    case 'gadget': return GADGETS[it.id].name + (it.n > 1 ? ' ×' + it.n : '');
  }
  return '?';
}
function itemBaseName(it) {
  if (it.kind === 'ammo') return AMMO[it.id].name + Lg(' 탄약', ' Ammo');
  if (it.kind === 'heal') return HEALS[it.id].name;
  if (it.kind === 'throw') return THROWS[it.id].name;
  if (it.kind === 'gadget') return GADGETS[it.id].name;
  return itemName(it);
}
function itemRarity(it) {
  switch (it.kind) {
    case 'gun': return GUNS[it.id].rarity;
    case 'gear': return it.id === 'nvg' ? 3 : it.lv;
    case 'scope': return it.lv >= 8 ? 4 : it.lv >= 4 ? 2 : 1;
    case 'melee': return MELEE[it.id].rarity;
    case 'heal': return it.id === 'medkit' ? 2 : it.id === 'pills' ? 1 : 0;
    case 'gadget': return GADGETS[it.id].rarity;
    case 'ammo': return it.id === 'msl' ? 3 : 0;
    case 'throw': return THROW_RARITY[it.id] || 0;
    default: return 0;
  }
}
function itemColor(it) {
  if (it.kind === 'ammo') return AMMO[it.id].color;
  return RARITY[clamp(itemRarity(it), 0, 4)].color;
}

// ---------- 언어 전환 시 데이터 이름 갱신 ----------
const LANG_DATA = {
  RARITY: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'],
  AMMO: { '12g': '12 gauge', msl: 'Missile' },
  GUNS: { deagle: 'Desert Eagle', vector: 'Vector', mosin: 'Mosin-Nagant', groza: 'Groza', javelin: 'Homing Missile', minigun: 'Minigun', vehmg: 'Vehicle MG', python: 'Revolver', saiga: 'Saiga-12', m82: 'M82 Anti-materiel', toy: 'Toy Gun', rpg: 'RPG-7', railgun: 'Railgun', taser: 'Taser' },
  MELEE: { fists: 'Fists', knife: 'Knife', bat: 'Baseball Bat', machete: 'Machete', pan: 'Frying Pan', sledge: 'Sledgehammer', katana: 'Katana' },
  HEALS: { bandage: 'Bandage', medkit: 'Medkit', soda: 'Soda', pills: 'Pills' },
  THROWS: { frag: 'Frag Grenade', smoke: 'Smoke Grenade', flash: 'Flashbang', cluster: 'Cluster Bomb', molotov: 'Molotov', seeker: 'Seeker Grenade', cas: 'CAS Flare', c4: 'Sticky C4', mine: 'AP Mine', atmine: 'AT Mine' },
  GADGETS: { drone: ['Recon Drone', '10s 2.5D drone recon · spotted enemies marked for 15s'], swap: ['Soul Swapper', 'Lock onto an enemy, fire, and the orb chases them to swap bodies'], barricade: ['Shield Barricade', 'Deploy a steel wall that deflects bullets'], cloak: ['Optical Camo', 'Invisible for 7s (attacking breaks it)'], tracker: ['Tracker', 'Tag an enemy with a dart and see them anywhere for 25s'], grapple: ['Grappling Hook', 'Press E to aim, LMB to fire · pull to walls/vehicles or pull enemies (5 dmg) to midpoint (SPACE/E cancel)'], adrenaline: ['Adrenaline Injector', '2.5s time-slow focus · drains stamina in real time (stops when depleted)'], aimbot: ['Auto-Aim', '8s: snaps to the enemy nearest your cursor · every gun fires straight at them'] },
  GEAR: { helmet: 'Helmet', vest: 'Vest', pack: 'Backpack', nvg: 'Night vision' },
  VEHICLES: { moto: 'Motorbike', jeep: 'Jeep', sports: 'Sports Car', buggy: 'Buggy', jetski: 'Jet Ski', speedboat: 'Speedboat', gunboat: 'Minigun Boat', hover: 'Hovercraft', apc: 'Armored Carrier', mgtruck: 'MG Truck', misl: 'Missile Truck' },
  DIFF: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
  BIOMES: { plains: 'Plains', forest: 'Forest', city: 'City', military: 'Military Base', port: 'Port', farm: 'Farm', desert: 'Desert', snow: 'Snowfield', volcano: 'Volcano' },
};
const REGION_NAMES_EN = {
  plains: ['Green Meadows', 'Windy Hills'], forest: ['Silent Woods', 'Misty Forest'], city: ['Square City'], military: ['Ironclad Base'],
  port: ['Blue Harbor'], farm: ['Golden Fields', 'Sunflower Farm'], desert: ['Red Canyon'], snow: ['Frost Plateau'], volcano: ['Mt. Inferno'],
};
function applyLangData() {
  const en = settings.lang === 'en';
  const sw = (obj, key, enName) => { if (obj.ko === undefined) obj.ko = obj[key]; obj[key] = en && enName ? enName : obj.ko; };
  RARITY.forEach((r, i) => sw(r, 'name', LANG_DATA.RARITY[i]));
  for (const k in AMMO) sw(AMMO[k], 'name', LANG_DATA.AMMO[k]);
  for (const k in GUNS) sw(GUNS[k], 'name', LANG_DATA.GUNS[k]);
  for (const k in MELEE) sw(MELEE[k], 'name', LANG_DATA.MELEE[k]);
  for (const k in HEALS) sw(HEALS[k], 'name', LANG_DATA.HEALS[k]);
  for (const k in THROWS) sw(THROWS[k], 'name', LANG_DATA.THROWS[k]);
  for (const k in GADGETS) { const G = GADGETS[k]; if (G.koDesc === undefined) G.koDesc = G.desc; sw(G, 'name', LANG_DATA.GADGETS[k][0]); G.desc = en ? LANG_DATA.GADGETS[k][1] : G.koDesc; }
  for (const k in VEHICLES) sw(VEHICLES[k], 'name', LANG_DATA.VEHICLES[k]);
  for (const k in DIFF) sw(DIFF[k], 'name', LANG_DATA.DIFF[k]);
  for (const k in BIOMES) sw(BIOMES[k], 'name', LANG_DATA.BIOMES[k]);
  if (!GEAR_NAMES.ko) GEAR_NAMES.ko = { ...GEAR_NAMES };
  for (const k of ['helmet', 'vest', 'pack', 'nvg']) GEAR_NAMES[k] = en ? LANG_DATA.GEAR[k] : GEAR_NAMES.ko[k];
}
