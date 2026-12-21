# HTMLsurviv — Claude Code 작업 안내

HTML 파일 하나로 실행되는 캔버스 배틀로얄 게임 (surviv.io 스타일). 현재 버전 **v7.0.1**.
이 파일은 claude.ai 채팅에서 진행하던 작업을 이어받기 위한 인수인계 문서다. 작업 전에 끝까지 읽을 것.

## 반드시 지킬 규칙 (사용자 요구)
1. **결과물은 반드시 HTML 파일 하나.** 외부 에셋·CDN·폰트·이미지 로드 금지. 그래픽은 캔버스로 직접 그리고, 소리는 WebAudio로 합성한다.
2. **요청이 올 때마다 버전을 올린다.** 버전 번호는 변경 규모를 보고 직접 정한다.
   - 구조를 바꾸는 큰 개편 → major (4.x → 5.0.0)
   - 기능 추가나 눈에 띄는 개선 → minor (4.1 → 4.2.0)
   - 버그 수정이나 작은 조정 → patch (4.1.0 → 4.1.1)
   - 버전 문자열은 `src/09b_stats.js`의 `const VERSION`에 있다. 같은 파일의 `CHANGELOG` 맨 위에 새 항목을 한국어/영어로 쓴다. 이 기록은 게임의 "업데이트" 탭에 그대로 나온다.
   - CHANGELOG에는 큰 신규 기능만 짧게 쓴다 (버그 수정·밸런스·성능 개선은 빼기). 버전 제목에 이모지 하나는 허용.
   - `package.json`의 version도 같이 맞춘다.
3. **파일명 규칙: `htmlsurviv-v<버전>.html`** (v6.4.6부터, 그 전 파일은 `-opus5.5`가 붙어 있음). `python3 build.py --release`를 실행하면 `releases/`에 이 이름으로 만들어진다.
4. **답변은 한국어.** 게임 안의 모든 글자는 `Lg('한국어', 'English')`로 두 언어를 함께 쓴다.
5. 애매하거나 확인이 필요한 부분은 사용자에게 물어보면서 진행한다.
6. 기능을 추가할 때 고려할 것 (사용자가 정한 우선순위):
   1. 재미있고 흥미로운가
   2. 밸런스가 적절한가
   3. 누구나 직관적으로 쓸 수 있는가 (메커니즘·기능·UI)
   4. **AI가 새 기능을 똑똑하게 활용하는가.** 새 기능을 넣을 때마다 봇 AI(`06_ai.js`)도 그 기능을 쓰고 대응하도록 만든다.
   5. 버그가 없는가 ("make no mistakes")
   6. 최적화되어 있는가

## 빌드 / 테스트
```bash
python3 build.py              # dist/game.js + dist/htmlsurviv.html (테스트는 이걸 읽음)
python3 build.py --release    # + releases/htmlsurviv-v<버전>.html
python3 build.py --raw        # 주석·공백 줄이기 없이 (디버깅용)
npm install && npm run lint   # eslint (no-undef 등). 경고 9개(미사용 변수)는 기존부터 있던 것
npm test                      # 빌드 + 핵심 테스트 4종 (모두 ALL PASSED가 나와야 함)
node test/sim.js 6            # 봇끼리 전체 경기 6판 자동 진행 (지형·뮤테이터 섞음, issues가 []여야 함)
python3 test/browser7.py      # Playwright 실제 브라우저 테스트 (pip install playwright && playwright install chromium)
PW_CHANNEL=chrome python3 test/browser8.py   # v5.0 화면 확인 (설치된 Chrome 사용, shots/v50_*.png)
```
- `test/harness.js`: Node `vm`에 가짜 DOM과 캔버스를 만들어 `dist/game.js`를 실행하는 하네스다. `startGame()`을 부른 뒤에는 `H.timers.splice(0).forEach(f => f())`로 setTimeout을 직접 처리해야 섬이 생성된다.
- 새 기능에는 반드시 테스트를 추가한다. `test/v41.js`의 시험장 준비 코드(`park()`, 주변 장애물 제거)를 본떠 쓰면 된다.
- 테스트 목록:
  - `player.js`: 플레이어 조작
  - `feat.js`: 도탄·미사일·영혼 교환·감시탑·점프대·이벤트 등
  - `seed.js`: 시드가 같으면 같은 섬이 나오는지, 섬 자동 검증
  - `v41.js`: v4.1 기능
  - `v56.js`: v5.6 기능 (충격파·근접 무기·투척·영혼 교환·자동 조준·지뢰밭)
  - `v50.js`: v5.0 기능 (스태미나·급강하·부스터·새 투척물·지뢰·위치추적·훈련장·치트·UI)
  - `v58.js`: v5.8 기능 (사일로·부서지는 물체·침수)
  - `v60.js`: v6.0 기능 (섬·깊은 바다·배·미니건·래그돌·수색 지점·봇 배 활용)
  - `v64.js`: v6.4 기능 (2D 점프 금지·쌍권총·락온 경고·지뢰 재위장·지역 문구·창 닫기 확인·수송기·소리)
  - `v63.js`: v6.3 기능 (도로 겹침·강·쌍둥이 섬·군도·새 총·반동·무장 차량·장갑차·감자 모드)
  - `v68.js`: v6.8 기능 (현상금 보급·차량 일제 폭발·자기장 바다 제한·내 차 치임·조작반 파괴·스태미나 단계·신음·총구·관전 막대·물 위 도로 다리·호수 지형 도시)
  - `v70.js`·`v703.js`·`v682.js`·`v683.js`·`v684.js`: v7.0 병합 기능 (퀵 휠·아드레날린·그래플·화염병·C4·드라이브바이·탈취·새 무기·날씨/시간 흐름·낙뢰·엔진 파손·하차 관성·관전 배속·훈련장)
  - `v67_replay.js`: 리플레이 기록·재생·압축·내보내기
  - `v67.js`: v6.7 기능 (강·호수 이음매·도로 다리·봇 깊은 바다·야간 주기·야간투시경·래그돌 벽·침수 그리기)
  - `v66.js`: v6.6 기능 (미사일 충돌·스태미나 단계·침수·착지 끼임·감시탑 뛰어내리기·훈련장 J·내보내기)
  - `v65.js`: v6.5 기능 (궤도 레이저 관제소·훈련장 확장·경고 판·가구와 안 겹치는 수색 지점)
  - `ai.js`: 봇 전술 AI (기억·소리·체력 추정, 자세, 사격선, 엄폐·엿보기, 매복, 도주·돌진, 폭발물, 끝판, 감정 표현, 난이도)
  - `v61.js`: v6.1 기능 (하구·창문·점프 구역·충격파·탄도 비율 피해·익사·지뢰밭 길찾기·G 쿠킹·아이템 단계)
  - `sim.js`: 봇끼리 전체 경기 (배·수색 지점 사용 집계 포함)
  - `demo.js`: 메뉴 뒤 데모 화면
  - `browser5~7.py`: 실제 브라우저 화면 확인과 스크린샷 (`shots/`에 저장)

