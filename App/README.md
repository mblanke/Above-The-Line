# The Windows app

The game from `Prototype/game` in its own window. It plays with no internet, no browser and no Python, and always asks Windows for the graphics card.

| Command (in `App`) | Does |
|---|---|
| `npm install` | Once |
| `npm start` | Runs the app from the source |
| `npm test` | Checks that nothing is loaded from the internet, and that files come only from the game and the ground folder |
| `npm run test:app` | Starts the app, flies with a pretend X56, restarts it. Without a graphics card set `ATL_SOFTWARE=1` |
| `npm run dist` | Makes `out/AboveTheLines-Setup-<version>.exe`. On Linux or a Mac use `npm run dist:linux`, which does without Wine |

- `stage.mjs` copies the game and the parts of three.js it uses into `stage/`. It stops if the game asks for anything on the internet, so new fonts, scripts or pictures must be files in `Prototype/game`.
- `shell/` is the app: `main.cjs` (window), `files.cjs` (where files come from), `app-menu.js` (ground folder, full screen, quit).
- **Updates.** Every merge to main that touches the game is built on GitHub's Windows machine, installed as an update over an older version, and flown. If that passes it is published on the [`windows` release](https://github.com/mblanke/Above-The-Line/releases/tag/windows), numbered 0.3.<run>. The installed game looks there at the start and every half hour, and puts a newer one in when you quit, or at once from the button in the menu. Settings has a switch to turn it off. This is in `shell/update.cjs`. What it did, and when, is in `updates.json` in the saves folder, the last 100 lines, on that computer only (`shell/updatelog.cjs`): look there first when an installed game is not the newest.
- It looks at once at the start and after every flight. No fetch begins during a flight (the page says so with `atlApp.flying(true or false)`), but one already under way runs to its end. The front page, the pause page and the pages after a flight show how far it is, then a button that restarts with it. It never restarts by itself.
- `atlApp.smooth(line)` keeps the last 200 flights' smoothness in `smooth.json` in the saves folder, on that computer only (`shell/smooth.cjs`).
- **A friend.** When the player opens or joins a fight with a friend, the app talks straight to that friend's computer over UDP (`shell/friend.cjs`, `wire.cjs`, `code.cjs`, `router.cjs`). Updates and this are the only two things that use the internet. See `docs/online.md`.
- `test/update.cjs` is the update test. It needs Windows and an installed older build.
- **Measured ground** (8.7 GB) is not in the installer. The app looks in `ground` beside the program and in `atl-terrain` at the top of drives C to H; otherwise pick the folder in the menu.
- Saves and settings are in `%APPDATA%\Above the Lines` and survive an uninstall. They are separate from the browser version's.
- The installer is **not signed**, so Windows SmartScreen warns the first time.
- Stick: `Prototype/game/stick.js`. The X56's USB numbers, axes and resting hat were read from a real one, and its stick's buttons are sourced. Which way its throttle and thumb stick count, and its throttle's buttons, are estimates. Its throttle sends nothing until it is touched.
