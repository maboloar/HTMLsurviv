// 헤드리스 하네스: DOM/Canvas/WebAudio 스텁 + 게임 스크립트 로드
const fs = require('fs'), vm = require('vm');
function makeHarness() {
  const js = fs.readFileSync(__dirname + '/../dist/game.js', 'utf8');
  const ctxCalls = { n: 0 };
  const grad = { addColorStop() {} };
  const ctxStub = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad;
      if (k === 'createPattern') return () => ({});
      if (k === 'measureText') return s => ({ width: String(s).length * 7 });
      if (k === 'getImageData' || k === 'createImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(4) });
      return (...args) => {
        ctxCalls.n++;
        for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) { ctxCalls.bad = (ctxCalls.bad || 0) + 1; if (!ctxCalls.badStack) ctxCalls.badStack = new Error('non-finite arg to ctx.' + String(k)).stack; }
      };
    },
    set(t, k, v) { t[k] = v; return true; }
  });
  const makeEl = (id) => {
    const cl = new Set();
    return {
      id, style: {}, value: '', textContent: '', innerHTML: '', dataset: {}, checked: false, type: 'text', tagName: 'DIV',
      classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle: (c, on) => { if (on === undefined) on = !cl.has(c); on ? cl.add(c) : cl.delete(c); return on; }, contains: c => cl.has(c) },
      listeners: {}, addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); },
      getContext: () => ctxStub, remove() {}, blur() {}, width: 0, height: 0, children: [], appendChild(c) { this.children.push(c); return c; }, className: '',
    };
  };
  const els = {};
  const diffBtns = ['easy', 'normal', 'hard'].map(v => { const b = makeEl('d' + v); b.dataset.v = v; return b; });
  const winListeners = {};
  // 가짜 WebAudio
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { if (!(v > 0)) throw new Error('expRamp non-positive ' + v); }, setTargetAtTime() {}, linearRampToValueAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), start() {}, stop() {}, type: '', buffer: null, loop: false, playbackRate: param() });
  class FakeAC {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); }
    resume() {} createGain() { return node(); } createBiquadFilter() { return node(); } createOscillator() { return node(); }
    createBufferSource() { return node(); } createDynamicsCompressor() { return node(); } createStereoPanner() { return node(); }
    createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) }; }
  }
  const timers = [];
  const store = {};
  const box = {
    console, Math, Date, JSON, Map, Set, Array, Object, Number, String, Error, Float32Array, Uint8ClampedArray, parseInt, isFinite, Infinity, NaN,
    innerWidth: 1600, innerHeight: 900, devicePixelRatio: 2,
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    setTimeout: (f, ms) => { timers.push(f); return 0; },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    AudioContext: FakeAC,
    addEventListener: (n, f) => { (winListeners[n] = winListeners[n] || []).push(f); },
    document: {
      getElementById: id => els[id] || (els[id] = makeEl(id)),
      createElement: () => makeEl('canvas'),
      querySelectorAll: () => diffBtns,
      addEventListener: (n, f) => { (winListeners['doc_' + n] = winListeners['doc_' + n] || []).push(f); },
      activeElement: null, hidden: false,
    },
  };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(js, box, { filename: 'game.js' });
  // 테스트는 쓰지 않는 봇을 맵 왼쪽 위 줄이나 맵 가장자리(깊은 바다)에 세워 두므로, 그곳에서는 익사하지 않게 함
  vm.runInContext('{ const _drown = drownTick; drownTick = (e, dt) => { if ((e.x < 2400 && e.y < 420) || Math.min(e.x, e.y, WORLD - e.x, WORLD - e.y) < 300) return; _drown(e, dt); }; }', box);
  return { box, els, winListeners, ctxCalls, run: code => vm.runInContext(code, box), timers };
}
module.exports = { makeHarness };