## 소스 구조 (`src/`, 파일명 순서대로 이어 붙여 `shell.html`의 `/*__JS__*/` 자리에 넣음)
| 파일 | 내용 |
|---|---|
| `01_core.js` | 상수(WORLD=10500, 바다 포함), 설정, Store(localStorage `miniSurviv2.*`), 시드 RNG(`RND`, `withSeed`), `Lg()` |
| `02_audio.js` | WebAudio 합성 효과음, 반복음(`Sfx.setLoop`) |
| `03_data.js` | 총기·근접·회복·장비·차량·뮤테이터 데이터, 언어 전환(`applyLangData`) |
| `04_world.js` | 섬 생성(`genLayout`), 지역 8곳, 특수 지형(쌍둥이/호수/화산), 자동 검증(`validateLayout`) |
| `04a_island.js` | 섬 모양(`genIsland`: blob/lobes/bay/arch/long, 작은 섬), 해안 거리장(`coastDist`, `seaAt`, `deepSea`, `onMainland`, `coastNormal`), 지역 배치(`genRegionsIsland`), A* 도로(`genRoadsIsland`, 비포장 `dirt`), 해안 그리기(`drawCoast`), 해변 장식·등대·섬 보물(`genCoast`) |
| `04b_nav.js` | 길찾기 격자 (지뢰밭은 `segInField`로 직선 통과 금지) |
| `04c_windows.js` | 창문(`WIN`, `makeWindow`, `breakWindow`: 깨지면 창틀 높이로 낮아져 점프로만 넘음), 점프 전용 구역(`LEDGE`, `addLedge`, `inLedge`, `genLedgeLoot`, 난간 `rail`은 2D에서 벽처럼 그림) |
| `05_entity.js` | 플레이어/봇 공통: 이동·사격·재장전·회복·투척·줍기 |
| `05b_gadgets.js` | 드론·영혼 교환·바리케이드·위장, 감시탑, 점프대, 락온 |
| `05d_motion.js` | 스태미나·질주(`tickStamina`), 급강하·낙하 피해(`tickDive`, `diveBrakeAir`), 차량 부스터 |
| `05e_ordnance.js` | 새 투척물 정의(`ORD`, `CAS_MODES`): 섬광·집속·추적탄·CAS, 지뢰, 위치추적 다트, 공습(`startStrike`) |
| `05f_silo.js` | 미사일 사일로(`SILO`, `addMissileSilo`, `genSilos`), 조작(`siloStart`/`siloSelect`/`siloLaunch`), 탄도 미사일(`ballistics`, `ballisticPos`), 봇 사일로 활용(`aiSiloPlan`/`aiSiloTarget`/`aiBallisticReact`/`aiSiloHunt`) |
| `05h_vehwpn.js` | 무장 차량: 기관총 트럭·미사일 차량(`VEH_WPN`, `updateVehWeapon`, `vehAmmo`, 락온 `vlock`, 포탑 `drawVehTurret`, 봇 `aiVehCombat`/`aiArmedVehicle`) |
| `05g_boats.js` | 배 4종(`isBoat`/`isHover`, 다리 밑 통과 `waterUnder`, `boatTerrain`, 배치 `spawnBoats`, 잔교 주유 `boatFuelSpot`), 미니건(`MINIGUN`, `updateBoatGun`, 과열), 물결(`wakes`), 봇 물길(`boatField`/`boatNext`, `aiPickBoat`, `aiBoatDrive`, 순찰 `pickPatrolDest`) |
| `05c_items.js` | 아이템 버리기(`dropFromInv`), 아이템 설명(`itemTip`), 수류탄 궤적 예측(`predictGrenade`) |
| `06_ai.js` | 봇 AI: 인지(`aiPerceive`), 계획, 전투(`decideFire`), 투척(`aiThrow`, 궤적 예측 사용), 운전, 하이빔 |
| `06b_ai_ord.js` | 봇의 새 기능 활용: 투척물·CAS 선택, 섬광 회피, 지뢰 매설·회피·사격, 추적 대상 사냥 |
| `06c_ai_brain.js` | 봇 전술 두뇌: 기억(`memSee`/`memHear`, 총성 `noises`/`addNoise`, 체력 추정 `memHp`), 전황 판단(`aiAssess`, 자세 `aiStance`: push/duel/cover/retreat, 난이도 `ai.iq`), 엄폐·엿보기(`aiCoverFrom`/`aiPeekPoint`), 측면 우회·매복(`aiOutOfSight`/`aiSetAmbush`), 숨은 적 옆 폭발물(`aiHiddenExplosive`), 사격선 확인(`aiShotClear`), 끝판(`aiStalk`/`aiEndgameHold`), 차량 도주·돌진(`aiRetreatMove`/`ai.flee`, `aiWantRam`), 원한(`aiGrudge`: 처치를 빼앗거나 차로 친 상대를 노림). 감정 표현은 v6.4.7에서 삭제 |
| `07_systems.js` | 총알·도탄·폭발·차량·하이빔(`beamOn`/`litByBeams`)·자기장·보급·전리품 |
| `07b_events.js` | 유성우·궤도 레이저·보급 기구·현상금·화산 분화 |
| `07d_props.js` | 부서지는 물체: 폭발물 표(`BLAST`), 연기→불→자폭(`smokers`, `updateSmokers`), 가로등 쓰러짐, 차량 충돌 파괴(`vehicleSmash`, 무게 `VEHICLES.mass`), 침수(`waterDepth`, `vehicleWater`, `wetTracks`) |
| `07e_ragdoll.js` | 래그돌(`spawnRagdoll`: 마지막 피해 방향·세기, `updateRagdolls`) |
| `07f_caches.js` | 건물 수색 지점(`CACHE`, `BUILD_THEME`, `genCaches`, F로 `startSearch`, 금고실 경보), 테마 전리품(`themedLoot`), 외진 곳 보너스(`remoteSpot`), 봇 수색(`aiCacheMove`) |
| `07g_potato.js` | 감자 모드: 처치한 총 바뀜(`potatoOnKill`), 감자(`makePotato`, `genPotatoes`, `potatoBroken`), 봇 `aiPotato` |
| `07h_training2.js` | 훈련장 확장: 랠리 코스 관문과 기록(세션만), 지뢰 트랙, 차량 사격장, 30초 사격 도전(`trChalStart`), 궤도 레이저 관제소 |
| `05i_uplink.js` | 궤도 레이저 관제소(`UPLINK`, `addUplink`, `uplinkStart`/`uplinkPick`/`uplinkFire`, 공통 피해 `laserBurn`, 모든 레이저 `allLasers`), 봇 `aiUplinkPlan`/`aiUplinkOperate` |
| `08f_draw_uplink.js` | 관제소 콘솔·지붕, 지도 구역 선택(`drawUplinkTargeting`), 위성 화면 HUD(`drawUplinkHud`) |
| `09e_hud_tac.js` | 위쪽 경고 판 쌓기(`hudWarnSlot`, `warnPanel`), 드론 화면, 미사일 락온 조준(`drawMslLock`), 미사일·레이저 경고 |
| `07c_training.js` | 훈련장 모드: 전용 기지(`genTrainingLayout`), 표적 더미, 연습 봇(항상 전투 3명·자동 부활, `TRAIN.botMode` 2), 무한 보급, 부활 |
| `08_render.js` / `08b_draw.js` / `08ba_draw_world.js`(장애물·지형 `drawObstacle`) / `08bb_draw_actors.js`(차량·캐릭터·드라이브바이 팔 `drawDriveByArm`) | 2D/2.5D 기울임 투영(`P3`, `wts`), 타일 캐시, 그리기, 야간 조명, 수류탄 궤적 표시 |
| `08c_draw_ord.js` | 새 투척물·지뢰·공습·전투기·섬광·추적 표시 그리기, 투척 미리보기 |
| `08d_draw_silo.js` | 사일로 발사대·조작반, 탄도 미사일 비행·조준원, 조작자 노출 표시, 지도 표적 선택(`drawSiloTargeting`), 표적 경고(`drawBallisticWarning`) |
| `08e_draw_sea.js` | 물결·배 모양·미니건 포탑·다리 밑 배(`drawBoatsUnderBridges`), 래그돌 그리기 |
| `05j_v70.js` | v7.0 전술 장비: 아드레날린(`ADREN`), 그래플(`GRAPPLE`, `fireGrapple`/`updateGrapple`), 화염병(`fireZones`), 점착 C4(`c4s`, `C4_CAP` 3, B로 `detonateC4`), 드라이브바이(`DRIVEBY_POS`, `canDriveByVeh`), 탈취(`HIJACK`, `tryHijack`), 날씨·시간 흐름(`weatherState`, `isWeatherDark`, `darkDeep`), 폭풍 낙뢰(`lightnings`) |
| `09f_replay.js` / `09g_replay_ui.js` | 리플레이 기록(`REC`, `recCaptureFrame` 0.1초, `recEvent*`/`recMajor`)·재생(`RP`, `startReplay`, `rpSeek`)·압축(J2/Z2)·보관함(`RP_DB` IndexedDB 15경기)·HTML 내보내기(`buildReplayHtml`) |
| `09h_wheel.js` | RMB 길게 누르기 퀵 휠(`WHEEL`, `tickWheel`, `drawQuickWheel`) |
| `09_hud.js` | HUD, 미니맵, 클릭 영역(`hudHit`/`hudHitAt`), 아이템 설명 창, 고도계 |
| `09b_stats.js` | **VERSION**, **CHANGELOG**, 상세 통계, 통계 초기화 |
| `09c_cheat.js` | 숨은 치트 모드: 해금 조합, 패널(` 키), 무적·순간이동·시간 정지·소환 등 |
| `09d_ui.js` | 직접 그린 아이콘(`ICONS`, `svgIcon`, `drawIcon`), 스태미나 휠, 고도계+낙하 속도계, 재장전 링 |
| `10_main.js` | 경기 시작(`startGame`/`resolveMatch`), 모드(클래식/뮤테이션/커스텀/오늘의 맵), 입력, 메뉴·설정 화면, 메인 루프 |
| `shell.html` | HTML·CSS 틀 (메뉴, 모드 선택, 통계, 결과, 일시정지 화면) |

## 알아둘 점 / 함정
- 화면 문구는 반드시 `Lg(ko, en)`를 쓴다. **지역 변수 이름을 `L`로 짓는 것은 괜찮지만** 다국어 함수 이름은 `Lg`다. 예전에 `L`이라는 이름이 겹쳐 버그가 난 적이 있다.
- HTML 요소의 영어 문구는 `data-en` 속성에, 입력칸 안내 문구는 `data-ph-en` 속성에 넣는다. 언어를 바꿀 때 `applyLangDom()`이 이 속성을 읽어 바꾼다.
- 맵 코드 형식은 `SEED6-T-MASK`다 (36진수, 지형 N/T/L/V, 뮤테이터 비트마스크). 같은 코드면 같은 섬이 나와야 한다. 섬을 만드는 동안에는 `Math.random` 대신 `RND`를 써야 한다.
- 화면 좌표와 월드 좌표 변환: `worldToScreen`/`screenToWorld`, 그리기 중에는 흔들림이 반영된 `wts`를 쓴다.
- 플레이어와 봇은 같은 엔티티 코드를 쓴다. 플레이어에게만 필요한 효과음이나 알림은 `isPlayerView(e)`로 구분한다.
- `canAct(e)`가 거짓이면(차량 탑승, 점프, 공중) 행동할 수 없다. 재장전 시간은 점프·탑승 중에도 계속 흐른다 (v4.1).
- 성능: 야간전 조명(`drawNight`)이 가장 무겁다. 헤드리스 브라우저의 시간 측정은 GPU 작업을 늦게 처리해서 실제보다 부정확하다.
- 통계와 설정 키는 그대로 둔다 (기존 사용자 기록 유지).
- 이모지는 쓰지 않는다. 아이콘은 `09d_ui.js`의 `ICONS`(24×24 선 그림)에 추가해 메뉴는 `svgIcon`, 캔버스는 `drawIcon`으로 그린다.
- 치트 해금 조합: 메인 화면 버전 표시를 연속 3번 클릭 (클릭 사이 0.6초 이내, `CHEAT_SEQ`). 같은 조합을 다시 누르면 숨김. 일시정지 메뉴의 `~` 아이콘으로 패널을 연다. 치트·훈련장 판은 통계에 남지 않는다.
- 하네스에는 `document.createTextNode`·`querySelector`가 없다. DOM 코드는 `createElement`/`getElementById`만 쓴다.

## 버전 기록 요약
게임 안 "업데이트" 탭에 자세한 내용이 있다 (`CHANGELOG`).
- **v7.0.1** 관전 배속은 판마다 1×(`resetState`), 리플레이 위쪽 막대 한 줄(지형·뮤테이터 아이콘·내 시점 버튼 삭제, F는 왼쪽 조작 안내에), 야간투시경 초록 약하게, 포크 폴더 삭제(병렬 작업이 필요하면 같은 이름 `antigravity-fork`·같은 형식으로 다시 만듦)
- **v7.0.0** antigravity 포크(v6.7.1-a~v6.8.4-a) 병합: 리플레이(`09f`/`09g`), 퀵 휠(`09h`), 전술 장비·드라이브바이·탈취·날씨(`05j_v70.js`), 새 무기 RPG-7·레일건·테이저(`noDual`)·카타나(패링), 뮤테이터 시간 흐름(`daycycle`, 야간투시경 포함)·변화무쌍한 날씨(`weather`), 폭풍 낙뢰, 엔진 파손, 하차 관성(+ 막 내린 내 차는 0.45초 안 치임·2.5초 25%), 관전 배속 0.25~8×, 특수 장비 E, 훈련장 B 삭제(연습 봇 항상 전투), 레이저 수치는 본 프로젝트(250·52), 밸런스(카타나 40, RPG 폭발 92), 빌드 용량 줄이기(`tools/strip.js`, 약 −23%), 리플레이 순위 목록 매 프레임 재생성 수정
- **v6.8.0** 현상금 보상은 수송기가 쓰러진 자리로 특별 보급(`spawnDrop(x, y, owner)`, `d.special`/`d.owner`, 10초 `dropLocked`), 끝에서 두 번째 자기장 단계에 차량 일제 폭발(`startVehBoom`/`updateVehBoom`, 15초, 탄 사람은 튕겨 나옴 `boomShield`, 봇은 안 탐), 자기장 원 안 바다 비율 제한(`zoneSeaFrac`), 막 내린 내 차에 치이면 피해 25%(`e.exitVT`), 사일로·관제 콘솔 파괴(`CONSOLE_HP` 120, 총·근접 30% `hitMul`, `wreckConsole`, `siloBroken`), 음료 +1·진통제 +2 스태미나 단계(`refillStamina(e, n)`)·단계 오를 때 원 표시, 신음은 내 캐릭터만, 총알 그림을 총구에 맞춤(`b.fx/fy/t0`), 관전 이름은 아래 막대 하나(`updateSpecLive`), 2.5D 배(`drawBoat3D`, `hullPts`)·스포츠카(`drawSports3D`, 볼록 기둥 `prism3`), 다리 그림자→상판→가장자리 순서, 도로 가장자리까지 다리(`patchRoadBridgesOnce` 반복), 호수 위 다리는 땅(`inWater`), 호수 지형 도시 격자는 고리 안쪽, 훈련장 점프 코스 삭제
- **v6.7.3** 빈 총으로 바꾸면 자동 장전, 같은 권총 자동 줍기로 쌍권총(재장전 2배 `DUAL.reload`), 차량에서 Z 배율, 훈련장 표적 체력 `TR_DUMMY_HP`, 문구 간결화
- **v6.7.2** 사일로 개편(`SILO_MODES` 표적 추적/좌표 타격 `siloStrikeAt`, 탄약 없음·재사용 120초·맵당 1곳, 미사일 카메라 `game.siloCam`/`updateSiloCam`, 봇 `aiSiloChoose`), 기총 소사 피해 2배·경고 없음(봇은 맞은 뒤 `s.felt`로 회피), 소리(`grunt`·근접별·재질별 `break*`·`shockSiren`/`quake`, 작은 소리 `LIFT`), 굽은 도로 다리 토막 보정
- **v6.7.0** 강이 흘러드는 호수는 강 위에 물을 다시 덮음(`lakeWater`), 호수는 강·도로와 선분 거리로 떨어뜨림(`segPtDist`), 물을 건너는 도로 다리 보정(`patchRoadBridges`), 봇 깊은 바다 금지(`aiDeepGuard`, 예외: 영혼 교환 미끼 `aiSwapSac`), 야간 어둠 주기(`nightDeep`, `NIGHT_CYCLE` 170초), 야간투시경(`gear` id `nvg`, 헬멧과 배타, 자동 줍기로는 안 바뀜, `drawNVG`/`wearsNvg`, 봇 시야), 래그돌 높은 벽 충돌(높이 `HOP.clear` 이하만 넘음, 잘게 나눠 이동)
- **v1.0.0** 확장팩(차량·수류탄·공습) 통합
- **v2.0.0** 전면 리메이크
- **v3.0.0** 9km 섬과 2D/3D 시점
- **v3.1.0** UI/UX 개선
- **v3.2.0** 시드·뮤테이터·영어·관전 전환
- **v4.0.0** 버전 체계, 상세 통계, 제목을 HTMLsurviv로 변경
- **v4.1.0** 메뉴 개편, 모드 선택, 아이템 클릭/우클릭 버리기/설명, 수류탄 궤적 미리보기, 재장전 개선, 야간 하이빔, 비행기 인원·고도계
- **v5.0.0** 달리기·스태미나, 급강하·낙하 피해, 차량 부스터, 섬광·집속·추적탄·CAS, 지뢰 2종, 위치추적기, 훈련장, 숨은 치트 모드, 효과음 확장, 이모지 제거·UI 정리, 타일 깜빡임 수정
- **v5.1.0** 모드 선택 창 상단 고정·내부 스크롤·난이도, 음소거를 스피커 버튼으로 통합, 메인 고화질 토글, 3D→2.5D 표기, 탄약 최대치 게이지
- **v5.2.0** 마지막 1인 즉시 승리, 미사일 내구도, 문 앞 내부 보기, 제목 단순화, 카드 내부 스크롤, 치트 완전 숨김
- **v5.5.0** 2.5D 점프(SPACE, `05d_motion.js`의 `HOP`/`startHop`, 봇 `aiHop`), UI 전면 개편(평평한 면·3px 모서리·기능별 색), 사망 메시지(`deathMessage`), 관전 우클릭, 차량 도플러 엔진음
- **v6.0.0** 바다로 둘러싸인 자유 섬(시드마다 모양·작은 섬·지역·도로가 달라짐, 월드 10.5km), 깊은 바다(느린 수영·사격 불가), 배 4종(제트스키·고속정·미니건 보트·호버크래프트, 다리 밑 통과, 잔교 주유, 물결), 래그돌, 건물 수색 지점·테마 전리품·벙커 금고실 경보, 등대. v6.0부터 같은 맵 코드라도 이전 버전과 다른 섬이 나온다.
- **v6.4.0** 쌍권총(같은 권총 2자루 → `g.dual`, `DUAL`, `gunMag`/`gunName`/`gunItems`, 버리면 한 자루, 봇 `slotScore`), 락온 경고(`lockOn`, `drawLockWarning`, 봇 잠금도 `e.lock`으로 차오름, 봇은 엄폐), 지뢰 재위장 `MINE_HOLD` 6초+`MINE_FADE` 6초, 지역 문구 1.2초 머묾·30초 중복 방지(`regCand`/`regSeen`), 경기 중 `beforeunload` 확인, 2.5D 수송기 `drawPlane3D`, 2.5D 차량 모델(`VEH3` 높이표, `drawCar3D`/`drawMoto3D`, 면 밝기 `sides3`, 세운 바퀴 `wheel3`; 호버크래프트 `drawHoverTop`/`drawHover3D`; 배는 기존 방식), 2.5D 남쪽 문 차양은 벽면 문 위, 소리(음높이 흔들림, 먼 총성 메아리·실내 반향 `LOUD`, 땅별 발소리 `stepSound`, 주변 소리 `updateAmbience`)
- **v6.6.2** 시작 안내는 위쪽 알림이 끝난 뒤 시작하고 보이는 동안 알림 대기(`hud.introQ`), 게임 저장 버튼은 언어 선택 아래(`.exportbtn`), 내 캐릭터 위 현상금 마름모(`bountyDiamond`), 영혼 교환은 T로 조준 켜기·LMB 발사(`e.swapAim`), 지뢰밭 위험 표시 강화·점프대 착지와 안 겹침(`padClash`), 장난감 총 드물게·1/50 미사일, 비행기 출발 2.5초 뒤 강하(`PLANE_HOLD` 1초(v6.6.6), `planeReady`), 익사는 자기장과 구분(`opt.drown`), 뮤테이터 아이콘 두 줄·맵 코드 숨김
- **v6.6.1** 주운 총은 빈 탄창(`unloadGun`: 버리면 탄은 가방으로), 사망 카메라(`game.camRag`, `liveKillerOf`: 래그돌 → 살아 있는 처치자 사슬), 관전 배속(`SPEC_SPEEDS`, `cycleSpecSpeed`, SHIFT)·LMB 선택, 시작 안내 한 줄씩 위쪽(`INTRO_ROW_T`), 회복 중 문구(`drawHealing`), 처음만 보이는 안내(`firstHint`/`fadeHint`), 섬광 범위 320·가림(`flashBlock`), 투척 속도(`THROW_K`), 호버크래프트 땅 위 같은 속도
- **v6.6.0** 스태미나 단계(`STAM.caps` 60/80/100, `e.stamLv`, `stamCap`/`setStamLv`, 부스트 아이템으로 상승 `refillStamina(e, true)`, 부스트 소진 시 하강 `boostRanOut`, 체력 20 미만이면 1단계), 유도미사일 발사 지점 벽 처리(`mslSpawnPt`)·낮은 물체 충돌(`mslBlock`), 차량 침수 가라앉기(`sinkVehicle`, `v.sunk`, `updateSinking`), 착지 끼임 해소(`unstickVehicle`), 감시탑 뛰어내리기(`towerLeap`, 2.5D만), 시작 안내 카드(`hud.intro`, `drawMatchIntro`), 총 다루는 소리 크게(`HANDLING`), '독가스' 문구 삭제(사망 원인 라벨은 '자기장'), 훈련장 J(`trNewCharacter`), HTML 내보내기(`PAGE_HTML`, `exportGameHtml`)
- **v6.5.0** 궤도 레이저 관제소(`05i_uplink.js`: 군사기지 `command` 건물, 지도 선택→4배 확대→LMB 누르는 동안 조종, 8초·초당 45·실내 절반·재충전 90초, 봇 `aiUplinkPlan`), 경고 판 쌓기(`09e_hud_tac.js`: `hudWarnSlot`, 드론·락온·미사일·레이저 화면), 훈련장 확장(`07h_training2.js`: 랠리·점프 코스 기록, 지뢰 트랙, 차량 사격장, 30초 사격 도전, 기록 `Store 'trBest'`), 봇 사거리 판단(`aiRangeResponse`, `aiHealSafe`, 추격 `aiPursuePlan`), 수색 지점이 가구와 안 겹침(`cacheSpot`), 리볼버 그림(`drawRevolverIcon`)
- **v6.4.7** 치트 해금 연속 3번 클릭·`~` 아이콘, 탭 제목 `HTMLsurviv v버전`, 스태미나 빨리 닳고 빨리 참·원 축소, 물에 잠기는 고리, 이모트 삭제, 자국 3분 뒤 1분간 사라짐(`DECAL_LIFE`), 2D SPACE 두 번째부터 안내(`hopHintTap`), 사일로 조작 노출 없음(`siloExposed`는 금고실 경보만)
- **v6.4.6** 봇 전술 AI(`06c_ai_brain.js`, 난이도별 `DIFF.iq`), 쏠 방향이 막히면 사격 안 함(벽 사격 버그), 자기장 경계 왕복 방지(`ai.zoneLatch`, `zoneOutward`), 파일명에서 `-opus5.5` 제거
- **v6.3.0** 지형 5종(쌍둥이 섬=배로만 건너는 먼 두 섬 `T`, 군도 `A`; `world.nMajor`/`majors`/`isle.cores`, `isMajor`, 여러 섬이면 건물 기준 −1), 가는 땅 깎기(`chamfer`), 강은 호수→바다(`genRiver`, 호수 `river: true`), 도로 줄 당기기(`pullString`)·도로망 합류(`joinNetwork`)·해협 다리(`seaGap`, `bridges.sea`), 새 총 6종(`burst`/`rico`/`silent`/`free`·`toy`/`vehMul`·`objMul`), 반동 `kick`(`KICK`), 무장 차량(`05h_vehwpn.js`: `VEH_WPN`, 탑재 탄 `v.load` + 운전자 탄약, 미사일 락온 `vlock`, 봇 `aiVehCombat`/`aiArmedVehicle`), 장갑차(`armor`, 무게 3 이상은 천천히도 밀고 지나감), 감자 모드(`07g_potato.js`, 감자는 섬 생성 뒤 `genPotatoes`)
- **v6.2.2** 대형 수송기 그래픽(`planeFuse/planeWing/planeTail`, `PLANE_ENG`), 래그돌이 멈춘 뒤 결과 화면(최대 6초 대기)
- **v6.2.1** 연속 플레이 알림(15분마다, `tickPlayTime`, `#playTime`), 사람 젖은 발자국(`wetFeet`), 깊은 물 차량 즉시 침수, 사망 시 아이템 더 넓게 흩어짐
- **v6.2.0** 자동 줍기 토글(`settings.autoLoot`), 지뢰밭 시작 CAS·수류탄 지뢰 정리(유폭 0.8), 기총 소사 0.6초, 사망 카메라가 래그돌 추적(`e.rag`), 일시정지 뮤테이터 설명 툴팁, 치트 해금은 버전 3번
- **v6.1.0** 하구(`carveEstuaries`), 2.5D 전용 점프, 충격파 개편(2~3겹·맵 전체·거리 감쇠 `shockPower`·5초 예고 `drawShockWarning`), 창문·점프 전용 구역, 탄도 미사일 비율 피해(`SILO.outRate/inRate`, `explode` `flat`), 낙하 피해 강화, 깊은 바다 익사(`drownTick`)·차량 침몰, 지뢰밭 봇 회피, G 길게 눌러 쿠킹(`startCook(e, true)`), 결과 화면 스탯(순위 삭제), 아이템 단계(`LOOT_LV`, `game.lootK`, `matchLootK`: 쉬움 +1/어려움 −1, 커스텀은 `settings.loot`)
- **v5.8.0** 미사일 사일로(맵당 1~2곳, 미사일 2발, 지도에서 표적 선택, 회피 불가·실내 80%, 조작자 노출), 부서지는 가로등·폐차·가전(연기→불→폭발), 지프 충돌 파괴, 차량 침수·물 자국, 수송기 그래픽
- **v5.7.1** 통계 화면 개편(등급 `statScore`, 추세·도넛·순위 분포·활동·개인 기록, 새 통계 필드는 `emptyStats`에 추가), 순위표 현상금 표시, "다시 플레이"
- **v5.7.0** 차량 연료(`FUEL`, `rollFuel`, 주유기 `pumpNear`, 봇 주유), 연료 비례 폭발, 차량 계기판(`drawVehicleDash`), 낙하 계기판(`drawAltimeter`, m/s, 피해 30 이상이면 빨강), 충격파 경고·빨간 고리
- **v5.6.2** E키 삭제(F로 통합), LMB/RMB 표기, 공중 하차 낙하산, 지뢰 자폭·위장·사격 규칙(`mineShootable`), X 회복 취소, 슬롯 배경 진행도
- **v5.6.0** 충격파 뮤테이터(`07b_events.js` `SHOCK`), 지뢰밭 뮤테이터(`genMinefields`, 지뢰 공간 색인 `minesNear`), 근접 무기 6종(`MELEE` anim/backstab/bleed), 자동 조준기(`aimbotAngle`), 영혼 교환 추적(`swapTarget`), 낮은 엄폐물 넘는 투척(`throwBlockFilter`), 미니 순위표, 그래픽 단계(`GFX_LEVELS`, 자동은 내리기만 함)
- **v5.4.0** Tab 순위표, 착지 보호막, 비행기 빨리 감기, 광속전 뮤테이터, CAS·추적탄·달리기·섬광 밸런스, 가로등 위치 수정
- **v5.3.0** 메인 바로 시작(클래식/뮤테이션), 실내 확대, 스코프 축소, 영어 봇 이름, 치트 클릭 배치·관전·빙의
- UI 디자인 기준 (v5.5): 그라데이션·반사·블러 없음, 모서리 3~4px, 얇은 1px 선, 색은 기능에만 (노랑=주요 실행, 보라=뮤테이션/뮤테이터, 빨강=위험, 초록=확인). 글자로 된 버튼(복사·이전/다음 등)은 `iconbtn` + 툴팁. HUD 판은 `panel()`이 모서리를 4px로 제한한다.
- 점프는 2.5D 시점일 때만 모두(봇 포함) 가능하다 (`hopAllowed`). 충격파 뮤테이터에서도 마찬가지 (v6.1).
- 테스트 하네스는 주차 위치(맵 구석·왼쪽 위 줄)의 봇이 익사하지 않도록 `drownTick`을 덮어쓴다.
- 맵 코드 비트 순서는 `MUT_IDS`가 정한다 (v7.0). 새 뮤테이터는 `MUT_IDS` 맨 뒤에만 추가한다. `MUTATORS`는 화면에 보이는 순서라 자유롭게 둬도 된다.
- 특수 장비 키는 E (v7.0, 그래플 조준 포함). T는 비어 있다. B는 점착 C4 기폭 전용 (훈련장에서도).
- 빌드는 `tools/strip.js`(espree 토큰 기준)로 주석·들여쓰기·필요 없는 공백을 없앤다. 토큰열과 줄바꿈 위치가 원본과 같은지 검사하고, 다르면 원본을 쓴다. 그래서 `dist/game.js`의 줄 번호는 소스와 다르다 (디버깅은 `--raw`).
- 바다: 섬 생성 중 땅 판정은 `coastDist`(땅 +, 바다 −)로 한다. 건물·장애물 배치 함수(`buildingFits`, `circleFree`, `rectFree`)가 해안을 피한다. 배는 `waterUnder`(다리 무시), 사람은 `inWater`(다리 위는 땅).
- 미니건은 `GUNS.minigun`(`mount: true`)이라 `GUN_KEYS`에서 빠진다 (전리품·무기고·치트 목록에 안 나옴).
- 지뢰를 순회할 때는 `mines` 전체 대신 `minesNear`/`minesInRect`를 쓴다 (지뢰밭은 수백 개). `mines`를 바꾸면 `mineDirty()`.
- "3D"라는 말은 쓰지 않고 항상 "2.5D"로 표기한다 (사용자 요청, 앞으로도 적용).
