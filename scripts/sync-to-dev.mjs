#!/usr/bin/env node
/**
 * Deploy this CurseForge-format repo onto the local Skylore Dev 1.21 instance.
 *
 * - Mirrors overrides/{kubejs,config,defaultconfigs,patchouli_books,shaderpacks,minemenu}
 *   onto the instance (repo wins; extras under those dirs are removed).
 * - Makes instance mods/ match manifest.json (CF downloads) + local-mods/ (first-party).
 * - Never touches options.txt, saves/, logs/, or git metadata.
 *
 * Usage:
 *   node scripts/sync-to-dev.mjs
 *   node scripts/sync-to-dev.mjs --dry-run
 *   SKYLORE_DEV_INSTANCE=/path/to/instance node scripts/sync-to-dev.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const DEFAULT_INSTANCE = '/mnt/storage/CF/Instances/Skylore Dev 1.21';
const INSTANCE = process.env.SKYLORE_DEV_INSTANCE || DEFAULT_INSTANCE;
const DRY = process.argv.includes('--dry-run');
// curse.tools proxies CurseForge under /v1 (not /v1/cf).
const API = 'https://api.curse.tools/v1';
const UA = 'Mozilla/5.0 SkylorePack/1.21.1 (sync-to-dev)';

/** Top-level dirs under overrides/ that are mirrored onto the instance root. */
const MIRROR_DIRS = [
  'kubejs',
  'config',
  'defaultconfigs',
  'patchouli_books',
  'shaderpacks',
  'minemenu',
];

function log(msg) {
  console.log(msg);
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function listFilesRecursive(root) {
  const out = [];
  if (!fs.existsSync(root)) return out;
  const walk = (dir, rel = '') => {
    for (const name of fs.readdirSync(dir)) {
      if (name === '.git' || name === '.DS_Store' || name === 'Thumbs.db') continue;
      const full = path.join(dir, name);
      const r = rel ? path.join(rel, name) : name;
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full, r);
      else out.push(r.replace(/\\/g, '/'));
    }
  };
  walk(root);
  return out;
}

/** Copy srcDir -> destDir; delete files in dest that are not in src (mirror). */
function mirrorDir(srcDir, destDir, label) {
  if (!fs.existsSync(srcDir)) {
    log(`  skip missing ${label}: ${srcDir}`);
    return { copied: 0, removed: 0 };
  }
  const srcFiles = new Set(listFilesRecursive(srcDir));
  let copied = 0;
  let removed = 0;

  for (const rel of srcFiles) {
    const from = path.join(srcDir, rel);
    const to = path.join(destDir, rel);
    if (DRY) {
      copied++;
      continue;
    }
    ensureDir(path.dirname(to));
    fs.copyFileSync(from, to);
    // preserve mtime loosely
    const st = fs.statSync(from);
    fs.utimesSync(to, st.atime, st.mtime);
    copied++;
  }

  if (fs.existsSync(destDir)) {
    const destFiles = listFilesRecursive(destDir);
    for (const rel of destFiles) {
      if (srcFiles.has(rel)) continue;
      // Keep instance-only junk out of wipe only under known roots — full mirror.
      const victim = path.join(destDir, rel);
      if (DRY) {
        removed++;
        continue;
      }
      fs.unlinkSync(victim);
      removed++;
    }
    // prune empty dirs (bottom-up)
    if (!DRY) pruneEmpty(destDir, destDir);
  }

  log(`  ${label}: copied/updated ${copied}, removed ${removed}${DRY ? ' (dry-run)' : ''}`);
  return { copied, removed };
}

function pruneEmpty(root, dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) pruneEmpty(root, p);
  }
  if (dir !== root && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}

