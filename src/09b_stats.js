// ================= 버전 / 업데이트 기록 / 상세 통계 =================
const VERSION = '7.0.1';
// 업데이트 탭: 큰 신규 기능만 (버그 수정·밸런스·성능은 적지 않음), 버전마다 이모지 하나
const CHANGELOG = [
  { v: '7.0.0', date: '2026-12-16', ko: '🎬 리플레이와 전술 장비', en: '🎬 Replays & tactical gear', items: [
    ['경기를 자동 기록하는 리플레이: 타임라인 이동, 0.25~8배속, 처치·사건으로 건너뛰기, 추적·자유·자동 카메라, 모든 참가자 시점', 'Every match is recorded: scrub the timeline, 0.25–8× speed, jump to kills and events, follow/free/auto camera, any player\'s view'],
    ['리플레이 보관함(최근 15경기)과 HTML 파일로 내보내기·불러오기, 결과 화면에서 사망 직전 15초 다시 보기', 'Replay library (last 15 matches), export/import as one HTML file, and a 15-second death replay on the results screen'],
    ['RMB를 누르고 있으면 투척물·회복 아이템 빠른 선택 휠 (잠깐 시간이 느려짐)', 'Hold RMB for a quick wheel of throwables and heals (time slows briefly)'],
    ['특수 장비는 모두 E: 그래플링 훅(E로 조준, LMB로 발사)과 아드레날린(2.5초 동안 시간이 느려짐, 스태미나 소모) 추가', 'All gadgets use E: new grappling hook (E to aim, LMB to fire) and adrenaline (2.5s slow-motion, drains stamina)'],
    ['화염병(연막을 덮으면 꺼짐)과 원격 점착 C4(최대 3개, B로 기폭)', 'Molotov (smoke puts it out) and sticky remote C4 (up to 3, detonate with B)'],
    ['차 안에서 권총·SMG로 창밖 사격, 느린 차는 옆에서 F로 빼앗기', 'Drive-by shooting with pistols and SMGs, and carjack slow vehicles from the side with F'],
    ['새 무기: RPG-7, 벽을 뚫는 레일건, 맞으면 잠깐 굳는 테이저건, 정면 총알을 쳐내는 카타나', 'New weapons: RPG-7, wall-piercing railgun, stunning taser, and a katana that parries bullets from the front'],
    ['새 뮤테이터: 시간 흐름(낮·노을·밤·새벽, 밤에는 야간투시경 등장)과 변화무쌍한 날씨(비·안개), 폭풍에는 낙뢰', 'New mutators: day-night cycle (night vision goggles appear at night) and dynamic weather (rain, fog); storms now bring lightning'],
    ['차량이 많이 망가지면 연기가 나고 조향이 떨리며 느려짐, 달리다 내리면 차가 관성으로 미끄러짐', 'Badly damaged vehicles smoke, shake and slow down; vehicles keep sliding after you bail out'],
    ['관전 0.25~8배속(-/= · 1~6 · SHIFT)과 상황에 맞춘 일시정지 조작 안내', 'Spectate at 0.25–8× (-/= · 1–6 · SHIFT) and context-aware controls in the pause menu'],
    ['훈련장: 연습 봇 3명이 늘 싸우고 되살아남, 차량 사격장 타임어택과 무기별 처치 시간 기록', 'Training: three sparring bots always fight and respawn, vehicle range time attack and per-weapon time-to-kill'],
    ['캐릭터와 2.5D 사물(통나무·드럼통·모래주머니·난간·창틀 등) 그래픽 개선', 'Better characters and 2.5D props (logs, barrels, sandbags, railings, window frames and more)'],
  ] },
  { v: '6.8.0', date: '2026-12-16', ko: '💣 끝판 차량 폭발과 현상금 보급', en: '💣 Endgame vehicle purge & bounty drops', items: [
    ['현상금 대상을 쓰러뜨리면 수송기가 그 자리로 특별 보급을 내려 줌 (10초 동안 처치한 사람만 엶)', 'Killing the bounty target calls a plane to drop special supplies on the spot (only the killer can open it for 10s)'],
    ['자기장 끝에서 두 번째 단계: 15초 예고 뒤 모든 차량·배 폭발 (타고 있던 사람은 튕겨 나옴)', 'Second-to-last zone phase: after a 15s warning every vehicle and boat explodes (riders are thrown clear)'],
    ['사일로·궤도 레이저 조작반을 부술 수 있음 — 부서지면 그 경기에서 못 씀', 'Silo and orbital laser consoles can be destroyed — once wrecked they are out for the match'],
    ['배와 스포츠카의 2.5D 모델을 새로 만듦', 'New 2.5D models for boats and the sports car'],
  ] },
  { v: '6.7.0', date: '2026-12-16', ko: '🌙 야간투시경', en: '🌙 Night vision', items: [
    ['야간전 전용 야간투시경: 헬멧 자리, 쓰면 초록 화면으로 밤에도 다 보임', 'Night-only night vision goggles: take the helmet slot and show everything in green'],
    ['야간전의 어둠이 천천히 더 짙어졌다가 돌아옴', 'Night matches slowly grow darker, then ease back'],
    ['래그돌이 높은 벽·건물에 부딪혀 튕김', 'Ragdolls bounce off tall walls and buildings'],
  ] },
  { v: '6.6.1', date: '2026-12-16', ko: '🎥 관전 배속', en: '🎥 Spectator speed', items: [
    ['주운 총은 빈 탄창: 탄을 주워 장전해야 함', 'Picked-up guns come empty: grab ammo and reload'],
    ['관전 0.5~3배속(SHIFT), LMB로 대상 선택, 나를 쓰러뜨린 사람부터', 'Spectate at 0.5–3× speed (SHIFT), pick players with LMB, starting with your killer'],
    ['사망 카메라: 날아가는 몸을 따라간 뒤 처치자에게', 'Death camera follows your ragdoll, then your killer'],
  ] },
  { v: '6.6.0', date: '2026-12-16', ko: '🫁 스태미나 단계', en: '🫁 Stamina tiers', items: [
    ['스태미나 3단계: 60%로 시작, 진통제·에너지 음료로 80% → 100%까지 늘어나고 부스트가 끝나면 한 단계 내려감, 체력 20 아래면 1단계로', 'Three stamina tiers: start at 60%, painkillers and energy drinks raise it to 80% then 100%, it drops a tier when the boost runs out, and falls back to tier 1 below 20 HP'],
    ['깊은 물에 들어간 차는 점점 망가지다가 터지지 않고 가라앉음', 'Cars in deep water wear down and sink instead of exploding'],
    ['2.5D에서 감시탑 위 SPACE로 원하는 쪽으로 뛰어내리기', 'Jump off watchtowers in any direction with SPACE in 2.5D'],
    ['경기 시작 때 지형·뮤테이터 안내 카드', 'Terrain and mutator card at match start'],
    ['훈련장 J로 새 캐릭터로 다시 시작, 메인 메뉴에서 게임을 HTML 파일로 저장', 'Training: J to respawn as a fresh character; save the game as an HTML file from the main menu'],
  ] },
  { v: '6.5.0', date: '2026-12-16', ko: '🛰️ 궤도 레이저 관제소', en: '🛰️ Orbital laser uplink', items: [
    ['군사기지 관제소에서 위성을 조종: 지도에서 구역을 고르고 확대 화면에서 LMB를 누르는 동안 레이저를 끌고 다님 (최대 8초)', 'Steer a satellite from the military command post: pick an area on the map, then hold LMB in the zoomed view to drag the laser (up to 8s)'],
    ['훈련장 확장: 모든 차량, 랠리 코스·점프 코스 기록, 따로 있는 지뢰 트랙, 차량 사격장, 30초 사격 도전, 궤도 레이저', 'Bigger training grounds: every vehicle, timed rally and jump courses, a separate mine track, a vehicle range, a 30-second shooting challenge and the orbital laser'],
    ['봇이 상대 사거리를 따져 엄폐·회복·반격·이탈을 고르고, 나를 노린 적이 약해지면 끝까지 쫓아감', 'Bots weigh enemy range to pick cover, healing, counterattack or retreat, and hunt down a weakened attacker'],
    ['드론·미사일 락온·레이저 화면과 경고를 새로 그림, 리볼버 새 모양', 'Redrawn drone, missile lock and laser screens and warnings; a new revolver look'],
  ] },
  { v: '6.4.6', date: '2026-12-15', ko: '🧠 더 똑똑한 봇', en: '🧠 Smarter bots', items: [
    ['봇이 본 적·들은 총성을 기억하고, 서로의 체력과 무기를 비교해 밀어붙일지 물러날지 정함', 'Bots remember enemies they saw and gunfire they heard, and compare health and weapons to decide whether to push or back off'],
    ['엄폐물 뒤에서 엿보며 쏘기, 측면 우회, 매복, 회복하는 적 기습, 숨은 적 옆 폭발물 쏘기', 'Peeking from cover, flanking, ambushes, punishing enemies who heal, and shooting explosives next to hidden enemies'],
    ['위급하면 차를 타고 달아나고, 걷는 적은 차로 들이받기도 함', 'Bots flee in a nearby car when losing, and sometimes run enemies over'],
  ] },
  { v: '6.4.0', date: '2026-12-14', ko: '🔫 쌍권총', en: '🔫 Dual pistols', items: [
    ['같은 권총 두 자루를 주우면 쌍권총: 한 칸에 탄창 2배, 좌우 번갈아 빠르게 사격', 'Pick up a second copy of a pistol to dual-wield it: one slot, double magazine, alternating fast shots'],
    ['미사일에 조준당하면 화면에 락온 경고와 경고음', 'A lock-on warning and alarm when a missile is aiming at you'],
    ['2.5D 시점의 입체 수송기·차량: 세워진 바퀴의 오토바이, 유리창 달린 객실, 버기 롤케이지, 덕트 팬 호버크래프트', 'Solid 2.5D transport plane and vehicles: an upright motorcycle, cabins with windows, a buggy roll cage, a ducted-fan hovercraft'],
    ['땅 종류별 발소리, 해변 파도·새·귀뚜라미 같은 주변 소리, 멀리서 울리는 총성', 'Footsteps per surface, ambient surf, birds and crickets, and distant gunfire echoes'],
  ] },
  { v: '6.3.0', date: '2026-12-14', ko: '🥔 감자 모드와 새 지형', en: '🥔 Potato Mode and new islands', items: [
    ['새 지형: 배로만 건너는 먼 두 섬(쌍둥이 섬), 다리로 이어진 군도', 'New terrain: two distant islands linked only by boat (Twin Isles), and an archipelago joined by bridges'],
    ['강이 호수에서 시작해 바다로 흐르고, 도로가 겹치지 않고 자연스럽게 이어짐', 'Rivers flow from lakes to the sea, and roads join up naturally without overlapping'],
    ['새 총 6종: FAMAS(3점사), 리볼버(도탄), UMP-SD(소음기), 사이가-12(연사 산탄), M82 대물 저격총, 장난감 총', 'Six new guns: FAMAS (3-round burst), Revolver (ricochet), UMP-SD (suppressed), Saiga-12 (auto shotgun), M82 anti-materiel rifle, Toy Gun'],
    ['총마다 다른 반동으로 쏠 때 뒤로 밀림', 'Guns push you back with their own recoil'],
    ['새 차량: 기관총 트럭, 미사일 차량(락온 추적), 장갑차', 'New vehicles: MG Truck, Missile Truck (lock-on homing), Armored Carrier'],
    ['감자 모드 뮤테이터: 처치하거나 감자를 부수면 총이 무작위로 바뀜', 'Potato Mode mutator: kills and smashed potatoes reroll your gun'],
  ] },
  { v: '6.1.0', date: '2026-12-14', ko: '🪟 창문과 점프', en: '🪟 Windows and jumps', items: [
    ['건물 창문: 총·폭발·근접 공격으로 깨면 점프로 넘나들 수 있음', 'Building windows: break them with shots, blasts or melee, then jump through'],
    ['큰 건물 안 점프 전용 구역: 2.5D에서만 보이는 낮은 난간 너머에 좋은 아이템', 'Jump-only lofts in large buildings: better loot behind low rails you can read in 2.5D'],
    ['충격파 개편: 한 번에 2~3겹, 맵 전체를 휩쓸고 가까울수록 강함, 5초 전 예고와 방향 표시', 'Shockwave rework: 2–3 rings per event sweep the whole map, stronger near the origin, 5 s warning with direction'],
    ['탄도 미사일 피해가 표적 체력의 90%(실내 70%), 주변 사람도 같은 피해', 'Ballistic missiles deal 90% of the target\'s health (70% indoors) to everyone in the blast'],
    ['강과 바다가 하구로 자연스럽게 이어짐, 깊은 바다에 들어가면 익사·차량 침몰', 'Rivers flow into the sea through estuaries; deep sea drowns players and sinks vehicles'],
    ['G를 길게 누르면 쿠킹, 결과 화면 스탯, 난이도별 아이템 양과 커스텀 아이템 설정', 'Hold G to cook, result screen stats, loot that follows difficulty and a custom loot setting'],
  ] },
  { v: '6.0.0', date: '2026-12-14', ko: '🌊 바다와 섬', en: '🌊 Seas and islands', items: [
    ['바다로 둘러싸인 자유로운 섬: 시드마다 섬 모양·작은 섬·지역 배치·도로가 크게 달라짐', 'Free-form islands surrounded by sea: every seed reshapes the coastline, islets, regions and roads'],
    ['자연스러운 해안선과 해변, 굽은 도로와 비포장길, 등대', 'Natural coastlines and beaches, curving roads and dirt tracks, lighthouses'],
    ['배 4종: 제트스키·고속정·미니건 보트(운전하며 사격, 과열)·호버크래프트(땅과 물 모두), 물결 자국', 'Four boats: jet ski, speedboat, minigun boat (drive and shoot, overheats) and hovercraft (land and water), with wakes'],
    ['깊은 바다에서는 느리게 헤엄치고 사격 불가', 'Deep water: slow swimming and no shooting'],
    ['래그돌: 쓰러질 때 맞은 방향과 세기대로 몸이 날아감', 'Ragdolls: bodies fly according to the final hit'],
    ['건물마다 수색 지점(냉장고·금고·무기 거치대…)과 테마 전리품, 벙커 금고실은 경보가 울림', 'Searchable spots in every building (fridges, safes, weapon racks…) with themed loot; bunker vaults trigger an alarm'],
    ['외딴 곳·작은 섬일수록 좋은 보상', 'Remote spots and islets hold better loot'],
  ] },
  { v: '5.8.0', date: '2026-12-14', ko: '🚀 미사일 사일로', en: '🚀 Missile silos', items: [
    ['미사일 사일로: 미사일 탄약 2발로 맵 어디든 탄도 미사일 발사', 'Missile silos: spend 2 missile rounds to strike anyone on the map'],
    ['부서지는 가로등·폐차·쓰레기통·가전제품, 폭발물은 연기→불꽃→폭발', 'Breakable street lamps, wrecks, dumpsters and appliances; explosives smoke, catch fire, then blow'],
    ['무거운 차량은 가로등·선인장을 부수고 지나감', 'Heavy vehicles plow through lamps and cacti'],
    ['차량 침수: 깊은 물에서 내구도 감소, 물기·물 자국', 'Vehicle flooding: deep water damages vehicles, leaves them wet with water tracks'],
    ['수송기 그래픽 개선', 'Redrawn transport plane'],
  ] },
  { v: '5.7.1', date: '2026-12-14', ko: '📊 통계 화면 개편', en: '📊 Stats page overhaul', items: [
    ['등급, 최근 경기 추세 그래프, 순위 분포, 무기·사망 원인 도넛, 개인 최고 기록, 활동 통계', 'Rank tier, trend chart, placement spread, weapon & death donuts, personal bests, activity'],
  ] },
  { v: '5.7.0', date: '2026-12-14', ko: '⛽ 차량 연료 · 계기판', en: '⛽ Vehicle fuel · dashboards', items: [
    ['차량 연료 — 바닥나면 멈춤, 주유소 주유기 옆에서 충전, 연료가 많을수록 큰 폭발', 'Vehicle fuel — run dry and you stop; refuel at gas pumps; fuller tanks blow up bigger'],
    ['차량 계기판 (속도계·내구도·연료)', 'Vehicle dashboard (speedometer, durability, fuel)'],
    ['낙하 고도·속도 계기판', 'Skydive altitude & speed instruments'],
  ] },
  { v: '5.6.0', date: '2026-12-14', ko: '💥 충격파 · 지뢰밭 · 새 근접 무기', en: '💥 Shockwaves · Minefields · new melee', items: [
    ['충격파 뮤테이터 — 땅을 타고 퍼지는 고리를 점프로 넘기', 'Shockwave mutator — jump over rings rolling across the ground'],
    ['지뢰밭 뮤테이터 — 길목마다 빽빽한 지뢰밭, CAS 기총 소사로 길 내기', 'Minefield mutator — dense minefields on the way; clear a lane with a CAS gun run'],
    ['근접 무기 4종 추가: 단검·야구방망이·마체테·오함마', 'New melee: knife, bat, machete, sledgehammer'],
    ['자동 조준기 (희귀) · 영혼 교환기가 잠근 적을 쫓아감', 'Auto-Aim gadget (rare) · Soul Swapper now homes in on a locked target'],
    ['투척물이 낮은 엄폐물을 넘어감', 'Throwables arc over low cover'],
    ['미니 순위표 · 그래픽 단계 설정 (자동/낮음/보통/높음)', 'Mini leaderboard · graphics levels (auto/low/medium/high)'],
  ] },
  { v: '5.5.0', date: '2026-12-14', ko: '🦘 점프 · 새 UI', en: '🦘 Jumping · new UI', items: [
    ['2.5D 시점에서 SPACE로 점프 — 낮은 장애물을 넘고 지뢰·폭발을 피함', 'SPACE to jump in the 2.5D view — hop low cover, dodge mines and blasts'],
    ['메뉴와 HUD 디자인 전면 개편', 'Menus and HUD redesigned'],
    ['상황에 맞춘 사망 메시지', 'Death messages that tell what happened'],
    ['관전 중 RMB로 대상 선택', 'RMB to pick who to spectate'],
    ['다른 차량이 지나갈 때 엔진음 (도플러)', 'Passing vehicles sound off with Doppler'],
  ] },
  { v: '5.4.0', date: '2026-12-14', ko: '🏆 순위표 · 착지 보호막 · 광속전', en: '🏆 Leaderboard · landing shield · Rush Hour', items: [
    ['Tab을 누르고 있는 동안 순위표 (게임은 멈추지 않음)', 'Hold Tab for the leaderboard (the game keeps running)'],
    ['착지 후 2.5초 보호막 — 먼저 공격하면 사라짐, 봇은 그동안 파밍에 집중', '2.5 s landing shield — attacking ends it; bots use it to loot'],
    ['비행기 안에서 SHIFT로 시간 빨리 감기', 'Hold SHIFT on the plane to fast-forward time'],
    ['새 뮤테이터 "광속전": 모두 1.3배 빠르게', 'New mutator "Rush Hour": everyone moves 1.3× faster'],
  ] },
  { v: '5.3.0', date: '2026-12-14', ko: '🚀 바로 시작 · 치트 관전과 빙의', en: '🚀 Quick start · cheat spectate & possess', items: [
    ['메인 화면에서 클래식·뮤테이션 바로 시작', 'Start Classic or Mutation straight from the main menu'],
    ['건물 안에 들어가면 화면 확대', 'Zoom in when you enter a building'],
    ['치트: 클릭한 곳에 소환·순간이동·공습, 관전, 관전 대상 빙의', 'Cheats: spawn/teleport/strike where you click, spectate, possess'],
  ] },
  { v: '5.2.0', date: '2026-12-13', ko: '🚪 문 앞 내부 보기 · 미사일 격추', en: '🚪 Peek through doors · shoot down missiles', items: [
    ['문 앞에 서면 건물 안이 보임', 'Stand at a door to see inside'],
    ['추적 미사일을 여러 발 맞혀 공중에서 격추', 'Shoot homing missiles down with a few hits'],
  ] },
  { v: '5.1.0', date: '2026-12-13', ko: '🎚️ 메뉴·설정 정리', en: '🎚️ Menus & settings', items: [
    ['모드 선택 화면 개편 (난이도·인원)', 'Reworked mode screen (difficulty, players)'],
    ['탄약 막대가 최대 소지량 기준으로 채워짐', 'Ammo bars fill against your carry limit'],
  ] },
  { v: '5.0.0', date: '2026-12-13', ko: '💣 달리기 · 새 투척물 · 지뢰 · 훈련장', en: '💣 Sprint · new throwables · mines · training', items: [
    ['SHIFT 달리기·급강하·차량 부스터 (스태미나)', 'SHIFT to sprint, dive and boost (stamina)'],
    ['섬광탄 · 집속탄 · 추적탄 · CAS 신호탄 (기총 소사·융단 폭격·정밀 폭격)', 'Flashbang, cluster, seeker and CAS flare (gun run, carpet, precision)'],
    ['대인·대전차 지뢰, 위치추적기', 'AP and AT mines, tracker darts'],
    ['훈련장 모드와 숨은 개발자(치트) 모드', 'Training mode and a hidden developer (cheat) mode'],
  ] },
  { v: '4.1.0', date: '2026-12-13', ko: '🧭 모드 선택 · 아이템 조작', en: '🧭 Modes · item handling', items: [
    ['클래식 · 뮤테이션 · 커스텀 · 오늘의 맵', 'Classic, Mutation, Custom and Daily modes'],
    ['아이템 클릭·RMB 버리기·설명, 수류탄 궤적 미리보기', 'Click/RMB items, tooltips, grenade path preview'],
    ['야간 하이빔, 고도계', 'Night high beams, altimeter'],
  ] },
  { v: '3.2.0', date: '2026-12-13', ko: '🎲 생성형 섬 · 뮤테이터', en: '🎲 Procedural islands · mutators', items: [
    ['맵 코드로 같은 섬 공유, 특수 지형(쌍둥이 섬·호수·화산)', 'Share islands by map code, special terrain (twin isles, lake, volcano)'],
    ['뮤테이터, 영어 지원, 관전', 'Mutators, English, spectating'],
  ] },
  { v: '3.0.0', date: '2026-12-13', ko: '🗺️ 9km 섬 · 2.5D 시점', en: '🗺️ 9 km island · 2.5D view', items: [
    ['9km 섬과 도로망, 2D ↔ 2.5D 시점', '9 km island with roads, 2D ↔ 2.5D view'],
    ['감시탑·점프대·정찰 드론·영혼 교환기·광학 위장', 'Towers, jump pads, recon drone, soul swapper, optical camo'],
    ['유성우·궤도 레이저·보급 기구·현상금 이벤트', 'Meteor, orbital laser, supply balloon and bounty events'],
  ] },
  { v: '2.0.0', date: '2026-12-13', ko: '🔧 전면 리메이크', en: '🔧 Full remake', items: [
    ['그래픽·사운드·봇 AI 전면 개편', 'New graphics, sound and bot AI'],
  ] },
  { v: '1.0.0', date: '2026-12-13', ko: '🚗 차량 · 수류탄 · 공습', en: '🚗 Vehicles · grenades · air strikes', items: [
    ['차량, 수류탄, 공습 추가', 'Vehicles, grenades and air strikes'],
  ] },
];

