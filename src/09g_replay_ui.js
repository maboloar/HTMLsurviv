// ================= 인터랙티브 리플레이 UI · 오버레이 · 입력 · 전체 지도 =================
let rpScrubbing = false;
let rpDragStart = null;
let rpFullMapRect = null;
let rpClearArmed = false;
let rpClearTok = 0;
let rpNoteDismissed = false;

function rpEl(id) { return document.getElementById(id); }

function rpSetTip(el, t) {
  if (!el) return;
  el.dataset.tip = t || '';
  if (el.removeAttribute) el.removeAttribute('title');
}

function rpFmtDur(s) { return fmtTime(Math.max(0, s || 0)); }

function rpClearArm(on) {
  rpClearArmed = !!on;
  const tok = ++rpClearTok;
  const btn = rpEl('rpClearAllBtn'), warn = rpEl('rpClearWarn');
  if (btn) {
    btn.classList.toggle('armed', rpClearArmed);
    btn.textContent = rpClearArmed
      ? Lg('정말 모두 삭제 (한 번 더 클릭)', 'Confirm delete all (click again)')
      : Lg('리플레이 전체 삭제', 'Delete all replays');
    btn.dataset.tip = rpClearArmed
      ? Lg('한 번 더 클릭하면 영구 삭제됩니다', 'Click again to permanently delete all')
      : Lg('저장된 리플레이를 모두 삭제', 'Delete all saved replays');
  }
  if (warn) {
    warn.textContent = rpClearArmed
      ? Lg('저장된 모든 리플레이가 영구 삭제됩니다. 취소하려면 4초 기다리거나 뒤로 가세요.', 'All saved replays will be permanently deleted. Wait 4s or go back to cancel.')
      : '';
  }
  if (rpClearArmed) setTimeout(() => { if (rpClearTok === tok) rpClearArm(false); }, 4200);
}

async function rpClearAllClick() {
  if (!rpClearArmed) { rpClearArm(true); return; }
  rpClearArm(false);
  try {
    await RP_DB.clearAll();
    toast(Lg('모든 리플레이가 삭제되었습니다', 'All replays deleted'), '#ffcf5c');
  } catch (e) {
    toast(Lg('리플레이 삭제 실패', 'Could not delete replays'), '#ff6b6b');
  }
  await rpRefreshLibrary();
}

