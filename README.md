# Port Sundown

An open-world crime sandbox that runs in the browser. Three.js, plain ES modules, no build step.

## Play

Host the folder anywhere static (GitHub Pages works: Settings → Pages → Deploy from branch → `main` / root) or run it locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. It must be served over HTTP; opening `index.html` as a file will not work.

## What is in it

- **City:** 10×10 blocks across eight districts, a beach and pier, docks, and a canyon road in the hills. Day/night, rain, traffic signals.
- **Driving:** 15 vehicles including a motorbike and a helicopter. Drifting, body damage, fires, stunt ramps, drive-bys.
- **Combat:** 15 weapons, from fists to an RPG and a minigun. Aim, crouch, roll, headshots.
- **Police:** five wanted stars. Line-of-sight pursuit, arrests, roadblocks, tactical vans, a helicopter, soldiers.
- **Factions:** four crews with territory and respect. Start a turf war by dropping three members on their block; held blocks pay out.
- **Jobs:** 11 story-free contracts, 3 street races, taxi fares, car resale.
- **Heists:** jeweller, bank and casino, each with setups and a choice of partner.
- **The Marlin Casino:** blackjack, no-limit Texas hold'em against five opponents, slots. Play money only.

Progress saves to the browser's local storage.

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
| `js/missions.js` | Mission engine and all job content; add a job by adding an entry to `JOBS` |
| `js/cards.js`, `js/casino.js`, `js/interiors.js` | Card engines, table UI, walk-in interiors |

`npm test` checks layout, poker and blackjack. With a server on port 8123 and Playwright available, `node tools/e2e/autoplay.cjs repo h_bank race0` plays missions through the real engine.

See [CREDITS.md](CREDITS.md) for assets and licences.
