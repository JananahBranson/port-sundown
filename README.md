# Port Sundown

An open-world crime sandbox that runs in the browser. Three.js, plain ES modules, no build step.

## Play on Windows (recommended)

1. Download `PortSundown-Windows.zip` from the Releases page.
2. Right-click it, choose **Extract All**, and open the `Port Sundown` folder.
3. Run `Port Sundown.exe`. The build is not code-signed, so Windows may show "Windows protected your PC" the first time: choose **More info**, then **Run anyway**.

It runs fully offline and starts at high quality. F11 toggles fullscreen.

The zip is built by the **Windows build** workflow (Actions tab → Run workflow), or locally:

```bash
npm i --no-save @electron/packager@20.3.1 && node desktop/build.mjs dist
```

## Play in a browser

Host the folder anywhere static (GitHub Pages works: Settings → Pages → Deploy from branch → `main` / root) or run it locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. It must be served over HTTP; opening `index.html` as a file will not work.

| Quality | Downloads about | Notes |
|---|---|---|
| Low | 45 MB | Phones and weak laptops |
| Medium (web default) | 150 MB | 1K surfaces, scanned props |
| High (Windows default) | 650 MB | 2K surfaces, HD people, ambient occlusion |
| Ultra | 750 MB | Bigger crowds, sharper shadows |

Low-resolution surfaces load first and the sharp ones replace them while you play.

## What is in it

- **World:** 200 blocks in 13 districts, a 234 m mountain, two canyon roads, beaches, docks, a stadium, and an airport island across a bridge. Day/night, rain, traffic signals.
- **Vehicles:** 20 to drive or fly, including a plane, a helicopter, a motorbike, a bus and a limo. Drifting, body damage, stunt ramps, parachute.
- **Combat:** 15 weapons, from fists to an RPG and a minigun.
- **Police:** five wanted stars. Line-of-sight pursuit, arrests, roadblocks, tactical vans, a helicopter, soldiers.
- **Factions:** four crews with territory and respect. Held blocks pay out.
- **Jobs:** 14 contracts, 5 street races, taxi fares, car resale.
- **Heists:** jeweller, bank and casino, each with setups and a choice of partner.
- **The Marlin Casino:** blackjack, no-limit Texas hold'em, slots. Play money only.
- **The Velvet Room:** a nightclub with a stage show, dance floor, bar, VIP booths and a DJ who takes requests. You can buy it.

Progress saves on your own machine.

## Controls

| Key | Action |
|---|---|
| WASD, mouse | Move or drive, look |
| Left / right click | Fire / aim |
| Shift, Space, C | Sprint, jump or handbrake, crouch |
| F / E | Enter vehicle / interact |
| Tab, 1–8, scroll | Weapons |
| M / T | Map / phone |
| Q / H / V | Radio / horn / camera |

Gamepads work. Touch controls appear on phones.

## Code

| File | Role |
|---|---|
| `js/city.js` | Layout, collision, road graph (no rendering) |
| `js/world.js`, `js/sky.js` | City meshes and shaders, sky and weather |
| `js/carmodels.js`, `js/vehicles.js`, `js/traffic.js` | Car bodies, physics, drivers |
| `js/chars.js`, `js/actors.js`, `js/player.js` | Animation and IK, pedestrian AI, the player |
| `js/police.js`, `js/factions.js`, `js/weapons.js` | Wanted system, gangs, combat |
| `desktop/` | Windows wrapper and packaging |
| `js/ao.js` | Ambient occlusion |
| `js/missions.js` | Mission engine and all job content; add a job by adding an entry to `JOBS` |
| `js/cards.js`, `js/casino.js`, `js/interiors.js` | Card engines, table UI, walk-in interiors |

`npm test` checks layout, poker and blackjack. With a server on port 8123 and Playwright available, `node tools/e2e/autoplay.cjs repo h_bank race0` plays missions through the real engine.

See [CREDITS.md](CREDITS.md) for assets and licences.
