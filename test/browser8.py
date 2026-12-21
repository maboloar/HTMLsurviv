"""v5.0 실제 브라우저 확인: 메뉴 · 훈련장 · 새 투척물 · 스태미나 · 급강하 · 치트 · 타일 깜빡임"""
import os
import asyncio
from playwright.async_api import async_playwright
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'htmlsurviv.html'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots') + '/'
os.makedirs(OUT, exist_ok=True)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True, channel=os.environ.get('PW_CHANNEL') or None, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 900})
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: errs.append(f'PAGEERROR: {e}'))
        await pg.goto(URL); await pg.wait_for_timeout(2000)
        await pg.click('#langKo'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + 'v50_01_menu.png')
        # 숨은 치트 해금: 버전 ×3 → 로고 → HTML
        for sel in ['#verTag', '#verTag', '#verTag', '#logoS', '#logoS', '#logoH']:
            await pg.click(sel); await pg.wait_for_timeout(80)
        print('cheat unlocked', await pg.evaluate('settings.cheatUnlocked'))
        await pg.screenshot(path=OUT + 'v50_02_unlock.png')
        await pg.click('#playBtn'); await pg.wait_for_timeout(200)
        await pg.click('#mode_training'); await pg.wait_for_timeout(150)
        await pg.screenshot(path=OUT + 'v50_03_setup_training.png')
        await pg.click('#setupGo')
        await pg.wait_for_function('!!game.training && !game.paused', timeout=30000)
        await pg.wait_for_timeout(1500)
        await pg.mouse.move(800, 300)
        await pg.screenshot(path=OUT + 'v50_04_training_spawn.png')
        # 사격장으로 이동 + 사격
        await pg.evaluate('player.x = 4500; player.y = 4200; player.invulnT = 1e9;')
        await pg.wait_for_timeout(600)
        await pg.mouse.move(800, 120); await pg.mouse.down(); await pg.wait_for_timeout(1200); await pg.mouse.up()
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + 'v50_05_range.png')
        # 달리기 + 스태미나 휠
        await pg.keyboard.down('Shift'); await pg.keyboard.down('d'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=OUT + 'v50_06_sprint.png')
        await pg.keyboard.up('d'); await pg.keyboard.up('Shift')
        # 재장전 링
        await pg.evaluate('player.inv.guns[0].mag = 3; player.slot = 0; startReload(player);')
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + 'v50_07_reload.png')
        # 투척 미리보기: CAS
        await pg.evaluate("player.x = 5600; player.y = 4900; player.inv.cas = 1; player.slot = 3; player.throwType = 'cas'; player.casMode = 1;")
        await pg.mouse.move(800, 260); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + 'v50_08_cas_preview.png')
        await pg.mouse.down(); await pg.wait_for_timeout(300); await pg.mouse.up()
        await pg.wait_for_timeout(2600)
        await pg.screenshot(path=OUT + 'v50_09_cas_zone.png')
        await pg.wait_for_timeout(1800)
        await pg.screenshot(path=OUT + 'v50_10_cas_hit.png')
        # 지뢰밭 근처 + 지뢰 설치 미리보기
        await pg.evaluate("player.x = 5450; player.y = 5250; player.inv.mine = 3; player.throwType = 'mine'; player.slot = 3;")
        await pg.mouse.move(900, 450); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + 'v50_11_minefield.png')
        # 섬광탄
        await pg.evaluate("player.x = 4500; player.y = 4700; player.angle = 0; grenades.push({ type: 'flash', x: player.x + 120, y: player.y, vx: 0, vy: 0, z: 0, vz: 0, fuse: 0.05, owner: TRAIN.range, rot: 0, k: 3, age: 1 });")
        await pg.mouse.move(1100, 450)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v50_12_flash.png')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + 'v50_13_flash_after.png')
        # 위치추적
        await pg.keyboard.press('b'); await pg.wait_for_timeout(300); await pg.keyboard.press('b'); await pg.wait_for_timeout(300)
        await pg.evaluate("for (const b of TRAIN.bots) tagTarget(b, player); player.x = 4500; player.y = 4700;")
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + 'v50_14_tracker_arrows.png')
        await pg.keyboard.press('m'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v50_15_training_map.png')
        await pg.keyboard.press('m')
        # 치트 패널
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v50_16_pause_cheat.png')
        await pg.click('#cheatChk2'); await pg.wait_for_timeout(100)
        await pg.click('#cheatOpen'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v50_17_cheat_panel.png')
        await pg.click('#cheatPanel button[data-t="esp"]'); await pg.click('#cheatPanel button[data-t="aiDebug"]'); await pg.click('#cheatPanel button[data-t="fps"]')
        await pg.evaluate("player.x = 5600; player.y = 3300;")
        await pg.wait_for_timeout(800)
        await pg.screenshot(path=OUT + 'v50_18_cheat_esp.png')
        await pg.keyboard.press('Backquote'); await pg.wait_for_timeout(200)
        # 일반 경기: 급강하 고도계
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate("settings.mode = 'classic'; cheatSet(false);")
        await pg.click('#restartBtn') if False else None
        await pg.evaluate("startGame()")
        await pg.wait_for_function('!game.demo && !game.training && plane && !game.paused', timeout=30000)
        await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        await pg.keyboard.down('Shift'); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=OUT + 'v50_19_dive.png')
        await pg.keyboard.up('Shift')
        # 지도 빠르게 이동: 타일 깜빡임 확인
        await pg.evaluate("for (const e of entities) { if (e.state !== 'ground') { e.state = 'ground'; placeOnGround(e); } } plane = null; player.invulnT = 1e9;")
        bad = await pg.evaluate('''async () => {
          let fall = 0; const t0 = performance.now();
          for (let i = 0; i < 60; i++) { player.x = 1500 + (i * 137) % 6000; player.y = 1500 + (i * 211) % 6000; cam.x = player.x; cam.y = player.y; cam.scale = [1, 0.35, 0.6, 0.2, 1.2][i % 5]; await new Promise(r => requestAnimationFrame(r)); }
          return { ms: performance.now() - t0, tiles: tileCache.size };
        }''')
        print('fast moves', bad)
        await pg.screenshot(path=OUT + 'v50_20_after_moves.png')
        print('errors', errs[:10])
        await b.close()

asyncio.run(main())