// ---------- UI 초기화 ----------
function rpInitUI() {
  const on = (id, fn) => { const el = rpEl(id); if (el) el.addEventListener('click', () => { blurActive(); fn(); }); };
  on('replayBtn', openReplayLibrary);
  on('rpLibBack', () => { rpClearArm(false); showScreen('replays', false); showScreen('menu', true); });
  on('rpClearAllBtn', rpClearAllClick);
  on('rpImportBtn', () => { const f = rpEl('rpFileInput'); if (f) { f.value = ''; f.click(); } });
  const fi = rpEl('rpFileInput');
  if (fi) fi.addEventListener('change', () => { if (fi.files && fi.files.length) importReplayFiles(fi.files); });
  on('rpStorageClose', () => { rpNoteDismissed = true; const n = rpEl('rpStorageNote'); if (n) n.hidden = true; });
  const rpScreen = rpEl('replays');
  if (rpScreen) {
    let dragN = 0;
    const setDrop = on => { const c = rpScreen.querySelector('.stcard'); if (c) c.classList.toggle('rpdrop', !!on); };
    rpScreen.addEventListener('dragenter', ev => { ev.preventDefault(); dragN++; setDrop(true); });
    rpScreen.addEventListener('dragover', ev => { ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy'; setDrop(true); });
    rpScreen.addEventListener('dragleave', () => { dragN = Math.max(0, dragN - 1); if (!dragN) setDrop(false); });
    rpScreen.addEventListener('drop', ev => {
      ev.preventDefault(); dragN = 0; setDrop(false);
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) importReplayFiles(ev.dataTransfer.files);
    });
  }

  on('resReplayBtn', () => { if (RP_MEM_LAST) startReplay(RP_MEM_LAST, { standalone: false, fromResult: true }); });
  on('resDeathClipBtn', () => {
    if (!RP_MEM_LAST) return;
    const pid = RP_MEM_LAST.meta && RP_MEM_LAST.meta.playerId;
    const ke = (RP_MEM_LAST.events || []).find(ev => ev[1] === 'k' && ev[3] === pid);
    const deathT = ke ? ke[0] : ((RP_MEM_LAST.meta && RP_MEM_LAST.meta.playerTime) || RP_MEM_LAST.dur || 0);
    startReplay(RP_MEM_LAST, { standalone: false, fromResult: true, startAt: Math.max(0, deathT - 15), killcam: true });
  });
  on('resExportReplayBtn', () => exportReplayHtml(RP_MEM_LAST));

  // 상단 바
  for (const m of ['follow', 'free', 'auto']) {
    on('rpCam_' + m, () => rpSetCamMode(m));
  }
  on('rpPrevTarget', () => rpFollowStep(-1));
  on('rpNextTarget', () => rpFollowStep(1));
  on('rpMeBtn', () => { if (RP.data) { rpFollowEntity(RP.data.meta.playerId); rpSeek(RP.t); } });
  on('rpViewBtn', () => {
    game.view3d = !game.view3d; Store.set('view3d', game.view3d);
    toast(game.view3d ? Lg('2.5D 시점', '2.5D view') : Lg('2D 탑다운 시점', '2D top-down'), '#9fe7ff');
    rpSyncUI();
  });
  on('rpXrayBtn', rpToggleXray);
  on('rpMapBtn', () => { game.fullmap = !game.fullmap; rpSyncUI(); });
  on('rpRosterBtn', rpToggleRoster);
  on('rpRosterClose', () => { RP.rosterOpen = false; rpSyncUI(); });
  on('rpHideBtn', rpToggleHideHud);
  on('rpUnhideBtn', () => { RP.hideHud = false; rpSyncUI(); });
  on('rpExportBtn', () => exportReplayHtml(RP.data));
  on('rpMenuBtn', () => rpToggleMenu(true));

  // 하단 타임라인 컨트롤
  on('rpPlayBtn', rpTogglePlay);
  on('rpBack10', () => rpSeek(RP.t - 10));
  on('rpFwd10', () => rpSeek(RP.t + 10));
  on('rpEvPrev', () => rpJumpEvent(-1));
  on('rpEvNext', () => rpJumpEvent(1));
  on('rpJumpKill', () => rpJumpToKind('mykill'));
  on('rpJumpDeath', () => rpJumpToKind('death'));
  on('rpJumpEnd', () => rpJumpToKind('end'));

  const spdBox = rpEl('rpSpeedSeg');
  if (spdBox) {
    spdBox.innerHTML = '';
    RP_SPEEDS.forEach((sp, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.sp = String(sp);
      b.textContent = sp + '×';
      b.dataset.tip = Lg(`재생 배속 ${sp}× (${i + 1} · -/= 조절)`, `Speed ${sp}× (${i + 1} · -/= step)`);
      b.addEventListener('click', () => { blurActive(); rpSetSpeed(sp); });
      spdBox.appendChild(b);
    });
  }

  // 타임라인 스크러버
  const track = rpEl('rpTrack');
  if (track) {
    const scrubAt = clientX => {
      const r = track.getBoundingClientRect();
      const k = clamp((clientX - r.left) / Math.max(1, r.width), 0, 1);
      return k * RP.dur;
    };
    track.addEventListener('mousedown', ev => {
      if (ev.button !== 0) return;
      rpScrubbing = true;
      rpSeek(scrubAt(ev.clientX));
    });
    window.addEventListener('mousemove', ev => {
      if (rpScrubbing) rpSeek(scrubAt(ev.clientX));
    });
    window.addEventListener('mouseup', () => { rpScrubbing = false; });
    track.addEventListener('mousemove', ev => {
      const tip = rpEl('rpTip'); if (!tip || !RP.active) return;
      const r = track.getBoundingClientRect();
      const k = clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1);
      const t = k * RP.dur;
      let near = null, nd = Math.max(1.8, RP.dur * 0.02);
      for (const m of RP.markers) {
        const d = Math.abs(m.t - t);
        if (d < nd) { nd = d; near = m; }
      }
      tip.textContent = rpFmtDur(t) + (near ? '  ·  ' + near.label : '');
      tip.style.left = (k * 100).toFixed(2) + '%';
      tip.classList.add('show');
    });
    track.addEventListener('mouseleave', () => { const tip = rpEl('rpTip'); if (tip) tip.classList.remove('show'); });
  }

  // 메뉴 모달
  on('rpResumeBtn', () => rpToggleMenu(false));
  on('rpRestartBtn', () => { rpToggleMenu(false); rpSeek(0); RP.paused = false; rpSyncUI(); });
  on('rpMenuExportBtn', () => exportReplayHtml(RP.data));
  on('rpBackResultBtn', () => rpExitTo('result'));
  on('rpOpenLibBtn', () => rpExitTo('library'));
  on('rpQuitMenuBtn', () => rpExitTo('menu'));
  on('rpLangKo', () => { setLang('ko'); rpSyncUI(); });
  on('rpLangEn', () => { setLang('en'); rpSyncUI(); });

  const rv = rpEl('rpVolRange');
  if (rv) {
    rv.addEventListener('input', () => { settings.volume = clamp(+rv.value / 100, 0, 1); if (settings.muted && settings.volume > 0) { settings.muted = false; Store.set('muted', false); } Sfx.applyVolume(); rpSyncMenuSettings(); });
    rv.addEventListener('change', () => { Store.set('volume', settings.volume); blurActive(); });
  }
  for (const mid of ['rpMuteBtn', 'rpMuteBtn2']) {
    on(mid, () => {
      if (settings.muted || settings.volume <= 0) { settings.muted = false; if (settings.volume <= 0) { settings.volume = 0.5; Store.set('volume', 0.5); } }
      else settings.muted = true;
      Store.set('muted', settings.muted); Sfx.applyVolume(); rpSyncMenuSettings();
    });
  }
  const rGfx = rpEl('rpGfxSeg');
  if (rGfx) {
    rGfx.innerHTML = '';
    for (const v of ['auto', 'low', 'medium', 'high']) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.v = v; b.textContent = gfxName(v);
      b.addEventListener('click', () => { setGfx(v); rpSyncMenuSettings(); });
      rGfx.appendChild(b);
    }
  }
  const v3 = rpEl('rpV3Chk');
  if (v3) v3.addEventListener('change', () => { game.view3d = v3.checked; Store.set('view3d', game.view3d); rpSyncUI(); blurActive(); });
  const xc = rpEl('rpXrayChk');
  if (xc) xc.addEventListener('change', () => { RP.xray = xc.checked; rpSyncUI(); blurActive(); });
}

// ---------- 보관함 ----------
async function openReplayLibrary() {
  blurActive();
  rpClearArm(false);
  showScreen('menu', false);
  showScreen('replays', true);
  await rpRefreshLibrary();
}

