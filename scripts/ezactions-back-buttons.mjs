#!/usr/bin/env node
/**
 * Adds a Back slice as the first item of every AR Menu (EZ Actions) submenu.
 *
 * Back runs the client command /skylore_radial_back [parent bundle id], registered by
 * overrides/kubejs/client_scripts/ezactions_back.js, which reopens the menu one level up.
 * Right-click still goes back too; the slice makes it visible.
 *
 * Idempotent: existing Back slices are rebuilt, so moving a submenu in Dev and re-running
 * keeps every Back pointing at its real parent. build-cf-zip.mjs runs it on every build.
 *
 * Usage: node scripts/ezactions-back-buttons.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const DIR = path.join(REPO, 'overrides', 'config', 'ezactions');
export const MENU_FILES = ['menu.json', 'skylore_menu.json'].map((f) => path.join(DIR, f));

const BACK_PREFIX = 'skylore_back__';

/** Back slice for a submenu whose parent bundle is `parent` (null: the top of the AR Menu). */
function backItem(bundle, parent) {
  return {
    id: BACK_PREFIX + bundle.id,
    title: 'Back',
    note: parent ? `Back to ${parent.title}` : 'Back to the AR Menu',
    icon: 'minecraft:arrow',
    locked: true,
    action: {
      type: 'COMMAND',
      command: parent ? `skylore_radial_back ${parent.id}` : 'skylore_radial_back',
      delayTicks: 0,
      cycleCommands: false,
    },
  };
}

/** Rebuilds Back slices in place; `parent` is the bundle that holds `items` (null at the top). */
function addBacks(items, parent, grandparent) {
  const kept = items.filter((it) => !String(it.id || '').startsWith(BACK_PREFIX));
  for (const it of kept) {
    if (Array.isArray(it.children)) it.children = addBacks(it.children, it, parent);
  }
  if (!parent) return kept; // the top level has nothing to go back to
  return [backItem(parent, grandparent), ...kept];
}

export function withBackButtons(menu) {
  return addBacks(menu, null, null);
}

/** Returns the files that changed (or would change with check=true). */
export function ensureBackButtons({ check = false } = {}) {
  const changed = [];
  for (const file of MENU_FILES) {
    if (!fs.existsSync(file)) continue;
    const before = fs.readFileSync(file, 'utf8');
    const after = JSON.stringify(withBackButtons(JSON.parse(before)), null, 2) + '\n';
    if (after !== before) {
      changed.push(path.relative(REPO, file));
      if (!check) fs.writeFileSync(file, after);
    }
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const changed = ensureBackButtons({ check });
  if (check && changed.length) {
    console.error(`missing or stale Back slices in: ${changed.join(', ')}`);
    process.exit(1);
  }
  console.log(changed.length ? `added Back slices to ${changed.join(', ')}` : 'Back slices ok');
}
