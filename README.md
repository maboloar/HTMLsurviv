# HTMLsurviv

A 2D/2.5D battle royale in a single HTML file. No install, no internet connection needed.

## Play

Download the [latest release](https://github.com/maboloar/HTMLsurviv/releases) and open it in a desktop browser. Playable in English and Korean.

## Features

- **A new island every match**, with five terrain types and shareable map codes
- **2D and 2.5D views**, switchable mid-match with `V`
- **Plenty of ways to fight**: guns, melee, explosives, drones, a grappling hook, even an orbital laser
- **Vehicles and boats**, from motorcycles to armored carriers
- **13 mutators**, including night, storms, minefields, and potato mode
- **Bots that think**: they take cover, set ambushes, and retreat when losing
- **Replays and a training ground**

All graphics are drawn on canvas and all sound is synthesized, with no external assets.

## Controls

| Key | Action |
|---|---|
| `WASD` / `Shift` | Move / sprint |
| Mouse / left click | Aim / fire |
| `R` | Reload |
| `F` | Pick up, enter vehicle, interact |
| `G` | Throw |
| `E` | Gadget |
| `M` | Map |

The full list is in the in-game menu.

## Build

```bash
python3 build.py --release
```
