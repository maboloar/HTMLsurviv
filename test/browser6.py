import os
import asyncio, json
from playwright.async_api import async_playwright
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'htmlsurviv.html'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots') + '/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 900}, device_scale_factor=1)
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'PAGEERROR: {e}'))
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        await pg.click('#langEn'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v3_01_menu_en.png')
        await pg.click('#playBtn'); await pg.wait_for_timeout(300)
        await pg.click('#mode_custom'); await pg.click('#mut_night'); await pg.click('#terr_volcano')
        await pg.screenshot(path=OUT + 'v3_02_setup_en.png')
        await pg.click('#langKo') if await pg.is_visible('#langKo') else None
        await pg.click('#setupGo')
        await pg.wait_for_function('!game.demo && plane && world.special === "volcano"', timeout=30000)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=OUT + 'v3_03_plane_volcano.png')
        await pg.evaluate('''() => { for (const e of entities) { e.state = 'ground'; } plane = null; const V = world.volcano; player.x = V.x + 520; player.y = V.y + 140; resolveEntity(player); cam.x = player.x; cam.y = player.y; player.invulnT = 1e9; zone.t = 9999; game.view3d = true;
          player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.slot = 0; player.inv.ammo['556'] = 90; }''')
        await pg.mouse.move(1100, 300)
        await pg.wait_for_timeout(2000)
        await pg.screenshot(path=OUT + 'v3_04_volcano_night_3d.png')
        await pg.evaluate('() => { MUT.night = false; game.eruptT = 0.01; }')
        await pg.wait_for_timeout(2200)
        await pg.screenshot(path=OUT + 'v3_05_volcano_erupt.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v3_06_pause.png')
        await pg.keyboard.press('Escape')
        # 호수 섬 + 폭풍
        await pg.evaluate('() => { showScreen("pause", false); }')
        await pg.evaluate('() => startGame("ABCDEF-L-2")')
        await pg.wait_for_function('!game.demo && world.special === "lake" && plane', timeout=30000)
        await pg.evaluate('''() => { for (const e of entities) e.state = 'ground'; plane = null; const R = world.ring; const br = world.bridges.find(b => dist(b.x, b.y, R.x, R.y) > R.r0 - 50); player.x = br.x; player.y = br.y; cam.x = br.x; cam.y = br.y; player.invulnT = 1e9; zone.t = 9999; game.view3d = false; cam.scale = 0.5; }''')
        await pg.wait_for_timeout(2500)
        await pg.keyboard.press('KeyM'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v3_07_lake_map.png')
        await pg.keyboard.press('KeyM'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=OUT + 'v3_08_lake_storm.png')
        # 쌍둥이 섬 지도
        await pg.evaluate('() => startGame("QWERTY-T")')
        await pg.wait_for_function('!game.demo && world.special === "twin" && plane', timeout=30000)
        await pg.keyboard.press('KeyM'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + 'v3_09_twin_map.png')
        await pg.keyboard.press('KeyM')
        # 관전 HUD
        await pg.evaluate('''() => { for (const e of entities) { e.state = 'ground'; placeOnGround(e); } plane = null; hurt(player, 999, entities[3], 'AK-47'); }''')
        await pg.wait_for_function('game.overlayShown', timeout=10000)
        await pg.screenshot(path=OUT + 'v3_10_result.png')
        await pg.click('#specBtn'); await pg.wait_for_timeout(800)
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=OUT + 'v3_11_spectate.png')
        w1 = await pg.evaluate('game.spectate.name')
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(300)
        w2 = await pg.evaluate('game.spectate.name')
        print('spectate switch', w1, '->', w2)
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
