// Every file of the game can at least be read: a name declared twice in game.js stops the game before the menu, and no other quick test loads that file
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const at = fileURLToPath(new URL('../game/', import.meta.url));
test('every file of the game parses', () => { for (const f of readdirSync(at).filter(f => f.endsWith('.js'))) { const r = spawnSync(process.execPath, ['--check', at + f], { encoding: 'utf8' }); assert.equal(r.status, 0, `${f}: ${r.stderr}`); } });