async function rpRefreshLibrary() {
  rpClearArm(false);
  const note = rpEl('rpStorageNote'), noteTxt = rpEl('rpStorageTxt');
  if (note && noteTxt) {
    note.hidden = !!rpNoteDismissed;
    noteTxt.textContent = Lg(
      `리플레이는 브라우저 로컬 저장소(IndexedDB)에 최대 ${RP_MAX_SAVED}경기까지 저장됩니다. 브라우저 캐시·쿠키·사이트 데이터를 삭제하거나 시크릿 창을 닫으면 사라질 수 있으니 중요한 경기는 HTML 파일로 내보내 보관하세요. (.html/.json 파일을 여기에 드래그 앤 드롭해도 추가됩니다)`,
      `Replays are stored in your browser (IndexedDB, up to ${RP_MAX_SAVED} matches). Clearing browser cache, cookies, or site data removes saved replays — export important matches to HTML. (You can also drag & drop .html/.json files here)`
    );
  }
  const box = rpEl('rpList'), clearBox = rpEl('rpClearBox');
  if (!box) return;
  box.innerHTML = `<div class="empty">${Lg('리플레이 목록을 불러오는 중…', 'Loading replays…')}</div>`;
  let items = [];
  try {
    if (RP_DB.supported()) items = await RP_DB.list();
  } catch (e) { items = []; }

  if (!items.length && RP_MEM_LAST) {
    const M = RP_MEM_LAST.meta;
    items = [{
      id: '__mem__', at: RP_MEM_LAST.at, dur: RP_MEM_LAST.dur, code: M.code, special: M.special,
      muts: M.muts, name: M.playerName, rank: M.playerRank, total: M.totalPlayers, kills: M.playerKills,
      dmg: M.playerDmg, winner: M.winnerName, bytes: 0, memOnly: true,
    }];
  }

  if (clearBox) clearBox.hidden = !items.length;

  if (!items.length) {
    box.innerHTML = `<div class="rpempty">${svgIcon('film')}<b>${Lg('저장된 리플레이가 없습니다', 'No saved replays yet')}</b><span>${Lg(`경기를 플레이하면 자동으로 최대 ${RP_MAX_SAVED}경기까지 보관되며, 내보낸 리플레이 .html 파일을 불러올 수도 있어요.`, `Finished matches are auto-saved here (up to ${RP_MAX_SAVED}). You can also import exported .html replay files.`)}</span></div>`;
    return;
  }

  box.innerHTML = '';
  const lang = settings.lang === 'en' ? 'en-US' : 'ko-KR';
  for (const it of items) {
    const row = document.createElement('div');
    row.className = 'rprow' + (it.rank === 1 ? ' win' : '');
    const rkCol = it.rank === 1 ? 'r1' : it.rank <= 5 ? 'r2' : it.rank <= 10 ? 'r3' : '';
    const dateStr = new Date(it.at).toLocaleString(lang, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const mutHtml = `<span class="chip terr">${svgIcon(it.special || 'normal')} ${terrainName(it.special || 'normal')}</span>`
      + (it.muts || []).map(mid => { const m = MUTATORS.find(q => q.id === mid); return m ? `<span class="chip">${svgIcon(m.id)} ${mutName(m)}</span>` : ''; }).join('');
    const szTxt = it.bytes ? ` · ${(it.bytes / 1024).toFixed(0)} KB` : '';

    row.innerHTML = `
      <div class="rprk"><i class="rk ${rkCol}">#${it.rank}</i><span>/${it.total}</span></div>
      <div class="rpinfo">
        <div class="rptop"><b>${it.name}</b> · <span>${it.kills} ${Lg('킬', 'kills')}</span> · <span>${rpFmtDur(it.dur)}</span> · <span class="code">${it.code || ''}</span></div>
        <div class="rpsub">${mutHtml} <small>${dateStr}${szTxt}</small></div>
      </div>
      <div class="rpacts"></div>`;

    const acts = row.lastElementChild;
    const mkBtn = (ic, tip, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls || 'iconbtn';
      rpSetTip(b, tip);
      b.innerHTML = svgIcon(ic);
      b.addEventListener('click', fn);
      acts.appendChild(b);
      return b;
    };
    const playB = mkBtn('play', Lg('리플레이 재생', 'Play replay'), 'btn primary sm rpplay', async () => {
      try {
        const data = it.memOnly ? RP_MEM_LAST : await RP_DB.load(it.id);
        if (data) startReplay(data, { standalone: false, fromResult: false });
      } catch (e) { toast(Lg('리플레이를 열 수 없습니다', 'Could not load replay'), '#ff6b6b'); }
    });
    playB.innerHTML = svgIcon('play') + ` <span>${Lg('재생', 'Play')}</span>`;
    mkBtn('download', Lg('HTML 파일로 내보내기', 'Export as HTML'), 'iconbtn', async () => {
      try {
        const data = it.memOnly ? RP_MEM_LAST : await RP_DB.load(it.id);
        if (data) await exportReplayHtml(data);
      } catch (e) { toast(Lg('내보내기 실패', 'Export failed'), '#ff6b6b'); }
    });
    mkBtn('trash', Lg('삭제', 'Delete'), 'iconbtn rpdel', async () => {
      try {
        await RP_DB.remove(it.id);
        toast(Lg('리플레이를 삭제했습니다', 'Replay deleted'), '#cfd6e2');
      } catch (e) { toast(Lg('삭제 실패', 'Delete failed'), '#ff6b6b'); }
      await rpRefreshLibrary();
    });
    box.appendChild(row);
  }
}

// ---------- 재생 중 HUD 동기화 ----------
function rpShowHud(on) {
  const h = rpEl('replayHud');
  if (h) h.classList.toggle('show', !!on);
  if (!on) {
    const m = rpEl('rpMenu'); if (m) m.classList.remove('show');
  }
}

function rpSyncUI() {
  if (!RP.active || !RP.data) return;
  const hudEl = rpEl('replayHud');
  if (hudEl) hudEl.classList.toggle('hud-hidden', !!RP.hideHud);
  const unhide = rpEl('rpUnhideBtn');
  if (unhide) unhide.hidden = !RP.hideHud;

  const M = RP.data.meta;
  const cd = rpEl('rpCode'); if (cd) cd.textContent = M.code || '';
  const mt = rpEl('rpMuts');
  if (mt) {
    mt.innerHTML = `<span class="rpic" title="${terrainName(M.special || 'normal')}">${svgIcon(M.special || 'normal')}</span>`
      + (M.muts || []).map(id => { const m = MUTATORS.find(q => q.id === id); return m ? `<span class="rpic mut" title="${mutName(m)}">${svgIcon(m.id)}</span>` : ''; }).join('');
  }
  for (const m of ['follow', 'free', 'auto']) {
    const b = rpEl('rpCam_' + m);
    if (b) b.classList.toggle('on', RP.camMode === m);
  }
  const tBox = rpEl('rpTargetBox');
  if (tBox) tBox.classList.toggle('dimmed', RP.camMode === 'free');
  const vt = rpViewerEntity();
  const tn = rpEl('rpTargetName');
  if (tn) {
    if (RP.camMode === 'free') tn.textContent = Lg('자유 카메라', 'Free Camera');
    else if (vt) tn.textContent = `${vt.name}${vt.id === M.playerId ? Lg(' (나)', ' (You)') : ''}${vt.alive ? '' : Lg(' [탈락]', ' [Out]')}`;
    else tn.textContent = '—';
  }
  const setOn = (id, v) => { const b = rpEl(id); if (b) b.classList.toggle('on', !!v); };
  setOn('rpViewBtn', game.view3d);
  setOn('rpXrayBtn', RP.xray);
  setOn('rpMapBtn', game.fullmap);
  setOn('rpRosterBtn', RP.rosterOpen);

  const rDrawer = rpEl('rpRoster');
  if (rDrawer) rDrawer.classList.toggle('show', !!RP.rosterOpen && !RP.hideHud);
  if (RP.rosterOpen) rpRenderRoster();

  const pb = rpEl('rpPlayBtn');
  if (pb) {
    pb.innerHTML = svgIcon(RP.paused ? 'play' : 'pause');
    rpSetTip(pb, RP.paused ? Lg('재생 (SPACE)', 'Play (SPACE)') : Lg('일시정지 (SPACE)', 'Pause (SPACE)'));
  }
  const spdBox = rpEl('rpSpeedSeg');
  if (spdBox) {
    for (let i = 0; i < spdBox.children.length; i++) {
      const b = spdBox.children[i], sp = +b.dataset.sp;
      b.classList.toggle('on', sp === RP.speed);
      rpSetTip(b, Lg(`재생 배속 ${sp}× (${i + 1} · -/= 조절)`, `Speed ${sp}× (${i + 1} · -/= step)`));
    }
  }
  const tips = [
    ['rpImportBtn', Lg('리플레이 파일 불러오기 (.html / .json)', 'Import replay file (.html / .json)')],
    ['rpMeBtn', Lg('내 시점으로 이동 (F)', 'Jump to me (F)')],
    ['rpCam_follow', Lg('추적 카메라 (C)', 'Follow camera (C)')],
    ['rpCam_free', Lg('자유 카메라 · WASD 이동 (C)', 'Free camera · WASD move (C)')],
    ['rpCam_auto', Lg('자동 디렉터 (C)', 'Auto director (C)')],
    ['rpUnhideBtn', Lg('HUD 다시 표시 (H)', 'Show HUD (H)')],
    ['rpJumpKill', Lg('내 킬 장면으로 이동', 'Jump to my kill')],
    ['rpJumpDeath', Lg('내 사망 직전으로 이동', 'Jump to my death')],
    ['rpJumpEnd', Lg('최후반 교전으로 이동', 'Jump to endgame')],
    ['rpMuteBtn', settings.muted ? Lg('음소거 해제', 'Unmute audio') : Lg('음소거', 'Mute audio')],
  ];
  for (const [id, t] of tips) rpSetTip(rpEl(id), t);

  const hasDeath = RP.markers.some(m => m.kind === 'death');
  const hasKill = RP.markers.some(m => m.kind === 'mykill');
  const jd = rpEl('rpJumpDeath'); if (jd) jd.hidden = !hasDeath;
  const jk = rpEl('rpJumpKill'); if (jk) jk.hidden = !hasKill;

  rpRenderMarkers();
  rpSyncTimeUI();
  rpSyncMenuSettings();
}

function rpSyncTimeUI() {
  if (!RP.active) return;
  const k = clamp(RP.t / Math.max(0.01, RP.dur), 0, 1);
  const fill = rpEl('rpFill'), handle = rpEl('rpHandle');
  if (fill) fill.style.width = (k * 100).toFixed(3) + '%';
  if (handle) handle.style.left = (k * 100).toFixed(3) + '%';
  const tm = rpEl('rpTime');
  if (tm) tm.textContent = `${rpFmtDur(RP.t)} / ${rpFmtDur(RP.dur)}`;
  const al = rpEl('rpAlive');
  if (al) al.textContent = `${countAlive()} / ${entities.length}`;
  // 순위 목록은 초당 최대 4번 (매 프레임 새로 만들면 누르는 사이 행이 바뀌어 클릭이 씹힘)
  if (RP.rosterOpen) { const now = performance.now(); if (!(now - (RP.rosterAt || 0) < 250)) { RP.rosterAt = now; rpRenderRoster(); } }
}

function rpRenderMarkers() {
  const box = rpEl('rpMarkers');
  if (!box || !RP.active) return;
  box.innerHTML = '';
  const dur = Math.max(0.1, RP.dur);
  for (const m of RP.markers) {
    if (m.kind === 'zone') continue;
    const mk = document.createElement('i');
    mk.className = 'rpmk ' + m.kind;
    mk.style.left = clamp((m.t / dur) * 100, 0, 100).toFixed(2) + '%';
    mk.title = `${rpFmtDur(m.t)} · ${m.label}`;
    box.appendChild(mk);
  }
}

function rpRenderRoster() {
  const box = rpEl('rpRosterList');
  if (!box || !RP.active) return;
  const pid = RP.data.meta.playerId;
  const list = entities.slice().sort((a, b) => (b.alive - a.alive) || (b.kills - a.kills) || ((b.id === pid) - (a.id === pid)) || (b.hp - a.hp));
  const sig = RP.followId + RP.camMode + '|' + list.map(e => { const g = curGun(e); return e.id + e.name + ':' + (e.alive ? 1 : 0) + ':' + e.kills + ':' + Math.round(e.hp) + ':' + (g ? gunName(g) : e.inv.melee); }).join(',') + Lg('', ' ');
  if (sig === RP.rosterSig && box.firstChild) return;   // 바뀐 게 없으면 그대로 둠
  RP.rosterSig = sig;
  box.innerHTML = '';
  for (const e of list) {
    const row = document.createElement('button');
    row.type = 'button';
    const isMe = e.id === pid, isF = e.id === RP.followId && RP.camMode !== 'free';
    row.className = 'rprow2' + (e.alive ? '' : ' dead') + (isMe ? ' me' : '') + (isF ? ' on' : '');
    const g = curGun(e);
    const wName = e.alive ? (g ? gunName(g) : MELEE[e.inv.melee].name) : Lg('탈락', 'Out');
    row.innerHTML = `<span class="rpd" style="background:${e.alive ? (isMe ? '#f2b632' : '#4fb36a') : '#4a515c'}"></span>
      <span class="rpn">${e.name}</span>
      <span class="rpw">${wName}</span>
      <span class="rpk">${e.kills}K</span>
      <span class="rphp"><i style="width:${e.alive ? clamp(e.hp, 0, 100) : 0}%"></i></span>`;
    row.addEventListener('click', () => { blurActive(); rpFollowEntity(e.id); });
    box.appendChild(row);
  }
}

function rpToggleMenu(force) {
  if (!RP.active) return;
  const on = force !== undefined ? force : !RP.menuOpen;
  RP.menuOpen = on;
  const m = rpEl('rpMenu');
  if (m) m.classList.toggle('show', on);
  if (on) {
    rpUpdateMenuSummary();
    rpSyncMenuSettings();
  } else blurActive();
}

function rpUpdateMenuSummary() {
  if (!RP.active || !RP.data) return;
  const M = RP.data.meta, box = rpEl('rpSummary');
  if (!box) return;
  const items = [
    [Lg('우승자', 'Winner'), M.winnerName || '—'],
    [Lg('내 순위', 'Rank'), `#${M.playerRank} / ${M.totalPlayers}`],
    [Lg('내 처치', 'Kills'), String(M.playerKills)],
    [Lg('가한 피해', 'Damage'), String(M.playerDmg)],
    [Lg('명중률', 'Accuracy'), M.playerAcc ? M.playerAcc + '%' : '—'],
    [Lg('생존 시간', 'Survived'), rpFmtDur(M.playerTime)],
  ];
  box.innerHTML = items.map(x => `<div><div class="n">${x[1]}</div><div class="l">${x[0]}</div></div>`).join('');
  const br = rpEl('rpBackResultBtn'), ol = rpEl('rpOpenLibBtn'), qm = rpEl('rpQuitMenuBtn');
  if (br) br.hidden = RP.standalone || !RP.fromResult;
  if (ol) ol.hidden = RP.standalone;
  if (qm) qm.hidden = RP.standalone;
}

function rpSyncMenuSettings() {
  const v = Math.round(settings.volume * 100);
  const rv = rpEl('rpVolRange'), rvv = rpEl('rpVolVal');
  if (rv) rv.value = v;
  if (rvv) rvv.textContent = v;
  const off = settings.muted || settings.volume <= 0;
  for (const id of ['rpMuteBtn', 'rpMuteBtn2']) {
    const b = rpEl(id);
    if (b) { b.innerHTML = svgIcon(off ? 'muted' : 'sound'); b.classList.toggle('off', off); }
  }
  const rGfx = rpEl('rpGfxSeg');
  if (rGfx) for (const b of rGfx.children) { b.classList.toggle('on', b.dataset.v === settings.gfx); b.textContent = gfxName(b.dataset.v); }
  const v3 = rpEl('rpV3Chk'); if (v3) v3.checked = !!game.view3d;
  const xc = rpEl('rpXrayChk'); if (xc) xc.checked = !!RP.xray;
  const ko = rpEl('rpLangKo'), en = rpEl('rpLangEn');
  if (ko) ko.classList.toggle('on', settings.lang !== 'en');
  if (en) en.classList.toggle('on', settings.lang === 'en');
}

function rpApplyIconSlots() {
  const map = [
    ['icReplayBtn', 'film'],
    ['icResReplay', 'film'],
    ['icResDeathClip', 'skull'],
    ['icResExportRp', 'download'],
    ['rpImportIc', 'upload'],
    ['rpPrevTarget', 'chevL', Lg('이전 참가자', 'Previous player')],
    ['rpNextTarget', 'chevR', Lg('다음 참가자', 'Next player')],
    ['rpCamIc_follow', 'camFollow'],
    ['rpCamIc_free', 'camFree'],
    ['rpCamIc_auto', 'camAuto'],
    ['rpViewBtn', 'cube', Lg('2D / 2.5D 전환 (V)', 'Toggle 2D / 2.5D (V)')],
    ['rpXrayBtn', 'layers', Lg('전술 오버레이 (X)', 'Tactical overlay (X)')],
    ['rpMapBtn', 'map', Lg('전체 지도 (M)', 'Full map (M)')],
    ['rpRosterBtn', 'list', Lg('참가자 목록 (L)', 'Player roster (L)')],
    ['rpHideBtn', 'eyeOff', Lg('HUD 숨김 (H)', 'Hide HUD (H)')],
    ['rpExportBtn', 'download', Lg('리플레이 HTML 내보내기', 'Export replay HTML')],
    ['rpMenuBtn', 'menu', Lg('리플레이 메뉴 (ESC)', 'Replay menu (ESC)')],
    ['rpEvPrev', 'skipPrev', Lg('이전 이벤트 ([)', 'Previous event ([)')],
    ['rpEvNext', 'skipNext', Lg('다음 이벤트 (])', 'Next event (])')],
    ['rpBack10', 'stepBack', Lg('10초 뒤로 (←)', '-10s (←)')],
    ['rpFwd10', 'stepFwd', Lg('10초 앞으로 (→)', '+10s (→)')],
  ];
  for (const [id, ic, tip] of map) {
    const el = rpEl(id);
    if (el) { el.innerHTML = svgIcon(ic); rpSetTip(el, tip); }
  }
  rpSetTip(rpEl('rpImportBtn'), Lg('리플레이 파일 불러오기 (.html / .json)', 'Import replay file (.html / .json)'));
  rpSetTip(rpEl('rpClearAllBtn'), Lg('저장된 리플레이를 모두 삭제', 'Delete all saved replays'));
  rpSetTip(rpEl('rpStorageClose'), Lg('이번 세션 동안 숨기기', 'Hide for this session'));
}

// ---------- 캔버스 입력 (자유 카메라 · 대상 클릭 · 휠 줌 · 단축키) ----------
function rpKeyDown(code, ev) {
  if (!RP.active) return false;
  if (code === 'Escape') {
    if (game.fullmap) { game.fullmap = false; rpSyncUI(); return true; }
    if (RP.rosterOpen && !RP.menuOpen) { RP.rosterOpen = false; rpSyncUI(); return true; }
    rpToggleMenu();
    return true;
  }
  if (RP.menuOpen) return true;
  switch (code) {
    case 'Space': rpTogglePlay(); return true;
    case 'ArrowLeft': case 'KeyJ': rpSeek(RP.t - (ev && ev.shiftKey ? 15 : 5)); return true;
    case 'ArrowRight': case 'KeyK': rpSeek(RP.t + (ev && ev.shiftKey ? 15 : 5)); return true;
    case 'Comma': RP.paused = true; rpSeek(RP.t - 0.1); return true;
    case 'Period': RP.paused = true; rpSeek(RP.t + 0.1); return true;
    case 'BracketLeft': rpJumpEvent(-1); return true;
    case 'BracketRight': rpJumpEvent(1); return true;
    case 'KeyC': {
      const order = ['follow', 'free', 'auto'];
      rpSetCamMode(order[(order.indexOf(RP.camMode) + 1) % order.length]);
      return true;
    }
    case 'KeyF': if (RP.data) rpFollowEntity(RP.data.meta.playerId); return true;
    case 'KeyV':
      game.view3d = !game.view3d; Store.set('view3d', game.view3d);
      toast(game.view3d ? Lg('2.5D 시점', '2.5D view') : Lg('2D 탑다운 시점', '2D top-down'), '#9fe7ff');
      rpSyncUI(); return true;
    case 'KeyM': game.fullmap = !game.fullmap; rpSyncUI(); return true;
    case 'KeyX': rpToggleXray(); return true;
    case 'KeyH': rpToggleHideHud(); return true;
    case 'KeyL': rpToggleRoster(); return true;
    case 'Digit1': rpSetSpeed(0.25); return true;
    case 'Digit2': rpSetSpeed(0.5); return true;
    case 'Digit3': rpSetSpeed(1); return true;
    case 'Digit4': rpSetSpeed(2); return true;
    case 'Digit5': rpSetSpeed(4); return true;
    case 'Digit6': rpSetSpeed(8); return true;
    case 'Minus': case 'NumpadSubtract': rpStepSpeed(-1); return true;
    case 'Equal': case 'NumpadAdd': rpStepSpeed(1); return true;
  }
  // WASD 자유 카메라 진입
  if (RP.camMode !== 'free' && (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD')) {
    rpSetCamMode('free');
    return true;
  }
  return false;
}

function rpPickEntityAtWorld(wx, wy, maxD) {
  let best = null, bd = maxD * maxD;
  for (const e of entities) {
    if (!e.alive || e.state === 'plane') continue;
    const d = dist2(e.x, e.y, wx, wy);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function rpFullMapClick(mx, my) {
  if (!rpFullMapRect) return false;
  const { x, y, S } = rpFullMapRect;
  if (mx < x || my < y || mx > x + S || my > y + S) { game.fullmap = false; rpSyncUI(); return true; }
  const wx = (mx - x) / S * WORLD, wy = (my - y) / S * WORLD;
  const pickE = rpPickEntityAtWorld(wx, wy, 280);
  if (pickE) {
    rpFollowEntity(pickE.id);
    toast(Lg(`${pickE.name} 추적`, `Following ${pickE.name}`), '#4cb3e0');
  } else {
    RP.camMode = 'free';
    RP.freeX = clamp(wx, 0, WORLD);
    RP.freeY = clamp(wy, 0, WORLD);
    cam.x = RP.freeX; cam.y = RP.freeY;
    game.fullmap = false;
    rpSyncUI();
  }
  return true;
}

function rpMouseDown(mx, my, btn) {
  if (!RP.active || RP.menuOpen) return false;
  if (game.fullmap && btn === 0) return rpFullMapClick(mx, my);
  if (btn === 0) {
    rpDragStart = { x: mx, y: my, cx: RP.camMode === 'free' ? RP.freeX : cam.x, cy: RP.camMode === 'free' ? RP.freeY : cam.y, moved: false };
    return true;
  }
  if (btn === 2) {
    rpFollowStep(1);
    return true;
  }
  return false;
}

function rpMouseMove(mx, my) {
  if (!RP.active || !rpDragStart) return;
  const dx = mx - rpDragStart.x, dy = my - rpDragStart.y;
  if (!rpDragStart.moved && Math.hypot(dx, dy) > 6) {
    rpDragStart.moved = true;
    if (RP.camMode !== 'free') {
      RP.camMode = 'free';
      RP.freeX = rpDragStart.cx;
      RP.freeY = rpDragStart.cy;
      rpSyncUI();
    }
  }
  if (rpDragStart.moved) {
    RP.freeX = clamp(rpDragStart.cx - dx / cam.scale, 0, WORLD);
    RP.freeY = clamp(rpDragStart.cy - dy / (cam.scale * Math.max(0.4, P3.cyk)), 0, WORLD);
  }
}

function rpMouseUp(mx, my, btn) {
  if (!RP.active) return;
  if (btn === 0 && rpDragStart) {
    if (!rpDragStart.moved) {
      const w = screenToWorld(mx, my, 16);
      const hit = rpPickEntityAtWorld(w.x, w.y, 85);
      if (hit) rpFollowEntity(hit.id);
    }
    rpDragStart = null;
  }
}

function rpWheel(deltaY) {
  if (!RP.active || RP.menuOpen || game.fullmap) return;
  const factor = deltaY > 0 ? 0.88 : 1.136;
  RP.zoomMul = clamp(RP.zoomMul * factor, 0.22, 2.2);
}

// ---------- 캔버스 전술 오버레이 & 인터랙티브 전체 지도 ----------
function drawReplayOverlay(vt) {
  if (!RP.active || !RP.data) return;
  const pid = RP.data.meta.playerId;

  // 추적 대상의 이동 궤적 (전술 오버레이 켜짐 또는 자유 카메라)
  if (RP.xray && vt) {
    const tr = RP.trailsMap.get(vt.id);
    if (tr && tr.length > 1) {
      ctx.save();
      ctx.setTransform(DPR * cam.scale, 0, 0, DPR * cam.scale * P3.cyk, DPR * (W / 2 - cam.sx * cam.scale), DPR * (H / 2 - cam.sy * cam.scale * P3.cyk));
      ctx.strokeStyle = 'rgba(76, 179, 224, 0.5)';
      ctx.lineWidth = 2.5 / cam.scale;
      ctx.setLineDash([10 / cam.scale, 8 / cam.scale]);
      ctx.beginPath();
      let started = false;
      for (const pt of tr) {
        if (pt[2] > RP.t) break;
        if (!started) { ctx.moveTo(pt[0], pt[1]); started = true; } else ctx.lineTo(pt[0], pt[1]);
      }
      if (vt.alive && vt.state === 'ground' && started) ctx.lineTo(vt.x, vt.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 전술 오버레이(X-Ray): 시야 내 모든 생존자의 이름·체력바·무기·조준선
  if (RP.xray) {
    for (const e of entities) {
      if (!e.alive || e.state === 'plane' || !inView(e.x, e.y, 120)) continue;
      const isMe = e.id === pid, isF = vt && e.id === vt.id;
      const z = viewHeight(e) + LEG_H + PR + 16;
      const sp = wts(e.x, e.y, z);

      // 조준선
      if (e.state === 'ground' && !e.vehicle) {
        const sp2 = wts(e.x + Math.cos(e.angle) * 180, e.y + Math.sin(e.angle) * 180, viewHeight(e) + LEG_H);
        const sp0 = wts(e.x, e.y, viewHeight(e) + LEG_H);
        ctx.strokeStyle = isMe ? 'rgba(242,182,50,0.45)' : isF ? 'rgba(76,179,224,0.45)' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(sp0.x, sp0.y); ctx.lineTo(sp2.x, sp2.y); ctx.stroke();
      }

      const col = isMe ? '#f2b632' : isF ? '#4cb3e0' : '#e6e9ee';
      const g = curGun(e);
      const wTxt = g ? gunName(g) : MELEE[e.inv.melee].name;
      txt(`${e.name}  [${wTxt}]`, sp.x, sp.y - 22, 11, col, 'center', 800, 3);
      const bw = 46, bh = 4;
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(sp.x - bw / 2, sp.y - 13, bw, bh);
      ctx.fillStyle = e.hp > 50 ? '#4fb36a' : e.hp > 25 ? '#f2b632' : '#e5484d';
      ctx.fillRect(sp.x - bw / 2, sp.y - 13, bw * clamp(e.hp / 100, 0, 1), bh);
    }
  }

  // 자유 카메라 줌 표시
  if ((RP.camMode === 'free' || Math.abs(RP.zoomMul - 1) > 0.05) && !RP.hideHud) {
    txt(`${RP.camMode === 'free' ? Lg('자유 시점', 'FREE CAM') + ' · ' : ''}${RP.zoomMul.toFixed(1)}×`, 14, H - 116, 11, 'rgba(255,255,255,0.65)', 'left', 800, 3);
  }
}

function drawReplayControlsHud() {
  if (!RP.active || RP.hideHud || RP.rosterOpen || game.fullmap || RP.menuOpen || W < 820) return;
  const x = 12, w = 236;
  const rows = [
    ['Space', Lg('재생 / 일시정지', 'Play / Pause')],
    ['← / →', Lg('±5초 (Shift ±15초)', '±5s (Shift ±15s)')],
    [', / .', Lg('프레임 앞/뒤', 'Step frame')],
    ['- / =', Lg('배속 내림 / 올림', 'Speed down / up')],
    ['1 ~ 6', Lg('배속 직접 선택 (0.25~8×)', 'Direct speed (0.25~8×)')],
    ['[ / ]', Lg('이전 / 다음 이벤트', 'Prev / Next event')],
    ['C / F', Lg('시점 전환 / 내 시점', 'Camera / Follow me')],
    ['WASD', Lg('자유 카메라 이동', 'Free cam pan')],
    ['V / X', Lg('2.5D / 전술 오버레이', '2.5D / Overlay')],
    ['M / L / H', Lg('지도 / 목록 / HUD', 'Map / Roster / HUD')],
  ];
  const h = 38 + rows.length * 21 + 8;
  let y = Math.max(96, Math.min(Math.round(clamp(H * 0.24, 134, 200)), H - 148 - h));
  panel(x, y, w, h, 10, 0.58);
  ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x, y + 10, 3, 16);
  txt(Lg('리플레이 조작', 'REPLAY CONTROLS'), x + 12, y + 18, 13, '#ffffff', 'left', 900);
  txt(`${RP.speed}×`, x + w - 10, y + 18, 11, '#ffcf5c', 'right', 900);
  y += 40;
  for (const [k, label] of rows) {
    ctx.font = `800 10.5px ${FONT}`;
    const kw = Math.max(22, ctx.measureText(k).width + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(ctx, x + 10, y - 8, kw, 16, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 10, y + 6, kw, 2);
    txt(k, x + 10 + kw / 2, y, 10.5, '#ffffff', 'center', 800);
    txt(label, x + 16 + kw, y, 11.5, '#c9d1dc', 'left', 700);
    y += 21;
  }
}

function drawReplayFullMap(vt) {
  ctx.fillStyle = 'rgba(5,8,12,0.82)'; ctx.fillRect(0, 0, W, H);
  const S = Math.min(W, H - 140) * 0.88, x = (W - S) / 2, y = 62 + (H - 140 - S) / 2, k = S / WORLD;
  rpFullMapRect = { x, y, S, k };
  const toS = (wx, wy) => [x + wx * k, y + wy * k];
  ctx.save(); rrect(ctx, x, y, S, S, 4); ctx.fillStyle = '#1d5c88'; ctx.fill(); ctx.clip();
  ctx.drawImage(world.mapCanvas, x, y, S, S);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) { const g = i * WORLD / 8 * k; ctx.beginPath(); ctx.moveTo(x + g, y); ctx.lineTo(x + g, y + S); ctx.moveTo(x, y + g); ctx.lineTo(x + S, y + g); ctx.stroke(); }
  for (const R of world.regions) { const [tx, ty] = toS(R.cx, R.cy); txt(R.name, tx, ty - 6, clamp(S / 44, 11, 16), '#ffffff', 'center', 900, 4); }
  const Z = zone, [zx, zy] = toS(Z.x, Z.y);
  ctx.beginPath(); ctx.rect(x, y, S, S); ctx.arc(zx, zy, Math.max(0, Z.r * k), 0, TAU, true); ctx.fillStyle = 'rgba(160,30,85,0.4)'; ctx.fill();
  ctx.strokeStyle = '#ff7aa8'; ctx.lineWidth = 2.5; circle(ctx, zx, zy, Math.max(0, Z.r * k)); ctx.stroke();
  if (Z.state !== 'done') { const [nx, ny] = toS(Z.nx, Z.ny); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); circle(ctx, nx, ny, Z.nr * k); ctx.stroke(); ctx.setLineDash([]); }
  if (redzone) { const [rx, ry] = toS(redzone.x, redzone.y); ctx.fillStyle = 'rgba(255,50,50,0.4)'; circle(ctx, rx, ry, redzone.r * k); ctx.fill(); }
  for (const v of vehicles) { if (v.dead) continue; const [vx, vy] = toS(v.x, v.y); ctx.fillStyle = '#d7dde5'; ctx.fillRect(vx - 2.5, vy - 2.5, 5, 5); }
  for (const d of drops) { if (d.opened) continue; const [dx, dy] = toS(d.x, d.y); drawDropMarker(dx, dy, 7); }
  drawEventMarkers(toS, k, 1.2);

  // 추적 대상 이동 경로
  const pid = RP.data.meta.playerId;
  if (vt) {
    const tr = RP.trailsMap.get(vt.id);
    if (tr && tr.length > 1) {
      ctx.strokeStyle = 'rgba(76, 179, 224, 0.7)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath();
      let started = false;
      for (const pt of tr) {
        if (pt[2] > RP.t) break;
        const [px, py] = toS(pt[0], pt[1]);
        if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }
  }

  // 모든 사망 지점 X 표시
  for (const m of RP.markers) {
    if (m.t > RP.t || (m.kind !== 'kill' && m.kind !== 'mykill' && m.kind !== 'death')) continue;
    const [kx, ky] = toS(m.x, m.y);
    ctx.strokeStyle = m.kind === 'death' ? '#e5484d' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = m.kind === 'death' ? 2 : 1.2;
    ctx.beginPath(); ctx.moveTo(kx - 3, ky - 3); ctx.lineTo(kx + 3, ky + 3); ctx.moveTo(kx + 3, ky - 3); ctx.lineTo(kx - 3, ky + 3); ctx.stroke();
  }

  // 모든 생존 참가자 방향 화살표 + 사격 펄스
  for (const e of entities) {
    if (!e.alive || e.state === 'plane') continue;
    const [ex, ey] = toS(e.x, e.y);
    const isMe = e.id === pid, isF = vt && e.id === vt.id;
    const fp = RP.firePulse.get(e.id);
    if (fp != null && RP.t - fp < 0.7) {
      ctx.strokeStyle = 'rgba(255,90,90,0.85)'; ctx.lineWidth = 2;
      circle(ctx, ex, ey, 8 + (RP.t - fp) * 14); ctx.stroke();
    }
    const col = isMe ? '#f2b632' : isF ? '#4cb3e0' : '#e6e9ee';
    drawArrow(ex, ey, e.angle, isMe || isF ? 7.5 : 5.5, col);
    if (isMe || isF || RP.xray) txt(e.name, ex, ey - 11, 10, col, 'center', 800, 3);
  }
  if (plane) {
    const [px, py] = toS(plane.x, plane.y);
    drawArrow(px, py, Math.atan2(plane.dy, plane.dx), 10, '#ffffff');
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; rrect(ctx, x, y, S, S, 4); ctx.stroke();
  txt(Lg('리플레이 전술 지도 — 참가자 클릭 시 시점 추적 · 빈 곳 클릭 시 자유 시점 이동 · M 닫기', 'Replay Tactical Map — Click a player to follow · Click empty ground for Free Cam · M to close'), W / 2, y + S + 16, 11.5, 'rgba(255,255,255,0.7)', 'center', 700);
}
