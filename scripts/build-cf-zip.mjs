#!/usr/bin/env node
/**
 * Build a CurseForge-importable pack zip: manifest.json + modlist.html + overrides/ at the top level,
 * with the first-party jars from local-mods/ copied into overrides/mods/.
 *
 * Usage:
 *   node scripts/build-cf-zip.mjs
 *   SKYLORE_LOCAL_MODS=/path/to/jars node scripts/build-cf-zip.mjs
 * Writes: dist/Skylore-<manifest version>.zip (needs the `zip` command)
 *
 * Test-only jars (Marionette) are never packed.
 * Pack-default keybinds are refreshed from the Dev instance first (scripts/export-keybinds.mjs),
 * and the build stops if ` is bound to anything but the AR Menu or Default Options is missing.
 * Every AR Menu submenu gets a Back slice (scripts/ezactions-back-buttons.mjs).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkKeybinds, exportKeybinds } from './export-keybinds.mjs';
import { ensureBackButtons } from './ezactions-back-buttons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const LOCAL_MODS = process.env.SKYLORE_LOCAL_MODS || path.join(REPO, 'local-mods');
const EXCLUDE_JAR_SUBSTR = ['marionette'];

const DEFAULT_OPTIONS_PROJECT = 232131;

const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'manifest.json'), 'utf8'));
if (!manifest.files.some((f) => f.projectID === DEFAULT_OPTIONS_PROJECT)) {
  console.error('manifest.json is missing Default Options (CF 232131); pack keybinds would not apply');
  process.exit(1);
}
try {
  exportKeybinds();
  checkKeybinds();
  for (const f of ensureBackButtons()) console.log(`added AR Menu Back slices to ${f}`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'skylore-zip-'));

fs.copyFileSync(path.join(REPO, 'manifest.json'), path.join(stage, 'manifest.json'));
fs.copyFileSync(path.join(REPO, 'modlist.html'), path.join(stage, 'modlist.html'));
fs.cpSync(path.join(REPO, 'overrides'), path.join(stage, 'overrides'), {
  recursive: true,
  filter: (src) => path.basename(src) !== '.gitkeep',
});

const modsDir = path.join(stage, 'overrides', 'mods');
fs.mkdirSync(modsDir, { recursive: true });
const jars = fs.existsSync(LOCAL_MODS)
  ? fs.readdirSync(LOCAL_MODS).filter((n) => n.endsWith('.jar'))
  : [];
for (const jar of jars) {
  if (EXCLUDE_JAR_SUBSTR.some((s) => jar.toLowerCase().includes(s))) {
    console.log(`skip ${jar}`);
    continue;
  }
  fs.copyFileSync(path.join(LOCAL_MODS, jar), path.join(modsDir, jar));
  console.log(`bundle ${jar}`);
}
if (!jars.length) console.warn(`no jars in ${LOCAL_MODS}; first-party mods will be missing`);

const out = path.join(REPO, 'dist', `Skylore-${manifest.version}.zip`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-q', '-X', out, 'manifest.json', 'modlist.html', 'overrides'], {
  cwd: stage,
  stdio: 'inherit',
});
fs.rmSync(stage, { recursive: true, force: true });
console.log(`wrote ${path.relative(REPO, out)} (${manifest.files.length} CurseForge mods)`);