function renderChangelog() {
  return CHANGELOG.map((c, i) => `<div class="cl${i ? '' : ' new'}"><div class="clh"><b>v${c.v}</b><span>${Lg(c.ko, c.en)}</span><i>${c.date}</i></div><ul>${c.items.map(it => `<li>${Lg(it[0], it[1])}</li>`).join('')}</ul></div>`).join('');
}

// ---------- 통계 ----------
function emptyStats() {
  return { v: 1, games: 0, finished: 0, wins: 0, top5: 0, top10: 0, kills: 0, deaths: 0, dmg: 0, shots: 0, hits: 0, time: 0,
    bestKills: 0, bestDmg: 0, bestTime: 0, bestRank: 0, rankSum: 0, pctSum: 0, killCls: {}, deathCause: {}, terrain: {}, muts: {}, recent: [], since: Date.now(),
    walk: 0, drive: 0, heals: 0, throws: 0, longKill: 0, gunKills: {}, place: {}, bestStreak: 0, fastKill: 0 };
}
let STATS = (() => {
  const s = Store.get('stats', null);
  if (s && s.v === 1) { const o = Object.assign(emptyStats(), s); if (!Object.keys(o.place).length) for (const m of o.recent) { const b = placeBucket(m.r); o.place[b] = (o.place[b] || 0) + 1; } return o; }
  const n = emptyStats();
  n.games = records.games; n.wins = records.wins; n.bestKills = records.bestKills; // 이전 기록 이전
  return n;
})();
function saveStats() { Store.set('stats', STATS); }
const KILL_CLS = () => ({ ar: Lg('돌격소총', 'Rifles'), smg: Lg('기관단총', 'SMGs'), shotgun: Lg('산탄총', 'Shotguns'), sniper: Lg('저격총', 'Snipers'), dmr: 'DMR', lmg: Lg('기관총', 'LMGs'), pistol: Lg('권총', 'Pistols'), launcher: Lg('미사일', 'Missiles'), melee: Lg('근접', 'Melee'), boom: Lg('폭발물', 'Explosives'), car: Lg('차량', 'Vehicles'), other: Lg('기타', 'Other') });
const DEATH_CAUSE = () => ({ gun: Lg('총격', 'Gunfire'), boom: Lg('폭발', 'Explosions'), gas: Lg('자기장', 'Zone'), car: Lg('차량', 'Vehicles'), melee: Lg('근접', 'Melee'), event: Lg('이벤트·환경', 'Events & hazards') });
function weaponClass(label) {
  for (const k in GUNS) if (GUNS[k].name === label || label.startsWith(GUNS[k].name + ' (')) return GUNS[k].cls;
  for (const k in MELEE) if (MELEE[k].name === label) return 'melee';
  for (const k in VEHICLES) if (VEHICLES[k].name === label) return 'car';
  if (label === THROWS.frag.name || /폭발|폭격|소사|수류탄|집속탄|추적탄|지뢰|Explosion|Barrel|통|Blast|Grenade|Bomb|Mine|CAS/.test(label)) return 'boom';
  return 'other';
}
function onStatsKill(label) { const c = weaponClass(label || ''); game.killCls = game.killCls || {}; game.killCls[c] = (game.killCls[c] || 0) + 1; }
function recordMatch() {
  if (game.demo || !player || game.statsSaved) return;
  game.statsSaved = true;
  const S = STATS, win = player.alive && game.winner === player, rank = win ? 1 : (player.rank || countAlive() + 1), n = entities.length;
  const t = game.deathInfo && !win ? game.deathInfo.time : game.time;
  S.finished++; if (win) S.wins++; if (rank <= 5) S.top5++; if (rank <= 10) S.top10++;
  S.kills += player.kills; S.dmg += Math.round(player.dmg); S.shots += game.shotsFired; S.hits += game.shotsHit; S.time += t;
  if (!win) {
    S.deaths++;
    const di = game.deathInfo, lbl = di ? di.label : '';
    const c = di && (di.label === Lg('자기장', 'The zone') || di.label === '독가스' || di.label === 'Gas') ? 'gas' : di && di.killer ? ({ melee: 'melee', boom: 'boom', car: 'car' })[weaponClass(lbl)] || 'gun' : 'event';
    S.deathCause[c] = (S.deathCause[c] || 0) + 1;
  }
  S.bestKills = Math.max(S.bestKills, player.kills); S.bestDmg = Math.max(S.bestDmg, Math.round(player.dmg)); S.bestTime = Math.max(S.bestTime, Math.round(t));
  S.bestRank = S.bestRank ? Math.min(S.bestRank, rank) : rank; S.rankSum += rank; S.pctSum += 1 - (rank - 1) / Math.max(1, n - 1);
  for (const k in game.killCls || {}) S.killCls[k] = (S.killCls[k] || 0) + game.killCls[k];
  const M = game.match || { special: 'normal', muts: [] };
  const tr = S.terrain[M.special] || (S.terrain[M.special] = { g: 0, w: 0, k: 0 }); tr.g++; if (win) tr.w++; tr.k += player.kills;
  for (const id of M.muts) { const m = S.muts[id] || (S.muts[id] = { g: 0, w: 0 }); m.g++; if (win) m.w++; }
  const st = game.st || {};
  S.walk += Math.round(st.walk || 0); S.drive += Math.round(st.drive || 0); S.heals += st.heals || 0; S.throws += st.throws || 0;
  S.longKill = Math.max(S.longKill, st.longKill || 0); S.bestStreak = Math.max(S.bestStreak, st.bestStreak || 0);
  if (st.firstKillT) S.fastKill = S.fastKill ? Math.min(S.fastKill, Math.round(st.firstKillT)) : Math.round(st.firstKillT);
  for (const k in st.guns || {}) S.gunKills[k] = (S.gunKills[k] || 0) + st.guns[k];
  const pb = placeBucket(rank); S.place[pb] = (S.place[pb] || 0) + 1;
  S.recent.unshift({ r: rank, n, k: player.kills, d: Math.round(player.dmg), t: Math.round(t), w: win ? 1 : 0, c: M.code || '', at: Date.now(), sp: M.special, m: M.muts.length });
  if (S.recent.length > 20) S.recent.length = 20;
  saveStats();
}
function fmtLong(s) { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}${Lg('시간', 'h')} ${m}${Lg('분', 'm')}` : `${m}${Lg('분', 'm')} ${s % 60}${Lg('초', 's')}`; }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
// ---------- 통계 화면 (v5.7.1 개편: 등급 · 추세 그래프 · 도넛 · 분포 · 활동) ----------
const PLACE_KEYS = ['1', '2-5', '6-10', '11-20', '21+'];
function placeBucket(r) { return r === 1 ? '1' : r <= 5 ? '2-5' : r <= 10 ? '6-10' : r <= 20 ? '11-20' : '21+'; }
const ST_COL = ['#ffcf5c', '#ff8a5c', '#ff5d7a', '#c27dff', '#4cc9f0', '#7ee07e', '#9fb2c8', '#e6c88a', '#6f7886', '#5d6676'];
function bars(obj, names, color) {
  const ent = Object.entries(obj).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
  if (!ent.length) return `<div class="empty">${Lg('아직 기록이 없어요', 'No data yet')}</div>`;
  const max = ent[0][1], tot = ent.reduce((a, e) => a + e[1], 0);
  return ent.map(([k, v]) => `<div class="bar"><span>${names[k] || k}</span><div><i style="width:${Math.max(3, v / max * 100)}%;background:${color}"></i></div><b>${v}<small> ${pct(v, tot)}%</small></b></div>`).join('');
}
function ring(p, label, color, big) {
  const r = big ? 46 : 34, sw = big ? 10 : 8, vb = r * 2 + sw + 2, c = 2 * Math.PI * r, m = vb / 2;
  return `<div class="ring${big ? ' big' : ''}"><svg viewBox="0 0 ${vb} ${vb}"><circle cx="${m}" cy="${m}" r="${r}" stroke="rgba(255,255,255,.08)" stroke-width="${sw}" fill="none"/><circle cx="${m}" cy="${m}" r="${r}" stroke="${color}" stroke-width="${sw}" fill="none" stroke-dasharray="${c * p / 100} ${c}" transform="rotate(-90 ${m} ${m})"/><text x="${m}" y="${m + 5}" text-anchor="middle">${p}%</text></svg><span>${label}</span></div>`;
}
// 도넛: 항목별 비율 + 범례
function donut(obj, names) {
  const ent = Object.entries(obj).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
  if (!ent.length) return `<div class="empty">${Lg('아직 기록이 없어요', 'No data yet')}</div>`;
  const tot = ent.reduce((a, e) => a + e[1], 0), r = 38, c = 2 * Math.PI * r;
  let off = 0, arcs = '';
  ent.forEach(([, v], i) => { const L = c * v / tot; arcs += `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${ST_COL[i % ST_COL.length]}" stroke-width="16" stroke-dasharray="${Math.max(0, L - 1.5)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`; off += L; });
  const leg = ent.map(([k, v], i) => `<div><i style="background:${ST_COL[i % ST_COL.length]}"></i><span>${names[k] || k}</span><b>${v}</b><small>${pct(v, tot)}%</small></div>`).join('');
  return `<div class="donut"><svg viewBox="0 0 100 100"><text x="50" y="49" text-anchor="middle" class="dn">${tot}</text><text x="50" y="62" text-anchor="middle" class="dl">${Lg('합계', 'total')}</text>${arcs}</svg><div class="legend">${leg}</div></div>`;
}
// 최근 20판 추세: 순위 막대 + 처치 꺾은선 + 피해량 면적
function trendChart(rec) {
  if (!rec.length) return `<div class="empty">${Lg('경기를 마치면 그래프가 그려져요', 'Finish a match to see your charts')}</div>`;
  const L = rec.slice().reverse(), W2 = 600, H2 = 140, n = L.length, bw = W2 / Math.max(n, 10);
  const maxD = Math.max(100, ...L.map(m => m.d)), maxK = Math.max(3, ...L.map(m => m.k));
  let s = `<svg viewBox="0 0 ${W2} ${H2 + 20}" class="chart">`;
  for (const y of [0.25, 0.5, 0.75]) s += `<line x1="0" x2="${W2}" y1="${H2 * y}" y2="${H2 * y}" stroke="rgba(255,255,255,.06)"/>`;
  const cx = i => i * bw + bw / 2;
  // 피해량 면적
  let area = `M${cx(0)} ${H2}`; L.forEach((m, i) => { area += ` L${cx(i)} ${H2 - m.d / maxD * (H2 - 16)}`; }); area += ` L${cx(n - 1)} ${H2} Z`;
  s += `<path d="${area}" fill="rgba(76,201,240,.12)" stroke="none"/>`;
  L.forEach((m, i) => {
    const q = 1 - (m.r - 1) / Math.max(1, m.n - 1), h = Math.max(3, q * (H2 - 16)), x = i * bw + bw * 0.2, w = bw * 0.6;
    const col = m.w ? '#ffcf5c' : m.r <= 5 ? '#7ee07e' : m.r <= 10 ? '#4cc9f0' : '#3d4450';
    s += `<rect x="${x}" y="${H2 - h}" width="${w}" height="${h}" rx="1.5" fill="${col}" opacity=".75"><title>#${m.r}/${m.n} · ${m.k} ${Lg('처치', 'kills')} · ${m.d} ${Lg('피해', 'dmg')}</title></rect>`;
    s += `<text x="${cx(i)}" y="${H2 + 14}" text-anchor="middle">#${m.r}</text>`;
  });
  let line = ''; L.forEach((m, i) => { line += `${i ? 'L' : 'M'}${cx(i)} ${H2 - m.k / maxK * (H2 - 16) - 4} `; });
  s += `<path d="${line}" fill="none" stroke="#ff6b8a" stroke-width="2"/>`;
  L.forEach((m, i) => { s += `<circle cx="${cx(i)}" cy="${H2 - m.k / maxK * (H2 - 16) - 4}" r="2.6" fill="#ff6b8a"/>`; });
  return s + '</svg>';
}
// 순위 분포 막대 (세로)
function placeHist(S) {
  const tot = PLACE_KEYS.reduce((a, k) => a + (S.place[k] || 0), 0);
  if (!tot) return `<div class="empty">${Lg('아직 기록이 없어요', 'No data yet')}</div>`;
  const max = Math.max(...PLACE_KEYS.map(k => S.place[k] || 0)), cols = ['#ffcf5c', '#7ee07e', '#4cc9f0', '#9fb2c8', '#5d6676'];
  return `<div class="vhist">${PLACE_KEYS.map((k, i) => { const v = S.place[k] || 0; return `<div><b>${v}</b><i style="height:${Math.max(3, v / max * 100)}%;background:${cols[i]}"></i><span>${k === '1' ? Lg('우승', 'Win') : '#' + k}</span></div>`; }).join('')}</div>`;
}
// 등급: 평균 순위 백분위 · K/D · 승률로 점수 (3판 이상부터)
const TIERS = () => [[0, Lg('신병', 'Recruit'), '#9fb2c8'], [35, Lg('정찰병', 'Scout'), '#7ee07e'], [50, Lg('전투병', 'Soldier'), '#4cc9f0'], [62, Lg('베테랑', 'Veteran'), '#c27dff'], [74, Lg('엘리트', 'Elite'), '#ff8a5c'], [86, Lg('전설', 'Legend'), '#ffcf5c']];
function statScore(S) {
  const done = S.finished; if (done < 3) return null;
  const place = S.pctSum / done, kd = S.kills / Math.max(1, S.deaths), wr = S.wins / done;
  return Math.round(clamp(place * 55 + Math.min(kd, 4) / 4 * 30 + Math.min(wr, 0.5) / 0.5 * 15, 0, 100));
}
function tierBox(S) {
  const sc = statScore(S), T = TIERS();
  if (sc === null) return `<div class="tier"><div class="tname" style="color:#8b95a7">${Lg('배치 중', 'Unranked')}</div><div class="tsub">${Lg(`${3 - S.finished}판 더 하면 등급이 나와요`, `${3 - S.finished} more match(es) to get a rank`)}</div></div>`;
  let i = 0; while (i + 1 < T.length && sc >= T[i + 1][0]) i++;
  const lo = T[i][0], hi = i + 1 < T.length ? T[i + 1][0] : 100, k = clamp((sc - lo) / Math.max(1, hi - lo), 0, 1);
  return `<div class="tier"><div class="tlab">${Lg('등급', 'RANK')}</div><div class="tname" style="color:${T[i][2]}">${T[i][1]}</div><div class="tsc">${sc}<small>/100</small></div>
    <div class="tbar"><i style="width:${k * 100}%;background:${T[i][2]}"></i></div><div class="tsub">${i + 1 < T.length ? Lg(`다음 등급 ${T[i + 1][1]}까지 ${hi - sc}점`, `${hi - sc} pts to ${T[i + 1][1]}`) : Lg('최고 등급', 'Top tier')}</div></div>`;
}
function winTable(obj, label) {
  const ent = Object.entries(obj).sort((a, b) => b[1].g - a[1].g);
  if (!ent.length) return `<div class="empty">${Lg('아직 기록이 없어요', 'No data yet')}</div>`;
  return ent.map(([k, v]) => { const wr = pct(v.w, v.g); return `<div class="wt"><b>${label(k)}</b><span>${v.g}${Lg('판', '')}</span><div><i style="width:${Math.max(2, wr)}%"></i></div><em>${wr}%</em></div>`; }).join('');
}
function renderStats() {
  const S = STATS, done = S.finished, km = m => (m / 1000).toFixed(1) + 'km';
  const TN = { normal: Lg('클래식', 'Classic'), twin: Lg('쌍둥이 섬', 'Twin Isles'), archi: Lg('군도', 'Archipelago'), lake: Lg('호수 섬', 'Lake Island'), volcano: Lg('화산 지대', 'Volcano') };
  const tiles = [
    [Lg('플레이', 'Games'), S.games], [Lg('우승', 'Wins'), S.wins], [Lg('총 처치', 'Kills'), S.kills], ['K/D', (S.kills / Math.max(1, S.deaths)).toFixed(2)],
    [Lg('판당 처치', 'Kills/game'), (S.kills / Math.max(1, done)).toFixed(1)], [Lg('판당 피해', 'Dmg/game'), Math.round(S.dmg / Math.max(1, done))],
  ];
  const bests = [
    ['skull', Lg('최다 처치', 'Most kills'), S.bestKills], ['shock', Lg('최대 피해', 'Most damage'), S.bestDmg], ['scope', Lg('최장 거리 처치', 'Longest kill'), S.longKill ? S.longKill + 'm' : '—'],
    ['flame', Lg('최다 연속 처치', 'Best streak'), S.bestStreak || '—'], ['clock', Lg('최장 생존', 'Longest life'), fmtTime(S.bestTime)], ['bolt', Lg('가장 빠른 첫 처치', 'Fastest first kill'), S.fastKill ? fmtTime(S.fastKill) : '—'],
  ];
  const act = [[Lg('걸은 거리', 'Walked'), km(S.walk)], [Lg('운전 거리', 'Driven'), km(S.drive)], [Lg('회복 아이템', 'Heals used'), S.heals], [Lg('투척', 'Throws'), S.throws], [Lg('플레이 시간', 'Play time'), fmtLong(S.time)], [Lg('총 피해량', 'Total dmg'), S.dmg.toLocaleString()]];
  const gunNames = {}; for (const k in GUNS) gunNames[k] = GUNS[k].name;
  const rows = S.recent.map(m => `<tr class="${m.w ? 'win' : ''}"><td>${new Date(m.at).toLocaleDateString(settings.lang === 'en' ? 'en-US' : 'ko-KR', { month: 'numeric', day: 'numeric' })}</td><td><span class="pl" style="background:${m.w ? '#ffcf5c' : m.r <= 5 ? '#7ee07e' : m.r <= 10 ? '#4cc9f0' : '#3d4450'}"></span><b>#${m.r}</b>/${m.n}</td><td>${m.k}</td><td>${m.d}</td><td>${fmtTime(m.t)}</td><td>${svgIcon(m.sp || 'normal')}${m.m ? ` <small>+${m.m}</small>` : ''}</td><td class="code">${m.c}</td></tr>`).join('');
  $('statsBody').innerHTML = `
    <div class="shero">
      ${tierBox(S)}
      ${ring(pct(S.wins, done), Lg('승률', 'Win rate'), '#ffcf5c', true)}
      <div class="sgrid">${tiles.map(t => `<div><div class="n">${t[1]}</div><div class="l">${t[0]}</div></div>`).join('')}</div>
    </div>
    <div class="sbox"><h4>${Lg('최근 20판', 'Last 20 matches')} <small><i class="lg" style="background:#7ee07e"></i>${Lg('순위', 'rank')} <i class="lg" style="background:#ff6b8a"></i>${Lg('처치', 'kills')} <i class="lg" style="background:rgba(76,201,240,.5)"></i>${Lg('피해량', 'damage')}</small></h4>${trendChart(S.recent)}</div>
    <div class="srow3">
      <div class="sbox"><h4>${Lg('순위 분포', 'Placements')}</h4>${placeHist(S)}</div>
      <div class="sbox rings">${ring(pct(S.top5, done), 'TOP 5', '#7ee07e')}${ring(pct(S.top10, done), 'TOP 10', '#4cc9f0')}${ring(pct(S.hits, S.shots), Lg('명중률', 'Accuracy'), '#ff8a8a')}</div>
    </div>
    <div class="sbox"><h4>${Lg('개인 최고 기록', 'Personal bests')}</h4><div class="bests">${bests.map(b => `<div>${svgIcon(b[0])}<span>${b[1]}</span><b>${b[2]}</b></div>`).join('')}</div></div>
    <div class="srow">
      <div class="sbox"><h4>${Lg('무기 종류별 처치', 'Kills by weapon type')}</h4>${donut(S.killCls, KILL_CLS())}</div>
      <div class="sbox"><h4>${Lg('사망 원인', 'Causes of death')}</h4>${donut(S.deathCause, DEATH_CAUSE())}</div>
    </div>
    <div class="srow">
      <div class="sbox"><h4>${Lg('많이 처치한 총', 'Top guns')}</h4>${bars(Object.fromEntries(Object.entries(S.gunKills).sort((a, b) => b[1] - a[1]).slice(0, 6)), gunNames, '#ffcf5c')}</div>
      <div class="sbox"><h4>${Lg('활동', 'Activity')}</h4><div class="acts">${act.map(a => `<div><b>${a[1]}</b><span>${a[0]}</span></div>`).join('')}</div></div>
    </div>
    <div class="srow">
      <div class="sbox"><h4>${Lg('지형별 승률', 'Win rate by terrain')}</h4>${winTable(S.terrain, k => `${svgIcon(k)} ${TN[k] || k}`)}</div>
      <div class="sbox"><h4>${Lg('뮤테이터별 승률', 'Win rate by mutator')}</h4>${winTable(S.muts, k => { const m = MUTATORS.find(q => q.id === k); return m ? `${svgIcon(m.id)} ${mutName(m)}` : k; })}</div>
    </div>
    <div class="sbox"><h4>${Lg('최근 경기', 'Recent matches')}</h4>${rows ? `<table class="hist"><tr><th>${Lg('날짜', 'Date')}</th><th>${Lg('순위', 'Rank')}</th><th>${Lg('처치', 'Kills')}</th><th>${Lg('피해', 'Dmg')}</th><th>${Lg('생존', 'Time')}</th><th>${Lg('맵', 'Map')}</th><th>${Lg('맵 코드', 'Code')}</th></tr>${rows}</table>` : `<div class="empty">${Lg('아직 경기 기록이 없어요', 'No matches yet')}</div>`}</div>
    <div class="since">${Lg('기록 시작', 'Tracking since')} ${new Date(S.since).toLocaleDateString(settings.lang === 'en' ? 'en-US' : 'ko-KR')} · v${VERSION}</div>`;
  resetArm(false);
}
let resetArmed = false, resetTimer = 0;
function resetArm(on) {
  resetArmed = on; clearTimeout(resetTimer);
  const b = $('statsReset'), w = $('resetWarn');
  b.textContent = on ? Lg('한 번 더 누르면 초기화됩니다', 'Click again to erase') : Lg('통계 초기화', 'Reset stats');
  b.classList.toggle('armed', on);
  w.textContent = on ? Lg('모든 기록(우승·처치·경기 내역)이 영구 삭제되며 되돌릴 수 없습니다. 4초 안에 다시 누르세요.', 'All records (wins, kills, match history) will be permanently deleted and cannot be undone. Click again within 4 seconds.') : '';
  if (on) resetTimer = setTimeout(() => resetArm(false), 4000);
}
function resetStatsClick() {
  if (!resetArmed) { resetArm(true); return; }
  STATS = emptyStats(); saveStats();
  records.wins = 0; records.games = 0; records.bestKills = 0; Store.set('wins', 0); Store.set('games', 0); Store.set('bestKills', 0);
  renderStats(); refreshRecords();
  $('resetWarn').textContent = Lg('✓ 통계가 초기화되었습니다', '✓ Stats have been reset');
}

