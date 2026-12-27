# The Windows app

The game from `Prototype/game` in its own window. It needs no internet, no browser and no Python, and always asks Windows for the graphics card.

| Command (in `App`) | Does |
|---|---|
| `npm install` | Once |
| `npm start` | Runs the app from the source |
| `npm test` | Checks that nothing is loaded from the internet, and that files come only from the game and the ground folder |
| `npm run test:app` | Starts the app, flies with a pretend X56, restarts it. Without a graphics card set `ATL_SOFTWARE=1` |
| `npm run dist` | Makes `out/AboveTheLines-Setup-<version>.exe`. On Linux or a Mac use `npm run dist:linux`, which does without Wine |

- `stage.mjs` copies the game and the parts of three.js it uses into `stage/`. It stops if the game asks for anything on the internet, so new fonts, scripts or pictures must be files in `Prototype/game`.
- `shell/` is the app: `main.cjs` (window), `files.cjs` (where files come from), `app-menu.js` (ground folder, full screen, quit).
- **Measured ground** (8.7 GB) is not in the installer. The app looks in `ground` beside the program and in `atl-terrain` at the top of drives C to H; otherwise pick the folder in the menu.
- Saves and settings are in `%APPDATA%\Above the Lines` and survive an uninstall. They are separate from the browser version's.
- The installer is **not signed**, so Windows SmartScreen warns the first time.
- Stick: `Prototype/game/stick.js`. The X56's USB numbers and axis order are sourced; the direction of its throttle and its buttons are estimates until tried on a real one.
