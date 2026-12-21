import os
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'htmlsurviv.html'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots') + '/'

TELE = '''(biome) => {
  const R = world.regions.find(r => r.biome === biome) || world.regions[0];
  let best = null;
  if (biome === 'city' || biome === 'military') {
    const bs = world.buildings.filter(b => b.region === R && b.roofStyle);
    const b = bs.find(b => b.type === (biome === 'city' ? 'office' : 'hangar')) || bs[0];
    if (b) { const d = b.doors.find(d => d.ny > 0) || b.doors[0]; best = { x: d.x + d.nx * 70, y: d.y + d.ny * 70 }; }
  }
  if (!best) for (let i = 0; i < 300; i++) { const p = randInCircle(R.cx, R.cy, 700); if (!inWater(p.x, p.y) && !circleBlocked(p.x, p.y, 24) && !buildingAt(p.x, p.y)) { best = p; break; } }
  player.x = best.x; player.y = best.y; player.vx = player.vy = 0; cam.x = player.x; cam.y = player.y;
  for (const e of entities) if (e !== player && e.alive && dist(e.x, e.y, player.x, player.y) < 900) { e.x = 200 + e.id * 30; e.y = 150; }
  player.hp = 100; player.invulnT = game.time + 9999;
  return R.name;
}'''

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True, args=['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 900}, device_scale_factor=1)
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'PAGEERROR: {e}'))
        await pg.goto(URL)
        await pg.wait_for_timeout(3000)
        await pg.screenshot(path=OUT + 'v2_01_menu.png')
        await pg.click('#tabNew'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + 'v2_01b_menu_new.png')
        await pg.click('#playBtn'); await pg.wait_for_timeout(200); await pg.click('#mode_classic'); await pg.click('#setupGo')
        await pg.wait_for_function('!game.demo && plane', timeout=20000)
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + 'v2_02_plane.png')
        await pg.keyboard.press('KeyM'); await pg.wait_for_timeout(400)
        await pg.screenshot(path=OUT + 'v2_03_fullmap.png')
        await pg.keyboard.press('KeyM')
        await pg.wait_for_function('plane && plane.t >= plane.tIn', timeout=30000)
        await pg.keyboard.press('Space')
        await pg.wait_for_timeout(1800)
        await pg.screenshot(path=OUT + 'v2_04_parachute.png')
        await pg.wait_for_function('player.state === "ground"', timeout=30000)
        # 장비 지급
        await pg.evaluate('''() => { player.inv.guns[0] = { id: 'm416', mag: 30, reloadT: 0, reloadMax: 1 }; player.inv.guns[1] = { id: 'javelin', mag: 1, reloadT: 0, reloadMax: 1 };
          player.inv.ammo['556'] = 120; player.inv.ammo.msl = 3; player.inv.helmet = 2; player.inv.vest = 2; player.inv.pack = 2; player.inv.gadget = { id: 'swap', n: 1 }; player.slot = 0; player.inv.bandage = 5; player.inv.medkit = 1; zone.t = 9999; zone.state = 'wait'; }''')
        shots = []
        for biome in ['city', 'military', 'port', 'farm', 'desert', 'snow', 'forest']:
            name = await pg.evaluate(TELE, biome)
            await pg.evaluate('game.view3d = false')
            await pg.wait_for_timeout(1300)
            await pg.screenshot(path=OUT + f'v2_10_{biome}_2d.png')
            await pg.evaluate('game.view3d = true')
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=OUT + f'v2_11_{biome}_3d.png')
            shots.append(name)
        print('regions', shots)
        # 건물 내부 (컷어웨이)
        await pg.evaluate('''() => { const b = world.buildings.find(b => b.type === 'apartment') || world.buildings.find(b => b.type === 'house'); player.x = b.x + b.w / 2; player.y = b.y + b.h / 2 + 10; resolveEntity(player); cam.x = player.x; cam.y = player.y; return b.type; }''')
        await pg.wait_for_timeout(1300)
        await pg.screenshot(path=OUT + 'v2_12_interior_3d.png')
        await pg.evaluate('game.view3d = false'); await pg.wait_for_timeout(1300)
        await pg.screenshot(path=OUT + 'v2_13_interior_2d.png')
        # 감시탑 + 자벨린 락온
        await pg.evaluate('''() => { const t = world.towers[0]; player.x = t.ladder.x; player.y = t.ladder.y; climbTower(player, t); cam.x = player.x; cam.y = player.y;
          const bot = entities.find(e => e !== player && e.alive); bot.x = t.x + 520; bot.y = t.y + 180; bot.ai.think = 999; bot.moveX = bot.moveY = 0; window.__bot = bot; equip(player, 1, true); player.deployT = 0; game.view3d = true; }''')
        await pg.wait_for_timeout(1400)
        await pg.evaluate('''() => { const s = worldToScreen(__bot.x, __bot.y, 36); mouse.x = s.x; mouse.y = s.y; }''')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + 'v2_14_tower_lock_3d.png')
        await pg.evaluate('() => { player.fireCd = 0; fireWeapon(player); }')
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + 'v2_15_missile.png')
        await pg.wait_for_timeout(1200)
        await pg.evaluate('() => { descendTower(player); equip(player, 0, true); }')
        # 이벤트
        await pg.evaluate(TELE, 'plains')
        await pg.evaluate('() => { game.view3d = true; for (const e of entities) e.kills = 0; player.kills = 6; startLaser(); laser.warn = 0.01; startBalloon(); balloons[0].x = player.x + 320; balloons[0].y = player.y - 120; startMeteors(); }')
        await pg.wait_for_timeout(2600)
        await pg.screenshot(path=OUT + 'v2_16_events_3d.png')
        await pg.evaluate('game.view3d = false')
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path=OUT + 'v2_17_events_2d.png')
        await pg.evaluate('() => { laser = null; game.meteorShower = null; meteors.length = 0; }')
        # 드론
        await pg.evaluate('() => { player.inv.gadget = { id: "drone", n: 1 }; player.gadgetCd = 0; useGadget(player); }')
        await pg.keyboard.down('KeyD'); await pg.wait_for_timeout(1200); await pg.keyboard.up('KeyD')
        await pg.screenshot(path=OUT + 'v2_18_drone.png')
        await pg.keyboard.press('KeyT'); await pg.wait_for_timeout(300)
        # 차량 + 경사로
        await pg.evaluate('''() => { const r = world.ramps[0]; const v = makeVehicle('sports', r.x - Math.cos(r.a) * 300, r.y - Math.sin(r.a) * 300, r.a); vehicles.push(v); player.x = v.x; player.y = v.y; enterVehicle(player, v); v.vx = Math.cos(r.a) * 450; v.vy = Math.sin(r.a) * 450; v.fwd = 450; cam.x = v.x; cam.y = v.y; game.view3d = true; window.__v = v; }''')
        await pg.keyboard.down('KeyW')
        for i in range(30):
            await pg.wait_for_timeout(60)
            z = await pg.evaluate('__v.z')
            if z > 25: break
        await pg.screenshot(path=OUT + 'v2_19_car_jump.png')
        await pg.keyboard.up('KeyW')
        await pg.wait_for_timeout(1500)
        await pg.evaluate('() => { if (player.vehicle) exitVehicle(player); }')
        # 일시정지 메뉴
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        await pg.screenshot(path=OUT + 'v2_20_pause.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # 성능: render/update 시간
        perf = await pg.evaluate('''() => {
          const out = {};
          for (const mode of [false, true]) {
            game.view3d = mode; P3.phi = mode ? PHI3 : 0; updateTilt(0, player);
            let tr = 0, tu = 0, th = 0;
            for (let i = 0; i < 90; i++) { const a = performance.now(); update(1/60); const b = performance.now(); render(1/60); const c = performance.now(); drawHUD(); const d = performance.now(); tu += b - a; tr += c - b; th += d - c; }
            out[mode ? '3d' : '2d'] = { update: +(tu / 90).toFixed(2), render: +(tr / 90).toFixed(2), hud: +(th / 90).toFixed(2) };
          }
          out.tiles = tileCache.size;
          return out; }''')
        print('perf ms/frame', json.dumps(perf))
        fps = await pg.evaluate('''() => new Promise(r => { let n = 0; const t0 = performance.now(); function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / ((performance.now() - t0)/1000)); } requestAnimationFrame(f); })''')
        print('ingame fps (headless swiftshader)', round(fps, 1))
        print('\n'.join(errs) or 'no console errors')
        await b.close()
asyncio.run(main())