async function cfGet(pathname) {
  const res = await fetch(`${API}${pathname}`, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`CF ${pathname} ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function downloadFile(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`download ${res.status} ${url}`);
  if (DRY) return;
  ensureDir(path.dirname(dest));
  await pipeline(res.body, createWriteStream(dest));
}

async function resolveManifestJars(manifest) {
  const files = manifest.files || [];
  const out = [];
  // Batch in chunks via /mods/files
  const chunk = 50;
  for (let i = 0; i < files.length; i += chunk) {
    const slice = files.slice(i, i + chunk);
    // CurseForge has POST mods/files for multiple file IDs
    const body = { fileIds: slice.map((f) => f.fileID) };
    const res = await fetch(`${API}/mods/files`, {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      // fallback: one-by-one
      for (const f of slice) {
        const one = await cfGet(`/mods/${f.projectID}/files/${f.fileID}`);
        const data = one.data;
        out.push({
          projectID: f.projectID,
          fileID: f.fileID,
          fileName: data.fileName,
          downloadUrl: data.downloadUrl,
        });
      }
      continue;
    }
    const data = await res.json();
    const byId = new Map((data.data || []).map((d) => [d.id, d]));
    for (const f of slice) {
      const d = byId.get(f.fileID);
      if (!d) {
        // fallback single
        const one = await cfGet(`/mods/${f.projectID}/files/${f.fileID}`);
        out.push({
          projectID: f.projectID,
          fileID: f.fileID,
          fileName: one.data.fileName,
          downloadUrl: one.data.downloadUrl,
        });
        continue;
      }
      out.push({
        projectID: f.projectID,
        fileID: f.fileID,
        fileName: d.fileName,
        downloadUrl: d.downloadUrl,
      });
    }
    log(`  resolved CF files ${i + 1}-${Math.min(i + chunk, files.length)} / ${files.length}`);
  }
  return out;
}

/** Case-insensitive lookup for a file inside dir (Linux CF names can differ in case). */
function findExistingCaseInsensitive(dir, fileName) {
  if (fs.existsSync(path.join(dir, fileName))) return fileName;
  const want = fileName.toLowerCase();
  if (!fs.existsSync(dir)) return null;
  for (const name of fs.readdirSync(dir)) {
    if (name.toLowerCase() === want) return name;
  }
  return null;
}

async function syncMods(manifest) {
  const modsDir = path.join(INSTANCE, 'mods');
  const localMods = path.join(REPO, 'local-mods');
  ensureDir(modsDir);

  log('\n[mods] Resolving CurseForge file names…');
  const cfFiles = await resolveManifestJars(manifest);
  const expected = new Map(); // lowerName -> {fileName, source, url?, path?}

  for (const j of cfFiles) {
    if (!j.fileName.endsWith('.jar')) {
      // Safety: never drop shaders/zips into mods/. Prefer overrides/shaderpacks.
      log(`  skip non-jar CF file (use overrides/): ${j.fileName}`);
      continue;
    }
    expected.set(j.fileName.toLowerCase(), {
      fileName: j.fileName,
      source: 'curseforge',
      url: j.downloadUrl,
      projectID: j.projectID,
      fileID: j.fileID,
    });
  }

  if (fs.existsSync(localMods)) {
    for (const name of fs.readdirSync(localMods)) {
      if (!name.endsWith('.jar')) continue;
      expected.set(name.toLowerCase(), {
        fileName: name,
        source: 'local-mods',
        path: path.join(localMods, name),
      });
    }
  }

  let downloaded = 0;
  let copiedLocal = 0;
  let removed = 0;
  let kept = 0;
  let renamed = 0;

  for (const meta of expected.values()) {
    const dest = path.join(modsDir, meta.fileName);
    // Always refresh first-party jars so rebuilt local-mods/ overwrite the instance.
    if (meta.source === 'local-mods') {
      const existing = findExistingCaseInsensitive(modsDir, meta.fileName);
      if (existing && existing !== meta.fileName && !DRY) {
        fs.unlinkSync(path.join(modsDir, existing));
      }
      log(`  ${existing ? '~' : '+'} local ${meta.fileName}`);
      if (!DRY) fs.copyFileSync(meta.path, dest);
      copiedLocal++;
      continue;
    }

    const existing = findExistingCaseInsensitive(modsDir, meta.fileName);
    if (existing === meta.fileName) {
      kept++;
      continue;
    }
    if (existing && existing !== meta.fileName) {
      log(`  ~ rename ${existing} → ${meta.fileName}`);
      if (!DRY) fs.renameSync(path.join(modsDir, existing), dest);
      renamed++;
      kept++;
      continue;
    }

    if (!meta.url) {
      meta.url = `https://www.curseforge.com/api/v1/mods/${meta.projectID}/files/${meta.fileID}/download`;
    }
    log(`  + download ${meta.fileName}`);
    try {
      await downloadFile(meta.url, dest);
      downloaded++;
    } catch (err) {
      console.error(`  FAILED ${meta.fileName}: ${err.message}`);
    }
  }

  // Remove jars (and .jar.disabled) not in expected set
  for (const name of fs.readdirSync(modsDir)) {
    const isJar = name.endsWith('.jar');
    const isDisabled = name.endsWith('.jar.disabled');
    if (!isJar && !isDisabled) continue;
    const base = isDisabled ? name.replace(/\.disabled$/, '') : name;
    const key = base.toLowerCase();
    if (expected.has(key) && isJar) continue;
    if (expected.has(key) && isDisabled) {
      log(`  - remove disabled twin ${name}`);
      if (!DRY) fs.unlinkSync(path.join(modsDir, name));
      removed++;
      continue;
    }
    if (!expected.has(key)) {
      log(`  - remove ${name}`);
      if (!DRY) fs.unlinkSync(path.join(modsDir, name));
      removed++;
    }
  }

  log(
    `  mods: kept ${kept}, renamed ${renamed}, downloaded ${downloaded}, local ${copiedLocal}, removed ${removed}${DRY ? ' (dry-run)' : ''}`,
  );
}

async function main() {
  const manifestPath = path.join(REPO, 'manifest.json');
  const overrides = path.join(REPO, 'overrides');
  if (!fs.existsSync(manifestPath)) throw new Error(`missing ${manifestPath}`);
  if (!fs.existsSync(overrides)) throw new Error(`missing ${overrides}`);
  if (!fs.existsSync(INSTANCE)) throw new Error(`instance not found: ${INSTANCE}`);

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  log(`Skylore sync → ${INSTANCE}${DRY ? ' [DRY RUN]' : ''}`);
  log(`manifest ${manifest.name} ${manifest.version} (${(manifest.files || []).length} CF mods)`);

  log('\n[overrides] Mirroring pack files…');
  for (const dir of MIRROR_DIRS) {
    mirrorDir(path.join(overrides, dir), path.join(INSTANCE, dir), dir);
  }

  await syncMods(manifest);

  log('\nDone. Restart Minecraft / the CurseForge instance to load changes.');
  log('First-party jars live in local-mods/ (gitignored) on this machine only.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
