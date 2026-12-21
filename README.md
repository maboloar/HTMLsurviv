# HTMLsurviv

HTML 파일 하나로 실행되는 배틀로얄 게임. 설치할 것 없이 `releases/htmlsurviv-v4.1.0-opus5.5.html`을 브라우저로 열면 바로 플레이할 수 있다.

- 9km 섬, 8개 지역, 특수 지형(쌍둥이 섬·호수 섬·화산 지대), 2D/3D 시점
- 모드: 클래식 · 뮤테이션 · 커스텀 · 오늘의 맵. 맵 코드로 같은 섬을 공유할 수 있다
- 차량, 감시탑, 점프대, 추적 미사일, 영혼 교환기, 도탄, 이벤트, 현상금
- 한국어 / English

## 개발
```bash
python3 build.py            # dist/htmlsurviv.html
python3 build.py --release  # releases/htmlsurviv-v<버전>-opus5.5.html
npm install && npm test
```
작업 규칙과 구조는 `CLAUDE.md`를 볼 것.