// ---------- 사망 메시지: 죽은 순간의 상황을 기록해 구체적으로 풀어 씀 ----------
function deathContext(t, src, opt) {
  opt = opt || {};
  const k = src && src !== t && src.name ? src : null;
  return {
    self: src === t, gun: opt.gun || null, melee: !!opt.melee, ram: !!opt.ram, blast: !!opt.blast, rico: !!opt.rico, zone: !!opt.zone && !opt.drown, drown: !!opt.drown,
    dist: k ? Math.round(dist(t.x, t.y, k.x, k.y)) : 0, kHp: k ? Math.max(1, Math.round(k.hp)) : 0,
    kTower: !!(k && k.elev), kCar: !!(k && k.vehicle), kCloak: !!(k && k.cloakT > game.time), kBounty: !!(k && game.bounty === k),
    healing: !!t.heal, reloading: !!(curGun(t) && curGun(t).reloadT > 0), inCar: !!t.vehicle, inTower: !!t.elev, hop: !!t.hop,
    noGun: !t.inv.guns[0] && !t.inv.guns[1], inWater: !!t.inWater, alive: countAlive(), blind: (t.blindT || 0) > game.time,
  };
}
function deathMessage(di) {
  const c = di.ctx || {}, k = di.killer, w = di.label || '', G = c.gun && GUNS[c.gun];
  const sniper = G && (G.cls === 'sniper' || G.cls === 'dmr'), shotgun = G && G.cls === 'shotgun';
  let main;
  if (c.self) main = c.ram ? Lg('자기 차에 치였습니다', 'Run over by your own car') : Lg(`자신의 ${w}에 휘말렸습니다`, `Caught in your own ${w}`);
  else if (k) {
    if (c.ram) main = Lg(`${k}의 ${w}에 치였습니다`, `${k} ran you over with a ${w}`);
    else if (c.melee) main = Lg(`${k}에게 ${w}(으)로 맞아 쓰러졌습니다`, `${k} beat you down with a ${w}`);
    else if (c.rico) main = Lg(`${k}의 도탄에 맞았습니다 — 벽에 튕긴 ${G ? G.name : w}`, `${k} got you with a ricochet off a wall`);
    else if (sniper && c.dist > 550) main = Lg(`${c.dist}m 밖에서 ${k}의 ${G.name}에 저격당했습니다`, `${k} sniped you from ${c.dist} m with a ${G.name}`);
    else if (shotgun && c.dist < 140) main = Lg(`${k}의 ${G.name}에 코앞에서 맞았습니다`, `${k} blasted you point-blank with a ${G.name}`);
    else if (G && G.missile) main = Lg(`${k}의 ${G.name} 미사일에 격추됐습니다`, `${k} hit you with a ${G.name} missile`);
    else if (c.blast) main = Lg(`${k}의 ${w}에 날아갔습니다`, `${k} blew you up with a ${w}`);
    else main = Lg(`${k}의 ${w}에 쓰러졌습니다 (${c.dist}m)`, `Killed by ${k} with ${w} (${c.dist} m)`);
  } else if (c.drown) main = Lg('깊은 바다에서 힘이 빠져 익사했습니다', 'You drowned in deep water');
  else if (c.zone) main = Lg('안전 구역 밖에 머물다 쓰러졌습니다', 'Caught outside the safe zone');
  else if (w === Lg('낙하', 'Fall')) main = Lg('너무 빠르게 착지해 낙하 충격으로 쓰러졌습니다', 'You landed too fast and died from the impact');
  else main = Lg(`${w || '사고'}에 휩쓸렸습니다`, `Killed by ${w || 'an accident'}`);
  // 덧붙일 상황 (가장 의미 있는 두 가지까지)
  const ex = [];
  if (k && !c.self) {
    if (c.kHp <= 25) ex.push(Lg(`상대 체력 ${c.kHp} 남음`, `they had ${c.kHp} HP left`));
    if (c.kCloak) ex.push(Lg('위장한 적이었습니다', 'they were cloaked'));
    if (c.kTower) ex.push(Lg('감시탑 위에서 쐈습니다', 'shot from a watchtower'));
    if (c.kBounty) ex.push(Lg('현상금 대상이었습니다', 'they had the bounty'));
  }
  if (c.healing) ex.push(Lg('회복하던 중', 'while healing'));
  else if (c.reloading) ex.push(Lg('재장전하던 중', 'while reloading'));
  if (c.blind) ex.push(Lg('섬광에 눈이 먼 상태', 'while blinded'));
  if (c.inCar && !c.ram) ex.push(Lg('차량 탑승 중', 'while driving'));
  if (c.noGun && k) ex.push(Lg('총이 없었습니다', 'you had no gun'));
  if (c.alive <= 3 && k) ex.push(Lg(`최후의 ${c.alive}인 직전`, `with ${c.alive} left`));
  const out = ex.length ? main + ' · ' + ex.slice(0, 2).join(' · ') : main;
  return c.self && (c.gun || c.rico) ? out + Lg(' — 왜 그러셨나요?', ' — Why would you do that?') : out;
}
