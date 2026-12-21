// ================= 사운드 (WebAudio 합성, 외부 파일 없음) =================
const Sfx = (() => {
  let ac = null, master = null, muf = null, noiseBuf = null, active = 0, enabled = true, errors = 0;
  const listener = { x: WORLD / 2, y: WORLD / 2, indoor: false };
  const loops = {};

  function init() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5;
        comp.attack.value = 0.003; comp.release.value = 0.25;
        master = ac.createGain();
        // 섬광탄 먹먹함용 저역 통과 필터 (평소엔 열려 있음)
        muf = ac.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 20000; muf.Q.value = 0.5;
        master.connect(muf); muf.connect(comp); comp.connect(ac.destination);
        applyVolume();
        const len = Math.floor(ac.sampleRate * 2);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (err) { ac = null; }
  }
  function applyVolume() { if (master) master.gain.value = settings.muted ? 0 : settings.volume * 0.9; }
  function ready() { return !!ac && ac.state === 'running' && enabled; }
  function setListener(x, y, indoor) { listener.x = x; listener.y = y; listener.indoor = !!indoor; }
  function setEnabled(v) { enabled = v; if (!v) stopLoops(); }

  function voice(x, y, gain, maxD) {
    if (!ready() || active > 56) return null;
    let g = gain, pan = 0, far = 0;
    if (x != null) {
      const d = Math.hypot(x - listener.x, y - listener.y);
      if (d >= maxD) return null;
      far = d / maxD;
      g *= Math.pow(1 - far, 1.5) / (1 + d / 700);
      if (g < 0.003) return null;
      pan = clamp((x - listener.x) / 650, -1, 1) * 0.8;
    }
    const t = ac.currentTime;
    const out = ac.createGain(); out.gain.value = g;
    const pm = 0.95 + Math.random() * 0.1;   // 같은 소리도 매번 조금씩 다르게
    let last = out;
    if (far > 0.12) {
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = Math.max(500, 14000 * Math.pow(1 - far, 2.2));
      out.connect(lp); last = lp;
    }
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; last.connect(p); last = p; }
    last.connect(master);
    active++;
    return { out, t, far, pm };
  }
  function release(v, dur) { setTimeout(() => { active--; try { v.out.disconnect(); } catch (e) { /* 무시 */ } }, dur * 1000 + 200); }

  // 노이즈 버스트
  function nz(v, o) {
    const t = v.t + (o.delay || 0), dur = o.dur || 0.15;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = o.type || 'bandpass';
    const pm = o.fixed ? 1 : v.pm;
    f.frequency.setValueAtTime((o.f || 2000) * pm, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2 * pm, t + dur);
    f.Q.value = o.q == null ? 0.8 : o.q;
    const g = ac.createGain(); const a = Math.min(o.a || 0.002, dur * 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.g == null ? 0.5 : o.g, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(v.out);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  // 톤
  function tn(v, o) {
    const t = v.t + (o.delay || 0), dur = o.dur || 0.2;
    const osc = ac.createOscillator(); osc.type = o.type || 'sine';
    const pm = o.fixed ? 1 : v.pm;
    osc.frequency.setValueAtTime((o.f || 440) * pm, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2 * pm, t + dur);
    const g = ac.createGain(); const a = Math.min(o.a || 0.004, dur * 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.g == null ? 0.3 : o.g, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(v.out); osc.start(t); osc.stop(t + dur + 0.05);
  }
  // 사람 목소리 비슷한 소리: 톱니파를 두 포먼트(모음 울림) 필터로 거름. fa→fb로 모음이 바뀜 (예: 'ㅡ'→'ㅓ')
  function vox(v, o) {
    const t = v.t + (o.delay || 0), dur = o.dur || 0.3, pm = v.pm;
    const osc = ac.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(o.f * pm, t); osc.frequency.linearRampToValueAtTime((o.f2 || o.f) * pm, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.g || 0.4, t + Math.min(0.04, dur * 0.3));
    g.gain.setValueAtTime(o.g || 0.4, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    for (let i = 0; i < 2; i++) {
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = i ? 9 : 6;
      f.frequency.setValueAtTime(o.fa[i], t); f.frequency.linearRampToValueAtTime(o.fb[i], t + dur * 0.6);
      const fg = ac.createGain(); fg.gain.value = i ? 0.6 : 1.4;
      g.connect(f); f.connect(fg); fg.connect(v.out);
    }
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  const LIB = {
    // 리볼버: 묵직한 탕 + 금속성 울림
    revolver: v => { nz(v, { type: 'lowpass', f: 3400, f2: 350, q: 0.6, g: 1, dur: 0.34 }); tn(v, { f: 140, f2: 42, g: 0.75, dur: 0.24 }); tn(v, { type: 'triangle', f: 1850, f2: 1700, g: 0.05, dur: 0.3, delay: 0.02 }); return 0.4; },
    // 연사 산탄총: 짧고 거친 쾅
    autoShotgun: v => { nz(v, { type: 'lowpass', f: 3000, f2: 300, q: 0.4, g: 1, dur: 0.26 }); tn(v, { f: 110, f2: 40, g: 0.8, dur: 0.2 }); return 0.3; },
    // 미사일 락온 경고: 잠그는 중 짧은 삑, 잠기면 빠르고 높은 삑
    lockwarn: v => { tn(v, { type: 'square', f: 1180, g: 0.07, dur: 0.07, fixed: true }); return 0.1; },
    lockwarnHi: v => { tn(v, { type: 'square', f: 1760, g: 0.08, dur: 0.06, fixed: true }); return 0.08; },
    // 발소리: 땅 종류별
    stepHard: v => { nz(v, { type: 'bandpass', f: rand(900, 1300), q: 1.6, g: 0.2, dur: 0.05 }); tn(v, { type: 'triangle', f: 160, f2: 90, g: 0.06, dur: 0.04 }); return 0.1; },
    stepWood: v => { nz(v, { type: 'bandpass', f: rand(450, 650), q: 2.2, g: 0.26, dur: 0.06 }); tn(v, { type: 'triangle', f: 230, f2: 150, g: 0.07, dur: 0.06 }); return 0.1; },
    stepSnow: v => { nz(v, { type: 'bandpass', f: rand(1800, 2600), q: 0.9, g: 0.16, dur: 0.11, a: 0.02 }); nz(v, { type: 'lowpass', f: 400, g: 0.1, dur: 0.08 }); return 0.15; },
    stepSand: v => { nz(v, { type: 'highpass', f: rand(2400, 3200), g: 0.1, dur: 0.1, a: 0.02 }); nz(v, { type: 'bandpass', f: 600, q: 1, g: 0.1, dur: 0.06 }); return 0.15; },
    stepIce: v => { nz(v, { type: 'highpass', f: 3000, g: 0.14, dur: 0.04 }); tn(v, { type: 'triangle', f: rand(2400, 3000), f2: 1800, g: 0.04, dur: 0.06 }); return 0.1; },
    // 주변 소리
    bird: v => { const f = rand(2600, 3600); for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) tn(v, { type: 'sine', f: f + rand(-200, 300), f2: f * rand(1.15, 1.4), g: 0.05, dur: 0.07, delay: i * rand(0.09, 0.13) }); return 0.6; },
    cricket: v => { const f = rand(4200, 4800); for (let i = 0; i < 3; i++) tn(v, { type: 'square', f, g: 0.012, dur: 0.025, delay: i * 0.05, fixed: true }); return 0.25; },
    gull: v => { tn(v, { type: 'sawtooth', f: rand(1100, 1300), f2: 800, g: 0.025, dur: 0.28, a: 0.03 }); tn(v, { type: 'sawtooth', f: 1250, f2: 900, g: 0.02, dur: 0.22, delay: 0.32 }); return 0.6; },
    thunder: v => { nz(v, { type: 'highpass', f: 1800, g: 1.05, dur: 0.14 }); nz(v, { type: 'lowpass', f: 950, f2: 55, q: 0.35, g: 1.05, dur: 3.1, a: 0.03 }); tn(v, { f: 95, f2: 32, g: 0.9, dur: 0.45 }); nz(v, { type: 'lowpass', f: 380, g: 0.55, dur: 2.0, a: 0.35, delay: 0.45 }); return 3.3; },
    thunderWarn: v => { tn(v, { type: 'sawtooth', f: 360, f2: 1950, g: 0.11, dur: 0.52 }); nz(v, { type: 'highpass', f: 2800, g: 0.24, dur: 0.4, delay: 0.12 }); return 0.6; },
    // 탄피가 바닥에 떨어지는 소리
    casing: v => { tn(v, { type: 'triangle', f: rand(3200, 4200), f2: 2600, g: 0.025, dur: 0.05 }); tn(v, { type: 'triangle', f: rand(3000, 3800), g: 0.015, dur: 0.04, delay: 0.09 }); return 0.2; },
    // 쌍권총 합치기
    dualUp: v => { nz(v, { type: 'bandpass', f: 2400, q: 3, g: 0.22, dur: 0.04 }); nz(v, { type: 'bandpass', f: 2900, q: 3, g: 0.22, dur: 0.04, delay: 0.08 }); tn(v, { type: 'square', f: 1100, f2: 1400, g: 0.04, dur: 0.05, delay: 0.14 }); return 0.25; },
    pistol: v => { nz(v, { type: 'bandpass', f: 2400, f2: 700, q: 0.7, g: 0.8, dur: 0.16 }); tn(v, { type: 'triangle', f: 260, f2: 70, g: 0.45, dur: 0.1 }); return 0.3; },
    // 소음기: 짧고 둔한 '퍽'
    silenced: v => { nz(v, { type: 'bandpass', f: 1300, f2: 500, q: 1.1, g: 0.5, dur: 0.07 }); tn(v, { type: 'triangle', f: 180, f2: 90, g: 0.18, dur: 0.05 }); return 0.12; },
    // 대물 저격총: 깊고 긴 쾅
    antimat: v => { nz(v, { type: 'lowpass', f: 2600, f2: 180, q: 0.5, g: 1.2, dur: 0.6 }); tn(v, { f: 95, f2: 28, g: 1, dur: 0.45 }); return 0.7; },
    // 장난감 총: 뿅 + 삑
    // 감자: 퐁 하고 터지는 소리
    potato: v => { tn(v, { type: 'sine', f: 240, f2: 620, g: 0.4, dur: 0.12 }); nz(v, { type: 'bandpass', f: 900, f2: 300, q: 1, g: 0.35, dur: 0.14, delay: 0.04 }); return 0.25; },
    toy: v => { tn(v, { type: 'square', f: 520, f2: 1500, g: 0.22, dur: 0.12 }); tn(v, { type: 'sine', f: 900, f2: 300, g: 0.18, dur: 0.18, delay: 0.08 }); return 0.3; },
    deagle: v => { nz(v, { type: 'lowpass', f: 3800, f2: 400, q: 0.6, g: 1, dur: 0.32 }); tn(v, { f: 150, f2: 40, g: 0.8, dur: 0.25 }); return 0.4; },
    smg: v => { nz(v, { type: 'bandpass', f: 3000, f2: 1100, q: 0.6, g: 0.7, dur: 0.09 }); tn(v, { type: 'square', f: 180, f2: 70, g: 0.16, dur: 0.05 }); return 0.2; },
    ar: v => { nz(v, { type: 'lowpass', f: 4200, f2: 500, q: 0.5, g: 0.95, dur: 0.2 }); tn(v, { f: 150, f2: 45, g: 0.6, dur: 0.14 }); return 0.3; },
    lmg: v => { nz(v, { type: 'lowpass', f: 3600, f2: 450, q: 0.5, g: 0.95, dur: 0.18 }); tn(v, { f: 120, f2: 40, g: 0.7, dur: 0.14 }); return 0.3; },
    dmr: v => { nz(v, { type: 'highpass', f: 2000, g: 0.6, dur: 0.06 }); nz(v, { type: 'lowpass', f: 3000, f2: 300, g: 0.95, dur: 0.38 }); tn(v, { f: 110, f2: 35, g: 0.8, dur: 0.25 }); return 0.5; },
    shotgun: v => { nz(v, { type: 'lowpass', f: 2800, f2: 250, q: 0.4, g: 1.1, dur: 0.42 }); tn(v, { f: 100, f2: 32, g: 1, dur: 0.32 }); return 0.5; },
    sniper: v => { nz(v, { type: 'highpass', f: 2600, g: 0.8, dur: 0.07 }); nz(v, { type: 'lowpass', f: 2000, f2: 150, q: 0.4, g: 1.1, dur: 0.9 }); tn(v, { f: 85, f2: 28, g: 1, dur: 0.5 }); return 1; },
    pump: v => { nz(v, { type: 'bandpass', f: 1200, q: 2, g: 0.32, dur: 0.06 }); nz(v, { type: 'bandpass', f: 850, q: 2, g: 0.32, dur: 0.07, delay: 0.13 }); return 0.3; },
    reload: v => { nz(v, { type: 'highpass', f: 2800, g: 0.25, dur: 0.05 }); nz(v, { type: 'bandpass', f: 1400, q: 3, g: 0.25, dur: 0.06, delay: 0.1 }); return 0.3; },
    reloadEnd: v => { tn(v, { type: 'square', f: 700, f2: 500, g: 0.07, dur: 0.04 }); nz(v, { type: 'bandpass', f: 2000, q: 4, g: 0.25, dur: 0.05, delay: 0.03 }); return 0.2; },
    shell: v => { nz(v, { type: 'bandpass', f: 1700, q: 3, g: 0.25, dur: 0.05 }); return 0.1; },
    dry: v => { tn(v, { type: 'square', f: 1600, g: 0.08, dur: 0.025 }); return 0.1; },
    equip: v => { nz(v, { type: 'bandpass', f: 1800, q: 2, g: 0.2, dur: 0.05 }); nz(v, { type: 'bandpass', f: 1100, q: 2, g: 0.16, dur: 0.05, delay: 0.06 }); return 0.15; },
    punch: v => { nz(v, { type: 'bandpass', f: 600, f2: 2200, q: 1.6, g: 0.3, dur: 0.13 }); return 0.2; },
    punchHit: v => { nz(v, { type: 'lowpass', f: 800, g: 0.8, dur: 0.09 }); tn(v, { f: 140, f2: 60, g: 0.5, dur: 0.08 }); return 0.2; },
    panHit: v => { tn(v, { type: 'triangle', f: 1250, f2: 1180, g: 0.5, dur: 0.6 }); tn(v, { f: 2050, f2: 2000, g: 0.25, dur: 0.4 }); nz(v, { type: 'lowpass', f: 900, g: 0.6, dur: 0.06 }); return 0.7; },
    ping: v => { tn(v, { type: 'triangle', f: rand(1800, 2400), f2: 1400, g: 0.22, dur: 0.25 }); return 0.3; },
    whiz: v => { nz(v, { type: 'bandpass', f: 3800, f2: 1600, q: 2.5, g: 0.35, dur: 0.12, a: 0.03 }); return 0.2; },
    hit: v => { nz(v, { type: 'lowpass', f: 1000, g: 0.6, dur: 0.07 }); return 0.1; },
    hitmark: v => { tn(v, { type: 'square', f: 2000, g: 0.06, dur: 0.03 }); return 0.05; },
    hurt: v => { nz(v, { type: 'lowpass', f: 500, g: 0.6, dur: 0.12 }); tn(v, { f: 90, f2: 50, g: 0.4, dur: 0.12 }); return 0.2; },
    kill: v => { tn(v, { f: 880, g: 0.22, dur: 0.12 }); tn(v, { f: 1320, g: 0.22, dur: 0.3, delay: 0.08 }); return 0.4; },
    explosion: v => { nz(v, { type: 'lowpass', f: 1800, f2: 110, q: 0.3, g: 1.3, dur: 1.8, a: 0.004 }); tn(v, { f: 75, f2: 22, g: 1.2, dur: 1.0 }); nz(v, { type: 'highpass', f: 1400, g: 0.5, dur: 0.25 }); return 1.9; },
    bomb: v => { nz(v, { type: 'lowpass', f: 1500, f2: 120, q: 0.3, g: 1.0, dur: 1.1, a: 0.004 }); tn(v, { f: 70, f2: 25, g: 0.9, dur: 0.7 }); return 1.2; },
    bounce: v => { tn(v, { type: 'triangle', f: 820, f2: 420, g: 0.15, dur: 0.06 }); return 0.1; },
    pin: v => { tn(v, { type: 'square', f: 2500, g: 0.07, dur: 0.025 }); tn(v, { type: 'square', f: 1900, g: 0.07, dur: 0.03, delay: 0.07 }); return 0.15; },
    toss: v => { nz(v, { type: 'bandpass', f: 500, f2: 1500, q: 1.2, g: 0.22, dur: 0.2 }); return 0.25; },
    smoke: v => { nz(v, { type: 'bandpass', f: 1100, f2: 250, q: 0.5, g: 0.55, dur: 1.6, a: 0.05 }); return 1.7; },
    step: v => { nz(v, { type: 'bandpass', f: rand(280, 520), q: 1.3, g: 0.22, dur: 0.06 }); return 0.1; },
    splash: v => { nz(v, { type: 'bandpass', f: 1300, f2: 450, q: 0.8, g: 0.25, dur: 0.16 }); return 0.2; },
    pickup: v => { tn(v, { f: 540, f2: 860, g: 0.15, dur: 0.08 }); return 0.1; },
    gear: v => { nz(v, { type: 'bandpass', f: 900, q: 1, g: 0.25, dur: 0.12 }); tn(v, { f: 400, f2: 640, g: 0.1, dur: 0.12 }); return 0.2; },
    gunPick: v => { nz(v, { type: 'bandpass', f: 1500, q: 3, g: 0.3, dur: 0.05 }); nz(v, { type: 'bandpass', f: 900, q: 3, g: 0.3, dur: 0.07, delay: 0.09 }); return 0.2; },
    bandage: v => { nz(v, { type: 'bandpass', f: 2600, q: 1, g: 0.1, dur: 0.45, a: 0.05 }); return 0.5; },
    drink: v => { tn(v, { f: 300, f2: 520, g: 0.08, dur: 0.25 }); tn(v, { f: 340, f2: 600, g: 0.08, dur: 0.25, delay: 0.3 }); return 0.6; },
    healDone: v => { tn(v, { f: 660, g: 0.12, dur: 0.12 }); tn(v, { f: 880, g: 0.12, dur: 0.14, delay: 0.09 }); tn(v, { f: 1100, g: 0.11, dur: 0.2, delay: 0.18 }); return 0.45; },
    zone: v => { tn(v, { type: 'square', f: 660, g: 0.07, dur: 0.18 }); tn(v, { type: 'square', f: 520, g: 0.07, dur: 0.22, delay: 0.24 }); return 0.5; },
    alarm: v => { for (let i = 0; i < 3; i++) tn(v, { type: 'sawtooth', f: 480, f2: 900, g: 0.06, dur: 0.36, delay: i * 0.45 }); return 1.5; },
    whistle: v => { tn(v, { f: 1700, f2: 450, g: 0.12, dur: 1.05 }); return 1.1; },
    crate: v => { nz(v, { type: 'bandpass', f: 700, f2: 250, q: 0.7, g: 0.6, dur: 0.35 }); nz(v, { type: 'highpass', f: 2000, g: 0.2, dur: 0.1 }); return 0.4; },
    wood: v => { nz(v, { type: 'bandpass', f: rand(700, 1100), q: 2, g: 0.22, dur: 0.05 }); return 0.1; },
    metal: v => { tn(v, { type: 'triangle', f: rand(1600, 2200), f2: 1100, g: 0.08, dur: 0.1 }); return 0.15; },
    stone: v => { nz(v, { type: 'highpass', f: 2600, g: 0.18, dur: 0.04 }); return 0.1; },
    ui: v => { tn(v, { f: 720, g: 0.1, dur: 0.05 }); return 0.1; },
    jump: v => { nz(v, { type: 'bandpass', f: 400, f2: 1200, q: 0.5, g: 0.3, dur: 0.6, a: 0.05 }); return 0.7; },
    shockWarn: v => { tn(v, { type: 'triangle', f: 90, f2: 60, g: 0.35, dur: 1.4, a: 0.3 }); nz(v, { type: 'lowpass', f: 220, g: 0.4, dur: 1.4, a: 0.4 }); return 1.5; },
    shockGo: v => { nz(v, { type: 'lowpass', f: 500, f2: 120, g: 0.9, dur: 0.7 }); tn(v, { f: 70, f2: 35, g: 0.6, dur: 0.6 }); return 0.8; },
    hop: v => { nz(v, { type: 'bandpass', f: 500, f2: 900, q: 0.8, g: 0.18, dur: 0.12 }); return 0.15; },
    hopLand: v => { nz(v, { type: 'lowpass', f: 450, g: 0.3, dur: 0.1 }); return 0.12; },
    land: v => { nz(v, { type: 'lowpass', f: 600, g: 0.45, dur: 0.18 }); return 0.2; },
    crash: v => { nz(v, { type: 'lowpass', f: 1500, f2: 300, g: 0.8, dur: 0.3 }); tn(v, { type: 'triangle', f: 300, f2: 120, g: 0.2, dur: 0.2 }); return 0.4; },
    thud: v => { nz(v, { type: 'lowpass', f: 400, g: 0.9, dur: 0.25 }); tn(v, { f: 80, f2: 40, g: 0.6, dur: 0.2 }); return 0.3; },
    open: v => { nz(v, { type: 'bandpass', f: 600, f2: 1800, q: 1, g: 0.4, dur: 0.35 }); tn(v, { f: 520, g: 0.12, dur: 0.15, delay: 0.25 }); tn(v, { f: 780, g: 0.12, dur: 0.25, delay: 0.35 }); return 0.7; },
    enter: v => { tn(v, { type: 'sawtooth', f: 55, f2: 110, g: 0.12, dur: 0.4 }); nz(v, { type: 'bandpass', f: 1200, q: 2, g: 0.2, dur: 0.05 }); return 0.45; },
    win: v => { [523, 659, 784, 1047].forEach((f, i) => tn(v, { type: 'triangle', f, g: 0.17, dur: 0.5, delay: i * 0.12 })); tn(v, { type: 'triangle', f: 1319, g: 0.15, dur: 0.9, delay: 0.5 }); return 1.6; },
    lose: v => { [392, 330, 262].forEach((f, i) => tn(v, { type: 'triangle', f, g: 0.14, dur: 0.5, delay: i * 0.18 })); return 1.2; },
    streak: v => { [660, 880, 1175].forEach((f, i) => tn(v, { type: 'square', f, g: 0.06, dur: 0.12, delay: i * 0.07 })); return 0.4; },
    launch: v => { nz(v, { type: 'lowpass', f: 2600, f2: 300, q: 0.5, g: 1, dur: 0.5, a: 0.01 }); nz(v, { type: 'bandpass', f: 900, f2: 2400, q: 0.6, g: 0.5, dur: 1.1, a: 0.08, delay: 0.05 }); tn(v, { f: 90, f2: 40, g: 0.7, dur: 0.3 }); return 1.2; },
    lock: v => { tn(v, { type: 'square', f: 1800, g: 0.08, dur: 0.06 }); tn(v, { type: 'square', f: 2400, g: 0.08, dur: 0.14, delay: 0.08 }); return 0.3; },
    siloBoot: v => { tn(v, { type: 'square', f: 220, g: 0.05, dur: 0.12 }); tn(v, { type: 'square', f: 330, g: 0.05, dur: 0.12, delay: 0.15 }); tn(v, { type: 'square', f: 440, g: 0.06, dur: 0.2, delay: 0.3 }); nz(v, { type: 'lowpass', f: 300, g: 0.25, dur: 0.9, a: 0.2 }); return 1; },
    uplinkBoot: v => { [392, 523, 659, 784].forEach((f, i) => tn(v, { type: 'triangle', f, g: 0.05, dur: 0.09, delay: i * 0.07 })); nz(v, { type: 'bandpass', f: 2400, q: 1.2, g: 0.12, dur: 0.5, a: 0.05 }); tn(v, { type: 'sine', f: 60, f2: 110, g: 0.18, dur: 0.7, a: 0.1 }); return 0.8; },
    uplinkZoom: v => { tn(v, { type: 'sine', f: 300, f2: 1400, g: 0.08, dur: 0.35, a: 0.02 }); nz(v, { type: 'highpass', f: 1800, f2: 5000, g: 0.12, dur: 0.3, a: 0.03 }); tn(v, { type: 'square', f: 1760, g: 0.04, dur: 0.05, delay: 0.36 }); return 0.45; },
    uplinkCharge: v => { tn(v, { type: 'sawtooth', f: 120, f2: 880, g: 0.12, dur: 0.45, a: 0.05 }); nz(v, { type: 'bandpass', f: 800, f2: 4200, q: 1.5, g: 0.3, dur: 0.45, a: 0.1 }); tn(v, { type: 'sine', f: 50, f2: 34, g: 0.5, dur: 0.6, delay: 0.4 }); return 1.05; },
    siren: v => { tn(v, { type: 'sawtooth', f: 520, f2: 880, g: 0.06, dur: 0.6, a: 0.05 }); tn(v, { type: 'sawtooth', f: 880, f2: 520, g: 0.06, dur: 0.6, delay: 0.6 }); return 1.2; },
    siloLaunch: v => { nz(v, { type: 'lowpass', f: 900, f2: 120, q: 0.4, g: 1.4, dur: 3.2, a: 0.25 }); nz(v, { type: 'bandpass', f: 600, f2: 1800, q: 0.5, g: 0.6, dur: 2.6, a: 0.4 }); tn(v, { f: 48, f2: 30, g: 0.9, dur: 2.4, a: 0.2 }); return 3.3; },
    ballisticWarn: v => { tn(v, { type: 'square', f: 1480, g: 0.08, dur: 0.07 }); tn(v, { type: 'square', f: 990, g: 0.06, dur: 0.07, delay: 0.08 }); return 0.16; },
    ballWhistle: v => { tn(v, { type: 'sine', f: 2400, f2: 700, g: 0.16, dur: 1.9, a: 0.3 }); nz(v, { type: 'bandpass', f: 3000, f2: 900, q: 3, g: 0.14, dur: 1.9, a: 0.3 }); return 2; },
    bigBoom: v => { nz(v, { type: 'lowpass', f: 1400, f2: 60, q: 0.3, g: 1.6, dur: 3.2, a: 0.004 }); tn(v, { f: 55, f2: 18, g: 1.4, dur: 1.8 }); nz(v, { type: 'highpass', f: 1200, g: 0.6, dur: 0.35 }); return 3.3; },
    spark: v => { nz(v, { type: 'highpass', f: 3200, g: 0.28, dur: 0.06 }); nz(v, { type: 'highpass', f: 2600, g: 0.2, dur: 0.05, delay: 0.09 }); return 0.2; },
    playtime: v => { [784, 988, 1319].forEach((f, i) => tn(v, { type: 'triangle', f, g: 0.3, dur: 0.45, delay: i * 0.16 })); return 0.9; },
    playtimeWarn: v => { [880, 1108, 1480, 1108].forEach((f, i) => tn(v, { type: 'triangle', f, g: 0.5, dur: 0.52, delay: i * 0.14 })); return 1.15; },
    glass: v => { for (let i = 0; i < 4; i++) tn(v, { type: 'triangle', f: rand(2600, 4200), f2: rand(1800, 2600), g: 0.06, dur: 0.18, delay: i * 0.035 }); nz(v, { type: 'highpass', f: 3500, g: 0.25, dur: 0.15 }); return 0.35; },
    minigun: v => { nz(v, { type: 'bandpass', f: 2400, f2: 900, q: 0.7, g: 0.7, dur: 0.07 }); tn(v, { type: 'square', f: 140, f2: 60, g: 0.25, dur: 0.05 }); return 0.12; },
    overheat: v => { nz(v, { type: 'highpass', f: 2200, f2: 5200, g: 0.35, dur: 1.1 }); tn(v, { type: 'triangle', f: 900, f2: 300, g: 0.12, dur: 0.6 }); return 1.2; },
    boatIn: v => { nz(v, { type: 'lowpass', f: 700, f2: 300, g: 0.35, dur: 0.35 }); tn(v, { type: 'sine', f: 120, f2: 70, g: 0.25, dur: 0.25 }); return 0.4; },
    hull: v => { nz(v, { type: 'lowpass', f: 600, f2: 200, g: 0.5, dur: 0.22 }); tn(v, { type: 'sine', f: 90, f2: 50, g: 0.35, dur: 0.18 }); return 0.3; },
    ragdoll: v => { tn(v, { type: 'sine', f: 140, f2: 60, g: 0.45, dur: 0.12 }); nz(v, { type: 'lowpass', f: 700, g: 0.35, dur: 0.08 }); return 0.15; },
    cacheOpen: v => { tn(v, { type: 'triangle', f: 520, f2: 780, g: 0.18, dur: 0.12 }); tn(v, { type: 'triangle', f: 780, f2: 1040, g: 0.14, dur: 0.14, delay: 0.1 }); nz(v, { type: 'bandpass', f: 1600, g: 0.15, dur: 0.12 }); return 0.3; },
    vaultAlarm: v => { for (let i = 0; i < 4; i++) tn(v, { type: 'square', f: i % 2 ? 660 : 880, g: 0.16, dur: 0.22, delay: i * 0.25 }); return 1.1; },
    creak: v => { tn(v, { type: 'sawtooth', f: 180, f2: 120, g: 0.08, dur: 0.4 }); nz(v, { type: 'bandpass', f: 500, g: 0.12, dur: 0.35 }); return 0.4; },
    pole: v => { tn(v, { type: 'triangle', f: 420, f2: 160, g: 0.35, dur: 0.7 }); nz(v, { type: 'lowpass', f: 900, g: 0.5, dur: 0.25 }); return 0.8; },
    beep: v => { tn(v, { type: 'square', f: 1250, g: 0.07, dur: 0.05 }); return 0.1; },
    ricochet: v => { tn(v, { type: 'sine', f: rand(2600, 3400), f2: rand(900, 1300), g: 0.13, dur: 0.22 }); nz(v, { type: 'highpass', f: 3500, g: 0.2, dur: 0.04 }); return 0.3; },
    climb: v => { for (let i = 0; i < 3; i++) nz(v, { type: 'bandpass', f: 900 + i * 120, q: 2, g: 0.25, dur: 0.05, delay: i * 0.09 }); return 0.4; },
    pad: v => { tn(v, { type: 'sine', f: 180, f2: 900, g: 0.3, dur: 0.4 }); nz(v, { type: 'bandpass', f: 600, f2: 2400, q: 0.7, g: 0.35, dur: 0.5, a: 0.02 }); return 0.6; },
    drone: v => { tn(v, { type: 'sawtooth', f: 220, f2: 440, g: 0.06, dur: 0.3 }); tn(v, { f: 880, g: 0.08, dur: 0.1, delay: 0.3 }); return 0.5; },
    orb: v => { tn(v, { type: 'sine', f: 400, f2: 1600, g: 0.2, dur: 0.35 }); tn(v, { type: 'triangle', f: 600, f2: 2400, g: 0.1, dur: 0.3, delay: 0.04 }); return 0.4; },
    swap: v => { tn(v, { type: 'sine', f: 1500, f2: 200, g: 0.25, dur: 0.6 }); tn(v, { type: 'sine', f: 200, f2: 1500, g: 0.2, dur: 0.6 }); nz(v, { type: 'bandpass', f: 3000, f2: 500, q: 1, g: 0.25, dur: 0.6 }); return 0.7; },
    fizzle: v => { nz(v, { type: 'bandpass', f: 2400, f2: 600, q: 1.5, g: 0.2, dur: 0.3 }); return 0.3; },
    cloak: v => { tn(v, { type: 'sine', f: 900, f2: 200, g: 0.15, dur: 0.5 }); nz(v, { type: 'highpass', f: 4000, g: 0.12, dur: 0.4, a: 0.1 }); return 0.5; },
    decloak: v => { tn(v, { type: 'sine', f: 200, f2: 900, g: 0.15, dur: 0.3 }); return 0.3; },
    deploy: v => { nz(v, { type: 'lowpass', f: 900, g: 0.6, dur: 0.15 }); tn(v, { type: 'triangle', f: 900, f2: 700, g: 0.12, dur: 0.25, delay: 0.05 }); return 0.3; },
    meteor: v => { nz(v, { type: 'bandpass', f: 400, f2: 1800, q: 0.5, g: 0.35, dur: 1.4, a: 0.6 }); return 1.5; },
    laser: v => { tn(v, { type: 'sawtooth', f: 90, f2: 60, g: 0.25, dur: 1.2 }); nz(v, { type: 'bandpass', f: 3000, q: 0.7, g: 0.35, dur: 1.2, a: 0.05 }); return 1.3; },
    rustle: v => { nz(v, { type: 'highpass', f: rand(2500, 3500), g: 0.12, dur: 0.12, a: 0.03 }); return 0.15; },
    // --- 무기별 꺼내는 소리 ---
    eqPistol: v => { nz(v, { type: 'bandpass', f: 2600, q: 3, g: 0.22, dur: 0.04 }); tn(v, { type: 'square', f: 1100, f2: 800, g: 0.05, dur: 0.03, delay: 0.05 }); return 0.12; },
    eqSmg: v => { nz(v, { type: 'bandpass', f: 2000, q: 3, g: 0.22, dur: 0.04 }); nz(v, { type: 'bandpass', f: 1500, q: 3, g: 0.22, dur: 0.04, delay: 0.07 }); return 0.15; },
    eqRifle: v => { nz(v, { type: 'bandpass', f: 1100, q: 2, g: 0.28, dur: 0.07 }); tn(v, { type: 'triangle', f: 1500, f2: 1150, g: 0.07, dur: 0.08, delay: 0.02 }); nz(v, { type: 'bandpass', f: 2200, q: 4, g: 0.25, dur: 0.04, delay: 0.12 }); return 0.22; },
    eqHeavy: v => { nz(v, { type: 'lowpass', f: 700, g: 0.45, dur: 0.12 }); for (let i = 0; i < 3; i++) nz(v, { type: 'highpass', f: 3000 + i * 400, g: 0.1, dur: 0.03, delay: 0.08 + i * 0.05 }); return 0.3; },
    eqBolt: v => { nz(v, { type: 'bandpass', f: 1500, q: 4, g: 0.26, dur: 0.06 }); nz(v, { type: 'bandpass', f: 950, q: 4, g: 0.28, dur: 0.07, delay: 0.12 }); tn(v, { type: 'triangle', f: 620, f2: 540, g: 0.06, dur: 0.06, delay: 0.12 }); return 0.25; },
    eqLaunch: v => { nz(v, { type: 'lowpass', f: 500, g: 0.5, dur: 0.12 }); tn(v, { type: 'sine', f: 300, f2: 900, g: 0.06, dur: 0.35, delay: 0.05 }); tn(v, { type: 'square', f: 1800, g: 0.04, dur: 0.04, delay: 0.42 }); return 0.5; },
    eqFists: v => { nz(v, { type: 'bandpass', f: 700, f2: 1600, q: 1.2, g: 0.14, dur: 0.1 }); return 0.12; },
    swoosh: v => { nz(v, { type: 'bandpass', f: 500, f2: 1400, q: 1.4, g: 0.22, dur: 0.16 }); return 0.2; },
    slash: v => { nz(v, { type: 'highpass', f: 2400, f2: 1200, g: 0.35, dur: 0.12 }); nz(v, { type: 'lowpass', f: 700, g: 0.4, dur: 0.07 }); return 0.18; },
    eqBlade: v => { tn(v, { type: 'sawtooth', f: 2600, f2: 3400, g: 0.04, dur: 0.18 }); nz(v, { type: 'highpass', f: 3000, g: 0.12, dur: 0.15 }); return 0.2; },
    eqPan: v => { tn(v, { type: 'triangle', f: 760, f2: 730, g: 0.08, dur: 0.25 }); nz(v, { type: 'bandpass', f: 1200, q: 2, g: 0.12, dur: 0.05 }); return 0.3; },
    throwSel: v => { tn(v, { type: 'triangle', f: 1900, f2: 1700, g: 0.06, dur: 0.06 }); nz(v, { type: 'bandpass', f: 2600, q: 3, g: 0.12, dur: 0.03, delay: 0.02 }); return 0.1; },
    // --- 재장전 단계 ---
    magOut: v => { nz(v, { type: 'bandpass', f: 1300, q: 3, g: 0.28, dur: 0.05 }); nz(v, { type: 'lowpass', f: 600, g: 0.18, dur: 0.08, delay: 0.09 }); return 0.2; },
    magIn: v => { nz(v, { type: 'bandpass', f: 1800, q: 3, g: 0.32, dur: 0.05 }); tn(v, { type: 'square', f: 900, f2: 700, g: 0.05, dur: 0.03 }); return 0.12; },
    charge: v => { nz(v, { type: 'bandpass', f: 2200, q: 4, g: 0.26, dur: 0.04 }); nz(v, { type: 'bandpass', f: 1400, q: 4, g: 0.3, dur: 0.05, delay: 0.07 }); return 0.15; },
    bolt: v => { nz(v, { type: 'bandpass', f: 1200, q: 5, g: 0.3, dur: 0.06 }); nz(v, { type: 'bandpass', f: 800, q: 5, g: 0.3, dur: 0.07, delay: 0.14 }); return 0.25; },
    shellOpen: v => { nz(v, { type: 'bandpass', f: 1000, q: 3, g: 0.2, dur: 0.06 }); return 0.1; },
    // --- 아이템 ---
    gunDrop: v => { nz(v, { type: 'lowpass', f: 900, g: 0.4, dur: 0.12 }); tn(v, { type: 'triangle', f: 1300, f2: 900, g: 0.06, dur: 0.1, delay: 0.02 }); return 0.15; },
    ammoBox: v => { for (let i = 0; i < 4; i++) nz(v, { type: 'bandpass', f: rand(2200, 3400), q: 4, g: 0.14, dur: 0.025, delay: i * 0.035 }); return 0.2; },
    gearOff: v => { nz(v, { type: 'bandpass', f: 700, q: 1, g: 0.2, dur: 0.12 }); tn(v, { f: 640, f2: 400, g: 0.08, dur: 0.12 }); return 0.2; },
    scopeOn: v => { tn(v, { type: 'square', f: 2400, g: 0.05, dur: 0.02 }); tn(v, { type: 'square', f: 3000, g: 0.05, dur: 0.02, delay: 0.05 }); nz(v, { type: 'bandpass', f: 3500, q: 5, g: 0.1, dur: 0.03 }); return 0.1; },
    clink: v => { tn(v, { type: 'triangle', f: 2100, f2: 1900, g: 0.07, dur: 0.08 }); tn(v, { type: 'triangle', f: 2900, g: 0.04, dur: 0.05, delay: 0.04 }); return 0.12; },
    gadgetPick: v => { tn(v, { type: 'square', f: 880, g: 0.05, dur: 0.05 }); tn(v, { type: 'square', f: 1320, g: 0.05, dur: 0.08, delay: 0.06 }); return 0.15; },
    pillsRattle: v => { for (let i = 0; i < 5; i++) nz(v, { type: 'highpass', f: 3800, g: 0.1, dur: 0.02, delay: i * 0.05 + rand(0, 0.02) }); return 0.3; },
    medkitOpen: v => { nz(v, { type: 'bandpass', f: 1600, q: 1.5, g: 0.18, dur: 0.12 }); nz(v, { type: 'highpass', f: 2500, g: 0.08, dur: 0.4, a: 0.05, delay: 0.15 }); return 0.6; },
    canOpen: v => { nz(v, { type: 'highpass', f: 3000, g: 0.25, dur: 0.05 }); nz(v, { type: 'bandpass', f: 2000, q: 0.8, g: 0.12, dur: 0.3, a: 0.02, delay: 0.04 }); return 0.4; },
    // --- 이동 ---
    sprint: v => { nz(v, { type: 'bandpass', f: 500, f2: 900, q: 0.8, g: 0.08, dur: 0.18 }); return 0.2; },
    exhaust: v => { nz(v, { type: 'bandpass', f: 900, f2: 500, q: 0.8, g: 0.16, dur: 0.5, a: 0.06 }); return 0.5; },
    breath: v => { nz(v, { type: 'bandpass', f: 1100, f2: 700, q: 0.9, g: 0.07, dur: 0.38, a: 0.1 }); nz(v, { type: 'bandpass', f: 800, f2: 1000, q: 0.9, g: 0.05, dur: 0.3, a: 0.08, delay: 0.45 }); return 0.8; },
    fallHit: v => { nz(v, { type: 'lowpass', f: 500, g: 1, dur: 0.3 }); tn(v, { f: 70, f2: 35, g: 0.8, dur: 0.25 }); nz(v, { type: 'highpass', f: 2400, g: 0.2, dur: 0.06 }); return 0.4; },
    boost: v => { nz(v, { type: 'bandpass', f: 400, f2: 2400, q: 0.8, g: 0.35, dur: 0.45, a: 0.02 }); tn(v, { type: 'sawtooth', f: 90, f2: 180, g: 0.1, dur: 0.4 }); return 0.5; },
    // --- 투척물 ---
    seekArm: v => { tn(v, { type: 'square', f: 1600, g: 0.05, dur: 0.04 }); tn(v, { type: 'square', f: 2200, g: 0.05, dur: 0.06, delay: 0.06 }); return 0.15; },
    seekLock: v => { for (let i = 0; i < 3; i++) tn(v, { type: 'square', f: 2000 + i * 300, g: 0.07, dur: 0.05, delay: i * 0.06 }); return 0.25; },
    flareLit: v => { nz(v, { type: 'highpass', f: 2500, g: 0.25, dur: 0.6, a: 0.03 }); return 0.6; },
    flashbang: v => { nz(v, { type: 'highpass', f: 1800, g: 1.1, dur: 0.12 }); nz(v, { type: 'lowpass', f: 2200, f2: 180, q: 0.4, g: 0.9, dur: 0.7 }); tn(v, { f: 110, f2: 40, g: 0.6, dur: 0.3 }); return 0.8; },
    casCall: v => { tn(v, { type: 'square', f: 700, g: 0.05, dur: 0.12 }); tn(v, { type: 'square', f: 1050, g: 0.05, dur: 0.12, delay: 0.16 }); nz(v, { type: 'bandpass', f: 1800, q: 1.5, g: 0.12, dur: 0.5, a: 0.05, delay: 0.32 }); return 0.9; },
    casMode: v => { tn(v, { type: 'square', f: 1200, g: 0.05, dur: 0.04 }); tn(v, { type: 'square', f: 1500, g: 0.05, dur: 0.05, delay: 0.05 }); return 0.12; },
    jet: v => { nz(v, { type: 'bandpass', f: 300, f2: 2400, q: 0.6, g: 0.55, dur: 1.4, a: 0.5 }); nz(v, { type: 'lowpass', f: 1200, f2: 200, g: 0.4, dur: 1.8, a: 0.3, delay: 0.6 }); return 2.4; },
    gunrun: v => { for (let i = 0; i < 22; i++) nz(v, { type: 'lowpass', f: 2600, f2: 500, q: 0.6, g: 0.55, dur: 0.06, delay: i * 0.038 }); tn(v, { type: 'sawtooth', f: 60, f2: 50, g: 0.18, dur: 0.85 }); return 1; },
    mineSet: v => { nz(v, { type: 'lowpass', f: 700, g: 0.3, dur: 0.15 }); tn(v, { type: 'square', f: 1600, g: 0.04, dur: 0.03, delay: 0.18 }); return 0.25; },
    mineClick: v => { tn(v, { type: 'square', f: 2600, g: 0.12, dur: 0.02 }); nz(v, { type: 'bandpass', f: 3200, q: 6, g: 0.3, dur: 0.03 }); return 0.1; },
    dart: v => { nz(v, { type: 'bandpass', f: 1800, f2: 3800, q: 1.4, g: 0.25, dur: 0.12 }); tn(v, { type: 'sine', f: 900, f2: 2200, g: 0.05, dur: 0.1 }); return 0.15; },
    tagged: v => { tn(v, { type: 'sine', f: 1800, g: 0.1, dur: 0.07 }); tn(v, { type: 'sine', f: 2400, g: 0.1, dur: 0.09, delay: 0.09 }); return 0.2; },
    trackPing: v => { tn(v, { type: 'sine', f: 2100, f2: 1900, g: 0.05, dur: 0.12 }); tn(v, { type: 'sine', f: 2100, f2: 1900, g: 0.03, dur: 0.12, delay: 0.2 }); return 0.35; },
    cheat: v => { [880, 1175, 1568].forEach((f, i) => tn(v, { type: 'square', f, g: 0.05, dur: 0.08, delay: i * 0.07 })); return 0.3; },
    // ---- v6.7.2 ----
    // 맞을 때 짧은 '큭' (블록 게임 피격음처럼 짧고 또렷하게): 몸에 맞는 툭 + 짧게 떨어지는 목소리
    grunt: v => { const f = rand(215, 255); nz(v, { type: 'lowpass', f: 700, f2: 250, q: 0.7, g: 0.55, dur: 0.05 }); vox(v, { f: f, f2: f * 0.74, g: 0.75, dur: rand(0.12, 0.15), fa: [700, 1250], fb: [520, 1000] }); return 0.18; },
    gruntBig: v => { const f = rand(195, 225); nz(v, { type: 'lowpass', f: 800, f2: 220, q: 0.7, g: 0.75, dur: 0.07 }); vox(v, { f: f * 1.05, f2: f * 0.62, g: 0.85, dur: 0.2, fa: [760, 1300], fb: [480, 950] }); return 0.24; },
    shockSiren: v => { for (let i = 0; i < 2; i++) { tn(v, { type: 'sawtooth', f: 380, f2: 820, g: 0.11, dur: 1.1, a: 0.25, delay: i * 1.25, fixed: true }); tn(v, { type: 'sine', f: 390, f2: 830, g: 0.12, dur: 1.1, a: 0.25, delay: i * 1.25, fixed: true }); } return 2.6; },
    quake: v => { tn(v, { f: 48, f2: 24, g: 1.3, dur: 1.2, a: 0.01 }); nz(v, { type: 'lowpass', f: 260, f2: 60, q: 0.4, g: 1.2, dur: 2.2, a: 0.02 }); nz(v, { type: 'lowpass', f: 900, f2: 200, g: 0.4, dur: 0.35 }); for (let i = 0; i < 6; i++) nz(v, { type: 'bandpass', f: rand(180, 420), q: 1.2, g: 0.25, dur: 0.18, delay: 0.25 + i * 0.22 }); return 2.4; },
    quakeSmall: v => { tn(v, { f: 55, f2: 30, g: 0.9, dur: 0.7, a: 0.01 }); nz(v, { type: 'lowpass', f: 300, f2: 80, q: 0.4, g: 0.8, dur: 1.1 }); return 1.2; },
    // 근접 무기: 휘두르는 소리와 맞히는 소리
    knifeSwing: v => { nz(v, { type: 'highpass', f: 3400, f2: 5200, g: 0.3, dur: 0.09 }); tn(v, { type: 'sine', f: 4200, f2: 2800, g: 0.04, dur: 0.08 }); return 0.12; },
    knifeHit: v => { nz(v, { type: 'bandpass', f: 1100, f2: 500, q: 1.6, g: 0.55, dur: 0.08 }); nz(v, { type: 'lowpass', f: 500, g: 0.35, dur: 0.06, delay: 0.02 }); return 0.12; },
    batSwing: v => { nz(v, { type: 'bandpass', f: 300, f2: 1100, q: 1.2, g: 0.4, dur: 0.24 }); return 0.26; },
    batHit: v => { tn(v, { type: 'triangle', f: 520, f2: 380, g: 0.45, dur: 0.18 }); nz(v, { type: 'bandpass', f: 1400, q: 2.5, g: 0.6, dur: 0.05 }); nz(v, { type: 'lowpass', f: 600, g: 0.5, dur: 0.12 }); return 0.22; },
    macheteSwing: v => { nz(v, { type: 'bandpass', f: 1800, f2: 3600, q: 3, g: 0.32, dur: 0.17 }); tn(v, { type: 'sine', f: 3100, f2: 3600, g: 0.035, dur: 0.15 }); return 0.2; },
    panSwing: v => { nz(v, { type: 'bandpass', f: 500, f2: 1300, q: 1.4, g: 0.32, dur: 0.2 }); tn(v, { type: 'triangle', f: 900, f2: 860, g: 0.03, dur: 0.15 }); return 0.22; },
    sledgeSwing: v => { nz(v, { type: 'bandpass', f: 180, f2: 700, q: 0.9, g: 0.5, dur: 0.4, a: 0.08 }); return 0.42; },
    sledgeHit: v => { tn(v, { f: 70, f2: 32, g: 1, dur: 0.35 }); nz(v, { type: 'lowpass', f: 700, f2: 150, g: 0.9, dur: 0.3 }); tn(v, { type: 'triangle', f: 1350, f2: 1250, g: 0.18, dur: 0.35, delay: 0.01 }); return 0.4; },
    // 물체가 부서지는 소리 (재질별)
    breakWood: v => { for (let i = 0; i < 5; i++) nz(v, { type: 'bandpass', f: rand(500, 1600), q: 2.5, g: 0.55, dur: 0.07, delay: i * 0.03 + rand(0, 0.02) }); nz(v, { type: 'lowpass', f: 600, f2: 200, g: 0.6, dur: 0.35 }); return 0.4; },
    breakMetal: v => { nz(v, { type: 'lowpass', f: 1800, f2: 300, g: 0.8, dur: 0.3 }); for (let i = 0; i < 3; i++) tn(v, { type: 'triangle', f: rand(900, 1900), f2: rand(600, 900), g: 0.22, dur: 0.4, delay: i * 0.05 }); nz(v, { type: 'highpass', f: 3500, g: 0.3, dur: 0.12 }); return 0.5; },
    breakStone: v => { nz(v, { type: 'lowpass', f: 1200, f2: 180, g: 0.9, dur: 0.45 }); for (let i = 0; i < 6; i++) nz(v, { type: 'bandpass', f: rand(1500, 3200), q: 3, g: 0.3, dur: 0.04, delay: 0.05 + i * 0.05 + rand(0, 0.03) }); return 0.55; },
    breakPlant: v => { tn(v, { type: 'triangle', f: 260, f2: 120, g: 0.35, dur: 0.2 }); nz(v, { type: 'bandpass', f: 900, q: 2, g: 0.6, dur: 0.06 }); nz(v, { type: 'highpass', f: 2600, g: 0.3, dur: 0.6, a: 0.05, delay: 0.05 }); return 0.7; },
    breakSoft: v => { nz(v, { type: 'lowpass', f: 900, f2: 250, g: 0.7, dur: 0.3 }); nz(v, { type: 'highpass', f: 2200, g: 0.22, dur: 0.4, a: 0.04 }); return 0.45; },
    target: v => { tn(v, { type: 'triangle', f: 1400, f2: 1200, g: 0.12, dur: 0.12 }); nz(v, { type: 'bandpass', f: 900, q: 2, g: 0.2, dur: 0.06 }); return 0.15; },
    // --- v6.8.0-a 신규 사운드 ---
    rpg: v => { nz(v, { type: 'lowpass', f: 1400, f2: 260, q: 0.5, g: 0.95, dur: 0.34 }); nz(v, { type: 'bandpass', f: 700, f2: 2200, q: 1.0, g: 0.5, dur: 0.45, a: 0.02 }); tn(v, { f: 120, f2: 48, g: 0.7, dur: 0.22 }); return 0.5; },
    railgun: v => { tn(v, { type: 'sawtooth', f: 2400, f2: 140, g: 0.45, dur: 0.24 }); nz(v, { type: 'highpass', f: 2200, g: 0.9, dur: 0.18 }); tn(v, { type: 'sine', f: 3400, f2: 1200, g: 0.18, dur: 0.32, delay: 0.02 }); return 0.38; },
    taser: v => { for (let i = 0; i < 4; i++) tn(v, { type: 'sawtooth', f: 900 + i * 240, f2: 520, g: 0.18, dur: 0.045, delay: i * 0.032 }); nz(v, { type: 'highpass', f: 3000, g: 0.25, dur: 0.16 }); return 0.22; },
    parry: v => { tn(v, { type: 'triangle', f: 2450, f2: 2200, g: 0.35, dur: 0.24 }); tn(v, { type: 'sine', f: 3750, f2: 3300, g: 0.18, dur: 0.22, delay: 0.01 }); nz(v, { type: 'highpass', f: 3200, g: 0.25, dur: 0.06 }); return 0.28; },
    molotov: v => { for (let i = 0; i < 4; i++) nz(v, { type: 'highpass', f: 3200 + i * 300, g: 0.3, dur: 0.04, delay: i * 0.025 }); nz(v, { type: 'bandpass', f: 650, f2: 320, q: 0.7, g: 0.55, dur: 0.55, a: 0.03, delay: 0.05 }); return 0.65; },
    c4Stick: v => { nz(v, { type: 'lowpass', f: 800, g: 0.35, dur: 0.06 }); tn(v, { type: 'square', f: 1450, g: 0.08, dur: 0.04, delay: 0.05 }); return 0.12; },
    c4Beep: v => { tn(v, { type: 'square', f: 1850, g: 0.11, dur: 0.045 }); tn(v, { type: 'square', f: 2200, g: 0.11, dur: 0.05, delay: 0.06 }); return 0.15; },
    grappleFire: v => { nz(v, { type: 'bandpass', f: 1600, f2: 3200, q: 1.5, g: 0.32, dur: 0.16 }); tn(v, { type: 'triangle', f: 620, f2: 1400, g: 0.14, dur: 0.12 }); return 0.2; },
    grappleHit: v => { tn(v, { type: 'triangle', f: 1100, f2: 880, g: 0.2, dur: 0.09 }); nz(v, { type: 'highpass', f: 2200, g: 0.25, dur: 0.04 }); return 0.12; },
    adrenaline: v => { tn(v, { type: 'sine', f: 90, f2: 52, g: 0.45, dur: 0.45 }); nz(v, { type: 'lowpass', f: 1200, f2: 340, q: 1.2, g: 0.3, dur: 0.4 }); tn(v, { type: 'sine', f: 96, f2: 58, g: 0.28, dur: 0.3, delay: 0.26 }); return 0.62; },
    hijack: v => { nz(v, { type: 'bandpass', f: 650, q: 1.1, g: 0.4, dur: 0.14 }); tn(v, { type: 'triangle', f: 220, f2: 90, g: 0.32, dur: 0.16 }); return 0.22; },
    droneDing: v => { tn(v, { type: 'sine', f: 1480, f2: 1980, g: 0.14, dur: 0.08 }); tn(v, { type: 'triangle', f: 2220, g: 0.08, dur: 0.06, delay: 0.04 }); return 0.12; },
    // --- v6.8.1-a 근접 무기 × 재질 타격음 ---
    fistWood:   v => { nz(v, { type: 'bandpass', f: 520, q: 1.4, g: 0.5, dur: 0.08 }); tn(v, { f: 145, f2: 75, g: 0.45, dur: 0.07 }); return 0.14; },
    fistMetal:  v => { tn(v, { type: 'triangle', f: 780, f2: 460, g: 0.26, dur: 0.12 }); nz(v, { type: 'bandpass', f: 1400, q: 2, g: 0.25, dur: 0.06 }); return 0.16; },
    fistStone:  v => { nz(v, { type: 'lowpass', f: 720, g: 0.62, dur: 0.08 }); tn(v, { f: 110, f2: 52, g: 0.52, dur: 0.08 }); return 0.14; },
    bladeWood:  v => { nz(v, { type: 'bandpass', f: 1400, q: 1.8, g: 0.42, dur: 0.07 }); tn(v, { type: 'triangle', f: 320, f2: 140, g: 0.28, dur: 0.08 }); return 0.14; },
    bladeMetal: v => { tn(v, { type: 'triangle', f: 2350, f2: 1900, g: 0.28, dur: 0.22 }); tn(v, { type: 'sine', f: 3400, f2: 2900, g: 0.14, dur: 0.18 }); nz(v, { type: 'highpass', f: 2800, g: 0.24, dur: 0.05 }); return 0.25; },
    bladeStone: v => { tn(v, { type: 'triangle', f: 1950, f2: 1300, g: 0.2, dur: 0.1 }); nz(v, { type: 'bandpass', f: 2400, q: 2.2, g: 0.35, dur: 0.08 }); return 0.15; },
    bluntWood:  v => { tn(v, { f: 190, f2: 75, g: 0.68, dur: 0.14 }); nz(v, { type: 'lowpass', f: 900, g: 0.65, dur: 0.12 }); return 0.2; },
    bluntMetal: v => { tn(v, { type: 'triangle', f: 520, f2: 380, g: 0.45, dur: 0.32 }); tn(v, { type: 'sine', f: 960, f2: 880, g: 0.24, dur: 0.28 }); nz(v, { type: 'lowpass', f: 1200, g: 0.5, dur: 0.1 }); return 0.36; },
    bluntStone: v => { tn(v, { f: 125, f2: 42, g: 0.78, dur: 0.15 }); nz(v, { type: 'lowpass', f: 780, g: 0.85, dur: 0.12 }); return 0.22; },
    panWall:    v => { tn(v, { type: 'triangle', f: 1120, f2: 1050, g: 0.48, dur: 0.52 }); tn(v, { type: 'sine', f: 1920, f2: 1850, g: 0.25, dur: 0.38 }); nz(v, { type: 'lowpass', f: 950, g: 0.45, dur: 0.06 }); return 0.58; },
  };

  const LOUD = new Set(['pistol', 'deagle', 'revolver', 'smg', 'ar', 'lmg', 'dmr', 'shotgun', 'autoShotgun', 'sniper', 'antimat', 'minigun', 'rpg', 'railgun', 'explosion', 'bomb', 'bigBoom']);
  // 총 다루는 소리(재장전·꺼내기·줍기·버리기)는 또렷하게 크게 (v6.6)
  const HANDLING = { bolt: 4, charge: 4, dualUp: 2.2, eqBolt: 2.2, eqFists: 2.2, eqHeavy: 2.2, eqLaunch: 2.2, eqPistol: 2.2, eqRifle: 2.2, eqSmg: 2.2, equip: 2.2, gunDrop: 2.2, gunPick: 2.2, magIn: 4, magOut: 4, pump: 4, reload: 4, reloadEnd: 4, shellOpen: 2.2 };
  // 다른 소리보다 너무 작게 들리던 것들 (v6.7.2)
  const LIFT = { pickup: 2, gear: 1.8, bandage: 2.2, drink: 2.2, healDone: 1.6, zone: 2, alarm: 2, ui: 1.6, hop: 1.6, hopLand: 1.6, beep: 1.8, dry: 2, hitmark: 1.6, kill: 1.4,
    lockwarn: 1.6, lockwarnHi: 1.6, ballisticWarn: 1.6, siren: 2, pin: 2, toss: 1.6, bounce: 1.8, mineSet: 1.8, mineClick: 1.4, cacheOpen: 1.5, wood: 1.9, metal: 2.2, stone: 1.9, splash: 1.7,
    fizzle: 1.5, decloak: 1.5, cloak: 1.4, gearOff: 1.8, clink: 1.8, gadgetPick: 1.8, scopeOn: 1.8, casMode: 1.8, casCall: 1.8, seekArm: 1.6, seekLock: 1.5, trackPing: 1.6, tagged: 1.6,
    drone: 1.6, deploy: 1.4, creak: 1.6, punch: 1.5, punchHit: 1.4, swoosh: 1.5, slash: 1.4, ping: 1.4, pillsRattle: 1.8, medkitOpen: 1.8, canOpen: 1.8, ammoBox: 1.7, crate: 1.5, glass: 1.8,
    target: 1.5, beepUp: 1.5, climb: 1.5, sprint: 1.6, ragdoll: 1.4, land: 1.4, hit: 1.6, hurt: 1.5 };
  function play(name, x, y, gain = 1, maxD = 1800) {
    const fn = LIB[name]; if (!fn) return;
    const v = voice(x, y, gain * (HANDLING[name] || 1) * (LIFT[name] || 1), maxD); if (!v) return;
    let dur = 0.5;
    try {
      dur = fn(v) || 0.5;
      // 총성·폭발: 멀리서는 낮게 울리는 메아리, 실내에서는 짧은 반향
      if (LOUD.has(name)) {
        const big = name === 'explosion' || name === 'bigBoom' || name === 'bomb' || name === 'antimat' || name === 'sniper';
        if (v.far > 0.22) { nz(v, { type: 'lowpass', f: big ? 380 : 650, q: 0.4, g: (big ? 0.5 : 0.3) * v.far, dur: big ? 1.6 : 0.7, a: 0.06, delay: 0.1 + v.far * 0.25 }); dur += big ? 1.8 : 0.9; }
        else if (listener.indoor && x == null) { nz(v, { type: 'bandpass', f: 1400, q: 0.6, g: 0.22, dur: 0.18, delay: 0.06 }); nz(v, { type: 'bandpass', f: 1000, q: 0.6, g: 0.12, dur: 0.2, delay: 0.13 }); dur += 0.4; }
      }
    } catch (e) { errors++; }
    release(v, dur);
  }

  // 섬광탄: 귀 울림 + 먹먹해진 소리가 서서히 돌아옴
  let tinUntil = 0, focusCur = 0;
  function tinnitus(dur) {
    if (!ready()) return;
    try {
      const t = ac.currentTime;
      tinUntil = Math.max(tinUntil, performance.now() + dur * 1000);
      muf.frequency.cancelScheduledValues(t); muf.frequency.setValueAtTime(380, t);
      muf.frequency.setTargetAtTime(20000, t + dur * 0.55, dur * 0.25);
      const v = voice(null, null, 1, 1); if (!v) return;
      tn(v, { type: 'sine', f: 3600, f2: 3400, g: 0.06, dur: dur * 0.95, a: 0.02 });
      release(v, dur);
    } catch (e) { errors++; }
  }
  function setFocus(k) {
    if (!ac || !muf) return;
    const n = clamp(k || 0, 0, 1);
    if (Math.abs(n - focusCur) < 0.02 || performance.now() < tinUntil) return;
    focusCur = n;
    try {
      const target = n > 0.01 ? lerp(20000, 1900, n) : 20000;
      muf.frequency.setTargetAtTime(target, ac.currentTime, 0.06);
    } catch (e) { /* 무시 */ }
  }
  // 연속 사운드 (비행기 / 엔진 / 바람)
  function makeLoop(kind) {
    const g = ac.createGain(); g.gain.value = 0;
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    const f = ac.createBiquadFilter(); f.type = 'lowpass';
    const srcs = [], osc = [];
    if (kind === 'wind' || kind === 'wash') {
      const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      if (kind === 'wind') { f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.7; } else f.frequency.value = 800;
      s.connect(f); s.start(); srcs.push(s);
    } else {
      const base = kind === 'plane' ? 52 : 60;
      for (let i = 0; i < 2; i++) {
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = base + i * 3;
        o.connect(f); o.start(); srcs.push(o); osc.push(o);
      }
      f.frequency.value = kind === 'plane' ? 380 : 700;
    }
    f.connect(g);
    if (p) { g.connect(p); p.connect(master); } else g.connect(master);
    return { g, p, f, srcs, osc };
  }
  function setLoop(id, on, opt = {}) {
    if (!ac || !master) return;
    if (!on || !ready()) {
      const L = loops[id];
      if (L) {
        delete loops[id];
        try { L.g.gain.setTargetAtTime(0, ac.currentTime, 0.08); } catch (e) { /* 무시 */ }
        setTimeout(() => { try { L.srcs.forEach(s => s.stop()); L.g.disconnect(); } catch (e) { /* 무시 */ } }, 700);
      }
      return;
    }
    let L = loops[id];
    if (!L) { L = makeLoop(opt.kind || 'engine'); loops[id] = L; }
    let g = opt.gain == null ? 0.2 : opt.gain, pan = 0;
    if (opt.x != null) {
      const d = Math.hypot(opt.x - listener.x, opt.y - listener.y);
      const md = opt.maxD || 2600;
      g *= Math.max(0, 1 - d / md);
      pan = clamp((opt.x - listener.x) / 900, -1, 1) * 0.7;
    }
    const t = ac.currentTime;
    L.g.gain.setTargetAtTime(g, t, 0.06);
    if (L.p) L.p.pan.setTargetAtTime(pan, t, 0.06);
    if (opt.freq) L.osc.forEach((o, i) => o.frequency.setTargetAtTime(opt.freq * (1 + i * 0.013), t, 0.05));
    if (opt.cut) L.f.frequency.setTargetAtTime(opt.cut, t, 0.05);
  }
  function stopLoops() { for (const id of Object.keys(loops)) setLoop(id, false); }

  return { init, play, tinnitus, setFocus, setListener, setLoop, stopLoops, applyVolume, setEnabled, get ready() { return ready(); }, get errors() { return errors; }, names: Object.keys(LIB) };
})();
