// Makes the Windows installer on Linux without Wine. electron-builder starts the half-made installer once, only so that it
// writes out its uninstaller; electron-builder can also read the uninstaller straight out of the file, so a stand-in named wine does that
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), lib = path.join(path.dirname(need.resolve('app-builder-lib/package.json')), 'out/targets/nsis/nsisUtil.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atl-wine-')), js = path.join(dir, 'read.cjs');
fs.writeFileSync(js, `const f = process.argv.find(a => a.endsWith('.exe')); require(${JSON.stringify(lib)}).UninstallerReader.exec(f, f.slice(0, -3) + '__uninstaller.exe').catch(e => { console.error(e); process.exit(1); });`);
fs.writeFileSync(path.join(dir, 'wine'), `#!/bin/sh\nexec "${process.execPath}" "${js}" "$@"\n`, { mode: 0o755 });
const r = spawnSync('npx', ['electron-builder', '--win', '--x64', '--publish', 'never'], { stdio: 'inherit', env: { ...process.env, PATH: dir + path.delimiter + process.env.PATH } }); fs.rmSync(dir, { recursive: true }); process.exit(r.status ?? 1);
