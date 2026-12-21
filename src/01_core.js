"use strict";
// 메인 메뉴 "HTML 저장"용: 아무것도 바뀌기 전의 페이지 전체 (이 스크립트 포함)
const PAGE_HTML = (() => { try { return '<!DOCTYPE html>\n' + document.documentElement.outerHTML; } catch (e) { return null; } })();
// =====================================================================
//  HTMLsurviv — 싱글 파일 배틀로얄
//  구성: 코어 → 사운드 → 데이터 → 월드 → 엔티티 → AI → 시스템 → 렌더 → HUD → 메인
// =====================================================================
const TAU = Math.PI * 2;
const WORLD = 10500;         // 월드 한 변 길이 (바다 포함)
const PR = 18;               // 플레이어 반지름
const CELL = 160;            // 충돌 격자 칸 크기
const GRID_N = Math.ceil(WORLD / CELL);
const MAPS = 5;              // 지도 캔버스 1px = 월드 5단위
const FRAG_FUSE = 4;         // 수류탄 신관(초)
const AIR_TIME = 7.5;        // 낙하산 하강 시간(초)
const BASE_SPEED = 228;      // 기본 이동 속도
const FONT = "'Pretendard','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Segoe UI',sans-serif";

// 난수: 맵 생성 중에는 시드 고정 난수로 교체된다 (같은 코드 = 같은 섬)
let RND = Math.random;
function seedRng(a) { a = a | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function withSeed(seed, fn) { const prev = RND; RND = seedRng(seed); try { return fn(); } finally { RND = prev; } }
const rand = (a, b) => a + RND() * (b - a);
const randi = (a, b) => Math.floor(a + RND() * (b - a + 1));
const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const dist2 = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; return dx * dx + dy * dy; };
const pick = a => a[Math.floor(RND() * a.length)];
const chance = p => RND() < p;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(RND() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function weighted(list) { let s = 0; for (const it of list) s += it[0]; let r = RND() * s; for (const it of list) { r -= it[0]; if (r <= 0) return it[1]; } return list[list.length - 1][1]; }
function fmtTime(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function randInCircle(x, y, r) { const a = RND() * TAU, d = Math.sqrt(RND()) * r; return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }; }
function rrect(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

// ---------- 저장소 ----------
const Store = {
  get(k, d) { try { const v = localStorage.getItem('miniSurviv2.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('miniSurviv2.' + k, JSON.stringify(v)); } catch (e) { /* 무시 */ } }
};
const settings = {
  name: (String(Store.get('name', 'Player')).slice(0, 12).trim()) || 'Player',
  difficulty: ['easy', 'normal', 'hard'].includes(Store.get('difficulty', 'normal')) ? Store.get('difficulty', 'normal') : 'normal',
  bots: clamp(Math.round(+Store.get('bots40', 39) || 39), 9, 59),
  loot: ['scarce', 'normal', 'rich', 'lavish'].includes(Store.get('loot', 'normal')) ? Store.get('loot', 'normal') : 'normal',   // 커스텀 모드의 아이템 양
  volume: clamp(+Store.get('volume', 0.7), 0, 1),
  muted: !!Store.get('muted', false),
  miniLb: Store.get('miniLb', true) !== false,
  autoLoot: Store.get('autoLoot', true) !== false,
  lang: Store.get('lang', null) || (typeof navigator !== 'undefined' && navigator.language && !/^ko/i.test(navigator.language) ? 'en' : 'ko'),
};
if (settings.lang !== 'en') settings.lang = 'ko';
// 그래픽 품질: 자동(프레임 보고 낮춤)/낮음/보통/높음. 예전 '고화질' 설정(quality)은 처음 한 번 옮겨 옴.
const GFX_LEVELS = {
  low:    { dpr: 0.75, part: 320, decals: 50,  npcFx: false, nightSc: 0.34 },
  medium: { dpr: 1,    part: 850, decals: 110, npcFx: true,  nightSc: 0.5 },
  high:   { dpr: 2,    part: 1800, decals: 160, npcFx: true, nightSc: 0.5 },
};
settings.gfx = Store.get('gfx', null) || (Store.get('quality', 'high') === 'low' ? 'low' : 'auto');
if (!['auto', 'low', 'medium', 'high'].includes(settings.gfx)) settings.gfx = 'auto';
let gfxAuto = 'high';
function gfxLevel() { return settings.gfx === 'auto' ? gfxAuto : settings.gfx; }
function GFX() { return GFX_LEVELS[gfxLevel()]; }
settings.terrain = ['auto', 'normal', 'twin', 'lake', 'volcano', 'archi'].includes(Store.get('terrain', 'auto')) ? Store.get('terrain', 'auto') : 'auto';
settings.mut = (Array.isArray(Store.get('mutators', [])) ? Store.get('mutators', []) : []).filter(x => typeof x === 'string').slice(0, 20);
// 다국어: Lg('한국어', 'English')
function Lg(ko, en) { return settings.lang === 'en' ? en : ko; }
if (!isFinite(settings.volume)) settings.volume = 0.7;
const records = {
  wins: +Store.get('wins', 0) || 0,
  games: +Store.get('games', 0) || 0,
  bestKills: +Store.get('bestKills', 0) || 0,
};

// ---------- 캔버스 / 입력 ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1, H = 1, DPR = 1;
const keys = Object.create(null);
const mouse = { x: 0, y: 0, down: false, pressed: false, rdown: false };
